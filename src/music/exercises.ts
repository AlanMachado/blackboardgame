import type { Position, StringNumber } from '../guitar/geometry';

/** The fretting hand's fingers, numbered as guitarists do: 1 is the index finger, 4 the little one. */
export type FrettingFinger = 1 | 2 | 3 | 4;

export type Stroke = 'down' | 'up';

export type ExerciseStep = {
  position: Position;
  /** Left out for an open string. */
  finger?: FrettingFinger;
  stroke: Stroke;
};

/** Frets get narrower towards the body, so a beginner's fingers reach four in a row from here. */
const firstFret = 5;

const upwards: readonly StringNumber[] = [6, 5, 4, 3, 2, 1];
const fingers: readonly FrettingFinger[] = [1, 2, 3, 4];

type Touch = readonly [string: StringNumber, finger?: FrettingFinger];

const oneWay = (touches: readonly Touch[]) => touches.slice(1, -1).reverse();

const fromLowToHigh = upwards.flatMap((string): Touch[] => [
  [string, 1],
  // The two thinnest strings of the minor pentatonic need the little finger too.
  [string, string === 6 || string <= 2 ? 4 : 3],
]);

/** Each finger keeps to one fret, and the pick goes down and up in turns. */
const touches = {
  crossing: [
    ...upwards.map((string): Touch => [string]),
    ...oneWay(upwards.map((string): Touch => [string])),
  ],
  oneFingerPerFret: upwards.flatMap((string) => fingers.map((finger): Touch => [string, finger])),
  pairs: (
    [
      [1, 2],
      [1, 3],
      [1, 4],
      [2, 3],
      [2, 4],
      [3, 4],
    ] as const
  ).flatMap(([first, second]): Touch[] => [
    [3, first],
    [3, second],
    [3, first],
    [3, second],
  ]),
  twoPerString: [...fromLowToHigh, ...oneWay(fromLowToHigh)],
  spider: upwards
    .slice(0, -1)
    .flatMap((string): Touch[] => {
      const next = (string - 1) as StringNumber;
      return [
        [string, 1],
        [next, 2],
        [string, 3],
        [next, 4],
      ];
    }),
} satisfies Record<string, readonly Touch[]>;

export type ExerciseId = keyof typeof touches;

/** From the easiest to the hardest. */
export const exerciseIds = Object.keys(touches) as ExerciseId[];

/** What to play, in order. At the end it starts over. */
export const stepsOf = (id: ExerciseId): ExerciseStep[] =>
  touches[id].map(([string, finger]: Touch, index) => ({
    position: { string, fret: finger ? firstFret + finger - 1 : 0 },
    ...(finger && { finger }),
    stroke: index % 2 === 0 ? 'down' : 'up',
  }));

/** In beats per minute, with one Note on each beat. */
export const slowest = 40;
export const fastest = 200;
export const paceStep = 5;
export const firstPace = 60;
