import { expect, type Locator, type Page } from '@playwright/test';
import { positionCentre, type Point, type Position } from '../src/guitar/geometry';

/** Where a point of the guitar, in millimetres, is on screen right now. */
export async function pointAt(page: Page, { x, y }: { x: number; y: number }) {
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

export async function click(page: Page, position: Position) {
  const { x, y } = await pointAt(page, positionCentre(position));
  await page.mouse.click(x, y);
}

export const sounded = (page: Page) =>
  page
    .locator('[data-sounded-string]')
    .evaluateAll((marks) =>
      marks.map((mark) => `${mark.getAttribute('data-sounded-string')}:${mark.getAttribute('data-sounded-fret')}`),
    );

export const ready = (page: Page) => expect(page.locator('.playable[data-ready=true]')).toBeAttached();

/** Drags in a single jump by default, as a very fast hand would. */
export async function drag(page: Page, points: { x: number; y: number }[], steps = 1) {
  const [start, ...rest] = await Promise.all(points.map((point) => pointAt(page, point)));
  await page.mouse.move(start!.x, start!.y);
  await page.mouse.down();
  for (const { x, y } of rest) await page.mouse.move(x, y, { steps });
  await page.mouse.up();
}

export const above = { x: 560, y: -60 };
export const below = { x: 560, y: 60 };

/** Drags fingers on a touch screen. Only Chromium lets a test do this. */
export async function dragFingers(page: Page, fingers: { from: Point; to: Point }[], steps = 8) {
  const browser = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', touchPoints: Point[]) =>
    browser.send('Input.dispatchTouchEvent', { type, touchPoints });
  const at = (part: number) =>
    fingers.map(({ from, to }, id) => ({
      id,
      x: from.x + (to.x - from.x) * part,
      y: from.y + (to.y - from.y) * part,
    }));
  // Fingers never land at exactly the same moment.
  for (let count = 1; count <= fingers.length; count++) {
    await touch('touchStart', at(0).slice(0, count));
  }
  for (let step = 1; step <= steps; step++) await touch('touchMove', at(step / steps));
  await touch('touchEnd', []);
}

/** Changes a setting that smaller screens keep behind a button. */
async function changeSetting(page: Page, setting: Locator) {
  const panel = page.getByRole('button', { name: /^(Settings|Ajustes)$/ });
  const hidden = !(await setting.isVisible());
  if (hidden) await panel.click();
  await setting.check();
  if (hidden) await page.keyboard.press('Escape');
}

export const chooseSetting = (page: Page, name: string) =>
  changeSetting(page, page.getByRole('radio', { name }));

export const nameEveryNote = (page: Page) =>
  changeSetting(page, page.getByRole('switch', { name: /^(All notes|Todas as notas)$/ }));

/** Lets a test measure how loud the sound that reaches the speakers is. */
export async function listen(page: Page) {
  await page.addInitScript(() => {
    const connect = AudioNode.prototype.connect;
    let analyser: AnalyserNode | undefined;
    AudioNode.prototype.connect = function (this: AudioNode, ...args: unknown[]) {
      if (args[0] === this.context.destination) {
        analyser = new AnalyserNode(this.context, { fftSize: 4096 });
        (connect as (node: AudioNode) => AudioNode).call(this, analyser);
      }
      return (connect as (...all: unknown[]) => AudioNode).apply(this, args);
    } as typeof connect;

    (window as unknown as { heard: () => number }).heard = () => {
      const samples = new Float32Array(analyser!.fftSize);
      analyser!.getFloatTimeDomainData(samples);
      return Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length);
    };
  });
}

export const heard = (page: Page) =>
  page.evaluate(() => (window as unknown as { heard: () => number }).heard());
