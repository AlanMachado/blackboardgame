import { locales, type Locale } from '../i18n/messages';
import { noteNamings, type NoteNaming } from '../music/noteNames';
import { parseTuning, type Tuning } from '../music/tuning';
import { parseAdjustments, type Adjustments } from '../sound/presets';

export const themes = ['light', 'dark'] as const;
export type Theme = (typeof themes)[number];

export type Settings = {
  locale: Locale;
  theme: Theme;
  noteNaming: NoteNaming;
  showNoteNames: boolean;
  /** Whether shown names cover every Position, or only open strings and what is played. */
  nameEveryPosition: boolean;
  adjustments: Adjustments;
  tuning: Tuning;
};

const storageKey = 'fretboard.settings';

const oneOf = <T extends string>(allowed: readonly T[], value: unknown): T | undefined =>
  allowed.find((candidate) => candidate === value);

/** Reads saved choices, ignoring anything missing or no longer valid. */
export function parseChoices(raw: string | null): Partial<Settings> {
  let saved: unknown;
  try {
    saved = JSON.parse(raw ?? '{}');
  } catch {
    return {};
  }
  if (typeof saved !== 'object' || saved === null) return {};
  const { locale, theme, noteNaming, showNoteNames, nameEveryPosition, adjustments, tuning } =
    saved as Record<string, unknown>;
  const choices: Partial<Settings> = {};
  const validLocale = oneOf(locales, locale);
  const validTheme = oneOf(themes, theme);
  if (validLocale) choices.locale = validLocale;
  if (validTheme) choices.theme = validTheme;
  const validNaming = oneOf(noteNamings, noteNaming);
  if (validNaming) choices.noteNaming = validNaming;
  if (typeof showNoteNames === 'boolean') choices.showNoteNames = showNoteNames;
  if (typeof nameEveryPosition === 'boolean') choices.nameEveryPosition = nameEveryPosition;
  const validAdjustments = parseAdjustments(adjustments);
  if (Object.keys(validAdjustments).length > 0) choices.adjustments = validAdjustments;
  const validTuning = parseTuning(tuning);
  if (validTuning) choices.tuning = validTuning;
  return choices;
}

export function defaultLocale(browserLanguages: readonly string[]): Locale {
  for (const language of browserLanguages) {
    const base = language.toLowerCase().split('-')[0];
    if (base === 'pt') return 'pt-BR';
    if (base === 'en') return 'en';
  }
  return 'en';
}

// Browsers can refuse storage (private windows, blocked cookies). The simulator
// still works then; it just forgets the choices on reload.
export function loadChoices(): Partial<Settings> {
  try {
    return parseChoices(localStorage.getItem(storageKey));
  } catch {
    return {};
  }
}

export function saveChoices(choices: Partial<Settings>): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(choices));
  } catch {
    // See above.
  }
}
