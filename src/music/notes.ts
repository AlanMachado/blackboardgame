import type { Position, StringNumber } from '../guitar/geometry';

/** A pitch in a specific octave, as its MIDI number: E4 is 64, and each semitone adds 1. */
export type Note = number;

/** Standard Tuning: the Note of each open string, E A D G B E from string 6 to string 1. */
const openStrings: Record<StringNumber, Note> = { 6: 40, 5: 45, 4: 50, 3: 55, 2: 59, 1: 64 };

/** Each fret raises the open string by one semitone. */
export const noteAt = ({ string, fret }: Position): Note => openStrings[string] + fret;
