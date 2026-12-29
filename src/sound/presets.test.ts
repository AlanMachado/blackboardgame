import { describe, expect, it } from 'vitest';
import { controlsOf, parseAdjustments, presetIds, valuesOf } from './presets';

describe('Presets', () => {
  it('each have up to three controls plus volume, and start with Clean', () => {
    expect(presetIds[0]).toBe('clean');
    for (const id of presetIds) {
      const controls = controlsOf(id);
      expect(controls.at(-1)).toBe('volume');
      expect(controls.length).toBeGreaterThan(1);
      expect(controls.length).toBeLessThanOrEqual(4);
    }
  });

  it('keep the original setting of anything the Player did not change', () => {
    expect(valuesOf('overdrive', { overdrive: { drive: 0.9 } })).toEqual({
      drive: 0.9,
      tone: 0.5,
      volume: 0.5,
    });
  });

  it('read back only adjustments that are still valid', () => {
    expect(
      parseAdjustments({
        clean: { bass: 0, treble: 2, drive: 0.4 },
        overdrive: { drive: '1', tone: null },
        kazoo: { volume: 1 },
      }),
    ).toEqual({ clean: { bass: 0 } });
    for (const broken of [null, undefined, 3, 'x', [], { clean: 1 }]) {
      expect(parseAdjustments(broken)).toEqual({});
    }
  });
});
