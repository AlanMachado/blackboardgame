import type { StringNumber } from './geometry';

/** The outer shapes of the Virtual Guitar, as SVG paths in millimetres. */
export const bodyOutline =
  'M470 -29 C462 -58 446 -74 418 -88 C398 -99 402 -126 428 -134 C478 -149 520 -122 566 -116 ' +
  'C622 -109 646 -164 716 -168 C790 -171 830 -104 830 -14 C830 78 796 162 708 168 ' +
  'C636 173 612 120 552 119 C500 118 456 166 388 152 C348 143 340 108 370 96 C408 82 436 60 442 29 Z';

export const headstockOutline =
  'M4 -21.5 C-10 -22 -14 -38 -30 -39 L-140 -45 C-160 -46 -160 -30 -172 -22 C-184 -13 -178 -2 -168 4 ' +
  'C-156 12 -160 46 -140 45 L-30 39 C-14 38 -10 22 4 21.5 Z';

/** Where each string ends on the headstock. */
export const tuningPosts: Record<StringNumber, { x: number; y: number }> = {
  1: { x: -42, y: -25 },
  2: { x: -82, y: -25 },
  3: { x: -122, y: -25 },
  4: { x: -122, y: 25 },
  5: { x: -82, y: 25 },
  6: { x: -42, y: 25 },
};
