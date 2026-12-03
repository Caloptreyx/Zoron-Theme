import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  applyLayoutPreset,
  applyPreset,
  DEFAULT_THEME,
  HOME_GROUP_BY,
  HOME_LAYOUTS,
  LAYOUT_KEYS,
  LAYOUT_PRESET_IDS,
  LAYOUT_PRESETS,
  layoutPresetOf,
  LOOK_KEYS,
  NAV_COLLAPSES,
  NAV_FRAMES,
  NAV_GROUPS,
  NAV_ORDERS,
  normalizeTheme,
  pickLook,
  PRESETS,
  sameTheme,
  SERVER_BLOCKS,
  SIDEBARS,
  TOP_NAV_STYLES,
  withMotionPref,
  ZORON_NAVS,
  type ZoronTheme,
} from '../frontend/src/lib/theme.ts';

/** The fields 2.0 adds, each with its allow list; the first entry of each list is the default. */
const NEW_CHOICES = {
  topNavStyle: TOP_NAV_STYLES,
  navCollapse: NAV_COLLAPSES,
  navGroups: NAV_GROUPS,
  navOrder: NAV_ORDERS,
  serverBlock: SERVER_BLOCKS,
  navFrame: NAV_FRAMES,
  homeGroupBy: HOME_GROUP_BY,
} as const;
const NEW_FIELDS = Object.keys(NEW_CHOICES) as (keyof typeof NEW_CHOICES)[];

/** What a site saved before 2.0 shows for each 2.0 field: today's behaviour. */
const TODAY = {
  sidebar: 'rail',
  homeLayout: 'cards',
  navCollapse: 'toggle',
  navGroups: 'flat',
  navOrder: 'pages',
  serverBlock: 'top',
  topNavStyle: 'bar',
  navFrame: 'flush',
  homeGroupBy: 'folder',
} as const;

/** Hostile values a hand edited or forged theme could carry for a choice. */
const HOSTILE = ['', 'Rail', 'top"]{}', 'floating;display:none', 1, true, null, ['top'], { top: 1 }, 'constructor'];

/** Carbon's look and the option values a site had before 1.0.11 (LEGACY_THEME), as a stored theme falls back to. */
const LEGACY = normalizeTheme({ accent: PRESETS.find((p) => p.id === 'carbon')?.look.accent });

/** The devpanel's stored theme before 2.0.0, as Studio saved it (a 1.0.10 era shape: no 1.0.11 field yet). */
const DEVPANEL: Record<string, unknown> = {"accent": "#fafafa", "accent2": "#a1a1aa", "background": "#000000", "surface": "#0a0a0a", "text": "#ededed", "success": "", "warning": "", "danger": "", "lightBackground": "", "lightSurface": "", "lightText": "", "backdrop": "aurora", "backdropIntensity": 22, "backdropAnimate": true, "pattern": "grid", "patternOpacity": 25, "backgroundImage": "", "backgroundDim": 70, "surfaceStyle": "outline", "surfaceOpacity": 100, "blur": 0, "borderStrength": 56, "shadow": "none", "radius": 12, "controlRadius": 8, "sidebar": "floating", "density": "comfortable", "uiScale": 97, "buttonStyle": "soft", "navStyle": "glow", "glow": 0, "font": "inter", "headingFont": "inter", "monoFont": "geistMono", "headingWeight": 600, "gradientTitles": false, "motion": "full", "pageTransition": "fade", "hoverLift": true, "greeting": true, "homePage": true, "homeLayout": "cards", "homeGroups": false, "homeLayoutChoice": true, "tileGlyphs": true, "serverOverview": true, "overviewGrid": [{"block": "usage", "x": 0, "y": 0, "w": 12, "h": 1}, {"block": "connect", "x": 0, "y": 1, "w": 12, "h": 1}], "overviewUsage": "graphs", "overviewActivityCount": 8, "overviewHeader": "plain", "overviewDescription": true, "overviewExtensions": false, "consolePage": true, "terminalScheme": "theme", "terminalSkin": "card", "terminalLineHeight": 120, "consoleHighlight": true, "terminalUserChoice": true, "consoleMetrics": ["cpu", "memory", "disk", "netIn", "netOut"], "consoleGraphs": "area", "consoleInspector": "right", "consoleBar": ["identity", "power"], "consoleFooter": ["metrics"], "consoleChips": "prompt", "consoleDetailsOpen": "asked", "consoleDensity": "comfortable", "consoleCommands": [], "loginLinks": [], "emailTemplates": false, "emailSync": true, "emailLogo": "https://avatars.githubusercontent.com/u/272030991?s=200&v=4", "emailFooter": "insert note", "customPresets": []};

