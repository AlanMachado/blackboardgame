import { expect, test, type Page } from '@playwright/test';
import { positionCentre, type Position } from '../src/guitar/geometry';

test.use({ locale: 'en-US', viewport: { width: 1440, height: 900 } });

type Listener = { heard: () => number | null };

/** Lets a test listen to what reaches the speakers, by measuring its pitch in hertz. */
async function listen(page: Page) {
  await page.addInitScript(() => {
    const connect = AudioNode.prototype.connect;
    let analyser: AnalyserNode | undefined;
    AudioNode.prototype.connect = function (this: AudioNode, ...args: unknown[]) {
      if (args[0] === this.context.destination) {
        analyser = new AnalyserNode(this.context, { fftSize: 8192 });
        (connect as (node: AudioNode) => AudioNode).call(this, analyser);
      }
      return (connect as (...all: unknown[]) => AudioNode).apply(this, args);
    } as typeof connect;

    (window as unknown as { listener: Listener }).listener = {
      heard: () => {
        if (!analyser) return null;
        const samples = new Float32Array(analyser.fftSize);
        analyser.getFloatTimeDomainData(samples);
        const size = 4096;
        const energy = samples.reduce((sum, value) => sum + value * value, 0) / samples.length;
        if (energy < 1e-6) return null;
        const alike = (lag: number) => {
          let product = 0;
          let a = 0;
          let b = 0;
          for (let i = 0; i < size; i++) {
            product += samples[i]! * samples[i + lag]!;
            a += samples[i]! ** 2;
            b += samples[i + lag]! ** 2;
          }
          return product / Math.sqrt(a * b);
        };
        const rate = analyser.context.sampleRate;
        const scores = Array.from({ length: Math.ceil(rate / 70) }, (_, lag) => alike(lag));
        // The first strong peak is one period; later ones are multiples of it.
        const best = Math.max(...scores.slice(Math.floor(rate / 1300)));
        for (let lag = Math.floor(rate / 1300); lag < scores.length - 1; lag++) {
          const [before, here, after] = [scores[lag - 1]!, scores[lag]!, scores[lag + 1]!];
          if (here > best * 0.93 && here >= before && here >= after) {
            return rate / (lag + (before - after) / (2 * (before - 2 * here + after)));
          }
        }
        return null;
      },
    };
  });
}

const semitonesFrom = async (page: Page, hertz: number) => {
  const heard = await page.evaluate(() =>
    (window as unknown as { listener: Listener }).listener.heard(),
  );
  return heard === null ? null : Math.round(12 * Math.log2(heard / hertz) * 5) / 5;
};

async function pointAt(page: Page, { x, y }: { x: number; y: number }) {
  return page.locator('.playable').evaluate(
    (element, point) => {
      const { x, y } = new DOMPoint(point.x, point.y).matrixTransform(
        (element as SVGPathElement).getScreenCTM()!,
      );
      return { x, y };
    },
    { x, y },
  );
}

async function click(page: Page, position: Position) {
  const { x, y } = await pointAt(page, positionCentre(position));
  await page.mouse.click(x, y);
}

const sounded = (page: Page) =>
  page
    .locator('[data-sounded-string]')
    .evaluateAll((marks) =>
      marks.map((mark) => `${mark.getAttribute('data-sounded-string')}:${mark.getAttribute('data-sounded-fret')}`),
    );

const ready = (page: Page) => expect(page.locator('.playable[data-ready=true]')).toBeAttached();

for (const [string, fret, name, hertz] of [
  [6, 0, 'E2', 82.41],
  [5, 3, 'C3', 130.81],
  [4, 9, 'B3', 246.94],
  [3, 0, 'G3', 196],
  [2, 1, 'C4', 261.63],
  [1, 12, 'E5', 659.26],
  [1, 22, 'D6', 1174.66],
] as const) {
  test(`string ${string} at fret ${fret} sounds ${name} and is marked`, async ({ page }) => {
    await listen(page);
    await page.goto('/');
    await ready(page);

    await click(page, { string, fret });

    expect(await sounded(page)).toEqual([`${string}:${fret}`]);
    await expect.poll(() => semitonesFrom(page, hertz)).toBeCloseTo(0, 0);
  });
}

test('a new Note replaces the one on the same string, and other strings keep ringing', async ({
  page,
}) => {
  await page.goto('/');
  await ready(page);
  await click(page, { string: 6, fret: 3 });
  await click(page, { string: 1, fret: 0 });
  await click(page, { string: 6, fret: 5 });
  expect((await sounded(page)).sort()).toEqual(['1:0', '6:5']);
});

test('the mark goes away when the Note has rung out', async ({ page }) => {
  await page.goto('/');
  await ready(page);
  await click(page, { string: 1, fret: 22 });
  expect(await sounded(page)).toEqual(['1:22']);
  await expect.poll(() => sounded(page), { timeout: 8000 }).toEqual([]);
});

test('clicking a string over the body plays it open', async ({ page }) => {
  await page.goto('/');
  await ready(page);
  const { x, y } = await pointAt(page, { x: 560, y: -4.5 });
  await page.mouse.click(x, y);
  expect(await sounded(page)).toEqual(['3:0']);
});

test.describe('on a touch screen', () => {
  test.use({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });

  test('tapping a Position sounds it', async ({ page }) => {
    await listen(page);
    await page.goto('/');
    await ready(page);
    const { x, y } = await pointAt(page, positionCentre({ string: 3, fret: 2 }));
    await page.touchscreen.tap(x, y);
    expect(await sounded(page)).toEqual(['3:2']);
    await expect.poll(() => semitonesFrom(page, 220)).toBeCloseTo(0, 0);
  });
});

test('says that sounds are loading, and only then lets the Player play', async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/*.mp3', async (route) => {
    await held;
    await route.continue();
  });
  await page.goto('/');
  await expect(page.getByRole('status')).toHaveText('Loading the guitar sounds…');
  await click(page, { string: 1, fret: 5 });
  expect(await sounded(page)).toEqual([]);

  release();
  await ready(page);
  await expect(page.getByRole('status')).toBeEmpty();
});

test('explains a failed load and recovers when the Player tries again', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.route('**/G3*.mp3', (route) => route.abort());
  await page.goto('/');
  await expect(page.getByRole('status')).toContainText('The guitar sounds did not load.');

  // The message must not cover the guitar, even on a small screen.
  const guitar = (await page.getByRole('img').boundingBox())!;
  const button = (await page.getByRole('button', { name: 'Try again' }).boundingBox())!;
  expect(button.y).toBeGreaterThanOrEqual(guitar.y + guitar.height);
  expect(button.y + button.height).toBeLessThanOrEqual(390);

  await page.unroute('**/G3*.mp3');
  await page.getByRole('button', { name: 'Try again' }).click();

  await ready(page);
  await click(page, { string: 3, fret: 0 });
  expect(await sounded(page)).toEqual(['3:0']);
});
