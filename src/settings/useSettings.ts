import { useLayoutEffect, useState } from 'react';
import { standardTuning } from '../music/tuning';
import { useMediaQuery } from '../useMediaQuery';
import { defaultLocale, loadChoices, saveChoices, type Settings } from './settings';

const noAdjustments = {};

/** The Player's choices, falling back to what the browser and system prefer. */
export function useSettings() {
  const [choices, setChoices] = useState(loadChoices);
  const systemIsDark = useMediaQuery('(prefers-color-scheme: dark)');

  const settings: Settings = {
    locale: choices.locale ?? defaultLocale(navigator.languages),
    theme: choices.theme ?? (systemIsDark ? 'dark' : 'light'),
    noteNaming: choices.noteNaming ?? 'letters',
    showNoteNames: choices.showNoteNames ?? false,
    nameEveryPosition: choices.nameEveryPosition ?? false,
    adjustments: choices.adjustments ?? noAdjustments,
    tuning: choices.tuning ?? standardTuning,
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
