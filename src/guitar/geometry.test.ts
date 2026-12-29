import { describe, expect, it } from 'vitest';
import {
  crossedPositions,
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

describe('moving across the strings', () => {
  const strings = (positions: { string: number }[]) => positions.map(({ string }) => string);

  it('crosses all six in order, in either direction, however far apart the points are', () => {
    expect(strings(crossedPositions({ x: 560, y: -100 }, { x: 560, y: 100 }))).toEqual([1, 2, 3, 4, 5, 6]);
    expect(strings(crossedPositions({ x: 560, y: 100 }, { x: 560, y: -100 }))).toEqual([6, 5, 4, 3, 2, 1]);
  });

  it('uses the fret at each crossing', () => {
    const crossed = crossedPositions({ x: 0, y: -26 }, { x: 260, y: 26 });
    expect(strings(crossed)).toEqual([1, 2, 3, 4, 5, 6]);
    const frets = crossed.map(({ fret }) => fret);
    expect(frets).toEqual([...frets].sort((a, b) => a - b));
    expect(new Set(frets).size).toBeGreaterThan(3);
  });

  it('crosses a string once when the drag pauses exactly on it', () => {
    const onString = { x: 560, y: stringY(3, 560) };
    const down = [
      ...crossedPositions({ x: 560, y: onString.y - 3 }, onString),
      ...crossedPositions(onString, { x: 560, y: onString.y + 3 }),
    ];
    expect(strings(down)).toEqual([3]);
  });

  it('crosses nothing along a string, or beyond the bridge', () => {
    expect(crossedPositions({ x: 100, y: -8 }, { x: 300, y: -8.2 })).toEqual([]);
    expect(crossedPositions({ x: 760, y: -100 }, { x: 760, y: 100 })).toEqual([]);
  });
});
