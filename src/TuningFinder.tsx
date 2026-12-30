import type { StringNumber } from './guitar/geometry';
import type { Messages } from './i18n/messages';
import { noteName } from './music/noteNames';
import { lowToHigh, tuningId, type Tuning } from './music/tuning';
import type { Tuner } from './sound/useRealGuitar';

/** Further than this from the Note, a string sounds out of tune. In hundredths of a semitone. */
const noticeable = 15;

type Props = {
  text: Messages;
  names: readonly string[];
  tuner: Tuner;
  onAskAgain: (string: StringNumber) => void;
  onRestart: () => void;
  onCancel: () => void;
  onUse: (tuning: Tuning) => void;
};

/** Asks for the six open strings, one at a time, and offers the Tuning they make. */
export function TuningFinder({ text, names, tuner, onAskAgain, onRestart, onCancel, onUse }: Props) {
  const words = text.tuning;
  const { asking, heard, misheard } = tuner;
  const found = asking
    ? undefined
    : (Object.fromEntries(lowToHigh.map((string) => [string, heard[string]!.note])) as Tuning);
  const id = found && tuningId(found);
  const off = lowToHigh.filter((string) => Math.abs(heard[string]?.cents ?? 0) > noticeable);

  return (
    <div className="tuning-finder">
      <p className="panel-heading">{words.find}</p>
      <div role="status">
        {asking ? (
          <>
            <p className="ask">{words.ask(asking)}</p>
            <p className="panel-note">
              {misheard === undefined ? words.muteOthers : words.misheard(noteName(misheard, names))}
            </p>
          </>
        ) : (
          <p className="ask">{id ? words.names[id] : words.unnamed}</p>
        )}
      </div>
      <ol className="open-strings">
        {lowToHigh.map((string) => {
          const one = heard[string];
          return (
            <li key={string}>
              <span>{string}</span>
              <button
                type="button"
                disabled={!one}
                aria-current={string === asking}
                aria-label={one && words.repeat(string, noteName(one.note, names))}
                onClick={() => onAskAgain(string)}
              >
                {one ? noteName(one.note, names) : string === asking ? '…' : ''}
              </button>
            </li>
          );
        })}
      </ol>
      {off.length > 0 && (
        <p className="panel-note">
          {off.map((string) => words.off(string, heard[string]!.cents < 0)).join(' ')}
        </p>
      )}
      {found && <p className="panel-note">{words.howToRepeat}</p>}
      <div className="tuning-actions">
        {found && (
          <button type="button" className="connect" onClick={() => onUse(found)}>
            {words.use}
          </button>
        )}
        <button type="button" className="secondary" onClick={onRestart}>
          {words.restart}
        </button>
        <button type="button" className="secondary" onClick={onCancel}>
          {words.cancel}
        </button>
      </div>
    </div>
  );
}
