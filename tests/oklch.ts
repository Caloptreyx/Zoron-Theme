/** Test helpers for the "no violet" checks: is a colour violet, and names to hash (not a test file itself). */
import { toOklch } from '../frontend/src/lib/color.ts';

/** Whether a colour reads as violet or lavender (OKLCH h270 to 330); a near grey has no hue to speak of. */
export const isViolet = (hex: string) => {
  const { c, h } = toOklch(hex);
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
