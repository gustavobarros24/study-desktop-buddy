import type { Emblem } from '@shared/settings';
import { useId, useMemo, type ReactElement, type Ref } from 'react';
import { SLIME_BODY_WIDTH, SLIME_VIEW_BOX } from './geometry';
import { MOTES } from './motes';
import { createPalette } from './palette';

interface SlimeFigureProps {
  readonly color: string;
  readonly emblem: Emblem | null;
  readonly className?: string | undefined;
  readonly ref: Ref<SVGSVGElement>;
}

interface StopProps {
  readonly at: number;
  readonly color: string;
  readonly opacity?: number;
}

const MOTE_PATH = 'M0-1C.12-.22.22-.12 1 0 .22.12.12.22 0 1-.12.22-.22.12-1 0-.22-.12-.12-.22 0-1Z';
const DEPTH_STROKES = [
  { width: 34, opacity: 0.08 },
  { width: 22, opacity: 0.1 },
  { width: 13, opacity: 0.15 },
  { width: 6, opacity: 0.3 },
] as const;

const LIGHT = 'var(--slime-light)';
const MAIN = 'var(--slime-main)';
const COOL = 'var(--slime-cool)';
const DEEP = 'var(--slime-deep)';
const INK = 'var(--slime-ink)';
const BLUSH = '#ff9ecb';

const Stop = ({ at, color, opacity = 1 }: StopProps): ReactElement => (
  <stop offset={at} style={{ stopColor: color, stopOpacity: opacity }} />
);

