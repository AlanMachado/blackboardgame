import type { Note } from '../music/notes';

/** From a little below A1, for a guitar tuned very low, to a little above the last fret. */
const lowestPitch = 52;
const highestPitch = 1400;

/** Samples compared with a later copy of themselves. Two waves of the lowest Note fit in it. */
const compared = 2048;
/** How different two waves of a clear Note may be, where 0 is identical and 1 is unrelated. */
const clearEnough = 0.12;

/** How many samples `pitchOf` needs. */
export const samplesNeeded = (rate: number) => compared + Math.ceil(rate / lowestPitch) + 1;

/** The pitch in hertz, found with the YIN method, or undefined when there is no single clear one. */
export function pitchOf(samples: Float32Array, rate: number): number | undefined {
  const longest = Math.ceil(rate / lowestPitch);
  const shortest = Math.floor(rate / highestPitch);
  const difference = new Float32Array(longest + 1).fill(1);
  let total = 0;
  for (let lag = 1; lag <= longest; lag++) {
    let sum = 0;
    for (let index = 0; index < compared; index++) {
      const change = samples[index]! - samples[index + lag]!;
      sum += change * change;
    }
    total += sum;
    // Compared with the average so far, so that loud and quiet Notes are judged alike.
    difference[lag] = total > 0 ? (sum * lag) / total : 1;
  }

  let lag = shortest;
  while (lag < longest && difference[lag]! > clearEnough) lag++;
  while (lag < longest && difference[lag + 1]! < difference[lag]!) lag++;
  if (lag >= longest) return undefined;

  // The true wave length is between samples, at the bottom of the curve through these three.
  const [before, here, after] = [difference[lag - 1]!, difference[lag]!, difference[lag + 1]!];
  const curve = before - 2 * here + after;
  return rate / (lag + (curve > 0 ? (before - after) / (2 * curve) : 0));
}

/** How strong the signal is right now, from 0 to 1. */
export function strengthOf(samples: Float32Array): number {
  const latest = samples.subarray(-1024);
  return Math.sqrt(latest.reduce((sum, value) => sum + value * value, 0) / latest.length);
}

/** A string has to rise well above the noise to count, and may then fade almost into it. */
export const quietestStart = 0.0016;
const quietestRing = 0.0008;

/** Readings in a row that must agree, so that the noise of the pick is not taken for a Note. */
const agreeing = 3;

/** A string played again makes the signal jump by this much, within this many seconds. */
const jump = 2;
const jumpWithin = 0.15;

/** No string rings this long without fading, so a steady sound is hum. In seconds. */
const longestSteady = 20;

/** Follows the sound of a Real Guitar and tells which single Note is ringing. */
export class NoteTracker {
  #noise: number | undefined;
  #startedAt: number | undefined;
  #candidate: Note | undefined;
  #streak = 0;
  #recent: { time: number; strength: number }[] = [];
  #lastPluck = -Infinity;

  /** The Note that is ringing. */
  note: Note | undefined;

  /** How far the string is from that Note, in hundredths of a semitone. */
  cents = 0;

  /** How many times a string has been played. */
  plucks = 0;

  /** Whether any string has been heard yet. */
  heardSomething = false;

  /** Takes the latest samples, and the time in seconds. Call it many times a second. */
  hear(samples: Float32Array, rate: number, time: number): Note | undefined {
    const strength = strengthOf(samples);
    this.#noise ??= strength;
    this.#countPlucks(strength, time);

    if (this.#startedAt === undefined) {
      if (strength <= Math.max(quietestStart, this.#noise * 3)) {
        this.#noise = Math.min(strength, this.#noise + (strength - this.#noise) * 0.05);
        return undefined;
      }
      this.#startedAt = time;
      this.heardSomething = true;
    }

    const faded = strength < Math.max(quietestRing, this.#noise * 1.5);
    const hum = time - this.#startedAt > longestSteady && strength > quietestStart * 4;
    if (faded || hum) {
      if (hum) this.#noise = strength;
      this.#startedAt = undefined;
      this.#candidate = undefined;
      this.#streak = 0;
      this.note = undefined;
      return undefined;
    }

    const pitch = pitchOf(samples.subarray(-samplesNeeded(rate)), rate);
    if (pitch === undefined) {
      this.#streak = 0;
      return this.note;
    }
    const exact = 69 + 12 * Math.log2(pitch / 440);
    const note = Math.round(exact);
    this.#streak = note === this.#candidate ? this.#streak + 1 : 1;
    this.#candidate = note;
    if (this.#streak >= agreeing) {
      // Playing on without a pause is not hum either.
      if (note !== this.note) this.#startedAt = time;
      this.note = note;
      this.cents = (exact - note) * 100;
    }
    return this.note;
  }

  #countPlucks(strength: number, time: number) {
    this.#recent = this.#recent.filter((reading) => time - reading.time < jumpWithin);
    const quietest = Math.min(...this.#recent.map((reading) => reading.strength));
    this.#recent.push({ time, strength });
    if (strength <= quietestStart || strength <= quietest * jump) return;
    // The signal keeps rising for a moment after one pluck.
    if (time - this.#lastPluck > jumpWithin * 2) this.plucks++;
    this.#lastPluck = time;
  }
}
