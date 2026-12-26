# Architecture

This document is the contract between layers. Change it only together with the code it describes (see `AGENTS.md`, rule 1).

## 1. Pipeline

```
camera (30 fps)
  │
  ▼
tracking      camera frame ──▶ HandFrame { landmarks[21], hand, confidence, timestamp }
  │
  ├──────────────────────────────┐
  ▼                              ▼
smoothing (cursor only)          gestures (pure state machine)
  One-Euro filter on index tip    HandFrame ──▶ GestureEvent[]
  │                              │
  ▼                              ├────────────────────────────┐
particles                      mouse-adapters                 UI / logging
60 fps; head = latest cursor;  move / press / release /      status, quality indicator
trail = last N cursor positions scroll / pause
```

- `tracking` runs at camera rate. `particles` renders at display rate and reads the latest cursor, interpolating between the two most recent tracked positions. Mouse events are emitted only on state changes, never per frame.
- `particles` and `mouse-adapters` are siblings. Neither imports the other.

## 2. Data contract (`packages/core/src/types.ts`)

```ts
interface Landmark { x: number; y: number; z: number; confidence: number } // x, y in 0..1 relative to the camera image, mirrored
type HandFrame = {
  landmarks: Landmark[] | null   // 21 points in MediaPipe order, or null when no hand
  hand: 'left' | 'right' | 'unknown'
  confidence: number             // 0..1 mean of landmark confidences
  timestamp: number              // ms, monotonic, set by tracking at frame capture
  source: { width: number; height: number }
}
type Gesture =
  | { type: 'move';   point: { x: number; y: number } }   // screen space, after calibration
  | { type: 'press';  point: { x: number; y: number } }
  | { type: 'release'; point: { x: number; y: number } }
  | { type: 'scroll'; deltaY: number }
  | { type: 'pause' } | { type: 'resume' }
  | { type: 'quality'; level: 'good' | 'poor' | 'lost' }
type GestureEvent = { gesture: Gesture; timestamp: number; hand: HandFrame['hand'] }
```

Rules:
- Coordinates in `HandFrame` are **normalized**, never pixels. Conversion to screen space happens in `gestures` via a `Calibration` object (see §4).
- Every frame carries the capture timestamp. All timing decisions (dwell, drop-out) use this timestamp, never wall-clock, so replays are deterministic.

## 3. Gesture state machine (`packages/gestures`)

```
        move            pinch ON  (dist < 0.04, 2 frames)
Idle ◀────────▶ Moving ───────────────────▶ Pressed
  ▲               │   pinch OFF (dist > 0.06, 2 frames) │
  │               │◀────────────────────────────────────┘
  │ hand lost     │ two fingers up/down for ≥ 3 frames
  │ (5 frames)    ▼
  └──────────── Scrolling ──▶ (fingers down) ──▶ Moving
Paused: fist held 1 s ──▶ Paused (all events suppressed) ──▶ open palm ──▶ Moving
```

Thresholds and the drop-out policy are defined in `docs/decisions/002-state-machine.md` and implemented as named constants in `packages/gestures/src/constants.ts`. Tests import the constants; magic numbers are not allowed in the state machine.

## 4. Calibration and coordinate mapping

Hand position in the image is not cursor position on screen. `gestures` receives a `Calibration`:

```ts
type Calibration = {
  // four image points (normalized) mapped to the four screen corners, recorded once at first run
  corners: { topLeft: Landmark; topRight: Landmark; bottomRight: Landmark; bottomLeft: Landmark }
  screenSize: { width: number; height: number }
}
```

Mapping is a perspective transform from the quad to the screen rectangle. When the fingertip leaves the calibrated quad the cursor **freezes at the edge** instead of extrapolating. Calibration UI is built in stage 4; the math is testable in stage 2.

## 5. Smoothing and the particle head/trail split

- Cursor smoothing uses a One-Euro filter (adaptive: strong smoothing at low speed, almost none at high speed). It runs on the calibrated screen point only.
- The **particle head** is drawn at the latest smoothed cursor, interpolated and predicted one render frame ahead to compensate capture + inference latency. Target lag: ≤ 1 render frame.
- The **trail** is the previous 8–12 cursor positions drawn with decreasing opacity. It never feeds back into the cursor.
- Acceptance metrics are defined in `docs/decisions/003-metrics.md`.

## 6. Latency budget

| Stage | Budget |
|---|---|
| camera capture | ≤ 33 ms |
| tracking inference | ≤ 15 ms |
| smoothing + state machine | ≤ 1 ms |
| OS mouse call | ≤ 5 ms |
| **end to end** | **≤ 60 ms** |

## 7. Threading and ownership

- Tracking runs on its own thread (Web Worker in the browser demo, worker process in the desktop app). It publishes the latest `HandFrame` with its timestamp.
- The gesture engine runs wherever the latest frame arrives and emits events.
- Exactly one component owns the OS cursor: the mouse adapter. Particles are rendered in a transparent, click-through overlay window and never receive input.

## 8. Privacy

No frame is written to disk or network. Benchmarks replay `.jsonl` files of `HandFrame` only.

## 9. Release constraints (apply to every stage)

- Clone → `npm install && npm test` works on a clean machine with Node 20+.
- No absolute local paths, no secrets, no files over 5 MB.
- README stays accurate: every number links to `docs/benchmarks/`.
- Desktop builds are produced by CI and attached to GitHub Releases (stage 4 onward).
