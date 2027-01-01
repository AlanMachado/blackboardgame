import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';

type Props = {
  label: string;
  /** The edge of the screen it belongs to. */
  side: 'top' | 'bottom';
  children: ReactNode;
};

/** How long the Menu stays after the mouse leaves it, in milliseconds. */
const grace = 1000;

/**
 * A bar of controls over one edge of the screen. It is hidden until the mouse, a finger or the
 * keyboard reaches that edge, and stays while it or one of its panels is in use.
 */
export function Menu({ label, side, children }: Props) {
  const [open, setOpen] = useState(false);
  const Bar = side === 'top' ? 'header' : 'footer';
  const root = useRef<HTMLElement>(null);
  const edge = useRef<HTMLButtonElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const timer = useRef(0);
  /** Focus keeps the Menu open only for the keyboard, not when a click left it there. */
  const withKeys = useRef(false);
  /** Followed here because Safari can leave :hover behind when a panel closes under the mouse. */
  const pointerInside = useRef(false);

  const show = useCallback(() => {
    clearTimeout(timer.current);
    setOpen(true);
  }, []);

  const hide = useCallback(() => {
    clearTimeout(timer.current);
    setOpen(false);
  }, []);

  const hideSoon = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const inUse =
        pointerInside.current ||
        root.current?.querySelector(':popover-open') ||
        (withKeys.current && root.current?.contains(document.activeElement));
      if (!inUse) setOpen(false);
    }, grace);
  }, []);

  useEffect(() => {
    const element = root.current!;
    // These events do not bubble, so they are caught on the way down.
    const followPanel = (event: Event) =>
      (event as ToggleEvent).newState === 'open' ? show() : hideSoon();
    const press = (event: PointerEvent) => {
      withKeys.current = false;
      pointerInside.current = element.contains(event.target as Node);
      if (!pointerInside.current) hide();
    };
    const useKeys = () => {
      withKeys.current = true;
    };
    const move = (event: PointerEvent) => {
      // A finger has to tap, and a drag that started on the guitar goes on undisturbed.
      if (event.pointerType === 'touch' || event.buttons !== 0) return;
      const wasInUse = withKeys.current || pointerInside.current;
      withKeys.current = false;
      pointerInside.current = element.contains(event.target as Node);
      if (pointerInside.current) show();
      else if (wasInUse) hideSoon();
    };
    element.addEventListener('toggle', followPanel, true);
    document.addEventListener('keydown', useKeys, true);
    document.addEventListener('pointermove', move, true);
    document.addEventListener('pointerdown', press, true);
    // Panels open below the bar, which takes more rows on smaller screens.
    const observer = new ResizeObserver(() =>
      element.style.setProperty('--menu-height', `${bar.current!.offsetHeight}px`),
    );
    observer.observe(bar.current!);
    return () => {
      clearTimeout(timer.current);
      element.removeEventListener('toggle', followPanel, true);
      document.removeEventListener('keydown', useKeys, true);
      document.removeEventListener('pointermove', move, true);
      document.removeEventListener('pointerdown', press, true);
      observer.disconnect();
    };
  }, [show, hide, hideSoon]);

  return (
    <Bar
      ref={root}
      className="menu"
      data-side={side}
      data-open={open}
      onPointerLeave={(event) => {
        // Also when the mouse leaves the window, where it cannot be followed.
        if (event.pointerType === 'touch') return;
        pointerInside.current = false;
        hideSoon();
      }}
      onBlur={() => {
        if (withKeys.current) hideSoon();
      }}
      onKeyDown={(event) => {
        // The first Escape closes the panel that is open.
        if (event.key !== 'Escape' || root.current!.querySelector(':popover-open')) return;
        (document.activeElement as HTMLElement | null)?.blur();
        hide();
      }}
    >
      <button
        ref={edge}
        type="button"
        className="menu-edge"
        aria-expanded={open}
        onFocus={() => {
          if (edge.current!.matches(':focus-visible')) show();
        }}
        onClick={show}
      >
        <span className="menu-handle">
          {label}
          <svg viewBox="0 0 12 8" aria-hidden="true">
            <path d="M1.5 1.5 6 6l4.5-4.5" />
          </svg>
        </span>
      </button>
      <div ref={bar} className="menu-bar">
        {children}
      </div>
    </Bar>
  );
}
