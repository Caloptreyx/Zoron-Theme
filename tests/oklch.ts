/** Test helpers for the "no violet" checks: a colour's OKLCH hue, and names to hash (not a test file itself). */
import { toRgb } from '../frontend/src/lib/color.ts';

/** `#rrggbb` to OKLCH (lightness 0 to 1, chroma, hue in degrees), Björn Ottosson's matrices. */
export function oklch(hex: string): { l: number; c: number; h: number } {
  const [r, g, b] = toRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return {
    l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    c: Math.hypot(a, bb),
    h: ((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360,
  };
}

/** Whether a colour reads as violet or lavender (OKLCH h270 to 330); a near grey has no hue to speak of. */
export const isViolet = (hex: string) => {
  const { c, h } = oklch(hex);
  return c > 0.02 && h >= 270 && h <= 330;
};

/** `count` server names from a fixed seed: letters, digits, spaces and punctuation, 1 to 20 characters. */
export function randomNames(count: number): string[] {
  let seed = 0x2f6b1d;
  const next = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed;
  };
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 -_#';
  return Array.from({ length: count }, () =>
    Array.from({ length: 1 + (next() % 20) }, () => chars[next() % chars.length]).join(''),
  );
}

/** The name hash every release before 1.0.11 coloured tiles and folders by. */
export function oldHue(name: string): number {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) | 0;
  return Math.abs(hash) % 360;
}
