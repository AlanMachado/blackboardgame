import type { ExerciseStep } from '../music/exercises';
import { positionCentre } from './geometry';

const markSize = 7;
const nowSize = 8.6;
const numberSize = 6;

type Props = {
  steps: readonly ExerciseStep[];
  /** Which step to play now, if any. */
  current: number | undefined;
};

/** Every Position of an Exercise with the finger that presses it, and the one to play now. */
export function ExerciseMarks({ steps, current }: Props) {
  const keyOf = ({ position }: ExerciseStep) => `${position.string}:${position.fret}`;
  const now = current === undefined ? undefined : steps[current];
  const places = new Map(steps.map((step) => [keyOf(step), step]));
  return (
    <g className="exercise-marks">
      {[...places].map(([key, { position, finger }]) => {
        const { x, y } = positionCentre(position);
        const isNow = now !== undefined && keyOf(now) === key;
        const size = isNow ? nowSize : markSize;
        return (
          <g
            key={key}
            className={finger ? 'pressed' : 'open'}
            data-exercise-string={position.string}
            data-exercise-fret={position.fret}
            data-exercise-now={isNow}
          >
            <rect x={x - size / 2} y={y - size / 2} width={size} height={size} rx={size / 2} />
            {finger && (
              <text x={x} y={y} dy="0.35em" fontSize={numberSize}>
                {finger}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}
