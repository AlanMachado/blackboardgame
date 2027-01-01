import type { RegionId } from '../guitar/regions';
import type { LevelId } from '../music/challenge';
import type { ChordKind } from '../music/chords';
import type { ControlId, PresetId } from '../sound/presets';
import type { Trouble } from '../sound/useRealGuitar';
import type { PatternId, PickingFinger, Speed } from '../music/patterns';
import type { TuningId } from '../music/tuning';
import type { ExerciseId, FrettingFinger, Stroke } from '../music/exercises';
import type { PracticeMode } from '../sound/usePractice';
import type { ScaleKind } from '../music/scales';

export const locales = ['pt-BR', 'en'] as const;
export type Locale = (typeof locales)[number];

const en = {
  language: 'Language',
  theme: 'Appearance',
  light: 'Light',
  dark: 'Dark',
  guitarDescription:
    'Front view of the fretboard of a guitar, which continues past the screen: the headstock on the left and the body on the right. The thickest string is at the bottom.',
  turnSideways: 'Turn your phone sideways to see the guitar larger.',
  soundsLoading: 'Loading the guitar sounds…',
  soundsFailed: 'The guitar sounds did not load. Check your connection and try again.',
  tryAgain: 'Try again',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  visiblePart: 'Visible part of the guitar',
  region: 'Part of the guitar to show',
  regions: {
    whole: 'Whole fretboard',
    frets1to5: 'Frets 1–5',
    frets5to9: 'Frets 5–9',
    frets9to12: 'Frets 9–12',
    frets12to22: 'Frets 12–22',
  } satisfies Record<RegionId, string>,
  noteNames: 'Note names',
  noNames: 'No names',
  everyNote: 'All notes',
  menu: 'Menu',
  zoom: 'Zoom',
  closePedal: 'Close the Pedal',
  tuning: {
    current: 'Tuning',
    find: 'Find tuning',
    ask: (string: number) =>
      `Play string ${string} open${string === 6 ? ', the thickest' : string === 1 ? ', the thinnest' : ''}`,
    muteOthers: 'Press no fret, and rest your hand on the other strings to keep them quiet.',
    misheard: (note: string) => `That was ${note}, which looks like another string. Try again.`,
    off: (string: number, low: boolean) =>
      `String ${string} is a little ${low ? 'low' : 'high'}, so the closest Note was used.`,
    repeat: (string: number, note: string) => `String ${string}: ${note}. Play it again`,
    howToRepeat: 'Is one wrong? Click it to play that string again.',
    use: 'Use this tuning',
    restart: 'Start over',
    cancel: 'Cancel',
    backToStandard: 'Back to standard tuning',
    chords: 'These chords and their shapes are for the current tuning of your guitar.',
    unnamed: 'another tuning',
    names: {
      standard: 'standard',
      halfStepDown: 'half step down',
      wholeStepDown: 'whole step down',
      dropD: 'Drop D',
      dropCSharp: 'Drop C#',
      dropC: 'Drop C',
      dropB: 'Drop B',
      openD: 'Open D',
      openG: 'Open G',
      dadgad: 'DADGAD',
    } satisfies Record<TuningId, string>,
  },
  realGuitar: {
    name: 'Real guitar',
    on: 'Real guitar: on',
    troubled: 'Real guitar: check',
    meaning:
      'Have an electric guitar? Plug it into an audio interface, or a pedalboard with USB audio, and see on the neck what you play. The browser will ask to use the microphone, which is what it calls any sound input.',
    guide:
      'Play one string at a time. Every place that sounds the same Note lights up.',
    monitoring: 'Hear it through the Pedal',
    monitoringWarning:
      'Use headphones and start with the volume low: with speakers, the sound can feed back and squeal. It also arrives a little late, which some people notice.',
    connect: 'Connect guitar',
    connecting: 'Connecting…',
    disconnect: 'Disconnect',
    input: 'Sound input',
    unnamedInput: (number: number) => `Input ${number}`,
    signal: 'Signal',
    tuned: (tuning: string) => `Real guitar: ${tuning}`,
    outOfRange: 'Outside this neck. Use “Find tuning” below.',
    troubles: {
      refused:
        'The browser is not allowed to listen. Click the icon beside the address and allow the microphone, then try again. Your computer’s privacy settings can also block it.',
      missing:
        'No sound input was found. Check the USB cable, because some only charge, and see if the interface is turned on.',
      busy: 'The interface did not answer. Close other programs that may be using it and try again.',
      silent:
        'Nothing heard yet. Play a string. If nothing changes, turn up the guitar, check the cable, and see if the right input is chosen above.',
      lost: 'The interface was disconnected. Plug it in again and connect.',
      failed: 'This browser could not connect the guitar. Try again, or use an up-to-date Chrome, Edge or Safari.',
    } satisfies Record<Trouble, string>,
  },
  pedal: 'Pedal',
  pedalTitle: (preset: string) => `Pedal: ${preset}`,
  pedalMeaning: 'A box between the guitar and the speaker that changes the sound.',
  preset: 'Pedal sound',
  resetPreset: 'Reset',
  presets: {
    clean: {
      name: 'Clean',
      meaning: 'The natural sound of the strings, with no effect.',
    },
    crunch: {
      name: 'Crunch',
      meaning: 'Almost clean, but it starts to break up when you play several strings. Common in classic rock.',
    },
    overdrive: {
      name: 'Overdrive',
      meaning: 'A warm, slightly rough sound, like a small amplifier turned up. Common in blues and rock.',
    },
    distortion: {
      name: 'Distortion',
      meaning: 'A sharp, heavy sound that sustains for long. Common in hard rock and metal.',
    },
    fuzz: {
      name: 'Fuzz',
      meaning: 'A thick, buzzing sound, like a torn speaker. Common in the rock of the 1960s.',
    },
    chorus: {
      name: 'Chorus',
      meaning: 'Sounds like several guitars playing together, slightly out of tune with each other.',
    },
    phaser: {
      name: 'Phaser',
      meaning: 'A sweeping, swirling sound that keeps moving while the Note rings.',
    },
    tremolo: {
      name: 'Tremolo',
      meaning: 'The volume goes up and down by itself, in a steady pulse.',
    },
    delay: {
      name: 'Delay',
      meaning: 'Repeats what you play, like an echo in the mountains.',
    },
    reverb: {
      name: 'Reverb',
      meaning: 'Sounds as if you were playing in a large room or a church.',
    },
  } satisfies Record<PresetId, { name: string; meaning: string }>,
  controls: {
    bass: { name: 'Bass', meaning: 'How strong the low, deep part of the sound is.' },
    middle: { name: 'Middle', meaning: 'How strong the part between bass and treble is.' },
    treble: { name: 'Treble', meaning: 'How strong the high, bright part of the sound is.' },
    drive: { name: 'Drive', meaning: 'How rough the sound gets. More drive also makes Notes last longer.' },
    tone: { name: 'Tone', meaning: 'Left is darker and softer, right is brighter and sharper.' },
    speed: { name: 'Speed', meaning: 'How fast the sound moves.' },
    depth: { name: 'Depth', meaning: 'How strong the movement is. All the way left, there is none.' },
    time: { name: 'Time', meaning: 'How long each repeat takes to arrive.' },
    repeats: { name: 'Repeats', meaning: 'How many times the sound comes back before it fades.' },
    size: { name: 'Size', meaning: 'How large the room is, and how long the sound stays in it.' },
    mix: { name: 'Mix', meaning: 'How much of the effect is added to the sound of the string.' },
    volume: { name: 'Volume', meaning: 'How loud the sound leaves the pedal.' },
  } satisfies Record<ControlId, { name: string; meaning: string }>,
  pattern: 'Fingerpicking',
  startPattern: 'Play pattern',
  stopPattern: 'Stop',
  speed: 'Speed',
  speeds: { verySlow: 'Very slow', slow: 'Slow', normal: 'Normal' } satisfies Record<Speed, string>,
  pickingFingers: {
    thumb: 'thumb',
    index: 'index',
    middle: 'middle',
    ring: 'ring',
  } satisfies Record<PickingFinger, string>,
  pickingFingersGuide:
    'The labels on the strings show which finger of the other hand picks each one: the thumb takes the thick strings, the index finger the 3rd, the middle finger the 2nd and the ring finger the 1st, the thinnest.',
  patterns: {
    rising: {
      name: 'Rising',
      meaning: 'Thumb, index, middle and ring, one after the other.',
    },
    upAndDown: {
      name: 'Up and down',
      meaning: 'The fingers go from the thumb to the ring finger and come back.',
    },
    bassAndChord: {
      name: 'Bass and chord',
      meaning: 'The thumb plays alone, then the other three fingers pick together.',
    },
    steadyThumb: {
      name: 'Steady thumb',
      meaning: 'The thumb plays every other Note, and the other fingers fill the gaps.',
    },
  } satisfies Record<PatternId, { name: string; meaning: string }>,
  practice: {
    name: 'Practice',
    exercise: 'Exercise',
    start: 'Start exercise',
    stop: 'Stop',
    again: 'Again',
    mode: 'How to play',
    modes: {
      metronome: {
        name: 'With the metronome',
        meaning:
          'The game counts to four and plays the exercise over and over. Follow it on your guitar, or just watch first. Go faster only when every Note sounds clean.',
      },
      ownPace: {
        name: 'At my pace',
        meaning:
          'The game waits until you play each Note, by clicking it or on a connected real guitar. At the end you see how fast you went.',
      },
    } satisfies Record<PracticeMode, { name: string; meaning: string }>,
    care: 'Keep your hands loose. If anything hurts, stop and rest.',
    place: (string: number, fret: number) =>
      fret === 0 ? `string ${string}` : `string ${string}, fret ${fret}`,
    strokes: { down: 'Down', up: 'Up' } satisfies Record<Stroke, string>,
    getReady: 'Get ready',
    finished: 'Done!',
    result: (notes: number) => `${notes} Notes per minute`,
    pace: 'Beats per minute',
    slower: 'Slower',
    faster: 'Faster',
    guitarSounds: 'Guitar sound',
  },
  challenge: {
    name: 'Challenge',
    findTheNote: 'Find the Note',
    start: 'Start challenge',
    stop: 'Stop',
    close: 'Close',
    again: 'Again',
    level: 'Level',
    levels: {
      openStrings: {
        name: 'Open strings',
        meaning: 'The game says a Note, and you find which string sounds it without pressing any fret.',
      },
      frets1to5: {
        name: 'Up to fret 5',
        meaning:
          'The game says a Note and lights up a string. Find the Note on that string, near the headstock. No sharps.',
      },
      wholeFretboard: {
        name: 'All frets',
        meaning: 'All the Notes, with sharps (#), on any string and as far up the neck as you like.',
      },
    } satisfies Record<LevelId, { name: string; meaning: string }>,
    rules:
      'You have 1 minute. Click the guitar, or play a connected real guitar. Each Note found is worth 10 points, and more when you get several right in a row. After 3 misses the game shows the place, but that one is worth nothing.',
    record: (points: number) => `Record: ${points} points`,
    noRecord: 'No record at this level yet',
    newRecord: 'New record!',
    onOpenString: 'on an open string',
    onString: (string: number) => `on string ${string}`,
    time: 'Seconds',
    points: 'Points',
    streak: 'In a row',
    right: (points: number) => (points > 0 ? `Yes! +${points}` : 'That is the one'),
    wrong: (note: string) => `That was ${note}`,
    help: 'It is at the green mark',
    total: (points: number) => `${points} points`,
    summary: (found: number, streak: number) => `Notes found: ${found}. Most in a row: ${streak}`,
  },
  frettingFingers: {
    1: 'Index',
    2: 'Middle',
    3: 'Ring',
    4: 'Little finger',
  } satisfies Record<FrettingFinger, string>,
  exercises: {
    crossing: {
      name: 'String to string',
      meaning:
        'Only for the hand that picks: play the six open strings, one by one, and come back. The arrow shows if the pick goes down, towards the floor, or comes back up. Rest your hand lightly on the strings already played, to keep them quiet.',
    },
    oneFingerPerFret: {
      name: 'One finger per fret',
      meaning:
        'The index, middle, ring and little fingers press four frets in a row, on each string. It teaches every finger its place.',
    },
    pairs: {
      name: 'Finger pairs',
      meaning:
        'Two fingers take turns on the same string, in every combination. The ring and little fingers are the hardest, and the ones that gain most.',
    },
    twoPerString: {
      name: 'Two notes per string',
      meaning:
        'Goes up and down the neck changing strings every two Notes. In standard tuning, it is the A minor pentatonic scale, used in many solos.',
    },
    spider: {
      name: 'Spider',
      meaning:
        'The fingers walk over two strings at once, like the legs of a spider. It is the hardest one: start very slowly.',
    },
  } satisfies Record<ExerciseId, { name: string; meaning: string }>,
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
  },
};