const EmblemImage = ({ emblem }: { readonly emblem: Emblem }): ReactElement => {
  const { x, y, size, rotation, opacity } = emblem.placement;
  const width = (SLIME_BODY_WIDTH * size) / 100;
  const height = width / emblem.ratio;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotation})`} opacity={opacity / 100}>
      <g data-part="emblem" transform="scale(0)">
        <image
          href={emblem.url}
          x={-width / 2}
          y={-height / 2}
          width={width}
          height={height}
          preserveAspectRatio="none"
        />
      </g>
    </g>
  );
};

const Eye = ({ paint }: { readonly paint: (name: string) => string }): ReactElement => (
  <g data-part="eye">
    <ellipse data-part="eye-halo" rx={21} ry={27} fill={paint('eye-halo')} />
    <path
      data-part="eye-light"
      fill={paint('eye-fill')}
      stroke={paint('eye-fill')}
      strokeWidth={6}
      strokeLinejoin="round"
    />
    <path
      data-part="eye-closed"
      fill="none"
      stroke={paint('eye-stroke')}
      strokeWidth={6}
      strokeLinecap="round"
    />
    <path
      data-part="brow"
      d="M-8 1Q0-2.5 8 1"
      fill="none"
      stroke={LIGHT}
      strokeWidth={4}
      strokeLinecap="round"
    />
  </g>
);

export function SlimeFigure({ color, emblem, className, ref }: SlimeFigureProps): ReactElement {
  const scope = useId().replace(/\W/g, '');
  const palette = useMemo(() => createPalette(color), [color]);
  const id = (name: string): string => `slime-${scope}-${name}`;
  const paint = (name: string): string => `url(#${id(name)})`;
  return (
    <svg
      ref={ref}
      viewBox={SLIME_VIEW_BOX}
      className={className}
      style={{ ...palette, overflow: 'visible' }}
      aria-hidden="true"
    >
      <defs>
        <clipPath id={id('clip')}>
          <path data-part="contour" />
        </clipPath>
        <radialGradient
          id={id('body')}
          gradientUnits="userSpaceOnUse"
          cx={0}
          cy={0}
          r={1}
          gradientTransform="translate(0 -76) scale(112 104)"
        >
          <Stop at={0} color={DEEP} opacity={0.7} />
          <Stop at={0.5} color={DEEP} opacity={0.6} />
          <Stop at={0.78} color={MAIN} opacity={0.62} />
          <Stop at={1} color={MAIN} opacity={0.82} />
        </radialGradient>
        <linearGradient
          id={id('hue')}
          gradientUnits="userSpaceOnUse"
          x1={-70}
          y1={-130}
          x2={60}
          y2={0}
        >
          <Stop at={0} color={MAIN} opacity={0.45} />
          <Stop at={0.5} color={MAIN} opacity={0} />
          <Stop at={1} color={COOL} opacity={0.6} />
        </linearGradient>
        <radialGradient id={id('core')}>
          <Stop at={0} color={LIGHT} opacity={0.8} />
          <Stop at={0.22} color={COOL} opacity={0.62} />
          <Stop at={0.6} color={COOL} opacity={0.24} />
          <Stop at={1} color={COOL} opacity={0} />
        </radialGradient>
        <radialGradient id={id('orb')}>
          <Stop at={0} color="#fff" />
          <Stop at={0.5} color={LIGHT} />
          <Stop at={1} color={LIGHT} opacity={0} />
        </radialGradient>
        <radialGradient id={id('cheek')}>
          <Stop at={0} color={BLUSH} opacity={0.7} />
          <Stop at={1} color={BLUSH} opacity={0} />
        </radialGradient>
        <linearGradient id={id('edge')} x1={0} y1={0} x2={0} y2={1}>
          <Stop at={0} color={LIGHT} opacity={0.95} />
          <Stop at={0.6} color={MAIN} opacity={0.9} />
          <Stop at={1} color={COOL} opacity={0.95} />
        </linearGradient>
        <linearGradient id={id('satin')} x1={0} y1={1} x2={1} y2={0}>
          <Stop at={0} color="#fff" opacity={0.12} />
          <Stop at={0.5} color="#fff" opacity={0.6} />
          <Stop at={1} color="#fff" opacity={0.1} />
        </linearGradient>
        <radialGradient id={id('aura')}>
          <Stop at={0.45} color={MAIN} opacity={0.42} />
          <Stop at={0.75} color={COOL} opacity={0.13} />
          <Stop at={1} color={COOL} opacity={0} />
        </radialGradient>
        <radialGradient id={id('contact')}>
          <Stop at={0} color={INK} opacity={0.62} />
          <Stop at={0.6} color={DEEP} opacity={0.32} />
          <Stop at={1} color={DEEP} opacity={0} />
        </radialGradient>
        <radialGradient id={id('pool')}>
          <Stop at={0} color={COOL} opacity={0.8} />
          <Stop at={1} color={COOL} opacity={0} />
        </radialGradient>
        <radialGradient id={id('eye-halo')}>
          <Stop at={0.2} color={LIGHT} opacity={0.34} />
          <Stop at={1} color={LIGHT} opacity={0} />
        </radialGradient>
        <linearGradient
          id={id('eye-fill')}
          gradientUnits="userSpaceOnUse"
          x1={0}
          y1={-16}
          x2={0}
          y2={17}
        >
          <Stop at={0.35} color="#fff" />
          <Stop at={1} color="var(--slime-eye)" />
        </linearGradient>
        <linearGradient
          id={id('eye-stroke')}
          gradientUnits="userSpaceOnUse"
          x1={0}
          y1={-8}
          x2={0}
          y2={8}
        >
          <Stop at={0} color="#fff" />
          <Stop at={1} color={LIGHT} />
        </linearGradient>
      </defs>
      <ellipse data-part="aura" rx={150} ry={122} fill={paint('aura')} />
      <g data-part="shadow">
        <ellipse rx={112} ry={14} fill={paint('contact')} />
        <ellipse data-part="pool" cy={3} rx={78} ry={8} fill={paint('pool')} />
      </g>
      <g clipPath={paint('clip')}>
        <g data-part="inside">
          <rect x={-300} y={-400} width={600} height={600} fill={paint('body')} />
          <rect x={-300} y={-400} width={600} height={600} fill={paint('hue')} />
          <g data-part="core">
            <ellipse rx={92} ry={60} fill={paint('core')} />
            <circle data-part="orb" r={13} fill={paint('orb')} />
          </g>
          {MOTES.map(({ phase }) => (
            <path key={phase} data-part="mote" d={MOTE_PATH} fill="#fff" />
          ))}
        </g>
        {DEPTH_STROKES.map(({ width, opacity }) => (
          <path
            key={width}
            data-part="contour"
            fill="none"
            stroke={COOL}
            strokeWidth={width}
            strokeOpacity={opacity}
          />
        ))}
        <g data-part="inside">{emblem && <EmblemImage emblem={emblem} />}</g>
      </g>
      <path data-part="contour" fill="none" stroke={paint('edge')} strokeWidth={1.8} />
      <path data-part="satin" fill={paint('satin')} />
      <path data-part="edge-light" fill="#fff" fillOpacity={0.32} />
      <g data-part="face">
        <ellipse data-part="cheek" cx={-44} cy={19} rx={13} ry={8} fill={paint('cheek')} />
        <ellipse data-part="cheek" cx={44} cy={19} rx={13} ry={8} fill={paint('cheek')} />
        <Eye paint={paint} />
        <Eye paint={paint} />
        <path
          data-part="mouth"
          fill={INK}
          stroke={LIGHT}
          strokeWidth={3}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}
