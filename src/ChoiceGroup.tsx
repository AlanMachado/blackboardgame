import { useId, type ReactNode } from 'react';

type Props<T extends string> = {
  label: string;
  options: readonly { value: T; label: string; lang?: string; icon?: ReactNode }[];
  /** Left undefined when none of the options applies. */
  value: T | undefined;
  onChange: (value: T) => void;
};

/** A few mutually exclusive options, all visible at once. One with an icon shows it instead of its label. */
export function ChoiceGroup<T extends string>({ label, options, value, onChange }: Props<T>) {
  const name = useId();
  return (
    <fieldset className="choice-group">
      <legend className="visually-hidden">{label}</legend>
      {options.map((option) => (
        <label key={option.value} lang={option.lang} title={option.icon ? option.label : undefined}>
          <input
            type="radio"
            name={name}
            checked={option.value === value}
            aria-label={option.icon ? option.label : undefined}
            onChange={() => onChange(option.value)}
          />
          <span aria-hidden={option.icon ? true : undefined}>{option.icon ?? option.label}</span>
        </label>
      ))}
    </fieldset>
  );
}
