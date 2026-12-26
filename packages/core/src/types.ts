/**
 * The data contract every layer shares. See docs/architecture.md §2 and
 * docs/decisions/001-data-format.md. Changing anything here is a cross-package change.
 */

/** One hand key point. x and y are normalized to 0..1 relative to the mirrored camera image. */
export interface Landmark {
  x: number;
  y: number;
  z: number;
  confidence: number;
}

export type Handedness = 'left' | 'right' | 'unknown';

/** A single tracked frame. Produced by `tracking`, consumed by `gestures` and `particles`. */
export interface HandFrame {
  /** 21 landmarks in MediaPipe order, or null when no hand is detected. */
  landmarks: readonly Landmark[] | null;
  hand: Handedness;
  /** Mean landmark confidence, 0..1. */
  confidence: number;
  /** Capture time in ms, monotonic. The only clock the state machine may use. */
  timestamp: number;
  source: { width: number; height: number };
}

/** Index of the thumb tip and index tip in MediaPipe landmark order. */
export const THUMB_TIP = 4;
export const INDEX_TIP = 8;

export interface Point {
  x: number;
  y: number;
}

export type Gesture =
  | { type: 'move'; point: Point }
  | { type: 'press'; point: Point }
  | { type: 'release'; point: Point }
  | { type: 'scroll'; deltaY: number }
  | { type: 'pause' }
  | { type: 'resume' }
  | { type: 'quality'; level: 'good' | 'poor' | 'lost' };

export interface GestureEvent {
  gesture: Gesture;
  timestamp: number;
  hand: Handedness;
}

/** Four recorded fingertips mapped to the screen corners. See docs/architecture.md §4. */
export interface Calibration {
  corners: {
    topLeft: Point;
    topRight: Point;
    bottomRight: Point;
    bottomLeft: Point;
  };
  screenSize: { width: number; height: number };
}
