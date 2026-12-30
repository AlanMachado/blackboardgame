import type { Position, StringNumber } from '../guitar/geometry';
import { letters, noteName } from './noteNames';
import { lowToHigh, type Tuning } from './tuning';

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

/** What a string sounds while the chord is held, or nothing if it is not part of the shape. */
export function heldPosition({ strings }: OpenChord, string: StringNumber): Position | undefined {
  const use = strings[string];
  if (use === 'unused') return undefined;
  return { string, fret: use === 'open' ? 0 : use[0] };
}

/** The chords beginners learn first, offered in every Tuning that has a shape for them. */
const usual = ['C', 'D', 'E', 'G', 'A', 'Dm', 'Em', 'Am'];

/** A shape is comfortable with no finger past this fret. */
const lastFret = 3;
const fingers = 3;

/** For each kind, how far its three Notes are above the Root. */
const kinds: Record<ChordKind, readonly number[]> = { major: [0, 4, 7], minor: [0, 3, 7] };

/** Lower is better, compared from the first number on. */
type Rank = readonly number[];

const isBetter = (one: Rank, other: Rank) => {
  const index = one.findIndex((value, at) => value !== other[at]);
  return index >= 0 && one[index]! < other[index]!;
};

/** The easiest shape for a chord in this Tuning, with an open string and the Root lowest if possible. */
function shapeFor(root: number, kind: ChordKind, tuning: Tuning): { frets: number[]; rootLowest: boolean } | undefined {
  const wanted = kinds[kind].map((step) => (root + step) % 12);
  let best: { frets: number[]; rank: Rank } | undefined;

  /** Goes from string 1 towards string 6. Only the thickest strings may be left out. */
  const extend = (frets: readonly number[]) => {
    const pressed = frets.filter((fret) => fret > 0).length;
    if (pressed > fingers) return;
    const names = frets.map((fret, index) => (tuning[(index + 1) as StringNumber] + fret) % 12);
    if (frets.length >= 4 && pressed < frets.length && wanted.every((name) => names.includes(name))) {
      const rank = [
        names.at(-1) === root ? 0 : 1,
        -frets.length,
        pressed,
        frets.reduce((sum, fret) => sum + fret, 0),
      ];
      if (!best || isBetter(rank, best.rank)) best = { frets: [...frets], rank };
    }
    if (frets.length === 6) return;
    const open = tuning[(frets.length + 1) as StringNumber];
    for (let fret = 0; fret <= lastFret; fret++) {
      if (wanted.includes((open + fret) % 12)) extend([...frets, fret]);
    }
  };
  extend([]);
  return best && { frets: best.frets, rootLowest: best.rank[0] === 0 };
}

/** Gives the lowest frets the first fingers, going from thick strings to thin ones on the same fret. */
function withFingers(frets: readonly number[]): Record<StringNumber, StringUse> {
  const pressed = lowToHigh
    .filter((string) => (frets[string - 1] ?? 0) > 0)
    .sort((one, other) => frets[one - 1]! - frets[other - 1]!);
  // With fingers to spare, the hand stays where each finger has its own fret.
  const first = pressed[0] ? Math.min(frets[pressed[0] - 1]!, fingers - pressed.length + 1) : 1;
  const use = (string: StringNumber): StringUse => {
    const fret = frets[string - 1];
    if (fret === undefined) return 'unused';
    return fret === 0 ? 'open' : [fret, (first + pressed.indexOf(string)) as Finger];
  };
  return { 6: use(6), 5: use(5), 4: use(4), 3: use(3), 2: use(2), 1: use(1) };
}

/**
 * The Open Chords of a Tuning, named by how they really sound. In Standard Tuning these are the
 * usual ones, and other Tunings add those whose Root can be the lowest Note.
 */
export function openChordsIn(tuning: Tuning): readonly OpenChord[] {
  return (['major', 'minor'] as const).flatMap((kind) =>
    Array.from({ length: 12 }, (_, root): OpenChord[] => {
      const id = `${noteName(root, letters)}${kind === 'minor' ? 'm' : ''}`;
      const shape = shapeFor(root, kind, tuning);
      if (!shape || !(shape.rootLowest || usual.includes(id))) return [];
      return [{ id, root, kind, strings: withFingers(shape.frets) }];
    }).flat(),
  );
}