/** A theme as 1.0.11's Studio saved it: every 1.0.11 field, none of 2.0's, with options away from the defaults. */
const SAVED_1_0_11: Record<string, unknown> = {"accent": "#4f9d8a", "accent2": "#2f6f8f", "background": "#0d0e10", "surface": "#161718", "text": "#e6e8ea", "success": "", "warning": "", "danger": "", "lightBackground": "#f3f4f6", "lightSurface": "#ffffff", "lightText": "#17181a", "lightAccent": "#1d6b5a", "backdrop": "mesh", "backdropIntensity": 0, "backdropAnimate": false, "pattern": "none", "patternOpacity": 0, "backgroundImage": "", "backgroundDim": 70, "surfaceStyle": "solid", "surfaceOpacity": 100, "blur": 0, "borderStrength": 55, "shadow": "soft", "radius": 10, "controlRadius": 8, "sidebar": "rail", "density": "compact", "uiScale": 100, "buttonStyle": "solid", "navStyle": "bar", "glow": 0, "font": "geist", "headingFont": "geist", "monoFont": "geistMono", "headingWeight": 600, "gradientTitles": false, "motion": "full", "pageTransition": "fade", "hoverLift": true, "greeting": true, "homePage": true, "homeLayout": "list", "homeGroups": true, "homeLayoutChoice": true, "tileGlyphs": true, "serverOverview": true, "overviewGrid": [{"block": "usage", "x": 0, "y": 0, "w": 12, "h": 1}, {"block": "activity", "x": 0, "y": 1, "w": 7, "h": 2}, {"block": "connect", "x": 7, "y": 1, "w": 5, "h": 1}, {"block": "glance", "x": 7, "y": 2, "w": 5, "h": 1}, {"block": "extensions", "x": 0, "y": 3, "w": 12, "h": 1}], "overviewUsage": "bars", "overviewActivityCount": 8, "overviewHeader": "banner", "overviewDescription": true, "overviewExtensions": true, "consolePage": true, "terminalScheme": "theme", "terminalSkin": "card", "terminalLineHeight": 120, "consoleHighlight": true, "terminalUserChoice": true, "consoleMetrics": ["cpu", "memory", "disk", "netIn", "netOut"], "consoleGraphs": "area", "consoleInspector": "right", "consoleBar": ["identity", "metrics", "power"], "consoleFooter": [], "consoleChips": "prompt", "consoleDetailsOpen": "wide", "consoleDensity": "comfortable", "consoleCommands": [], "loginLinks": [], "emailTemplates": false, "emailSync": true, "emailLogo": "", "emailFooter": "", "customPresets": [], "railFollowsNav": true, "railPanelDefault": "closed", "railPanelWidth": "wide", "railLabels": true, "railServers": "folders", "railServerCount": 8, "railSearch": true, "railAdmin": true, "railLinks": [], "railSchemeToggle": false, "phoneNav": "bar", "overviewHeroImage": "", "overviewShortcuts": ["console", "history"], "overviewConsoleLines": 12, "overviewNotes": "", "tabStyle": "underline", "contentWidth": "full", "pageTitle": "large", "serverStrip": false, "loginLayout": "centred", "loginImage": "", "loginImageLight": "", "loginDim": 55, "loginLogoSize": "medium", "loginLogoPlace": "form", "loginTitle": "", "loginSubtitle": "", "loginFooter": "", "loginLinksPlace": "logo", "loginButtons": "theme", "tileLogos": false, "tileColors": "accent", "loginHeading": "core", "linkStyle": "hover", "touchSize": "large", "railMotionToggle": true, "consoleFigureStyle": "stacked"};

