import type { Position, StringNumber } from '../guitar/geometry';

/** The fingers of the hand on the neck: 1 is the index, 2 the middle and 3 the ring finger. */
export type Finger = 1 | 2 | 3;

/** How a string is used: a fret and the finger that presses it, open, or not played. */
type StringUse = readonly [fret: number, finger: Finger] | 'open' | 'unused';

export type ChordKind = 'major' | 'minor';

export type OpenChord = {
  id: string;
  /** Semitones above C. */
  root: number;
  kind: ChordKind;
  strings: Readonly<Record<StringNumber, StringUse>>;
};

const chord = (
  id: string,
  root: number,
  kind: ChordKind,
  // From string 6 to string 1, the way guitarists read a shape.
  shape: readonly [StringUse, StringUse, StringUse, StringUse, StringUse, StringUse],
): OpenChord => ({
  id,
  root,
  kind,
  strings: { 6: shape[0], 5: shape[1], 4: shape[2], 3: shape[3], 2: shape[4], 1: shape[5] },
});

export const openChords: readonly OpenChord[] = [
  chord('C', 0, 'major', ['unused', [3, 3], [2, 2], 'open', [1, 1], 'open']),
  chord('D', 2, 'major', ['unused', 'unused', 'open', [2, 1], [3, 3], [2, 2]]),
  chord('E', 4, 'major', ['open', [2, 2], [2, 3], [1, 1], 'open', 'open']),
  chord('G', 7, 'major', [[3, 2], [2, 1], 'open', 'open', 'open', [3, 3]]),
  chord('A', 9, 'major', ['unused', 'open', [2, 1], [2, 2], [2, 3], 'open']),
  chord('Dm', 2, 'minor', ['unused', 'unused', 'open', [2, 2], [3, 3], [1, 1]]),
  chord('Em', 4, 'minor', ['open', [2, 2], [2, 3], 'open', 'open', 'open']),
  chord('Am', 9, 'minor', ['unused', 'open', [2, 2], [2, 3], [1, 1], 'open']),
];

/** What a string sounds while the chord is held, or nothing if it is not part of the shape. */
export function heldPosition({ strings }: OpenChord, string: StringNumber): Position | undefined {
  const use = strings[string];
  if (use === 'unused') return undefined;
  return { string, fret: use === 'open' ? 0 : use[0] };
}
