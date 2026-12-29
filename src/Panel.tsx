import { useId, type ReactNode } from 'react';

type Props = { label: string; children: ReactNode };

/** A button that opens more controls below it. A click elsewhere or Escape closes them. */
export function Panel({ label, children }: Props) {
  const id = useId();
  return (
    <>
      <button type="button" className="panel-button" popoverTarget={id}>
        <span>{label}</span>
        <svg viewBox="0 0 12 8" aria-hidden="true">
          <path d="M1.5 1.5 6 6l4.5-4.5" />
        </svg>
      </button>
      <div id={id} popover="auto" className="panel">
        {children}
      </div>
    </>
  );
}
