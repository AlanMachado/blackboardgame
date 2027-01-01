import { useId, type ReactNode } from 'react';

type Props<T extends string> = {
  label: string;
  options: readonly { value: T; label: string; lang?: string; icon?: ReactNode }[];
  /** Writes the label beside an icon too. */
  iconsWithLabels?: boolean;
  /** Left undefined when none of the options applies. */
  value: T | undefined;
  onChange: (value: T) => void;
};

/** A few mutually exclusive options, all visible at once. One with an icon shows it instead of its label, or beside it. */
export function ChoiceGroup<T extends string>({
  label,
  options,
  iconsWithLabels = false,
  value,
  onChange,
}: Props<T>) {
  const name = useId();
  return (
    <fieldset className="choice-group">
      <legend className="visually-hidden">{label}</legend>
      {options.map((option) => {
        const iconOnly = option.icon !== undefined && !iconsWithLabels;
        return (
          <label key={option.value} lang={option.lang} title={iconOnly ? option.label : undefined}>
            <input
              type="radio"
              name={name}
              checked={option.value === value}
              aria-label={iconOnly ? option.label : undefined}
              onChange={() => onChange(option.value)}
            />
            <span aria-hidden={iconOnly ? true : undefined}>
              {option.icon}
              {!iconOnly && option.label}
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}
