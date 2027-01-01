import { useCallback, useEffect, useRef, useState } from 'react';
import type { StringNumber } from '../guitar/geometry';
import type { Note } from '../music/notes';
import { lowToHigh, type Tuning } from '../music/tuning';
import { NoteTracker, strengthOf } from './detection';
import type { Listening } from './soundEngine';
import { StringListener, type HeardString } from './stringListener';
import { engine } from './usePlaying';

/** Why a Real Guitar cannot be heard. */
export type Trouble = 'refused' | 'missing' | 'busy' | 'silent' | 'lost' | 'failed';

export type AudioInput = { id: string; name: string };

type Connection =
  | { status: 'off' | 'connecting' }
  | { status: 'connected'; input: string; inputs: readonly AudioInput[] };

/** Finding out the Tuning from the open strings. */
export type Tuner = {
  /** The string to play now, or nothing once all six are known. */
  asking: StringNumber | undefined;
  heard: Partial<Record<StringNumber, HeardString>>;
  /** A Note that was played instead, and that this string could not have. */
  misheard?: Note;
};

/** How long to wait for the first string before offering help, in milliseconds. */
const patience = 8000;

const troubleFrom = (error: unknown): Trouble => {
  switch (error instanceof DOMException && error.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'refused';
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'missing';
    case 'NotReadableError':
    case 'AbortError':
      return 'busy';
    default:
      return 'failed';
  }
};

const open = (input: string | undefined) =>
  navigator.mediaDevices.getUserMedia({
    audio: {
      ...(input !== undefined && { deviceId: { exact: input } }),
      // These are meant for voices, and would swallow or bend the sound of a guitar.
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false,
      channelCount: { ideal: 2 },
    },
  });

const release = (stream: MediaStream) => stream.getTracks().forEach((track) => track.stop());

/** Windows lists its default inputs twice, under these ids. */
const repeated = ['default', 'communications'];

async function describe(stream: MediaStream) {
  const [track] = stream.getAudioTracks();
  const all = (await navigator.mediaDevices.enumerateDevices())
    .filter(({ kind }) => kind === 'audioinput')
    .map(({ deviceId, label }) => ({ id: deviceId, name: label }));
  const single = all.filter(({ id }) => !repeated.includes(id));
  const used = track?.getSettings().deviceId;
  // "Default - Microphone (Interface)" is the same input as "Microphone (Interface)".
  const input =
    single.find(({ id }) => id === used) ??
    single.find(({ name }) => name !== '' && track?.label.endsWith(name));
  if (input) return { input: input.id, inputs: single };
  const unlisted = { id: used ?? '', name: track?.label ?? '' };
  return { input: unlisted.id, inputs: [unlisted, ...single] };
}

/**
 * Connects a Real Guitar and follows the single Note it is playing. `onGone` is called when the
 * guitar is disconnected, whether by the Player or by a cable. `onPlayed` is called with each Note as
 * it starts.
 */
