import { THUMB_TIP, INDEX_TIP, type HandFrame } from '@hand-cursor/core';

/**
 * Euclidean distance between thumb tip and index tip in normalized image space.
 * Returns null when the frame has no usable landmarks.
 */
export function pinchDistance(frame: HandFrame): number | null {
  const pts = frame.landmarks;
  if (!pts || pts.length <= Math.max(THUMB_TIP, INDEX_TIP)) return null;
  const a = pts[THUMB_TIP]!;
  const b = pts[INDEX_TIP]!;
  return Math.hypot(a.x - b.x, a.y - b.y);
}
