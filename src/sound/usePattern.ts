import { useEffect, useMemo, useRef, useState } from 'react';
import type { Position } from '../guitar/geometry';
import { heldPosition, type OpenChord } from '../music/chords';
import { picksOn, speeds, type PatternId, type Speed } from '../music/patterns';
import { keepTime } from './keepTime';
import type { Clock } from './usePlaying';

type Options = {
  id: PatternId;
  chord: OpenChord | undefined;
  speed: Speed;
  clock: Clock;
  /** Books a sound, and returns what marks it on the guitar. */
  schedule: (position: Position, at: number) => () => void;
  silence: () => void;
};

/** Repeats a Fingerpicking Pattern over a chord until it is stopped. */
export function usePattern({ id, chord, speed, clock, schedule, silence }: Options) {
  const [started, setStarted] = useState(false);
  const [step, setStep] = useState<number>();
  const picks = useMemo(() => (chord ? picksOn(id, chord) : []), [id, chord]);

  // Read at every step, so a new speed applies without starting over.
  const secondsPerStep = useRef<number>(speeds[speed]);
  useEffect(() => {
    secondsPerStep.current = speeds[speed];
  }, [speed]);

  // Without a chord there is nothing to repeat, and choosing one later should not start it.
  if (started && !chord) setStarted(false);

  useEffect(() => {
    if (!started || !chord) return;
    const stopTime = keepTime(
      clock,
      () => secondsPerStep.current,
      (beat, at) => {
        const index = beat % picks.length;
        const show = picks[index]!.map(({ string }) => schedule(heldPosition(chord, string)!, at));
        return () => {
          setStep(index);
          for (const showOne of show) showOne();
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
      setStep(undefined);
      silence();
    };
  }, [started, chord, picks, clock, schedule, silence]);

  return {
    started,
    picks,
    /** What is being picked right now. */
    current: step === undefined ? undefined : picks[step],
    start: () => setStarted(true),
    stop: () => setStarted(false),
  };
}
