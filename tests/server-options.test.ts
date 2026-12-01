import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  appendLines,
  BLOCK_SIZE,
  dropGrid,
  plainLine,
  ringOffset,
  SHORTCUT_PATHS,
  shownShortcuts,
  stripShown,
} from '../frontend/src/elements/server/overview.ts';
import { GRID_COLUMNS, GRID_MAX_HEIGHT, GRID_MIN_WIDTH, sortGrid } from '../frontend/src/lib/grid.ts';
import {
  CLASSIC_OVERVIEW_BLOCKS,
  DEFAULT_THEME,
  MAX_OVERVIEW_CONSOLE_LINES,
  MAX_OVERVIEW_NOTES,
  MIN_OVERVIEW_CONSOLE_LINES,
  normalizeTheme,
  OVERVIEW_SECTIONS,
  OVERVIEW_SHORTCUTS,
  OVERVIEW_TEMPLATES,
  type OverviewItem,
  type OverviewSection,
  overviewTemplate,
  themeAttributes,
} from '../frontend/src/lib/theme.ts';

/** Every block once, inside the grid, no two overlapping. */
function assertValidGrid(grid: readonly OverviewItem[], label: string) {
  assert.equal(new Set(grid.map((item) => item.block)).size, grid.length, `${label}: a block twice`);
  for (const item of grid) {
    assert.ok(Number.isInteger(item.x) && Number.isInteger(item.w), `${label}: ${item.block} whole columns`);
    assert.ok(item.w >= GRID_MIN_WIDTH && item.x >= 0 && item.x + item.w <= GRID_COLUMNS, `${label}: ${item.block} width`);
    assert.ok(item.h >= 1 && item.h <= GRID_MAX_HEIGHT, `${label}: ${item.block} height`);
  }
  for (const a of grid) {
    for (const b of grid) {
      if (a === b) continue;
      const overlap = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
      assert.equal(overlap, false, `${label}: ${a.block} overlaps ${b.block}`);
    }
  }
}

const blocksOf = (grid: readonly OverviewItem[]) => sortGrid(grid).map((item) => item.block);

describe('server page options: defaults and old saves', () => {
  test("defaults keep today's overview, header, shortcuts and page frame", () => {
    assert.deepEqual(DEFAULT_THEME.overviewGrid, overviewTemplate(CLASSIC_OVERVIEW_BLOCKS, 'split'));
    assert.deepEqual(blocksOf(DEFAULT_THEME.overviewGrid), ['usage', 'activity', 'connect', 'glance', 'extensions']);
    assert.deepEqual(DEFAULT_THEME.overviewShortcuts, ['console', 'history']);
    assert.equal(DEFAULT_THEME.overviewHeroImage, '');
    assert.equal(DEFAULT_THEME.overviewNotes, '');
    assert.equal(DEFAULT_THEME.serverStrip, false);
    const attrs = themeAttributes(DEFAULT_THEME);
    assert.equal(attrs.zoronTabs, 'pill');
    assert.equal(attrs.zoronWidth, 'full');
    assert.equal(attrs.zoronPageTitle, 'large');
  });

  test('a theme saved before these options normalizes to the same overview', () => {
    const saved = normalizeTheme({ overviewHeader: 'banner', overviewUsage: 'graphs' });
    assert.deepEqual(saved.overviewGrid, DEFAULT_THEME.overviewGrid);
    assert.deepEqual(saved.overviewShortcuts, ['console', 'history']);
    assert.equal(saved.tabStyle, 'pill');
    assert.equal(saved.contentWidth, 'full');
    assert.equal(saved.pageTitle, 'large');
  });

  test('legacy overviewSections and overviewLayout only ever lay out the classic blocks and templates', () => {
    // a layout alone meant every block it had: the classic five, never the newer ones
    assert.deepEqual(
      normalizeTheme({ overviewLayout: 'split' }).overviewGrid,
      overviewTemplate(CLASSIC_OVERVIEW_BLOCKS, 'split'),
    );
    assert.deepEqual(
      normalizeTheme({ overviewLayout: 'stacked' }).overviewGrid,
      overviewTemplate(CLASSIC_OVERVIEW_BLOCKS, 'stacked'),
    );
    // newer block names were never saved in the old fields; they are not read from them either
    assert.deepEqual(blocksOf(normalizeTheme({ overviewSections: ['console', 'usage', 'notes'] }).overviewGrid), [
      'usage',
      'extensions',
    ]);
    // and a newer template name there falls back to the old default
    assert.deepEqual(
      normalizeTheme({ overviewLayout: 'focus' }).overviewGrid,
      overviewTemplate(CLASSIC_OVERVIEW_BLOCKS, 'split'),
    );
  });

  test('a saved grid keeps the new blocks where it put them', () => {
    const grid = [
      { block: 'console', x: 0, y: 0, w: 8, h: 2 },
      { block: 'commands', x: 8, y: 0, w: 4, h: 1 },
      { block: 'notes', x: 8, y: 1, w: 4, h: 1 },
    ];
    assert.deepEqual(normalizeTheme({ overviewGrid: grid, overviewExtensions: false }).overviewGrid, grid);
  });
});

