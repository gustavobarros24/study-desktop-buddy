import { useId, type ReactElement } from 'react';
import { layoutSpans, traceCurve, type CurveSize } from './curveGeometry';
import type { Progress, Segment } from './timeline';
import { useElementSize } from './useElementSize';

const BASE_MARGIN = 2;
const LABEL_RISE = 20;
const MIN_LABEL_WIDTH = 26;
const PLAYHEAD_TOP = 2;

interface SessionCurveProps {
  readonly segments: readonly Segment[];
  readonly progress: Progress | null;
  readonly label: string;
}

export function SessionCurve({ segments, progress, label }: SessionCurveProps): ReactElement {
  const [observe, size] = useElementSize();
  return (
    <svg
      ref={observe}
      role="img"
      aria-label={label}
      className="block h-[118px] w-full overflow-visible short:h-24"
    >
      {size && <CurveShape segments={segments} progress={progress} size={size} />}
    </svg>
  );
}

interface CurveShapeProps {
  readonly segments: readonly Segment[];
  readonly progress: Progress | null;
  readonly size: CurveSize;
}

function CurveShape({ segments, progress, size }: CurveShapeProps): ReactElement {
  const id = useId();
  const base = size.height - BASE_MARGIN;
  const spans = layoutSpans(segments, size.width);
  const path = traceCurve(spans, base);
  const current = progress ? spans[progress.index] : undefined;
  const head =
    progress && current ? current.from + (current.to - current.from) * progress.fraction : null;
  const trace = 'fill-none stroke-[2.25px] [stroke-linecap:round] [stroke-linejoin:round]';
  return (
    <>
      <defs>
        <linearGradient id={`${id}-area`} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="var(--accent-strong)" stopOpacity={0.34} offset="0" />
          <stop stopColor="var(--accent-strong)" stopOpacity={0} offset="1" />
        </linearGradient>
        <clipPath id={`${id}-played`}>
          <rect x={-4} y={-10} height={200} width={(head ?? size.width) + 4} />
        </clipPath>
      </defs>
      <path d={path} className={`${trace} stroke-line`} />
      <g clipPath={`url(#${id}-played)`}>
        <path d={`${path}Z`} fill={`url(#${id}-area)`} />
        <path d={path} className={`${trace} stroke-accent-strong`} />
      </g>
      {spans
        .filter(({ phase, from, to }) => phase === 'study' && to - from > MIN_LABEL_WIDTH)
        .map(({ round, from, to }) => (
          <text
            key={round}
            x={(from + to) / 2}
            y={base - LABEL_RISE}
            textAnchor="middle"
            className="fill-muted text-[12.5px] tabular-nums"
          >
            {round}
          </text>
        ))}
      {head !== null && (
        <g transform={`translate(${head} 0)`}>
          <line y1={PLAYHEAD_TOP} y2={base} className="stroke-ink stroke-[1.5px]" />
          <circle cy={base} r={6} className="fill-ink stroke-surface stroke-[2.5px]" />
        </g>
      )}
    </>
  );
}
