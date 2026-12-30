import { fretCount, stringNumbers, type Position } from '../guitar/geometry';
import type { Tuning } from './tuning';

/** A pitch in a specific octave, as its MIDI number: E4 is 64, and each semitone adds 1. */
export type Note = number;

/** Each fret raises the open string by one semitone. */
export const noteAt = ({ string, fret }: Position, tuning: Tuning): Note => tuning[string] + fret;

/** Every Position that sounds this Note. A Note outside the Virtual Guitar's range has none. */
export const positionsOf = (note: Note, tuning: Tuning): Position[] =>
  stringNumbers
    .map((string) => ({ string, fret: note - tuning[string] }))
    .filter(({ fret }) => fret >= 0 && fret <= fretCount);
