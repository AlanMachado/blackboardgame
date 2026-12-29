import type { RegionId } from '../guitar/regions';
import type { ChordKind } from '../music/chords';
import type { ScaleKind } from '../music/scales';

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
  noteNames: 'Note names',
  noNames: 'No names',
  everyNote: 'All notes',
  settings: 'Settings',
  chord: 'Chord',
  noChord: 'No chord',
  chordTitle: (root: string, kind: ChordKind) => `${root} ${kind}`,
  chordMeaning:
    'A chord is several Notes that sound together. Choose one to see where each finger goes.',
  chordGuide:
    'The numbers are the fingers that press the strings: 1 index, 2 middle, 3 ring. An empty mark is an open string, and × is a string that stays silent. The square marks are the Root, the Note that names the chord. Drag across the strings to hear it.',
  scale: 'Scale',
  noScale: 'No scale',
  root: 'Root',
  scaleTitle: (root: string, scale: string) => `${root} ${scale.toLowerCase()}`,
  scaleMeaning: 'A scale is a group of Notes that sound good together. Choose one to see it on the neck.',
  rootMeaning:
    'The square marks are the Root: the Note that names the scale, and where it feels at rest.',
  scales: {
    major: {
      name: 'Major',
      meaning: 'Seven Notes with a bright, settled sound. From C, it is the familiar Do Re Mi.',
    },
    naturalMinor: {
      name: 'Natural minor',
      meaning: 'Seven Notes with a sadder, more serious sound than the major scale.',
    },
    majorPentatonic: {
      name: 'Major pentatonic',
      meaning: 'Five Notes of the major scale. They blend easily, and are common in country and pop.',
    },
    minorPentatonic: {
      name: 'Minor pentatonic',
      meaning: 'Five Notes that blend easily. Many people start improvising rock and blues with it.',
    },
    blues: {
      name: 'Blues',
      meaning: 'The minor pentatonic with one more Note, which gives the tense sound of the blues.',
    },
  } satisfies Record<ScaleKind, { name: string; meaning: string }>,
  solfege: ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Ti'],
  whatIs: (terms: string[]) => `What these mean: ${terms.join(', ')}`,
  terms: {
    note: {
      name: 'Note',
      meaning:
        'A sound with a clear pitch. There are seven names, and they repeat, higher each time, as you move along the neck.',
    },
    sharp: {
      name: 'Sharp (#)',
      meaning: 'One fret higher than the Note with the same name.',
    },
    noteNaming: {
      name: 'C D E or Do Re Mi',
      meaning:
        'Two ways to write the same Notes: C is Do, D is Re, E is Mi, F is Fa, G is Sol, A is La and B is Ti.',
    },
    fret: {
      name: 'Fret',
      meaning:
        'A metal bar across the neck, and the space just before it, where you press the string. Each fret closer to the body sounds a little higher.',
    },
    openString: {
      name: 'Open string',
      meaning: 'A string played without pressing any fret.',
    },
    pickup: {
      name: 'Pickup',
      meaning:
        'The part under the strings that turns their vibration into an electric signal, so an amplifier can make it loud.',
    },
  },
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
  noteNames: 'Nomes das notas',
  noNames: 'Sem nomes',
  everyNote: 'Todas as notas',
  settings: 'Ajustes',
  chord: 'Acorde',
  noChord: 'Sem acorde',
  chordTitle: (root: string, kind: ChordKind) => `${root} ${kind === 'major' ? 'maior' : 'menor'}`,
  chordMeaning:
    'Um acorde são várias notas que soam juntas. Escolha um para ver onde vai cada dedo.',
  chordGuide:
    'Os números são os dedos que apertam as cordas: 1 indicador, 2 médio, 3 anelar. Uma marca vazia é uma corda solta, e × é uma corda que não toca. As marcas quadradas são a tônica, a nota que dá nome ao acorde. Arraste pelas cordas para ouvir.',
  scale: 'Escala',
  noScale: 'Sem escala',
  root: 'Tônica',
  scaleTitle: (root: string, scale: string) => `${root} ${scale.toLowerCase()}`,
  scaleMeaning: 'Uma escala é um grupo de notas que combinam entre si. Escolha uma para ver no braço.',
  rootMeaning:
    'As marcas quadradas são a tônica: a nota que dá nome à escala e onde ela parece descansar.',
  scales: {
    major: {
      name: 'Maior',
      meaning: 'Sete notas com um som alegre e estável. Começando em Dó, é o conhecido Dó Ré Mi.',
    },
    naturalMinor: {
      name: 'Menor natural',
      meaning: 'Sete notas com um som mais triste e sério que o da escala maior.',
    },
    majorPentatonic: {
      name: 'Pentatônica maior',
      meaning: 'Cinco notas da escala maior. Combinam com facilidade e são comuns no country e no pop.',
    },
    minorPentatonic: {
      name: 'Pentatônica menor',
      meaning: 'Cinco notas que combinam com facilidade. Muita gente começa a improvisar rock e blues com ela.',
    },
    blues: {
      name: 'Blues',
      meaning: 'A pentatônica menor com uma nota a mais, que dá o som tenso do blues.',
    },
  },
  solfege: ['Dó', 'Ré', 'Mi', 'Fá', 'Sol', 'Lá', 'Si'],
  whatIs: (terms: string[]) => `O que significa: ${terms.join(', ')}`,
  terms: {
    note: {
      name: 'Nota',
      meaning:
        'Um som com altura definida. São sete nomes, que se repetem, cada vez mais agudos, ao longo do braço.',
    },
    sharp: {
      name: 'Sustenido (#)',
      meaning: 'Uma casa mais agudo que a nota de mesmo nome.',
    },
    noteNaming: {
      name: 'C D E ou Dó Ré Mi',
      meaning:
        'Dois jeitos de escrever as mesmas notas: C é Dó, D é Ré, E é Mi, F é Fá, G é Sol, A é Lá e B é Si.',
    },
    fret: {
      name: 'Casa',
      meaning:
        'O espaço entre dois trastes, as barrinhas de metal do braço, onde você aperta a corda. Cada casa mais perto do corpo soa um pouco mais aguda.',
    },
    openString: {
      name: 'Corda solta',
      meaning: 'Uma corda tocada sem apertar nenhuma casa.',
    },
    pickup: {
      name: 'Captador',
      meaning:
        'A peça embaixo das cordas que transforma a vibração delas em sinal elétrico, para o amplificador deixar o som alto.',
    },
  },
};

export const messages: Record<Locale, Messages> = { 'pt-BR': ptBR, en };

/** Each language is listed under its own name, so a Player can always find theirs. */
export const localeNames: Record<Locale, string> = { 'pt-BR': 'Português', en: 'English' };
