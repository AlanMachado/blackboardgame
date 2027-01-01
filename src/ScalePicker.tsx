import { useState } from 'react';
import { ChoiceGroup } from './ChoiceGroup';
import type { Messages } from './i18n/messages';
import { noteName } from './music/noteNames';
import { roots, scaleKinds, type Scale } from './music/scales';
import { Panel } from './Panel';

type Props = {
  text: Messages;
  /** The seven names to write Roots with. */
  names: readonly string[];
  scale: Scale | undefined;
  onChange: (scale: Scale | undefined) => void;
};

export function ScalePicker({ text, names, scale, onChange }: Props) {
  // Kept while no Scale is shown, so the Player's Root is still there for the next one.
  const [lastRoot, setLastRoot] = useState(0);
  const root = scale?.root ?? lastRoot;

  return (
    <Panel
      name="scale"
      label={
        scale
          ? text.scaleTitle(noteName(scale.root, names), text.scales[scale.kind].name)
          : text.scale
      }
    >
      <p className="panel-heading">{text.scale}</p>
      <ChoiceGroup
        label={text.scale}
        options={[
          { value: 'none', label: text.noScale },
          ...scaleKinds.map((kind) => ({ value: kind, label: text.scales[kind].name })),
        ]}
        value={scale?.kind ?? 'none'}
        onChange={(kind) => onChange(kind === 'none' ? undefined : { root, kind })}
      />
      <p className="panel-heading">{text.root}</p>
      <ChoiceGroup
        label={text.root}
        options={roots.map((value) => ({ value: `${value}`, label: noteName(value, names) }))}
        value={`${root}`}
        onChange={(value) => {
          setLastRoot(Number(value));
          onChange({ root: Number(value), kind: scale?.kind ?? 'major' });
        }}
      />
      <p className="panel-note">
        {scale ? `${text.scales[scale.kind].meaning} ${text.rootMeaning}` : text.scaleMeaning}
      </p>
    </Panel>
  );
}
