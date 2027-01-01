import { ChoiceGroup } from './ChoiceGroup';
import type { Messages } from './i18n/messages';
import type { OpenChord } from './music/chords';
import { noteName } from './music/noteNames';
import { Panel } from './Panel';

type Props = {
  text: Messages;
  /** The seven names to write Roots with. */
  names: readonly string[];
  chord: OpenChord | undefined;
  onChange: (chord: OpenChord | undefined) => void;
  /** The ones that can be held in the current Tuning. */
  chords: readonly OpenChord[];
  /** Whether that is Standard Tuning. */
  standard: boolean;
};

export function ChordPicker({ text, names, chord, chords, standard, onChange }: Props) {
  const title = ({ root, kind }: OpenChord) => text.chordTitle(noteName(root, names), kind);
  return (
    <Panel name="chord" label={chord ? title(chord) : text.chord}>
      <p className="panel-heading">{text.chord}</p>
      <ChoiceGroup
        label={text.chord}
        options={[
          { value: 'none', label: text.noChord },
          ...chords.map((option) => ({ value: option.id, label: title(option) })),
        ]}
        value={chord?.id ?? 'none'}
        onChange={(id) => onChange(chords.find((option) => option.id === id))}
      />
      {!standard && <p className="panel-note">{text.tuning.chords}</p>}
      <p className="panel-note">{chord ? text.chordGuide : text.chordMeaning}</p>
    </Panel>
  );
}
