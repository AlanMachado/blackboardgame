import type { RegionId } from '../guitar/regions';

export const locales = ['pt-BR', 'en'] as const;
export type Locale = (typeof locales)[number];

const en = {
  language: 'Language',
  theme: 'Appearance',
  light: 'Light',
  dark: 'Dark',
  guitarDescription:
    'Front view of the whole guitar, with the headstock on the left and the body on the right. The thickest string is at the bottom.',
  turnSideways: 'Turn your phone sideways to see the guitar larger.',
  soundsLoading: 'Loading the guitar sounds…',
  soundsFailed: 'The guitar sounds did not load. Check your connection and try again.',
  tryAgain: 'Try again',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  visiblePart: 'Visible part of the guitar',
  region: 'Part of the guitar to show',
  regions: {
    whole: 'Whole guitar',
    frets1to5: 'Frets 1–5',
    frets5to9: 'Frets 5–9',
    frets9to12: 'Frets 9–12',
    frets12to22: 'Frets 12–22',
    pickups: 'Pickups',
  } satisfies Record<RegionId, string>,
};

export type Messages = typeof en;

const ptBR: Messages = {
  language: 'Idioma',
  theme: 'Aparência',
  light: 'Claro',
  dark: 'Escuro',
  guitarDescription:
    'Vista frontal da guitarra inteira, com a mão da guitarra à esquerda e o corpo à direita. A corda mais grossa fica embaixo.',
  turnSideways: 'Vire o celular de lado para ver a guitarra maior.',
  soundsLoading: 'Carregando os sons da guitarra…',
  soundsFailed: 'Os sons da guitarra não carregaram. Verifique sua conexão e tente de novo.',
  tryAgain: 'Tentar de novo',
  zoomIn: 'Aproximar',
  zoomOut: 'Afastar',
  visiblePart: 'Parte visível da guitarra',
  region: 'Parte da guitarra para mostrar',
  regions: {
    whole: 'Guitarra inteira',
    frets1to5: 'Casas 1–5',
    frets5to9: 'Casas 5–9',
    frets9to12: 'Casas 9–12',
    frets12to22: 'Casas 12–22',
    pickups: 'Captadores',
  },
};

export const messages: Record<Locale, Messages> = { 'pt-BR': ptBR, en };

/** Each language is listed under its own name, so a Player can always find theirs. */
export const localeNames: Record<Locale, string> = { 'pt-BR': 'Português', en: 'English' };
