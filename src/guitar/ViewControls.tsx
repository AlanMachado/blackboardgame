import { useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { ChoiceGroup } from '../ChoiceGroup';
import { Explanation } from '../Explanation';
import type { Messages } from '../i18n/messages';
import type { Point } from './geometry';
import { bodyOutline, headstockOutline } from './outlines';
import { regionOf, regions } from './regions';
import { frame, guitarPointAt, maxZoom, moveBy, settle, wholeGuitar, zoomAt, type View } from './view';

const buttonStep = 1.5;
const viewBox = `${frame.x} ${frame.y} ${frame.width} ${frame.height}`;

type Props = {
  text: Messages;
  view: View;
  /** How tall the visible part is compared with its width. */
  visibleRatio: number;
  changeView: (change: (view: View) => View) => void;
};

/** Zoom buttons, shortcuts to each Region, and a small guitar that shows and moves the visible part. */
export function ViewControls({ text, view, visibleRatio, changeView }: Props) {
  const grabbedAt = useRef<Point | undefined>(undefined);

  const width = frame.width / view.zoom;
  const height = Math.min(frame.height, width * visibleRatio);
  const left = view.x - width / 2;
  const top = Math.min(
    frame.y + frame.height - height,
    Math.max(frame.y, view.y - height / 2),
  );

  const pointOn = (event: PointerEvent<SVGSVGElement>) =>
    guitarPointAt(wholeGuitar, event.currentTarget.getBoundingClientRect(), {
      x: event.clientX,
      y: event.clientY,
    });

  const grab = (event: PointerEvent<SVGSVGElement>) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = pointOn(event);
    const inside =
      point.x >= left && point.x <= left + width && point.y >= top && point.y <= top + height;
    grabbedAt.current = inside ? { x: point.x - view.x, y: point.y - view.y } : { x: 0, y: 0 };
    drag(event);
  };

  const drag = (event: PointerEvent<SVGSVGElement>) => {
    const grabbed = grabbedAt.current;
    if (!grabbed) return;
    const point = pointOn(event);
    changeView((latest) =>
      settle({ ...latest, x: point.x - grabbed.x, y: point.y - grabbed.y }),
    );
  };

  const release = () => {
    grabbedAt.current = undefined;
  };

  const moveWithKeys = (event: KeyboardEvent) => {
    const direction = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }[event.key];
    if (!direction) return;
    event.preventDefault();
    const step = width / 8;
    changeView((latest) => moveBy(latest, direction[0]! * step, direction[1]! * step));
  };

  const room = frame.width - width;

  return (
    <div className="view-controls">
      <div className="zoom-controls">
        <button
          type="button"
          aria-label={text.zoomOut}
          title={text.zoomOut}
          disabled={view.zoom <= 1}
          onClick={() => changeView((latest) => zoomAt(latest, latest, 1 / buttonStep))}
        >
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M4 10H16" />
          </svg>
        </button>
        <svg
          className="overview"
          viewBox={viewBox}
          role="slider"
          tabIndex={0}
          aria-label={text.visiblePart}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={room > 0 ? Math.round(((left - frame.x) / room) * 100) : 0}
          onPointerDown={grab}
          onPointerMove={drag}
          onPointerUp={release}
          onPointerCancel={release}
          onKeyDown={moveWithKeys}
        >
          <rect className="overview-space" {...frame} />
          <path d={headstockOutline} />
          <rect x={0} y={-24} width={460} height={48} />
          <path d={bodyOutline} />
          <rect
            className="overview-visible"
            x={left}
            y={top}
            width={width}
            height={height}
            rx={14}
          />
        </svg>
        <button
          type="button"
          aria-label={text.zoomIn}
          title={text.zoomIn}
          disabled={view.zoom >= maxZoom}
          onClick={() => changeView((latest) => zoomAt(latest, latest, buttonStep))}
        >
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M4 10H16M10 4V16" />
          </svg>
        </button>
      </div>
      <div className="with-explanation">
        <ChoiceGroup
          label={text.region}
          options={regions.map(({ id }) => ({ value: id, label: text.regions[id] }))}
          value={regionOf(view)}
          onChange={(chosen) => changeView(() => regions.find(({ id }) => id === chosen)!.view)}
        />
        <Explanation text={text} entries={[text.terms.fret, text.terms.openString, text.terms.pickup]} opens="above" />
      </div>
    </div>
  );
}
