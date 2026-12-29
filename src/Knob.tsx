import { useId, useRef, type PointerEvent } from 'react';

/** How far to drag, in pixels, to turn a knob all the way. */
const fullTurn = 160;
const degreesEachWay = 135;

type Props = {
  label: string;
  /** From 0 to 1. */
  value: number;
  onChange: (value: number) => void;
};

/** Turns by dragging up or right, or with the arrow keys. */
export function Knob({ label, value, onChange }: Props) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const drag = useRef<{ x: number; y: number; value: number } | undefined>(undefined);

  const grab = (event: PointerEvent) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    input.current?.focus({ preventScroll: true });
    drag.current = { x: event.clientX, y: event.clientY, value };
  };

  const turn = (event: PointerEvent) => {
    const start = drag.current;
    if (!start) return;
    const moved = event.clientX - start.x + (start.y - event.clientY);
    const next = Math.min(1, Math.max(0, start.value + moved / fullTurn));
    onChange(Math.round(next * 100) / 100);
  };

  const release = () => {
    drag.current = undefined;
  };

  return (
    <div className="control">
      <div
        className="control-knob"
        onPointerDown={grab}
        onPointerMove={turn}
        onPointerUp={release}
        onPointerCancel={release}
      >
        <input
          ref={input}
          id={id}
          type="range"
          min={0}
          max={100}
          value={Math.round(value * 100)}
          onChange={(event) => onChange(Number(event.target.value) / 100)}
        />
        <svg viewBox="-32 -32 64 64" aria-hidden="true">
          {[-135, -90, -45, 0, 45, 90, 135].map((angle) => (
            <path key={angle} className="control-tick" d="M0 -31 V-27" transform={`rotate(${angle})`} />
          ))}
          <circle className="control-edge" r={23} />
          <circle className="control-top" r={17} />
          <path
            className="control-pointer"
            d="M0 -22 V-9"
            transform={`rotate(${(value * 2 - 1) * degreesEachWay})`}
          />
        </svg>
      </div>
      <label htmlFor={id}>{label}</label>
    </div>
  );
}
