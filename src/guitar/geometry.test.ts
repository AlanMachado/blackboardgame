import { describe, expect, it } from 'vitest';
import {
  fretboardEnd,
  fretboardHalfWidth,
  fretNumbers,
  fretX,
  positionAt,
  positionCentre,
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

describe('pointing at the Virtual Guitar', () => {
  it('finds every Position at its own centre', () => {
    for (const string of stringNumbers) {
      for (let fret = 0; fret <= 22; fret++) {
        const { x, y } = positionCentre({ string, fret });
        expect(positionAt(x, y)).toEqual({ string, fret });
      }
    }
  });

  it('plays the open string over the body, where no fret is pressed', () => {
    expect(positionAt(560, stringY(3, 560))).toEqual({ string: 3, fret: 0 });
  });

  it('takes the nearest string just outside the outer ones', () => {
    expect(positionAt(10, stringY(1, 10) - 5)).toEqual({ string: 1, fret: 1 });
    expect(positionAt(10, stringY(6, 10) + 5)).toEqual({ string: 6, fret: 1 });
  });
});
