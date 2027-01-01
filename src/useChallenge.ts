import { useEffect, useRef, useState } from 'react';
import type { Position } from './guitar/geometry';
import {
  isFoundAt,
  isFoundBy,
  nextTarget,
  pointsFor,
  targetsOf,
  type LevelId,
  type Target,
} from './music/challenge';
import { noteAt, type Note } from './music/notes';
import type { Tuning } from './music/tuning';
import { loadRecords, saveRecords } from './settings/records';

/** In seconds. */
const countInLength = 3;
export const roundLength = 60;

/** After this many misses, the place of the Note is shown, and finding it is worth nothing. */
const missesBeforeHelp = 3;

/**
 * Presses ignored after an answer, in milliseconds, so that dragging or hammering over every string
 * is not a way to win.
 */
const pauseAfterRight = 250;
const pauseAfterMiss = 500;

/** How long a wrong Note of a Real Guitar must stand, since a pick can sound like one for a moment. */
const doubt = 250;

type Play = {
  target: Target;
  /** The Note found last, which may still be ringing. */
  last: Note | undefined;
  points: number;
  found: number;
  streak: number;
  longestStreak: number;
  /** Wrong answers for this target. */
  misses: number;
  answer: { right: true; points: number } | { right: false; note: Note } | undefined;
};

export type Result = Pick<Play, 'points' | 'found' | 'longestStreak'> & { isRecord: boolean };

/** Runs Rounds of Find the Note: it asks, judges the answers, and counts points and time. */
export function useChallenge(level: LevelId, tuning: Tuning) {
  const [started, setStarted] = useState(false);
  /** Changes each time the Player goes again. */
  const [round, setRound] = useState(0);
  const [countIn, setCountIn] = useState<number>();
  const [secondsLeft, setSecondsLeft] = useState(roundLength);
  const [play, setPlay] = useState<Play>();
  const [result, setResult] = useState<Result>();
  const [records, setRecords] = useState(loadRecords);
  /** The same as `play`, but up to date when one drag answers twice before the next render. */
  const latest = useRef<Play>(undefined);
  const ignoreUntil = useRef(0);
  const doubted = useRef(0);

  const update = (next: Play | undefined) => {
    latest.current = next;
    setPlay(next);
  };

  useEffect(() => {
    if (!started) return;
    const startsAt = performance.now() + countInLength * 1000;
    setCountIn(countInLength);
    setSecondsLeft(roundLength);

    const begin = () => {
      setCountIn(undefined);
      ignoreUntil.current = 0;
      update({
        target: nextTarget(targetsOf(level, tuning), undefined),
        last: undefined,
        points: 0,
        found: 0,
        streak: 0,
        longestStreak: 0,
        misses: 0,
        answer: undefined,
      });
    };

    const finish = ({ points, found, longestStreak }: Play) => {
      clearInterval(timer);
      clearTimeout(doubted.current);
      update(undefined);
      // Read again, because the game may be open in another tab.
      const saved = loadRecords();
      const isRecord = points > (saved[level] ?? 0);
      const next = isRecord ? { ...saved, [level]: points } : saved;
      if (isRecord) saveRecords(next);
      setRecords(next);
      setResult({ points, found, longestStreak, isRecord });
    };

    const timer = setInterval(() => {
      const elapsed = (performance.now() - startsAt) / 1000;
      if (elapsed < 0) return setCountIn(Math.ceil(-elapsed));
      if (!latest.current) begin();
      if (elapsed >= roundLength) return finish(latest.current!);
      setSecondsLeft(Math.ceil(roundLength - elapsed));
    }, 100);

    return () => {
      clearInterval(timer);
      clearTimeout(doubted.current);
      update(undefined);
      setCountIn(undefined);
      setResult(undefined);
    };
  }, [started, level, tuning, round]);

  const right = (now: Play) => {
    clearTimeout(doubted.current);
    const helped = now.misses >= missesBeforeHelp;
    const streak = helped ? 0 : now.streak + 1;
    const points = helped ? 0 : pointsFor(streak);
    ignoreUntil.current = performance.now() + pauseAfterRight;
    update({
      target: nextTarget(targetsOf(level, tuning), now.target),
      last: now.target.note,
      points: now.points + points,
      found: now.found + (helped ? 0 : 1),
      streak,
      longestStreak: Math.max(now.longestStreak, streak),
      misses: 0,
      answer: { right: true, points },
    });
  };

  const wrong = (now: Play, note: Note) =>
    update({ ...now, streak: 0, misses: now.misses + 1, answer: { right: false, note } });

  return {
    started,
    /** Seconds left before the first question. */
    countIn,
    secondsLeft,
    play,
    /** Where the Note is, once the Player has missed it too often. */
    help: play && play.misses >= missesBeforeHelp ? play.target.places : [],
    result,
    records,
    start: () => {
      setStarted(true);
      setRound((last) => last + 1);
    },
    stop: () => setStarted(false),
    /** The Player played this Position on the Virtual Guitar. */
    played: (position: Position) => {
      const now = latest.current;
      if (!now || performance.now() < ignoreUntil.current) return;
      if (isFoundAt(now.target, position)) return right(now);
      clearTimeout(doubted.current);
      ignoreUntil.current = performance.now() + pauseAfterMiss;
      wrong(now, noteAt(position, tuning));
    },
    /** The Player played this Note on the Real Guitar, on a string that cannot be known. */
    heard: (note: Note) => {
      const now = latest.current;
      if (!now) return;
      clearTimeout(doubted.current);
      if (isFoundBy(now.target, note, tuning)) return right(now);
      if (note % 12 === now.last) return;
      doubted.current = window.setTimeout(() => {
        if (latest.current) wrong(latest.current, note);
      }, doubt);
    },
  };
}
