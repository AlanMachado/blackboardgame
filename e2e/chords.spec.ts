import { expect, test, type Page } from '@playwright/test';
import { above, below, chooseSetting, click, drag, nameEveryNote, ready, sounded } from './guitar';
import { fretX } from '../src/guitar/geometry';

test.use({ locale: 'en-US', viewport: { width: 1440, height: 900 } });

const chordButton = (page: Page) => page.locator('.panel-button').nth(1);

async function hold(page: Page, name: string) {
  await chordButton(page).click();
  await page.getByRole('radio', { name, exact: true }).check();
  await page.keyboard.press('Escape');
}

/** The view is framed on the first frets, so Strum there. */
const strumOnNeck = (page: Page) =>
  drag(page, [
    { x: fretX(4) + 10, y: -45 },
    { x: fretX(4) + 10, y: 45 },
  ]);

test('shows fingers, open strings and unused strings', async ({ page }) => {
  await page.goto('/');
  await hold(page, 'C major');
  const marks = await page.locator('[data-chord-string]').evaluateAll((all) =>
    all.map((mark) =>
      ['string', 'use', 'fret', 'finger']
        .map((part) => mark.getAttribute(`data-chord-${part}`))
        .filter(Boolean)
        .join(' '),
    ),
  );
  expect(marks).toEqual([
    '1 open 0',
    '2 pressed 1 1',
    '3 open 0',
    '4 pressed 2 2',
    '5 pressed 3 3',
    '6 unused',
  ]);
  await expect(page.locator('.chord-marks .finger')).toHaveText(['1', '2', '3']);
  await expect(page.locator('.chord-marks [data-root=true]')).toHaveCount(2);
});

test('a Strum sounds exactly the chord, on the neck or over the body', async ({ page }) => {
  await page.goto('/');
  await ready(page);
  await hold(page, 'D major');
  const shape = ['1:2', '2:3', '3:2', '4:0'];
  await strumOnNeck(page);
  await expect.poll(async () => (await sounded(page)).sort()).toEqual(shape);

  await page.getByRole('radio', { name: 'Whole guitar' }).check();
  await drag(page, [below, above]);
  await expect.poll(async () => (await sounded(page)).sort()).toEqual(shape);
});

test('an unused string stays silent, and a new chord stops the last one', async ({ page }) => {
  await page.goto('/');
  await ready(page);
  await click(page, { string: 6, fret: 0 });
  await expect.poll(() => sounded(page)).toEqual(['6:0']);
  await hold(page, 'A minor');
  await expect.poll(() => sounded(page)).toEqual([]);
  await click(page, { string: 6, fret: 3 });
  await expect.poll(() => sounded(page)).toEqual([]);
  await click(page, { string: 2, fret: 4 });
  await expect.poll(() => sounded(page)).toEqual(['2:1']);
});

test('clearing the chord returns the strings to their open Notes', async ({ page }) => {
  await page.goto('/');
  await ready(page);
  await hold(page, 'G major');
  await hold(page, 'No chord');
  await expect(page.locator('[data-chord-string]')).toHaveCount(0);
  await page.getByRole('radio', { name: 'Whole guitar' }).check();
  await drag(page, [above, below]);
  await expect.poll(async () => (await sounded(page)).sort()).toEqual(['1:0', '2:0', '3:0', '4:0', '5:0', '6:0']);
});

test('a chord and a Scale replace each other', async ({ page }) => {
  await page.goto('/');
  await hold(page, 'E minor');
  await page.locator('.panel-button').first().click();
  await page.getByRole('radio', { name: 'Blues' }).check();
  await expect(page.locator('[data-chord-string]')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await hold(page, 'E minor');
  await expect(page.locator('[data-scale-string]')).toHaveCount(0);
});

test('names every Note once, inside the marks', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('radio', { name: 'C D E' }).check();
  await nameEveryNote(page);
  await hold(page, 'C major');
  await expect(page.locator('.chord-marks [data-name-string]')).toHaveText(['E', 'C', 'G', 'E', 'C']);
  await expect(page.locator('[data-name-string]')).toHaveCount(6 * 23 - 1);
});

for (const [screen, viewport] of Object.entries({
  laptop: { width: 1280, height: 720 },
  tablet: { width: 1024, height: 768 },
  'phone held sideways': { width: 844, height: 390 },
  'small phone held sideways': { width: 667, height: 375 },
})) {
  test(`chords are explained and their marks do not touch on a ${screen}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await chooseSetting(page, 'Português');
    await page.getByRole('radio', { name: 'Dó Ré Mi' }).check();
    await nameEveryNote(page);
    await chordButton(page).click();
    const note = page.locator('.panel-note').nth(1);
    await expect(note).toHaveText(/^Um acorde/);
    await page.getByRole('radio', { name: 'Sol maior' }).check();
    await expect(note).toHaveText(/1 indicador, 2 médio, 3 anelar/);
    await expect(note).toBeInViewport({ ratio: 1 });
    await page.getByRole('radio', { name: 'Ré maior' }).check();
    await page.keyboard.press('Escape');

    const boxes = await page.locator('.chord-marks rect').evaluateAll((all) =>
      all.map((mark) => {
        const { left, right, top, bottom } = mark.getBoundingClientRect();
        return { left, right, top, bottom };
      }),
    );
    const touching = boxes.filter((a, index) =>
      boxes.some(
        (b, other) =>
          other > index &&
          a.left < b.right &&
          b.left < a.right &&
          a.top < b.bottom - 0.5 &&
          b.top < a.bottom - 0.5,
      ),
    );
    expect(touching).toEqual([]);
    expect((await page.locator('header').boundingBox())!.height).toBeLessThan(50);
  });
}
