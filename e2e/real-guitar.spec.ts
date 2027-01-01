import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { positionsOf } from '../src/music/notes';
import { standardTuning } from '../src/music/tuning';
import { recordings } from '../src/sound/recordings';
import { click, heard, listen, nameEveryNote, openMenu, openPanel, panelButton, panelOf, pick, ready } from './guitar';

test.use({ locale: 'en-US', viewport: { width: 1440, height: 900 } });

type Interface = { pluck: (recording: string, volume?: number, semitones?: number) => Promise<void>; unplug: () => void; mute: () => void };

/** Stands in for an audio interface with a guitar in its second channel. */
async function plugIn(page: Page, refusal?: string) {
  await page.addInitScript((refusal) => {
    let context: AudioContext;
    let guitar: GainNode;
    let track: MediaStreamTrack;
    let playing: AudioBufferSourceNode | undefined;
    const asked: MediaTrackConstraints[] = [];
    const devices = [
      { kind: 'audioinput', deviceId: 'mic', label: 'Laptop microphone' },
      { kind: 'audioinput', deviceId: 'usb', label: 'USB interface' },
    ];
    Object.defineProperty(navigator, 'mediaDevices', {
      value: {
        enumerateDevices: async () => devices,
        getUserMedia: async ({ audio }: { audio: MediaTrackConstraints }) => {
          asked.push(audio);
          if (refusal) throw new DOMException('Not now', refusal);
          context ??= new AudioContext();
          await context.resume();
          const output = new MediaStreamAudioDestinationNode(context, { channelCount: 2 });
          const channels = new ChannelMergerNode(context, { numberOfInputs: 2 });
          guitar = new GainNode(context);
          guitar.connect(channels, 0, 1);
          channels.connect(output);
          track = output.stream.getAudioTracks()[0]!;
          const { exact = 'usb' } = (audio.deviceId ?? {}) as { exact?: string };
          track.getSettings = () => ({ deviceId: exact });
          return output.stream;
        },
      },
    });
    Object.assign(window, {
      asked,
      audioInterface: {
        pluck: async (recording: string, volume = 0.5, semitones = 0) => {
          const bytes = Uint8Array.from(atob(recording), (character) => character.charCodeAt(0));
          const buffer = await context.decodeAudioData(bytes.buffer);
          playing?.stop();
          playing = new AudioBufferSourceNode(context, { buffer, detune: semitones * 100 });
          guitar.gain.value = volume;
          playing.connect(guitar);
          playing.start();
        },
        unplug: () => track.onended?.(new Event('ended')),
        mute: () => playing?.stop(),
      },
    });
  }, refusal);
}

async function pluck(page: Page, file: string, volume?: number, semitones?: number) {
  const recording = readFileSync(`src/sound/recordings/${file}.mp3`).toString('base64');
  await page.evaluate(
    ([recording, volume, semitones]) =>
      (window as unknown as { audioInterface: Interface }).audioInterface.pluck(recording, volume, semitones),
    [recording, volume, semitones] as const,
  );
}

const guitarButton = (page: Page) => panelButton(page, 'real-guitar');
const openGuitar = (page: Page) => openPanel(page, 'real-guitar');
const detectedName = (page: Page) => page.locator('.detected-note strong');
const detected = (page: Page, only = '') =>
  page.locator(`[data-detected-string]${only}`).evaluateAll((marks) =>
    marks.map((mark) => `${mark.getAttribute('data-detected-string')}:${mark.getAttribute('data-detected-fret')}`),
  );
const positions = (note: number) => positionsOf(note, standardTuning).map(({ string, fret }) => `${string}:${fret}`);

async function connect(page: Page) {
  await page.goto('/');
  await openGuitar(page);
  await page.getByRole('button', { name: 'Connect guitar' }).click();
  await expect(page.getByRole('button', { name: 'Disconnect' })).toBeVisible();
}

test('recognises recorded Notes across the whole neck, loud and quiet', async ({ page }) => {
  await plugIn(page);
  await connect(page);
  await page.waitForTimeout(300);
  await expect(detectedName(page)).toBeHidden();
  for (const [index, { note, file }] of recordings.entries()) {
    await pluck(page, file, index % 2 ? 0.5 : 0.04);
    await expect.poll(() => detected(page), { message: file }).toEqual(positions(note));
  }
});

