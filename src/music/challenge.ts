import { fretCount, stringNumbers, type Position, type StringNumber } from '../guitar/geometry';
import { noteAt, type Note } from './notes';
import type { Tuning } from './tuning';

/** How much of the Fretboard a Round asks about, from the easiest to the hardest. */
export const levelIds = ['openStrings', 'frets1to5', 'wholeFretboard'] as const;
export type LevelId = (typeof levelIds)[number];

/** A Note to find, in any octave. */
export type Target = {
  /** Which of the 12 Notes from C, without an octave. */
  note: Note;
  /** The string to find it on, left out when finding the string is the question. */
  string: StringNumber | undefined;
  /** Every Position that answers it. */
  places: readonly Position[];
};

const withoutOctave = (note: Note): Note => note % 12;

/** C, D, E, F, G, A and B, which a beginner learns before the sharps. */
const naturals: readonly Note[] = [0, 2, 4, 5, 7, 9, 11];

function onString(string: StringNumber, tuning: Tuning, first: number, last: number): Target[] {
  const all = Array.from({ length: fretCount + 1 }, (_, fret): Position => ({ string, fret }));
  const nameAt = (position: Position) => withoutOctave(noteAt(position, tuning));
  return [...new Set(all.slice(first, last + 1).map(nameAt))].map((note) => ({
    note,
    string,
    places: all.filter((position) => nameAt(position) === note),
  }));
}

/** Everything a Level can ask for. */
export function targetsOf(level: LevelId, tuning: Tuning): Target[] {
  switch (level) {
    case 'openStrings': {
      const open = stringNumbers.map((string): Position => ({ string, fret: 0 }));
      const nameAt = (position: Position) => withoutOctave(noteAt(position, tuning));
      return [...new Set(open.map(nameAt))].map((note) => ({
        note,
        string: undefined,
        places: open.filter((position) => nameAt(position) === note),
      }));
    }
    case 'frets1to5':
      return stringNumbers
        .flatMap((string) => onString(string, tuning, 1, 5))
        .filter(({ note }) => naturals.includes(note));
    case 'wholeFretboard':
      return stringNumbers.flatMap((string) => onString(string, tuning, 0, fretCount));
  }
}

/**
 * Picks what to ask next. It is never the same Note twice in a row, so a string still ringing from
 * the last answer cannot answer this one too.
 */
export function nextTarget(targets: readonly Target[], last: Target | undefined, random = Math.random): Target {
  const others = targets.filter(({ note }) => note !== last?.note);
  return others[Math.floor(random() * others.length)]!;
}

export const isFoundAt = ({ places }: Target, { string, fret }: Position) =>
  places.some((place) => place.string === string && place.fret === fret);

/** For a Real Guitar, whose string cannot be known. */
export const isFoundBy = ({ places }: Target, note: Note, tuning: Tuning) =>
  places.some((place) => noteAt(place, tuning) === note);

/** Ten points for a right answer, and two more for each one before it in the Streak, up to twenty. */
export const pointsFor = (streak: number) => Math.min(20, 8 + streak * 2);