export type Messages = typeof en;

const ptBR: Messages = {
  language: 'Idioma',
  theme: 'Aparência',
  light: 'Claro',
  dark: 'Escuro',
  guitarDescription:
    'Vista frontal do braço de uma guitarra, que continua para fora da tela: a mão fica à esquerda e o corpo à direita. A corda mais grossa fica embaixo.',
  turnSideways: 'Vire o celular de lado para ver a guitarra maior.',
  soundsLoading: 'Carregando os sons da guitarra…',
  soundsFailed: 'Os sons da guitarra não carregaram. Verifique sua conexão e tente de novo.',
  tryAgain: 'Tentar de novo',
  zoomIn: 'Aproximar',
  zoomOut: 'Afastar',
  visiblePart: 'Parte visível da guitarra',
  region: 'Parte da guitarra para mostrar',
  regions: {
    whole: 'Braço inteiro',
    frets1to5: 'Casas 1–5',
    frets5to9: 'Casas 5–9',
    frets9to12: 'Casas 9–12',
    frets12to22: 'Casas 12–22',
  },
  noteNames: 'Nomes das notas',
  noNames: 'Sem nomes',
  everyNote: 'Todas as notas',
  menu: 'Menu',
  zoom: 'Zoom',
  closePedal: 'Fechar o pedal',
  tuning: {
    current: 'Afinação',
    find: 'Reconhecer afinação',
    ask: (string: number) =>
      `Toque a corda ${string} solta${string === 6 ? ', a mais grossa' : string === 1 ? ', a mais fina' : ''}`,
    muteOthers: 'Não aperte nenhuma casa e apoie a mão nas outras cordas, para elas não soarem.',
    misheard: (note: string) => `Ouvi ${note}, que parece ser de outra corda. Tente de novo.`,
    off: (string: number, low: boolean) =>
      `A corda ${string} está um pouco ${low ? 'baixa' : 'alta'}, então usei a nota mais próxima.`,
    repeat: (string: number, note: string) => `Corda ${string}: ${note}. Tocar de novo`,
    howToRepeat: 'Alguma está errada? Clique nela para tocar essa corda de novo.',
    use: 'Usar esta afinação',
    restart: 'Recomeçar',
    cancel: 'Cancelar',
    backToStandard: 'Voltar à afinação padrão',
    chords: 'Estes acordes e suas posições são para a afinação atual da sua guitarra.',
    unnamed: 'outra afinação',
    names: {
      standard: 'padrão',
      halfStepDown: 'meio tom abaixo',
      wholeStepDown: 'um tom abaixo',
      dropD: 'Drop D',
      dropCSharp: 'Drop C#',
      dropC: 'Drop C',
      dropB: 'Drop B',
      openD: 'Open D',
      openG: 'Open G',
      dadgad: 'DADGAD',
    },
  },
  realGuitar: {
    name: 'Guitarra real',
    on: 'Guitarra real: ligada',
    troubled: 'Guitarra real: confira',
    meaning:
      'Tem uma guitarra? Ligue-a em uma interface de áudio, ou em uma pedaleira com áudio USB, e veja no braço o que você toca. O navegador vai pedir para usar o microfone, que é como ele chama qualquer entrada de som.',
    guide:
      'Toque uma corda por vez. Todos os lugares que têm a mesma nota acendem.',
    monitoring: 'Ouvir pelo pedal do jogo',
    monitoringWarning:
      'Use fones e comece com o volume baixo: com caixas de som, pode dar microfonia, um apito forte. O som também chega um pouco atrasado, e algumas pessoas percebem.',
    connect: 'Conectar guitarra',
    connecting: 'Conectando…',
    disconnect: 'Desconectar',
    input: 'Entrada de som',
    unnamedInput: (number: number) => `Entrada ${number}`,
    signal: 'Sinal',
    tuned: (tuning: string) => `Guitarra real: ${tuning}`,
    outOfRange: 'Fora deste braço. Use “Reconhecer afinação” abaixo.',
    troubles: {
      refused:
        'O navegador não tem permissão para ouvir. Clique no ícone ao lado do endereço, permita o microfone e tente de novo. As configurações de privacidade do computador também podem bloquear.',
      missing:
        'Nenhuma entrada de som foi encontrada. Confira o cabo USB, porque alguns só carregam, e veja se a interface está ligada.',
      busy: 'A interface não respondeu. Feche outros programas que possam estar usando ela e tente de novo.',
      silent:
        'Ainda não ouvi nada. Toque uma corda. Se nada mudar, aumente o volume da guitarra, confira o cabo e veja se a entrada certa está escolhida acima.',
      lost: 'A interface foi desconectada. Ligue-a de novo e conecte.',
      failed: 'Este navegador não conseguiu conectar a guitarra. Tente de novo ou use um Chrome, Edge ou Safari atualizado.',
    },
  },
  pedal: 'Pedal',
  pedalTitle: (preset: string) => `Pedal: ${preset}`,
  pedalMeaning: 'Uma caixa entre a guitarra e o alto-falante que muda o som.',
  preset: 'Som do pedal',
  resetPreset: 'Restaurar',
  presets: {
    clean: {
      name: 'Limpo',
      meaning: 'O som natural das cordas, sem efeito.',
    },
    crunch: {
      name: 'Crunch',
      meaning: 'Quase limpo, mas começa a rasgar quando você toca várias cordas. Comum no rock clássico.',
    },
    overdrive: {
      name: 'Overdrive',
      meaning:
        'Um som quente e um pouco áspero, como o de um amplificador pequeno no volume alto. Comum no blues e no rock.',
    },
    distortion: {
      name: 'Distorção',
      meaning: 'Um som pesado e cortante, que dura bastante. Comum no hard rock e no metal.',
    },
    fuzz: {
      name: 'Fuzz',
      meaning: 'Um som grosso e zumbido, como o de um alto-falante rasgado. Comum no rock dos anos 1960.',
    },
    chorus: {
      name: 'Chorus',
      meaning: 'Parece que várias guitarras tocam juntas, um pouquinho desafinadas entre si.',
    },
    phaser: {
      name: 'Phaser',
      meaning: 'Um som que gira e se movimenta enquanto a nota soa.',
    },
    tremolo: {
      name: 'Tremolo',
      meaning: 'O volume sobe e desce sozinho, em um pulso regular.',
    },
    delay: {
      name: 'Delay',
      meaning: 'Repete o que você toca, como um eco nas montanhas.',
    },
    reverb: {
      name: 'Reverb',
      meaning: 'Parece que você está tocando em um salão grande ou em uma igreja.',
    },
  },
  controls: {
    bass: { name: 'Graves', meaning: 'A força da parte mais grossa e profunda do som.' },
    middle: { name: 'Médios', meaning: 'A força da parte entre os graves e os agudos.' },
    treble: { name: 'Agudos', meaning: 'A força da parte mais fina e brilhante do som.' },
    drive: { name: 'Drive', meaning: 'O quanto o som fica áspero. Com mais drive, as notas também duram mais.' },
    tone: { name: 'Tom', meaning: 'Para a esquerda, mais escuro e macio. Para a direita, mais brilhante e cortante.' },
    speed: { name: 'Velocidade', meaning: 'A rapidez com que o som se movimenta.' },
    depth: { name: 'Intensidade', meaning: 'A força do movimento. Todo para a esquerda, ele some.' },
    time: { name: 'Tempo', meaning: 'Quanto cada repetição demora para chegar.' },
    repeats: { name: 'Repetições', meaning: 'Quantas vezes o som volta antes de sumir.' },
    size: { name: 'Tamanho', meaning: 'O tamanho do salão, e quanto tempo o som fica nele.' },
    mix: { name: 'Mistura', meaning: 'O quanto do efeito se soma ao som da corda.' },
    volume: { name: 'Volume', meaning: 'O quanto o som sai forte do pedal.' },
  },
  pattern: 'Dedilhado',
  startPattern: 'Tocar dedilhado',
  stopPattern: 'Parar',
  speed: 'Velocidade',
  speeds: { verySlow: 'Bem devagar', slow: 'Devagar', normal: 'Normal' },
  pickingFingers: { thumb: 'polegar', index: 'indicador', middle: 'médio', ring: 'anelar' },
  pickingFingersGuide:
    'As etiquetas nas cordas mostram qual dedo da outra mão toca cada uma: o polegar cuida das cordas grossas, o indicador da 3ª, o médio da 2ª e o anelar da 1ª, a mais fina.',
  patterns: {
    rising: {
      name: 'Subindo',
      meaning: 'Polegar, indicador, médio e anelar, um depois do outro.',
    },
    upAndDown: {
      name: 'Sobe e desce',
      meaning: 'Os dedos vão do polegar ao anelar e voltam.',
    },
    bassAndChord: {
      name: 'Baixo e acorde',
      meaning: 'O polegar toca sozinho, depois os outros três dedos tocam juntos.',
    },
    steadyThumb: {
      name: 'Polegar constante',
      meaning: 'O polegar toca uma nota sim, outra não, e os outros dedos preenchem os espaços.',
    },
  },
  practice: {
    name: 'Praticar',
    exercise: 'Exercício',
    start: 'Começar exercício',
    stop: 'Parar',
    again: 'De novo',
    mode: 'Como tocar',
    modes: {
      metronome: {
        name: 'Com metrônomo',
        meaning:
          'O jogo conta até quatro e toca o exercício sem parar. Acompanhe na sua guitarra, ou só observe primeiro. Acelere apenas quando todas as notas saírem limpas.',
      },
      ownPace: {
        name: 'No meu ritmo',
        meaning:
          'O jogo espera você tocar cada nota, clicando nela ou em uma guitarra real conectada. No fim, você vê a velocidade que alcançou.',
      },
    },
    care: 'Mantenha as mãos soltas. Se algo doer, pare e descanse.',
    place: (string: number, fret: number) =>
      fret === 0 ? `corda ${string}` : `corda ${string}, casa ${fret}`,
    strokes: { down: 'Para baixo', up: 'Para cima' },
    getReady: 'Prepare-se',
    finished: 'Feito!',
    result: (notes: number) => `${notes} notas por minuto`,
    pace: 'Batidas por minuto',
    slower: 'Mais devagar',
    faster: 'Mais rápido',
    guitarSounds: 'Som da guitarra',
  },
  challenge: {
    name: 'Desafio',
    findTheNote: 'Ache a nota',
    start: 'Começar desafio',
    stop: 'Parar',
    close: 'Fechar',
    again: 'De novo',
    level: 'Nível',
    levels: {
      openStrings: {
        name: 'Cordas soltas',
        meaning: 'O jogo diz uma nota, e você descobre qual corda tem esse som sem apertar nenhuma casa.',
      },
      frets1to5: {
        name: 'Até a casa 5',
        meaning:
          'O jogo diz uma nota e acende uma corda. Ache a nota nessa corda, perto da mão da guitarra. Sem sustenidos.',
      },
      wholeFretboard: {
        name: 'Todas as casas',
        meaning: 'Todas as notas, com sustenidos (#), em qualquer corda e em qualquer altura do braço.',
      },
    },
    rules:
      'Você tem 1 minuto. Clique na guitarra ou toque em uma guitarra real conectada. Cada nota achada vale 10 pontos, e mais quando você acerta várias seguidas. Depois de 3 erros, o jogo mostra o lugar, mas essa não vale pontos.',
    record: (points: number) => `Recorde: ${points} pontos`,
    noRecord: 'Ainda sem recorde neste nível',
    newRecord: 'Novo recorde!',
    onOpenString: 'em uma corda solta',
    onString: (string: number) => `na corda ${string}`,
    time: 'Segundos',
    points: 'Pontos',
    streak: 'Seguidas',
    right: (points: number) => (points > 0 ? `Isso! +${points}` : 'É essa mesma'),
    wrong: (note: string) => `Essa foi ${note}`,
    help: 'Está na marca verde',
    total: (points: number) => `${points} pontos`,
    summary: (found: number, streak: number) => `Notas achadas: ${found}. Mais seguidas: ${streak}`,
  },
  frettingFingers: { 1: 'Indicador', 2: 'Médio', 3: 'Anelar', 4: 'Mindinho' },
  exercises: {
    crossing: {
      name: 'Corda a corda',
      meaning:
        'Só para a mão da palheta: toque as seis cordas soltas, uma por uma, e volte. A seta mostra se a palheta desce, em direção ao chão, ou sobe de volta. Apoie a mão de leve nas cordas já tocadas, para elas não continuarem soando.',
    },
    oneFingerPerFret: {
      name: 'Um dedo por casa',
      meaning:
        'Indicador, médio, anelar e mindinho apertam quatro casas seguidas, em cada corda. Ensina a cada dedo o seu lugar.',
    },
    pairs: {
      name: 'Duplas de dedos',
      meaning:
        'Dois dedos se revezam na mesma corda, em todas as combinações. O anelar e o mindinho são os mais difíceis, e os que mais ganham.',
    },
    twoPerString: {
      name: 'Duas notas por corda',
      meaning:
        'Sobe e desce o braço trocando de corda a cada duas notas. Na afinação padrão, é a escala pentatônica menor de Lá, usada em muitos solos.',
    },
    spider: {
      name: 'Aranha',
      meaning:
        'Os dedos andam por duas cordas ao mesmo tempo, como as pernas de uma aranha. É o mais difícil: comece bem devagar.',
    },
  },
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
  },
};

export const messages: Record<Locale, Messages> = { 'pt-BR': ptBR, en };

/** Each language is listed under its own name, so a Player can always find theirs. */
export const localeNames: Record<Locale, string> = { 'pt-BR': 'Português', en: 'English' };
