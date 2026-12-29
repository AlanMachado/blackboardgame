import type { ControlValues, PresetId } from './presets';

/** Moves a setting to a new value fast enough to feel live and slowly enough not to click. */
type Turn = (param: AudioParam, value: number) => void;

type Effect = {
  input: AudioNode;
  output: AudioNode;
  set: (values: ControlValues, turn: Turn) => void;
};

const smoothing = 0.015;
const fade = 0.012;

/** After this many seconds a faded Preset is silent, and can stop using the processor. */
const fadedAfter = 0.15;

const connectInOrder = (...nodes: AudioNode[]) => {
  nodes.reduce((from, to) => from.connect(to));
};

/** A curve for sounds up to `reach` times full level. The sound must be divided by `reach` first. */
function curveOf(shape: (level: number) => number, reach: number, points = 16385) {
  const curve = new Float32Array(points);
  for (let i = 0; i < points; i++) curve[i] = shape(((i / (points - 1)) * 2 - 1) * reach);
  return curve;
}

/** 0 to 1 becomes a cut or boost of up to 14 dB, with no change in the middle. */
const decibels = (value: number) => (value - 0.5) * 28;

/** Goes from `low` to `high` in even steps to the ear. */
const between = (low: number, high: number, value: number) => low * (high / low) ** value;

const overdriveReach = 60;

const effects: Record<PresetId, (context: BaseAudioContext) => Effect> = {
  clean: (context) => {
    const bass = new BiquadFilterNode(context, { type: 'lowshelf', frequency: 220 });
    const middle = new BiquadFilterNode(context, { type: 'peaking', frequency: 750, Q: 0.8 });
    const treble = new BiquadFilterNode(context, { type: 'highshelf', frequency: 2200 });
    connectInOrder(bass, middle, treble);
    return {
      input: bass,
      output: treble,
      set: (values, turn) => {
        turn(bass.gain, decibels(values.bass!));
        turn(middle.gain, decibels(values.middle!));
        turn(treble.gain, decibels(values.treble!));
      },
    };
  },

  overdrive: (context) => {
    // Less bass going in keeps low Notes from turning to mud.
    const tighten = new BiquadFilterNode(context, { type: 'highpass', frequency: 130, Q: 0.5 });
    const drive = new GainNode(context);
    // Rounds the peaks off softly, one side a little more than the other, as a valve does.
    const clip = new WaveShaperNode(context, {
      curve: curveOf(
        (level) => (level > 0 ? Math.tanh(level) : 0.75 * Math.tanh(level / 0.75)),
        overdriveReach,
      ),
      oversample: '4x',
    });
    const centre = new BiquadFilterNode(context, { type: 'highpass', frequency: 25 });
    const tone = new BiquadFilterNode(context, { type: 'lowpass', Q: 0.5 });
    const level = new GainNode(context);
    connectInOrder(tighten, drive, clip, centre, tone, level);
    return {
      input: tighten,
      output: level,
      set: (values, turn) => {
        const amount = between(2, 50, values.drive!);
        turn(drive.gain, amount / overdriveReach);
        turn(tone.frequency, between(900, 7000, values.tone!));
        // More drive also means louder, so this keeps the loudness close to that of Clean.
        const tooLoud = 4.5 + 11 * (1 - (1 - values.drive!) ** 2);
        turn(level.gain, 10 ** (-tooLoud / 20));
      },
    };
  },
};

type Loaded = Effect & { volume: GainNode; gate: GainNode; resting: boolean };

/** The effects unit every sound goes through, with one Preset active at a time. */
export class Pedal {
  readonly input: GainNode;
  readonly output: GainNode;
  #context: BaseAudioContext;
  #loaded = new Map<PresetId, Loaded>();
  #active: PresetId | undefined;

  constructor(context: BaseAudioContext) {
    this.#context = context;
    this.input = new GainNode(context);
    this.output = new GainNode(context);
  }

  /** Makes this Preset the active one, with its controls at these values. */
  use(id: PresetId, values: ControlValues): void {
    const now = this.#context.currentTime;
    const known = this.#loaded.get(id);
    const preset = known ?? this.#load(id);
    const turn: Turn = known
      ? (param, value) => param.setTargetAtTime(value, now, smoothing)
      : (param, value) => {
          param.value = value;
        };
    preset.set(values, turn);
    turn(preset.volume.gain, values.volume! * 2);
    if (this.#active === id) return;

    const isFirst = this.#active === undefined;
    const previous = this.#active && this.#loaded.get(this.#active);
    this.#active = id;
    if (preset.resting) {
      this.input.connect(preset.input);
      preset.resting = false;
    }
    if (isFirst) preset.gate.gain.value = 1;
    else preset.gate.gain.setTargetAtTime(1, now, fade);
    if (previous) {
      previous.gate.gain.setTargetAtTime(0, now, fade);
      setTimeout(() => this.#rest(previous), fadedAfter * 1000);
    }
  }

  #rest(preset: Loaded) {
    if (preset.resting || this.#loaded.get(this.#active!) === preset) return;
    this.input.disconnect(preset.input);
    preset.resting = true;
  }

  #load(id: PresetId): Loaded {
    const effect = effects[id](this.#context);
    const volume = new GainNode(this.#context);
    const gate = new GainNode(this.#context, { gain: 0 });
    connectInOrder(effect.output, volume, gate, this.output);
    const loaded = { ...effect, volume, gate, resting: true };
    this.#loaded.set(id, loaded);
    return loaded;
  }
}

const safeReach = 8;

/** Leaves normal levels untouched and rounds off anything that would crackle in the speakers. */
export function protectSpeakers(context: BaseAudioContext) {
  const input = new GainNode(context, { gain: 1 / safeReach });
  const limit = new WaveShaperNode(context, {
    curve: curveOf((level) => {
      const size = Math.abs(level);
      const knee = 0.7;
      const room = 1 - knee;
      return size <= knee
        ? level
        : Math.sign(level) * (knee + room * Math.tanh((size - knee) / room));
    }, safeReach),
  });
  input.connect(limit);
  return { input, output: limit };
}
