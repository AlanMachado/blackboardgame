import { describe, expect, it } from 'vitest';
import { defaultLocale, parseChoices } from './settings';

describe('saved choices', () => {
  it('keeps valid choices', () => {
    expect(parseChoices(
        '{"locale":"pt-BR","theme":"dark","noteNaming":"solfege","showNoteNames":true,"nameEveryPosition":true,"adjustments":{"overdrive":{"drive":0.8}}}',
      )).toEqual({
      locale: 'pt-BR',
      theme: 'dark',
      noteNaming: 'solfege',
      showNoteNames: true,
      nameEveryPosition: true,
      adjustments: { overdrive: { drive: 0.8 } },
    });
  });

  it.each([null, 'not json', 'null', '3', '{"locale":"xx","theme":"blue","noteNaming":1,"showNoteNames":"yes","nameEveryPosition":0}'])(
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
