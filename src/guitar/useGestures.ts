import { useEffect, useRef, type PointerEvent, type RefObject } from 'react';
import {
  crossedPositions,
  isBesideStrings,
  isPlayable,
  positionAt,
  type Point,
  type Position,
} from './geometry';
import { guitarPointAt, moveBy, pixelsPerMillimetre, zoomAt, type View } from './view';

type Gesture =
  /** `pressed` was sounded by the press itself, so moving over it must not sound it twice. */
  | { kind: 'strum'; from: Point; pressed: Position | undefined; startedAt: number }
  | { kind: 'move' }
  | { kind: 'pinch' }
  /** One finger is left after a pinch. It does nothing until it is lifted. */
  | { kind: 'over' };

type Options = {
  svg: RefObject<SVGSVGElement | null>;
  view: View;
  changeView: (change: (view: View) => View) => void;
  onPlay: ((position: Position) => void) | undefined;
  onTakeBack: (position: Position) => void;
};

/** A second finger this soon after the first means the Player was starting a pinch. */
const pinchStartsWithin = 200;

const pixelsPerLine = 16;

const screenPoint = (event: { clientX: number; clientY: number }): Point => ({
  x: event.clientX,
  y: event.clientY,
});

const middle = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** Safari reports a trackpad pinch with its own events, which TypeScript does not know. */
type SafariGestureEvent = UIEvent & { clientX: number; clientY: number; scale: number };

/**
 * Tells playing apart from moving the view:
 * - Pressing a string plays it, and dragging from on or beside the strings Strums.
 * - While zoomed in, dragging from anywhere else on the guitar moves the view.
 * - Two fingers always move and zoom the view, and the wheel zooms.
 */
export function useGestures({ svg, view, changeView, onPlay, onTakeBack }: Options) {
  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef<Gesture | undefined>(undefined);

  const pointOnGuitar = (event: PointerEvent<SVGSVGElement>) =>
    guitarPointAt(view, event.currentTarget.getBoundingClientRect(), screenPoint(event));

  useEffect(() => {
    const element = svg.current;
    if (!element) return;

    const zoomOnScreen = (event: { clientX: number; clientY: number }, factor: number) => {
      const box = element.getBoundingClientRect();
      changeView((current) =>
        zoomAt(current, guitarPointAt(current, box, screenPoint(event)), factor),
      );
    };

    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? pixelsPerLine : 1;
      const x = event.deltaX * unit;
      const y = event.deltaY * unit;
      const sideways = event.shiftKey ? x || y : Math.abs(x) > Math.abs(y) ? x : 0;
      if (sideways && !event.ctrlKey) {
        const box = element.getBoundingClientRect();
        changeView((current) => moveBy(current, sideways / pixelsPerMillimetre(current, box), 0));
        return;
      }
      // Browsers report a trackpad pinch as a wheel with Ctrl held, in much smaller steps.
      const speed = event.ctrlKey ? 0.01 : 0.002;
      const step = Math.min(120, Math.max(-120, y)) * speed;
      zoomOnScreen(event, Math.exp(-Math.min(0.5, Math.max(-0.5, step))));
    };

    let lastScale = 1;
    const onGestureStart = (event: Event) => {
      event.preventDefault();
      lastScale = 1;
    };
    const onGestureChange = (event: Event) => {
      event.preventDefault();
      // On an iPhone or iPad the fingers are already followed as pointers.
      if (pointers.current.size > 0) return;
      const { scale, clientX, clientY } = event as SafariGestureEvent;
      zoomOnScreen({ clientX, clientY }, scale / lastScale);
      lastScale = scale;
    };

    // React cannot cancel wheel events, and without that the page itself would zoom.
    element.addEventListener('wheel', onWheel, { passive: false });
    element.addEventListener('gesturestart', onGestureStart);
    element.addEventListener('gesturechange', onGestureChange);
    return () => {
      element.removeEventListener('wheel', onWheel);
      element.removeEventListener('gesturestart', onGestureStart);
      element.removeEventListener('gesturechange', onGestureChange);
    };
  }, [svg, changeView]);

  const startPinch = (event: PointerEvent<SVGSVGElement>) => {
    const before = gesture.current;
    if (before?.kind === 'strum' && before.pressed) {
      if (event.timeStamp - before.startedAt < pinchStartsWithin) onTakeBack(before.pressed);
    }
    gesture.current = { kind: 'pinch' };
  };

  const startOneFinger = (event: PointerEvent<SVGSVGElement>) => {
    const from = pointOnGuitar(event);
    if (view.zoom > 1 && !isBesideStrings(from)) {
      gesture.current = { kind: 'move' };
      return;
    }
    const pressed = isPlayable(from) ? positionAt(from.x, from.y) : undefined;
    gesture.current = { kind: 'strum', from, pressed, startedAt: event.timeStamp };
    if (pressed) onPlay?.(pressed);
  };

  const strumTo = (strum: Extract<Gesture, { kind: 'strum' }>, to: Point) => {
    for (const position of crossedPositions(strum.from, to)) {
      if (position.string !== strum.pressed?.string) onPlay?.(position);
      strum.pressed = undefined;
    }
    strum.from = to;
  };

  const end = (event: PointerEvent<SVGSVGElement>) => {
    if (!pointers.current.delete(event.pointerId)) return;
    gesture.current = pointers.current.size > 0 ? { kind: 'over' } : undefined;
  };

  return {
    onPointerDown: (event: PointerEvent<SVGSVGElement>) => {
      if (event.button !== 0 || pointers.current.size === 2) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      pointers.current.set(event.pointerId, screenPoint(event));
      if (pointers.current.size === 2) startPinch(event);
      else startOneFinger(event);
    },

    onPointerMove: (event: PointerEvent<SVGSVGElement>) => {
      const before = pointers.current.get(event.pointerId);
      const current = gesture.current;
      if (!before || !current) return;
      const after = screenPoint(event);
      const box = event.currentTarget.getBoundingClientRect();

      if (current.kind === 'strum') strumTo(current, pointOnGuitar(event));

      if (current.kind === 'move') {
        changeView((latest) => {
          const scale = pixelsPerMillimetre(latest, box);
          return moveBy(latest, (before.x - after.x) / scale, (before.y - after.y) / scale);
        });
      }

      if (current.kind === 'pinch') {
        const other = [...pointers.current].find(([id]) => id !== event.pointerId)![1];
        const from = middle(before, other);
        const to = middle(after, other);
        const factor = distance(after, other) / Math.max(1, distance(before, other));
        changeView((latest) => {
          const zoomed = zoomAt(latest, guitarPointAt(latest, box, from), factor);
          const scale = pixelsPerMillimetre(zoomed, box);
          return moveBy(zoomed, (from.x - to.x) / scale, (from.y - to.y) / scale);
        });
      }

      pointers.current.set(event.pointerId, after);
    },

    onPointerUp: end,
    onPointerCancel: end,
  };
}