test('names the Note, emphasises the framed Region, and clears when the string stops', async ({ page }) => {
  await plugIn(page);
  await connect(page);
  await page.keyboard.press('Escape');
  await pick(page, 'Frets 5–9');
  await pluck(page, 'E4');
  await expect(detectedName(page)).toHaveText('E');
  expect(await detected(page)).toEqual(['1:0', '2:5', '3:9', '4:14', '5:19']);
  expect(await detected(page, '[data-framed=true]')).toEqual(['2:5', '3:9']);
  await pick(page, 'Whole fretboard');
  await expect.poll(() => detected(page, '[data-framed=true]')).toHaveLength(5);
  await pick(page, 'Do Re Mi');
  await expect(detectedName(page)).toHaveText('Mi');
  await page.evaluate(() => (window as unknown as { audioInterface: Interface }).audioInterface.mute());
  await expect(detectedName(page)).toBeHidden();
  expect(await detected(page)).toEqual([]);
});

test('asks for an untouched signal, and can change input and disconnect', async ({ page }) => {
  await plugIn(page);
  await connect(page);
  const input = page.getByLabel('Sound input');
  await expect(input).toHaveValue('usb');
  await input.selectOption('Laptop microphone');
  await expect(input).toHaveValue('mic');
  const asked = await page.evaluate(() => (window as unknown as { asked: MediaTrackConstraints[] }).asked);
  expect(asked).toHaveLength(2);
  for (const audio of asked) {
    expect(audio).toMatchObject({ echoCancellation: false, noiseSuppression: false, autoGainControl: false });
  }
  await pluck(page, 'A2');
  await expect(detectedName(page)).toHaveText('A');
  await page.getByRole('button', { name: 'Disconnect' }).click();
  await expect(detectedName(page)).toBeHidden();
  await expect(guitarButton(page)).toHaveText('Real guitar');
});

for (const [refusal, help] of [
  ['NotAllowedError', 'allow the microphone'],
  ['NotFoundError', 'USB cable'],
  ['NotReadableError', 'other programs'],
] as const) {
  test(`helps when the browser answers ${refusal}`, async ({ page }) => {
    await plugIn(page, refusal);
    await page.goto('/');
    await openGuitar(page);
    await page.getByRole('button', { name: 'Connect guitar' }).click();
    await expect(page.locator('.trouble')).toContainText(help);
    await expect(page.getByRole('button', { name: 'Connect guitar' })).toBeEnabled();
    await page.keyboard.press('Escape');
    await pick(page, 'Português');
    await expect(guitarButton(page)).toHaveText('Guitarra real: confira');
  });
}

test('helps with a silent input, until a string is heard, and with a pulled cable', async ({ page }) => {
  await plugIn(page);
  await connect(page);
  await expect(page.locator('.trouble')).toContainText('Nothing heard yet', { timeout: 12000 });
  await pluck(page, 'G3');
  await expect(page.locator('.trouble')).toBeEmpty();
  await expect(detectedName(page)).toHaveText('G');
  await page.evaluate(() => (window as unknown as { audioInterface: Interface }).audioInterface.unplug());
  await expect(page.locator('.trouble')).toContainText('disconnected');
  await expect(detectedName(page)).toBeHidden();
});

test('writes the name on the string, and fits a small laptop', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await plugIn(page);
  await connect(page);
  await expect(panelOf(page, 'real-guitar')).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Escape');
  await pick(page, 'C D E');
  await nameEveryNote(page);
  await pick(page, 'Frets 1–5');
  await pluck(page, 'A2');
  await expect(page.locator('[data-detected-string="5"] text')).toHaveText('A');
  expect(await detected(page, '[data-framed=true]')).toEqual(['5:0', '6:5']);
});

const monitoring = (page: Page) => page.getByRole('switch', { name: 'Hear it through the Pedal' });

test('is heard only while Monitoring is on, which it never is at first', async ({ page }) => {
  await listen(page);
  await plugIn(page);
  await connect(page);
  await expect(page.locator('.monitoring')).toContainText('feed back');
  await expect(monitoring(page)).not.toBeChecked();
  await pluck(page, 'E2');
  await expect(detectedName(page)).toHaveText('E');
  expect(await heard(page)).toBeLessThan(0.0001);

  await monitoring(page).check();
  await expect.poll(() => heard(page)).toBeGreaterThan(0.01);
  await pluck(page, 'A2');
  await expect(detectedName(page)).toHaveText('A');

  await monitoring(page).uncheck();
  await page.waitForTimeout(250);
  expect(await heard(page)).toBeLessThan(0.0001);
  await expect(detectedName(page)).toHaveText('A');

  await monitoring(page).check();
  await page.getByRole('button', { name: 'Disconnect' }).click();
  await page.waitForTimeout(250);
  expect(await heard(page)).toBeLessThan(0.0001);
  await page.getByRole('button', { name: 'Connect guitar' }).click();
  await expect(monitoring(page)).not.toBeChecked();
});

