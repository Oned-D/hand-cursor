/**
 * Every threshold the gesture engine uses. Values and rationale: docs/decisions/002-state-machine.md.
 * The state machine (stage 2) must import from here; literal numbers are not allowed there.
 */

/** Thumb–index distance (normalized) below which a pinch starts. */
export const PINCH_ENTER = 0.04;

/** Thumb–index distance above which a pinch ends. Must be greater than PINCH_ENTER (hysteresis). */
export const PINCH_EXIT = 0.06;

/** Consecutive frames required to enter or leave a pinch or a scroll. */
export const GESTURE_MIN_FRAMES = 2;

/** Consecutive frames without a hand before it counts as lost. */
export const HAND_LOST_FRAMES = 5;

/** Fist held for this long (ms) pauses control. */
export const PAUSE_HOLD_MS = 1000;

/** Below this mean confidence the engine freezes its state and reports poor quality. */
export const MIN_CONFIDENCE = 0.5;
