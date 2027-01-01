import { memo } from 'react';
import {
  betweenFrets,
  fretboardEnd,
  fretboardHalfWidth,
  fretNumbers,
  fretX,
  scaleLength,
  stringNumbers,
  stringY,
  type StringNumber,
} from './geometry';
import { bodyOutline, headstockOutline, pickguardOutline, tuningPosts } from './outlines';
import bodyPaint from './paint/body.webp';
import fretboardPaint from './paint/fretboard.webp';
import headstockPaint from './paint/headstock.webp';
import shadowPaint from './paint/shadow.webp';

/** Drawn a little thicker than real strings so the thin ones survive on a phone. */
export const stringThickness: Record<StringNumber, number> = {
  1: 1,
  2: 1.15,
  3: 1.35,
  4: 1.65,
  5: 2,
  6: 2.4,
};

const isWound = (string: StringNumber) => string >= 4;

const singleInlays = [3, 5, 7, 9, 15, 17, 19, 21];

const saddleX = scaleLength;

const pickups = { neck: 507, bridge: 606, halfWidth: 17, halfHeight: 42 };

const nut = fretboardHalfWidth(0);
const end = fretboardHalfWidth(fretboardEnd);
const fretboardOutline = `M0 ${-nut} L${fretboardEnd - 6} ${-end} Q${fretboardEnd - 1} ${-end} ${fretboardEnd - 0.6} ${-end + 7} Q${fretboardEnd + 0.6} 0 ${fretboardEnd - 0.6} ${end - 7} Q${fretboardEnd - 1} ${end} ${fretboardEnd - 6} ${end} L0 ${nut} Z`;

type Stops = readonly (readonly [offset: number, colour: string])[];

/** Polished metal reflects a bright room above and a dark floor below, with a hard line between. */
const chrome: Stops = [
  [0, '#8d969c'],
  [0.08, '#fbfdfd'],
  [0.34, '#cfd6da'],
  [0.5, '#98a2a9'],
  [0.54, '#454d54'],
  [0.68, '#7d878e'],
  [0.9, '#dde3e6'],
  [1, '#6a737a'],
];

const stopsOf = (stops: Stops) =>
  stops.map(([offset, colour]) => <stop key={offset} offset={offset} stopColor={colour} />);

function Materials() {
  return (
    <defs>
      <linearGradient id="chrome" x2="0" y2="1">
        {stopsOf(chrome)}
      </linearGradient>
      <linearGradient id="chrome-rod" x2="1" y2="0">
        {stopsOf(chrome)}
      </linearGradient>
      <linearGradient id="brushed-steel" x2="1" y2="1">
        {stopsOf([
          [0, '#eef1f2'],
          [0.3, '#bcc4c9'],
          [0.48, '#e3e8ea'],
          [0.7, '#a3acb2'],
          [1, '#c9d0d4'],
        ])}
      </linearGradient>
      <radialGradient id="steel-dome" cx="0.36" cy="0.3" r="0.8">
        {stopsOf([
          [0, '#ffffff'],
          [0.25, '#dfe4e7'],
          [0.6, '#8b959c'],
          [0.85, '#4d565d'],
          [1, '#a5aeb4'],
        ])}
      </radialGradient>
      <linearGradient id="fret-wire" x2="1" y2="0">
        {stopsOf([
          [0, '#6f6a60'],
          [0.25, '#cfcabd'],
          [0.45, '#fffdf4'],
          [0.65, '#b3ad9f'],
          [1, '#57524a'],
        ])}
      </linearGradient>
      <radialGradient id="pearl" cx="0.38" cy="0.32" r="0.85">
        {stopsOf([
          [0, '#ffffff'],
          [0.35, '#eef3ea'],
          [0.6, '#d9dfe6'],
          [0.8, '#efe3da'],
          [1, '#b6b1a4'],
        ])}
      </radialGradient>
      <linearGradient id="bone" x2="1" y2="0">
        {stopsOf([
          [0, '#b9ab87'],
          [0.3, '#fbf4e0'],
          [0.7, '#efe3c3'],
          [1, '#a3946f'],
        ])}
      </linearGradient>
      <linearGradient id="tuner-button" x2="0" y2="1">
        {stopsOf([
          [0, '#fffdf3'],
          [0.35, '#f3e8cb'],
          [0.75, '#cdbb8d'],
          [1, '#8f7d55'],
        ])}
      </linearGradient>
      <linearGradient id="pickup-cover" x2="1" y2="1">
        {stopsOf([
          [0, '#4b4d54'],
          [0.16, '#26272c'],
          [0.5, '#17181c'],
          [1, '#08090b'],
        ])}
      </linearGradient>
      <radialGradient id="knob-skirt" cx="0.36" cy="0.3" r="0.85">
        {stopsOf([
          [0, '#fff8e2'],
          [0.45, '#e6d5a9'],
          [0.8, '#a98f5c'],
          [1, '#5f4c2a'],
        ])}
      </radialGradient>
      <linearGradient id="knob-cap" x2="0.7" y2="1">
        {stopsOf([
          [0, '#fffbee'],
          [0.5, '#f1e5c4'],
          [1, '#c7b27d'],
        ])}
      </linearGradient>
      <clipPath id="body-shape">
        <path d={bodyOutline} />
      </clipPath>
      <clipPath id="headstock-shape">
        <path d={headstockOutline} />
      </clipPath>
      <clipPath id="fretboard-shape">
        <path d={fretboardOutline} />
      </clipPath>
    </defs>
  );
}

