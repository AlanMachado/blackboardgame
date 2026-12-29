import { useId } from 'react';

type Props<T extends string> = {
  label: string;
  options: readonly { value: T; label: string; lang?: string }[];
  /** Left undefined when none of the options applies. */
  value: T | undefined;
  onChange: (value: T) => void;
};

/** A few mutually exclusive options, all visible at once. */
export function ChoiceGroup<T extends string>({ label, options, value, onChange }: Props<T>) {
  const name = useId();
  return (
    <fieldset className="choice-group">
      <legend className="visually-hidden">{label}</legend>
      {options.map((option) => (
        <label key={option.value} lang={option.lang}>
          <input
            type="radio"
            name={name}
            checked={option.value === value}
            onChange={() => onChange(option.value)}
          />
          <span>{option.label}</span>
        </label>
      ))}
    </fieldset>
  );
}
