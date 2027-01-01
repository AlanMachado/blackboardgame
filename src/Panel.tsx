import { useId, type ReactNode } from 'react';

type Props = {
  /** Tells the panels apart, for styles and tests. */
  name: string;
  label: string;
  /** Given when something outside the panel opens or closes it too. */
  id?: string;
  children: ReactNode;
};

/** A button that opens more controls below it. A click elsewhere or Escape closes them. */
export function Panel({ name, label, id, children }: Props) {
  const ownId = useId();
  return (
    <>
      <button type="button" className="panel-button" data-panel={name} popoverTarget={id ?? ownId}>
        <span>{label}</span>
        <svg viewBox="0 0 12 8" aria-hidden="true">
          <path d="M1.5 1.5 6 6l4.5-4.5" />
        </svg>
      </button>
      <div id={id ?? ownId} popover="auto" className="panel" data-name={name}>
        {children}
      </div>
    </>
  );
}
