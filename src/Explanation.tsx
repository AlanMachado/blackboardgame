import { useId } from 'react';
import type { Messages } from './i18n/messages';

export type Term = keyof Messages['terms'];

type Props = {
  text: Messages;
  terms: readonly Term[];
  /** Where it opens, so that it does not cover the control it explains. */
  opens: 'below' | 'above';
};

/** A small button that explains guitar terms, for Players who want to know. */
export function Explanation({ text, terms, opens }: Props) {
  const id = useId();
  const label = text.whatIs(terms.map((term) => text.terms[term].name));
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
          {terms.map((term) => (
            <div key={term}>
              <dt>{text.terms[term].name}</dt>
              <dd>{text.terms[term].meaning}</dd>
            </div>
          ))}
        </dl>
      </div>
    </>
  );
}
