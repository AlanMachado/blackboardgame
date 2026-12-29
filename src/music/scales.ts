import type { Note } from './notes';

/** Each Scale as semitones above its Root. */
const intervals = {
  major: [0, 2, 4, 5, 7, 9, 11],
  naturalMinor: [0, 2, 3, 5, 7, 8, 10],
  majorPentatonic: [0, 2, 4, 7, 9],
  minorPentatonic: [0, 3, 5, 7, 10],
  blues: [0, 3, 5, 6, 7, 10],
} as const satisfies Record<string, readonly number[]>;

export type ScaleKind = keyof typeof intervals;
export const scaleKinds = Object.keys(intervals) as ScaleKind[];

/** The 12 possible Roots, as semitones above C. */
export const roots = Array.from({ length: 12 }, (_, semitones) => semitones);

export type Scale = { root: number; kind: ScaleKind };

const aboveRoot = (note: Note, { root }: Scale) => (((note - root) % 12) + 12) % 12;

export const isRoot = (note: Note, scale: Scale) => aboveRoot(note, scale) === 0;

export const isInScale = (note: Note, scale: Scale) =>
  (intervals[scale.kind] as readonly number[]).includes(aboveRoot(note, scale));
