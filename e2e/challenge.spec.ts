import { expect, test, type Page } from '@playwright/test';
import { targetsOf, type LevelId, type Target } from '../src/music/challenge';
import { letters, noteName } from '../src/music/noteNames';
import { noteAt } from '../src/music/notes';
import { standardTuning } from '../src/music/tuning';
import { click, nameEveryNote, openPanel, panelOf, pick, ready } from './guitar';

test.use({ locale: 'en-US', viewport: { width: 1440, height: 900 } });

const guide = (page: Page) => page.locator('.challenge-guide');
const score = (page: Page) => page.locator('.challenge-score dd').allTextContents();
const answer = (page: Page) => page.locator('.challenge-answer');

async function open(page: Page) {
  await page.clock.install();
  await page.goto('/');
  await ready(page);
}

async function start(page: Page) {
  await openPanel(page, 'challenge');
  await page.getByRole('button', { name: /^(Start challenge|Começar desafio)$/ }).click();
  await expect(guide(page)).toBeVisible();
}

const begin = async (page: Page) => {
  await start(page);
  await page.clock.runFor(3200);
};

async function asked(page: Page, level: LevelId): Promise<Target> {
  const name = await page.locator('.challenge-note').textContent();
  const where = (await page.locator('.challenge-question span').textContent())!.match(/\d/)?.[0];
  return targetsOf(level, standardTuning).find(
    ({ note, string }) => noteName(note, letters) === name && string?.toString() === where,
  )!;
}

const wrongFor = ({ note }: Target) =>
  ([6, 5] as const)
    .map((string) => ({ string, fret: 0 }))
    .find((position) => noteAt(position, standardTuning) % 12 !== note)!;

test('a Round counts points, Streaks and time, and keeps the Record', async ({ page }) => {
  await open(page);
  await start(page);
  await expect(guide(page)).toContainText('3Get ready');
  await page.clock.runFor(3200);

  for (const points of ['10', '22', '36']) {
    await click(page, (await asked(page, 'openStrings')).places[0]!);
    await expect.poll(async () => (await score(page))[1]).toBe(points);
    await page.clock.runFor(300);
  }
  await expect(answer(page)).toHaveText('Yes! +14');

  const target = await asked(page, 'openStrings');
  const wrong = wrongFor(target);
  await click(page, wrong);
  await expect(answer(page)).toHaveText(`That was ${noteName(noteAt(wrong, standardTuning), letters)}`);
  expect((await score(page)).slice(1)).toEqual(['36', '0']);
  // Hammering on every string does not pay.
  await click(page, target.places[0]!);
  expect((await score(page))[1]).toBe('36');
  await page.clock.runFor(600);
  await click(page, target.places[0]!);
  await expect.poll(async () => (await score(page))[1]).toBe('46');

  await page.clock.runFor(60_000);
  await expect(guide(page)).toContainText('46 pointsNotes found: 4. Most in a row: 3New record!');

  await page.getByRole('button', { name: 'Again' }).click();
  await page.clock.runFor(64_000);
  await expect(guide(page)).toContainText('0 pointsNotes found: 0. Most in a row: 0Record: 46 points');
  await page.reload();
  await ready(page);
  await openPanel(page, 'challenge');
  await expect(panelOf(page, 'challenge')).toContainText('Record: 46 points');
  await pick(page, 'All frets');
  await expect(panelOf(page, 'challenge')).toContainText('No record at this level yet');
});

test('lights the string and, after three misses, the place, which is then worth nothing', async ({ page }) => {
  await open(page);
  await nameEveryNoteFirst(page);
  await openPanel(page, 'challenge');
  await panelOf(page, 'challenge').getByRole('radio', { name: 'Up to fret 5' }).check();
  await begin(page);
  await expect(page.locator('[data-name-string]')).toHaveCount(0);
  const target = await asked(page, 'frets1to5');
  await expect(page.locator('[data-asked-string]')).toHaveAttribute('data-asked-string', `${target.string}`);
  const wrong = wrongFor(target);
  for (let miss = 1; miss <= 3; miss++) {
    await expect(page.locator('[data-help]')).toHaveCount(0);
    await click(page, wrong);
    await page.clock.runFor(600);
  }
  await expect(page.locator('[data-help]')).toHaveCount(target.places.length);
  await click(page, target.places.find(({ fret }) => fret >= 1 && fret <= 5)!);
  await expect(answer(page)).toHaveText('That is the one');
  expect((await score(page)).slice(1)).toEqual(['0', '0']);
  await page.getByRole('button', { name: 'Stop' }).click();
  await expect(guide(page)).toHaveCount(0);
  await expect(page.locator('[data-name-string]')).not.toHaveCount(0);
});

async function nameEveryNoteFirst(page: Page) {
  await pick(page, 'C D E');
  await nameEveryNote(page);
}

test('a Challenge, an Exercise and a Scale replace one another', async ({ page }) => {
  await open(page);
  await pick(page, 'Blues');
  await start(page);
  await expect(page.locator('.scale-marks')).toHaveCount(0);
  await openPanel(page, 'practice');
  await page.getByRole('button', { name: 'Start exercise' }).click();
  await expect(guide(page)).toHaveCount(0);
  await expect(page.locator('.exercise-marks')).toHaveCount(1);
  await start(page);
  await expect(page.locator('.exercise-marks')).toHaveCount(0);
  await pick(page, 'Blues');
  await expect(guide(page)).toHaveCount(0);
});

for (const [screen, viewport] of Object.entries({
  desktop: { width: 1440, height: 900 },
  tablet: { width: 1024, height: 768 },
  'phone held sideways': { width: 844, height: 390 },
  'small phone held sideways': { width: 667, height: 375 },
})) {
  test(`the question is on screen and clear of the strings on a ${screen}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await open(page);
    await pick(page, 'Português');
    await pick(page, 'Dó Ré Mi');
    for (const [level, name] of [['frets1to5', 'Até a casa 5'], ['wholeFretboard', 'Todas as casas']] as const) {
      await openPanel(page, 'challenge');
      await panelOf(page, 'challenge').getByRole('radio', { name }).check();
      const note = panelOf(page, 'challenge').locator('.panel-note').last();
      await note.scrollIntoViewIfNeeded();
      await expect(note).toBeInViewport({ ratio: 1 });
      if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${viewport.width}-panel.png` });
      if (level === 'frets1to5') await start(page);
      else await page.keyboard.press('Escape');
      await page.clock.runFor(3200);
      // The widest answer there is.
      for (let miss = 0; miss < 3; miss++) {
        await click(page, { string: 6, fret: 2 });
        await page.clock.runFor(600);
      }
      const box = (await guide(page).boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
      const neck = await page.locator('[data-asked-string]').evaluate((element) => {
        const { a, d, e, f } = (element as SVGPathElement).getScreenCTM()!;
        return { top: -28.5 * d + f, bottom: 28.5 * d + f, start: -22 * a + e };
      });
      expect(box.y + box.height).toBeLessThan(neck.top);
      expect(neck.bottom).toBeLessThan(viewport.height);
      if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${viewport.width}-${level}.png` });
    }
  });
}
