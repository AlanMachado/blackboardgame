import { ChoiceGroup } from './ChoiceGroup';
import { VirtualGuitar } from './guitar/VirtualGuitar';
import { localeNames, locales, messages } from './i18n/messages';
import { themes } from './settings/settings';
import { useSettings } from './settings/useSettings';

export function App() {
  const { settings, choose } = useSettings();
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
        <VirtualGuitar description={text.guitarDescription} />
        <p>{text.guitarSummary}</p>
        <p className="turn-sideways">{text.turnSideways}</p>
      </main>
    </>
  );
}
