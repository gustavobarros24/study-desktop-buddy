import type { ReactElement } from 'react';

export function TitleBar(): ReactElement {
  return (
    <h1 className="window-drag relative z-1 flex h-[46px] shrink-0 items-center gap-[9px] px-4 text-[13px] font-semibold">
      <svg viewBox="0 0 26 24" className="h-5 w-[22px]" aria-hidden="true">
        <path
          d="M13 2c1.5 0 1.7 2 3.5 3.2C21 8 24 12 24 17c0 4-3 5-11 5S2 21 2 17C2 12 5 8 9.5 5.2 11.3 4 11.5 2 13 2Z"
          className="fill-slime"
        />
        <circle cx={9.5} cy={14.5} r={1.6} className="fill-on-slime" />
        <circle cx={16.5} cy={14.5} r={1.6} className="fill-on-slime" />
      </svg>
      Study Desktop Buddy
    </h1>
  );
}
