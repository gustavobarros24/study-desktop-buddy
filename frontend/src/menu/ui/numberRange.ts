export interface NumberRange {
  readonly min: number;
  readonly max: number;
  readonly step: number;
}

export const clamp = (value: number, { min, max }: Pick<NumberRange, 'min' | 'max'>): number =>
  Math.min(max, Math.max(min, value));

export function stepValue(value: number, range: NumberRange, direction: 1 | -1): number {
  const { step } = range;
  const next =
    direction > 0 ? Math.floor(value / step) * step + step : Math.ceil(value / step) * step - step;
  return clamp(next, range);
}

export function parseWholeNumber(text: string): number | null {
  const normalised = text.trim().replace(',', '.');
  return /^-?\d+(\.\d+)?$/.test(normalised) ? Math.round(Number(normalised)) : null;
}
