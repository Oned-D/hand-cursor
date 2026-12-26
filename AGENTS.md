# AGENTS.md

Instructions for coding agents (Codex, Claude Code, Copilot, Cursor, and others) and for humans. `CLAUDE.md` points here.

## What this project is

hand-cursor turns a webcam hand-tracking stream into mouse control with a particle overlay. Read `docs/architecture.md` before touching any package; it defines the data contract, the state machine and the latency budget that every layer must respect.

## Layout

```
apps/desktop          Tauri shell: windows, permissions, overlay, calls mouse adapters
apps/web-demo         Browser-only demo page: shows particles, never controls the OS cursor
packages/core         Shared TypeScript types (the data contract). No runtime logic.
packages/tracking     camera frame → HandFrame
packages/gestures     HandFrame stream → GestureEvent. Pure logic, fully unit-tested.
packages/particles    HandFrame + GestureEvent → rendered particles. Never moves the cursor.
packages/mouse-adapters  GestureEvent → OS mouse calls. One implementation per platform.
docs/architecture.md  Pipeline, data format, state machine, latency budget, acceptance metrics
docs/decisions/       One short file per technical decision, numbered, never edited after acceptance
docs/benchmarks/      Measurement tables produced by replay scripts
```

## Commands

```bash
npm install          # installs all workspaces
npm test             # runs every package's unit tests (vitest)
npm run typecheck    # tsc --noEmit across all packages
npm run lint         # eslint across all packages
```

Node 20 or newer. Do not add a dependency to a package without a note in the PR.

## Rules that keep the foundation intact

1. **Data contract is fixed.** `HandFrame` lives in `packages/core/src/types.ts`. Changing a field requires a new decision file in `docs/decisions/` and an update to every consumer in the same PR.
2. **Layer boundaries are one-directional.** `tracking → gestures → {mouse-adapters, particles}`. `particles` must never import `mouse-adapters` and vice versa. Nothing imports upward.
3. **`gestures` is pure.** No camera, no DOM, no timers. It consumes `{ frame: HandFrame }` and returns events. Time comes from `frame.timestamp`. This is what makes the state machine testable with replayed landmark files.
4. **Safety before features.** If the hand disappears while a press is active, `gestures` must emit `release` (see decision 002). Never weaken this to make a demo look smoother.
5. **No network at run time.** No telemetry, no remote model downloads inside the app process. Model assets are fetched at build time or by an explicit user action.
6. **Metrics are measured, not asserted.** Any latency or accuracy claim in the README must point to a file in `docs/benchmarks/`.
7. **Keep the repo shippable.** After every merged PR: `npm test`, `npm run typecheck`, `npm run lint` are green; no absolute local paths; no files over 5 MB committed (model weights and recordings are ignored).

## Commit and PR conventions

- Conventional commits in English: `feat(gestures): add pinch hysteresis`, `fix(tracking): drop frames with low confidence`, `docs: add latency budget`.
- One logical change per PR. UI changes include a screenshot or GIF.
- Update `CHANGELOG.md` under `Unreleased` for user-visible changes.

## Where to start

- Implementing a new gesture → `packages/gestures/src/state-machine.ts`, add cases to the replay fixtures, then the test.
- Changing the visual → `packages/particles`; the pointer position comes from `core`, do not smooth it here.
- Adding a platform → `packages/mouse-adapters/src/<platform>.ts` implementing `MouseAdapter`.