describe('server page options: normalizeTheme', () => {
  test('header, usage, tabs, width and title are allow listed', () => {
    assert.equal(normalizeTheme({ overviewHeader: 'compact' }).overviewHeader, 'compact');
    assert.equal(normalizeTheme({ overviewHeader: 'hero' }).overviewHeader, 'hero');
    assert.equal(normalizeTheme({ overviewUsage: 'rings' }).overviewUsage, 'rings');
    assert.equal(normalizeTheme({ tabStyle: 'segmented' }).tabStyle, 'segmented');
    assert.equal(normalizeTheme({ tabStyle: 'folder' }).tabStyle, 'pill');
    assert.equal(normalizeTheme({ contentWidth: 'contained' }).contentWidth, 'contained');
    assert.equal(normalizeTheme({ contentWidth: 1280 }).contentWidth, 'full');
    assert.equal(normalizeTheme({ pageTitle: 'compact' }).pageTitle, 'compact');
    assert.equal(normalizeTheme({ pageTitle: 'huge' }).pageTitle, 'large');
    assert.equal(normalizeTheme({ serverStrip: 'yes' }).serverStrip, false);
    assert.equal(normalizeTheme({ serverStrip: true }).serverStrip, true);
  });

  test('the hero image passes SAFE_URL or keeps what it had; empty clears it', () => {
    assert.equal(normalizeTheme({ overviewHeroImage: '/assets/hero.webp' }).overviewHeroImage, '/assets/hero.webp');
    assert.equal(normalizeTheme({ overviewHeroImage: 'https://cdn.example/a.png' }).overviewHeroImage, 'https://cdn.example/a.png');
    for (const bad of ['javascript:alert(1)', '//evil.example/a.png', 'https://x/a.png") ; x', 'https://x/a b.png', 42]) {
      assert.equal(normalizeTheme({ overviewHeroImage: bad }).overviewHeroImage, '', String(bad));
    }
    const base = normalizeTheme({ overviewHeroImage: '/a.png' });
    assert.equal(normalizeTheme({ overviewHeroImage: 'url(x)' }, base).overviewHeroImage, '/a.png');
    assert.equal(normalizeTheme({ overviewHeroImage: '' }, base).overviewHeroImage, '');
  });

  test('shortcuts: known ones, each once, in the order saved', () => {
    assert.deepEqual(
      normalizeTheme({ overviewShortcuts: ['files', 'console', 'files', 'shell', 3, 'settings'] }).overviewShortcuts,
      ['files', 'console', 'settings'],
    );
    assert.deepEqual(normalizeTheme({ overviewShortcuts: [] }).overviewShortcuts, []);
    assert.deepEqual(normalizeTheme({ overviewShortcuts: 'console' }).overviewShortcuts, ['console', 'history']);
  });

  test('console lines are clamped whole numbers', () => {
    assert.equal(normalizeTheme({ overviewConsoleLines: 2 }).overviewConsoleLines, MIN_OVERVIEW_CONSOLE_LINES);
    assert.equal(normalizeTheme({ overviewConsoleLines: 500 }).overviewConsoleLines, MAX_OVERVIEW_CONSOLE_LINES);
    assert.equal(normalizeTheme({ overviewConsoleLines: 15.6 }).overviewConsoleLines, 16);
    assert.equal(normalizeTheme({ overviewConsoleLines: '15' }).overviewConsoleLines, 12);
  });

  test('notes are plain text: line breaks kept, control characters dropped, trimmed, capped by code points', () => {
    assert.equal(normalizeTheme({ overviewNotes: '  Rules\r\n1. Be kind\r2. No griefing\u0007\t ' }).overviewNotes, 'Rules\n1. Be kind\n2. No griefing');
    assert.equal(normalizeTheme({ overviewNotes: '<b>hi</b>' }).overviewNotes, '<b>hi</b>');
    const long = normalizeTheme({ overviewNotes: '😀'.repeat(MAX_OVERVIEW_NOTES + 5) }).overviewNotes;
    assert.equal([...long].length, MAX_OVERVIEW_NOTES);
    assert.ok(long.endsWith('😀'));
    assert.equal(normalizeTheme({ overviewNotes: ['x'] }).overviewNotes, '');
  });
});

