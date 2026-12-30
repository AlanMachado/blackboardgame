import { describe, expect, it } from 'vitest';
import { defaultLocale, parseChoices } from './settings';

describe('saved choices', () => {
  it('keeps valid choices', () => {
    expect(parseChoices(
        '{"locale":"pt-BR","theme":"dark","noteNaming":"solfege","showNoteNames":true,"nameEveryPosition":true,"adjustments":{"overdrive":{"drive":0.8}},"tuning":{"1":64,"2":59,"3":55,"4":50,"5":45,"6":38}}',
      )).toEqual({
      locale: 'pt-BR',
      theme: 'dark',
      noteNaming: 'solfege',
      showNoteNames: true,
      nameEveryPosition: true,
      adjustments: { overdrive: { drive: 0.8 } },
      tuning: { 1: 64, 2: 59, 3: 55, 4: 50, 5: 45, 6: 38 },
    });
  });

  it.each([null, 'not json', 'null', '3', '{"locale":"xx","theme":"blue","noteNaming":1,"showNoteNames":"yes","nameEveryPosition":0,"tuning":[40]}'])(
    'ignores unusable data: %s',
    (raw) => expect(parseChoices(raw)).toEqual({}),
  );
});

describe('default language', () => {
  it.each([
    [['pt-PT'], 'pt-BR'],
    [['en-GB', 'pt-BR'], 'en'],
    [['fr', 'pt-BR', 'en'], 'pt-BR'],
    [['ja'], 'en'],
    [[], 'en'],
  ])('%j uses %s', (languages, expected) => expect(defaultLocale(languages)).toBe(expected));
});
