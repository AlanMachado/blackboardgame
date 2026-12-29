type Props = { label: string; on: boolean; onChange: (on: boolean) => void };

/** Turns one thing on or off. */
export function Switch({ label, on, onChange }: Props) {
  return (
    <label className="switch">
      <input
        type="checkbox"
        role="switch"
        checked={on}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className="switch-track" />
      {label}
    </label>
  );
}
