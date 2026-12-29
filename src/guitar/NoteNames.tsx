import { memo } from 'react';
import { noteName } from '../music/noteNames';
import { noteAt } from '../music/notes';
import {
  fretNumbers,
  fretX,
  positionCentre,
  stringNumbers,
  type Position,
  type StringNumber,
} from './geometry';
import { tuningPosts } from './outlines';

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

const textWidth = (name: string, size: number) =>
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
const rowY = (string: StringNumber, size: number) => (string - 3.5) * size * 1.25;

type NamesProps = { names: readonly string[]; size: number };

/** The names of the open strings, beside the tuner each one ends at. */
export const OpenStringNames = memo(function OpenStringNames({ names, size }: NamesProps) {
  return (
    <g className="string-names" fontSize={size}>
      {stringNumbers.map((string) => {
        const { x, y } = tuningPosts[string];
        return (
          <text
            key={string}
            data-name-string={string}
            data-name-fret={0}
            x={x}
            y={Math.sign(y) * (70 + size / 2)}
            dy="0.35em"
          >
            {noteName(noteAt({ string, fret: 0 }), names)}
          </text>
        );
      })}
    </g>
  );
});

/** The name of every Position. */
export const EveryName = memo(function EveryName({ names, size }: NamesProps) {
  return (
    <g className="note-names">
      {stringNumbers.flatMap((string) =>
        [0, ...fretNumbers].map((fret) => {
          const position = { string, fret };
          return (
            <g key={`${string} ${fret}`} data-name-string={string} data-name-fret={fret}>
              <Name position={position} name={noteName(noteAt(position), names)} size={size} />
            </g>
          );
        }),
      )}
    </g>
  );
});

/** The name on the mark of a sounded Position, or beside it when there is no room. */
export function SoundedName({
  position,
  names,
  style: { fits, size: sizeOnString, besideSize },
}: {
  position: Position;
  names: readonly string[];
  style: NameStyle;
}) {
  const size = fits ? sizeOnString : besideSize;
  const name = noteName(noteAt(position), names);
  const centre = positionCentre(position);
  const width = textWidth(name, size) + size * 0.5;

  if (!fits) {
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

  const height = Math.max(size * 1.15, 6.4);
  const fitted = Math.max(height, Math.min(width, roomAt(position.fret) + 1.6));
  return (
    <g className="sounded-name">
      <rect
        x={centre.x - fitted / 2}
        y={centre.y - height / 2}
        width={fitted}
        height={height}
        rx={height * 0.45}
      />
      <Name position={position} name={name} size={size} />
    </g>
  );
}
