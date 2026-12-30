import { memo, useRef } from 'react';
import type { OpenChord } from '../music/chords';
import type { Note } from '../music/notes';
import type { Scale } from '../music/scales';
import type { Tuning } from '../music/tuning';
import { ChordMarks } from './ChordMarks';
import {
  besideStringsOutline,
  betweenFrets,
  fretboardEnd,
  fretboardHalfWidth,
  fretNumbers,
  fretX,
  playableOutline,
  positionCentre,
  scaleLength,
  stringNumbers,
  stringY,
  type Position,
  type StringNumber,
} from './geometry';
import { EveryName, OpenStringNames, ScaleMarks, SoundedName, type NameStyle } from './NoteNames';
import type { Pick as Picked, PickingFinger } from '../music/patterns';
import { PickingMarks } from './PickingMarks';
import { bodyOutline, headstockOutline, tuningPosts } from './outlines';
import { pickups } from './regions';
import { DetectedMarks } from './DetectedMarks';
import { useGestures } from './useGestures';
import { viewBoxOf, type View } from './view';

const pickguardOutline =
  'M480 -36 L640 -44 C660 -46 668 -62 684 -76 C704 -92 742 -84 758 -104 C772 -124 748 -152 716 -152 ' +
  'C660 -150 628 -98 566 -103 C520 -107 484 -130 440 -122 C424 -118 424 -106 436 -98 C460 -84 474 -64 480 -36 Z';

/** Drawn a little thicker than real strings so the thin ones survive on a phone. */
const stringThickness: Record<StringNumber, number> = {
  1: 1,
  2: 1.15,
  3: 1.35,
  4: 1.65,
  5: 2,
  6: 2.4,
};

const isWound = (string: StringNumber) => string >= 4;

const singleInlays = [3, 5, 7, 9, 15, 17, 19, 21];

const saddleX = scaleLength;

function Headstock() {
  return (
    <g>
      {stringNumbers.map((string) => {
        const { x, y } = tuningPosts[string];
        const side = Math.sign(y);
        return (
          <g key={string}>
            <rect className="metal-dark" x={x - 2} y={side * 49 - 9} width={4} height={18} />
            <rect className="tuner" x={x - 9} y={side * 60 - 6} width={18} height={12} rx={5} />
          </g>
        );
      })}
      <path className="lacquer lacquer-edge" d={headstockOutline} />
      {stringNumbers.map((string) => (
        <circle key={string} className="metal metal-edge" {...centre(tuningPosts[string])} r={7.5} />
      ))}
    </g>
  );
}

const centre = ({ x, y }: { x: number; y: number }) => ({ cx: x, cy: y });

function Body() {
  return (
    <g>
      <rect className="metal-dark" x={826} y={-14} width={10} height={12} rx={3} />
      <path className="lacquer lacquer-edge" d={bodyOutline} />
      <path className="lacquer-shine" d="M724 151 C790 143 813 72 814 -10" />
      <path className="lacquer-shine" d="M366 128 C374 140 404 140 432 133" />
      <path className="pickguard" d={pickguardOutline} />
      {[
        [440, -110],
        [566, -92],
        [716, -142],
        [664, -64],
      ].map(([x, y]) => (
        <circle key={x} className="metal" cx={x} cy={y} r={2.4} />
      ))}
    </g>
  );
}

function Controls() {
  return (
    <g>
      <rect className="switch-slot" x={595} y={-88} width={26} height={5} rx={2.5} />
      <circle className="knob" cx={615} cy={-85.5} r={5.5} />
      {[
        { x: 690, y: -108 },
        { x: 735, y: -122 },
      ].map(({ x, y }) => (
        <g key={x}>
          <circle className="knob" cx={x} cy={y} r={14} />
          <circle className="knob-top" cx={x} cy={y} r={9.5} />
          <line className="knob-mark" x1={x} y1={y - 3} x2={x} y2={y - 13} />
        </g>
      ))}
      <g transform="translate(796 -78) rotate(62)">
        <rect className="metal metal-edge" x={-17} y={-9} width={34} height={18} rx={9} />
        <circle className="switch-slot" r={5} />
      </g>
    </g>
  );
}

function Pickup({ x }: { x: number }) {
  return (
    <g data-part="pickup">
      <rect
        className="pickup"
        x={x - pickups.halfWidth}
        y={-pickups.halfHeight}
        width={pickups.halfWidth * 2}
        height={pickups.halfHeight * 2}
        rx={5}
      />
      {[-8, 8].map((offset) =>
        stringNumbers.map((string) => (
          <circle
            key={`${offset} ${string}`}
            className="metal"
            cx={x + offset}
            cy={stringY(string, x)}
            r={2.5}
          />
        )),
      )}
    </g>
  );
}

