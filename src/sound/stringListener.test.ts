import { describe, expect, it } from 'vitest';
import { StringListener } from './stringListener';

/** Plays [note, plucks so far, seconds] in turn and collects every answer. */
function listenTo(listener: StringListener, parts: [number | undefined, number, number][], cents = 0) {
  const answers: unknown[] = [];
  let time = 0;
  for (const [note, plucks, seconds] of parts) {
    for (const end = time + seconds; time < end; time += 1 / 60) {
      const answer = listener.hear({ note, cents, plucks }, time);
      if (answer) answers.push(answer);
    }
  }
  return answers;
}

describe('waiting for an open string', () => {
  it('takes the Note once it holds, and tells how far off it is', () => {
    const answers = listenTo(new StringListener(6, {}), [[undefined, 0, 0.5], [41, 1, 0.1], [38, 1, 0.5]], -22);
    expect(answers).toEqual([{ heard: { note: 38, cents: -22 } }]);
  });

  it('ignores the last string while it is still ringing', () => {
    const answers = listenTo(new StringListener(5, { 6: 38 }), [[38, 1, 3], [38, 2, 0.3], [45, 2, 0.4]]);
    expect(answers).toEqual([{ heard: { note: 45, cents: 0 } }]);
  });

  it('hears the same string played again', () => {
    expect(listenTo(new StringListener(6, {}), [[38, 1, 1], [38, 2, 0.4]])).toHaveLength(1);
  });

  it('points out another string, once', () => {
    const answers = listenTo(new StringListener(5, { 6: 38 }), [[undefined, 1, 0.1], [50, 2, 2]]);
    expect(answers).toEqual([{ misheard: 50 }]);
  });
});