function Screw({ x, y, r = 2.4, turn = 30 }: { x: number; y: number; r?: number; turn?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <circle className="sunk" r={r + 0.35} />
      <circle r={r} fill="url(#steel-dome)" transform={`rotate(${-turn})`} />
      <path className="slot" d={`M${-r * 0.55} 0H${r * 0.55}M0 ${-r * 0.55}V${r * 0.55}`} strokeWidth={r * 0.26} />
    </g>
  );
}

function Headstock() {
  return (
    <g>
      {stringNumbers.map((string) => {
        const { x, y } = tuningPosts[string];
        const side = Math.sign(y);
        return (
          <g key={string}>
            <rect x={x - 2} y={side * 49 - 9} width={4} height={18} fill="url(#chrome-rod)" />
            <rect x={x - 3.2} y={side * 52 - 1.5} width={6.4} height={3} rx={1} fill="url(#chrome-rod)" />
            <rect className="thin-edge" x={x - 9} y={side * 60 - 6} width={18} height={12} rx={5} fill="url(#tuner-button)" />
            <rect className="glint" x={x - 6} y={side * 60 - 4.4} width={11} height={1.7} rx={0.85} />
          </g>
        );
      })}
      <path className="wood-below pale" d={headstockOutline} />
      <image href={headstockPaint} x={-186} y={-50} width={194} height={100} clipPath="url(#headstock-shape)" />
      <path className="wood-edge" d={headstockOutline} />
      {stringNumbers.map((string) => {
        const { x, y } = tuningPosts[string];
        return (
          <g key={string} transform={`translate(${x} ${y})`}>
            <circle className="thin-edge" r={7.5} fill="url(#chrome)" />
            <circle r={5.7} fill="url(#brushed-steel)" />
            <circle className="thin-edge" r={3.5} fill="url(#steel-dome)" />
          </g>
        );
      })}
    </g>
  );
}

function Body() {
  return (
    <g>
      <rect x={826} y={-14} width={10} height={12} rx={3} fill="url(#chrome)" />
      <path className="wood-below" d={bodyOutline} />
      <image href={bodyPaint} x={336} y={-176} width={500} height={352} clipPath="url(#body-shape)" />
      <path className="wood-edge" d={bodyOutline} />
      <path className="pickguard-edge" d={pickguardOutline} />
      <Screw x={440} y={-110} turn={20} />
      <Screw x={566} y={-92} turn={65} />
      <Screw x={716} y={-142} turn={-15} />
      <Screw x={664} y={-64} turn={40} />
    </g>
  );
}

const ridges = Array.from({ length: 36 }, (_, index) => index * 10);

function Controls() {
  return (
    <g>
      <rect className="sunk" x={595} y={-88} width={26} height={5} rx={2.5} />
      <circle className="thin-edge" cx={615} cy={-85.5} r={5.5} fill="url(#knob-skirt)" />
      <circle className="glint" cx={613.3} cy={-87.4} r={1.3} />
      {[
        { x: 690, y: -108 },
        { x: 735, y: -122 },
      ].map(({ x, y }) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <circle className="thin-edge" r={14} fill="url(#knob-skirt)" />
          {ridges.map((turn) => (
            <path key={turn} className="knob-ridge" d="M0 -13.6V-10.4" transform={`rotate(${turn})`} />
          ))}
          <circle className="thin-edge" r={9.8} fill="url(#knob-cap)" />
          <path className="glint" d="M-6.6 -4.4A8 8 0 0 1 2 -7.7A10 10 0 0 0 -6.6 -4.4Z" />
          <path className="knob-mark" d="M0 -3V-9" />
        </g>
      ))}
      <g transform="translate(796 -78) rotate(62)">
        <rect className="thin-edge" x={-17} y={-9} width={34} height={18} rx={9} fill="url(#chrome)" />
        <circle className="thin-edge" r={6.4} fill="url(#brushed-steel)" />
        <circle className="hole" r={4.4} />
        <Screw x={-12} y={0} r={1.7} />
        <Screw x={12} y={0} r={1.7} turn={70} />
      </g>
    </g>
  );
}

function Pickup({ x }: { x: number }) {
  const { halfWidth, halfHeight } = pickups;
  return (
    <g data-part="pickup">
      <rect
        x={x - halfWidth}
        y={-halfHeight}
        width={halfWidth * 2}
        height={halfHeight * 2}
        rx={5}
        fill="url(#pickup-cover)"
      />
      <rect
        className="pickup-lip"
        x={x - halfWidth + 0.5}
        y={-halfHeight + 0.5}
        width={halfWidth * 2 - 1}
        height={halfHeight * 2 - 1}
        rx={4.5}
      />
      <rect className="pickup-gap" x={x - 0.35} y={-halfHeight + 5} width={0.7} height={halfHeight * 2 - 10} />
      {[-8, 8].map((offset) =>
        stringNumbers.map((string) => (
          <g key={`${offset} ${string}`} transform={`translate(${x + offset} ${stringY(string, x)})`}>
            <circle className="hole" r={2.9} />
            <circle r={2.5} fill="url(#steel-dome)" />
          </g>
        )),
      )}
    </g>
  );
}

