import { memo } from 'react';
import { heldPosition, type OpenChord } from '../music/chords';
import { noteName } from '../music/noteNames';
import { noteAt } from '../music/notes';
import type { Tuning } from '../music/tuning';
import { isInScale, isRoot, type Scale } from '../music/scales';
import {
  fretNumbers,
  fretX,
  positionCentre,
  stringNumbers,
  stringY,
  type Position,
  type StringNumber,
} from './geometry';
import { frame } from './view';

/** Below this height in pixels, letters stop being readable. */
const smallestText = 8.5;
const comfortableText = 11;

/** In millimetres. Larger would touch the next string; smaller is not needed when zoomed in. */
const largestOnString = 7;
const smallestOnString = 4.4;

/** How names are drawn at the current size of the guitar on screen. */
export type NameStyle = {
  /** Whether a name fits on its own string. If not, it is written beside the neck. */
  fits: boolean;
  /** Text size in millimetres, on a string and beside the neck. */
  size: number;
  besideSize: number;
};

export function nameStyleFor(pixelsPerMillimetre: number): NameStyle {
  const size = Math.min(
    largestOnString,
    Math.max(smallestOnString, comfortableText / pixelsPerMillimetre),
  );
  return {
    fits: largestOnString * pixelsPerMillimetre >= smallestText,
    size: Math.round(size * 100) / 100,
    besideSize: 13 / pixelsPerMillimetre,
  };
}

const characterWidth = (character: string) =>
  'il'.includes(character) ? 0.3 : character === character.toLowerCase() ? 0.56 : 0.68;

export const textWidth = (name: string, size: number) =>
  [...name].reduce((width, character) => width + characterWidth(character), 0) * size;

/** The room for a name between two frets. */
const roomAt = (fret: number) => (fret === 0 ? 17 : fretX(fret) - fretX(fret - 1) - 2.4);

type NameProps = { position: Position; name: string; size: number };

function Name({ position, name, size }: NameProps) {
  const { x, y } = positionCentre(position);
  const room = roomAt(position.fret);
  return (
    <text
      x={x}
      y={y}
      dy="0.35em"
      fontSize={size}
      // Long names are narrowed to fit the smallest frets.
      {...(textWidth(name, size) > room && {
        textLength: room,
        lengthAdjust: 'spacingAndGlyphs' as const,
      })}
    >
      {name}
    </text>
  );
}

/** Six names in their own rows, so that a Strum's names never cover each other. */
export const rowY = (string: StringNumber, size: number) => (string - 3.5) * size * 1.25;

type NamesProps = { names: readonly string[]; size: number; tuning: Tuning };

/** Left of where an open string is marked, so that its mark does not cover the name. */
const openNameX = -24;

type OpenStringNamesProps = { names: readonly string[]; style: NameStyle; tuning: Tuning };

/** The names of the open strings, at the start of each one. */
export const OpenStringNames = memo(function OpenStringNames({ names, style, tuning }: OpenStringNamesProps) {
  const size = style.fits ? style.size : style.besideSize;
  return (
    <g className="note-names" fontSize={size}>
      {stringNumbers.map((string) => {
        const name = noteName(noteAt({ string, fret: 0 }, tuning), names);
        return (
          <text
            key={string}
            data-name-string={string}
            data-name-fret={0}
            x={style.fits ? openNameX : frame.x + 2 + textWidth(name, size) / 2}
            y={style.fits ? stringY(string, 0) : rowY(string, size)}
            dy="0.35em"
          >
            {name}
          </text>
        );
      })}
    </g>
  );
});

const everyPosition: readonly Position[] = stringNumbers.flatMap((string) =>
  [0, ...fretNumbers].map((fret) => ({ string, fret })),
);

/** The size of a mark that holds a name, no wider than the fret allows. */
function markAround(position: Position, name: string, size: number) {
  const height = Math.max(size * 1.15, 6.4);
  const width = textWidth(name, size) + size * 0.5;
  return { height, width: Math.max(height, Math.min(width, roomAt(position.fret) + 1.6)) };
}

type ScaleMarksProps = {
  scale: Scale;
  tuning: Tuning;
  /** Left out when the marks carry no names. */
  names: readonly string[] | undefined;
  size: number;
};

/** Marks every Position in a Scale: Roots are square and the others round. */
export const ScaleMarks = memo(function ScaleMarks({ scale, tuning, names, size }: ScaleMarksProps) {
  return (
    <g className="scale-marks">
      {everyPosition
        .filter((position) => isInScale(noteAt(position, tuning), scale))
        .map((position) => {
          const { string, fret } = position;
          const note = noteAt(position, tuning);
          const name = names && noteName(note, names);
          const { x, y } = positionCentre(position);
          const { width, height } = name
            ? markAround(position, name, size)
            : { width: 6.4, height: 6.4 };
          const root = isRoot(note, scale);
          return (
            <g
              key={`${string} ${fret}`}
              className={root ? 'root' : undefined}
              data-scale-string={string}
              data-scale-fret={fret}
              data-root={root}
            >
              <rect
                x={x - width / 2}
                y={y - height / 2}
                width={width}
                height={height}
                rx={root ? 0.6 : height / 2}
              />
              {name && (
                <g data-name-string={string} data-name-fret={fret}>
                  <Name position={position} name={name} size={size} />
                </g>
              )}
            </g>
          );
        })}
    </g>
  );
});

/** The name of every Position, except those that already have a Scale's or an Open Chord's mark. */
export const EveryName = memo(function EveryName({
  names,
  size,
  tuning,
  scale,
  chord,
}: NamesProps & { scale: Scale | undefined; chord: OpenChord | undefined }) {
  return (
    <g className="note-names" data-beside-marks={scale !== undefined || chord !== undefined}>
      {everyPosition
        .filter((position) => !scale || !isInScale(noteAt(position, tuning), scale))
        .filter(
          ({ string, fret }) => !chord || (heldPosition(chord, string)?.fret ?? 0) !== fret,
        )
        .map((position) => {
          const { string, fret } = position;
          return (
            <g key={`${string} ${fret}`} data-name-string={string} data-name-fret={fret}>
              <Name position={position} name={noteName(noteAt(position, tuning), names)} size={size} />
            </g>
          );
        })}
    </g>
  );
});

/** The name on the mark of a sounded Position, or beside it when there is no room. */
export function SoundedName({
  position,
  tuning,
  names,
  style: { fits, size: sizeOnString, besideSize },
}: {
  position: Position;
  tuning: Tuning;
  names: readonly string[];
  style: NameStyle;
}) {
  const size = fits ? sizeOnString : besideSize;
  const name = noteName(noteAt(position, tuning), names);
  const centre = positionCentre(position);

  if (!fits) {
    const width = textWidth(name, size) + size * 0.5;
    const x = centre.x + size * 0.8;
    const y = rowY(position.string, size);
    return (
      <g className="sounded-name">
        <rect x={x} y={y - size * 0.6} width={width} height={size * 1.2} rx={size * 0.35} />
        <text x={x + width / 2} y={y} dy="0.35em" fontSize={size}>
          {name}
        </text>
      </g>
    );
  }

  const { width, height } = markAround(position, name, size);
  return (
    <g className="sounded-name">
      <rect
        x={centre.x - width / 2}
        y={centre.y - height / 2}
        width={width}
        height={height}
        rx={height * 0.45}
      />
      <Name position={position} name={name} size={size} />
    </g>
  );
}
