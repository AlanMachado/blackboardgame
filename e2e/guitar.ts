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

/** Brings the mouse to an edge of the screen, where a Menu is hidden. */
export async function openMenu(page: Page, side: 'top' | 'bottom' = 'top') {
  const { width, height } = page.viewportSize()!;
  // Again if needed, because a page that is still starting does not notice the mouse.
  await expect(async () => {
    for (const inset of [8, 5]) await page.mouse.move(width / 2, side === 'top' ? inset : height - inset);
    await expect(page.locator(`.menu[data-side=${side}]`)).toHaveAttribute('data-open', 'true', { timeout: 500 });
  }).toPass({ timeout: 5000 });
}

export const panelOf = (page: Page, name: string) => page.locator(`.panel[data-name=${name}]`);
export const panelButton = (page: Page, name: string) => page.locator(`[data-panel=${name}]`);

/** Opens a panel of the Menu, and tells whether it was closed before. */
export async function openPanel(page: Page, name: string) {
  if (await panelOf(page, name).isVisible()) return false;
  await openMenu(page);
  await panelButton(page, name).click();
  return true;
}

/** Makes a control of the Menus visible, changes it, and closes the panel again if it was closed. */
async function change(page: Page, control: Locator, act: () => Promise<void>) {
  const { panel, side } = await control.evaluate((element) => ({
    panel: element.closest<HTMLElement>('.panel')?.dataset.name,
    side: element.closest<HTMLElement>('.menu')!.dataset.side as 'top' | 'bottom',
  }));
  if (!panel) await openMenu(page, side);
  const opened = panel !== undefined && (await openPanel(page, panel));
  await act();
  if (opened) await page.keyboard.press('Escape');
}

export const choiceOf = (page: Page, name: string) =>
  page.getByRole('radio', { name, exact: true, includeHidden: true });

export const pick = (page: Page, name: string) =>
  change(page, choiceOf(page, name), () => choiceOf(page, name).check());

export const everyNote = (page: Page) =>
  page.getByRole('switch', { name: /^(All notes|Todas as notas)$/, includeHidden: true });

export const nameEveryNote = (page: Page, on = true) =>
  change(page, everyNote(page), () => everyNote(page).setChecked(on));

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
