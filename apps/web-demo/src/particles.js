/**
 * Particle layer for the browser demo.
 * Mirrors docs/architecture.md §5: the head follows the latest tracked point with one-frame
 * interpolation; the trail is just history and never feeds back into the head.
 */
export class ParticleLayer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    /** @type {{x:number,y:number,t:number}[]} tracked points, screen space, newest last */
    this.history = [];
    this.trailLength = 12;
    this.ripples = [];
    this.color = { r: 86, g: 181, b: 255 };
    this.handColor = { r: 255, g: 184, b: 77 };
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(window.innerWidth * dpr);
    this.canvas.height = Math.floor(window.innerHeight * dpr);
    this.dpr = dpr;
  }

  /** Called by the tracker whenever a new landmark frame arrives (30 fps). */
  push(point, timestamp) {
    this.history.push({ x: point.x, y: point.y, t: timestamp });
    if (this.history.length > this.trailLength + 2) this.history.shift();
  }

  /** Called when the hand is lost: stop drawing a head, keep fading the trail. */
  clear() {
    this.history = [];
  }

  ripple(x, y) {
    this.ripples.push({ x, y, start: performance.now() });
  }

  /** Render one frame. `now` is the display clock; we predict one frame ahead of the latest sample. */
  render(now) {
    const { ctx, canvas, dpr } = this;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const hist = this.history;
    if (hist.length === 0) return;

    // Interpolate between the last two tracked samples toward the predicted display position.
    const last = hist[hist.length - 1];
    const prev = hist[hist.length - 2] ?? last;
    const dt = Math.max(1, last.t - prev.t);
    const extrapolate = Math.min(1.5, (now - last.t) / dt); // cap prediction to 1.5 frames
    const head = {
      x: prev.x + (last.x - prev.x) * (1 + extrapolate),
      y: prev.y + (last.y - prev.y) * (1 + extrapolate),
    };

    // Trail: history only, fading out.
    for (let i = 0; i < hist.length; i++) {
      const p = hist[i];
      const k = (i + 1) / hist.length;
      this.drawDot(p.x, p.y, 3 + 7 * k, 0.08 + 0.45 * k, this.color);
    }

    // Head with glow.
    this.drawDot(head.x, head.y, 26, 0.12, this.color);
    this.drawDot(head.x, head.y, 12, 0.55, this.color);
    this.drawDot(head.x, head.y, 5, 1.0, { r: 235, g: 245, b: 255 });

    // Ripples from pinch clicks.
    this.ripples = this.ripples.filter((r) => now - r.start < 600);
    for (const r of this.ripples) {
      const k = (now - r.start) / 600;
      ctx.beginPath();
      ctx.arc(r.x * dpr, r.y * dpr, (10 + 70 * k) * dpr, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${this.handColor.r},${this.handColor.g},${this.handColor.b},${(1 - k) * 0.9})`;
      ctx.lineWidth = (3 * (1 - k) + 1) * dpr;
      ctx.stroke();
    }
  }

  drawDot(x, y, radius, alpha, c) {
    const { ctx, dpr } = this;
    ctx.beginPath();
    ctx.arc(x * dpr, y * dpr, radius * dpr, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${c.r},${c.g},${c.b},${alpha})`;
    ctx.fill();
  }
}
