import { useId } from 'react';
import type { Messages } from './i18n/messages';

type Props = {
  text: Messages;
  entries: readonly { name: string; meaning: string }[];
  /** Where it opens, so that it does not cover the control it explains. */
  opens: 'below' | 'above';
};

/** A small button that explains guitar terms, for Players who want to know. */
export function Explanation({ text, entries, opens }: Props) {
  const id = useId();
  const label = text.whatIs(entries.map(({ name }) => name));
  return (
    <>
      <button
        type="button"
        className="explain"
        aria-label={label}
        title={label}
        popoverTarget={id}
      >
        <span aria-hidden="true">?</span>
      </button>
      <div id={id} popover="auto" className="explanation" data-opens={opens}>
        <dl>
          {entries.map(({ name, meaning }) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{meaning}</dd>
            </div>
          ))}
        </dl>
      </div>
    </>
  );
}
