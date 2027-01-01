import type { StringNumber } from '../guitar/geometry';
import type { Note } from '../music/notes';
import { quietestStart, strengthOf } from './detection';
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

/** How strong the recordings are at their loudest, which the Presets are made for. */
const usualStrength = 0.3;
const mostBoost = 64;

/** Readings to wait through before judging a string, because its first moment is unlike the rest. */
const settling = 8;

/** A Real Guitar's signal. It reaches the speakers only while Monitoring is on. */
export type Listening = {
  rate: number;
  /** The latest samples, oldest first. */
  read: () => Float32Array;
  monitor: (on: boolean) => void;
  stop: () => void;
};

/** Plays Notes on the Virtual Guitar's strings. Each string sounds one Note at a time. */
export class SoundEngine {
  #context: AudioContext | undefined;
  #pedal: Pedal | undefined;
  /**
   * The same Pedal again, for the Real Guitar. Apart, it can go silent at once, with its echoes,
   * while the Virtual Guitar rings on.
   */
  #realPedal: Pedal | undefined;
  #preset: { id: PresetId; values: ControlValues } | undefined;
  #master: AudioNode | undefined;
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
    this.#preset = { id, values };
    this.#audio().pedal.use(id, values);
    this.#realPedal?.use(id, values);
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
    const mono = new GainNode(context, { channelCount: 1, channelCountMode: 'explicit' });
    const whole = new AnalyserNode(context, { fftSize: 1024 });
    const wholeSamples = new Float32Array(whole.fftSize);
    const boost = new GainNode(context);
    source.connect(mono).connect(whole);
    mono.connect(boost);
    let gate: GainNode | undefined;
    let readings = 0;
    let loudest = 0;

    /** Interfaces differ a lot in level, so a quiet one is raised to what the Presets expect. */
    const level = () => {
      whole.getFloatTimeDomainData(wholeSamples);
      const strength = strengthOf(wholeSamples);
      readings = strength > quietestStart ? readings + 1 : 0;
      if (readings < settling || strength <= loudest) return;
      loudest = strength;
      const gain = Math.min(mostBoost, usualStrength / loudest);
      boost.gain.setTargetAtTime(gain, context.currentTime, 0.02);
    };

    const monitor = (on: boolean) => {
      if (on && !gate) {
        gate = new GainNode(context, { gain: 0 });
        const pedal = this.#pedalForRealGuitar();
        boost.connect(pedal.input);
        pedal.output.connect(gate).connect(this.#master!);
        gate.gain.setTargetAtTime(1, context.currentTime, damping);
      } else if (!on && gate) {
        const closing = gate;
        gate = undefined;
        boost.disconnect();
        closing.gain.cancelScheduledValues(context.currentTime);
        closing.gain.setTargetAtTime(0, context.currentTime, damping);
        setTimeout(() => {
          this.#realPedal?.output.disconnect(closing);
          closing.disconnect();
        }, damping * 6000);
      }
    };

    return {
      rate: context.sampleRate / skip,
      read: () => {
        level();
        for (const { analyser, samples } of channels) analyser.getFloatTimeDomainData(samples);
        const [left, right] = channels.map(({ samples }) => samples) as [Float32Array, Float32Array];
        const louder = strengthOf(right) > strengthOf(left) ? right : left;
        if (skip === 1) return louder;
        return Float32Array.from({ length: Math.floor(louder.length / skip) }, (_, index) => {
          const from = index * skip;
          return louder.subarray(from, from + skip).reduce((sum, value) => sum + value, 0) / skip;
        });
      },
      monitor,
      stop: () => {
        monitor(false);
        source.disconnect();
      },
    };
  }

  #pedalForRealGuitar(): Pedal {
    if (!this.#realPedal) {
      this.#realPedal = new Pedal(this.#audio().context);
      if (this.#preset) this.#realPedal.use(this.#preset.id, this.#preset.values);
    }
    return this.#realPedal;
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

  /** Books one short click of the Metronome, which does not go through the Pedal. */
  tick(at: number, accented: boolean): void {
    const { context } = this.#audio();
    const source = new OscillatorNode(context, { frequency: accented ? 1760 : 1175 });
    const volume = new GainNode(context, { gain: 0 });
    source.connect(volume).connect(this.#master!);
    volume.gain.setValueAtTime(accented ? 0.5 : 0.3, at);
    volume.gain.exponentialRampToValueAtTime(0.001, at + 0.05);
    source.onended = () => volume.disconnect();
    source.start(at);
    source.stop(at + 0.06);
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
      this.#master = master;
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
