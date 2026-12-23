import type { Theme } from '@shared/settings';
import { fillColors, mix, mostReadable, withContrast } from './color';

interface BasePalette {
  readonly surface: string;
  readonly ink: string;
  readonly muted: string;
  readonly surfaceTint: number;
  readonly fieldTint: number;
}

const BASE: Record<Theme, BasePalette> = {
  light: {
    surface: '#fbfbfe',
    ink: '#1d2034',
    muted: '#5b5f7a',
    surfaceTint: 0.01,
    fieldTint: 0.06,
  },
  dark: {
    surface: '#161926',
    ink: '#edeffa',
    muted: '#a3a8c2',
    surfaceTint: 0.03,
    fieldTint: 0.07,
  },
};

const DANGER = '#d8384f';
const DARK_STAGE = '#0d0f18';
const INK_CONTRAST = 9;
const TEXT_CONTRAST = 4.7;

export function createPalette(theme: Theme, slimeColor: string) {
  const base = BASE[theme];
  const surface = mix(base.surface, slimeColor, base.surfaceTint);
  const field = mix(surface, base.ink, base.fieldTint);
  const accent = fillColors(slimeColor, surface);
  return {
    surface,
    field,
    stage: theme === 'dark' ? DARK_STAGE : field,
    line: mix(surface, base.ink, 0.16),
    ink: withContrast(base.ink, field, INK_CONTRAST),
    muted: withContrast(base.muted, field, TEXT_CONTRAST),
    danger: withContrast(DANGER, field, TEXT_CONTRAST),
    accent: accent.fill,
    'on-accent': accent.text,
    'accent-strong': withContrast(slimeColor, field, TEXT_CONTRAST),
    'accent-soft': mix(surface, slimeColor, 0.18),
    slime: slimeColor,
    'on-slime': mostReadable(slimeColor, ['#12142a', '#f4f7fb']),
  };
}
