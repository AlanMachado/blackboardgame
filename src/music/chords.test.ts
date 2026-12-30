import { describe, expect, it } from 'vitest';
import { stringNumbers } from '../guitar/geometry';
import { heldPosition, openChords } from './chords';
import { letters, noteName } from './noteNames';
import { noteAt } from './notes';
import { standardTuning } from './tuning';

/** The Notes from the lowest string to the highest, worked out by hand. */
const expected: Record<string, string> = {
  C: 'C E G C E',
  D: 'D A D F#',
  E: 'E B E G# B E',
  G: 'G B D G B G',
  A: 'A E A C# E',
  Dm: 'D A D F',
  Em: 'E B E G B E',
  Am: 'A E A C E',
};

const notesOf = (chord: (typeof openChords)[number]) =>
  [...stringNumbers].reverse().flatMap((string) => {
    const position = heldPosition(chord, string);
    return position ? [noteAt(position, standardTuning)] : [];
  });

describe('Open Chords', () => {
  it('are the common major and minor ones', () => {
    expect(openChords.map(({ id }) => id).sort()).toEqual(Object.keys(expected).sort());
  });

  it.each(openChords.map((chord) => [chord.id, chord] as const))('%s', (id, chord) => {
    const notes = notesOf(chord);
    expect(notes.map((note) => noteName(note, letters)).join(' ')).toBe(expected[id]);

    // Root, third and fifth, and nothing else.
    const above = new Set(notes.map((note) => (note - chord.root) % 12));
    expect([...above].sort((a, b) => a - b)).toEqual([0, chord.kind === 'major' ? 4 : 3, 7]);
    expect(notes[0]! % 12).toBe(chord.root);

    const uses = Object.values(chord.strings);
    expect(uses).toContain('open');
    const fingers = uses.flatMap((use) => (typeof use === 'string' ? [] : [use[1]]));
    expect(new Set(fingers).size).toBe(fingers.length);
  });
});
