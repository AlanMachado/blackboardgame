import { expect, test, type Page } from '@playwright/test';
import { click, nameEveryNote, openMenu, openPanel, panelButton, panelOf, pick, ready, sounded } from './guitar';

test.use({ locale: 'en-US', viewport: { width: 1440, height: 900 } });

const open = (page: Page) => openPanel(page, 'scale');

const marks = (page: Page, only = '') =>
  page
    .locator(`[data-scale-string]${only}`)
    .evaluateAll((all) =>
      all.map((mark) => `${mark.getAttribute('data-scale-string')}:${mark.getAttribute('data-scale-fret')}`),
    );

test('marks every Position of a Scale and no others, with its Roots apart', async ({ page }) => {
  await page.goto('/');
  expect(await marks(page)).toEqual([]);
  await open(page);
  await pick(page, 'Minor pentatonic');
  await pick(page, 'A');

  // A C D E G on each string, worked out by hand.
  const frets: Record<number, number[]> = {
    6: [0, 3, 5, 8, 10, 12, 15, 17, 20, 22],
    5: [0, 3, 5, 7, 10, 12, 15, 17, 19, 22],
    4: [0, 2, 5, 7, 10, 12, 14, 17, 19, 22],
    3: [0, 2, 5, 7, 9, 12, 14, 17, 19, 21],
    2: [1, 3, 5, 8, 10, 13, 15, 17, 20, 22],
    1: [0, 3, 5, 8, 10, 12, 15, 17, 20, 22],
  };
  const expected = Object.entries(frets).flatMap(([string, all]) => all.map((fret) => `${string}:${fret}`));
  expect((await marks(page)).sort()).toEqual(expected.sort());
  expect((await marks(page, '[data-root=true]')).sort()).toEqual(
    ['6:5', '6:17', '5:0', '5:12', '4:7', '4:19', '3:2', '3:14', '2:10', '2:22', '1:5', '1:17'].sort(),
  );

  // Roots differ in shape, not only in colour.
  const roundness = (root: boolean) =>
    page.locator(`[data-root=${root}] rect`).first().getAttribute('rx').then(Number);
  expect(await roundness(false)).toBeGreaterThan((await roundness(true)) * 3);
});

test('a Scale can be cleared, and the Root is kept for the next one', async ({ page }) => {
  await page.goto('/');
  await open(page);
  await pick(page, 'G');
  await expect(page.getByRole('radio', { name: 'Major', exact: true })).toBeChecked();
  await expect(panelButton(page, 'scale')).toHaveText('G major');
  await pick(page, 'No scale');
  expect(await marks(page)).toEqual([]);
  await pick(page, 'Blues');
  await expect(panelButton(page, 'scale')).toHaveText('G blues');
});

test('explains each Scale in the chosen language and naming', async ({ page }) => {
  await page.goto('/');
  await pick(page, 'Português');
  await pick(page, 'Dó Ré Mi');
  await open(page);
  const note = panelOf(page, 'scale').locator('.panel-note');
  await expect(note).toHaveText(/^Uma escala é/);
  const seen = new Set<string>();
  for (const name of ['Maior', 'Menor natural', 'Pentatônica maior', 'Pentatônica menor', 'Blues']) {
    await pick(page, name);
    seen.add(await note.innerText());
  }
  expect(seen.size).toBe(5);
  await pick(page, 'Lá');
  await expect(panelButton(page, 'scale')).toHaveText('Lá blues');
});

test('names go inside the marks when all notes are named', async ({ page }) => {
  await page.goto('/');
  await pick(page, 'C D E');
  await open(page);
  await pick(page, 'Major');
  await expect(page.locator('.scale-marks text')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await nameEveryNote(page);
  await expect(page.locator('[data-name-string]')).toHaveCount(6 * 23);
  await expect(page.locator('[data-root=true]').first()).toHaveText('C');
  await expect(page.locator('.scale-marks text', { hasText: '#' })).toHaveCount(0);
});

test('the guitar still plays with a Scale shown', async ({ page }) => {
  await page.goto('/');
  await ready(page);
  await open(page);
  await pick(page, 'Major');
  await page.keyboard.press('Escape');
  await click(page, { string: 5, fret: 3 });
  await expect.poll(() => sounded(page)).toEqual(['5:3']);
});

for (const [screen, viewport] of Object.entries({
  desktop: { width: 1366, height: 768 },
  laptop: { width: 1280, height: 720 },
  tablet: { width: 1024, height: 768 },
  'phone held sideways': { width: 844, height: 390 },
  'small phone held sideways': { width: 667, height: 375 },
})) {
  test(`the longest Scale name fits the Menu on a ${screen}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await pick(page, 'Português');
    await pick(page, 'Dó Ré Mi');
    await nameEveryNote(page);
    await open(page);
    await pick(page, 'Pentatônica menor');
    await pick(page, 'Sol#');
    await panelOf(page, 'scale').locator('.panel-note').scrollIntoViewIfNeeded();
    await expect(panelOf(page, 'scale').locator('.panel-note')).toBeInViewport({ ratio: 1 });
    await page.keyboard.press('Escape');
    await openMenu(page);
    const bar = (await page.locator('header .menu-bar').boundingBox())!;
    expect(bar.height).toBeLessThan(viewport.width > 1200 ? 80 : 125);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  });
}
