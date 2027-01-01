import type { LevelId } from '../music/challenge';
import { fretboardHalfWidth, fretX, positionCentre, type Position } from './geometry';
import { frame, settle, wholeFretboard, type View } from './view';

const margin = 8;

/** Behind the nut, where open strings are marked. */
const openStringSpace = 20;

/** The closest view that still shows this space, whatever the shape of the screen. */
function viewOf(left: number, right: number, halfHeight: number): View {
  const width = right - left + margin * 2;
  const height = (halfHeight + margin) * 2;
  return settle({
    zoom: Math.min(frame.width / width, frame.height / height),
    x: (left + right) / 2,
    y: 0,
  });
}

/** Fret spaces start at the fret before them, so frets 5 to 9 begin at the 4th fret. */
const viewOfFrets = (first: number, last: number) =>
  viewOf(
    first === 1 ? -openStringSpace : fretX(first - 1),
    fretX(last),
    fretboardHalfWidth(fretX(last)),
  );

type Region = {
  id: string;
  view: View;
  /** The first and last fret in it, with 0 for the open strings. */
  frets: readonly [number, number];
};

export const regions = [
  { id: 'whole', view: wholeFretboard, frets: [0, 22] },
  { id: 'frets1to5', view: viewOfFrets(1, 5), frets: [0, 5] },
  { id: 'frets5to9', view: viewOfFrets(5, 9), frets: [5, 9] },
  { id: 'frets9to12', view: viewOfFrets(9, 12), frets: [9, 12] },
  { id: 'frets12to22', view: viewOfFrets(12, 22), frets: [12, 22] },
] as const satisfies readonly Region[];

/** Close enough to read an Open Chord, which never goes past the 3rd fret. */
export const openChordView: View = regions[1].view;

/** Close enough to read an Exercise on a small screen, with the neck lower to leave room for its guide. */
export function exerciseView(positions: readonly Position[], zoom: number): View {
  const places = positions.map((position) => positionCentre(position).x);
  const x = (Math.min(...places) + Math.max(...places)) / 2;
  return settle({ zoom, x, y: -20 });
}

/** As close as a Level allows, with the neck a little lower to leave room for the question. */
export const challengeView = (level: LevelId): View =>
  level === 'wholeFretboard' ? wholeFretboard : settle({ ...regions[1].view, y: -6 });

export type RegionId = (typeof regions)[number]['id'];

const isSame = (a: number, b: number) => Math.abs(a - b) < 0.001;

/** The Region the view is framed on, or none once the Player zooms or moves away from it. */
export const regionOf = (view: View): RegionId | undefined =>
  regions.find(
    (region) =>
      isSame(region.view.zoom, view.zoom) &&
      isSame(region.view.x, view.x) &&
      isSame(region.view.y, view.y),
  )?.id;

/** Whether a Position is in the framed Region or, when none is framed, in the part being shown. */
export function isFramed(position: Position, view: View): boolean {
  const id = regionOf(view);
  const region: Region | undefined = regions.find((other) => other.id === id);
  if (region) {
    const [first, last] = region.frets;
    return position.fret >= first && position.fret <= last;
  }
  return Math.abs(positionCentre(position).x - view.x) <= frame.width / view.zoom / 2;
}
