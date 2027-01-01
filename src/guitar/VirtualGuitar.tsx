import { useRef } from 'react';
import type { OpenChord } from '../music/chords';
import type { Note } from '../music/notes';
import type { Scale } from '../music/scales';
import type { Tuning } from '../music/tuning';
import { ChallengeMarks } from './ChallengeMarks';
import { ChordMarks } from './ChordMarks';
import {
  besideStringsOutline,
  fretX,
  playableOutline,
  positionCentre,
  scaleLength,
  stringY,
  type Position,
  type StringNumber,
} from './geometry';
import { EveryName, OpenStringNames, ScaleMarks, SoundedName, type NameStyle } from './NoteNames';
import type { Pick as Picked, PickingFinger } from '../music/patterns';
import { PickingMarks } from './PickingMarks';
import { Drawing, stringThickness } from './Drawing';
import { DetectedMarks } from './DetectedMarks';
import { ExerciseMarks } from './ExerciseMarks';
import type { ExerciseStep } from '../music/exercises';
import { useGestures } from './useGestures';
import { viewBoxOf, type View } from './view';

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
  const ringing = `M${fretX(fret)} ${stringY(string, fretX(fret))} L${scaleLength} ${stringY(string, scaleLength)}`;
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
  /** The Exercise being practised, if any, and which of its steps to play now. */
  exercise: { steps: readonly ExerciseStep[]; current: number | undefined } | undefined;
  /** What a Challenge shows, if one is going on. */
  challenge: { string: StringNumber | undefined; help: readonly Position[] } | undefined;
  /** Left out while the guitar cannot be played yet. */
  onPlay?: (position: Position) => void;
  /** The last press turned out to be the start of a pinch. */
  onTakeBack: (position: Position) => void;
  view: View;
  changeView: (change: (view: View) => View) => void;
};

/** The guitar from the front, headstock on the left, seen around its Fretboard (ADR 0002). */
export function VirtualGuitar({
  description,
  tuning,
  sounded,
  shownNames,
  scale,
  chord,
  detected,
  picking,
  exercise,
  challenge,
  onPlay,
  onTakeBack,
  view,
  changeView,
}: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const everyName = shownNames !== undefined && shownNames.every && shownNames.style.fits;
  /** An Exercise marks its own Positions. */
  const isInExercise = ({ string, fret }: Position) =>
    exercise?.steps.some(({ position }) => position.string === string && position.fret === fret);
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
      data-marked={scale !== undefined || chord !== undefined || exercise !== undefined}
      {...gestures}
    >
      <Drawing />
      {challenge && <ChallengeMarks {...challenge} />}
      {/* Names go over every ringing string, so none of them is covered. */}
      {sounded.map((position) => (
        <SoundedString key={position.id} {...position} />
      ))}
      {shownNames &&
        (everyName ? (
          <EveryName tuning={tuning} names={shownNames.names} size={shownNames.style.size} scale={scale} chord={chord} />
        ) : (
          <OpenStringNames tuning={tuning} names={shownNames.names} style={shownNames.style} />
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
        sounded.filter((position) => !isInExercise(position)).map((position) => (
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
      {exercise && <ExerciseMarks {...exercise} />}
      {picking && <PickingMarks {...picking} view={view} />}
      <path className="beside-strings" d={besideStringsOutline} />
      <path className="playable" data-ready={onPlay !== undefined} d={playableOutline} />
    </svg>
  );
}