export function useRealGuitar(onGone: () => void, onPlayed: (note: Note) => void) {
  const [connection, setConnection] = useState<Connection>({ status: 'off' });
  const [trouble, setTrouble] = useState<Trouble>();
  const [note, setNote] = useState<Note>();
  const [monitoring, setMonitoring] = useState(false);
  const [tuner, setTuner] = useState<Tuner>();
  const waiting = useRef<{ listener: StringListener; tuner: Tuner }>(undefined);
  /** Drawn directly, because the signal changes on every frame. */
  const meter = useRef<HTMLDivElement>(null);
  const listening = useRef<Listening>(undefined);
  const close = useRef(() => {});
  const tellPlayed = useRef(onPlayed);
  useEffect(() => {
    tellPlayed.current = onPlayed;
  });
  /** Tells a connection that was given up from the latest one. */
  const attempt = useRef(0);

  const stop = useCallback(() => {
    attempt.current++;
    close.current();
    close.current = () => {};
    listening.current = undefined;
    waiting.current = undefined;
    setTuner(undefined);
    setMonitoring(false);
    setNote(undefined);
  }, []);

  useEffect(() => stop, [stop]);

  /** Asks for this string, or for the first one still missing. */
  const ask = (heard: Tuner['heard'], string = lowToHigh.find((other) => !heard[other])) => {
    const next: Tuner = { asking: string, heard };
    setTuner(next);
    if (string === undefined) {
      waiting.current = undefined;
      return;
    }
    const others: { -readonly [Other in keyof Tuning]?: Note } = {};
    for (const other of lowToHigh) if (heard[other]) others[other] = heard[other].note;
    waiting.current = { listener: new StringListener(string, others), tuner: next };
  };

  const findTuning = () => ask({});

  const askAgain = (string: StringNumber) => {
    if (!tuner) return;
    const { [string]: _, ...others } = tuner.heard;
    ask(others, string);
  };

  const closeTuner = () => {
    waiting.current = undefined;
    setTuner(undefined);
  };

  const listenForString = (tracker: NoteTracker, time: number) => {
    if (!waiting.current) return;
    const { listener, tuner } = waiting.current;
    const answer = listener.hear(tracker, time);
    if (!answer) return;
    if ('heard' in answer) ask({ ...tuner.heard, [tuner.asking!]: answer.heard });
    else setTuner({ ...tuner, misheard: answer.misheard });
  };

  const connect = async (input?: string) => {
    stop();
    const current = attempt.current;
    setTrouble(undefined);
    setConnection({ status: 'connecting' });

    let stream: MediaStream | undefined;
    try {
      stream = await open(input);
      const described = await describe(stream);
      if (current !== attempt.current) return release(stream);
      follow(stream);
      setConnection({ status: 'connected', ...described });
    } catch (error) {
      if (stream) release(stream);
      if (current !== attempt.current) return;
      console.error('Could not connect the Real Guitar', error);
      setTrouble(troubleFrom(error));
      setConnection({ status: 'off' });
      onGone();
    }
  };

  const follow = (stream: MediaStream) => {
    const signal = engine.listen(stream);
    listening.current = signal;
    const tracker = new NoteTracker();
    const since = performance.now();
    let frame = 0;
    let last: { note: Note | undefined; plucks: number } = { note: undefined, plucks: 0 };

    const look = () => {
      frame = requestAnimationFrame(look);
      const samples = signal.read();
      const now = performance.now();
      const note = tracker.hear(samples, signal.rate, now / 1000);
      setNote(note);
      if (note !== undefined && (note !== last.note || tracker.plucks > last.plucks)) {
        tellPlayed.current(note);
      }
      last = { note, plucks: tracker.plucks };
      listenForString(tracker, now / 1000);
      if (tracker.heardSomething) setTrouble(undefined);
      else if (now - since > patience) setTrouble('silent');
      // From -70 dB, which is silence, up to the loudest signal there is.
      const level = 1 + Math.log10(strengthOf(samples) + 1e-9) / 3.5;
      meter.current?.style.setProperty('--level', String(Math.min(1, Math.max(0, level))));
    };
    look();

    // This happens when the cable is pulled out, but not when the Player disconnects here.
    stream.getAudioTracks()[0]!.onended = () => {
      stop();
      setTrouble('lost');
      setConnection({ status: 'off' });
      onGone();
    };
    close.current = () => {
      cancelAnimationFrame(frame);
      signal.stop();
      release(stream);
    };
  };

  const disconnect = () => {
    stop();
    setTrouble(undefined);
    setConnection({ status: 'off' });
    onGone();
  };

  /** Sends the Real Guitar through the Pedal to the speakers, or stops doing so. */
  const monitor = (on: boolean) => {
    listening.current?.monitor(on);
    setMonitoring(on);
  };

  return {
    connection,
    trouble,
    note,
    meter,
    monitoring,
    monitor,
    connect,
    disconnect,
    tuner,
    findTuning,
    askAgain,
    closeTuner,
  };
}
