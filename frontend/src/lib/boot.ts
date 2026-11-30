/**
 * The theme /zoron/boot.css (backend/src/boot.rs) carries into the page: its JSON as a CSS string in this custom
 * property on html, readable until the script paints (the rule is scoped to `html:not([data-zoron])`).
 */
export const BOOT_THEME_PROPERTY = '--zoron-boot-theme';

/**
 * The content of a CSS string token as getComputedStyle() returns it (`"…"`, quotes and backslashes escaped, other
 * characters possibly as hex escapes), or null when `value` is not one.
 */
export function parseCssString(value: string): string | null {
  const v = value.trim();
  if (v.length < 2 || v[0] !== v.at(-1) || (v[0] !== '"' && v[0] !== "'")) return null;
  let out = '';
  for (let i = 1; i < v.length - 1; i++) {
    const c = v[i];
    if (c === v[0]) return null;
    if (c !== '\\') {
      out += c;
      continue;
    }
    const hex = /^[0-9a-f]{1,6}/i.exec(v.slice(i + 1, i + 7))?.[0];
    if (hex) {
      const code = Number.parseInt(hex, 16);
      out += String.fromCodePoint(code === 0 || code > 0x10ffff || (code >= 0xd800 && code <= 0xdfff) ? 0xfffd : code);
      i += hex.length;
      // one whitespace after a hex escape belongs to it
      if (/\s/.test(v[i + 1] ?? '')) i++;
    } else if (v[i + 1] === '\n') {
      i++;
    } else if (i + 1 < v.length - 1) {
      out += v[++i];
    } else {
      return null;
    }
  }
  return out;
}
