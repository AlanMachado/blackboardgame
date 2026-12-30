import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChoiceGroup } from './ChoiceGroup';
import { ChordPicker } from './ChordPicker';
import { Explanation } from './Explanation';
import type { Position } from './guitar/geometry';
import { nameStyleFor } from './guitar/NoteNames';
import { openChordView } from './guitar/regions';
import { frame, pixelsPerMillimetre, wholeGuitar } from './guitar/view';
import { ViewControls } from './guitar/ViewControls';
import { VirtualGuitar } from './guitar/VirtualGuitar';
import { localeNames, locales, messages } from './i18n/messages';
import { heldPosition, openChordsIn, type OpenChord } from './music/chords';
import { letters, noteNamings } from './music/noteNames';
import type { Scale } from './music/scales';
import type { PatternId, Speed } from './music/patterns';
import { isStandard, standardTuning, type Tuning } from './music/tuning';
import { Panel } from './Panel';
import { PatternControls } from './PatternControls';
import { PedalPanel } from './PedalPanel';
import { RealGuitarPanel } from './RealGuitarPanel';
import { ScalePicker } from './ScalePicker';
import { themes } from './settings/settings';
import { Switch } from './Switch';
import { useMediaQuery } from './useMediaQuery';
import { useSettings } from './settings/useSettings';
import { valuesOf, type PresetId } from './sound/presets';
import { usePattern } from './sound/usePattern';
import { usePlaying } from './sound/usePlaying';
import { useRealGuitar } from './sound/useRealGuitar';

function useStageSize() {
  const stage = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ width: number; height: number }>(frame);
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry!.contentRect;
      if (width > 0 && height > 0) setSize({ width, height });
    });
    observer.observe(stage.current!);
    return () => observer.disconnect();
  }, []);
  return { stage, size };
}

