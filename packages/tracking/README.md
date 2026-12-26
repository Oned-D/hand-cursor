# @hand-cursor/tracking

Camera frame → `HandFrame` (21 landmarks, normalized, with confidence and capture timestamp).

Planned in stage 1. Will contain:
- `src/camera.ts` — frame acquisition abstraction (browser `getUserMedia`, desktop adapter)
- `src/hand-tracker.ts` — MediaPipe/ONNX inference producing `HandFrame`
- `src/replay.ts` — read recorded `.jsonl` landmark files for deterministic replays

Does not know about gestures, particles or the mouse. See `docs/architecture.md` §1.
