import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChallengeGuide, ChallengePanel } from './Challenge';
import { ChoiceGroup } from './ChoiceGroup';
import { ChordPicker } from './ChordPicker';
import { Explanation } from './Explanation';
import type { Position } from './guitar/geometry';
import { nameStyleFor } from './guitar/NoteNames';
import { challengeView, exerciseView, openChordView } from './guitar/regions';
import { frame, pixelsPerMillimetre, wholeFretboard } from './guitar/view';
import { ViewControls } from './guitar/ViewControls';
import { VirtualGuitar } from './guitar/VirtualGuitar';
import { localeNames, locales, messages } from './i18n/messages';
import { heldPosition, openChordsIn, type OpenChord } from './music/chords';
import type { LevelId } from './music/challenge';
import { letters, noteNamings } from './music/noteNames';
import { firstPace, stepsOf, type ExerciseId } from './music/exercises';
import type { Scale } from './music/scales';
import type { PatternId, Speed } from './music/patterns';
import { isStandard, standardTuning, type Tuning } from './music/tuning';
import { Panel } from './Panel';
import { PatternControls, StopPattern } from './PatternControls';
import { PedalButton, PedalPanel } from './PedalPanel';
import { PracticeGuide, PracticePanel } from './Practice';
import { Menu } from './Menu';
import { languageIcon, localeIcons, themeIcons } from './icons';
import { RealGuitarPanel, RealGuitarStatus } from './RealGuitarPanel';
import { ScalePicker } from './ScalePicker';
import { themes } from './settings/settings';
import { Switch } from './Switch';
import { useSettings } from './settings/useSettings';
import { useChallenge } from './useChallenge';
import { valuesOf, type PresetId } from './sound/presets';
import { usePattern } from './sound/usePattern';
import { usePlaying } from './sound/usePlaying';
import { usePractice, type PracticeMode } from './sound/usePractice';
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

/** In pixels per millimetre. A laptop shows the whole Fretboard larger than this. */
const readableFingers = 2.3;

