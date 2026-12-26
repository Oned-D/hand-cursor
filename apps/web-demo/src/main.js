/**
 * Camera + MediaPipe hand tracking for the browser demo.
 * Produces the same shape as HandFrame in packages/core (normalized landmarks, confidence, timestamp),
 * feeds the particle layer at display rate, and detects pinch with the thresholds from decision 002.
 */
import { ParticleLayer } from './particles.js';
import { PINCH_ENTER, PINCH_EXIT, GESTURE_MIN_FRAMES, HAND_LOST_FRAMES } from './thresholds.js';

const CDN_ENTRIES = [
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14',
  'https://fastly.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14',
  'https://unpkg.com/@mediapipe/tasks-vision@0.10.14',
];
const MODEL_URLS = [
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
  'https://cdn.jsdelivr.net/gh/google-ai-edge/mediapipe-samples@main/examples/hand_landmarker/python/hand_landmarker.task',
];

const video = document.getElementById('video');
const fx = document.getElementById('fx');
const fpsEl = document.getElementById('fps');
const inferEl = document.getElementById('infer');
const handEl = document.getElementById('hand');
const pinchEl = document.getElementById('pinch');
const startBtn = document.getElementById('start');
const statusEl = document.getElementById('status');

const layer = new ParticleLayer(fx);
const THUMB_TIP = 4;
const INDEX_TIP = 8;

let landmarker = null;
let running = false;
let lastVideoTime = -1;
let pinchFrames = 0;
let pinchActive = false;
let lostFrames = 0;
let handSeen = false;
let lastInferMs = 0;
let frameCount = 0;
let fpsWindowStart = performance.now();

const setStatus = (msg) => { statusEl.textContent = msg; };

async function tryAll(errors, combos, attempt) {
  for (const combo of combos) {
    try {
      return await attempt(combo);
    } catch (e) {
      errors.push(`${combo} → ${e.message}`);
    }
  }
  throw new Error(errors.join('\n'));
}

async function initTracker() {
  setStatus('正在加载追踪模型（首次约 10 MB）…');
  const errors = [];
  const model = await tryAll(errors, CDN_ENTRIES, async (base) => {
    const vision = await import(`${base}/vision_bundle.mjs`);
    const fileset = await vision.FilesetResolver.forVisionTasks(`${base}/wasm`);
    for (const modelUrl of MODEL_URLS) {
      try {
        return await vision.HandLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: modelUrl, delegate: 'GPU' },
          runningMode: 'VIDEO',
          numHands: 1,
          minHandDetectionConfidence: 0.5,
          minHandPresenceConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });
      } catch (e) {
        errors.push(`${modelUrl} → ${e.message}`);
      }
    }
    throw new Error('no model URL succeeded');
  });
  return model;
}

async function startCamera() {
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
    audio: false,
  });
  video.srcObject = stream;
  await video.play();
}

function toScreen(lm) {
  // Camera image is mirrored (CSS scaleX(-1)); x is mirrored to match.
  return { x: (1 - lm.x) * window.innerWidth, y: lm.y * window.innerHeight };
}

function pinchDistance(lm) {
  return Math.hypot(lm[THUMB_TIP].x - lm[INDEX_TIP].x, lm[THUMB_TIP].y - lm[INDEX_TIP].y);
}

function processFrame(now) {
  if (video.readyState < 2 || video.currentTime === lastVideoTime) return;
  lastVideoTime = video.currentTime;

  const t0 = performance.now();
  const result = landmarker.detectForVideo(video, now);
  lastInferMs = performance.now() - t0;

  const lm = result.landmarks?.[0] ?? null;
  if (lm) {
    handSeen = true;
    lostFrames = 0;
    const tip = toScreen(lm[INDEX_TIP]);
    layer.push(tip, now);

    const d = pinchDistance(lm);
    pinchEl.textContent = d.toFixed(3);
    if (!pinchActive && d < PINCH_ENTER) {
      if (++pinchFrames >= GESTURE_MIN_FRAMES) {
        pinchActive = true;
        pinchFrames = 0;
        layer.ripple(tip.x, tip.y);
      }
    } else if (pinchActive && d > PINCH_EXIT) {
      if (++pinchFrames >= GESTURE_MIN_FRAMES) {
        pinchActive = false;
        pinchFrames = 0;
      }
    } else {
      pinchFrames = 0;
    }
    handEl.textContent = pinchActive ? '已捏合' : '已检测到';
  } else if (handSeen) {
    if (++lostFrames >= HAND_LOST_FRAMES) {
      layer.clear();
      handSeen = false;
      pinchActive = false;
      handEl.textContent = '未检测到手';
      pinchEl.textContent = '–';
    }
  }

  frameCount++;
  const elapsed = now - fpsWindowStart;
  if (elapsed >= 500) {
    fpsEl.textContent = `${Math.round((frameCount * 1000) / elapsed)} fps`;
    inferEl.textContent = `${lastInferMs.toFixed(1)} ms`;
    frameCount = 0;
    fpsWindowStart = now;
  }
}

function renderLoop() {
  if (!running) return;
  const now = performance.now();
  processFrame(now);
  layer.render(now);
  requestAnimationFrame(renderLoop);
}

startBtn.addEventListener('click', async () => {
  startBtn.disabled = true;
  try {
    if (!landmarker) landmarker = await initTracker();
    setStatus('正在开启摄像头…');
    await startCamera();
    running = true;
    handEl.textContent = '等待手部…';
    setStatus('运行中。把手举到摄像头前，拇指和食指捏合试试。');
    requestAnimationFrame(renderLoop);
  } catch (e) {
    setStatus(`出错：${e.message}`);
    startBtn.disabled = false;
  }
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    running = false;
    const stream = video.srcObject;
    if (stream) stream.getTracks().forEach((t) => t.stop());
    video.srcObject = null;
    layer.clear();
    setStatus('已停止。');
    startBtn.disabled = false;
  }
});
