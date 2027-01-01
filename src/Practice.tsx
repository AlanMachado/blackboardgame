import { useId } from 'react';
import { ChoiceGroup } from './ChoiceGroup';
import type { Messages } from './i18n/messages';
import { exerciseIds, fastest, paceStep, slowest, type ExerciseId } from './music/exercises';
import { Panel } from './Panel';
import { Switch } from './Switch';
import { practiceModes, type PracticeMode, type usePractice } from './sound/usePractice';

type PanelProps = {
  text: Messages;
  id: ExerciseId;
  onChoose: (id: ExerciseId) => void;
  mode: PracticeMode;
  onChangeMode: (mode: PracticeMode) => void;
  started: boolean;
  /** Left out while the guitar cannot sound yet. */
  onStart: (() => void) | undefined;
};

/** Chooses an Exercise and how to play it. */
export function PracticePanel(props: PanelProps) {
  const { text, id, onChoose, mode, onChangeMode, started, onStart } = props;
  const panel = useId();
  return (
    <Panel name="practice" label={text.practice.name} id={panel}>
      {!started && (
        <button
          type="button"
          className="start-pattern"
          disabled={!onStart}
          onClick={() => {
            onStart?.();
            document.getElementById(panel)?.hidePopover();
          }}
        >
          <svg viewBox="0 0 12 12" aria-hidden="true">
            <path d="M2.5 1 11 6l-8.5 5Z" />
          </svg>
          <span>{text.practice.start}</span>
        </button>
      )}
      <p className="panel-heading">{text.practice.exercise}</p>
      <ChoiceGroup
        label={text.practice.exercise}
        options={exerciseIds.map((value) => ({ value, label: text.exercises[value].name }))}
        value={id}
        onChange={onChoose}
      />
      <p className="panel-note">{text.exercises[id].meaning}</p>
      <p className="panel-heading practice-modes">{text.practice.mode}</p>
      <ChoiceGroup
        label={text.practice.mode}
        options={practiceModes.map((value) => ({ value, label: text.practice.modes[value].name }))}
        value={mode}
        onChange={onChangeMode}
      />
      <p className="panel-note">
        {text.practice.modes[mode].meaning} {text.practice.care}
      </p>
    </Panel>
  );
}

type GuideProps = {
  text: Messages;
  mode: PracticeMode;
  practice: ReturnType<typeof usePractice>;
  pace: number;
  onChangePace: (pace: number) => void;
  guitarSounds: boolean;
  onChangeGuitarSounds: (on: boolean) => void;
};

/** What to play now, large enough to read from behind a guitar. */
export function PracticeGuide(props: GuideProps) {
  const { text, mode, practice, pace, onChangePace, guitarSounds, onChangeGuitarSounds } = props;
  const { steps, current, countIn, result, again, stop } = practice;
  const step = current === undefined ? undefined : steps[current];
  const words = text.practice;
  return (
    <section className="practice-guide" aria-label={words.name}>
      <button type="button" className="secondary" onClick={stop}>
        {words.stop}
      </button>
      {step && (
        <>
          <strong className="practice-finger" data-open={!step.finger}>
            {step.finger ?? '0'}
          </strong>
          <p className="practice-step">
            <strong>{step.finger ? text.frettingFingers[step.finger] : text.terms.openString.name}</strong>
            <span>{words.place(step.position.string, step.position.fret)}</span>
          </p>
          <p className="practice-stroke" data-stroke={step.stroke}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 4v15M5.5 12.5 12 19l6.5-6.5" />
            </svg>
            <span>{words.strokes[step.stroke]}</span>
          </p>
        </>
      )}
      {countIn !== undefined && (
        <>
          <strong className="practice-finger">{countIn}</strong>
          <p className="practice-step">
            <strong>{words.getReady}</strong>
          </p>
        </>
      )}
      <p role="status" className="practice-step" hidden={result === undefined}>
        {result !== undefined && (
          <>
            <strong>{words.finished}</strong>
            <span>{words.result(result)}</span>
          </>
        )}
      </p>
      {result !== undefined && (
        <button type="button" className="secondary" onClick={again}>
          {words.again}
        </button>
      )}
      {mode === 'metronome' && (
        <>
          <div className="practice-pace" role="group" aria-label={words.pace}>
            <button
              type="button"
              className="secondary"
              aria-label={words.slower}
              title={words.slower}
              disabled={pace <= slowest}
              onClick={() => onChangePace(pace - paceStep)}
            >
              −
            </button>
            <output>
              <strong>{pace}</strong> bpm
            </output>
            <button
              type="button"
              className="secondary"
              aria-label={words.faster}
              title={words.faster}
              disabled={pace >= fastest}
              onClick={() => onChangePace(pace + paceStep)}
            >
              +
            </button>
          </div>
          <Switch label={words.guitarSounds} on={guitarSounds} onChange={onChangeGuitarSounds} />
        </>
      )}
    </section>
  );
}
