/** Every control is stored from 0 to 1, and these are its original settings. */
export const presets = {
  clean: { bass: 0.5, middle: 0.5, treble: 0.5, volume: 0.5 },
  crunch: { drive: 0.5, bass: 0.5, treble: 0.5, volume: 0.5 },
  overdrive: { drive: 0.5, tone: 0.5, volume: 0.5 },
  distortion: { drive: 0.5, middle: 0.5, tone: 0.5, volume: 0.5 },
  fuzz: { drive: 0.5, tone: 0.5, volume: 0.5 },
  chorus: { speed: 0.4, depth: 0.5, volume: 0.5 },
  phaser: { speed: 0.35, depth: 0.7, volume: 0.5 },
  tremolo: { speed: 0.6, depth: 0.7, volume: 0.5 },
  delay: { time: 0.65, repeats: 0.5, mix: 0.5, volume: 0.5 },
  reverb: { size: 0.5, tone: 0.5, mix: 0.5, volume: 0.5 },
} as const satisfies Record<string, Readonly<Record<string, number>> & { volume: number }>;

export type PresetId = keyof typeof presets;
export const presetIds = Object.keys(presets) as PresetId[];

type ControlOf<Id extends PresetId> = Id extends PresetId ? keyof (typeof presets)[Id] : never;
export type ControlId = ControlOf<PresetId>;

export const controlsOf = (id: PresetId) => Object.keys(presets[id]) as ControlId[];

export type ControlValues = Partial<Record<ControlId, number>>;

/** What the Player changed on each Preset. Anything left out is at its original setting. */
export type Adjustments = Partial<Record<PresetId, ControlValues>>;

export const valuesOf = (id: PresetId, adjustments: Adjustments): ControlValues => ({
  ...presets[id],
  ...adjustments[id],
});

/** Reads saved adjustments, ignoring anything missing or no longer valid. */
export function parseAdjustments(saved: unknown): Adjustments {
  const adjustments: Adjustments = {};
  if (typeof saved !== 'object' || saved === null) return adjustments;
  for (const id of presetIds) {
    const savedValues = (saved as Record<string, unknown>)[id];
    if (typeof savedValues !== 'object' || savedValues === null) continue;
    const values: ControlValues = {};
    for (const control of controlsOf(id)) {
      const value = (savedValues as Record<string, unknown>)[control];
      if (typeof value === 'number' && value >= 0 && value <= 1) values[control] = value;
    }
    if (Object.keys(values).length > 0) adjustments[id] = values;
  }
  return adjustments;
}
