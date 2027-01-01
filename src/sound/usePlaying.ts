import { useCallback, useEffect, useState } from 'react';
import { stringNumbers, type Position } from '../guitar/geometry';
import type { SoundedPosition } from '../guitar/VirtualGuitar';
import { noteAt } from '../music/notes';
import type { Tuning } from '../music/tuning';
import type { ControlValues, PresetId } from './presets';
import { SoundEngine } from './soundEngine';

export type SoundStatus = 'loading' | 'ready' | 'failed';

/** The clock that sounds are booked on. */
export type Clock = Pick<SoundEngine, 'now' | 'untilHeard' | 'wake' | 'tick'>;

/** Every sound goes through this one engine, so that both guitars can share the Pedal. */
export const engine = new SoundEngine();
const applyPreset = (id: PresetId, values: ControlValues) => engine.usePreset(id, values);

let lastId = 0;

/** Loads the sounds, plays Positions, and tracks which ones are ringing. */
export function usePlaying(tuning: Tuning) {
  const [soundStatus, setSoundStatus] = useState<SoundStatus>('loading');
  const [sounded, setSounded] = useState<readonly SoundedPosition[]>([]);

  const load = useCallback(() => {
    engine.load().then(
      () => setSoundStatus('ready'),
      (error: unknown) => {
        console.error('Could not load the guitar sounds', error);
        setSoundStatus('failed');
      },
    );
  }, []);

  useEffect(load, [load]);

  useEffect(() => {
    // On touch screens, lifting the finger is what allows sound, not touching.
    const wake = () => engine.wake();
    window.addEventListener('pointerup', wake);
    return () => window.removeEventListener('pointerup', wake);
  }, []);

  const retry = () => {
    setSoundStatus('loading');
    load();
  };

  const schedule = useCallback((position: Position, at?: number) => {
    const id = ++lastId;
    engine.play(
      position.string,
      noteAt(position, tuning),
      () => setSounded((current) => current.filter((other) => other.id !== id)),
      at,
    );
    return () =>
      setSounded((current) => [
        ...current.filter((other) => other.string !== position.string),
        { ...position, id },
      ]);
  }, [tuning]);

  const play = (position: Position) => schedule(position)();

  const takeBack = ({ string }: Position) => {
    engine.stop(string);
    setSounded((current) => current.filter((other) => other.string !== string));
  };

  const silence = useCallback(() => {
    for (const string of stringNumbers) engine.stop(string);
    setSounded([]);
  }, []);

  return {
    soundStatus,
    sounded,
    play,
    schedule,
    takeBack,
    silence,
    retry,
    applyPreset,
    clock: engine as Clock,
  };
}
