# 001 — Hand landmark data format

Date: 2026-12-26 · Status: accepted

## Context

Tracking, gestures, particles and adapters all need the hand data. If each layer picks its own shape, every later change cascades.

## Decision

`HandFrame` in `packages/core/src/types.ts`: 21 landmarks in MediaPipe order, `x/y/z` normalized to 0..1 relative to the (mirrored) camera image, per-landmark `confidence`, plus `hand`, mean `confidence`, capture `timestamp` (ms, monotonic) and `source` size.

## Why

- Normalized coordinates survive resolution changes and make replays device-independent.
- The capture timestamp is the only clock the state machine uses, so replays are deterministic.
- `landmarks: null` models "no hand" explicitly instead of an empty array.

## Consequences

- Calibration, not tracking, is responsible for screen-space conversion.
- Changing any field requires a new decision file and updating all consumers in one PR.
