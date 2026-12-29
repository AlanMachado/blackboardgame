// Turns the FreePats "FSBS direct" recordings into the small files the simulator loads.
// Usage: node scripts/prepare-recordings.mjs <path to a clone of electric-guitar-FSBS-direct>
// Needs ffmpeg. See src/sound/recordings/README.md.
import { execFile } from 'node:child_process';
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);
const source = process.argv[2];
if (!source) throw new Error('Pass the path to the FSBS direct recordings.');
const target = new URL('../src/sound/recordings/', import.meta.url).pathname;

const sampleRate = 44100;
const longest = 5;
const fadeOut = 0.6;
const loudness = 0.14;
const highestPeak = 0.89;

/** Note, its MIDI number, and the string it was recorded on (1 is the thickest here). */
const wanted = [
  ['E2', 40, 1], ['F2', 41, 1], ['A2', 45, 2], ['C3', 48, 2], ['D3', 50, 3], ['E3', 52, 3],
  ['G3', 55, 4], ['B3', 59, 5], ['C#4', 61, 5], ['E4', 64, 6], ['G4', 67, 6], ['B4', 71, 6],
  ['C5', 72, 6], ['D5', 74, 6], ['F5', 77, 6], ['G#5', 80, 6], ['A#5', 82, 6], ['C#6', 85, 6],
];

async function samplesOf(file) {
  const { stdout } = await run(
    'ffmpeg',
    ['-v', 'error', '-i', file, '-ac', '1', '-ar', String(sampleRate), '-f', 'f32le', '-'],
    { encoding: 'buffer', maxBuffer: 2 ** 27 },
  );
  return new Float32Array(stdout.buffer.slice(stdout.byteOffset, stdout.byteOffset + stdout.length));
}

const peakOf = (samples) => samples.reduce((peak, value) => Math.max(peak, Math.abs(value)), 0);

function onsetOf(samples) {
  const threshold = peakOf(samples) * 0.05;
  return Math.max(0, samples.findIndex((value) => Math.abs(value) > threshold) - 90);
}

/** How far the recording is from the expected pitch, by autocorrelation within a semitone. */
function centsOff(samples, start, midi) {
  const expected = sampleRate / (440 * 2 ** ((midi - 69) / 12));
  const size = 16384;
  const from = start + Math.round(0.15 * sampleRate);
  // Comparing several periods apart gives finer resolution for high notes.
  const periods = Math.max(1, Math.round(600 / expected));
  const score = (lag) => {
    let product = 0;
    let a = 0;
    let b = 0;
    for (let i = from; i < from + size; i++) {
      product += samples[i] * samples[i + lag];
      a += samples[i] ** 2;
      b += samples[i + lag] ** 2;
    }
    return product / Math.sqrt(a * b);
  };
  const low = Math.floor((expected * periods) / 2 ** (0.9 / 12));
  const high = Math.ceil(expected * periods * 2 ** (0.9 / 12));
  let best = low;
  for (let lag = low; lag <= high; lag++) if (score(lag) > score(best)) best = lag;
  const [y0, y1, y2] = [score(best - 1), score(best), score(best + 1)];
  const lag = best + (y0 - y2) / (2 * (y0 - 2 * y1 + y2));
  return { cents: 1200 * Math.log2((expected * periods) / lag), confidence: y1 };
}

const files = readdirSync(join(source, 'samples/bridge'));

let total = 0;
for (const [name, midi, string] of wanted) {
  // Soft takes are named differently and left out. Most notes have four takes.
  const names = files.filter((file) => new RegExp(`^${name}_s${string}_\\d+\\.wav$`).test(file));
  const takes = await Promise.all(
    names.map(async (take) => {
      const file = join(source, 'samples/bridge', take);
      const samples = await samplesOf(file);
      const start = onsetOf(samples);
      return { file, samples, start, ...centsOff(samples, start, midi) };
    }),
  );
  // Among steady takes, keep the one that rings longest.
  const steady = takes.filter((take) => take.confidence > 0.9);
  const take = (steady.length ? steady : takes).sort((a, b) => b.samples.length - a.samples.length)[0];

  const seconds = Math.min(longest, (take.samples.length - take.start) / sampleRate);
  const heard = take.samples.subarray(take.start, take.start + seconds * sampleRate);
  const attack = heard.subarray(0, 0.4 * sampleRate);
  const rms = Math.sqrt(attack.reduce((sum, value) => sum + value * value, 0) / attack.length);
  const gain = Math.min(loudness / rms, highestPeak / peakOf(heard));

  const output = join(target, `${name.replace('#', 's')}.mp3`);
  await run('ffmpeg', [
    '-v', 'error', '-y', '-i', take.file, '-map_metadata', '-1', '-ac', '1',
    '-af',
    [
      `aresample=${sampleRate}`,
      `atrim=start_sample=${take.start}:end_sample=${take.start + Math.round(seconds * sampleRate)}`,
      'asetpts=PTS-STARTPTS',
      `volume=${gain}`,
      `afade=t=out:st=${seconds - fadeOut}:d=${fadeOut}`,
      // Correct the tuning by playing slightly faster or slower.
      `asetrate=${Math.round(sampleRate * 2 ** (-take.cents / 1200))}`,
      `aresample=${sampleRate}`,
    ].join(','),
    '-c:a', 'libmp3lame', '-b:a', '96k', output,
  ]);
  const check = await samplesOf(output);
  const tuned = centsOff(check, onsetOf(check), midi);
  const { size } = statSync(output);
  total += size;
  console.log(
    `${name}: ${take.file.slice(-6, -4)} ${seconds.toFixed(1)}s, was ${take.cents.toFixed(0)} cents off, ` +
      `now ${tuned.cents.toFixed(1)} (confidence ${tuned.confidence.toFixed(2)}), gain ${gain.toFixed(1)}, ${size} bytes`,
  );
}
console.log(`Total: ${total} bytes`);
