import { useId, useRef, useState } from 'react';
import { ChoiceGroup } from './ChoiceGroup';
import { Explanation } from './Explanation';
import type { Messages } from './i18n/messages';
import { Knob } from './Knob';
import {
  controlsOf,
  presetIds,
  valuesOf,
  type Adjustments,
  type ControlValues,
  type PresetId,
} from './sound/presets';

type Props = {
  text: Messages;
  active: PresetId;
  onActivate: (id: PresetId) => void;
  adjustments: Adjustments;
  /** Without values, the Preset goes back to its original settings. */
  onAdjust: (id: PresetId, values: ControlValues | undefined) => void;
};

/** The Pedal below the guitar. It stays open while the Player plays, so changes can be heard. */
export function PedalPanel({ text, active, onActivate, adjustments, onAdjust }: Props) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const toggle = useRef<HTMLButtonElement>(null);
  const preset = text.presets[active];
  const values = valuesOf(active, adjustments);
  const controls = controlsOf(active);

  const close = () => {
    setOpen(false);
    toggle.current?.focus();
  };

  return (
    <div className="pedal-area" data-open={open}>
      <button
        ref={toggle}
        type="button"
        className="panel-button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        <span>{text.pedalTitle(preset.name)}</span>
        <svg viewBox="0 0 12 8" aria-hidden="true">
          <path d={open ? 'M1.5 1.5 6 6l4.5-4.5' : 'M1.5 6 6 1.5 10.5 6'} />
        </svg>
      </button>
      <section
        id={id}
        className="pedal"
        aria-label={text.pedal}
        data-preset={active}
        hidden={!open}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && !event.currentTarget.querySelector(':popover-open')) close();
        }}
      >
        <div className="pedal-presets">
          <ChoiceGroup
            label={text.preset}
            options={presetIds.map((value) => ({ value, label: text.presets[value].name }))}
            value={active}
            onChange={onActivate}
          />
          <Explanation
            text={text}
            entries={[
              { name: text.pedal, meaning: text.pedalMeaning },
              preset,
              ...controls.map((control) => text.controls[control]),
            ]}
            opens="above"
          />
        </div>
        <p>{preset.meaning}</p>
        <div className="pedal-controls">
          {controls.map((control) => (
            <Knob
              key={`${active} ${control}`}
              label={text.controls[control].name}
              value={values[control]!}
              onChange={(value) => onAdjust(active, { ...adjustments[active], [control]: value })}
            />
          ))}
          <button
            type="button"
            className="reset"
            disabled={!adjustments[active]}
            onClick={() => onAdjust(active, undefined)}
          >
            {text.resetPreset}
          </button>
        </div>
      </section>
    </div>
  );
}