describe('server page options: templates', () => {
  test('every template lays every set of blocks out validly', () => {
    const sets: OverviewSection[][] = [
      [...CLASSIC_OVERVIEW_BLOCKS],
      [...OVERVIEW_SECTIONS],
      ['notes', 'commands', 'activity', 'glance', 'connect', 'console'],
      [],
    ];
    for (const template of OVERVIEW_TEMPLATES) {
      for (const blocks of sets) assertValidGrid(overviewTemplate(blocks, template), `${template} of ${blocks.join()}`);
    }
  });

  test('focus: usage across, the console 8 wide beside a column led by the quick commands', () => {
    assert.deepEqual(overviewTemplate(CLASSIC_OVERVIEW_BLOCKS, 'focus'), [
      { block: 'usage', x: 0, y: 0, w: 12, h: 1 },
      { block: 'console', x: 0, y: 1, w: 8, h: 4 },
      { block: 'commands', x: 8, y: 1, w: 4, h: 1 },
      { block: 'activity', x: 8, y: 2, w: 4, h: 1 },
      { block: 'connect', x: 8, y: 3, w: 4, h: 1 },
      { block: 'glance', x: 8, y: 4, w: 4, h: 1 },
      { block: 'extensions', x: 0, y: 5, w: 12, h: 1 },
    ]);
    // a column longer than the console may be tall goes on in shared rows under it
    const grid = overviewTemplate([...OVERVIEW_SECTIONS], 'focus');
    assert.deepEqual(
      grid.find((item) => item.block === 'console'),
      { block: 'console', x: 0, y: 1, w: 8, h: GRID_MAX_HEIGHT },
    );
    assert.deepEqual(grid.find((item) => item.block === 'notes'), { block: 'notes', x: 0, y: 5, w: 12, h: 1 });
  });

  test('dashboard: usage across, then the console and the rest two a row', () => {
    assert.deepEqual(overviewTemplate(['usage', 'activity', 'connect', 'glance'], 'dashboard'), [
      { block: 'usage', x: 0, y: 0, w: 12, h: 1 },
      { block: 'console', x: 0, y: 1, w: 6, h: 1 },
      { block: 'activity', x: 6, y: 1, w: 6, h: 1 },
      { block: 'connect', x: 0, y: 2, w: 6, h: 1 },
      { block: 'glance', x: 6, y: 2, w: 6, h: 1 },
    ]);
    // an odd one out takes the row
    assert.deepEqual(overviewTemplate(['activity', 'connect'], 'dashboard').at(-1), {
      block: 'connect',
      x: 0,
      y: 2,
      w: 12,
      h: 1,
    });
  });

  test('a template applied to its own result changes nothing, so Studio reads it as picked', () => {
    for (const template of OVERVIEW_TEMPLATES) {
      for (const blocks of [[...CLASSIC_OVERVIEW_BLOCKS], [...OVERVIEW_SECTIONS]]) {
        const grid = overviewTemplate(blocks, template);
        assert.deepEqual(overviewTemplate(blocksOf(grid), template), grid, `${template} of ${blocks.length}`);
      }
    }
  });

  test('wide shares rows four at most, at whole equal widths; split keeps activity within the height limit', () => {
    const wide = overviewTemplate(['connect', 'glance', 'console', 'commands', 'notes'], 'wide');
    assert.deepEqual(
      wide.map(({ block, x, y, w }) => [block, x, y, w]),
      [
        ['connect', 0, 0, 4],
        ['glance', 4, 0, 4],
        ['console', 8, 0, 4],
        ['commands', 0, 1, 6],
        ['notes', 6, 1, 6],
      ],
    );
    const split = overviewTemplate(['activity', 'connect', 'glance', 'console', 'commands', 'notes'], 'split');
    assert.equal(split.find((item) => item.block === 'activity')?.h, GRID_MAX_HEIGHT);
  });

  test('new blocks join from the tray at their own size', () => {
    for (const block of OVERVIEW_SECTIONS) {
      const size = BLOCK_SIZE[block];
      assert.ok(size.w >= GRID_MIN_WIDTH && size.w <= GRID_COLUMNS && size.h >= 1 && size.h <= GRID_MAX_HEIGHT, block);
    }
    assert.deepEqual(
      dropGrid(DEFAULT_THEME.overviewGrid, 'console', { x: 0, y: 4 }).find((item) => item.block === 'console'),
      { block: 'console', x: 0, y: 4, w: 8, h: 2 },
    );
  });
});

