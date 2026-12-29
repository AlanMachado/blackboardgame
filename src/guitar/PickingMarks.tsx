import type { Pick, PickingFinger } from '../music/patterns';
import { stringY } from './geometry';
import { rowY, textWidth } from './NoteNames';
import { frame, type View } from './view';

/** Between the pickups, where the picking hand usually rests. */
const pickingX = 556;
const largest = 6.4;

type Props = {
  picks: readonly (readonly Pick[])[];
  current: readonly Pick[] | undefined;
  fingerNames: Record<PickingFinger, string>;
  view: View;
  pixelsPerMillimetre: number;
};

/** Which picking-hand finger plays each string, lit up as it picks. */
export function PickingMarks({ picks, current, fingerNames, view, pixelsPerMillimetre }: Props) {
  const readable = 12 / pixelsPerMillimetre;
  // Too small to read on the strings, the names go in taller rows of their own.
  const fits = readable <= largest;
  const size = fits ? Math.max(readable, 5) : readable;
  const strings = new Map(picks.flat().map((pick) => [pick.string, pick.finger]));
  const width =
    Math.max(...Object.values(fingerNames).map((name) => textWidth(name, size))) + size * 1.1;
  const height = size * 1.18;
  // While the view is somewhere else, the names wait at its edge, where the Player can see them.
  const visibleRight = view.x + frame.width / view.zoom / 2;
  const x = Math.min(pickingX, visibleRight - width / 2 - size * 0.6);

  return (
    <g className="picking-marks">
      {[...strings].map(([string, finger]) => {
        const y = fits ? stringY(string, x) : rowY(string, size);
        return (
          <g
            key={string}
            data-picking-string={string}
            data-picking-finger={finger}
            data-picking-now={current?.some((pick) => pick.string === string) ?? false}
          >
            <rect x={x - width / 2} y={y - height / 2} width={width} height={height} rx={height / 2} />
            <text x={x} y={y} dy="0.33em" fontSize={size}>
              {fingerNames[finger]}
            </text>
          </g>
        );
      })}
    </g>
  );
}
