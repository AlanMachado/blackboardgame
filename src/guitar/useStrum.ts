import { useRef, type PointerEvent } from 'react';
import { crossedPositions, isPlayable, positionAt, type Point, type Position, type StringNumber } from './geometry';

type Drag = {
  from: Point;
  /** Sounded by the press itself, so moving over it right away must not sound it twice. */
  pressed: StringNumber | undefined;
};

const pointOnGuitar = (event: PointerEvent<SVGSVGElement>): Point | undefined => {
  const toGuitar = event.currentTarget.getScreenCTM()?.inverse();
  return toGuitar && new DOMPoint(event.clientX, event.clientY).matrixTransform(toGuitar);
};

/**
 * Lets the Player press a Position, or drag across the strings to Strum them.
 * A drag may start beside the strings, and each finger on a touch screen has its own.
 */
export function useStrum(onPlay: ((position: Position) => void) | undefined) {
  const drags = useRef(new Map<number, Drag>());

  const end = (event: PointerEvent<SVGSVGElement>) => {
    drags.current.delete(event.pointerId);
  };

  return {
    onPointerDown: (event: PointerEvent<SVGSVGElement>) => {
      const from = pointOnGuitar(event);
      if (event.button !== 0 || !from) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      const position = isPlayable(from) ? positionAt(from.x, from.y) : undefined;
      drags.current.set(event.pointerId, { from, pressed: position?.string });
      if (position) onPlay?.(position);
    },

    onPointerMove: (event: PointerEvent<SVGSVGElement>) => {
      const drag = drags.current.get(event.pointerId);
      const to = pointOnGuitar(event);
      if (!drag || !to) return;
      for (const position of crossedPositions(drag.from, to)) {
        if (position.string !== drag.pressed) onPlay?.(position);
        drag.pressed = undefined;
      }
      drag.from = to;
    },

    onPointerUp: end,
    onPointerCancel: end,
  };
}
