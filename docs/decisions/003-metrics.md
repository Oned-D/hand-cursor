# 003 — Following and latency metrics

Date: 2026-12-26 · Status: accepted

## Context

"Follows the hand well" must become numbers that a replay script can compute.

## Decision

Record `.jsonl` files of `HandFrame` (landmarks only, no video). A replay script runs the pipeline and records, per render frame: fingertip position (ground truth after calibration), particle head position, and timestamps.

| Metric | Definition | Target |
|---|---|---|
| Pointer error (p95) | 95th percentile of distance between fingertip and particle head, in screen px | ≤ 15 px |
| Head lag (p95) | 95th percentile of frames between fingertip reaching a position and the head reaching it | ≤ 1 render frame |
| End-to-end latency (p95) | capture timestamp → OS mouse call timestamp | ≤ 60 ms |
| Inference time (p95) | tracking time per frame | ≤ 15 ms |

Results are written to `docs/benchmarks/<date>-<machine>.md`. README numbers must link to one of these files.

## Consequences

- Stage 1 produces the first inference-time table.
- Stage 5 is accepted only when all four targets are met on the reference laptop.
