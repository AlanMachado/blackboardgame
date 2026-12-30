import { noteName } from '../music/noteNames';
import { positionsOf, type Note } from '../music/notes';
import type { Tuning } from '../music/tuning';
import { positionCentre } from './geometry';
import { textWidth } from './NoteNames';
import { isFramed } from './regions';
import type { View } from './view';

type Props = {
  note: Note;
  tuning: Tuning;
  view: View;
  /** Left out when names are hidden or do not fit on the strings. */
  names: readonly string[] | undefined;
  size: number;
};

/**
 * Everywhere the Detected Note can be played, because the string used cannot be known.
 * Positions in the framed Region are filled, and the others are only outlined.
 */
export function DetectedMarks({ note, tuning, view, names, size }: Props) {
  const name = names && noteName(note, names);
  return (
    <g className="detected-marks">
      {positionsOf(note, tuning).map((position) => {
        const { x, y } = positionCentre(position);
        const framed = isFramed(position, view);
        const height = framed ? 8.4 : 6.4;
        const width = framed && name ? Math.max(height, textWidth(name, size) + 3) : height;
        return (
          <g
            key={position.string}
            data-detected-string={position.string}
            data-detected-fret={position.fret}
            data-framed={framed}
          >
            <rect
              x={x - width / 2}
              y={y - height / 2}
              width={width}
              height={height}
              rx={height / 2}
            />
            {framed && name && (
              <text x={x} y={y} dy="0.35em" fontSize={size}>
                {name}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}
