import { ChoiceGroup } from './ChoiceGroup';
import type { Messages } from './i18n/messages';
import { openChords, type OpenChord } from './music/chords';
import { noteName } from './music/noteNames';
import { Panel } from './Panel';

type Props = {
  text: Messages;
  /** The seven names to write Roots with. */
  names: readonly string[];
  chord: OpenChord | undefined;
  onChange: (chord: OpenChord | undefined) => void;
};

export function ChordPicker({ text, names, chord, onChange }: Props) {
  const title = ({ root, kind }: OpenChord) => text.chordTitle(noteName(root, names), kind);
  return (
    <Panel label={chord ? title(chord) : text.chord}>
      <p className="panel-heading">{text.chord}</p>
      <ChoiceGroup
        label={text.chord}
        options={[
          { value: 'none', label: text.noChord },
          ...openChords.map((option) => ({ value: option.id, label: title(option) })),
        ]}
        value={chord?.id ?? 'none'}
        onChange={(id) => onChange(openChords.find((option) => option.id === id))}
      />
      <p className="panel-note">{chord ? text.chordGuide : text.chordMeaning}</p>
    </Panel>
  );
}