/** The fields 1.0.11 added; a theme saved before it lacks them. */
const FIELDS_1_0_11 = [
  'lightAccent',
  'tileColors',
  'loginHeading',
  'linkStyle',
  'touchSize',
  'railMotionToggle',
  'consoleFigureStyle',
  'railFollowsNav',
] as const;

describe('2.0 fields', () => {
  test("defaults are today's behaviour, for nothing stored and for a stored theme alike", () => {
    for (const [key, value] of Object.entries(TODAY)) {
      assert.equal(DEFAULT_THEME[key as keyof ZoronTheme], value, key);
      assert.equal(normalizeTheme({})[key as keyof ZoronTheme], value, key);
      assert.equal(normalizeTheme({ accent: '#123456' })[key as keyof ZoronTheme], value, key);
      assert.equal(LEGACY[key as keyof ZoronTheme], value, key);
    }
    for (const field of NEW_FIELDS) assert.equal(DEFAULT_THEME[field], NEW_CHOICES[field][0], field);
  });

  test('every allow listed value is kept, stored or not', () => {
    for (const field of NEW_FIELDS) {
      for (const value of NEW_CHOICES[field]) {
        assert.equal(normalizeTheme({ [field]: value })[field], value, `${field}: ${value}`);
        assert.equal(normalizeTheme({ accent: '#123456', [field]: value })[field], value, `${field}: ${value}`);
      }
    }
    for (const sidebar of SIDEBARS) assert.equal(normalizeTheme({ sidebar }).sidebar, sidebar);
    for (const homeLayout of HOME_LAYOUTS) assert.equal(normalizeTheme({ homeLayout }).homeLayout, homeLayout);
  });

  test('unknown or hostile values fall back to the default, or to the draft being edited', () => {
    for (const field of [...NEW_FIELDS, 'sidebar', 'homeLayout'] as const) {
      for (const value of HOSTILE) {
        assert.equal(normalizeTheme({ [field]: value })[field], DEFAULT_THEME[field], `${field}: ${String(value)}`);
      }
    }
    const draft = normalizeTheme({ sidebar: 'top', topNavStyle: 'tabs', homeLayout: 'board', homeGroupBy: 'node' });
    const kept = normalizeTheme({ sidebar: 'side', topNavStyle: 'TABS', homeLayout: 'grid', homeGroupBy: 7 }, draft);
    assert.equal(kept.sidebar, 'top');
    assert.equal(kept.topNavStyle, 'tabs');
    assert.equal(kept.homeLayout, 'board');
    assert.equal(kept.homeGroupBy, 'node');
  });

  test('sameTheme notices every 2.0 field', () => {
    for (const field of NEW_FIELDS) {
      const other = normalizeTheme({ ...DEFAULT_THEME, [field]: NEW_CHOICES[field][1] });
      assert.ok(!sameTheme(other, DEFAULT_THEME), field);
      assert.ok(sameTheme(other, normalizeTheme({ ...DEFAULT_THEME, [field]: NEW_CHOICES[field][1] })), field);
    }
    for (const sidebar of SIDEBARS.slice(1)) assert.ok(!sameTheme({ ...DEFAULT_THEME, sidebar }, DEFAULT_THEME));
    for (const homeLayout of HOME_LAYOUTS.slice(1))
      assert.ok(!sameTheme({ ...DEFAULT_THEME, homeLayout }, DEFAULT_THEME));
  });

  test("the visitor's Reduce motion works in every Zoron layout, never in core's sidebars", () => {
    for (const sidebar of SIDEBARS) {
      const offered = { ...DEFAULT_THEME, sidebar, railMotionToggle: true };
      const zoron = (ZORON_NAVS as readonly string[]).includes(sidebar);
      assert.equal(withMotionPref(offered, 'reduce').motion, zoron ? 'none' : 'full', sidebar);
      assert.equal(withMotionPref(offered, null), offered, sidebar);
      assert.equal(withMotionPref({ ...offered, railMotionToggle: false }, 'reduce').motion, 'full', sidebar);
    }
    assert.deepEqual([...ZORON_NAVS], ['rail', 'sidebar', 'dock', 'top']);
  });
});

