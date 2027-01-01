import { useEffect, useMemo, useRef, useState } from 'react';
import type { Position } from '../guitar/geometry';
import { stepsOf, type ExerciseId } from '../music/exercises';
import { noteAt, type Note } from '../music/notes';
import type { Tuning } from '../music/tuning';
import { keepTime } from './keepTime';
import type { Clock } from './usePlaying';

/** Either the game plays and the Player follows, or the game waits for each Note. */
export const practiceModes = ['metronome', 'ownPace'] as const;
export type PracticeMode = (typeof practiceModes)[number];

/** Beats before the first Note, so the Player can get ready. */
const countInBeats = 4;

/** One pluck of a Real Guitar can be noticed twice, this close together, in milliseconds. */
const samePluck = 150;

type Options = {
  id: ExerciseId;
  mode: PracticeMode;
  /** In beats per minute. */
  pace: number;
  /** Whether the guitar sounds along with the Metronome, or only the Metronome does. */
  guitarSounds: boolean;
  tuning: Tuning;
  clock: Clock;
  /** Books a sound, and returns what marks it on the guitar. */
  schedule: (position: Position, at: number) => () => void;
  silence: () => void;
};

/** Leads the Player through an Exercise, over and over with the Metronome or once at Own Pace. */
export function usePractice({ id, mode, pace, guitarSounds, tuning, clock, schedule, silence }: Options) {
  const steps = useMemo(() => stepsOf(id), [id]);
  /** Changes each time the Exercise starts over at Own Pace. */
  const [round, setRound] = useState(0);
  const [started, setStarted] = useState(false);
  const [current, setCurrent] = useState<number>();
  const [countIn, setCountIn] = useState<number>();
  const [result, setResult] = useState<number>();
  const progress = useRef<{ next: number; startedAt: number; lastAt: number }>(undefined);

  // Read at every beat, so a new pace applies without starting over.
  const secondsPerBeat = useRef(60 / pace);
  useEffect(() => {
    secondsPerBeat.current = 60 / pace;
  }, [pace]);

  // Also read at every beat, so the guitar can come and go without losing the rhythm.
  const withGuitar = useRef(guitarSounds);
  useEffect(() => {
    withGuitar.current = guitarSounds;
    if (!guitarSounds) silence();
  }, [guitarSounds, silence]);

  useEffect(() => {
    if (!started || mode !== 'metronome') return;
    setCountIn(countInBeats);
    const stopTime = keepTime(
      clock,
      () => secondsPerBeat.current,
      (beat, at) => {
        const index = (beat - countInBeats) % steps.length;
        clock.tick(at, beat === 0 || index === 0);
        if (index < 0) return () => setCountIn(countInBeats - beat);
        const mark = withGuitar.current ? schedule(steps[index]!.position, at) : undefined;
        return () => {
          setCountIn(undefined);
          setCurrent(index);
          // The guitar may have been silenced since this beat was booked.
          if (withGuitar.current) mark?.();
        };
      },
    );
    // Browsers slow down hidden pages too much to keep time.
    const stopWhenHidden = () => {
      if (document.hidden) setStarted(false);
    };
    document.addEventListener('visibilitychange', stopWhenHidden);
    return () => {
      stopTime();
      document.removeEventListener('visibilitychange', stopWhenHidden);
      setCountIn(undefined);
      setCurrent(undefined);
      silence();
    };
  }, [started, mode, steps, clock, schedule, silence]);

  useEffect(() => {
    if (!started || mode !== 'ownPace') return;
    progress.current = { next: 0, startedAt: 0, lastAt: -Infinity };
    setCurrent(0);
    return () => {
      progress.current = undefined;
      setCurrent(undefined);
      setResult(undefined);
    };
  }, [started, mode, steps, round]);

  const advance = (isRight: (position: Position) => boolean) => {
    const { current: state } = progress;
    const step = state && steps[state.next];
    if (!step || !isRight(step.position)) return;
    const now = performance.now();
    if (state.next === 0) state.startedAt = now;
    state.lastAt = now;
    state.next++;
    if (state.next < steps.length) return setCurrent(state.next);
    setCurrent(undefined);
    // From the first Note to the last there is one gap less than there are Notes.
    setResult(Math.round(((steps.length - 1) * 60000) / Math.max(1, now - state.startedAt)));
  };

  return {
    started,
    steps,
    /** Which step to play now. */
    current,
    /** Beats left before the first Note. */
    countIn,
    /** How many Notes per minute the Player reached, once an Exercise at Own Pace is finished. */
    result,
    start: () => setStarted(true),
    stop: () => setStarted(false),
    again: () => setRound((last) => last + 1),
    /** The Player played this Position on the Virtual Guitar. */
    played: (position: Position) =>
      advance(({ string, fret }) => string === position.string && fret === position.fret),
    /** The Player played this Note on the Real Guitar, on a string that cannot be known. */
    heard: (note: Note) => {
      if (progress.current && performance.now() - progress.current.lastAt < samePluck) return;
      advance((position) => noteAt(position, tuning) === note);
    },
  };
}
