import { describe, expect, it } from 'vitest';
import { NoteTracker, pitchOf, samplesNeeded } from './detection';

const rates = [44100, 48000];
const lowest = 33;
const highest = 86;

/** Like a plucked string: many overtones, and it fades. */
function string(note: number, rate: number, seconds: number, strength: number) {
  const pitch = 440 * 2 ** ((note - 69) / 12);
  return Float32Array.from({ length: Math.round(rate * seconds) }, (_, index) => {
    const time = index / rate;
    let value = 0;
    for (let overtone = 1; overtone <= 6; overtone++) {
      value += Math.sin(2 * Math.PI * pitch * overtone * time + overtone) / overtone;
    }
    return value * strength * Math.exp(-time * 1.5);
  });
}

let seed = 1;
const random = () => ((seed = (seed * 48271) % 2147483647) / 2147483647) * 2 - 1;
const noise = (length: number, strength: number) =>
  Float32Array.from({ length }, () => random() * strength);

function join(...parts: Float32Array[]) {
  const all = new Float32Array(parts.reduce((sum, { length }) => sum + length, 0));
  let at = 0;
  for (const part of parts) {
    all.set(part, at);
    at += part.length;
  }
  return all;
}

/** Every different Note shown while listening, in order. */
function heard(sound: Float32Array, rate: number) {
  const tracker = new NoteTracker();
  const notes: (number | undefined)[] = [];
  for (let end = 4096; end <= sound.length; end += Math.round(rate / 60)) {
    const note = tracker.hear(sound.subarray(end - 4096, end), rate, end / rate);
    if (note !== notes.at(-1)) notes.push(note);
  }
  return notes;
}

describe('the pitch of a string', () => {
  it.each(rates)('is right for every Note a guitar can play, at %i samples a second', (rate) => {
    for (let note = lowest; note <= highest; note++) {
      const pitch = pitchOf(string(note, rate, 0.2, 0.2).subarray(0, samplesNeeded(rate)), rate)!;
      expect(Math.abs(69 + 12 * Math.log2(pitch / 440) - note), `Note ${note}`).toBeLessThan(0.1);
    }
  });

  it('is not found in noise or silence', () => {
    expect(pitchOf(noise(4096, 0.2), 48000)).toBeUndefined();
    expect(pitchOf(new Float32Array(4096), 48000)).toBeUndefined();
  });
});

describe('following a Real Guitar', () => {
  it('shows a Note while it rings, and nothing before or after', () => {
    const quiet = noise(48000, 0.0003);
    const played = string(45, 48000, 1, 0.2);
    expect(heard(join(quiet, played, quiet), 48000)).toEqual([45, undefined]);
  });

  it('moves from one Note to the next without a pause', () => {
    const sound = join(string(40, 48000, 0.6, 0.2), string(47, 48000, 0.6, 0.2));
    expect(heard(join(noise(9600, 0.0003), sound), 48000)).toEqual([40, 47]);
  });

  it('counts each time a string is played, also the same one', () => {
    const tracker = new NoteTracker();
    const once = string(45, 48000, 0.8, 0.2);
    const sound = join(noise(9600, 0.0003), once, once, once);
    for (let end = 4096; end <= sound.length; end += 800) {
      tracker.hear(sound.subarray(end - 4096, end), 48000, end / 48000);
    }
    expect(tracker.plucks).toBe(3);
    expect(Math.abs(tracker.cents)).toBeLessThan(5);
  });

  it('hears a very quiet guitar', () => {
    const sound = join(noise(24000, 0.0001), string(38, 48000, 1, 0.008));
    expect(heard(sound, 48000)[0]).toBe(38);
  });

  it('shows nothing for noise, or for the hum of the power supply', () => {
    expect(heard(join(noise(48000, 0.0005), noise(48000, 0.02)), 48000)).toEqual([]);
    const hum = Float32Array.from({ length: 96000 }, (_, index) =>
      0.01 * Math.sin((2 * Math.PI * 120 * index) / 48000),
    );
    expect(heard(hum, 48000)).toEqual([]);
  });
});
