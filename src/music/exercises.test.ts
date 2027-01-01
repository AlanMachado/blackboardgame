import { describe, expect, test } from 'vitest';
import { exerciseIds, stepsOf, type ExerciseId } from './exercises';
import { noteAt } from './notes';
import { standardTuning } from './tuning';

const written = (id: ExerciseId) =>
  stepsOf(id).map(({ position, finger }) => `${position.string}:${position.fret}${finger ? `/${finger}` : ''}`);

describe('exercises', () => {
  test('cross the open strings and come back', () => {
    expect(written('crossing').join(' ')).toBe('6:0 5:0 4:0 3:0 2:0 1:0 2:0 3:0 4:0 5:0');
  });

  test('walk across two strings in the spider', () => {
    expect(written('spider').slice(0, 5)).toEqual(['6:5/1', '5:6/2', '6:7/3', '5:8/4', '5:5/1']);
  });

  test('two Notes per string are the A minor pentatonic', () => {
    const notes = stepsOf('twoPerString').map(({ position }) => noteAt(position, standardTuning));
    expect(notes.slice(0, 12)).toEqual([45, 48, 50, 52, 55, 57, 60, 62, 64, 67, 69, 72]);
    expect(notes.slice(12)).toEqual(notes.slice(1, 11).reverse());
  });

  test.each(exerciseIds)('%s keeps one finger on each fret and the pick alternating', (id) => {
    const steps = stepsOf(id);
    for (const { position, finger } of steps) expect(position.fret).toBe(finger ? finger + 4 : 0);
    // An even number, so that starting over still alternates.
    expect(steps.length % 2).toBe(0);
    steps.forEach(({ stroke }, index) => expect(stroke).toBe(index % 2 ? 'up' : 'down'));
  });

  test.each(exerciseIds)('%s never repeats a Note, which a Real Guitar could not tell apart', (id) => {
    const notes = stepsOf(id).map(({ position }) => noteAt(position, standardTuning));
    notes.forEach((note, index) => expect(note).not.toBe(notes[(index + 1) % notes.length]));
  });
});