export function App() {
  const { settings, choose } = useSettings();
  const [view, changeView] = useState(wholeFretboard);
  const [scale, setScale] = useState<Scale>();
  const [chord, setChord] = useState<OpenChord>();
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
  const [exerciseId, setExerciseId] = useState<ExerciseId>('crossing');
  const [mode, setMode] = useState<PracticeMode>('metronome');
  const [pace, setPace] = useState(firstPace);
  const [guitarSounds, setGuitarSounds] = useState(true);
  const practice = usePractice({
    id: exerciseId,
    mode,
    pace,
    guitarSounds,
    tuning,
    clock,
    schedule,
    silence,
  });
  const [level, setLevel] = useState<LevelId>('openStrings');
  const challenge = useChallenge(level, tuning);
  // The Tuning belongs to the guitar that is connected.
  const realGuitar = useRealGuitar(
    () => changeTuning(standardTuning),
    (note) => {
      practice.heard(note);
      challenge.heard(note);
    },
  );
  const [pedalOpen, setPedalOpen] = useState(false);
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
  // The marks of an Exercise have finger numbers where the names would be, and in a Challenge the
  // names would give the answers away.
  const shownNames = settings.showNoteNames && !practice.started && !challenge.started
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
    if (!held) return;
    play(held);
    practice.played(held);
    challenge.played(held);
  };

  /** Shows the whole Exercise, and closer on a screen too small to read it from far away. */
  const frameExercise = (id: ExerciseId) => {
    const scale = pixelsPerMillimetre(wholeFretboard, size);
    const positions = stepsOf(id).map(({ position }) => position);
    changeView(
      scale < readableFingers ? exerciseView(positions, readableFingers / scale) : wholeFretboard,
    );
  };

  const startPractice = () => {
    holdChord(undefined);
    setScale(undefined);
    challenge.stop();
    frameExercise(exerciseId);
    practice.start();
  };

  const startChallenge = () => {
    holdChord(undefined);
    setScale(undefined);
    practice.stop();
    changeView(challengeView(level));
    challenge.start();
  };

  return (
    <>
      <Menu side="top" label={text.menu}>
        <h1>Fretboard</h1>
        <ScalePicker
          text={text}
          names={namesFor[settings.noteNaming]}
          scale={scale}
          onChange={(next) => {
            setScale(next);
            if (!next) return;
            holdChord(undefined);
            practice.stop();
            challenge.stop();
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
            practice.stop();
            challenge.stop();
            setScale(undefined);
            // On a small screen the finger numbers are too small to read from far away.
            if (view === wholeFretboard && pixelsPerMillimetre(view, size) < readableFingers) {
              changeView(openChordView);
            }
          }}
        />
        {chord && (
          <PatternControls
            text={text}
            id={patternId}
            onChoose={setPatternId}
            speed={speed}
            onChangeSpeed={setSpeed}
            started={pattern.started}
            onStart={soundStatus === 'ready' ? pattern.start : undefined}
          />
        )}
        <PracticePanel
          text={text}
          id={exerciseId}
          onChoose={(id) => {
            setExerciseId(id);
            if (practice.started) frameExercise(id);
          }}
          mode={mode}
          onChangeMode={setMode}
          started={practice.started}
          onStart={soundStatus === 'ready' ? startPractice : undefined}
        />
        <ChallengePanel
          text={text}
          level={level}
          onChooseLevel={(next) => {
            setLevel(next);
            if (challenge.started) changeView(challengeView(next));
          }}
          record={challenge.records[level]}
          started={challenge.started}
          onStart={soundStatus === 'ready' ? startChallenge : undefined}
        />
        <Panel name="notes" label={text.noteNames}>
          <div className="with-explanation">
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
              opens="above"
            />
          </div>
          {settings.showNoteNames && (
            <Switch
              label={text.everyNote}
              on={settings.nameEveryPosition}
              onChange={(nameEveryPosition) => choose({ nameEveryPosition })}
            />
          )}
        </Panel>
        <PedalButton
          text={text}
          active={preset}
          open={pedalOpen}
          onToggle={() => setPedalOpen(!pedalOpen)}
        />
        <RealGuitarPanel
          text={text}
          names={namesFor[settings.noteNaming]}
          guitar={realGuitar}
          tuning={tuning}
          onChangeTuning={changeTuning}
        />
        <div className="preferences">
          <ChoiceGroup
            label={text.theme}
            options={themes.map((theme) => ({
              value: theme,
              label: text[theme],
              icon: themeIcons[theme],
            }))}
            value={settings.theme}
            onChange={(theme) => choose({ theme })}
          />
          <Panel name="language" label={text.language} icon={languageIcon}>
            <ChoiceGroup
              label={text.language}
              iconsWithLabels
              options={locales.map((locale) => ({
                value: locale,
                label: localeNames[locale],
                lang: locale,
                icon: localeIcons[locale],
              }))}
              value={settings.locale}
              onChange={(locale) => choose({ locale })}
            />
          </Panel>
        </div>
      </Menu>
      <main>
        <div className="stage" ref={stage}>
          <VirtualGuitar
            description={text.guitarDescription}
            tuning={tuning}
            sounded={sounded}
            shownNames={shownNames}
            scale={scale}
            chord={chord}
            // An Exercise already shows where to play, and a Challenge must not show it.
            detected={practice.started || challenge.started ? undefined : realGuitar.note}
            exercise={practice.started ? practice : undefined}
            challenge={
              challenge.started
                ? { string: challenge.play?.target.string, help: challenge.help }
                : undefined
            }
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
          <RealGuitarStatus
            text={text}
            names={namesFor[settings.noteNaming]}
            guitar={realGuitar}
            tuning={tuning}
          />
          {practice.started && (
            <PracticeGuide
              text={text}
              mode={mode}
              practice={practice}
              pace={pace}
              onChangePace={setPace}
              guitarSounds={guitarSounds}
              onChangeGuitarSounds={setGuitarSounds}
            />
          )}
          {challenge.started && (
            <ChallengeGuide
              text={text}
              names={namesFor[settings.noteNaming]}
              level={level}
              challenge={challenge}
            />
          )}
          {pattern.started && <StopPattern text={text} onStop={pattern.stop} />}
          {pedalOpen && (
            <PedalPanel
              text={text}
              active={preset}
              onActivate={setPreset}
              adjustments={settings.adjustments}
              onAdjust={(id, values) =>
                choose({ adjustments: { ...settings.adjustments, [id]: values } })
              }
              onClose={() => setPedalOpen(false)}
            />
          )}
        </div>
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
        <p className="turn-sideways">{text.turnSideways}</p>
      </main>
      <Menu side="bottom" label={text.zoom}>
        <ViewControls
          text={text}
          view={view}
          visibleRatio={Math.max(frame.height / frame.width, size.height / size.width)}
          changeView={changeView}
        />
      </Menu>
    </>
  );
}
