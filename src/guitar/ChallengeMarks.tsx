import { stringThickness } from './Drawing';
import { fretX, positionCentre, scaleLength, stringY, type Position, type StringNumber } from './geometry';

const markSize = 8.6;

type Props = {
  /** The string a Note has to be found on, if the question says so. */
  string: StringNumber | undefined;
  /** Where the Note is, once the Player needs help. */
  help: readonly Position[];
};

/** Shows which string is meant, for a Player who does not know their numbers yet. */
export function ChallengeMarks({ string, help }: Props) {
  return (
    <g className="challenge-marks">
      {string && (
        <path
          data-asked-string={string}
          d={`M${fretX(0)} ${stringY(string, 0)} L${scaleLength} ${stringY(string, scaleLength)}`}
          strokeWidth={stringThickness[string] + 1.6}
        />
      )}
      {help.map((position) => {
        const { x, y } = positionCentre(position);
        return (
          <circle
            key={`${position.string}:${position.fret}`}
            data-help={`${position.string}:${position.fret}`}
            cx={x}
            cy={y}
            r={markSize / 2}
          />
        );
      })}
    </g>
  );
}
