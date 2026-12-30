import { describe, expect, it } from 'vitest';
import { messages } from '../i18n/messages';
import { letters, noteName } from './noteNames';
import { noteAt } from './notes';
import { standardTuning } from './tuning';

const along = (string: 1 | 2 | 3 | 4 | 5 | 6, names: readonly string[]) =>
  Array.from({ length: 23 }, (_, fret) => noteName(noteAt({ string, fret }, standardTuning), names)).join(' ');

describe('Note names', () => {
  it('follow the chromatic scale along every string', () => {
    const e = 'E F F# G G# A A# B C C# D D# E F F# G G# A A# B C C# D';
    expect(along(6, letters)).toBe(e);
    expect(along(1, letters)).toBe(e);
    expect(along(5, letters)).toBe('A A# B C C# D D# E F F# G G# A A# B C C# D D# E F F# G');
    expect(along(4, letters)).toBe('D D# E F F# G G# A A# B C C# D D# E F F# G G# A A# B C');
    expect(along(3, letters)).toBe('G G# A A# B C C# D D# E F F# G G# A A# B C C# D D# E F');
    expect(along(2, letters)).toBe('B C C# D D# E F F# G G# A A# B C C# D D# E F F# G G# A');
  });

  it('have solfège in both languages', () => {
    expect(along(5, messages['pt-BR'].solfege)).toMatch(/^Lá Lá# Si Dó Dó# Ré Ré# Mi Fá Fá# Sol Sol# Lá /);
    expect(along(5, messages.en.solfege)).toMatch(/^La La# Ti Do Do# Re Re# Mi Fa Fa# Sol Sol# La /);
  });
});
