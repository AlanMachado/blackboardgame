import { expect, test, type Page } from '@playwright/test';
import { stepsOf } from '../src/music/exercises';
import { click, openPanel, panelOf, pick, ready, sounded } from './guitar';

test.use({ locale: 'en-US', viewport: { width: 1440, height: 900 } });

const guide = (page: Page) => page.locator('.practice-guide');
const now = (page: Page) =>
  page.locator('[data-exercise-now=true]').evaluateAll((marks) =>
    marks.map((mark) => `${mark.getAttribute('data-exercise-string')}:${mark.getAttribute('data-exercise-fret')}`).join(),
  );

async function start(page: Page) {
  await openPanel(page, 'practice');
  await page.getByRole('button', { name: /^(Start exercise|Começar exercício)$/ }).click();
  await expect(guide(page)).toBeVisible();
}

/** Records when each click of the Metronome and each string is booked for, and what is marked. */
async function record(page: Page) {
  await page.addInitScript(() => {
    const log = { clicks: [] as number[], strings: [] as number[], marks: [] as string[] };
    (window as unknown as { log: typeof log }).log = log;
    const tick = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (when = 0) {
      // The Pedal keeps its own oscillators running from the start.
      if (when > 0) log.clicks.push(when);
      tick.call(this, when);
    };
    const pluck = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (when = 0, offset = 0) {
      log.strings.push(when);
      pluck.call(this, when, offset);
    };
    new MutationObserver(() => {
      const string = document.querySelector('[data-exercise-now=true]')?.getAttribute('data-exercise-string');
      const mark = `${string} ${document.querySelector('.practice-stroke')?.getAttribute('data-stroke')}`;
      if (string && mark !== log.marks.at(-1)) log.marks.push(mark);
    }).observe(document, { subtree: true, childList: true, attributes: true });
  });
}
const logOf = (page: Page) =>
  page.evaluate(() => (window as unknown as { log: { clicks: number[]; strings: number[]; marks: string[] } }).log);

test('counts to four, then plays one Note on each click, at a pace that can change', async ({ page }) => {
  await record(page);
  await page.goto('/');
  await ready(page);
  await start(page);
  await expect(guide(page)).toContainText('Get ready');
  const faster = page.getByRole('button', { name: 'Faster' });
  for (let press = 0; press < 12; press++) await faster.click();
  await expect(guide(page)).toContainText('120 bpm');
  await expect.poll(async () => (await logOf(page)).marks.length).toBeGreaterThan(3);

  const { clicks, strings, marks } = await logOf(page);
  expect(marks.slice(0, 4)).toEqual(['6 down', '5 up', '4 down', '3 up']);
  expect(strings[0]).toBe(clicks[4]);
  expect(strings[3]! - strings[2]!).toBeCloseTo(0.5, 2);

  await page.getByRole('button', { name: 'Stop' }).click();
  await expect(guide(page)).toHaveCount(0);
  await expect.poll(() => sounded(page)).toEqual([]);
  const booked = (await logOf(page)).clicks.length;
  await page.waitForTimeout(700);
  expect((await logOf(page)).clicks).toHaveLength(booked);
});

test('the guitar can be silenced, leaving the Metronome and the marks', async ({ page }) => {
  await record(page);
  await page.goto('/');
  await ready(page);
  await start(page);
  const guitar = guide(page).getByRole('switch', { name: 'Guitar sound' });
  await expect(guitar).toBeChecked();
  await expect.poll(async () => (await logOf(page)).strings.length, { timeout: 8000 }).toBeGreaterThan(0);
  await guitar.uncheck();
  await expect.poll(() => sounded(page)).toEqual([]);
  const before = await logOf(page);
  await expect.poll(async () => (await logOf(page)).marks.length).toBeGreaterThan(before.marks.length + 1);
  const after = await logOf(page);
  expect(after.strings).toHaveLength(before.strings.length);
  expect(after.clicks.length).toBeGreaterThan(before.clicks.length);
  expect(await sounded(page)).toEqual([]);

  await guitar.check();
  await expect.poll(async () => (await logOf(page)).strings.length).toBeGreaterThan(before.strings.length);
});

test('at Own Pace, waits for each Note and tells how fast it went', async ({ page }) => {
  await page.goto('/');
  await ready(page);
  await openPanel(page, 'practice');
  await pick(page, 'Spider');
  await pick(page, 'At my pace');
  await start(page);
  await expect(page.locator('[data-exercise-string]')).toHaveCount(20);
  await expect(guide(page)).toContainText('Indexstring 6, fret 5');
  await click(page, { string: 6, fret: 7 });
  expect(await now(page)).toBe('6:5');
  for (const { position } of stepsOf('spider')) {
    expect(await now(page)).toBe(`${position.string}:${position.fret}`);
    await click(page, position);
  }
  await expect(guide(page)).toContainText(/Done!\d+ Notes per minute/);
  await page.getByRole('button', { name: 'Again' }).click();
  await expect.poll(() => now(page)).toBe('6:5');
});

test('an Exercise, a Scale and a chord replace one another', async ({ page }) => {
  await page.goto('/');
  await ready(page);
  await pick(page, 'C major');
  await start(page);
  await expect(page.locator('.chord-marks')).toHaveCount(0);
  await pick(page, 'Blues');
  await expect(guide(page)).toHaveCount(0);
  await start(page);
  await expect(page.locator('.scale-marks')).toHaveCount(0);
  await pick(page, 'C major');
  await expect(page.locator('.exercise-marks')).toHaveCount(0);
});

for (const [screen, viewport] of Object.entries({
  desktop: { width: 1440, height: 900 },
  tablet: { width: 1024, height: 768 },
  'phone held sideways': { width: 844, height: 390 },
  'small phone held sideways': { width: 667, height: 375 },
})) {
  test(`the guide is on screen and clear of the strings on a ${screen}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await ready(page);
    await pick(page, 'Português');
    await openPanel(page, 'practice');
    await pick(page, 'Duas notas por corda');
    const care = panelOf(page, 'practice').locator('.panel-note').last();
    await care.scrollIntoViewIfNeeded();
    await expect(care).toBeInViewport({ ratio: 1 });
    await start(page);
    await expect.poll(() => now(page), { timeout: 8000 }).toBe('6:8');
    await expect(guide(page)).toContainText('Mindinho');
    const box = (await guide(page).boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
    const marks = await page.locator('.exercise-marks rect').evaluateAll((all) =>
      all.map((mark) => mark.getBoundingClientRect().toJSON() as DOMRect),
    );
    for (const mark of marks) {
      expect(mark.top).toBeGreaterThan(box.y + box.height);
      expect(mark.height).toBeGreaterThan(14);
      expect(mark.bottom).toBeLessThan(viewport.height);
    }
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${viewport.width}.png` });
  });
}
