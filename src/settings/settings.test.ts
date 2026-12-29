import { describe, expect, it } from 'vitest';
import { defaultLocale, parseChoices } from './settings';

describe('saved choices', () => {
  it('keeps valid choices', () => {
    expect(parseChoices('{"locale":"pt-BR","theme":"dark"}')).toEqual({
      locale: 'pt-BR',
      theme: 'dark',
    });
  });

  it.each([null, 'not json', 'null', '3', '{"locale":"xx","theme":"blue"}'])(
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
