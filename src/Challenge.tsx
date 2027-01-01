import { useId } from 'react';
import { ChoiceGroup } from './ChoiceGroup';
import type { Messages } from './i18n/messages';
import { levelIds, type LevelId } from './music/challenge';
import { noteName } from './music/noteNames';
import { Panel } from './Panel';
import type { useChallenge } from './useChallenge';

type PanelProps = {
  text: Messages;
  level: LevelId;
  onChooseLevel: (level: LevelId) => void;
  /** The best Round of this Level so far, if any. */
  record: number | undefined;
  started: boolean;
  /** Left out while the guitar cannot sound yet. */
  onStart: (() => void) | undefined;
};

/** Explains the Challenge and chooses its Level. */
export function ChallengePanel({ text, level, onChooseLevel, record, started, onStart }: PanelProps) {
  const panel = useId();
  const words = text.challenge;
  return (
    <Panel name="challenge" label={words.name} id={panel}>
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
          <span>{words.start}</span>
        </button>
      )}
      <p className="panel-heading">{words.findTheNote}</p>
      <ChoiceGroup
        label={words.level}
        options={levelIds.map((value) => ({ value, label: words.levels[value].name }))}
        value={level}
        onChange={onChooseLevel}
      />
      <p className="panel-note">{words.levels[level].meaning}</p>
      <p className="panel-note">{words.rules}</p>
      <p className="panel-note">
        <strong>{record === undefined ? words.noRecord : words.record(record)}</strong>
      </p>
    </Panel>
  );
}

type GuideProps = {
  text: Messages;
  /** The seven names to write Notes with. */
  names: readonly string[];
  level: LevelId;
  challenge: ReturnType<typeof useChallenge>;
};

/** The question, the time and the points, large enough to read from behind a guitar. */
export function ChallengeGuide({ text, names, level, challenge }: GuideProps) {
  const { countIn, secondsLeft, play, help, result, records, start, stop } = challenge;
  const words = text.challenge;
  const answer = play?.answer;
  const comment = () => {
    if (help.length > 0) return words.help;
    if (!answer) return '';
    return answer.right ? words.right(answer.points) : words.wrong(noteName(answer.note, names));
  };
  return (
    <section className="practice-guide challenge-guide" aria-label={words.findTheNote}>
      <button type="button" className="secondary" onClick={stop}>
        {result ? words.close : words.stop}
      </button>
      {countIn !== undefined && (
        <>
          <strong className="practice-finger">{countIn}</strong>
          <p className="practice-step">
            <strong>{text.practice.getReady}</strong>
          </p>
        </>
      )}
      {play && (
        <>
          <p className="challenge-question" aria-live="polite">
            <strong className="challenge-note">{noteName(play.target.note, names)}</strong>
            <span>
              {play.target.string === undefined ? words.onOpenString : words.onString(play.target.string)}
            </span>
          </p>
          <p
            className="challenge-answer"
            role="status"
            data-right={help.length > 0 ? undefined : answer?.right}
          >
            {comment()}
          </p>
          <dl className="challenge-score">
            <div>
              <dt>{words.time}</dt>
              <dd data-hurry={secondsLeft <= 10}>{secondsLeft}</dd>
            </div>
            <div>
              <dt>{words.points}</dt>
              <dd>{play.points}</dd>
            </div>
            <div>
              <dt>{words.streak}</dt>
              <dd>{play.streak}</dd>
            </div>
          </dl>
        </>
      )}
      <p role="status" className="practice-step" hidden={!result}>
        {result && (
          <>
            <strong>{words.total(result.points)}</strong>
            <span>{words.summary(result.found, result.longestStreak)}</span>
            <span>
              {result.isRecord
                ? words.newRecord
                : records[level] !== undefined && words.record(records[level])}
            </span>
          </>
        )}
      </p>
      {result && (
        <button type="button" className="secondary" onClick={start}>
          {words.again}
        </button>
      )}
    </section>
  );
}