function Bridge() {
  return (
    <g data-part="bridge">
      <rect className="metal metal-edge" x={saddleX - 12} y={-38} width={52} height={76} rx={4} />
      {stringNumbers.map((string) => (
        <g key={string}>
          <rect
            className="saddle"
            x={saddleX - 4}
            y={stringY(string, saddleX) - 4.4}
            width={26}
            height={8.8}
            rx={1.5}
          />
          <circle className="switch-slot" cx={saddleX + 31} cy={stringY(string, saddleX)} r={2.6} />
        </g>
      ))}
    </g>
  );
}

function Fretboard() {
  const end = fretboardHalfWidth(fretboardEnd);
  const nut = fretboardHalfWidth(0);
  return (
    <g>
      <path
        className="fretboard"
        d={`M0 ${-nut} L${fretboardEnd} ${-end} V${end} L0 ${nut} Z`}
      />
      {singleInlays.map((fret) => (
        <circle key={fret} className="inlay" cx={betweenFrets(fret)} cy={0} r={3.6} />
      ))}
      {[-1, 1].map((side) => (
        <circle key={side} className="inlay" cx={betweenFrets(12)} cy={side * 12.5} r={3.6} />
      ))}
      {fretNumbers.map((fret) => {
        const x = fretX(fret);
        const half = fretboardHalfWidth(x);
        return (
          <line key={fret} data-fret={fret} className="fret" x1={x} x2={x} y1={-half} y2={half} />
        );
      })}
      <rect className="nut" x={-4} y={-nut} width={4} height={nut * 2} rx={0.8} />
    </g>
  );
}

function GuitarString({ string }: { string: StringNumber }) {
  const post = tuningPosts[string];
  const bridge = { x: saddleX + 31, y: stringY(string, saddleX) };
  const path = `M${post.x} ${post.y} L-2 ${stringY(string, 0)} L${saddleX} ${bridge.y} H${bridge.x}`;
  const strokeWidth = stringThickness[string];
  return (
    <g data-string={string}>
      <path className="string-shadow" d={path} strokeWidth={strokeWidth + 1} />
      <path className="string" d={path} strokeWidth={strokeWidth} />
      {isWound(string) && <path className="string-winding" d={path} strokeWidth={strokeWidth} />}
    </g>
  );
}

/** A string that is ringing, and the Position it was played at. */
export type SoundedPosition = Position & { id: number };

/** Which seven names to use, and how to draw them. Left out while names are hidden. */
export type ShownNames = {
  names: readonly string[];
  style: NameStyle;
  /** Whether to name every Position where they fit, or only open strings and what is played. */
  every: boolean;
};

function SoundedString({ string, fret }: Position) {
  const ringing = `M${fretX(fret)} ${stringY(string, fretX(fret))} L${saddleX} ${stringY(string, saddleX)}`;
  return (
    <path className="sounded-string" d={ringing} strokeWidth={stringThickness[string] + 0.8} />
  );
}

function SoundedMark({
  position,
  tuning,
  shownNames,
}: {
  position: SoundedPosition;
  tuning: Tuning;
  shownNames: ShownNames | undefined;
}) {
  const { x, y } = positionCentre(position);
  return (
    <g data-sounded-string={position.string} data-sounded-fret={position.fret}>
      {!shownNames?.style.fits && (
        <circle className="sounded-position" cx={x} cy={y} r={4.4} />
      )}
      {shownNames && <SoundedName position={position} tuning={tuning} names={shownNames.names} style={shownNames.style} />}
    </g>
  );
}

