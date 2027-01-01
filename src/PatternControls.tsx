import { useId } from 'react';
import { ChoiceGroup } from './ChoiceGroup';
import type { Messages } from './i18n/messages';
import { patternIds, speedNames, type PatternId, type Speed } from './music/patterns';
import { Panel } from './Panel';

type Props = {
  text: Messages;
  id: PatternId;
  onChoose: (id: PatternId) => void;
  speed: Speed;
  onChangeSpeed: (speed: Speed) => void;
  started: boolean;
  /** Left out while the guitar cannot sound yet. */
  onStart: (() => void) | undefined;
};

/** Starts, chooses and slows down a Fingerpicking Pattern. */
export function PatternControls(props: Props) {
  const { text, id, onChoose, speed, onChangeSpeed, started, onStart } = props;
  const panel = useId();
  return (
    <Panel name="pattern" label={text.pattern} id={panel}>
      {!started && (
        <button
          type="button"
          className="start-pattern"
          disabled={!onStart}
          onClick={() => {
            onStart?.();
            // Out of the way of the strings that are about to be marked.
            document.getElementById(panel)?.hidePopover();
          }}
        >
          <svg viewBox="0 0 12 12" aria-hidden="true">
            <path d="M2.5 1 11 6l-8.5 5Z" />
          </svg>
          <span>{text.startPattern}</span>
        </button>
      )}
      <p className="panel-heading">{text.pattern}</p>
      <ChoiceGroup
        label={text.pattern}
        options={patternIds.map((value) => ({ value, label: text.patterns[value].name }))}
        value={id}
        onChange={onChoose}
      />
      <p className="panel-heading">{text.speed}</p>
      <ChoiceGroup
        label={text.speed}
        options={speedNames.map((value) => ({ value, label: text.speeds[value] }))}
        value={speed}
        onChange={onChangeSpeed}
      />
      <p className="panel-note">
        {text.patterns[id].meaning} {text.pickingFingersGuide}
      </p>
    </Panel>
  );
}

/** Stays on screen while a pattern plays, so it can be stopped without the Menu. */
export function StopPattern({ text, onStop }: { text: Messages; onStop: () => void }) {
  return (
    <button type="button" className="start-pattern stop-pattern" onClick={onStop}>
      <svg viewBox="0 0 12 12" aria-hidden="true">
        <path d="M1.5 1.5h9v9h-9Z" />
      </svg>
      <span>{text.stopPattern}</span>
    </button>
  );
}
