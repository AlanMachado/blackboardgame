import { describe, expect, it } from 'vitest';
import { lowToHigh, standardTuning, type Tuning } from './tuning';
import { heldPosition, openChordsIn, type OpenChord } from './chords';
import { noteAt } from './notes';

const tunings: Record<string, Tuning> = {
  Standard: standardTuning,
  'Drop D': { ...standardTuning, 6: 38 },
  'half step down': { 6: 39, 5: 44, 4: 49, 3: 54, 2: 58, 1: 63 },
  'Drop C': { 6: 36, 5: 43, 4: 48, 3: 53, 2: 57, 1: 62 },
  'Drop B': { 6: 35, 5: 42, 4: 47, 3: 52, 2: 56, 1: 61 },
  'Open G': { 6: 38, 5: 43, 4: 50, 3: 55, 2: 59, 1: 62 },
  DADGAD: { 6: 38, 5: 45, 4: 50, 3: 55, 2: 57, 1: 62 },
  'one with no name': { 6: 33, 5: 45, 4: 50, 3: 53, 2: 60, 1: 65 },
};

/** The shape as guitarists write it: frets, then fingers, from string 6 to string 1. */
const written = (chord: OpenChord) => {
  const uses = lowToHigh.map((string) => chord.strings[string]);
  const frets = uses.map((use) => (use === 'unused' ? 'x' : use === 'open' ? 0 : use[0]));
  const fingers = uses.map((use) => (typeof use === 'string' ? '-' : use[1]));
  return `${chord.id} ${frets.join('')} ${fingers.join('')}`;
};

describe('Open Chords', () => {
  // As chord books print them, not copied from the output.
  it('are held the usual way in Standard Tuning', () => {
    expect(openChordsIn(standardTuning).map(written)).toEqual([
      'C x32010 -32-1-',
      'D xx0232 ---132',
      'E 022100 -231--',
      'G 320003 21---3',
      'A x02220 --123-',
      'Dm xx0231 ---231',
      'Em 022000 -23---',
      'Am x02210 --231-',
    ]);
  });

  it('use the low string of Drop D', () => {
    const shapes = openChordsIn(tunings['Drop D']!).map(written);
    expect(shapes).toContain('D 000232 ---132');
    expect(shapes).toContain('C x32010 -32-1-');
  });

  it('keep their shapes but change their names half a step down', () => {
    const shapes = openChordsIn(tunings['half step down']!).map(written);
    expect(shapes).toContain('D# 022100 -231--');
    expect(shapes).toContain('G#m x02210 --231-');
  });

  it.each(Object.entries(tunings))('can be held and picked in %s', (_, tuning) => {
    const chords = openChordsIn(tuning);
    expect(chords.length).toBeGreaterThan(0);
    for (const chord of chords) {
      const held = lowToHigh.flatMap((string) => heldPosition(chord, string) ?? []);
      // Root, third and fifth, and nothing else.
      const above = new Set(held.map((position) => (noteAt(position, tuning) - chord.root) % 12));
      expect([...above].sort((a, b) => a - b)).toEqual([0, chord.kind === 'major' ? 4 : 3, 7]);

      // Fingerpicking Patterns need the four thinnest strings.
      expect(held.map(({ string }) => string)).toEqual(expect.arrayContaining([4, 3, 2, 1]));
      expect(held.some(({ fret }) => fret === 0)).toBe(true);

      const fingers = Object.values(chord.strings).flatMap((use) =>
        typeof use === 'string' ? [] : [use[1]],
      );
      expect(new Set(fingers).size).toBe(fingers.length);
      expect(fingers.every((finger) => finger >= 1 && finger <= 3)).toBe(true);
    }
  });
});
