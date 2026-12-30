import type { StringNumber } from '../guitar/geometry';
import type { Note } from '../music/notes';
import { strengthOf } from './detection';
import { Pedal, protectSpeakers } from './pedal';
import type { ControlValues, PresetId } from './presets';
import { recordingFor, recordings, type RecordingFile } from './recordings';

const urls = import.meta.glob<string>('./recordings/*.mp3', {
  eager: true,
  query: '?url',
  import: 'default',
});

/** Leaves room for all six strings to ring together without distorting. */
const masterVolume = 0.45;
const damping = 0.012;

/** A fast Strum can cross several strings at once; this keeps them audibly in order. */
const stringGap = 0.008;

type Voice = { source: AudioBufferSourceNode; volume: GainNode };

/** A Real Guitar's signal. It is only read here, and never sent to the speakers. */
export type Listening = {
  rate: number;
  /** The latest samples, oldest first. */
  read: () => Float32Array;
  stop: () => void;
};

/** Plays Notes on the Virtual Guitar's strings. Each string sounds one Note at a time. */
export class SoundEngine {
  #context: AudioContext | undefined;
  #pedal: Pedal | undefined;
  #buffers = new Map<RecordingFile, { buffer: AudioBuffer; start: number }>();
  #voices = new Map<StringNumber, Voice>();
  #lastStart = 0;

  /** Fetches every recording. After a failure, calling it again fetches only what is missing. */
  async load(): Promise<void> {
    const { context } = this.#audio();
    await Promise.all(
      recordings
        .filter(({ file }) => !this.#buffers.has(file))
        .map(async ({ file }) => {
          const response = await fetch(urls[`./recordings/${file}.mp3`]!);
          if (!response.ok) throw new Error(`${file}: ${response.status}`);
          const buffer = await context.decodeAudioData(await response.arrayBuffer());
          this.#buffers.set(file, { buffer, start: silenceBefore(buffer) });
        }),
    );
  }

  /** Browsers keep sound off until the Player clicks or lifts a finger, so call this then. */
  wake(): void {
    const { context } = this.#audio();
    if (context.state !== 'running') void context.resume().catch(() => {});
  }

  /** Sends every sound, also those already ringing, through this Preset. */
  usePreset(id: PresetId, values: ControlValues): void {
    this.#audio().pedal.use(id, values);
  }

  /** Starts reading the signal of a Real Guitar. */
  listen(stream: MediaStream): Listening {
    const { context } = this.#audio();
    this.wake();
    const source = new MediaStreamAudioSourceNode(context, { mediaStream: stream });
    // Interfaces often put the guitar in only one of two channels, so each is read by itself.
    const splitter = new ChannelSplitterNode(context, { numberOfOutputs: 2 });
    source.connect(splitter);
    // Fast sound cards give several times more samples than finding a pitch needs.
    const skip = Math.max(1, Math.round(context.sampleRate / 48000));
    const channels = [0, 1].map((channel) => {
      const analyser = new AnalyserNode(context, { fftSize: 4096 * 2 ** Math.ceil(Math.log2(skip)) });
      splitter.connect(analyser, channel);
      return { analyser, samples: new Float32Array(analyser.fftSize) };
    });
    return {
      rate: context.sampleRate / skip,
      read: () => {
        for (const { analyser, samples } of channels) analyser.getFloatTimeDomainData(samples);
        const [left, right] = channels.map(({ samples }) => samples) as [Float32Array, Float32Array];
        const louder = strengthOf(right) > strengthOf(left) ? right : left;
        if (skip === 1) return louder;
        return Float32Array.from({ length: Math.floor(louder.length / skip) }, (_, index) => {
          const from = index * skip;
          return louder.subarray(from, from + skip).reduce((sum, value) => sum + value, 0) / skip;
        });
      },
      stop: () => source.disconnect(),
    };
  }

  /** The time on the sound clock, in seconds. */
  now(): number {
    return this.#audio().context.currentTime;
  }

  /** Seconds until a sound booked for this time reaches the speakers. */
  untilHeard(at: number): number {
    const { context } = this.#audio();
    // Not every browser knows how long its speakers take.
    return Math.max(0, at - context.currentTime + (context.outputLatency || 0));
  }

  /**
   * Sounds a Note, replacing the one on that string. `onEnd` runs if it rings out undisturbed.
   * With `at`, the Note is booked for that time on the sound clock instead of sounding now.
   */
  play(string: StringNumber, note: Note, onEnd: () => void, at?: number): void {
    const { context, pedal } = this.#audio();
    const { file, speed } = recordingFor(note);
    const recording = this.#buffers.get(file);
    if (!recording) return;
    this.wake();
    const start = at ?? Math.max(context.currentTime, this.#lastStart + stringGap);
    if (at === undefined) this.#lastStart = start;
    this.#silence(string, start);

    const source = new AudioBufferSourceNode(context, {
      buffer: recording.buffer,
      playbackRate: speed,
    });
    const volume = new GainNode(context);
    source.connect(volume).connect(pedal.input);
    const voice = { source, volume };
    this.#voices.set(string, voice);
    source.onended = () => {
      volume.disconnect();
      if (this.#voices.get(string) !== voice) return;
      this.#voices.delete(string);
      onEnd();
    };
    source.start(start, recording.start);
  }

  /** Silences a string right away. */
  stop(string: StringNumber): void {
    this.#silence(string, this.#audio().context.currentTime);
  }

  #silence(string: StringNumber, at: number): void {
    const voice = this.#voices.get(string);
    if (!voice) return;
    this.#voices.delete(string);
    // Stopping a sound abruptly clicks, so fade it out very quickly instead.
    voice.volume.gain.setTargetAtTime(0, at, damping);
    voice.source.stop(at + damping * 6);
  }

  #audio(): { context: AudioContext; pedal: Pedal } {
    if (!this.#context || !this.#pedal) {
      this.#context = new AudioContext({ latencyHint: 'interactive' });
      this.#pedal = new Pedal(this.#context);
      const master = new GainNode(this.#context, { gain: masterVolume });
      const { input, output } = protectSpeakers(this.#context);
      this.#pedal.output.connect(master).connect(input);
      output.connect(this.#context.destination);
    }
    return { context: this.#context, pedal: this.#pedal };
  }
}

/** Some browsers add a short silence when they decode MP3, which would delay every Note. */
function silenceBefore(buffer: AudioBuffer): number {
  const samples = buffer.getChannelData(0);
  const first = samples.findIndex((value) => Math.abs(value) > 0.004);
  return Math.max(0, first / buffer.sampleRate - 0.002);
}
