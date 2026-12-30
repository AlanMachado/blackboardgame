import type { StringNumber } from '../guitar/geometry';
import type { Note } from '../music/notes';
import { couldBe, type Tuning } from '../music/tuning';
import type { NoteTracker } from './detection';

/** An open string that was heard, and how far it is from the Note, in hundredths of a semitone. */
export type HeardString = { note: Note; cents: number };

/** How long a Note must hold, in seconds. A wrong one gets longer, as it may be the last string fading. */
const holds = 0.25;
const holdsWrong = 0.7;

/** Waits for the Player to play one open string. */
export class StringListener {
  #string: StringNumber;
  #others: Partial<Tuning>;
  /** What was ringing when the string was asked for, which does not count. */
  #before: { note: Note | undefined; plucks: number } | undefined;
  #holding: { note: Note; since: number; cents: number[]; judged: boolean } | undefined;

  constructor(string: StringNumber, others: Partial<Tuning>) {
    this.#string = string;
    this.#others = others;
  }

  /** The string once it is heard, or a Note that this string could not have. */
  hear(
    { note, cents, plucks }: Pick<NoteTracker, 'note' | 'cents' | 'plucks'>,
    time: number,
  ): { heard: HeardString } | { misheard: Note } | undefined {
    this.#before ??= { note, plucks };
    if (note !== this.#before.note) this.#before.note = undefined;
    if (note === undefined || (note === this.#before.note && plucks === this.#before.plucks)) {
      this.#holding = undefined;
      return undefined;
    }

    if (this.#holding?.note !== note) {
      this.#holding = { note, since: time, cents: [], judged: false };
    }
    const holding = this.#holding;
    holding.cents.push(cents);
    if (holding.judged) return undefined;

    const right = couldBe(this.#string, note, this.#others);
    if (time - holding.since < (right ? holds : holdsWrong)) return undefined;
    holding.judged = true;
    if (!right) return { misheard: note };
    const middle = [...holding.cents].sort((a, b) => a - b)[holding.cents.length >> 1]!;
    return { heard: { note, cents: Math.round(middle) } };
  }
}
