import type { Clock } from './usePlaying';

/** Sounds are booked this many seconds ahead, so a busy browser cannot upset the rhythm. */
const bookedAhead = 0.12;
const checkEvery = 30;

/**
 * Calls `book` for each beat, a little early, with its time on the sound clock. What `book` returns
 * runs when that beat is heard. Returns what stops it.
 */
export function keepTime(
  clock: Clock,
  secondsPerBeat: () => number,
  book: (beat: number, at: number) => () => void,
): () => void {
  clock.wake();
  let beat = 0;
  let at = clock.now() + 0.06;
  const marks = new Set<ReturnType<typeof setTimeout>>();

  const bookNext = () => {
    // After a long pause, carry on from here instead of rushing to catch up.
    at = Math.max(at, clock.now());
    while (at < clock.now() + bookedAhead) {
      const whenHeard = book(beat, at);
      const mark = setTimeout(() => {
        marks.delete(mark);
        whenHeard();
      }, clock.untilHeard(at) * 1000);
      marks.add(mark);
      beat++;
      at += secondsPerBeat();
    }
  };

  bookNext();
  const timer = setInterval(bookNext, checkEvery);
  return () => {
    clearInterval(timer);
    for (const mark of marks) clearTimeout(mark);
  };
}
