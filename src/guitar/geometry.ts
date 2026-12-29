/**
 * Where things sit on the Virtual Guitar, in millimetres.
 * x runs from the nut (0) towards the body; y is 0 on the centre line.
 */
export const fretCount = 22;
export const scaleLength = 648;

/** Strings are numbered as guitarists do: 1 is the thinnest, 6 the thickest. */
export const stringNumbers = [1, 2, 3, 4, 5, 6] as const;
export type StringNumber = (typeof stringNumbers)[number];

export const fretNumbers = Array.from({ length: fretCount }, (_, index) => index + 1);

/** One string at one fret. Fret 0 is the open string. */
export type Position = { string: StringNumber; fret: number };

export type Point = { x: number; y: number };

const nutStringSpacing = 7;
const bridgeStringSpacing = 10.4;

/** Each fret shortens the sounding string by one semitone. Fret 0 is the nut. */
export const fretX = (fret: number) => scaleLength * (1 - 2 ** (-fret / 12));

export const fretboardEnd = fretX(fretCount) + 9;

const nutHalfWidth = 21.5;
const endHalfWidth = 28.5;

/** Half the Fretboard's width at x; the neck widens towards the body. */
export const fretboardHalfWidth = (x: number) =>
  nutHalfWidth + ((endHalfWidth - nutHalfWidth) * x) / fretboardEnd;

/** The strings fan out from the nut to the bridge. String 1 is at the top. */
export const stringY = (string: StringNumber, x: number) => {
  const spacing = nutStringSpacing + ((bridgeStringSpacing - nutStringSpacing) * x) / scaleLength;
  return (string - 3.5) * spacing;
};

/** The middle of the space where a finger presses the string for this fret. */
export const betweenFrets = (fret: number) => (fretX(fret - 1) + fretX(fret)) / 2;

const openMarkX = -13;

export const positionCentre = ({ string, fret }: Position) => {
  const x = fret === 0 ? openMarkX : betweenFrets(fret);
  return { x, y: stringY(string, Math.max(x, 0)) };
};

/** Where strings can be played: from just behind the nut to the bridge. */
const playableStart = -24;
const playableEnd = scaleLength - 14;
const reachBeyondOuterStrings = 6;

/** How far from the strings a Strum may start. */
const strumStartsWithin = 26;

const outlineAroundStrings = (reach: number) => {
  const edge = (string: StringNumber, x: number) =>
    stringY(string, x) + Math.sign(string - 3.5) * reach;
  return (
    `M${playableStart} ${edge(1, playableStart)} L${playableEnd} ${edge(1, playableEnd)} ` +
    `V${edge(6, playableEnd)} L${playableStart} ${edge(6, playableStart)} Z`
  );
};

const isAroundStrings = ({ x, y }: Point, reach: number) =>
  x >= playableStart &&
  x <= playableEnd &&
  y >= stringY(1, x) - reach &&
  y <= stringY(6, x) + reach;

export const playableOutline = outlineAroundStrings(reachBeyondOuterStrings);
export const besideStringsOutline = outlineAroundStrings(strumStartsWithin);

export const isPlayable = (point: Point) => isAroundStrings(point, reachBeyondOuterStrings);
export const isBesideStrings = (point: Point) => isAroundStrings(point, strumStartsWithin);

/**
 * The Position a Player means by pointing here, taking the nearest string.
 * Behind the nut, or over the body past the last fret, no fret is pressed, so the string is open.
 */
export function positionAt(x: number, y: number): Position {
  const nearest = stringNumbers.reduce((best, string) =>
    Math.abs(stringY(string, x) - y) < Math.abs(stringY(best, x) - y) ? string : best,
  );
  if (x <= 0 || x > fretboardEnd) return { string: nearest, fret: 0 };
  return { string: nearest, fret: fretNumbers.find((fret) => x <= fretX(fret)) ?? fretCount };
}

/**
 * The Positions met when moving in a straight line, in the order they are crossed.
 * Checking the whole line means a fast drag cannot jump over a string.
 */
export function crossedPositions(from: Point, to: Point): Position[] {
  return stringNumbers
    .flatMap((string) => {
      const before = from.y - stringY(string, from.x);
      const after = to.y - stringY(string, to.x);
      if (before < 0 === after < 0) return [];
      const progress = before / (before - after);
      const x = from.x + progress * (to.x - from.x);
      if (x < playableStart || x > playableEnd) return [];
      return [{ progress, position: { string, fret: positionAt(x, stringY(string, x)).fret } }];
    })
    .sort((a, b) => a.progress - b.progress)
    .map(({ position }) => position);
}
