import { describe, expect, it } from 'vitest';
import { isFoundAt, isFoundBy, levelIds, nextTarget, pointsFor, targetsOf, type LevelId } from './challenge';
import { standardTuning } from './tuning';

const find = (level: LevelId, note: number, string?: number) =>
  targetsOf(level, standardTuning).find((target) => target.note === note && target.string === string)!;

describe('what a Level asks for', () => {
  it('asks for open strings by Note alone, and either E will do', () => {
    expect(targetsOf('openStrings', standardTuning)).toHaveLength(5);
    expect(find('openStrings', 4).places).toEqual([{ string: 1, fret: 0 }, { string: 6, fret: 0 }]);
  });

  it('asks only for Notes without sharps that can be found in frets 1 to 5', () => {
    const targets = targetsOf('frets1to5', standardTuning);
    expect(targets.filter(({ string }) => string === 3).map(({ note }) => note)).toEqual([9, 11, 0]);
    expect(targets.every(({ places }) => places.some(({ fret }) => fret >= 1 && fret <= 5))).toBe(true);
  });

  it('asks for all 12 Notes on each string of the whole Fretboard', () => {
    expect(targetsOf('wholeFretboard', standardTuning)).toHaveLength(72);
  });

  it.each(levelIds)('never asks for the same Note twice in a row: %s', (level) => {
    const targets = targetsOf(level, standardTuning);
    for (const last of targets) {
      for (const random of [0, 0.5, 0.999]) {
        expect(nextTarget(targets, last, () => random).note).not.toBe(last.note);
      }
    }
  });
});

describe('answers', () => {
  const g = () => find('wholeFretboard', 7, 3);

  it('accepts the Note in any octave, but only on the string asked for', () => {
    expect(isFoundAt(g(), { string: 3, fret: 0 })).toBe(true);
    expect(isFoundAt(g(), { string: 3, fret: 12 })).toBe(true);
    expect(isFoundAt(g(), { string: 4, fret: 5 })).toBe(false);
    expect(isFoundAt(g(), { string: 3, fret: 1 })).toBe(false);
  });

  it('accepts from a Real Guitar only a Note that the string can sound', () => {
    expect(isFoundBy(g(), 55, standardTuning)).toBe(true);
    expect(isFoundBy(g(), 67, standardTuning)).toBe(true);
    expect(isFoundBy(g(), 43, standardTuning)).toBe(false);
  });

  it('is worth more the longer the Streak, up to a limit', () => {
    expect([1, 2, 6, 7, 30].map(pointsFor)).toEqual([10, 12, 20, 20, 20]);
  });
});
