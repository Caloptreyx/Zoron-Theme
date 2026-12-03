import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { contrastRatio, hsl, mix, toHexColor } from '../frontend/src/lib/color.ts';
import { isViolet } from './oklch.ts';
import {
  accentInk,
  applyPreset,
  buildCss,
  contrastIssues,
  CONSOLE_BAR_ITEMS,
  CONSOLE_LAYOUTS,
  CONSOLE_METRICS,
  consoleLayoutOf,
  CLASSIC_OVERVIEW_BLOCKS,
  consoleLayoutPatch,
  DEFAULT_THEME,
  generatePalette,
  lightBase,
  MAX_CUSTOM_PRESETS,
  MAX_SITE_COMMAND,
  MAX_SITE_COMMANDS,
  MAX_OVERVIEW_ACTIVITY,
  MIN_OVERVIEW_ACTIVITY,
  NAMED_TERMINALS,
  normalizeTheme,
  overviewTemplate,
  parseMotionPref,
  pickLook,
  PRESETS,
  sameTheme,
  TERMINAL_SCHEME_GROUPS,
  TERMINAL_SCHEMES,
  terminalPalette,
  themeAttributes,
  withMotionPref,
} from '../frontend/src/lib/theme.ts';

const carbonLook = PRESETS.find((p) => p.id === 'carbon')?.look;
assert.ok(carbonLook);
const CARBON = applyPreset(DEFAULT_THEME, carbonLook);

