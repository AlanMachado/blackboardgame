import { stringNumbers, type StringNumber } from '../guitar/geometry';
import { heldPosition, type OpenChord } from './chords';

export const pickingFingers = ['thumb', 'index', 'middle', 'ring'] as const;
export type PickingFinger = (typeof pickingFingers)[number];

export type Pick = { finger: PickingFinger; string: StringNumber };

/** `bass` and `highBass` are both played by the thumb, on strings that depend on the chord. */
type Part = 'bass' | 'highBass' | Exclude<PickingFinger, 'thumb'>;

/** Each step lists what is picked at the same moment. Steps are evenly spaced and repeat. */
const steps = {
  rising: [['bass'], ['index'], ['middle'], ['ring']],
  upAndDown: [['bass'], ['index'], ['middle'], ['ring'], ['middle'], ['index']],
  bassAndChord: [
    ['bass'],
    ['index', 'middle', 'ring'],
    ['highBass'],
    ['index', 'middle', 'ring'],
  ],
  steadyThumb: [
    ['bass'],
    ['index'],
    ['highBass'],
    ['middle'],
    ['bass'],
    ['index'],
    ['highBass'],
    ['ring'],
  ],
} as const satisfies Record<string, readonly (readonly Part[])[]>;

export type PatternId = keyof typeof steps;
export const patternIds = Object.keys(steps) as PatternId[];

const fingerStrings = { index: 3, middle: 2, ring: 1 } as const;

function pickOf(part: Part, chord: OpenChord): Pick {
  if (part !== 'bass' && part !== 'highBass') return { finger: part, string: fingerStrings[part] };
  const lowest = [...stringNumbers].reverse().find((string) => heldPosition(chord, string))!;
  return { finger: 'thumb', string: part === 'bass' ? lowest : 4 };
}

/** A Fingerpicking Pattern as it is played over this chord. */
export const picksOn = (id: PatternId, chord: OpenChord): Pick[][] =>
  steps[id].map((parts) => parts.map((part) => pickOf(part, chord)));

/** Seconds from one step to the next. */
export const speeds = { verySlow: 0.9, slow: 0.55, normal: 0.33 } as const;
export type Speed = keyof typeof speeds;
export const speedNames = Object.keys(speeds) as Speed[];
