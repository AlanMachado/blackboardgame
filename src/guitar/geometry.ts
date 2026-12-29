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
