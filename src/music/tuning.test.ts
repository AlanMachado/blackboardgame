import { describe, expect, it } from 'vitest';
import { couldBe, isStandard, parseTuning, standardTuning, tuningId } from './tuning';

const dropD = { ...standardTuning, 6: 38 };

describe('a Tuning', () => {
  it('is known by its usual name', () => {
    expect(tuningId(standardTuning)).toBe('standard');
    expect(tuningId(dropD)).toBe('dropD');
    expect(tuningId({ ...standardTuning, 1: 63 })).toBeUndefined();
    expect(isStandard(dropD)).toBe(false);
  });

  it('is read back only when a guitar could have it', () => {
    expect(parseTuning(JSON.parse(JSON.stringify(dropD)))).toEqual(dropD);
    for (const bad of [null, 3, {}, { ...dropD, 1: 'E' }, { ...dropD, 5: 90 }, { ...dropD, 6: 40.5 }]) {
      expect(parseTuning(bad)).toBeUndefined();
    }
  });
});

describe('an open string', () => {
  it('is not mistaken for its neighbours in Standard Tuning', () => {
    for (const string of [2, 3, 4, 5] as const) {
      expect(couldBe(string, standardTuning[string], {})).toBe(true);
      expect(couldBe(string, standardTuning[(string - 1) as 1], {})).toBe(false);
    }
  });

  it('sounds higher than the thicker strings', () => {
    expect(couldBe(5, 38, { 6: 38 })).toBe(false);
    expect(couldBe(5, 45, { 6: 38 })).toBe(true);
    expect(couldBe(6, 43, { 5: 43 })).toBe(false);
  });
});
