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
  onStop: () => void;
};

/** Starts, stops, chooses and slows down a Fingerpicking Pattern. */
export function PatternControls(props: Props) {
  const { text, id, onChoose, speed, onChangeSpeed, started, onStart, onStop } = props;
  return (
    <div className="pattern-controls">
      <button
        type="button"
        className="start-pattern"
        disabled={!onStart}
        onClick={started ? onStop : onStart}
      >
        <svg viewBox="0 0 12 12" aria-hidden="true">
          <path d={started ? 'M1.5 1.5h9v9h-9Z' : 'M2.5 1 11 6l-8.5 5Z'} />
        </svg>
        <span>{started ? text.stopPattern : text.startPattern}</span>
      </button>
      <Panel label={text.patterns[id].name}>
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
    </div>
  );
}
