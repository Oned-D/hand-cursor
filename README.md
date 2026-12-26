# hand-cursor

Turn your hand into a mouse. Particles follow your fingertips; a pinch clicks; a pinch-and-move drags. Works with any webcam, runs fully on your machine, no video ever leaves it.

> Status: `v0.0.x` — foundation stage. Tracking, gestures and the desktop app are being built in stages (see [Roadmap](#roadmap)). A demo GIF will be added in stage 3.

## Why

Most "air mouse" demos are weekend prototypes: jittery cursor, accidental clicks, no numbers. hand-cursor is built the other way round: the gesture logic is a tested state machine, the cursor has a measured latency budget, and the particle layer is deliberately split from the control layer so the trail can look slow while the pointer stays fast.

## How it works

```
camera frame ──▶ tracking ──▶ smoothing ──▶ gesture state machine ──▶ events ──┬──▶ mouse adapter (moves/clicks the real cursor)
   (30 fps)       21 points      One-Euro        pinch / drag / scroll                 └──▶ particle layer (60 fps, trail only)
```

| Layer | Package | Responsibility |
|---|---|---|
| Tracking | `packages/tracking` | camera frame → 21 hand landmarks (normalized, with confidence and timestamp) |
| Decision | `packages/gestures` | landmark stream → `move / press / drag / scroll / pause` events; hysteresis and drop-out safety live here |
| Presentation | `packages/particles` | landmark stream → particle rendering; the head is zero-lag, the trail is history |
| Adaptation | `packages/mouse-adapters` | events → OS mouse calls (Windows, macOS) behind one interface |
| Shared types | `packages/core` | the data contract every layer imports |

Full description: [docs/architecture.md](docs/architecture.md).

## Quick start (developer build)

Requires Node 20+.

```bash
git clone https://github.com/Oned-D/hand-cursor.git
cd hand-cursor
npm install
npm test          # unit tests for the gesture state machine
npm run typecheck # TypeScript across all packages
```

End-user installers arrive in stage 4 (see roadmap).

## Performance targets

These are acceptance numbers, not marketing. Measured by replaying recorded landmark files (no video stored).

| Metric | Target |
|---|---|
| End-to-end latency (finger → cursor) | ≤ 60 ms |
| Particle head lag | ≤ 1 render frame (16 ms) |
| Pointer position error, 95th percentile | ≤ 15 px |
| Tracking inference per frame | ≤ 15 ms |

## Privacy

- All processing is local. The app makes no network requests at run time.
- Recorded calibration and benchmark data store landmarks only, never camera frames.
- No telemetry.

## Roadmap

- [x] Stage 0 — repository, architecture docs, data contract, CI
- [ ] Stage 1 — tracking validation + first benchmark table
- [ ] Stage 2 — gesture state machine with unit tests
- [ ] Stage 3 — particle engine + browser demo + README GIF
- [ ] Stage 4 — Windows desktop build (system mouse, transparent overlay)
- [ ] Stage 5 — tuning, latency/accuracy numbers, `v0.5`
- [ ] Stage 6 — macOS adapter or gesture editor, `v1.0`

## Contributing

Read [AGENTS.md](AGENTS.md) first — it is written for coding agents and humans alike. Open an issue before a large change.

## License

[MIT](LICENSE). Hand-tracking model licensing is documented separately in stage 1.

---

## 中文

**hand-cursor：把手变成鼠标。** 粒子跟随指尖，捏合即点击，捏合拖动即拖拽。任意摄像头可用，全程本地运行，画面不出本机。

- 架构与数据格式：[docs/architecture.md](docs/architecture.md)
- 当前处于第 0 阶段（仓库与地基），追踪、手势、桌面版将按路线图分阶段完成
- 开发环境要求 Node 20+，`npm install && npm test` 即可运行测试