describe('normalizeTheme', () => {
  test('keeps a valid theme as is and drops unknown fields', () => {
    const theme = normalizeTheme({ ...DEFAULT_THEME, accent: '#ABCDEF', extra: 'x', __proto__: { y: 1 } });
    assert.equal(theme.accent, '#abcdef');
    assert.equal('extra' in theme, false);
    assert.deepEqual(Object.keys(theme).sort(), Object.keys(DEFAULT_THEME).sort());
  });

  test('anything but an object is the fallback', () => {
    for (const raw of [null, undefined, 'x', 3, [DEFAULT_THEME]]) {
      assert.ok(sameTheme(normalizeTheme(raw), DEFAULT_THEME));
    }
  });

  test('refuses colours that are not #rrggbb, so nothing else reaches the stylesheet', () => {
    // a stored theme (it has an accent, valid or not) falls back to the look it was saved with, Carbon's
    for (const bad of ['red', '#fff', 'rgb(1,2,3)', '#1234567', '#12345g', '#123456;}', 12]) {
      assert.equal(normalizeTheme({ accent: bad }).accent, CARBON.accent, String(bad));
    }
  });

  test('nothing stored is Steel; a stored theme lacking a look field keeps what it showed before 1.0.11', () => {
    const fresh = normalizeTheme({ loginLinks: [] });
    assert.equal(fresh.accent, '#61a3e6');
    assert.equal(fresh.lightAccent, '#116bb5');
    assert.equal(fresh.tileColors, 'even');
    assert.equal(fresh.railFollowsNav, true);
    // saved by 1.0.10: no light accent, link style, sign-in heading or even tiles yet
    const saved = normalizeTheme({ accent: '#7c9fe0', background: '#0c0d10', radius: 14 });
    for (const key of ['lightBackground', 'lightSurface', 'lightText', 'lightAccent'] as const)
      assert.equal(saved[key], '', key);
    assert.equal(saved.backdrop, 'spotlight');
    assert.equal(saved.pattern, 'noise');
    assert.equal(saved.controlRadius, 9);
    assert.equal(saved.borderStrength, 40);
    assert.equal(saved.linkStyle, 'hover');
    assert.equal(saved.loginHeading, 'core');
    assert.equal(saved.tileColors, 'hash');
    assert.equal(saved.railFollowsNav, false);
    assert.deepEqual(pickLook(normalizeTheme({ accent: CARBON.accent })), carbonLook);
    // a stored value always wins, and Studio's own fallback (a draft over the saved theme) is left alone
    assert.equal(normalizeTheme({ accent: '#7c9fe0', linkStyle: 'underline' }).linkStyle, 'underline');
    assert.equal(normalizeTheme({ accent: '#123456' }, DEFAULT_THEME).radius, 14);
    assert.equal(normalizeTheme({ accent: '#123456' }, { ...DEFAULT_THEME }).radius, 12);
  });

  test('optional colours may be empty, the required ones may not', () => {
    const theme = normalizeTheme({ success: '', lightText: '', accent: '' }, { ...DEFAULT_THEME, success: '#00ff00' });
    assert.equal(theme.success, '');
    assert.equal(theme.lightText, '');
    assert.equal(theme.accent, DEFAULT_THEME.accent);
  });

  test('clamps and rounds numbers, ignoring non numbers', () => {
    const theme = normalizeTheme({ radius: 99, blur: -4, surfaceOpacity: 10, uiScale: 101.6, glow: '50', patternOpacity: NaN });
    assert.equal(theme.radius, 32);
    assert.equal(theme.blur, 0);
    assert.equal(theme.surfaceOpacity, 30);
    assert.equal(theme.uiScale, 102);
    assert.equal(theme.glow, DEFAULT_THEME.glow);
    assert.equal(theme.patternOpacity, DEFAULT_THEME.patternOpacity);
  });

  test('choices outside their list fall back', () => {
    const theme = normalizeTheme({ backdrop: 'lava', sidebar: 'floating"]{}', font: 'comic', motion: 'none' });
    assert.equal(theme.backdrop, DEFAULT_THEME.backdrop);
    assert.equal(theme.sidebar, DEFAULT_THEME.sidebar);
    assert.equal(theme.font, DEFAULT_THEME.font);
    assert.equal(theme.motion, 'none');
  });

  test('background images must be http(s) or root relative without characters that end url("...")', () => {
    const ok = ['https://cdn.example.com/a.png', 'http://x.y/z.webp?a=1&b=2', '/assets/bg.jpg', ''];
    for (const url of ok) assert.equal(normalizeTheme({ backgroundImage: url }).backgroundImage, url);
    const bad = [
      'javascript:alert(1)',
      'data:image/png;base64,AAAA',
      '//evil.example/a.png',
      'https://x.y/a.png") ; body{display:none',
      "https://x.y/a'.png",
      'https://x.y/a b.png',
      'https://x.y/a\\.png',
      'relative.png',
      `https://x.y/${'a'.repeat(2048)}`,
    ];
    for (const url of bad) {
      assert.equal(normalizeTheme({ backgroundImage: url }).backgroundImage, '', url.slice(0, 40));
    }
  });

  test("server page fields: today's look by default", () => {
    assert.deepEqual(DEFAULT_THEME.overviewGrid, [
      { block: 'usage', x: 0, y: 0, w: 12, h: 1 },
      { block: 'activity', x: 0, y: 1, w: 7, h: 2 },
      { block: 'connect', x: 7, y: 1, w: 5, h: 1 },
      { block: 'glance', x: 7, y: 2, w: 5, h: 1 },
      { block: 'extensions', x: 0, y: 3, w: 12, h: 1 },
    ]);
    assert.equal(DEFAULT_THEME.overviewExtensions, true);
    assert.equal(DEFAULT_THEME.overviewUsage, 'bars');
    assert.equal(DEFAULT_THEME.overviewActivityCount, 8);
    assert.equal(DEFAULT_THEME.overviewHeader, 'plain');
    assert.equal(DEFAULT_THEME.overviewDescription, true);
  });

  test('overview grid: known blocks once, numbers inside the grid, settled; empty hides every block', () => {
    const grid = normalizeTheme({
      overviewGrid: [
        { block: 'glance', x: 20, y: 5, w: 6.4, h: 9 },
        { block: 'chat', x: 0, y: 0, w: 12, h: 1 },
        { block: 'glance', x: 0, y: 0, w: 12, h: 1 },
        { block: 'usage', x: -3, y: 0, w: 1, h: 1 },
        { block: 'connect', x: '0', y: null },
        'activity',
        null,
      ],
    }).overviewGrid;
    // glance fits beside usage; connect, full width and asked to be last, goes under glance's four rows; the
    // extensions block, missing from a grid saved before it, joins at the bottom
    assert.deepEqual(grid, [
      { block: 'usage', x: 0, y: 0, w: 3, h: 1 },
      { block: 'glance', x: 6, y: 0, w: 6, h: 4 },
      { block: 'connect', x: 0, y: 4, w: 12, h: 1 },
      { block: 'extensions', x: 0, y: 5, w: 12, h: 1 },
    ]);
    assert.deepEqual(normalizeTheme({ overviewGrid: [], overviewExtensions: false }).overviewGrid, []);
    assert.deepEqual(normalizeTheme({ overviewGrid: 'usage' }).overviewGrid, DEFAULT_THEME.overviewGrid);
  });

  test('the extensions block follows overviewExtensions: added at the bottom when on, taken out when off', () => {
    const extensions = { block: 'extensions', x: 0, y: 0, w: 12, h: 1 };
    assert.deepEqual(normalizeTheme({ overviewGrid: [] }).overviewGrid, [extensions]);
    assert.deepEqual(normalizeTheme({ overviewGrid: [extensions], overviewExtensions: false }).overviewGrid, []);
    const off = normalizeTheme({ overviewExtensions: false });
    assert.equal(off.overviewExtensions, false);
    assert.equal(
      off.overviewGrid.some((item) => item.block === 'extensions'),
      false,
    );
    // placed by the admin, it keeps its place
    const placed = { block: 'extensions', x: 0, y: 0, w: 6, h: 2 };
    assert.deepEqual(normalizeTheme({ overviewGrid: [placed] }).overviewGrid, [placed]);
  });

  test('a theme saved before the grid keeps its blocks, order and layout', () => {
    assert.deepEqual(
      normalizeTheme({ overviewSections: ['connect', 'activity', 'usage', 3, 'connect'], overviewLayout: 'split' })
        .overviewGrid,
      [
        { block: 'connect', x: 0, y: 0, w: 5, h: 1 },
        { block: 'activity', x: 5, y: 0, w: 7, h: 1 },
        { block: 'usage', x: 0, y: 1, w: 12, h: 1 },
        { block: 'extensions', x: 0, y: 2, w: 12, h: 1 },
      ],
    );
    assert.deepEqual(
      normalizeTheme({ overviewLayout: 'wide' }).overviewGrid,
      overviewTemplate(CLASSIC_OVERVIEW_BLOCKS, 'wide'),
    );
    assert.deepEqual(
      normalizeTheme({ overviewSections: [], overviewLayout: 'stacked', overviewExtensions: false }).overviewGrid,
      [],
    );
    // a saved grid wins, and the old fields are gone
    const theme = normalizeTheme({ overviewGrid: [], overviewSections: ['usage'], overviewLayout: 'wide' });
    assert.deepEqual(theme.overviewGrid, [{ block: 'extensions', x: 0, y: 0, w: 12, h: 1 }]);
    assert.equal('overviewSections' in theme, false);
    assert.equal('overviewLayout' in theme, false);
  });

  test('overview templates', () => {
    assert.deepEqual(overviewTemplate(['glance', 'usage'], 'stacked'), [
      { block: 'glance', x: 0, y: 0, w: 12, h: 1 },
      { block: 'usage', x: 0, y: 1, w: 12, h: 1 },
    ]);
    assert.deepEqual(overviewTemplate(CLASSIC_OVERVIEW_BLOCKS, 'wide'), [
      { block: 'usage', x: 0, y: 0, w: 12, h: 1 },
      { block: 'activity', x: 0, y: 1, w: 12, h: 1 },
      { block: 'connect', x: 0, y: 2, w: 6, h: 1 },
      { block: 'glance', x: 6, y: 2, w: 6, h: 1 },
      { block: 'extensions', x: 0, y: 3, w: 12, h: 1 },
    ]);
    assert.deepEqual(overviewTemplate(['connect', 'glance'], 'split'), [
      { block: 'connect', x: 0, y: 0, w: 12, h: 1 },
      { block: 'glance', x: 0, y: 1, w: 12, h: 1 },
    ]);
    assert.deepEqual(overviewTemplate([], 'split'), []);
  });

  test('overview usage and header are allow listed', () => {
    assert.equal(normalizeTheme({ overviewUsage: 'graphs' }).overviewUsage, 'graphs');
    assert.equal(normalizeTheme({ overviewUsage: 'numbers' }).overviewUsage, 'numbers');
    assert.equal(normalizeTheme({ overviewUsage: 'pie' }).overviewUsage, 'bars');
    assert.equal(normalizeTheme({ overviewHeader: 'banner' }).overviewHeader, 'banner');
    assert.equal(normalizeTheme({ overviewHeader: 'jumbo' }).overviewHeader, 'plain');
  });

  test('servers page fields: cards by default, layout allow listed, flags flags', () => {
    assert.equal(DEFAULT_THEME.homeLayout, 'cards');
    assert.equal(DEFAULT_THEME.homeGroups, false);
    assert.equal(DEFAULT_THEME.homeLayoutChoice, true);
    assert.equal(normalizeTheme({ homeLayout: 'list' }).homeLayout, 'list');
    assert.equal(normalizeTheme({ homeLayout: 'compact' }).homeLayout, 'compact');
    assert.equal(normalizeTheme({ homeLayout: 'table"]' }).homeLayout, 'cards');
    assert.equal(normalizeTheme({ homeGroups: true }).homeGroups, true);
    assert.equal(normalizeTheme({ homeGroups: 1 }).homeGroups, false);
    assert.equal(normalizeTheme({ homeLayoutChoice: false }).homeLayoutChoice, false);
  });

  test('game glyphs on tiles: on by default and for new saves, off for a theme saved before the switch', () => {
    assert.equal(DEFAULT_THEME.tileGlyphs, true);
    assert.equal(normalizeTheme(undefined).tileGlyphs, true);
    assert.equal(normalizeTheme({}).tileGlyphs, true);
    // every theme Zoron saved has an accent; one without the switch predates it and keeps its initials
    const { tileGlyphs: _, ...before } = DEFAULT_THEME;
    assert.equal(normalizeTheme(JSON.parse(JSON.stringify(before))).tileGlyphs, false);
    assert.equal(normalizeTheme({ ...before, tileGlyphs: true }).tileGlyphs, true);
    assert.equal(normalizeTheme({ ...DEFAULT_THEME, tileGlyphs: false }).tileGlyphs, false);
    assert.equal(normalizeTheme({ tileGlyphs: 'yes' }).tileGlyphs, true);
    // a preset leaves it alone
    assert.equal(applyPreset({ ...DEFAULT_THEME, tileGlyphs: false }, PRESETS[1].look).tileGlyphs, false);
  });

  test('overview activity entries: whole numbers clamped to 3..20', () => {
    assert.equal(normalizeTheme({ overviewActivityCount: 12 }).overviewActivityCount, 12);
    assert.equal(normalizeTheme({ overviewActivityCount: 12.6 }).overviewActivityCount, 13);
    assert.equal(normalizeTheme({ overviewActivityCount: 0 }).overviewActivityCount, MIN_OVERVIEW_ACTIVITY);
    assert.equal(normalizeTheme({ overviewActivityCount: 500 }).overviewActivityCount, MAX_OVERVIEW_ACTIVITY);
    assert.equal(normalizeTheme({ overviewActivityCount: '12' }).overviewActivityCount, 8);
    assert.equal(normalizeTheme({ overviewActivityCount: Number.NaN }).overviewActivityCount, 8);
  });

  test('overview description is a flag', () => {
    assert.equal(normalizeTheme({ overviewDescription: false }).overviewDescription, false);
    assert.equal(normalizeTheme({ overviewDescription: 'no' }).overviewDescription, true);
  });

  test('console fields: scheme and frame allow listed, line height clamped, choice a flag', () => {
    assert.equal(normalizeTheme({ terminalScheme: 'dracula' }).terminalScheme, 'dracula');
    assert.equal(normalizeTheme({ terminalScheme: 'kanagawa' }).terminalScheme, 'kanagawa');
    assert.equal(normalizeTheme({ terminalScheme: 'matrix' }).terminalScheme, DEFAULT_THEME.terminalScheme);
    assert.equal(normalizeTheme({ terminalLineHeight: 400 }).terminalLineHeight, 180);
    assert.equal(normalizeTheme({ terminalLineHeight: 50 }).terminalLineHeight, 100);
    assert.equal(normalizeTheme({ terminalSkin: 'crt' }).terminalSkin, 'crt');
    assert.equal(normalizeTheme({ terminalSkin: 'crt"]{}' }).terminalSkin, 'card');
    assert.equal(normalizeTheme({ terminalUserChoice: false }).terminalUserChoice, false);
    assert.equal(normalizeTheme({ terminalUserChoice: 'no' }).terminalUserChoice, true);
  });

  test("console page fields: today's look by default, choices allow listed, flags flags", () => {
    assert.deepEqual(DEFAULT_THEME.consoleMetrics, [...CONSOLE_METRICS]);
    assert.equal(DEFAULT_THEME.consoleGraphs, 'area');
    assert.equal(DEFAULT_THEME.consoleInspector, 'right');
    assert.equal(DEFAULT_THEME.consoleDetailsOpen, 'wide');
    assert.equal(DEFAULT_THEME.consoleDensity, 'comfortable');
    assert.deepEqual(DEFAULT_THEME.consoleCommands, []);
    assert.equal(normalizeTheme({ consoleGraphs: 'bars' }).consoleGraphs, 'bars');
    assert.equal(normalizeTheme({ consoleGraphs: 'pie' }).consoleGraphs, 'area');
    assert.equal(normalizeTheme({ consoleInspector: 'left' }).consoleInspector, 'left');
    assert.equal(normalizeTheme({ consoleInspector: 'top"]{}' }).consoleInspector, 'right');
    assert.equal(normalizeTheme({ consoleDensity: 'spacious' }).consoleDensity, 'spacious');
    assert.equal(normalizeTheme({ consoleDensity: 'huge' }).consoleDensity, 'comfortable');
    assert.equal(normalizeTheme({ consoleDetailsOpen: 'always' }).consoleDetailsOpen, 'always');
    assert.equal(normalizeTheme({ consoleDetailsOpen: true }).consoleDetailsOpen, 'wide');
  });

  test('a theme saved before 1.0.6 keeps its console: the open switch and the quick commands switch map over', () => {
    assert.equal(normalizeTheme({ consoleInspectorOpen: false }).consoleDetailsOpen, 'asked');
    assert.equal(normalizeTheme({ consoleInspectorOpen: true }).consoleDetailsOpen, 'wide');
    // a new value wins over the old switch
    assert.equal(
      normalizeTheme({ consoleInspectorOpen: false, consoleDetailsOpen: 'always' }).consoleDetailsOpen,
      'always',
    );
    // quick commands off were off everywhere; on with the chips off meant the Commands tab only
    assert.equal(normalizeTheme({ consoleQuickCommands: false, consoleChips: 'toolbar' }).consoleChips, 'off');
    assert.equal(normalizeTheme({ consoleQuickCommands: true, consoleChips: 'off' }).consoleChips, 'panel');
    assert.equal(normalizeTheme({ consoleQuickCommands: true, consoleChips: 'prompt' }).consoleChips, 'prompt');
    // ...which, with no details panel, showed nothing
    assert.equal(
      normalizeTheme({ consoleQuickCommands: true, consoleChips: 'off', consoleInspector: 'off' }).consoleChips,
      'off',
    );
    const old = normalizeTheme({ consoleQuickCommands: false, consoleInspectorOpen: false });
    assert.equal('consoleQuickCommands' in old, false);
    assert.equal('consoleInspectorOpen' in old, false);
  });

  test('console figures: allow listed, each once, in the order given; none is a choice', () => {
    assert.deepEqual(normalizeTheme({ consoleMetrics: ['netOut', 'cpu', 'gpu', 'cpu', 3, null] }).consoleMetrics, [
      'netOut',
      'cpu',
    ]);
    // none picked leaves the figures out of both bars, as hiding the piece does
    const none = normalizeTheme({ consoleMetrics: [], consoleBar: ['identity', 'metrics'], consoleFooter: [] });
    assert.deepEqual(none.consoleMetrics, []);
    assert.deepEqual(none.consoleBar, ['identity']);
    assert.deepEqual(normalizeTheme({ consoleMetrics: [], consoleFooter: ['metrics'] }).consoleFooter, []);
    assert.deepEqual(normalizeTheme({ consoleMetrics: 'cpu' }).consoleMetrics, [...CONSOLE_METRICS]);
  });

  test('console bars: every item in the top bar by default, each in one bar at most, chips allow listed', () => {
    assert.deepEqual(DEFAULT_THEME.consoleBar, [...CONSOLE_BAR_ITEMS]);
    assert.deepEqual(DEFAULT_THEME.consoleFooter, []);
    assert.equal(DEFAULT_THEME.consoleChips, 'prompt');
    const both = normalizeTheme({ consoleBar: ['power', 'clock', 'power', 'identity'], consoleFooter: ['identity', 'metrics'] });
    assert.deepEqual(both.consoleBar, ['power', 'identity']);
    assert.deepEqual(both.consoleFooter, ['metrics']);
    // a bottom bar given alone takes its items from the default top bar
    const footer = normalizeTheme({ consoleFooter: ['power'] });
    assert.deepEqual(footer.consoleBar, ['identity', 'metrics']);
    assert.deepEqual(footer.consoleFooter, ['power']);
    assert.deepEqual(normalizeTheme({ consoleBar: [], consoleFooter: 'power' }).consoleBar, []);
    assert.deepEqual(normalizeTheme({ consoleBar: [], consoleFooter: 'power' }).consoleFooter, []);
    assert.equal(normalizeTheme({ consoleChips: 'toolbar' }).consoleChips, 'toolbar');
    assert.equal(normalizeTheme({ consoleChips: 'off' }).consoleChips, 'off');
    assert.equal(normalizeTheme({ consoleChips: 'panel' }).consoleChips, 'panel');
    assert.equal(normalizeTheme({ consoleChips: 'panel', consoleInspector: 'off' }).consoleChips, 'off');
    assert.equal(normalizeTheme({ consoleChips: 'top"]' }).consoleChips, 'prompt');
  });

  test('console layouts: the default is Workspace, a patch makes its layout, anything else is Custom', () => {
    assert.equal(consoleLayoutOf(DEFAULT_THEME), 'workspace');
    for (const layout of CONSOLE_LAYOUTS) {
      const theme = normalizeTheme({ ...DEFAULT_THEME, ...consoleLayoutPatch(DEFAULT_THEME, layout) });
      assert.equal(consoleLayoutOf(theme), layout);
    }
    assert.equal(consoleLayoutOf(normalizeTheme({ consoleFooter: ['power'] })), null);
    // a layout that shows the figures brings them back when none were picked
    const none = normalizeTheme({ consoleMetrics: [] });
    const focus = normalizeTheme({ ...none, ...consoleLayoutPatch(none, 'focus') });
    assert.deepEqual(focus.consoleMetrics, [...CONSOLE_METRICS]);
    assert.deepEqual(focus.consoleFooter, ['metrics']);
    assert.deepEqual(consoleLayoutPatch(none, 'minimal').consoleMetrics, undefined);
  });

  test('site commands: strings only, control characters dropped, trimmed, 1 to 200 characters, unique, at most 12', () => {
    const theme = normalizeTheme({
      consoleCommands: [
        '  save-all ',
        'say\u0000 hi\n',
        'save-all',
        '',
        ' \u0007 ',
        42,
        { command: 'x' },
        'x'.repeat(MAX_SITE_COMMAND),
        'y'.repeat(MAX_SITE_COMMAND + 1),
        ...Array.from({ length: 20 }, (_, i) => `cmd ${i}`),
      ],
    });
    assert.equal(theme.consoleCommands.length, MAX_SITE_COMMANDS);
    assert.deepEqual(theme.consoleCommands.slice(0, 4), ['save-all', 'say hi', 'x'.repeat(MAX_SITE_COMMAND), 'cmd 0']);
    assert.deepEqual(normalizeTheme({ consoleCommands: 'list' }).consoleCommands, []);
  });

  test('sign in links: a label and a safe address each, a known icon or link, at most four', () => {
    const theme = normalizeTheme({
      loginLinks: [
        { label: ' Demo login: demo / zorondemo ', url: '/auth/login', icon: 'nope' },
        { label: 'Docs', url: 'javascript:alert(1)', icon: 'docs' },
        { label: '', url: 'https://example.com' },
        { label: 'Quote', url: 'https://x.y/a") ;b' },
        { label: 'GitHub', url: 'https://github.com/Caloptreyx/Zoron-Theme', icon: 'github', extra: 1 },
        'https://example.com',
      ],
    });
    assert.deepEqual(theme.loginLinks, [
      { label: 'Demo login: demo / zorondemo', url: '/auth/login', icon: 'link' },
      { label: 'GitHub', url: 'https://github.com/Caloptreyx/Zoron-Theme', icon: 'github' },
    ]);
    const many = Array.from({ length: 6 }, (_, i) => ({ label: `L${i}`, url: `/p${i}` }));
    assert.equal(normalizeTheme({ loginLinks: many }).loginLinks.length, 4);
    assert.equal(normalizeTheme({ loginLinks: [{ label: 'x'.repeat(60), url: '/x' }] }).loginLinks[0].label.length, 48);
    assert.ok(!sameTheme(theme, normalizeTheme({ loginLinks: [theme.loginLinks[0]] })));
    assert.ok(sameTheme(theme, normalizeTheme(JSON.parse(JSON.stringify(theme)))));
  });

  test('custom presets: valid unique names, normalized looks, at most twelve', () => {
    const look = { ...PRESETS[1].look, accent: 'red;}', extra: 1, customPresets: [{ name: 'nested', look: {} }] };
    const theme = normalizeTheme({
      customPresets: [
        { name: '  Night\u0000 ', look },
        { name: 'Night', look: PRESETS[2].look },
        { name: '', look },
        { name: 'x'.repeat(33), look },
        { name: 'No look' },
        'Morning',
        ...Array.from({ length: 20 }, (_, i) => ({ name: `p${i}`, look })),
      ],
    });
    assert.equal(theme.customPresets.length, MAX_CUSTOM_PRESETS);
    const [first] = theme.customPresets;
    assert.equal(first.name, 'Night');
    assert.equal(first.look.accent, CARBON.accent);
    assert.equal(first.look.backdrop, PRESETS[1].look.backdrop);
    assert.deepEqual(Object.keys(first.look).sort(), Object.keys(PRESETS[0].look).sort());
    assert.deepEqual(normalizeTheme({ customPresets: 'x' }).customPresets, []);
  });
});

