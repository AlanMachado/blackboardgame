import { levelIds, type LevelId } from '../music/challenge';

/** The most points ever made in one Round of each Level. */
export type Records = Partial<Record<LevelId, number>>;

const storageKey = 'fretboard.records';

/** Reads saved Records, ignoring anything that is not a number of points. */
export function parseRecords(raw: string | null): Records {
  try {
    const saved = JSON.parse(raw ?? '{}') as Record<string, unknown> | null;
    return Object.fromEntries(
      levelIds
        .map((level) => [level, saved?.[level]] as const)
        .filter(([, points]) => Number.isSafeInteger(points) && (points as number) > 0),
    );
  } catch {
    return {};
  }
}

// As with the settings, a browser that refuses storage only forgets them on reload.
export function loadRecords(): Records {
  try {
    return parseRecords(localStorage.getItem(storageKey));
  } catch {
    return {};
  }
}

export function saveRecords(records: Records): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(records));
  } catch {
    // See above.
  }
}
