import { useCallback, useEffect, useRef, useState } from 'react';
import type { Note } from '../music/notes';
import { NoteTracker, strengthOf } from './detection';
import type { Listening } from './soundEngine';
import { engine } from './usePlaying';

/** Why a Real Guitar cannot be heard. */
export type Trouble = 'refused' | 'missing' | 'busy' | 'silent' | 'lost' | 'failed';

export type AudioInput = { id: string; name: string };

type Connection =
  | { status: 'off' | 'connecting' }
  | { status: 'connected'; input: string; inputs: readonly AudioInput[] };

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

/** Connects a Real Guitar and follows the single Note it is playing. */
export function useRealGuitar() {
  const [connection, setConnection] = useState<Connection>({ status: 'off' });
  const [trouble, setTrouble] = useState<Trouble>();
  const [note, setNote] = useState<Note>();
  const [monitoring, setMonitoring] = useState(false);
  /** Drawn directly, because the signal changes on every frame. */
  const meter = useRef<HTMLDivElement>(null);
  const listening = useRef<Listening>(undefined);
  const close = useRef(() => {});
  /** Tells a connection that was given up from the latest one. */
  const attempt = useRef(0);

  const stop = useCallback(() => {
    attempt.current++;
    close.current();
    close.current = () => {};
    listening.current = undefined;
    setMonitoring(false);
    setNote(undefined);
  }, []);

  useEffect(() => stop, [stop]);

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
    }
  };

  const follow = (stream: MediaStream) => {
    const signal = engine.listen(stream);
    listening.current = signal;
    const tracker = new NoteTracker();
    const since = performance.now();
    let frame = 0;

    const look = () => {
      frame = requestAnimationFrame(look);
      const samples = signal.read();
      const now = performance.now();
      setNote(tracker.hear(samples, signal.rate, now / 1000));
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
  };

  /** Sends the Real Guitar through the Pedal to the speakers, or stops doing so. */
  const monitor = (on: boolean) => {
    listening.current?.monitor(on);
    setMonitoring(on);
  };

  return { connection, trouble, note, meter, monitoring, monitor, connect, disconnect };
}