test('goes through the active Preset, and its echoes stop at once', async ({ page }) => {
  await listen(page);
  await plugIn(page);
  await connect(page);
  await monitoring(page).check();
  await page.keyboard.press('Escape');
  await openMenu(page);
  await panelButton(page, 'pedal').click();
  await pluck(page, 'E2');
  await expect.poll(() => heard(page)).toBeGreaterThan(0.01);
  await page.getByRole('slider', { name: 'Volume' }).press('Home');
  await expect.poll(() => heard(page)).toBeLessThan(0.001);

  await page.getByRole('radio', { name: 'Reverb' }).check();
  await page.getByRole('slider', { name: 'Size' }).press('End');
  await pluck(page, 'E2');
  await page.waitForTimeout(700);
  await page.evaluate(() => (window as unknown as { audioInterface: Interface }).audioInterface.mute());
  await page.waitForTimeout(300);
  expect(await heard(page)).toBeGreaterThan(0.002);
  await openGuitar(page);
  await monitoring(page).uncheck();
  await page.waitForTimeout(250);
  expect(await heard(page)).toBeLessThan(0.0001);
});

test('is about as loud as the Virtual Guitar, even from a quiet interface', async ({ page }) => {
  await listen(page);
  await plugIn(page);
  await connect(page);
  await ready(page);
  await monitoring(page).check();
  await page.keyboard.press('Escape');
  await click(page, { string: 6, fret: 0 });
  await page.waitForTimeout(700);
  const virtual = await heard(page);
  // Until the first string stops.
  await expect.poll(() => heard(page), { timeout: 20000 }).toBeLessThan(0.0005);
  await pluck(page, 'E2', 0.04);
  await page.waitForTimeout(700);
  const real = await heard(page);
  expect(real / virtual).toBeGreaterThan(0.5);
  expect(real / virtual).toBeLessThan(2);
});

const heardStrings = (page: Page) => page.locator('.open-strings button').allTextContents();

/** Plays the open strings from the thickest, each this many semitones from Standard Tuning. */
async function playOpenStrings(page: Page, changes: readonly number[]) {
  for (const [index, file] of ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'].entries()) {
    await expect(page.locator('.open-strings button').nth(index)).toHaveText('…');
    await pluck(page, file, 0.5, changes[index]);
  }
  await expect(page.getByRole('button', { name: 'Use this tuning' })).toBeVisible();
}

test('finds Drop D from the open strings, and the whole neck follows it', async ({ page }) => {
  await plugIn(page);
  await connect(page);
  await page.getByRole('button', { name: 'Find tuning' }).click();
  await expect(page.locator('.ask')).toHaveText('Play string 6 open, the thickest');
  await playOpenStrings(page, [-2, 0, 0, 0, 0, 0]);
  expect(await heardStrings(page)).toEqual(['D', 'A', 'D', 'G', 'B', 'E']);
  await expect(page.locator('.ask')).toHaveText('Drop D');
  await page.getByRole('button', { name: 'Use this tuning' }).click();
  await expect(guitarButton(page)).toHaveText('Real guitar: Drop D');
  await page.keyboard.press('Escape');

  await pluck(page, 'E2', 0.5, -2);
  await expect.poll(() => detected(page)).toEqual(['6:0']);
  await pluck(page, 'A2');
  await expect.poll(() => detected(page)).toEqual(['5:0', '6:7']);
  await pick(page, 'C D E');
  await expect(page.locator('[data-name-string="6"][data-name-fret="0"]')).toHaveText('D');
  await openPanel(page, 'scale');
  await page.getByRole('radio', { name: 'Minor pentatonic' }).check();
  await page.keyboard.press('Escape');
  // From C: C D# F G A#, and the 6th string now has C at the 10th fret.
  await expect(page.locator('[data-scale-string="6"][data-scale-fret="10"]')).toHaveAttribute('data-root', 'true');

  // D major can use the low string now, and goes back to its usual shape with the Tuning.
  await openPanel(page, 'chord');
  await page.getByRole('radio', { name: 'D major' }).check();
  await page.keyboard.press('Escape');
  const lowString = page.locator('[data-chord-string="6"]');
  await expect(lowString).toHaveAttribute('data-chord-use', 'open');
  await expect(lowString).toHaveAttribute('data-root', 'true');
  await openGuitar(page);
  await page.getByRole('button', { name: 'Back to standard tuning' }).click();
  await expect(guitarButton(page)).toHaveText('Real guitar: on');
  await expect(lowString).toHaveAttribute('data-chord-use', 'unused');
});

