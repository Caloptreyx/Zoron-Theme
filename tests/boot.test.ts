import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import { BOOT_THEME_PROPERTY, parseCssString } from '../frontend/src/lib/boot.ts';
import { buildCss, normalizeTheme, sameTheme, themeAttributes } from '../frontend/src/lib/theme.ts';

/** The stylesheets backend/src/boot.rs serves for these themes; its own test checks it produces exactly these. */
const CASES: { name: string; theme: unknown; css: string }[] = JSON.parse(
  readFileSync(new URL('../backend/src/boot-cases.json', import.meta.url), 'utf8'),
);

/** The declarations of the first rule whose selector is `selector`, as a map. */
function declarations(css: string, selector: string): Map<string, string> {
  const start = css.indexOf(`${selector}{`);
  assert.notEqual(start, -1, `no ${selector} rule`);
  const body = css.slice(start + selector.length + 1, css.indexOf('}\n', start));
  const out = new Map<string, string>();
  // values here never hold `;` outside the theme string, which is read on its own
  for (const part of body.replace(/--zoron-boot-theme:"(?:[^"\\]|\\.)*";/, '').split(';')) {
    const colon = part.indexOf(':');
    if (colon > 0) out.set(part.slice(0, colon), part.slice(colon + 1));
  }
  return out;
}

/** The first frame's variables and the ones buildCss() paints them with once the script runs. */
const PAINTED_AS: Record<string, string> = {
  '--zoron-boot-bg': '--mantine-color-body',
  '--zoron-boot-accent': '--zoron-accent-ui',
  '--zoron-field-1': '--zoron-field-1',
  '--zoron-field-2': '--zoron-field-2',
  '--zoron-field-3': '--zoron-field-3',
  '--zoron-pattern-color': '--zoron-pattern-color',
  '--zoron-noise-opacity': '--zoron-noise-opacity',
};

describe('first frame (/zoron/boot.css)', () => {
  test('the cases cover every backdrop, texture and the image', () => {
    const attrs = CASES.map((c) => themeAttributes(normalizeTheme(c.theme)));
    for (const backdrop of ['aurora', 'spotlight', 'mesh', 'solid', 'image'])
      assert.ok(attrs.some((a) => a.zoronBackdrop === backdrop), backdrop);
    for (const pattern of ['none', 'grid', 'dots', 'noise'])
      assert.ok(attrs.some((a) => a.zoronPattern === pattern), pattern);
  });

  for (const { name, theme, css } of CASES) {
    test(`paints what the theme paints: ${name}`, () => {
      const t = normalizeTheme(theme);
      const painted = buildCss(t);
      for (const [scheme, selector] of [
        ['dark', 'html:not([data-zoron])'],
        ['light', 'html[data-mantine-color-scheme="light"]:not([data-zoron])'],
      ] as const) {
        const boot = declarations(css, selector);
        const after = declarations(painted, `html:root[data-mantine-color-scheme="${scheme}"]`);
        for (const [first, later] of Object.entries(PAINTED_AS))
          assert.equal(boot.get(first), after.get(later), `${scheme} ${first}`);
        if (t.backgroundImage)
          assert.equal(
            boot.get('--zoron-boot-veil'),
            `color-mix(in srgb,${after.get('--mantine-color-body')} ${t.backgroundDim}%,transparent)`,
          );
      }

      const attrs = themeAttributes(t);
      assert.equal(css.includes('html:not([data-zoron])::before{content:'), ['aurora', 'spotlight', 'mesh'].includes(attrs.zoronBackdrop));
      assert.equal(css.includes(`url("${t.backgroundImage}")`), attrs.zoronBackdrop === 'image');
      assert.equal(css.includes('animation:zoron-drift'), attrs.zoronAnimate === 'on');
      assert.equal(css.includes('html:not([data-zoron])::after{'), attrs.zoronPattern !== 'none');
    });

    test(`carries the stored theme for the script: ${name}`, () => {
      const raw = /--zoron-boot-theme:("(?:[^"\\]|\\.)*")/.exec(css)?.[1];
      assert.ok(raw, BOOT_THEME_PROPERTY);
      const json = parseCssString(raw);
      assert.ok(json !== null);
      assert.ok(sameTheme(normalizeTheme(JSON.parse(json)), normalizeTheme(theme)));
    });
  }
});

describe('parseCssString', () => {
  test('reads the escapes a browser may serialize', () => {
    assert.equal(parseCssString('"plain"'), 'plain');
    assert.equal(parseCssString(' "a\\"b\\\\c" '), 'a"b\\c');
    assert.equal(parseCssString('"line\\a next"'), 'line\nnext');
    assert.equal(parseCssString('"\\1F600 !"'), '😀!');
    assert.equal(parseCssString("'single'"), 'single');
    assert.equal(parseCssString('"{\\"accent\\":\\"#7c9fe0\\"}"'), '{"accent":"#7c9fe0"}');
  });

  test('refuses what is not one string', () => {
    for (const value of ['', 'none', '"open', '"a"b"', '"ends in \\"', 'null'])
      assert.equal(parseCssString(value), null, value);
  });
});
