import { describe, expect, it } from 'vitest';
import { INDEX_TIP, THUMB_TIP, type HandFrame, type Landmark } from '@hand-cursor/core';
import { GESTURE_MIN_FRAMES, HAND_LOST_FRAMES, MIN_CONFIDENCE, PINCH_ENTER, PINCH_EXIT } from './constants';
import { pinchDistance } from './pinch';

function landmark(x: number, y: number): Landmark {
  return { x, y, z: 0, confidence: 1 };
}

function frame(landmarks: Landmark[] | null, timestamp = 0): HandFrame {
  return { landmarks, hand: 'right', confidence: landmarks ? 1 : 0, timestamp, source: { width: 640, height: 480 } };
}

function handWithPinch(distance: number): Landmark[] {
  const pts: Landmark[] = Array.from({ length: 21 }, () => landmark(0.5, 0.5));
  pts[THUMB_TIP] = landmark(0.5, 0.5);
  pts[INDEX_TIP] = landmark(0.5 + distance, 0.5);
  return pts;
}

describe('threshold contract (docs/decisions/002)', () => {
  it('keeps a hysteresis band between pinch enter and exit', () => {
    expect(PINCH_EXIT).toBeGreaterThan(PINCH_ENTER);
  });

  it('requires at least two frames of evidence and a positive lost-hand window', () => {
    expect(GESTURE_MIN_FRAMES).toBeGreaterThanOrEqual(2);
    expect(HAND_LOST_FRAMES).toBeGreaterThanOrEqual(1);
  });

  it('keeps the confidence floor inside (0, 1)', () => {
    expect(MIN_CONFIDENCE).toBeGreaterThan(0);
    expect(MIN_CONFIDENCE).toBeLessThan(1);
  });
});

describe('pinchDistance', () => {
  it('measures thumb–index distance in normalized units', () => {
    expect(pinchDistance(frame(handWithPinch(0.03)))).toBeCloseTo(0.03);
    expect(pinchDistance(frame(handWithPinch(0.2)))).toBeCloseTo(0.2);
  });

  it('returns null for a frame with no hand', () => {
    expect(pinchDistance(frame(null))).toBeNull();
  });

  it('returns null when landmarks are truncated', () => {
    expect(pinchDistance(frame([landmark(0, 0)]))).toBeNull();
  });
});
