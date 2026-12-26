# 002 — Gesture state machine thresholds and drop-out safety

Date: 2026-12-26 · Status: accepted

## Context

Raw pinch distance hovers around the threshold and flickers; a hand leaving the frame during a drag would leave the OS thinking the button is still held.

## Decision

All values live in `packages/gestures/src/constants.ts`.

| Constant | Value | Meaning |
|---|---|---|
| `PINCH_ENTER` | 0.04 | normalized thumb–index distance to count as pinch start |
| `PINCH_EXIT` | 0.06 | distance to count as pinch end (hysteresis band 0.04–0.06) |
| `GESTURE_MIN_FRAMES` | 2 | consecutive frames required to enter or leave a pinch/scroll |
| `HAND_LOST_FRAMES` | 5 | consecutive frames with `landmarks: null` before the hand counts as lost |
| `PAUSE_HOLD_MS` | 1000 | fist held this long pauses control |
| `MIN_CONFIDENCE` | 0.5 | below this, the state machine freezes its current state and emits `quality: poor` |

Drop-out rule: when the hand is lost and the state is `Pressed` or `Dragging`, emit `release` at the last known point **in the same tick**, then go to `Idle`. This is a safety invariant and has its own test.

## Why a hysteresis band

A single threshold toggles on noise. Two thresholds with a minimum frame count make the transition cost at least two frames of consistent evidence.

## Consequences

- Click latency includes up to 2 frames (~66 ms at 30 fps); accepted for stability, revisited in stage 5 if measurements say so.
- The state machine is a pure function of `(previousState, frame) → { state, events }`, which is what the unit tests exercise.
