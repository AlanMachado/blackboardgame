import type { Note } from './notes';

/** How Notes are labelled, chosen separately from the display language. */
export const noteNamings = ['letters', 'solfege'] as const;
export type NoteNaming = (typeof noteNamings)[number];

export const letters = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const;

/** For each of the 12 semitones from C: which of the seven names it uses, and whether it is sharp. */
const spelling: readonly [name: number, sharp: boolean][] = [
  [0, false], [0, true], [1, false], [1, true], [2, false], [3, false],
  [3, true], [4, false], [4, true], [5, false], [5, true], [6, false],
];

/** A Note's name without its octave. `names` are the seven names from C upwards. */
export function noteName(note: Note, names: readonly string[]): string {
  const [name, sharp] = spelling[note % 12]!;
  return `${names[name]}${sharp ? '#' : ''}`;
}