function Bridge() {
  return (
    <g data-part="bridge">
      <rect className="thin-edge" x={saddleX - 12} y={-38} width={52} height={76} rx={4} fill="url(#brushed-steel)" />
      <rect className="bridge-lip" x={saddleX - 11.2} y={-37.2} width={50.4} height={74.4} rx={3.4} />
      {stringNumbers.map((string) => {
        const y = stringY(string, saddleX);
        return (
          <g key={string}>
            <rect className="cast" x={saddleX - 3} y={y - 3.4} width={27} height={9} rx={1.5} />
            {/* The spring and the screw that set how long the string is. */}
            <rect x={saddleX + 9} y={y - 1.5} width={14} height={3} fill="url(#chrome)" />
            <path className="spring" d={`M${saddleX + 9} ${y}H${saddleX + 23}`} />
            <rect className="thin-edge" x={saddleX - 4} y={y - 4.4} width={14} height={8.8} rx={1.3} fill="url(#chrome)" />
            <circle className="hole" cx={saddleX + 5.5} cy={y - 2.7} r={0.9} />
            <circle className="hole" cx={saddleX + 5.5} cy={y + 2.7} r={0.9} />
            <circle className="hole" cx={saddleX + 31} cy={y} r={2.6} />
          </g>
        );
      })}
      <Screw x={saddleX - 8} y={-33.5} r={2} turn={15} />
      <Screw x={saddleX - 8} y={33.5} r={2} turn={55} />
    </g>
  );
}

function Fretboard() {
  return (
    <g>
      <path className="fretboard" d={fretboardOutline} />
      <image
        href={fretboardPaint}
        x={0}
        y={-29}
        width={480}
        height={58}
        clipPath="url(#fretboard-shape)"
      />
      {singleInlays.map((fret) => (
        <circle key={fret} className="inlay" cx={betweenFrets(fret)} cy={0} r={3.6} />
      ))}
      {[-1, 1].map((side) => (
        <circle key={side} className="inlay" cx={betweenFrets(12)} cy={(side * (stringY(1, betweenFrets(12)) + stringY(2, betweenFrets(12)))) / 2} r={3.6} />
      ))}
      <path className="fretboard-edge" d={fretboardOutline} />
      {fretNumbers.map((fret) => {
        const x = fretX(fret);
        const half = fretboardHalfWidth(x);
        return (
          <g key={fret} data-fret={fret}>
            <rect className="cast" x={x - 0.6} y={-half + 0.6} width={2.9} height={half * 2 - 1.2} />
            <rect x={x - 1.1} y={-half} width={2.2} height={half * 2} rx={0.7} fill="url(#fret-wire)" />
          </g>
        );
      })}
      <rect className="cast" x={-1} y={-nut + 0.6} width={2.4} height={nut * 2 - 1.2} />
      <rect x={-4} y={-nut} width={4} height={nut * 2} rx={0.8} fill="url(#bone)" />
    </g>
  );
}

function GuitarString({ string }: { string: StringNumber }) {
  const post = tuningPosts[string];
  const bridge = { x: saddleX + 31, y: stringY(string, saddleX) };
  const path = `M${post.x} ${post.y} L-2 ${stringY(string, 0)} L${saddleX} ${bridge.y} H${bridge.x}`;
  const thickness = stringThickness[string];
  const wound = isWound(string);
  return (
    <g data-string={string} className={wound ? 'wound' : 'plain'}>
      {/* A hard shadow on the board inside a softer one. */}
      <path className="string-shadow" d={path} strokeWidth={thickness + 1.6} />
      <path className="string-shadow" d={path} strokeWidth={thickness} />
      <path className="string-edge" d={path} strokeWidth={thickness} />
      <path className="string" d={path} strokeWidth={thickness * 0.72} />
      {wound && <path className="string-winding" d={path} strokeWidth={thickness} />}
      <path
        className="string-glint"
        d={path}
        strokeWidth={thickness * 0.24}
        transform={`translate(0 ${-thickness * 0.16})`}
      />
    </g>
  );
}

/** Everything that never changes, kept apart so that zooming does not redraw it. */
export const Drawing = memo(function Drawing() {
  return (
    <>
      <Materials />
      <image href={shadowPaint} x={-192} y={-186} width={1036} height={372} />
      <Headstock />
      <Body />
      <Controls />
      <Pickup x={pickups.neck} />
      <Pickup x={pickups.bridge} />
      <Bridge />
      <Fretboard />
      {stringNumbers.map((string) => (
        <GuitarString key={string} string={string} />
      ))}
    </>
  );
});
