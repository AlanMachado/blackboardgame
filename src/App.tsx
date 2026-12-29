import { useLayoutEffect, useRef, useState } from 'react';
import { ChoiceGroup } from './ChoiceGroup';
import { frame, wholeGuitar } from './guitar/view';
import { ViewControls } from './guitar/ViewControls';
import { VirtualGuitar } from './guitar/VirtualGuitar';
import { localeNames, locales, messages } from './i18n/messages';
import { themes } from './settings/settings';
import { useSettings } from './settings/useSettings';
import { usePlaying } from './sound/usePlaying';

/** How tall the stage is compared with its width, but never flatter than the guitar. */
function useVisibleRatio() {
  const stage = useRef<HTMLDivElement>(null);
  const [visibleRatio, setVisibleRatio] = useState(frame.height / frame.width);
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry!.contentRect;
      if (width > 0) setVisibleRatio(Math.max(frame.height / frame.width, height / width));
    });
    observer.observe(stage.current!);
    return () => observer.disconnect();
  }, []);
  return { stage, visibleRatio };
}

export function App() {
  const { settings, choose } = useSettings();
  const [view, changeView] = useState(wholeGuitar);
  const { stage, visibleRatio } = useVisibleRatio();
  const { soundStatus, sounded, play, takeBack, retry } = usePlaying();
  const text = messages[settings.locale];

  return (
    <>
      <header>
        <h1>Fretboard</h1>
        <div className="settings">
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
          visibleRatio={visibleRatio}
          changeView={changeView}
        />
        <p className="turn-sideways">{text.turnSideways}</p>
      </main>
    </>
  );
}
