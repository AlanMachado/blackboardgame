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

/** A Preset's nodes take a moment to give out sound, so fading to it sooner would click. */
const wakingUp = 0.02;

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

/** More drive also means louder. This keeps a Preset close to Clean, by the decibels measured. */
const evenLoudness = (drive: number, atLeast: number, more: number) =>
  10 ** (-(atLeast + more * (1 - (1 - drive) ** 2)) / 20);

/** Beyond this level the curves below are flat, and the clipper holds their last value. */
const clipReach = 8;

/** Bends the wave from the very start, but slowly, so soft picking stays almost clean. */
const breakUp = (level: number) => level / (1 + Math.abs(level) ** 1.6) ** (1 / 1.6);

/** Cuts the peaks off abruptly, which sounds sharp and aggressive. */
const clipHard = (level: number) => level / (1 + Math.abs(level) ** 6) ** (1 / 6);

/** Uneven, with some of the wave folded over, which adds a buzzing octave above the Note. */
const square = (level: number) =>
  Math.tanh(level * 1.6 + 0.35) - Math.tanh(0.35) + 0.3 * Math.tanh(Math.abs(level));

function clipper(context: BaseAudioContext, shape: (level: number) => number) {
  const input = new GainNode(context);
  const clip = new WaveShaperNode(context, {
    curve: curveOf(shape, clipReach),
    oversample: '4x',
  });
  // An uneven curve pushes the wave off centre, which would thump when the sound starts or stops.
  const output = new BiquadFilterNode(context, { type: 'highpass', frequency: 25 });
  connectInOrder(input, clip, output);
  return { input, output };
}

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

  crunch: (context) => {
    const tighten = new BiquadFilterNode(context, { type: 'highpass', frequency: 70, Q: 0.5 });
    const { input: drive, output: clipped } = clipper(context, breakUp);
    const bass = new BiquadFilterNode(context, { type: 'lowshelf', frequency: 220 });
    const treble = new BiquadFilterNode(context, { type: 'highshelf', frequency: 2000 });
    const speaker = new BiquadFilterNode(context, { type: 'lowpass', frequency: 6500, Q: 0.6 });
    const level = new GainNode(context);
    connectInOrder(tighten, drive);
    connectInOrder(clipped, bass, treble, speaker, level);
    return {
      input: tighten,
      output: level,
      set: (values, turn) => {
        turn(drive.gain, between(1.5, 14, values.drive!) / clipReach);
        turn(bass.gain, decibels(values.bass!));
        turn(treble.gain, decibels(values.treble!) + 3);
        turn(level.gain, evenLoudness(values.drive!, 2.2, 12.3));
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
        turn(level.gain, evenLoudness(values.drive!, 4.5, 11));
      },
    };
  },

  distortion: (context) => {
    // Cutting the bass before so much gain is what makes it tight instead of woolly.
    const tighten = new BiquadFilterNode(context, { type: 'highpass', frequency: 220, Q: 0.6 });
    const { input: drive, output: clipped } = clipper(context, clipHard);
    const bass = new BiquadFilterNode(context, { type: 'lowshelf', frequency: 160, gain: 7 });
    const middle = new BiquadFilterNode(context, { type: 'peaking', frequency: 600, Q: 0.9 });
    const tone = new BiquadFilterNode(context, { type: 'lowpass', Q: 0.7 });
    const level = new GainNode(context);
    connectInOrder(tighten, drive);
    connectInOrder(clipped, bass, middle, tone, level);
    return {
      input: tighten,
      output: level,
      set: (values, turn) => {
        turn(drive.gain, between(12, 260, values.drive!) / clipReach);
        // Scooped at the original setting, the way modern rock distortion sounds.
        turn(middle.gain, decibels(values.middle!) - 6);
        turn(tone.frequency, between(1800, 9500, values.tone!));
        turn(level.gain, evenLoudness(values.drive!, 14.4, 3));
      },
    };
  },

  fuzz: (context) => {
    // The opposite of Distortion: all the bass goes in, and the wave comes out almost square.
    const thicken = new BiquadFilterNode(context, { type: 'lowshelf', frequency: 250, gain: 8 });
    const { input: drive, output: clipped } = clipper(context, square);
    const tone = new BiquadFilterNode(context, { type: 'lowpass', Q: 1.1 });
    const level = new GainNode(context);
    connectInOrder(thicken, drive);
    connectInOrder(clipped, tone, level);
    return {
      input: thicken,
      output: level,
      set: (values, turn) => {
        turn(drive.gain, between(8, 300, values.drive!) / clipReach);
        turn(tone.frequency, between(600, 6000, values.tone!));
        turn(level.gain, evenLoudness(values.drive!, 15.7, 3));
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
    const fadeAt = now + (preset.resting ? wakingUp : 0);
    if (preset.resting) {
      this.input.connect(preset.input);
      preset.resting = false;
    }
    // A fade that has not begun yet belongs to a change the Player has already moved on from.
    const fadeTo = (gate: GainNode, value: number) => {
      gate.gain.cancelScheduledValues(now);
      gate.gain.setTargetAtTime(value, fadeAt, fade);
    };
    if (isFirst) preset.gate.gain.value = 1;
    else fadeTo(preset.gate, 1);
    if (previous) {
      fadeTo(previous.gate, 0);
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