describe('migrations', () => {
  /** Every value `stored` holds that normalizeTheme() knows, as the theme `normalized` carries it. */
  function assertKept(stored: Record<string, unknown>, normalized: ZoronTheme) {
    for (const [key, value] of Object.entries(stored)) {
      if (key in DEFAULT_THEME) assert.deepEqual(normalized[key as keyof ZoronTheme], value, key);
    }
  }

  test("the devpanel's theme from before 2.0: every stored value kept, the gaps as it showed them", () => {
    const theme = normalizeTheme(DEVPANEL);
    assertKept(DEVPANEL, theme);
    assert.equal(theme.sidebar, 'floating');
    // 1.0.11's fields it lacks are Carbon's era values, not Steel's
    for (const key of FIELDS_1_0_11) assert.deepEqual(theme[key], LEGACY[key], key);
    assert.equal(theme.lightAccent, '');
    assert.equal(theme.tileColors, 'hash');
    assert.equal(theme.loginHeading, 'core');
    assert.equal(theme.linkStyle, 'hover');
    assert.equal(theme.railFollowsNav, false);
    for (const [key, value] of Object.entries(TODAY)) {
      if (!(key in DEVPANEL)) assert.equal(theme[key as keyof ZoronTheme], value, key);
    }
    // a round trip through a save is stable
    assert.ok(sameTheme(normalizeTheme(JSON.parse(JSON.stringify(theme))), theme));
  });

  test('a theme saved by 1.0.11: every stored value kept, the 2.0 fields as it showed them', () => {
    for (const field of NEW_FIELDS) assert.equal(field in SAVED_1_0_11, false, field);
    const theme = normalizeTheme(SAVED_1_0_11);
    assertKept(SAVED_1_0_11, theme);
    for (const [key, value] of Object.entries(TODAY)) {
      if (!(key in SAVED_1_0_11)) assert.equal(theme[key as keyof ZoronTheme], value, key);
    }
    assert.equal(theme.sidebar, 'rail');
    assert.equal(theme.homeLayout, 'list');
    assert.equal(theme.lightAccent, '#1d6b5a');
    assert.equal(theme.linkStyle, 'hover');
    assert.equal(theme.tileColors, 'accent');
  });

  test('a theme saved by 1.0.10 (no 1.0.11 or 2.0 field) gets Carbon era values and today’s layout', () => {
    const saved: Record<string, unknown> = { ...DEVPANEL };
    for (const key of ['sidebar', 'homeLayout']) delete saved[key];
    const theme = normalizeTheme(saved);
    assertKept(saved, theme);
    for (const key of FIELDS_1_0_11) assert.deepEqual(theme[key], LEGACY[key], key);
    for (const [key, value] of Object.entries(TODAY)) assert.equal(theme[key as keyof ZoronTheme], value, key);
  });

  test('nothing stored under an unknown key survives', () => {
    for (const stored of [DEVPANEL, SAVED_1_0_11]) {
      // JSON.parse makes `__proto__` an own key, as a stored theme read from the database would carry it
      const forged: unknown = JSON.parse(
        JSON.stringify(stored).replace(
          /^\{/,
          '{"__proto__":{"polluted":true},"constructor":"x","evil":"<script>","railStyle":"x","navStyles":[1],',
        ),
      );
      const theme = normalizeTheme(forged);
      assert.deepEqual(Object.keys(theme).sort(), Object.keys(DEFAULT_THEME).sort());
      assert.equal(Object.getPrototypeOf(theme), Object.prototype);
      assert.equal((theme as unknown as Record<string, unknown>).polluted, undefined);
    }
  });
});

describe('layout presets', () => {
  test('a layout sets exactly the layout fields, and only values normalizeTheme() keeps', () => {
    assert.equal(new Set(LAYOUT_KEYS).size, LAYOUT_KEYS.length);
    assert.deepEqual(
      LAYOUT_PRESETS.map((p) => p.id),
      [...LAYOUT_PRESET_IDS],
    );
    for (const { id, layout } of LAYOUT_PRESETS) {
      assert.deepEqual(Object.keys(layout).sort(), [...LAYOUT_KEYS].sort(), id);
      const applied = applyLayoutPreset(DEFAULT_THEME, id);
      for (const key of LAYOUT_KEYS) assert.equal(applied[key], layout[key], `${id}.${key}`);
      assert.equal(layoutPresetOf(applied), id);
    }
  });

  test("Classic is today's layout, so the default and a site that never changed it read as Classic", () => {
    assert.equal(layoutPresetOf(DEFAULT_THEME), 'classic');
    assert.equal(layoutPresetOf(normalizeTheme({ accent: '#123456' })), 'classic');
    assert.equal(layoutPresetOf(normalizeTheme(DEVPANEL)), null);
    assert.equal(layoutPresetOf(normalizeTheme(SAVED_1_0_11)), null);
    assert.ok(sameTheme(applyLayoutPreset(DEFAULT_THEME, 'classic'), DEFAULT_THEME));
  });

  test('every layout is its own: Zoron navigation, a servers page of its own, no near duplicates', () => {
    for (const { id, layout } of LAYOUT_PRESETS)
      assert.ok((ZORON_NAVS as readonly string[]).includes(layout.sidebar), id);
    assert.equal(new Set(LAYOUT_PRESETS.map((p) => p.layout.homeLayout)).size, LAYOUT_PRESETS.length);
    assert.equal(new Set(LAYOUT_PRESETS.map((p) => `${p.layout.sidebar}/${p.layout.topNavStyle}`)).size, 5);
    for (const a of LAYOUT_PRESETS) {
      for (const b of LAYOUT_PRESETS) {
        if (a === b) continue;
        const differ = LAYOUT_KEYS.filter((key) => a.layout[key] !== b.layout[key]);
        assert.ok(differ.length >= 2, `${a.id} and ${b.id} differ in ${differ.join(', ')}`);
      }
    }
  });

  test('a layout keeps the look and every other option; switching layouts leaves nothing of the last behind', () => {
    const carbon = PRESETS.find((p) => p.id === 'carbon');
    assert.ok(carbon);
    const site = normalizeTheme({
      ...applyPreset(DEFAULT_THEME, carbon.look),
      greeting: false,
      railServers: 'folders',
      railMotionToggle: true,
      overviewHeader: 'hero',
      customPresets: [{ name: 'Mine', look: PRESETS[3].look }],
    });
    for (const id of LAYOUT_PRESET_IDS) {
      const applied = applyLayoutPreset(site, id);
      for (const key of Object.keys(DEFAULT_THEME) as (keyof ZoronTheme)[]) {
        if ((LAYOUT_KEYS as readonly string[]).includes(key)) continue;
        assert.deepEqual(applied[key], site[key], `${id}: ${key}`);
      }
    }
    const docked = applyLayoutPreset(site, 'dock');
    const launcher = applyLayoutPreset(docked, 'launcher');
    assert.equal(launcher.navFrame, 'flush');
    assert.equal(launcher.navCollapse, 'toggle');
    assert.equal(launcher.serverBlock, 'top');
  });

  test('a look preset never changes the layout; a layout never changes the look', () => {
    assert.deepEqual(
      LOOK_KEYS.filter((key) => (LAYOUT_KEYS as readonly string[]).includes(key)),
      ['sidebar'],
    );
    for (const id of LAYOUT_PRESET_IDS) {
      const laid = applyLayoutPreset(DEFAULT_THEME, id);
      for (const preset of PRESETS) {
        const looked = applyPreset(laid, preset.look);
        assert.equal(layoutPresetOf(looked), id, `${preset.id} over ${id}`);
      }
      const { sidebar: _a, ...look } = pickLook(laid);
      const { sidebar: _b, ...before } = pickLook(DEFAULT_THEME);
      assert.deepEqual(look, before, id);
    }
  });

  test('any layout field changed after picking reads as a layout of its own', () => {
    for (const id of LAYOUT_PRESET_IDS) {
      const laid = applyLayoutPreset(DEFAULT_THEME, id);
      assert.equal(layoutPresetOf({ ...laid, railLabels: !laid.railLabels }), null, id);
      assert.equal(layoutPresetOf({ ...laid, homeGroups: !laid.homeGroups }), null, id);
      assert.equal(layoutPresetOf({ ...laid, sidebar: 'floating' }), null, id);
    }
  });
});
