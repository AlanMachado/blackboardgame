import { describe, expect, it } from 'vitest';
import { stringNumbers } from '../guitar/geometry';
import { recordingFor, recordings } from '../sound/recordings';
import { noteAt, positionsOf } from './notes';
import { standardTuning } from './tuning';

const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const named = (note: number) => `${names[note % 12]}${Math.floor(note / 12) - 1}`;

const everyPosition = stringNumbers.flatMap((string) =>
  Array.from({ length: 23 }, (_, fret) => ({ string, fret })),
);

describe('the Note at a Position', () => {
  it('follows Standard Tuning on the open strings', () => {
    const open = [6, 5, 4, 3, 2, 1].map((string) => named(noteAt({ string: string as 1, fret: 0 }, standardTuning)));
    expect(open).toEqual(['E2', 'A2', 'D3', 'G3', 'B3', 'E4']);
  });

  it.each([
    [6, 5, 'A2'],
    [5, 3, 'C3'],
    [3, 4, 'B3'],
    [2, 1, 'C4'],
    [6, 12, 'E3'],
    [1, 22, 'D6'],
  ] as const)('string %i, fret %i is %s', (string, fret, name) =>
    expect(named(noteAt({ string, fret }, standardTuning))).toBe(name),
  );

  it('sounds the same as the next open string where guitarists tune by ear', () => {
    for (const [string, fret] of [[6, 5], [5, 5], [4, 5], [3, 4], [2, 5]] as const) {
      expect(noteAt({ string, fret }, standardTuning)).toBe(noteAt({ string: (string - 1) as 1, fret: 0 }, standardTuning));
    }
  });
});

describe('the recording for a Note', () => {
  it('sounds the right Note at every Position, at most two semitones from the recording', () => {
    expect(everyPosition).toHaveLength(138);
    for (const position of everyPosition) {
      const { file, speed } = recordingFor(noteAt(position, standardTuning));
      const recorded = recordings.find((recording) => recording.file === file)!.note;
      const shift = 12 * Math.log2(speed);
      expect(recorded + shift).toBeCloseTo(noteAt(position, standardTuning));
      expect(Math.abs(shift)).toBeLessThanOrEqual(2.001);
    }
  });

  it('names each file after its Note', () => {
    for (const { file, note } of recordings) expect(file.replace('s', '#')).toBe(named(note));
  });
});

describe('the Positions of a Note', () => {
  it('are all those that sound it, and no others', () => {
    for (let note = 36; note <= 90; note++) {
      expect(positionsOf(note, standardTuning)).toEqual(everyPosition.filter((position) => noteAt(position, standardTuning) === note));
    }
  });
});
