import { heldPosition, type OpenChord } from '../music/chords';
import { noteName } from '../music/noteNames';
import { noteAt } from '../music/notes';
import type { Tuning } from '../music/tuning';
import { positionCentre, stringNumbers, type Position } from './geometry';
import { textWidth } from './NoteNames';

const markSize = 6.8;
const numberSize = 6;
const crossReach = 2.2;

type Props = {
  chord: OpenChord;
  tuning: Tuning;
  sounded: readonly Position[];
  /** Left out when names are hidden or do not fit on the strings. */
  names: { names: readonly string[]; size: number; every: boolean } | undefined;
};

/**
 * Where each finger goes. A pressed string has a filled mark with the finger's number, an open
 * string a hollow one, and an unused string a cross. Roots are square, as in a Scale.
 */
export function ChordMarks({ chord, tuning, sounded, names }: Props) {
  return (
    <g className="chord-marks">
      {stringNumbers.map((string) => {
        const use = chord.strings[string];
        const position = heldPosition(chord, string);
        if (!position || use === 'unused') {
          const { x, y } = positionCentre({ string, fret: 0 });
          return (
            <path
              key={string}
              className="unused"
              data-chord-string={string}
              data-chord-use="unused"
              d={`M${x - crossReach} ${y - crossReach} l${crossReach * 2} ${crossReach * 2} m0 ${-crossReach * 2} l${-crossReach * 2} ${crossReach * 2}`}
            />
          );
        }

        const { x, y } = positionCentre(position);
        const note = noteAt(position, tuning);
        const root = note % 12 === chord.root;
        const isSounded = sounded.some((other) => other.string === string);
        const name =
          names && (names.every || isSounded) ? noteName(note, names.names) : undefined;
        const nameWidth = name ? textWidth(name, names!.size) : 0;
        const finger = use === 'open' ? undefined : use[1];
        const width = finger
          ? markSize + (name ? nameWidth + 2 : 0)
          : Math.max(markSize, nameWidth + 2.4);
        const left = x - width / 2;
        return (
          <g
            key={string}
            className={[finger ? 'pressed' : 'open', root && 'root', isSounded && 'ringing']
              .filter(Boolean)
              .join(' ')}
            data-chord-string={string}
            data-chord-use={finger ? 'pressed' : 'open'}
            data-chord-fret={position.fret}
            data-chord-finger={finger}
            data-root={root}
            {...(isSounded && {
              'data-sounded-string': string,
              'data-sounded-fret': position.fret,
            })}
          >
            <rect
              x={left}
              y={y - markSize / 2}
              width={width}
              height={markSize}
              rx={root ? 0.8 : markSize / 2}
            />
            {finger && (
              <text className="finger" x={left + markSize / 2} y={y} dy="0.35em" fontSize={numberSize}>
                {finger}
              </text>
            )}
            {name && (
              <text
                x={finger ? left + markSize + nameWidth / 2 : x}
                y={y}
                dy="0.35em"
                fontSize={names!.size}
                data-name-string={string}
                data-name-fret={position.fret}
              >
                {name}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}
