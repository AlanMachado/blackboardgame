import { ChoiceGroup } from './ChoiceGroup';
import { VirtualGuitar } from './guitar/VirtualGuitar';
import { localeNames, locales, messages } from './i18n/messages';
import { themes } from './settings/settings';
import { useSettings } from './settings/useSettings';
import { usePlaying } from './sound/usePlaying';

export function App() {
  const { settings, choose } = useSettings();
  const { soundStatus, sounded, play, retry } = usePlaying();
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
        <VirtualGuitar
          description={text.guitarDescription}
          sounded={sounded}
          onPlay={soundStatus === 'ready' ? play : undefined}
        />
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
    </>
  );
}
