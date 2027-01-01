import { expect, test, type Page } from '@playwright/test';
import { positionCentre } from '../src/guitar/geometry';
import { click, openMenu, openPanel, panelOf, pick, pointAt, ready, sounded } from './guitar';

test.use({ locale: 'en-US', viewport: { width: 1440, height: 900 } });

const top = (page: Page) => page.locator('header .menu-bar');
const bottom = (page: Page) => page.locator('footer .menu-bar');

/** Starts with the mouse over the guitar. */
async function visit(page: Page) {
  await page.goto('/');
  await ready(page);
  // A new page starts with the mouse in the corner, where it opens the Menu.
  await page.mouse.move(720, 450);
  await expect(top(page)).toBeHidden();
}

test('only the guitar is shown until the mouse reaches an edge', async ({ page }) => {
  await visit(page);
  await expect(top(page)).toBeHidden();
  await expect(bottom(page)).toBeHidden();

  await openMenu(page);
  await expect(top(page)).toBeVisible();
  await expect(bottom(page)).toBeHidden();
  await page.mouse.move(720, 450);
  await expect(top(page)).toBeHidden();

  await openMenu(page, 'bottom');
  await expect(bottom(page)).toBeVisible();
  await expect(top(page)).toBeHidden();
  await page.mouse.move(720, 450);
  await expect(bottom(page)).toBeHidden();
});

test('the Menu stays while a panel is open, and goes when the guitar is played', async ({ page }) => {
  await visit(page);
  await openPanel(page, 'scale');
  await page.mouse.move(1200, 600);
  await page.waitForTimeout(1500);
  await expect(top(page)).toBeVisible();
  await expect(panelOf(page, 'scale')).toBeVisible();

  await click(page, { string: 1, fret: 12 });
  await expect(top(page)).toBeHidden();
  await expect(panelOf(page, 'scale')).toBeHidden();
});

test('a drag that reaches the edge does not open the Menu', async ({ page }) => {
  await visit(page);
  await page.mouse.down();
  await page.mouse.move(720, 3, { steps: 5 });
  await page.waitForTimeout(300);
  await expect(top(page)).toBeHidden();
  await page.mouse.up();
});

test('the keyboard opens the Menu, and Escape closes it', async ({ page }) => {
  await visit(page);
  await page.keyboard.press('Tab');
  await expect(top(page)).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.locator('[data-panel=scale]')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(panelOf(page, 'scale')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(panelOf(page, 'scale')).toBeHidden();
  await expect(top(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(top(page)).toBeHidden();
});

test('a pattern can be stopped without the Menu', async ({ page }) => {
  await visit(page);
  await pick(page, 'C major');
  await openPanel(page, 'pattern');
  await page.getByRole('button', { name: 'Play pattern' }).click();
  await expect(panelOf(page, 'pattern')).toBeHidden();
  await page.mouse.move(720, 450);
  await expect(top(page)).toBeHidden();
  await page.getByRole('button', { name: 'Stop' }).click();
  await expect(page.locator('[data-picking-string]')).toHaveCount(0);
});

test.describe('on a touch screen', () => {
  test.use({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });

  test('a tap on an edge opens its Menu without playing, and a tap on the guitar closes it', async ({
    page,
  }) => {
    await visit(page);
    await page.touchscreen.tap(300, 10);
    await expect(top(page)).toBeVisible();
    const { x, y } = await pointAt(page, positionCentre({ string: 3, fret: 5 }));
    await page.touchscreen.tap(x, y);
    await expect(top(page)).toBeHidden();
    await expect.poll(() => sounded(page)).toEqual(['3:5']);

    await page.touchscreen.tap(300, 10);
    await page.getByRole('radio', { name: 'Dark' }).tap();
    await page.waitForTimeout(1500);
    await expect(top(page)).toBeVisible();

    await page.touchscreen.tap(300, 380);
    await expect(bottom(page)).toBeVisible();
    await page.getByRole('radio', { name: 'Frets 5–9' }).tap();
    await expect(page.getByRole('radio', { name: 'Frets 5–9' })).toBeChecked();
  });
});
