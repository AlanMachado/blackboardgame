import { useLayoutEffect, useState, useSyncExternalStore } from 'react';
import { defaultLocale, loadChoices, saveChoices, type Settings } from './settings';

const darkQuery = matchMedia('(prefers-color-scheme: dark)');

const subscribeToSystemTheme = (onChange: () => void) => {
  darkQuery.addEventListener('change', onChange);
  return () => darkQuery.removeEventListener('change', onChange);
};

/** The Player's choices, falling back to what the browser and system prefer. */
export function useSettings() {
  const [choices, setChoices] = useState(loadChoices);
  const systemIsDark = useSyncExternalStore(subscribeToSystemTheme, () => darkQuery.matches);

  const settings: Settings = {
    locale: choices.locale ?? defaultLocale(navigator.languages),
    theme: choices.theme ?? (systemIsDark ? 'dark' : 'light'),
    noteNaming: choices.noteNaming ?? 'letters',
    showNoteNames: choices.showNoteNames ?? false,
    nameEveryPosition: choices.nameEveryPosition ?? false,
  };

  useLayoutEffect(() => {
    document.documentElement.lang = settings.locale;
    document.documentElement.dataset.theme = settings.theme;
  }, [settings.locale, settings.theme]);

  const choose = (change: Partial<Settings>) => {
    const next = { ...choices, ...change };
    setChoices(next);
    saveChoices(next);
  };

  return { settings, choose };
}