describe('presets', () => {
  test('every preset holds only values normalizeTheme() keeps', () => {
    for (const preset of PRESETS) {
      const applied = applyPreset(DEFAULT_THEME, preset.look);
      for (const [key, value] of Object.entries(preset.look)) {
        assert.equal(applied[key as keyof typeof applied], value, `${preset.id}.${key}`);
      }
    }
  });

  test('a preset replaces the look and keeps the site fields', () => {
    const site = normalizeTheme({
      ...DEFAULT_THEME,
      sidebar: 'docked',
      greeting: false,
      homePage: false,
      serverOverview: false,
      backgroundImage: '/bg.png',
      success: '#00ff00',
      uiScale: 110,
    });
    const mono = PRESETS.find((preset) => preset.id === 'mono');
    assert.ok(mono);
    const applied = applyPreset(site, mono.look);
    assert.equal(applied.accent, mono.look.accent);
    assert.equal(applied.sidebar, 'docked');
    assert.equal(applied.greeting, false);
    assert.equal(applied.homePage, false);
    assert.equal(applied.serverOverview, false);
    assert.equal(applied.backgroundImage, '/bg.png');
    assert.equal(applied.success, '#00ff00');
    assert.equal(applied.uiScale, 110);
  });

  test('every preset passes the contrast checks', () => {
    for (const preset of PRESETS) {
      assert.deepEqual(contrastIssues(applyPreset(DEFAULT_THEME, preset.look)), [], preset.id);
    }
  });

  test('generated palettes pass the contrast checks around the whole hue circle', () => {
    for (let hue = 0; hue < 360; hue += 15) {
      const theme = normalizeTheme({ ...DEFAULT_THEME, ...generatePalette(hue) });
      assert.deepEqual(contrastIssues(theme), [], `hue ${hue}`);
    }
  });

  test('a preset keeps the saved custom presets', () => {
    const site = normalizeTheme({ customPresets: [{ name: 'Mine', look: PRESETS[3].look }] });
    assert.equal(applyPreset(site, PRESETS[1].look).customPresets[0].name, 'Mine');
  });
});

