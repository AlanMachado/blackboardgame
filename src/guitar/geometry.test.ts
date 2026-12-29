import { describe, expect, it } from 'vitest';
import {
  fretboardEnd,
  fretboardHalfWidth,
  fretNumbers,
  fretX,
  scaleLength,
  stringNumbers,
  stringY,
} from './geometry';

describe('Fretboard geometry', () => {
  it('puts the nut at the start and the 12th fret halfway along the string', () => {
    expect(fretX(0)).toBe(0);
    expect(fretX(12)).toBeCloseTo(scaleLength / 2);
  });

  it('places frets closer together towards the body', () => {
    const gaps = fretNumbers.map((fret) => fretX(fret) - fretX(fret - 1));
    expect(gaps).toHaveLength(22);
    gaps.slice(1).forEach((gap, index) => expect(gap).toBeLessThan(gaps[index]!));
  });

  it('keeps every string on the Fretboard, thinnest at the top', () => {
    for (const x of [0, fretX(12), fretboardEnd]) {
      const ys = stringNumbers.map((string) => stringY(string, x));
      expect(ys).toEqual([...ys].sort((a, b) => a - b));
      ys.forEach((y) => expect(Math.abs(y)).toBeLessThan(fretboardHalfWidth(x)));
    }
  });
});
