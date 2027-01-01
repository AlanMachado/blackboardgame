import { expect, test, type Page } from '@playwright/test';
import { nameEveryNote, openPanel, panelButton, panelOf, pick, ready, sounded } from './guitar';

test.use({ locale: 'en-US', viewport: { width: 1440, height: 900 } });

type Log = { starts: number[]; marks: { at: number; strings: string }[] };

/** Records when each sound is booked for, and when each pick is marked, on the same clock. */
async function record(page: Page) {
  await page.addInitScript(() => {
    const log: Log = { starts: [], marks: [] };
    (window as unknown as { log: Log }).log = log;
    let context: BaseAudioContext | undefined;
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (when = 0, offset = 0) {
      context = this.context;
      log.starts.push(when);
      start.call(this, when, offset);
    };
    new MutationObserver(() => {
      const strings = [...document.querySelectorAll('[data-picking-now=true]')]
        .map((mark) => mark.getAttribute('data-picking-string'))
        .join('+');
      if (strings && strings !== log.marks.at(-1)?.strings) {
        log.marks.push({ at: context!.currentTime, strings });
      }
    }).observe(document, { subtree: true, childList: true, attributes: true });
  });
}

const logOf = (page: Page) => page.evaluate(() => (window as unknown as { log: Log }).log);

async function hold(page: Page, name: string) {
  await pick(page, name);
}

async function play(page: Page) {
  await openPatterns(page);
  await page.getByRole('button', { name: /^(Play pattern|Tocar dedilhado)$/ }).click();
}
const stop = (page: Page) => page.getByRole('button', { name: 'Stop' }).click();
const openPatterns = (page: Page) => openPanel(page, 'pattern');

test('marks the finger and string in time with an even rhythm', async ({ page }) => {
  await record(page);
  await page.goto('/');
  await ready(page);
  await hold(page, 'C major');
  await play(page);
  await expect(page.locator('[data-picking-string]')).toHaveCount(4);
  await expect(page.locator('[data-picking-string="5"]')).toHaveText('thumb');
  await expect(page.locator('[data-picking-string="1"]')).toHaveText('ring');
  await expect.poll(async () => (await logOf(page)).marks.length).toBeGreaterThan(8);

  const { starts, marks } = await logOf(page);
  expect(marks.slice(0, 8).map(({ strings }) => strings)).toEqual([...'53215321']);
  const gaps = starts.slice(1).map((start, index) => start - starts[index]!);
  for (const gap of gaps) expect(gap).toBeCloseTo(0.33, 2);
  const delays = marks.map(({ at }, index) => Math.abs(at - starts[index]!)).sort((a, b) => a - b);
  // The middle one, because a busy test machine can hold up a single frame.
  expect(delays[Math.floor(delays.length / 2)]).toBeLessThan(0.08);
});

test('stops at once, and starts again from the thumb', async ({ page }) => {
  await record(page);
  await page.goto('/');
  await ready(page);
  await hold(page, 'G major');
  await play(page);
  await expect.poll(async () => (await sounded(page)).length).toBeGreaterThan(1);
  await stop(page);
  await expect(page.locator('[data-picking-string]')).toHaveCount(0);
  await expect.poll(() => sounded(page)).toEqual([]);
  const booked = (await logOf(page)).starts.length;
  await page.waitForTimeout(800);
  expect((await logOf(page)).starts).toHaveLength(booked);
  expect(await sounded(page)).toEqual([]);

  await play(page);
  await expect.poll(() => sounded(page)).toContain('6:3');
});

test('can be slowed down while it plays', async ({ page }) => {
  await record(page);
  await page.goto('/');
  await ready(page);
  await hold(page, 'E minor');
  await play(page);
  await openPatterns(page);
  await pick(page, 'Very slow');
  const before = (await logOf(page)).starts.length;
  await expect
    .poll(async () => (await logOf(page)).starts.length)
    .toBeGreaterThan(before + 2);
  const { starts } = await logOf(page);
  expect(starts.at(-1)! - starts.at(-2)!).toBeCloseTo(0.9, 2);
});

test('every pattern plays, also with fingers together', async ({ page }) => {
  await record(page);
  await page.goto('/');
  await ready(page);
  await hold(page, 'A minor');
  await play(page);
  await openPatterns(page);
  const group = page.getByRole('group', { name: 'Fingerpicking' });
  await expect(group.getByRole('radio')).toHaveCount(4);
  await pick(page, 'Bass and chord');
  await expect(page.locator('[data-picking-now=true]')).toHaveCount(3);
  await pick(page, 'Steady thumb');
  await expect(page.locator('[data-picking-string="4"][data-picking-now=true]')).toHaveText('thumb');
});

test('clearing the chord stops the pattern, and a new chord does not start it', async ({ page }) => {
  await page.goto('/');
  await ready(page);
  await hold(page, 'C major');
  await play(page);
  await hold(page, 'D major');
  await expect(page.locator('[data-picking-string="4"]')).toHaveText('thumb');
  await hold(page, 'No chord');
  await expect(panelButton(page, 'pattern')).toHaveCount(0);
  await expect.poll(() => sounded(page)).toEqual([]);
  await hold(page, 'C major');
  await openPatterns(page);
  await expect(page.getByRole('button', { name: 'Play pattern' })).toBeVisible();
});

for (const [screen, viewport] of Object.entries({
  desktop: { width: 1440, height: 900 },
  tablet: { width: 1024, height: 768 },
  'phone held sideways': { width: 844, height: 390 },
  'small phone held sideways': { width: 667, height: 375 },
})) {
  test(`the fingers are explained and readable on a ${screen}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await ready(page);
    await pick(page, 'Português');
    await pick(page, 'Dó Ré Mi');
    await nameEveryNote(page);
    await hold(page, 'Dó maior');
    await openPatterns(page);
    const note = panelOf(page, 'pattern').locator('.panel-note');
    await expect(note).toHaveText(/polegar.*indicador.*médio.*anelar/);
    await note.scrollIntoViewIfNeeded();
    await expect(note).toBeInViewport({ ratio: 1 });
    await page.keyboard.press('Escape');
    await play(page);

    for (const region of ['Casas 1–5', 'Guitarra inteira', 'Captadores']) {
      await pick(page, region);
      const labels = page.locator('.picking-marks text');
      await expect(labels).toHaveText(['polegar', 'indicador', 'médio', 'anelar']);
      const boxes = await page.locator('.picking-marks rect').evaluateAll((all) =>
        all.map((mark) => mark.getBoundingClientRect().toJSON() as DOMRect).sort((a, b) => a.top - b.top),
      );
      for (const [index, box] of boxes.entries()) {
        expect(box.height).toBeGreaterThan(11);
        expect(box.left).toBeGreaterThan(0);
        expect(box.right).toBeLessThan(viewport.width);
        if (index > 0) expect(box.top).toBeGreaterThan(boxes[index - 1]!.bottom - 0.5);
      }
    }
  });
}