/** Everything that never changes, kept apart so that zooming does not redraw it. */
const Drawing = memo(function Drawing() {
  return (
    <>
      <defs>
        <pattern id="tortoiseshell" width="118" height="74" patternUnits="userSpaceOnUse">
          <rect className="shell-base" width="118" height="74" />
          <path
            className="shell-light"
            d="M6 14 C16 2 30 12 42 7 C54 3 56 14 45 19 C34 23 30 17 22 24 C12 32 -2 25 6 14 Z M66 34 C76 26 82 36 96 29 C110 24 114 36 102 42 C92 47 86 43 78 50 C68 57 56 43 66 34 Z M20 54 C30 46 40 52 48 58 C54 66 40 72 30 68 C22 66 12 62 20 54 Z"
          />
          <path
            className="shell-dark"
            d="M70 6 C82 0 90 10 102 8 C112 8 110 20 98 20 C86 20 82 26 72 20 C64 16 62 10 70 6 Z M10 38 C20 32 30 40 44 34 C56 30 58 42 48 46 C36 50 28 44 18 49 C6 52 2 43 10 38 Z M74 62 C84 54 98 62 106 58 C114 58 112 70 100 70 C90 73 68 72 74 62 Z"
          />
        </pattern>
      </defs>
      <g className="cast-shadow" transform="translate(7 11)">
        <path d={bodyOutline} />
        <path d={headstockOutline} />
        <rect x={0} y={-22} width={460} height={46} />
      </g>
      <Headstock />
      <Body />
      <Controls />
      <Pickup x={pickups.neck} />
      <Pickup x={pickups.bridge} />
      <Bridge />
      <Fretboard />
      {stringNumbers.map((string) => (
        <GuitarString key={string} string={string} />
      ))}
    </>
  );
});

type Props = {
  description: string;
  tuning: Tuning;
  sounded: readonly SoundedPosition[];
  shownNames: ShownNames | undefined;
  scale: Scale | undefined;
  /** The Open Chord being held, whose Notes are the only ones that sound. */
  chord: OpenChord | undefined;
  /** What the Real Guitar is playing, if anything. */
  detected: Note | undefined;
  /** The Fingerpicking Pattern being shown, if any. */
  picking:
    | {
        picks: readonly (readonly Picked[])[];
        current: readonly Picked[] | undefined;
        fingerNames: Record<PickingFinger, string>;
        pixelsPerMillimetre: number;
      }
    | undefined;
  /** Left out while the guitar cannot be played yet. */
  onPlay?: (position: Position) => void;
  /** The last press turned out to be the start of a pinch. */
  onTakeBack: (position: Position) => void;
  view: View;
  changeView: (change: (view: View) => View) => void;
};

/** The guitar from the front, headstock on the left (ADR 0002). */
export function VirtualGuitar({
  description,
  tuning,
  sounded,
  shownNames,
  scale,
  chord,
  detected,
  picking,
  onPlay,
  onTakeBack,
  view,
  changeView,
}: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const everyName = shownNames !== undefined && shownNames.every && shownNames.style.fits;
  const gestures = useGestures({ svg, view, changeView, onPlay, onTakeBack });

  return (
    <svg
      ref={svg}
      className="virtual-guitar"
      viewBox={viewBoxOf(view)}
      role="img"
      aria-label={description}
      data-zoomed={view.zoom > 1}
      data-every-name={everyName}
      data-marked={scale !== undefined || chord !== undefined}
      {...gestures}
    >
      <Drawing />
      {/* Names go over every ringing string, so none of them is covered. */}
      {sounded.map((position) => (
        <SoundedString key={position.id} {...position} />
      ))}
      {shownNames &&
        (everyName ? (
          <EveryName tuning={tuning} names={shownNames.names} size={shownNames.style.size} scale={scale} chord={chord} />
        ) : (
          <OpenStringNames tuning={tuning} names={shownNames.names} size={shownNames.style.besideSize} />
        ))}
      {scale && (
        <ScaleMarks
          scale={scale}
          tuning={tuning}
          names={everyName ? shownNames.names : undefined}
          size={everyName ? shownNames.style.size : 0}
        />
      )}
      {chord ? (
        <>
          <ChordMarks
            chord={chord}
            tuning={tuning}
            sounded={sounded}
            names={
              shownNames?.style.fits
                ? { names: shownNames.names, size: shownNames.style.size, every: shownNames.every }
                : undefined
            }
          />
          {shownNames &&
            !shownNames.style.fits &&
            sounded.map((position) => (
              <SoundedName key={position.id} position={position} tuning={tuning} {...shownNames} />
            ))}
        </>
      ) : (
        sounded.map((position) => (
          <SoundedMark key={position.id} position={position} tuning={tuning} shownNames={shownNames} />
        ))
      )}
      {detected !== undefined && (
        <DetectedMarks
          note={detected}
          tuning={tuning}
          view={view}
          names={shownNames?.style.fits ? shownNames.names : undefined}
          size={shownNames?.style.size ?? 0}
        />
      )}
      {picking && <PickingMarks {...picking} view={view} />}
      <path className="beside-strings" d={besideStringsOutline} />
      <path className="playable" data-ready={onPlay !== undefined} d={playableOutline} />
    </svg>
  );
}
