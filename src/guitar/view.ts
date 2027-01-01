import type { Point } from './geometry';

/**
 * The space around the Fretboard, in the same millimetres as its geometry. The headstock and the
 * body continue past it, so the Fretboard can fill the width of the screen.
 */
export const frame = { x: -32, y: -100, width: 521, height: 200 };

export const maxZoom = 4;

/** What part of the guitar is shown: the middle of it, and how many times it is enlarged. */
export type View = { zoom: number; x: number; y: number };

type Box = { left: number; top: number; width: number; height: number };

export const wholeFretboard: View = {
  zoom: 1,
  x: frame.x + frame.width / 2,
  y: frame.y + frame.height / 2,
};

const between = (low: number, value: number, high: number) => Math.min(high, Math.max(low, value));

/** Keeps the zoom within limits and the view inside the frame, so the Fretboard cannot get lost. */
export function settle({ zoom, x, y }: View): View {
  const settled = between(1, zoom, maxZoom);
  const halfWidth = frame.width / settled / 2;
  const halfHeight = frame.height / settled / 2;
  return {
    zoom: settled,
    x: between(frame.x + halfWidth, x, frame.x + frame.width - halfWidth),
    y: between(frame.y + halfHeight, y, frame.y + frame.height - halfHeight),
  };
}

/** Enlarges or shrinks while the given point of the guitar stays where it is on screen. */
export function zoomAt(view: View, point: Point, factor: number): View {
  const zoom = between(1, view.zoom * factor, maxZoom);
  const change = view.zoom / zoom;
  return settle({
    zoom,
    x: point.x - (point.x - view.x) * change,
    y: point.y - (point.y - view.y) * change,
  });
}

export const moveBy = (view: View, x: number, y: number): View =>
  settle({ ...view, x: view.x + x, y: view.y + y });

export const viewBoxOf = ({ zoom, x, y }: View) => {
  const width = frame.width / zoom;
  const height = frame.height / zoom;
  return `${x - width / 2} ${y - height / 2} ${width} ${height}`;
};

/** Screen pixels per millimetre when the view is drawn in this box. */
export const pixelsPerMillimetre = ({ zoom }: View, box: Pick<Box, 'width' | 'height'>) =>
  zoom * Math.min(box.width / frame.width, box.height / frame.height);

export function guitarPointAt(view: View, box: Box, screen: Point): Point {
  const scale = pixelsPerMillimetre(view, box);
  return {
    x: view.x + (screen.x - box.left - box.width / 2) / scale,
    y: view.y + (screen.y - box.top - box.height / 2) / scale,
  };
}
