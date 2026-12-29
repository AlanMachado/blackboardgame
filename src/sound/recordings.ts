import type { Note } from '../music/notes';

/** The Notes that were recorded, and their files in `recordings/`. */
export const recordings = [
  { note: 40, file: 'E2' },
  { note: 41, file: 'F2' },
  { note: 45, file: 'A2' },
  { note: 48, file: 'C3' },
  { note: 50, file: 'D3' },
  { note: 52, file: 'E3' },
  { note: 55, file: 'G3' },
  { note: 59, file: 'B3' },
  { note: 61, file: 'Cs4' },
  { note: 64, file: 'E4' },
  { note: 67, file: 'G4' },
  { note: 71, file: 'B4' },
  { note: 72, file: 'C5' },
  { note: 74, file: 'D5' },
  { note: 77, file: 'F5' },
  { note: 80, file: 'Gs5' },
  { note: 82, file: 'As5' },
  { note: 85, file: 'Cs6' },
] as const satisfies readonly { note: Note; file: string }[];

export type RecordingFile = (typeof recordings)[number]['file'];

/** The closest recording to a Note, and how fast to play it so that it sounds that Note. */
export function recordingFor(note: Note): { file: RecordingFile; speed: number } {
  const closest = recordings.reduce((best, candidate) =>
    Math.abs(candidate.note - note) < Math.abs(best.note - note) ? candidate : best,
  );
  return { file: closest.file, speed: 2 ** ((note - closest.note) / 12) };
}