test('goes back to Standard Tuning when the guitar is disconnected', async ({ page }) => {
  await plugIn(page);
  await connect(page);
  await page.getByRole('button', { name: 'Find tuning' }).click();
  await playOpenStrings(page, [-1, -1, -1, -1, -1, -1]);
  await page.getByRole('button', { name: 'Use this tuning' }).click();
  await page.keyboard.press('Escape');
  await openPanel(page, 'chord');
  await page.getByRole('radio', { name: 'D# major' }).check();
  await page.keyboard.press('Escape');
  await expect(page.locator('.chord-marks')).toBeVisible();

  await openGuitar(page);
  await page.getByRole('button', { name: 'Disconnect' }).click();
  await expect(guitarButton(page)).toHaveText('Real guitar');
  await expect(page.locator('.chord-marks')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await openPanel(page, 'chord');
  await expect(page.getByRole('radio', { name: 'D# major' })).toHaveCount(0);
  await expect(page.getByRole('radio', { name: 'C major' })).toBeVisible();
});

test('notices the wrong string and one a little off, and can hear a string again', async ({ page }) => {
  await plugIn(page);
  await connect(page);
  await page.getByRole('button', { name: 'Find tuning' }).click();
  await pluck(page, 'D3');
  await expect(page.locator('.tuning-finder')).toContainText('That was D, which looks like another string');
  await playOpenStrings(page, [0, 0, -0.3, 0, 0, 0]);
  await expect(page.locator('.tuning-finder')).toContainText('String 4 is a little low');
  await page.getByRole('button', { name: /^String 4/ }).click();
  await expect(page.locator('.ask')).toHaveText('Play string 4 open');
  await pluck(page, 'D3');
  await expect(page.locator('.ask')).toHaveText('standard');
  await expect(page.locator('.tuning-finder')).not.toContainText('a little');
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('switch', { name: 'Hear it through the Pedal' })).toBeVisible();
});

for (const [name, changes] of [
  ['Drop B', [-5, -3, -3, -3, -3, -3]],
  ['DADGAD', [-2, 0, 0, 0, -2, -2]],
] as const) {
  test(`finds ${name}`, async ({ page }) => {
    await plugIn(page);
    await connect(page);
    await page.getByRole('button', { name: 'Find tuning' }).click();
    await playOpenStrings(page, changes);
    await expect(page.locator('.ask')).toHaveText(name);
  });
}

test('an Exercise at Own Pace follows what the Real Guitar plays', async ({ page }) => {
  await plugIn(page);
  await connect(page);
  await page.keyboard.press('Escape');
  await pick(page, 'At my pace');
  await openPanel(page, 'practice');
  await page.getByRole('button', { name: 'Start exercise' }).click();
  const now = page.locator('[data-exercise-now=true]');
  await expect(now).toHaveAttribute('data-exercise-string', '6');
  // A wrong Note changes nothing.
  await pluck(page, 'G4');
  await expect(detectedName(page)).toHaveText('G');
  await expect(now).toHaveAttribute('data-exercise-string', '6');
  for (const [file, next] of [['E2', '5'], ['A2', '4'], ['D3', '3'], ['G3', '2'], ['B3', '1'], ['E4', '2'], ['B3', '3'], ['G3', '4'], ['D3', '5']] as const) {
    await pluck(page, file);
    await expect(now).toHaveAttribute('data-exercise-string', next);
  }
  await pluck(page, 'A2');
  await expect(page.locator('.practice-guide')).toContainText('Notes per minute');
});

test('answers a Challenge, and a string still ringing is not a wrong answer', async ({ page }) => {
  await plugIn(page);
  await connect(page);
  await page.keyboard.press('Escape');
  await openPanel(page, 'challenge');
  await page.getByRole('button', { name: 'Start challenge' }).click();
  const asked = page.locator('.challenge-note');
  const score = page.locator('.challenge-score dd');
  await expect(asked).toBeVisible({ timeout: 6000 });
  const recordingOf: Record<string, string> = { E: 'E2', A: 'A2', D: 'D3', G: 'G3', B: 'B3' };
  for (const points of ['10', '22', '36']) {
    await pluck(page, recordingOf[(await asked.textContent())!]!);
    await expect(score.nth(1)).toHaveText(points);
    await page.waitForTimeout(600);
    await expect(score.nth(2)).not.toHaveText('0');
  }
  await pluck(page, 'F2');
  await expect(page.locator('.challenge-answer')).toHaveText('That was F');
  await expect(score.nth(2)).toHaveText('0');
  await expect(page.locator('[data-detected-string]')).toHaveCount(0);
});
