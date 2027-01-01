import { describe, expect, it } from 'vitest';
import { frame, guitarPointAt, maxZoom, moveBy, wholeFretboard, zoomAt } from './view';

const box = { left: 24, top: 80, width: 1392, height: 700 };

describe('the view of the guitar', () => {
  it('keeps the point under the pointer still while zooming', () => {
    const screen = { x: 700, y: 400 };
    const point = guitarPointAt(wholeFretboard, box, screen);
    const zoomed = zoomAt(wholeFretboard, point, 3);
    expect(zoomed.zoom).toBe(3);
    const after = guitarPointAt(zoomed, box, screen);
    expect(after.x).toBeCloseTo(point.x);
    expect(after.y).toBeCloseTo(point.y);
  });

  it('returns to the whole Fretboard when zoomed out from anywhere', () => {
    const corner = moveBy(zoomAt(wholeFretboard, { x: 0, y: 0 }, 5), -900, 900);
    expect(zoomAt(corner, { x: 700, y: 100 }, 0.01)).toEqual(wholeFretboard);
  });

  it('stops at the largest zoom', () => {
    expect(zoomAt(wholeFretboard, { x: 0, y: 0 }, 1000).zoom).toBe(maxZoom);
  });

  it('cannot be moved away from the guitar', () => {
    const zoomed = zoomAt(wholeFretboard, { x: 0, y: 0 }, 3);
    for (const [x, y] of [[-1e5, -1e5], [1e5, 1e5]] as const) {
      const moved = moveBy(zoomed, x, y);
      expect(moved.x - frame.width / 6).toBeGreaterThanOrEqual(frame.x);
      expect(moved.x + frame.width / 6).toBeLessThanOrEqual(frame.x + frame.width);
      expect(moved.y - frame.height / 6).toBeGreaterThanOrEqual(frame.y);
      expect(moved.y + frame.height / 6).toBeLessThanOrEqual(frame.y + frame.height);
    }
  });
});
