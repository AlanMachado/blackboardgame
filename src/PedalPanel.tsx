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
  onClose: () => void;
};

const pedalId = 'pedal';

type ButtonProps = { text: Messages; active: PresetId; open: boolean; onToggle: () => void };

/** Opens and closes the Pedal, and names the active Preset. */
export function PedalButton({ text, active, open, onToggle }: ButtonProps) {
  return (
    <button
      type="button"
      className="panel-button"
      data-panel="pedal"
      aria-expanded={open}
      aria-controls={open ? pedalId : undefined}
      onClick={onToggle}
    >
      <span>{text.pedalTitle(text.presets[active].name)}</span>
    </button>
  );
}

/** Stays open while the Player plays, so changes can be heard. */
export function PedalPanel({ text, active, onActivate, adjustments, onAdjust, onClose }: Props) {
  const preset = text.presets[active];
  const values = valuesOf(active, adjustments);
  const controls = controlsOf(active);

  return (
    <section
      id={pedalId}
      className="pedal"
      aria-label={text.pedal}
      data-preset={active}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !event.currentTarget.querySelector(':popover-open')) onClose();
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
        <button type="button" className="close" aria-label={text.closePedal} title={text.closePedal} onClick={onClose}>
          <svg viewBox="0 0 12 12" aria-hidden="true">
            <path d="m2 2 8 8M10 2l-8 8" />
          </svg>
        </button>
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
  );
}
