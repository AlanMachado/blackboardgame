import { expect, it } from 'vitest';
import { parseRecords } from './records';

it('keeps only valid Records', () => {
  expect(parseRecords('{"openStrings":120,"frets1to5":"90","wholeFretboard":-1,"other":5}')).toEqual({
    openStrings: 120,
  });
});

it.each([null, 'not json', 'null', '3'])('ignores unusable data: %s', (raw) =>
  expect(parseRecords(raw)).toEqual({}),
);
