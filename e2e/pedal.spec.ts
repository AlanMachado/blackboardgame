import { expect, test, type Page } from '@playwright/test';
import { chooseSetting, click, ready, sounded } from './guitar';

test.use({ locale: 'en-US', viewport: { width: 1440, height: 900 } });

/** Lets a test measure how loud the sound that reaches the speakers is. */
async function listen(page: Page) {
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

const heard = (page: Page) =>
  page.evaluate(() => (window as unknown as { heard: () => number }).heard());

const pedalButton = (page: Page) => page.locator('.pedal-area > button');
const knob = (page: Page, name: string) => page.getByRole('slider', { name });

test('starts Clean, and hears a change of Preset while a Note rings', async ({ page }) => {
  await listen(page);
  await page.goto('/');
  await ready(page);
  await expect(pedalButton(page)).toHaveText('Pedal: Clean');
  await pedalButton(page).click();
  await expect(page.getByRole('region', { name: 'Pedal' }).getByRole('slider')).toHaveCount(4);

  await click(page, { string: 6, fret: 5 });
  await page.waitForTimeout(700);
  const clean = await heard(page);
  expect(clean).toBeGreaterThan(0.01);
  await page.getByRole('radio', { name: 'Overdrive' }).check();
  // Left alone a string only gets quieter, but Overdrive makes it sustain.
  await expect.poll(() => heard(page), { intervals: [50] }).toBeGreaterThan(clean * 1.12);
  expect(await sounded(page)).toEqual(['6:5']);
  await expect(page.getByRole('region', { name: 'Pedal' }).getByRole('slider')).toHaveCount(3);
});

test('every Preset is about as loud as Clean', async ({ page }) => {
  await listen(page);
  await page.goto('/');
  await ready(page);
  await pedalButton(page).click();
  const presets = page.getByRole('group', { name: 'Pedal sound' }).getByRole('radio');
  await expect(presets).toHaveCount(10);
  const loudness: number[] = [];
  for (const preset of await presets.all()) {
    await preset.check();
    await click(page, { string: 5, fret: 0 });
    await page.waitForTimeout(250);
    // Tremolo, Phaser and Delay change all the time, so this needs an average.
    const moments: number[] = [];
    for (let moment = 0; moment < 12; moment++) {
      moments.push(await heard(page));
      await page.waitForTimeout(70);
    }
    loudness.push(Math.sqrt(moments.reduce((sum, one) => sum + one * one, 0) / moments.length));
  }
  for (const preset of loudness) {
    expect(preset / loudness[0]!).toBeGreaterThan(0.6);
    expect(preset / loudness[0]!).toBeLessThan(1.8);
  }
});

for (const [preset, control] of [
  ['Delay', 'Repeats'],
  ['Reverb', 'Size'],
] as const) {
  test(`leaving ${preset} leaves no sound behind`, async ({ page }) => {
    await listen(page);
    await page.goto('/');
    await ready(page);
    await pedalButton(page).click();
    // With Clean turned down, anything still heard comes from the Preset that was left.
    await knob(page, 'Volume').press('Home');
    await page.getByRole('radio', { name: preset }).check();
    await knob(page, control).press('End');
    await click(page, { string: 6, fret: 0 });
    await expect.poll(() => heard(page)).toBeGreaterThan(0.01);
    await page.waitForTimeout(600);
    await page.getByRole('radio', { name: 'Clean' }).check();
    await expect.poll(() => heard(page), { timeout: 2000 }).toBeLessThan(0.001);
    await page.waitForTimeout(800);
    expect(await heard(page)).toBeLessThan(0.001);
  });
}

test('hurrying through the Presets does not lose the sound', async ({ page }) => {
  await listen(page);
  await page.goto('/');
  await ready(page);
  await pedalButton(page).click();
  await page.getByRole('radio', { name: 'Crunch' }).check();
  await page.getByRole('radio', { name: 'Clean' }).check();
  // Long enough for Crunch to go back to rest.
  await page.waitForTimeout(400);
  await click(page, { string: 6, fret: 0 });
  // Back to Clean before the fade to Crunch has even begun.
  await page.evaluate(async () => {
    const [clean, crunch] = document.querySelectorAll<HTMLInputElement>('.pedal input[type=radio]');
    crunch!.click();
    await new Promise((resolve) => setTimeout(resolve, 5));
    clean!.click();
  });
  await page.waitForTimeout(400);
  await expect(pedalButton(page)).toHaveText('Pedal: Clean');
  expect(await heard(page)).toBeGreaterThan(0.01);
});

test('turning a control is heard at once', async ({ page }) => {
  await listen(page);
  await page.goto('/');
  await ready(page);
  await pedalButton(page).click();
  await click(page, { string: 6, fret: 0 });
  await expect.poll(() => heard(page)).toBeGreaterThan(0.01);
  await knob(page, 'Volume').press('Home');
  await expect.poll(() => heard(page)).toBeLessThan(0.001);
  await knob(page, 'Volume').press('End');
  await expect.poll(() => heard(page)).toBeGreaterThan(0.01);
});

test('knobs turn by dragging, are remembered for each Preset, and can be reset', async ({ page }) => {
  await page.goto('/');
  await pedalButton(page).click();
  const reset = page.getByRole('button', { name: 'Reset' });
  await expect(reset).toBeDisabled();

  const box = (await page.locator('.control-knob').first().boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 - 48, { steps: 4 });
  await page.mouse.up();
  await expect(knob(page, 'Bass')).toHaveValue('80');

  await page.getByRole('radio', { name: 'Overdrive' }).check();
  await expect(reset).toBeDisabled();
  await knob(page, 'Drive').press('ArrowRight');
  await expect(knob(page, 'Drive')).toHaveValue('51');

  await page.reload();
  await expect(pedalButton(page)).toHaveText('Pedal: Clean');
  await pedalButton(page).click();
  await expect(knob(page, 'Bass')).toHaveValue('80');
  await reset.click();
  await expect(knob(page, 'Bass')).toHaveValue('50');
  await page.getByRole('radio', { name: 'Overdrive' }).check();
  await expect(knob(page, 'Drive')).toHaveValue('51');
});

for (const [screen, viewport] of Object.entries({
  desktop: { width: 1440, height: 900 },
  tablet: { width: 1024, height: 768 },
  'phone held sideways': { width: 844, height: 390 },
  'small phone held sideways': { width: 667, height: 375 },
})) {
  test(`fits and explains itself in Portuguese on a ${screen}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await chooseSetting(page, 'Português');
    await pedalButton(page).click();
    const pedal = page.getByRole('region', { name: 'Pedal' });
    const names = [
      ...['Limpo', 'Crunch', 'Overdrive', 'Distorção', 'Fuzz'],
      ...['Chorus', 'Phaser', 'Tremolo', 'Delay', 'Reverb'],
    ];
    const row = await pedal
      .locator('.choice-group label')
      .evaluateAll((all) => all.map((one) => one.getBoundingClientRect().top));
    expect(row).toHaveLength(names.length);
    expect(Math.max(...row) - Math.min(...row)).toBeLessThan(2);
    for (const preset of names) {
      await page.getByRole('radio', { name: preset }).check();
      await expect(pedal).toBeInViewport({ ratio: 1 });
      const tops = await pedal
        .locator('.control, .reset')
        .evaluateAll((all) => all.map((one) => one.getBoundingClientRect()).map(({ top, bottom }) => (top + bottom) / 2));
      expect(Math.max(...tops) - Math.min(...tops)).toBeLessThan(2);
      const header = (await page.locator('header').boundingBox())!;
      expect((await pedal.boundingBox())!.y).toBeGreaterThan(header.y + header.height);
      await pedal.getByRole('button', { name: /^O que significa/ }).click();
      await expect(page.locator('.explanation:popover-open')).toContainText('Volume');
      await page.keyboard.press('Escape');
      await expect(pedal).toBeVisible();
    }
    await pedalButton(page).click();
    await expect(pedal).toBeHidden();
  });
}
