import { expect, test, type Page } from '@playwright/test';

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
  test(`shows the whole guitar without scrolling on a ${name}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/');

    await expect(guitar(page)).toBeInViewport({ ratio: 1 });
    await expect(page.getByText('An electric guitar with six strings')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('[data-string]')).toHaveCount(6);
    await expect(page.locator('[data-fret]')).toHaveCount(22);

    const overflow = await page.evaluate(() => ({
      overflowX: document.documentElement.scrollWidth - innerWidth,
      overflowY: document.documentElement.scrollHeight - innerHeight,
    }));
    expect(overflow).toEqual({ overflowX: 0, overflowY: 0 });

    // The drawing must fit inside its own frame, or its edges would be cut off.
    const cropped = await guitar(page).evaluate((element) => {
      const svg = element as unknown as SVGSVGElement;
      const drawn = svg.getBBox();
      const frame = svg.viewBox.baseVal;
      return (
        drawn.x < frame.x ||
        drawn.y < frame.y ||
        drawn.x + drawn.width > frame.x + frame.width ||
        drawn.y + drawn.height > frame.y + frame.height
      );
    });
    expect(cropped).toBe(false);
  });
}

test('switches every text between English and Brazilian Portuguese', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('group', { name: 'Language' })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Appearance' })).toContainText('LightDark');

  await page.getByRole('radio', { name: 'Português' }).check();

  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await expect(page.getByRole('group', { name: 'Idioma' })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Aparência' })).toContainText('ClaroEscuro');
  await expect(page.getByText('Uma guitarra elétrica com seis cordas e 22 trastes.')).toBeVisible();
  await expect(guitar(page)).toHaveAccessibleName(/^Vista frontal da guitarra inteira/);
  await expect(page.getByText('An electric guitar')).toHaveCount(0);
});

test('switches between light and dark mode', async ({ page }) => {
  await page.goto('/');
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
  await page.getByRole('radio', { name: 'Português' }).check();
  await page.getByRole('radio', { name: 'Escuro' }).check();

  await page.reload();

  await expect(page.getByRole('radio', { name: 'Português' })).toBeChecked();
  await expect(page.getByRole('radio', { name: 'Escuro' })).toBeChecked();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test.describe('first visit', () => {
  test.use({ locale: 'pt-BR', colorScheme: 'dark' });

  test('starts in the language and mode the browser prefers', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('radio', { name: 'Português' })).toBeChecked();
    await expect(page.getByRole('radio', { name: 'Escuro' })).toBeChecked();
  });
});
