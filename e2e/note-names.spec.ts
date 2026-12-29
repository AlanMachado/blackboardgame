import { expect, test, type Page } from '@playwright/test';
import { chooseSetting, click, nameEveryNote, ready, sounded } from './guitar';

test.use({ locale: 'en-US', viewport: { width: 1440, height: 900 } });

const choose = (page: Page, name: string) => page.getByRole('radio', { name }).check();

const nameEvery = (page: Page) => page.getByRole('switch', { name: 'All notes' });

const names = (page: Page) => page.locator('[data-name-string]');

const nameAt = (page: Page, string: number, fret: number) =>
  page.locator(`[data-name-string="${string}"][data-name-fret="${fret}"]`);

test('Note names can be shown and hidden', async ({ page }) => {
  await page.goto('/');
  await expect(names(page)).toHaveCount(0);
  await expect(nameEvery(page)).toHaveCount(0);
  await choose(page, 'C D E');
  await nameEvery(page).check();
  await expect(names(page)).toHaveCount(6 * 23);
  await expect(nameAt(page, 6, 3)).toHaveText('G');
  await expect(nameAt(page, 2, 2)).toHaveText('C#');
  await choose(page, 'No names');
  await expect(names(page)).toHaveCount(0);
});

test('names only open strings and what is played until the Player asks for all notes', async ({
  page,
}) => {
  await page.goto('/');
  await ready(page);
  await choose(page, 'C D E');
  await expect(nameEvery(page)).not.toBeChecked();
  await expect(names(page)).toHaveText(['E', 'B', 'G', 'D', 'A', 'E']);

  for (const region of ['Whole guitar', 'Frets 5–9']) {
    await choose(page, region);
    await click(page, { string: 3, fret: 7 });
    await expect(page.locator('.sounded-name')).toHaveText('D');
    await expect(names(page)).toHaveCount(6);
  }

  await nameEvery(page).check();
  await expect(names(page)).toHaveCount(6 * 23);
  await page.reload();
  await expect(nameEvery(page)).toBeChecked();
  await expect(names(page)).toHaveCount(6 * 23);
  await nameEvery(page).uncheck();
  await expect(names(page)).toHaveCount(6);
});

test('letters and solfège work in either language and are remembered', async ({ page }) => {
  await page.goto('/');
  await choose(page, 'Do Re Mi');
  await nameEvery(page).check();
  await expect(nameAt(page, 5, 3)).toHaveText('Do');
  await chooseSetting(page, 'Português');
  await expect(nameAt(page, 5, 3)).toHaveText('Dó');
  await page.reload();
  await expect(page.getByRole('radio', { name: 'Dó Ré Mi' })).toBeChecked();
  await expect(nameAt(page, 5, 4)).toHaveText('Dó#');
  await choose(page, 'C D E');
  await expect(nameAt(page, 5, 3)).toHaveText('C');
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
});

for (const [screen, viewport] of Object.entries({
  desktop: { width: 1440, height: 900 },
  tablet: { width: 1024, height: 768 },
  'phone held sideways': { width: 844, height: 390 },
  'small phone held sideways': { width: 667, height: 375 },
})) {
  test(`names are readable and do not run into each other on a ${screen}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await choose(page, 'Do Re Mi');
    await nameEveryNote(page);
    for (const region of ['Whole guitar', 'Frets 1–5', 'Frets 5–9', 'Frets 9–12', 'Frets 12–22']) {
      await choose(page, region);
      const drawn = await page.locator('[data-name-string]').evaluateAll((marks) =>
        marks.map((mark) => {
          const text = (mark.querySelector('text') ?? mark) as SVGTextElement;
          const { left, right, top, bottom } = text.getBoundingClientRect();
          const scale = (text.ownerSVGElement as SVGSVGElement).getScreenCTM()!.a;
          return {
            string: mark.getAttribute('data-name-string'),
            size: parseFloat(getComputedStyle(text).fontSize) * scale,
            left,
            right,
            middle: (top + bottom) / 2,
          };
        }),
      );
      expect(drawn.length, region).toBeGreaterThanOrEqual(6);
      if (region !== 'Whole guitar') expect(drawn.length, region).toBe(6 * 23);
      expect(Math.min(...drawn.map(({ size }) => size)), region).toBeGreaterThanOrEqual(8.5);
      const collisions = drawn.flatMap((a, index) =>
        drawn
          .slice(index + 1)
          .filter((b) => {
            const sideBySide = a.right <= b.left + 0.5 || b.right <= a.left + 0.5;
            // Letters are about 70% as tall as their font size.
            const stacked = Math.abs(a.middle - b.middle) >= a.size * 0.7;
            return !sideBySide && !stacked;
          })
          .map((b) => [a, b]),
      );
      expect(collisions, region).toEqual([]);
    }
    for (const language of ['English', 'Português']) {
      await chooseSetting(page, language);
      const header = (await page.locator('header').boundingBox())!;
      expect(header.height, `the controls fit in one row in ${language}`).toBeLessThan(50);
    }
  });
}

test('a sounded Position shows its name, also when only a few names fit', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('/');
  await ready(page);
  await choose(page, 'C D E');
  await expect(names(page)).toHaveText(['E', 'B', 'G', 'D', 'A', 'E']);
  await click(page, { string: 5, fret: 4 });
  await expect.poll(() => sounded(page)).toEqual(['5:4']);
  await expect(page.locator('.sounded-name')).toHaveText('C#');
});

test('explains terms in the chosen language, and stays out of the way', async ({ page }) => {
  await page.goto('/');
  const meaning = page.getByText('A string played without pressing any fret.');
  await expect(meaning).toBeHidden();
  await page.getByRole('button', { name: /What these mean: Fret/ }).click();
  await expect(meaning).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Escape');
  await expect(meaning).toBeHidden();

  await chooseSetting(page, 'Português');
  await page.getByRole('button', { name: /O que significa: Nota/ }).click();
  await expect(page.getByText('Uma casa mais agudo que a nota de mesmo nome.')).toBeVisible();
  await page.mouse.click(700, 700);
  await expect(page.getByText('Uma casa mais agudo que a nota de mesmo nome.')).toBeHidden();
});
