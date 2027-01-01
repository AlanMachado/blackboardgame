import { expect, test, type Page } from '@playwright/test';
import { positionAt, positionCentre } from '../src/guitar/geometry';
import { click, drag, dragFingers, openMenu, pointAt, ready, sounded } from './guitar';

test.use({ locale: 'en-US', viewport: { width: 1440, height: 900 } });

const visiblePart = async (page: Page) => {
  const [x, y, width, height] = (await page.getByRole('img').getAttribute('viewBox'))!
    .split(' ')
    .map(Number) as [number, number, number, number];
  return { x, y, width, height };
};

const zoom = async (page: Page) => 521 / (await visiblePart(page)).width;

/** Turns the wheel with the pointer over a point of the guitar. */
async function wheelAt(page: Page, point: { x: number; y: number }, turns: number) {
  const { x, y } = await pointAt(page, point);
  await page.mouse.move(x, y);
  for (let turn = 0; turn < Math.abs(turns); turn++) {
    await page.mouse.wheel(0, turns > 0 ? -120 : 120);
  }
}

const expectNear = (a: { x: number; y: number }, b: { x: number; y: number }, within = 1.5) => {
  expect(Math.abs(a.x - b.x)).toBeLessThan(within);
  expect(Math.abs(a.y - b.y)).toBeLessThan(within);
};

test('the wheel zooms towards the pointer, and back to the whole Fretboard', async ({ page }) => {
  await page.goto('/');
  await ready(page);
  const fret5 = positionCentre({ string: 3, fret: 5 });
  const before = await pointAt(page, fret5);

  await wheelAt(page, fret5, 4);
  await expect.poll(() => zoom(page)).toBeGreaterThan(2);
  expectNear(await pointAt(page, fret5), before);

  await wheelAt(page, { x: 200, y: 0 }, -12);
  await expect.poll(() => zoom(page)).toBe(1);
});