export function App() {
  const { settings, choose } = useSettings();
  const [view, changeView] = useState(wholeGuitar);
  const [scale, setScale] = useState<Scale>();
  const [chord, setChord] = useState<OpenChord>();
  const small = useMediaQuery('(max-width: 70rem), (max-height: 30rem)');
  const { stage, size } = useStageSize();
  const [tuning, setTuning] = useState(standardTuning);
  const chords = useMemo(() => openChordsIn(tuning), [tuning]);
  const playing = usePlaying(tuning);
  const { soundStatus, sounded, play, schedule, takeBack, silence, retry } = playing;
  const { clock, applyPreset } = playing;

  const changeTuning = (next: Tuning) => {
    // The strings still ringing belong to the old Tuning, and the chord may need another shape.
    silence();
    setTuning(next);
    setChord((held) => held && openChordsIn(next).find(({ id }) => id === held.id));
  };
  // The Tuning belongs to the guitar that is connected.
  const realGuitar = useRealGuitar(() => changeTuning(standardTuning));
  const [preset, setPreset] = useState<PresetId>('clean');
  useEffect(
    () => applyPreset(preset, valuesOf(preset, settings.adjustments)),
    [applyPreset, preset, settings.adjustments],
  );
  const [patternId, setPatternId] = useState<PatternId>('rising');
  const [speed, setSpeed] = useState<Speed>('normal');
  const pattern = usePattern({ id: patternId, chord, speed, clock, schedule, silence });
  const text = messages[settings.locale];
  const namesFor = { letters, solfege: text.solfege };
  const shownNames = settings.showNoteNames
    ? {
        names: namesFor[settings.noteNaming],
        style: nameStyleFor(pixelsPerMillimetre(view, size)),
        every: settings.nameEveryPosition,
      }
    : undefined;

  const holdChord = (next: OpenChord | undefined) => {
    if (next === chord) return;
    // Lifting the fingers stops the strings, so nothing from the last shape keeps ringing.
    silence();
    setChord(next);
  };

  /** With a chord held, a string sounds its part of the chord wherever it is played. */
  const playHeld = (position: Position) => {
    const held = chord ? heldPosition(chord, position.string) : position;
    if (held) play(held);
  };

  const everyNote = settings.showNoteNames && (
    <Switch
      label={text.everyNote}
      on={settings.nameEveryPosition}
      onChange={(nameEveryPosition) => choose({ nameEveryPosition })}
    />
  );

  const preferences = (
    <>
      {small && everyNote}
      <ChoiceGroup
        label={text.language}
        options={locales.map((locale) => ({
          value: locale,
          label: localeNames[locale],
          lang: locale,
        }))}
        value={settings.locale}
        onChange={(locale) => choose({ locale })}
      />
      <ChoiceGroup
        label={text.theme}
        options={themes.map((theme) => ({ value: theme, label: text[theme] }))}
        value={settings.theme}
        onChange={(theme) => choose({ theme })}
      />
    </>
  );

  return (
    <>
      <header>
        <h1>Fretboard</h1>
        <ScalePicker
          text={text}
          names={namesFor[settings.noteNaming]}
          scale={scale}
          onChange={(next) => {
            setScale(next);
            if (next) holdChord(undefined);
          }}
        />
        <ChordPicker
          text={text}
          names={namesFor[settings.noteNaming]}
          chord={chord}
          chords={chords}
          standard={isStandard(tuning)}
          onChange={(next) => {
            holdChord(next);
            if (!next) return;
            setScale(undefined);
            // From far away the finger numbers are too small to read.
            changeView((current) => (current === wholeGuitar ? openChordView : current));
          }}
        />
        <div className="settings">
          <div className="with-explanation">
            {!small && everyNote}
            <ChoiceGroup
              label={text.noteNames}
              options={[
                { value: 'hidden', label: text.noNames },
                ...noteNamings.map((naming) => ({
                  value: naming,
                  label: namesFor[naming].slice(0, 3).join(' '),
                })),
              ]}
              value={settings.showNoteNames ? settings.noteNaming : 'hidden'}
              onChange={(choice) =>
                choose(
                  choice === 'hidden'
                    ? { showNoteNames: false }
                    : { showNoteNames: true, noteNaming: choice },
                )
              }
            />
            <Explanation
              text={text}
              entries={[text.terms.note, text.terms.sharp, text.terms.noteNaming]}
              opens="below"
            />
          </div>
          <Panel label={text.settings}>{preferences}</Panel>
        </div>
      </header>
      <main>
        <div className="stage" ref={stage}>
          <VirtualGuitar
            description={text.guitarDescription}
            tuning={tuning}
            sounded={sounded}
            shownNames={shownNames}
            scale={scale}
            chord={chord}
            detected={realGuitar.note}
            picking={
              pattern.started
                ? {
                    picks: pattern.picks,
                    current: pattern.current,
                    fingerNames: text.pickingFingers,
                    pixelsPerMillimetre: pixelsPerMillimetre(view, size),
                  }
                : undefined
            }
            onPlay={soundStatus === 'ready' ? playHeld : undefined}
            onTakeBack={takeBack}
            view={view}
            changeView={changeView}
          />
          <RealGuitarPanel
            text={text}
            names={namesFor[settings.noteNaming]}
            guitar={realGuitar}
            tuning={tuning}
            onChangeTuning={changeTuning}
          />
          <PedalPanel
            text={text}
            active={preset}
            onActivate={setPreset}
            adjustments={settings.adjustments}
            onAdjust={(id, values) =>
              choose({ adjustments: { ...settings.adjustments, [id]: values } })
            }
          />
        </div>
        {chord && (
          <PatternControls
            text={text}
            id={patternId}
            onChoose={setPatternId}
            speed={speed}
            onChangeSpeed={setSpeed}
            started={pattern.started}
            onStart={soundStatus === 'ready' ? pattern.start : undefined}
            onStop={pattern.stop}
          />
        )}
        <div className="sound-status" data-status={soundStatus} role="status">
          {soundStatus === 'loading' && <p>{text.soundsLoading}</p>}
          {soundStatus === 'failed' && (
            <>
              <p>{text.soundsFailed}</p>
              <button type="button" onClick={retry}>
                {text.tryAgain}
              </button>
            </>
          )}
        </div>
        <ViewControls
          text={text}
          view={view}
          visibleRatio={Math.max(frame.height / frame.width, size.height / size.width)}
          changeView={changeView}
        />
        <p className="turn-sideways">{text.turnSideways}</p>
      </main>
    </>
  );
}
