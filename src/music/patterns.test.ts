import { describe, expect, it } from 'vitest';
import { heldPosition, openChordsIn } from './chords';
import { standardTuning } from './tuning';
import { patternIds, picksOn } from './patterns';

const openChords = openChordsIn(standardTuning);
const chordNamed = (id: string) => openChords.find((chord) => chord.id === id)!;

const written = (steps: ReturnType<typeof picksOn>) =>
  steps.map((picks) => picks.map(({ finger, string }) => `${finger[0]}${string}`).join('+')).join(' ');

describe('Fingerpicking Patterns', () => {
  it('give the thumb the low strings and one string to each other finger', () => {
    expect(written(picksOn('rising', chordNamed('C')))).toBe('t5 i3 m2 r1');
    expect(written(picksOn('upAndDown', chordNamed('G')))).toBe('t6 i3 m2 r1 m2 i3');
    expect(written(picksOn('bassAndChord', chordNamed('Am')))).toBe('t5 i3+m2+r1 t4 i3+m2+r1');
    expect(written(picksOn('steadyThumb', chordNamed('Em')))).toBe('t6 i3 t4 m2 t6 i3 t4 r1');
  });

  it('start on the Root and only pick strings that belong to the chord', () => {
    for (const chord of openChords) {
      for (const id of patternIds) {
        const steps = picksOn(id, chord);
        expect(chord.strings[steps[0]![0]!.string]).not.toBe('unused');
        for (const { string } of steps.flat()) expect(heldPosition(chord, string)).toBeDefined();
      }
    }
  });
});
