import { expect, test, type Page } from '@playwright/test';
import { choiceOf, openMenu, pick } from './guitar';

test.use({ locale: 'en-US', colorScheme: 'light' });

const guitar = (page: Page) => page.getByRole('img');

const screens = {
  desktop: { width: 1440, height: 900 },
  tablet: { width: 1024, height: 768 },
  'upright tablet': { width: 768, height: 1024 },
  'phone held sideways': { width: 844, height: 390 },
  'small phone held sideways': { width: 667, height: 375 },
};

for (const [name, viewport] of Object.entries(screens)) {
  test(`fills the width with the whole Fretboard, without scrolling, on a ${name}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/');

    await expect(guitar(page)).toBeInViewport({ ratio: 1 });
    await expect(page.locator('[data-string]')).toHaveCount(6);
    await expect(page.locator('[data-fret]')).toHaveCount(22);

    const overflow = await page.evaluate(() => ({
      overflowX: document.documentElement.scrollWidth - innerWidth,
      overflowY: document.documentElement.scrollHeight - innerHeight,
    }));
    expect(overflow).toEqual({ overflowX: 0, overflowY: 0 });

    const fretboard = (await page.locator('.fretboard-edge').boundingBox())!;
    expect(fretboard.x).toBeGreaterThan(0);
    expect(fretboard.x + fretboard.width).toBeLessThan(viewport.width);
    expect(fretboard.width / viewport.width).toBeGreaterThan(0.9);

    // The guitar goes on past both sides of the screen.
    const drawn = await guitar(page).evaluate((element) => {
      const svg = element as unknown as SVGSVGElement;
      const { x, width } = svg.getBBox();
      const { a, e } = svg.getScreenCTM()!;
      return { left: x * a + e, right: (x + width) * a + e };
    });
    expect(drawn.left).toBeLessThan(0);
    expect(drawn.right).toBeGreaterThan(viewport.width);
  });
}

test('switches every text between English and Brazilian Portuguese', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await openMenu(page);
  const languages = page.getByRole('button', { name: 'Language' });
  await expect(languages).toBeVisible();
  await expect(choiceOf(page, 'Português')).toBeHidden();
  await languages.click();
  await expect(page.getByRole('group', { name: 'Language' })).toBeVisible();
  for (const mode of ['Light', 'Dark']) await expect(page.getByRole('radio', { name: mode })).toBeVisible();

  await page.getByRole('radio', { name: 'Português' }).check();

  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await expect(page.getByRole('group', { name: 'Idioma' })).toBeVisible();
  for (const mode of ['Claro', 'Escuro']) await expect(page.getByRole('radio', { name: mode })).toBeVisible();
  await expect(guitar(page)).toHaveAccessibleName(/^Vista frontal do braço de uma guitarra/);
});

test('switches between light and dark mode', async ({ page }) => {
  await page.goto('/');
  await openMenu(page);
  const background = () =>
    page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const light = await background();

  await page.getByRole('radio', { name: 'Dark' }).check();
  expect(await background()).not.toBe(light);

  await page.getByRole('radio', { name: 'Light' }).check();
  expect(await background()).toBe(light);
});

test('remembers language and mode after a reload', async ({ page }) => {
  await page.goto('/');
  await openMenu(page);
  await pick(page, 'Português');
  await pick(page, 'Escuro');

  await page.reload();
  await openMenu(page);

  await expect(choiceOf(page, 'Português')).toBeChecked();
  await expect(page.getByRole('radio', { name: 'Escuro' })).toBeChecked();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test.describe('first visit', () => {
  test.use({ locale: 'pt-BR', colorScheme: 'dark' });

  test('starts in the language and mode the browser prefers', async ({ page }) => {
    await page.goto('/');
    await openMenu(page);
    await expect(choiceOf(page, 'Português')).toBeChecked();
    await expect(page.getByRole('radio', { name: 'Escuro' })).toBeChecked();
  });
});
