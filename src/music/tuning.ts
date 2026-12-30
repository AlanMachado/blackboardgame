import { stringNumbers, type StringNumber } from '../guitar/geometry';
import type { Note } from './notes';

/** The Note of each open string. */
export type Tuning = Readonly<Record<StringNumber, Note>>;

/** Strings in the order guitarists name a Tuning, from the thickest to the thinnest. */
export const lowToHigh: readonly StringNumber[] = [6, 5, 4, 3, 2, 1];

const tuning = (...notes: readonly [Note, Note, Note, Note, Note, Note]): Tuning => ({
  6: notes[0], 5: notes[1], 4: notes[2], 3: notes[3], 2: notes[4], 1: notes[5],
});

/** E A D G B E. */
export const standardTuning = tuning(40, 45, 50, 55, 59, 64);

const namedTunings = {
  standard: standardTuning,
  halfStepDown: tuning(39, 44, 49, 54, 58, 63),
  wholeStepDown: tuning(38, 43, 48, 53, 57, 62),
  dropD: tuning(38, 45, 50, 55, 59, 64),
  dropCSharp: tuning(37, 44, 49, 54, 58, 63),
  dropC: tuning(36, 43, 48, 53, 57, 62),
  dropB: tuning(35, 42, 47, 52, 56, 61),
  openD: tuning(38, 45, 50, 54, 57, 62),
  openG: tuning(38, 43, 50, 55, 59, 62),
  dadgad: tuning(38, 45, 50, 55, 57, 62),
};

export type TuningId = keyof typeof namedTunings;

const isSame = (one: Tuning, other: Tuning) =>
  stringNumbers.every((string) => one[string] === other[string]);

/** The Tuning's usual name, if it has one. */
export const tuningId = (played: Tuning): TuningId | undefined =>
  (Object.keys(namedTunings) as TuningId[]).find((id) => isSame(namedTunings[id], played));

export const isStandard = (played: Tuning) => isSame(played, standardTuning);

/** Strings are often tuned far down, but break when tuned far up. In semitones. */
const furthestDown = 7;
const furthestUp = 3;

/**
 * Whether an open string could be tuned to this Note, given the others known so far. This is how a
 * neighbouring string played by mistake is noticed.
 */
export function couldBe(string: StringNumber, note: Note, others: Partial<Tuning>): boolean {
  const usual = standardTuning[string];
  if (note < usual - furthestDown || note > usual + furthestUp) return false;
  return stringNumbers.every((other) => {
    const known = others[other];
    if (known === undefined || other === string) return true;
    return other > string ? known < note : known > note;
  });
}

/** Reads a saved Tuning, or nothing if it is not one a guitar could have. */
export function parseTuning(saved: unknown): Tuning | undefined {
  if (typeof saved !== 'object' || saved === null) return undefined;
  const notes = saved as Partial<Tuning>;
  const valid = stringNumbers.every(
    (string) => Number.isInteger(notes[string]) && couldBe(string, notes[string]!, notes),
  );
  return valid
    ? tuning(notes[6]!, notes[5]!, notes[4]!, notes[3]!, notes[2]!, notes[1]!)
    : undefined;
}
