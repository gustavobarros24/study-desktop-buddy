import { SLIME_VIEW_BOX } from '@/slime/geometry';
import type { Emblem, EmblemPlacement } from '@shared/settings';
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
} from 'react';
import { cn } from '../ui/cn';
import {
  applyGesture,
  emblemBox,
  movePlacement,
  type Gesture,
  type Point,
} from './placementGestures';

const NUDGE = 2.5;
const LARGE_NUDGE = 10;
const ROTATE_GRIP_DISTANCE = 16;

const DIRECTIONS: Readonly<Record<string, Point>> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

const CORNERS = [
  { x: -1, y: -1, cursor: 'cursor-nwse-resize' },
  { x: 1, y: -1, cursor: 'cursor-nesw-resize' },
  { x: 1, y: 1, cursor: 'cursor-nwse-resize' },
  { x: -1, y: 1, cursor: 'cursor-nesw-resize' },
] as const;

interface ActiveGesture {
  readonly kind: Gesture;
  readonly start: Point;
  readonly placement: EmblemPlacement;
}

interface EmblemFrameProps {
  readonly emblem: Emblem;
  readonly label: string;
  readonly focusOnMount: boolean;
  readonly onPlace: (placement: EmblemPlacement) => void;
}

function pointIn(element: SVGGraphicsElement, event: PointerEvent): Point | null {
  const matrix = element.ownerSVGElement?.getScreenCTM();
  return matrix
    ? new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
    : null;
}

export function EmblemFrame({
  emblem,
  label,
  focusOnMount,
  onPlace,
}: EmblemFrameProps): ReactElement {
  const frame = useRef<SVGGElement>(null);
  const gesture = useRef<ActiveGesture | null>(null);
  const [active, setActive] = useState(false);
  const { placement } = emblem;
  const { width, height } = emblemBox(emblem);
  const box = { x: -width / 2, y: -height / 2, width, height };

  useEffect(() => {
    if (focusOnMount) frame.current?.focus();
  }, [focusOnMount]);

  const begin = (kind: Gesture, event: PointerEvent<SVGGElement>): void => {
    event.stopPropagation();
    if (event.button !== 0 || !frame.current) return;
    const start = pointIn(frame.current, event);
    if (!start) return;
    event.preventDefault();
    frame.current.focus();
    frame.current.setPointerCapture(event.pointerId);
    gesture.current = { kind, start, placement };
    setActive(true);
  };

  const move = (event: PointerEvent<SVGGElement>): void => {
    if (!gesture.current) return;
    const { kind, start, placement: origin } = gesture.current;
    const end = pointIn(event.currentTarget, event);
    if (end) onPlace(applyGesture(kind, origin, start, end));
  };

  const finish = (): void => {
    gesture.current = null;
    setActive(false);
  };

  const nudge = (event: KeyboardEvent): void => {
    const direction = DIRECTIONS[event.key];
    if (!direction) return;
    event.preventDefault();
    const distance = event.shiftKey ? LARGE_NUDGE : NUDGE;
    onPlace(movePlacement(placement, direction.x * distance, direction.y * distance));
  };

  return (
    <svg
      viewBox={SLIME_VIEW_BOX}
      className="absolute inset-0 size-full touch-none overflow-visible"
    >
      <g
        ref={frame}
        tabIndex={0}
        role="group"
        aria-label={label}
        transform={`translate(${placement.x} ${placement.y}) rotate(${placement.rotation})`}
        className={cn(
          'group/frame cursor-move opacity-0 outline-none transition-opacity duration-150 group-hover/preview:opacity-100 focus:opacity-100',
          active && 'opacity-100',
        )}
        onPointerDown={(event) => begin('move', event)}
        onPointerMove={move}
        onPointerUp={finish}
        onPointerCancel={finish}
        onKeyDown={nudge}
      >
        <rect {...box} fill="transparent" />
        <rect
          {...box}
          fill="none"
          stroke="#0b0d18"
          strokeOpacity={0.65}
          vectorEffect="non-scaling-stroke"
          className="stroke-[3.5px] group-focus-visible/frame:stroke-[5px]"
        />
        <rect
          {...box}
          fill="none"
          stroke="#fff"
          vectorEffect="non-scaling-stroke"
          className="stroke-[1.5px] group-focus-visible/frame:stroke-[2.5px]"
        />
        <g
          transform={`translate(0 ${-height / 2 - ROTATE_GRIP_DISTANCE})`}
          className="cursor-grab"
          onPointerDown={(event) => begin('rotate', event)}
        >
          <circle r={12} fill="transparent" />
          <circle r={4.9} fill="#fff" stroke="#0b0d18" />
          <path
            d="M-2.1.65A2.2 2.2 0 1 1 1.2 1.9"
            fill="none"
            stroke="#0b0d18"
            strokeLinecap="round"
          />
        </g>
        {CORNERS.map(({ x, y, cursor }) => (
          <g
            key={`${x} ${y}`}
            transform={`translate(${(x * width) / 2} ${(y * height) / 2})`}
            className={cursor}
            onPointerDown={(event) => begin('resize', event)}
          >
            <circle r={9} fill="transparent" />
            <circle r={3.7} fill="#fff" stroke="#0b0d18" />
          </g>
        ))}
      </g>
    </svg>
  );
}