describe('server page options: header shortcuts', () => {
  const all = Object.fromEntries(OVERVIEW_SHORTCUTS.map((s) => [s, true])) as Record<(typeof OVERVIEW_SHORTCUTS)[number], boolean>;

  test("the default is today's Console and History, History only where the panel has it", () => {
    assert.deepEqual(shownShortcuts(DEFAULT_THEME.overviewShortcuts, all), ['console', 'history']);
    assert.deepEqual(shownShortcuts(DEFAULT_THEME.overviewShortcuts, { ...all, history: false }), ['console']);
  });

  test("the theme's order, each only where allowed", () => {
    assert.deepEqual(
      shownShortcuts(['settings', 'files', 'console', 'backups'], { ...all, files: false, settings: true }),
      ['settings', 'console', 'backups'],
    );
    for (const shortcut of OVERVIEW_SHORTCUTS) assert.match(SHORTCUT_PATHS[shortcut], /^\/[a-z/]+$/);
  });
});

describe('server page options: ring meters', () => {
  test("the unfilled share of a 100 long ring, whole tenths, empty without a limit", () => {
    assert.equal(ringOffset(null), 100);
    assert.equal(ringOffset(Number.NaN), 100);
    assert.equal(ringOffset(0), 100);
    assert.equal(ringOffset(25), 75);
    assert.equal(ringOffset(33.333), 66.7);
    assert.equal(ringOffset(100), 0);
    assert.equal(ringOffset(180), 0);
    assert.equal(ringOffset(-4), 100);
  });
});

describe('server page options: console block lines', () => {
  test('escape sequences, carriage returns and control characters leave plain text', () => {
    assert.equal(plainLine('\u001b[33m[12:06]\u001b[0m Can\'t keep up!'), "[12:06] Can't keep up!");
    assert.equal(plainLine('\u001b[1;31mERROR\u001b[39;49m done'), 'ERROR done');
    assert.equal(plainLine('\u001b]0;window title\u0007>'), '>');
    assert.equal(plainLine('\u001b]8;;https://x\u001b\\link\u001b]8;;\u001b\\'), 'link');
    assert.equal(plainLine('Loading 10%\rLoading 90%\rLoaded'), 'Loaded');
    assert.equal(plainLine('done\r'), 'done');
    assert.equal(plainLine('a\tb\u0000\u0008   '), 'a  b');
    assert.equal(plainLine('\u001b[?25l\u001b[2K> '), '>');
  });

  test('chunks split into lines, a closing break ends a line, the newest kept', () => {
    assert.deepEqual(appendLines([], ['one\ntwo\n', 'three'], 10), ['one', 'two', 'three']);
    assert.deepEqual(appendLines(['a', 'b'], ['', 'c'], 3), ['b', '', 'c']);
    assert.deepEqual(appendLines(['a'], ['b\r\n'], 5), ['a', 'b']);
    const many = Array.from({ length: 30 }, (_, i) => `line ${i}`);
    assert.deepEqual(appendLines([], many, 20), many.slice(10));
  });
});

describe('server page options: the server strip', () => {
  test('on every server sub page, never on the first page, the console or outside a server', () => {
    for (const path of ['/server/a1b2c3d4/files', '/server/a1b2c3d4/files/edit/x.yml', '/server/a1b2c3d4/console/history'])
      assert.equal(stripShown(path), true, path);
    for (const path of ['/server/a1b2c3d4', '/server/a1b2c3d4/', '/server/a1b2c3d4/terminal', '/server/a1b2c3d4/terminal/', '/', '/admin/servers', '/servers'])
      assert.equal(stripShown(path), false, path);
  });
});
