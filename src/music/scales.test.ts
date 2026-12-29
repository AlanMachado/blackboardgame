import { describe, expect, it } from 'vitest';
import { letters, noteName } from './noteNames';
import { isInScale, isRoot, roots, scaleKinds, type ScaleKind } from './scales';

const octaveFrom = (root: number) => Array.from({ length: 12 }, (_, step) => 60 + root + step);

const spelled = (root: number, kind: ScaleKind) =>
  octaveFrom(root)
    .filter((note) => isInScale(note, { root, kind }))
    .map((note) => noteName(note, letters))
    .join(' ');

describe('Scales', () => {
  it.each([
    [0, 'major', 'C D E F G A B'],
    [7, 'major', 'G A B C D E F#'],
    [4, 'major', 'E F# G# A B C# D#'],
    [9, 'naturalMinor', 'A B C D E F G'],
    [4, 'naturalMinor', 'E F# G A B C D'],
    [0, 'majorPentatonic', 'C D E G A'],
    [9, 'minorPentatonic', 'A C D E G'],
    [4, 'minorPentatonic', 'E G A B D'],
    [9, 'blues', 'A C D D# E G'],
    [4, 'blues', 'E G A A# B D'],
  ] as const)('root %i %s is %s', (root, kind, notes) => expect(spelled(root, kind)).toBe(notes));

  it('keep the same pattern from all 12 Roots, in every octave', () => {
    for (const kind of scaleKinds) {
      const pattern = octaveFrom(0).map((note) => isInScale(note, { root: 0, kind }));
      for (const root of roots) {
        expect(octaveFrom(root).map((note) => isInScale(note, { root, kind }))).toEqual(pattern);
        for (let note = 40; note <= 74; note++) {
          expect(isInScale(note, { root, kind })).toBe(isInScale(note + 12, { root, kind }));
          expect(isRoot(note, { root, kind })).toBe(note % 12 === root);
        }
      }
    }
  });
});