for (const [screen, viewport] of [
  ['desktop', { width: 1440, height: 900 }],
  ['tablet', { width: 1024, height: 768 }],
  ['phone held sideways', { width: 844, height: 390 }],
] as const) {
  test(`every string plays the right fret at any zoom on a ${screen}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await ready(page);
    for (const [turns, fret] of [[0, 3], [3, 7], [3, 12], [12, 15]] as const) {
      const middle = positionCentre({ string: 3, fret });
      await wheelAt(page, middle, turns);
      for (const string of [2, 3, 4] as const) await click(page, { string, fret });
      await expect.poll(async () => (await sounded(page)).sort()).toEqual([`2:${fret}`, `3:${fret}`, `4:${fret}`]);
      await wheelAt(page, middle, -14);
      await expect.poll(() => zoom(page)).toBe(1);
    }
  });
}

test('while zoomed, dragging the body moves the view and dragging the strings Strums', async ({
  page,
}) => {
  await page.goto('/');
  await ready(page);
  await wheelAt(page, { x: 440, y: 20 }, 4);
  const start = await visiblePart(page);

  await drag(page, [{ x: 440, y: 62 }, { x: 420, y: 57 }], 5);
  const moved = await visiblePart(page);
  expect(moved.x - start.x).toBeCloseTo(20, 0);
  expect(moved.y - start.y).toBeCloseTo(5, 0);
  await expect.poll(() => sounded(page)).toEqual([]);

  await drag(page, [{ x: 440, y: 45 }, { x: 440, y: -45 }]);
  const { fret } = positionAt(440, 0);
  await expect.poll(() => sounded(page)).toEqual([6, 5, 4, 3, 2, 1].map((string) => `${string}:${fret}`));
  expect(await visiblePart(page)).toEqual(moved);
});

test('moving the view across the strings does not sound them', async ({ page }) => {
  await page.goto('/');
  await ready(page);
  await wheelAt(page, { x: 440, y: 0 }, 3);
  await drag(page, [{ x: 440, y: 62 }, { x: 440, y: -62 }], 6);
  await expect.poll(() => sounded(page)).toEqual([]);
});

test('the guitar cannot be moved off screen', async ({ page }) => {
  await page.goto('/');
  await ready(page);
  await wheelAt(page, { x: 440, y: 62 }, 4);
  for (let pull = 0; pull < 4; pull++) {
    await drag(page, [{ x: 440, y: 62 }, { x: 380, y: -30 }], 2);
  }
  const { x, y, width, height } = await visiblePart(page);
  expect(x + width).toBeLessThanOrEqual(489.01);
  expect(y + height).toBeLessThanOrEqual(100.01);
});

test('the wheel moves sideways while Shift is held', async ({ page }) => {
  await page.goto('/');
  await ready(page);
  await wheelAt(page, { x: 200, y: 0 }, 4);
  // WebKit can deliver the last turn a moment later. Each turn zooms by the same step.
  await expect.poll(async () => (await visiblePart(page)).width).toBeCloseTo(521 / Math.exp(0.24 * 4), 3);
  const before = await visiblePart(page);
  await page.keyboard.down('Shift');
  await page.mouse.wheel(0, 100);
  await expect.poll(async () => (await visiblePart(page)).x).toBeGreaterThan(before.x + 10);
  expect((await visiblePart(page)).width).toBe(before.width);
});

test('the buttons zoom, and the small guitar moves the view', async ({ page }) => {
  await page.goto('/');
  await openMenu(page, 'bottom');
  const zoomOut = page.getByRole('button', { name: 'Zoom out' });
  await expect(zoomOut).toBeDisabled();
  const zoomIn = page.getByRole('button', { name: 'Zoom in' });
  for (let press = 0; press < 3; press++) await zoomIn.click();
  expect(await zoom(page)).toBeCloseTo(1.5 ** 3);

  const overview = page.getByRole('slider', { name: 'Visible part of the guitar' });
  const box = (await overview.boundingBox())!;
  await page.mouse.click(box.x + box.width * 0.25, box.y + box.height / 2);
  const { x, width } = await visiblePart(page);
  expect(Math.abs(x + width / 2 - (-32 + 521 * 0.25))).toBeLessThan(12);

  await overview.press('ArrowRight');
  expect((await visiblePart(page)).x).toBeGreaterThan(x);

  for (let press = 0; press < 3; press++) await zoomOut.click();
  expect(await zoom(page)).toBeCloseTo(1);
});

test("Safari's trackpad pinch zooms", async ({ page }) => {
  await page.goto('/');
  const { x, y } = await pointAt(page, { x: 100, y: 0 });
  await page.getByRole('img').evaluate(
    (guitar, at) => {
      const send = (type: string, scale: number) =>
        guitar.dispatchEvent(
          Object.assign(new Event(type, { cancelable: true }), { scale, clientX: at.x, clientY: at.y }),
        );
      send('gesturestart', 1);
      send('gesturechange', 1.5);
      send('gesturechange', 3);
    },
    { x, y },
  );
  await expect.poll(() => zoom(page)).toBeCloseTo(3);
  expectNear(await pointAt(page, { x: 100, y: 0 }), { x, y });
});

for (const [screen, viewport] of [
  ['tablet', { width: 1024, height: 768 }],
  ['phone held sideways', { width: 844, height: 390 }],
] as const) {
  test.describe(`with fingers on a ${screen}`, () => {
    test.use({ viewport, hasTouch: true, isMobile: true });
    test.skip(({ browserName }) => browserName !== 'chromium', 'Only Chromium lets a test pinch.');

    test('a pinch zooms towards the fingers and silences the first one', async ({ page }) => {
      await page.goto('/');
      await ready(page);
      const middle = positionCentre({ string: 3, fret: 7 });
      const { x, y } = await pointAt(page, middle);
      await dragFingers(page, [
        { from: { x: x - 30, y }, to: { x: x - 90, y } },
        { from: { x: x + 30, y }, to: { x: x + 90, y } },
      ]);
      await expect.poll(() => zoom(page)).toBeCloseTo(3, 1);
      expectNear(await pointAt(page, middle), { x, y }, 3);
      await expect.poll(() => sounded(page)).toEqual([]);
    });

    test('two fingers move the view, and one finger plays', async ({ page }) => {
      await page.goto('/');
      await ready(page);
      const { x, y } = await pointAt(page, positionCentre({ string: 3, fret: 7 }));
      await dragFingers(page, [
        { from: { x: x - 30, y }, to: { x: x - 90, y } },
        { from: { x: x + 30, y }, to: { x: x + 90, y } },
      ]);
      const before = await visiblePart(page);
      await dragFingers(page, [
        { from: { x: x - 30, y }, to: { x: x - 110, y } },
        { from: { x: x + 30, y }, to: { x: x - 50, y } },
      ]);
      const after = await visiblePart(page);
      expect(after.x).toBeGreaterThan(before.x + 10);
      expect(after.width).toBeCloseTo(before.width);
      await expect.poll(() => sounded(page)).toEqual([]);

      const target = await pointAt(page, positionCentre({ string: 4, fret: 9 }));
      await page.touchscreen.tap(target.x, target.y);
      await expect.poll(() => sounded(page)).toEqual(['4:9']);
    });
  });
}
