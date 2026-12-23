import { clamp, lerp, smoothstep } from './math';

interface Oklch {
  readonly l: number;
  readonly c: number;
  readonly h: number;
}

const toLinear = (channel: number): number =>
  channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;

function parseHex(hex: string): Oklch {
  const value = Number.parseInt(hex.slice(1), 16);
  const red = toLinear(((value >> 16) & 255) / 255);
  const green = toLinear(((value >> 8) & 255) / 255);
  const blue = toLinear((value & 255) / 255);
  const long = Math.cbrt(0.4122214708 * red + 0.5363325363 * green + 0.0514459929 * blue);
  const medium = Math.cbrt(0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue);
  const short = Math.cbrt(0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue);
  const a = 1.9779984951 * long - 2.428592205 * medium + 0.4505937099 * short;
  const b = 0.0259040371 * long + 0.7827717662 * medium - 0.808675766 * short;
  return {
    l: 0.2104542553 * long + 0.793617785 * medium - 0.0040720468 * short,
    c: Math.hypot(a, b),
    h: ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360,
  };
}

const css = ({ l, c, h }: Oklch): string =>
  `oklch(${l.toFixed(3)} ${c.toFixed(4)} ${((h + 360) % 360).toFixed(1)})`;

const nearHue = (hue: number, center: number, reach: number): number => {
  const gap = Math.abs(((hue - center + 540) % 360) - 180);
  return smoothstep(1 - gap / reach);
};

export type PaletteVariables = Readonly<Record<`--slime-${string}`, string>>;

export function createPalette(color: string): PaletteVariables {
  const base = parseHex(color);
  const { c, h } = base;
  const l = clamp(base.l, 0.34, 0.93);
  const warmth = nearHue(h, 75, 70);
  const greenness = nearHue(h, 145, 45);
  const drift = lerp(lerp(-28, -22, warmth), 26, greenness);
  const pale = smoothstep((l - 0.72) / 0.2);
  const deepLightness = Math.min(l - 0.08, lerp(0.36, 0.6, Math.max(warmth, pale)));
  const deepHue = h - lerp(6, 24, warmth);
  return {
    '--slime-light': css({ l: 0.93, c: c * 0.32, h: h + 6 }),
    '--slime-main': css({ l, c, h }),
    '--slime-cool': css({ l: Math.min(0.95, l + 0.02), c, h: h + drift }),
    '--slime-deep': css({ l: deepLightness, c: c * lerp(0.85, 1.1, warmth), h: deepHue }),
    '--slime-ink': css({ l: 0.2, c: c * 0.42, h: h - 6 }),
    '--slime-shout': css({ l: 0.46, c: c * 1.1, h }),
    '--slime-eye': css({ l: 0.86, c: c * 0.5, h: h + drift }),
  };
}
