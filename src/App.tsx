import { useLayoutEffect, useRef, useState } from 'react';
import { ChoiceGroup } from './ChoiceGroup';
import { Explanation } from './Explanation';
import { nameStyleFor } from './guitar/NoteNames';
import { frame, pixelsPerMillimetre, wholeGuitar } from './guitar/view';
import { ViewControls } from './guitar/ViewControls';
import { VirtualGuitar } from './guitar/VirtualGuitar';
import { localeNames, locales, messages } from './i18n/messages';
import { letters, noteNamings } from './music/noteNames';
import { themes } from './settings/settings';
import { Switch } from './Switch';
import { useSettings } from './settings/useSettings';
import { usePlaying } from './sound/usePlaying';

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
  const { stage, size } = useStageSize();
  const { soundStatus, sounded, play, takeBack, retry } = usePlaying();
  const text = messages[settings.locale];
  const namesFor = { letters, solfege: text.solfege };
  const shownNames = settings.showNoteNames
    ? {
        names: namesFor[settings.noteNaming],
        style: nameStyleFor(pixelsPerMillimetre(view, size)),
        every: settings.nameEveryPosition,
      }
    : undefined;

  return (
    <>
      <header>
        <h1>Fretboard</h1>
        <div className="settings">
          <div className="with-explanation">
            {settings.showNoteNames && (
              <Switch
                label={text.everyNote}
                on={settings.nameEveryPosition}
                onChange={(nameEveryPosition) => choose({ nameEveryPosition })}
              />
            )}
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
            <Explanation text={text} terms={['note', 'sharp', 'noteNaming']} opens="below" />
          </div>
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
        </div>
      </header>
      <main>
        <div className="stage" ref={stage}>
          <VirtualGuitar
            description={text.guitarDescription}
            sounded={sounded}
            shownNames={shownNames}
            onPlay={soundStatus === 'ready' ? play : undefined}
            onTakeBack={takeBack}
            view={view}
            changeView={changeView}
          />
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
