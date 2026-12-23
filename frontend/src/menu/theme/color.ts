import { clamp } from '../ui/numberRange';

type Rgb = readonly [number, number, number];

interface Hsl {
  readonly h: number;
  readonly s: number;
  readonly l: number;
}

const PERCENT = { min: 0, max: 100 };
const CHANNEL = { min: 0, max: 255 };
const MID_LUMINANCE = 0.18;
const MIN_FILL_CONTRAST = 1.45;
const WHITE_TEXT_VIABLE_CONTRAST = 3.4;
const TEXT_CONTRAST = 4.6;

const hexToRgb = (hex: string): Rgb => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];

const rgbToHex = (rgb: Rgb): string =>
  `#${rgb.map((channel) => Math.round(clamp(channel, CHANNEL)).toString(16).padStart(2, '0')).join('')}`;

export function mix(from: string, to: string, amount: number): string {
  const [r1, g1, b1] = hexToRgb(from);
  const [r2, g2, b2] = hexToRgb(to);
  return rgbToHex([r1 + (r2 - r1) * amount, g1 + (g2 - g1) * amount, b1 + (b2 - b1) * amount]);
}

function hexToHsl(hex: string): Hsl {
  const [red, green, blue] = hexToRgb(hex);
  const [r, g, b] = [red / 255, green / 255, blue / 255];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const l = (max + min) / 2;
  if (!delta) return { h: 0, s: 0, l: l * 100 };
  let sector = (r - g) / delta + 4;
  if (max === r) sector = ((g - b) / delta) % 6;
  else if (max === g) sector = (b - r) / delta + 2;
  return {
    h: (sector * 60 + 360) % 360,
    s: (delta / (1 - Math.abs(2 * l - 1))) * 100,
    l: l * 100,
  };
}

function hslToHex({ h, s, l }: Hsl): string {
  const lightness = l / 100;
  const amplitude = (s / 100) * Math.min(lightness, 1 - lightness);
  const channel = (offset: number): number => {
    const k = (offset + h / 30) % 12;
    return 255 * (lightness - amplitude * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
  };
  return rgbToHex([channel(0), channel(8), channel(4)]);
}

function luminance(hex: string): number {
  const linear = (channel: number): number => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

export function contrast(first: string, second: string): number {
  const a = luminance(first);
  const b = luminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function shiftLightness(
  color: string,
  step: number,
  isAccepted: (candidate: string) => boolean,
): string {
  let { l } = hexToHsl(color);
  const { h, s } = hexToHsl(color);
  let result = color;
  while (!isAccepted(result) && l > PERCENT.min - 1 && l < PERCENT.max + 1) {
    l += step;
    result = hslToHex({ h, s, l: clamp(l, PERCENT) });
  }
  return result;
}

export function withContrast(color: string, background: string, ratio: number): string {
  const step = luminance(background) > MID_LUMINANCE ? -1 : 1;
  return shiftLightness(color, step, (candidate) => contrast(candidate, background) >= ratio);
}

interface FillColors {
  readonly fill: string;
  readonly text: string;
}

export function fillColors(color: string, surface: string): FillColors {
  const fill = withContrast(color, surface, MIN_FILL_CONTRAST);
  if (contrast(fill, '#ffffff') >= WHITE_TEXT_VIABLE_CONTRAST) {
    const readable = shiftLightness(
      fill,
      -0.5,
      (candidate) => contrast(candidate, '#ffffff') >= TEXT_CONTRAST,
    );
    return { fill: readable, text: '#ffffff' };
  }
  const { h, s } = hexToHsl(fill);
  const tinted = hslToHex({ h, s: Math.min(s, 60), l: 9 });
  return { fill, text: contrast(fill, tinted) >= TEXT_CONTRAST ? tinted : '#000000' };
}

export const mostReadable = (background: string, options: readonly [string, string]): string =>
  contrast(options[0], background) >= contrast(options[1], background) ? options[0] : options[1];
