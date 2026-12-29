import { expect, test, type Page } from '@playwright/test';
import { fretX, positionCentre, stringNumbers, type Point } from '../src/guitar/geometry';
import { chooseSetting, click, pointAt, ready, sounded } from './guitar';

test.use({ locale: 'en-US' });

const screens = {
  desktop: { width: 1440, height: 900 },
  'small laptop': { width: 1280, height: 640 },
  tablet: { width: 1024, height: 768 },
  'upright tablet': { width: 768, height: 1024 },
  'phone held sideways': { width: 844, height: 390 },
  'small phone held sideways': { width: 667, height: 375 },
};

/** The fret spaces in a Region, from the edge of the first to the edge of the last. */
const frets = (first: number, last: number): Point[] => [
  { x: fretX(first - 1), y: 0 },
  { x: fretX(last), y: 0 },
  ...[first, last].flatMap((fret) =>
    stringNumbers.map((string) => positionCentre({ string, fret })),
  ),
];

const regions: [string, Point[]][] = [
  ['Whole guitar', [{ x: -178, y: 0 }, { x: 836, y: 0 }, { x: 716, y: -168 }, { x: 690, y: 168 }]],
  ['Frets 1–5', frets(1, 5)],
  ['Frets 5–9', frets(5, 9)],
  ['Frets 9–12', frets(9, 12)],
  ['Frets 12–22', frets(12, 22)],
  ['Pickups', [{ x: 490, y: -42 }, { x: 623, y: 42 }]],
];

const choice = (page: Page, name: string) => page.getByRole('radio', { name });

for (const [screen, viewport] of Object.entries(screens)) {
  test(`every shortcut frames its whole Region on a ${screen}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await ready(page);
    for (const [name, points] of regions) {
      await choice(page, name).check();
      const stage = (await page.getByRole('img').boundingBox())!;
      for (const point of points) {
        const { x, y } = await pointAt(page, point);
        expect(x, name).toBeGreaterThanOrEqual(stage.x);
        expect(x, name).toBeLessThanOrEqual(stage.x + stage.width);
        expect(y, name).toBeGreaterThanOrEqual(stage.y);
        expect(y, name).toBeLessThanOrEqual(stage.y + stage.height);
      }
    }
    const overflow = await page.evaluate(() => [
      document.documentElement.scrollWidth - innerWidth,
      document.documentElement.scrollHeight - innerHeight,
    ]);
    expect(overflow).toEqual([0, 0]);
    await expect(choice(page, 'Pickups')).toBeInViewport({ ratio: 1 });
  });
}

test('zooming or moving away clears the chosen Region', async ({ page }) => {
  await page.goto('/');
  await ready(page);
  await expect(choice(page, 'Whole guitar')).toBeChecked();

  await choice(page, 'Frets 5–9').check();
  await expect(choice(page, 'Whole guitar')).not.toBeChecked();
  await click(page, { string: 3, fret: 7 });
  await expect.poll(() => sounded(page)).toEqual(['3:7']);
  await expect(choice(page, 'Frets 5–9')).toBeChecked();

  await page.mouse.wheel(0, 120);
  await expect(page.locator('.view-controls input:checked')).toHaveCount(0);

  await choice(page, 'Frets 5–9').check();
  await page.getByRole('slider').press('ArrowRight');
  await expect(page.locator('.view-controls input:checked')).toHaveCount(0);
});

test('the shortcuts are translated', async ({ page }) => {
  await page.goto('/');
  await chooseSetting(page, 'Português');
  await expect(page.getByRole('group', { name: 'Parte da guitarra para mostrar' })).toHaveText(
    /Guitarra inteira.*Casas 1–5.*Casas 5–9.*Casas 9–12.*Casas 12–22.*Captadores/,
  );
});
