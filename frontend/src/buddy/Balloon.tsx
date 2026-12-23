import { useMemo, type ReactElement, type Ref } from 'react';
import { createPalette } from '@/slime/palette';

interface BalloonProps {
  readonly color: string;
  readonly ref: Ref<HTMLDivElement>;
}

export function Balloon({ color, ref }: BalloonProps): ReactElement {
  const palette = useMemo(() => createPalette(color), [color]);
  return (
    <div ref={ref} className="balloon" role="status" data-tone="normal" style={{ ...palette }}>
      <svg aria-hidden="true">
        <path className="balloon-shadow" />
        <path className="balloon-fill" />
      </svg>
      <p>
        <span className="balloon-shout" />
        <span className="balloon-text" />
      </p>
    </div>
  );
}