describe('accentInk', () => {
  test('a white accent gets dark labels, a deep one white', () => {
    assert.equal(accentInk({ ...DEFAULT_THEME, accent: '#fafafa', buttonStyle: 'solid', navStyle: 'bar' }), '#0c0c0c');
    assert.equal(accentInk({ ...DEFAULT_THEME, accent: '#4c1d95', buttonStyle: 'solid', navStyle: 'bar' }), '#ffffff');
  });

  test('with a gradient both stops count: a light second stop turns the labels dark', () => {
    const deep = { ...DEFAULT_THEME, accent: '#4c1d95', accent2: '#fde68a', navStyle: 'bar' as const };
    assert.equal(accentInk({ ...deep, buttonStyle: 'solid' }), '#ffffff');
    assert.equal(accentInk({ ...deep, buttonStyle: 'gradient' }), '#0c0c0c');
  });
});

describe('contrastIssues', () => {
  test('flags text that does not read on the surface', () => {
    const issues = contrastIssues(normalizeTheme({ ...DEFAULT_THEME, text: '#2a2a35' }));
    assert.ok(issues.some((issue) => issue.pair === 'text' && issue.ratio < 4.5));
  });
});

describe('buildCss', () => {
  test('repaints the accent scale and both schemes', () => {
    const css = buildCss({ ...DEFAULT_THEME, accent: '#7c5cff', background: '#09090f' });
    assert.match(css, /html:root\{[^}]*--mantine-color-blue-6:#7c5cff;/);
    assert.match(css, /html:root\[data-mantine-color-scheme="dark"\]\{[^}]*--mantine-color-body:#09090f;/);
    assert.match(css, /html:root\[data-mantine-color-scheme="light"\]\{[^}]*--mantine-color-text:/);
  });

  test('status colours, the background image and the interface size only when set', () => {
    const plain = buildCss(DEFAULT_THEME);
    assert.doesNotMatch(plain, /--mantine-color-green-6|background-image|font-size/);
    const set = buildCss(normalizeTheme({ ...DEFAULT_THEME, success: '#22c55e', backgroundImage: '/bg.png', uiScale: 90 }));
    assert.match(set, /--mantine-color-green-6:#22c55e;/);
    assert.match(set, /--color-server-status-running:#22c55e;/);
    assert.match(set, /url\("\/bg\.png"\)/);
    assert.match(set, /html:root\{font-size:90%;\}/);
  });

  test('density scales Mantine spacing, comfortable leaves it alone', () => {
    assert.doesNotMatch(buildCss(DEFAULT_THEME), /--mantine-spacing-/);
    assert.match(buildCss({ ...DEFAULT_THEME, density: 'compact' }), /--mantine-spacing-md:0\.8rem;/);
  });

  test("the panel font option keeps core's font", () => {
    assert.doesNotMatch(buildCss({ ...DEFAULT_THEME, font: 'panel', headingFont: 'panel' }), /--mantine-font-family:/);
    assert.match(buildCss({ ...DEFAULT_THEME, font: 'inter' }), /--mantine-font-family:'Inter Variable'/);
    assert.match(buildCss({ ...DEFAULT_THEME, font: 'geist' }), /--mantine-font-family:'Geist Variable'/);
  });

  test('a hostile saved theme cannot break out of the stylesheet', () => {
    const css = buildCss(
      normalizeTheme({
        accent: '#fff;}body{display:none}',
        backgroundImage: 'https://x.y/a.png");}*{display:none}/*',
        font: "inter';}",
      }),
    );
    assert.doesNotMatch(css, /display:none/);
  });

  // the default look, a pale and a deep admin accent, with and without status colours
  const looks = {
    steel: DEFAULT_THEME,
    carbon: CARBON,
    pale: normalizeTheme({
      accent: '#ffe08a',
      accent2: '#fff3c4',
      success: '#b8f5c4',
      warning: '#ffe9a8',
      danger: '#ffb3b3',
    }),
    deep: normalizeTheme({ accent: '#2a1b6e', accent2: '#3b2a8f', success: '#14532d', danger: '#7f1d1d' }),
  };
  const pick = (css: string, scheme: 'dark' | 'light', name: string) => {
    const value = css.match(
      new RegExp(`\\[data-mantine-color-scheme="${scheme}"\\]\\{[^}]*${name}:(#[0-9a-f]{6});`),
    )?.[1];
    assert.ok(value, `${scheme} ${name}`);
    return value;
  };
  const worst = (c: string, papers: string[]) => Math.min(...papers.map((p) => contrastRatio(c, p)));

  test('text reads at 4.5:1 and indicators at 3:1 on the card and the page, in both schemes', () => {
    for (const [id, t] of Object.entries(looks)) {
      const css = buildCss(t);
      const light = lightBase(t);
      for (const [scheme, papers] of [
        ['dark', [t.surface, t.background]],
        ['light', [light.surface, light.background]],
      ] as const) {
        for (const [name, min] of [
          ['--mantine-color-placeholder', 4.5],
          ['--mantine-color-anchor', 4.5],
          ['--mantine-color-blue-text', 4.5],
          ['--mantine-color-error', 4.5],
          ['--zoron-accent-ui', 3],
          ['--zoron-control-edge', 3],
          ['--chart-series-1', 3],
        ] as const) {
          const ratio = worst(pick(css, scheme, name), [...papers]);
          assert.ok(ratio >= min, `${id} ${scheme} ${name}: ${ratio.toFixed(2)}`);
        }
      }
      for (const state of ['running', 'starting', 'offline']) {
        // Zoron's state chips print the state colour 75% over the text, on a 14% tint of it
        const c = pick(css, 'light', `--color-server-status-${state}`);
        const chip = worst(mix(c, light.text, 0.75), [mix(c, light.surface, 0.14), mix(c, light.background, 0.14)]);
        assert.ok(chip >= 4.5, `${id} ${state} chip: ${chip.toFixed(2)}`);
      }
    }
  });

  test("Steel's light mode takes its own accent: fills, links, rings and the label on them", () => {
    const css = buildCss(DEFAULT_THEME);
    assert.equal(pick(css, 'light', '--mantine-color-blue-filled'), '#116bb5');
    // link text also lands on the accent's own light tint, so it reads a step deeper
    assert.ok(contrastRatio(pick(css, 'light', '--mantine-color-anchor'), '#ffffff') >= 4.5);
    assert.equal(pick(css, 'light', '--zoron-accent-ui'), '#116bb5');
    assert.equal(pick(css, 'light', '--zoron-accent-ink'), '#ffffff');
    assert.equal(pick(css, 'light', '--mantine-color-body'), '#f3f4f6');
    assert.equal(pick(css, 'dark', '--mantine-color-blue-filled'), '#61a3e6');
    assert.deepEqual(contrastIssues(DEFAULT_THEME), []);
    // without a light accent the light block keeps the dark one's scale, as every theme before 1.0.11 did
    assert.doesNotMatch(buildCss(CARBON), /scheme="light"\]\{[^}]*--zoron-accent:/);
  });

  test('no colour the default look paints is violet (OKLCH h270 to 330)', () => {
    const hexes = buildCss(DEFAULT_THEME).match(/#[0-9a-f]{6}\b/g) ?? [];
    // Mantine's own status scales are core's, not the look's
    const own = hexes.filter((h) => !['#ebfbee', '#fff5f5', '#fff9db'].includes(h));
    assert.deepEqual(own.filter(isViolet), []);
  });

  test("Walnut and Signal bring their status colours; the other presets keep the site's", () => {
    const site = { ...DEFAULT_THEME, success: '#00aa00' };
    const preset = (id: string) => PRESETS.find((p) => p.id === id)?.look;
    assert.equal(applyPreset(site, preset('signal') ?? carbonLook).success, '#37ccac');
    assert.equal(applyPreset(site, preset('walnut') ?? carbonLook).warning, '#efbd24');
    assert.equal(applyPreset(site, carbonLook).success, '#00aa00');
    assert.equal(applyPreset(site, carbonLook).lightBackground, '');
    assert.equal(applyPreset(CARBON, preset('steel') ?? carbonLook).lightAccent, '#116bb5');
    // the jade Signal brought leaves with it; Steel then shows as picked with core's status colours
    const signal = applyPreset(site, preset('signal') ?? carbonLook);
    assert.equal(applyPreset(signal, preset('steel') ?? carbonLook).success, '');
  });

  test("the default look's dark accent and links stay as they were", () => {
    const css = buildCss(DEFAULT_THEME);
    assert.equal(pick(css, 'dark', '--zoron-accent-ui'), DEFAULT_THEME.accent);
    assert.match(
      css,
      new RegExp(`html:root\\{[^}]*--mantine-color-blue-4:${pick(css, 'dark', '--mantine-color-anchor')};`),
    );
    assert.notEqual(pick(css, 'light', '--zoron-accent-ui'), DEFAULT_THEME.accent);
  });

  test('filled status colours give their labels 4.5:1, darker or with dark labels, in the light scheme', () => {
    for (const [id, t] of Object.entries(looks)) {
      const css = buildCss(t);
      const white = lightBase(t).surface;
      for (const name of ['red', 'green', 'yellow', 'gray']) {
        const fill = pick(css, 'light', `--mantine-color-${name}-filled`);
        const dark = css.includes(`.mantine-Button-root[style*="--button-bg: var(--mantine-color-${name}-filled)"]`);
        const ratio = contrastRatio(dark ? '#0c0c0c' : white, fill);
        assert.ok(ratio >= 4.5, `${id} ${name}: ${ratio.toFixed(2)}`);
      }
    }
    // core's Stop (Mantine's red 6, 3.25:1) darkens to red 9; its yellow is too light for white at any shade
    const carbon = buildCss(CARBON);
    assert.equal(pick(carbon, 'light', '--mantine-color-red-filled'), '#c92a2a');
    assert.match(
      carbon,
      /scheme="light"\] \.mantine-Button-root\[style\*="--button-bg: var\(--mantine-color-yellow-filled\)"\]\{--button-color:#0c0c0c!important;\}/,
    );
  });

  test("every preset's muted text, links, controls and field edges read on the card and the page, both schemes", () => {
    for (const { id, look } of PRESETS) {
      const t = applyPreset(DEFAULT_THEME, look);
      const css = buildCss(t);
      const light = lightBase(t);
      for (const [scheme, s] of [
        ['dark', t],
        ['light', light],
      ] as const) {
        const ground = [s.surface, s.background];
        const papers = [...ground, mix(s.text, s.surface, 0.04), mix(s.text, s.background, 0.04)];
        const dimmed = worst(pick(css, scheme, '--mantine-color-dimmed'), papers);
        assert.ok(dimmed >= 4.5, `${id} ${scheme} dimmed: ${dimmed.toFixed(2)}`);
        for (const [name, min] of [
          ['--mantine-color-anchor', 4.5],
          ['--zoron-accent-ui', 3],
          ['--zoron-control-edge', 3],
        ] as const) {
          const ratio = worst(pick(css, scheme, name), ground);
          assert.ok(ratio >= min, `${id} ${scheme} ${name}: ${ratio.toFixed(2)}`);
        }
      }
    }
  });

  test("Mantine's green filled, which white labels read on at 3.45:1, gets dark labels in the dark scheme too", () => {
    const css = buildCss(DEFAULT_THEME);
    const fill = pick(css, 'dark', '--mantine-color-green-filled');
    assert.match(
      css,
      /scheme="dark"\] \.mantine-Button-root\[style\*="--button-bg: var\(--mantine-color-green-filled\)"\]\{--button-color:#0c0c0c!important;\}/,
    );
    assert.ok(contrastRatio('#0c0c0c', fill) >= 4.5);
  });

  test('a filled primary that does not stand off the card and the page at 3:1 gets an accent edge there', () => {
    const edge = (css: string, scheme: string) =>
      css.includes(`html:root[data-mantine-color-scheme="${scheme}"]:is([data-zoron-buttons="solid"]`);
    const carbon = buildCss(CARBON);
    // Steel's light mode has its own deeper accent, a fill at 5:1 on the page
    assert.equal(edge(buildCss(DEFAULT_THEME), 'light'), false);
    assert.equal(edge(carbon, 'light'), true);
    assert.equal(edge(carbon, 'dark'), false);
    assert.equal(edge(buildCss(looks.deep), 'dark'), true);
    // graphite's light fill is 3.17:1 on the page
    const graphite = PRESETS.find((p) => p.id === 'graphite')?.look;
    assert.ok(graphite);
    assert.equal(edge(buildCss(applyPreset(DEFAULT_THEME, graphite)), 'light'), false);
  });
});

describe('themeAttributes', () => {
  test('motion none turns off transitions, lift and the drift', () => {
    const attrs = themeAttributes({ ...DEFAULT_THEME, motion: 'none' });
    assert.equal(attrs.zoronTransition, 'none');
    assert.equal(attrs.zoronLift, 'off');
    assert.equal(attrs.zoronAnimate, 'off');
  });

  test('subtle motion plays every moving transition as the short fade and stops the drift', () => {
    for (const pageTransition of ['rise', 'fade', 'zoom'] as const) {
      const attrs = themeAttributes({ ...DEFAULT_THEME, motion: 'subtle', pageTransition, backdropAnimate: true });
      assert.equal(attrs.zoronTransition, 'subtle');
      assert.equal(attrs.zoronAnimate, 'off');
    }
    const still = themeAttributes({ ...DEFAULT_THEME, motion: 'subtle', pageTransition: 'none' });
    assert.equal(still.zoronTransition, 'none');
    assert.equal(themeAttributes({ ...DEFAULT_THEME, motion: 'full', pageTransition: 'rise' }).zoronTransition, 'rise');
  });

  test("the visitor's Reduce motion rests the site's motion only while the rail offers the switch", () => {
    assert.equal(parseMotionPref('reduce'), 'reduce');
    for (const raw of [null, '', 'full', 'none', '"reduce"']) assert.equal(parseMotionPref(raw), null);

    const offered = { ...DEFAULT_THEME, sidebar: 'rail', railMotionToggle: true, hoverLift: true } as const;
    const rested = themeAttributes(withMotionPref(offered, 'reduce'));
    assert.equal(rested.zoronMotion, 'none');
    assert.equal(rested.zoronTransition, 'none');
    assert.equal(rested.zoronLift, 'off');
    assert.equal(withMotionPref(offered, null), offered);
    assert.equal(withMotionPref({ ...offered, railMotionToggle: false }, 'reduce').motion, offered.motion);
    assert.equal(withMotionPref({ ...offered, sidebar: 'floating' }, 'reduce').motion, offered.motion);
  });

  test('a background image replaces the backdrop; an invisible texture is none', () => {
    const attrs = themeAttributes({ ...DEFAULT_THEME, backgroundImage: '/bg.png', patternOpacity: 0 });
    assert.equal(attrs.zoronBackdrop, 'image');
    assert.equal(attrs.zoronPattern, 'none');
  });

  test('the terminal frame is its own attribute', () => {
    assert.equal(themeAttributes(DEFAULT_THEME).zoronTermSkin, 'card');
    assert.equal(themeAttributes({ ...DEFAULT_THEME, terminalSkin: 'neon' }).zoronTermSkin, 'neon');
  });

  test('touch size and link style are their own attributes', () => {
    assert.equal(themeAttributes(DEFAULT_THEME).zoronTouch, 'standard');
    assert.equal(themeAttributes(DEFAULT_THEME).zoronLinks, 'underline');
    // a theme saved before 1.0.11 keeps hover links
    assert.equal(themeAttributes(normalizeTheme({ accent: CARBON.accent })).zoronLinks, 'hover');
    const opted = themeAttributes({ ...DEFAULT_THEME, touchSize: 'large', linkStyle: 'hover' });
    assert.equal(opted.zoronTouch, 'large');
    assert.equal(opted.zoronLinks, 'hover');
  });
});

describe('colour helpers', () => {
  test('toHexColor reads the formats people paste', () => {
    assert.equal(toHexColor('#ABC'), '#aabbcc');
    assert.equal(toHexColor('abc'), '#aabbcc');
    assert.equal(toHexColor(' 7C5CFF '), '#7c5cff');
    assert.equal(toHexColor('rgb(124, 92, 255)'), '#7c5cff');
    assert.equal(toHexColor('rgba(124 92 255 / 50%)'), '#7c5cff');
    assert.equal(toHexColor('rgb(300, 0, 0)'), null);
    assert.equal(toHexColor('tomato'), null);
  });

  test('hsl wraps hues and hits the primaries', () => {
    assert.equal(hsl(0, 100, 50), '#ff0000');
    assert.equal(hsl(480, 100, 50), '#00ff00');
    assert.equal(hsl(-120, 100, 50), '#0000ff');
  });

  test('contrastRatio is symmetric and spans 1 to 21', () => {
    assert.equal(contrastRatio('#000000', '#ffffff'), 21);
    assert.equal(contrastRatio('#ffffff', '#000000'), 21);
    assert.equal(contrastRatio('#7c5cff', '#7c5cff'), 1);
  });
});

describe('sameTheme', () => {
  test('ignores key order and notices any field', () => {
    const reversed = Object.fromEntries(Object.entries(DEFAULT_THEME).reverse()) as typeof DEFAULT_THEME;
    assert.ok(sameTheme(reversed, DEFAULT_THEME));
    assert.ok(!sameTheme({ ...DEFAULT_THEME, greeting: false }, DEFAULT_THEME));
  });

  test('compares the console lists by value, order included', () => {
    const a = normalizeTheme({ consoleCommands: ['list', 'save-all'], consoleMetrics: ['cpu'] });
    assert.ok(sameTheme(a, normalizeTheme({ consoleCommands: ['list', 'save-all'], consoleMetrics: ['cpu'] })));
    assert.ok(!sameTheme(a, normalizeTheme({ consoleCommands: ['save-all', 'list'], consoleMetrics: ['cpu'] })));
    assert.ok(!sameTheme(a, normalizeTheme({ consoleCommands: ['list', 'save-all'], consoleMetrics: ['disk'] })));
  });

  test('compares custom presets by value', () => {
    const a = normalizeTheme({ customPresets: [{ name: 'A', look: PRESETS[1].look }] });
    const b = normalizeTheme({ customPresets: [{ name: 'A', look: PRESETS[1].look }] });
    assert.ok(sameTheme(a, b));
    assert.ok(!sameTheme(a, normalizeTheme({ customPresets: [{ name: 'A', look: PRESETS[2].look }] })));
    assert.ok(!sameTheme(a, normalizeTheme({ customPresets: [{ name: 'B', look: PRESETS[1].look }] })));
  });
});

describe('terminalPalette', () => {
  test("'panel' keeps core's colours: no palette, no variables", () => {
    const theme = normalizeTheme({ terminalScheme: 'panel' });
    assert.equal(terminalPalette(theme, true), null);
    assert.equal(themeAttributes(theme).zoronTerminal, 'panel');
    assert.ok(!buildCss(theme).includes('--zoron-term-bg'));
  });

  test('a named scheme is the same in both modes', () => {
    const theme = normalizeTheme({ terminalScheme: 'nord' });
    assert.deepEqual(terminalPalette(theme, false), terminalPalette(theme, true));
    assert.equal(terminalPalette(theme, true)?.background, '#2e3440');
    assert.equal(themeAttributes(theme).zoronTerminal, 'custom');
  });

  test('every named scheme has sixteen colours, and the scheme groups list each scheme once', () => {
    for (const [name, palette] of Object.entries(NAMED_TERMINALS)) {
      assert.equal(palette.ansi.length, 16, name);
      // Solarized Light's published text is the lowest, at 4.1:1
      assert.ok(contrastRatio(palette.foreground, palette.background) >= 4, name);
    }
    const grouped = TERMINAL_SCHEME_GROUPS.flatMap((group) => [...group.schemes]);
    assert.deepEqual([...grouped].sort(), [...TERMINAL_SCHEMES].sort());
  });

  test('the retro screens stay readable in every colour but black', () => {
    for (const name of ['phosphor', 'amber'] as const) {
      const palette = NAMED_TERMINALS[name];
      palette.ansi.slice(1).forEach((colour, i) => {
        assert.ok(contrastRatio(colour, palette.background) >= 4.5, `${name} ${i + 1}`);
      });
    }
  });

  test("the flush frame leaves 'theme' on the canvas and a named scheme on its own background", () => {
    assert.match(buildCss(DEFAULT_THEME), /--zoron-term-flush:transparent;/);
    assert.match(buildCss(normalizeTheme({ terminalScheme: 'githubLight' })), /--zoron-term-flush:#ffffff;/);
  });

  test('the crt glow lights a dark screen only, whatever the mode', () => {
    const glow = (css: string, scheme: 'dark' | 'light') =>
      css.match(new RegExp(`\\[data-mantine-color-scheme="${scheme}"\\]\\{[^}]*--zoron-term-glow:([^;]*);`))?.[1];
    const themed = buildCss(DEFAULT_THEME);
    assert.match(glow(themed, 'dark') ?? '', /currentColor/);
    assert.equal(glow(themed, 'light'), 'none');
    const light = buildCss(normalizeTheme({ terminalScheme: 'githubLight' }));
    assert.equal(glow(light, 'dark'), 'none');
    assert.match(glow(buildCss(normalizeTheme({ terminalScheme: 'panel' })), 'dark') ?? '', /currentColor/);
  });

  test("'theme' colours read on their background in both modes for every preset", () => {
    for (const preset of PRESETS) {
      for (const dark of [true, false]) {
        const palette = terminalPalette(applyPreset(DEFAULT_THEME, preset.look), dark);
        assert.ok(palette);
        assert.equal(palette.ansi.length, 16);
        assert.ok(contrastRatio(palette.foreground, palette.background) >= 4.5, preset.id);
        for (const i of [1, 2, 3, 4, 5, 6, 9, 10, 11, 12, 13, 14]) {
          const ratio = contrastRatio(palette.ansi[i], palette.background);
          assert.ok(ratio >= 4.5, `${preset.id} ${dark ? 'dark' : 'light'} ${i}: ${ratio}`);
        }
      }
    }
  });

  test("'theme' takes the status colours when set", () => {
    const palette = terminalPalette(normalizeTheme({ danger: '#ff4d4f', success: '#52c41a' }), true);
    assert.equal(palette?.ansi[1], '#ff4d4f');
    assert.equal(palette?.ansi[2], '#52c41a');
  });
});
