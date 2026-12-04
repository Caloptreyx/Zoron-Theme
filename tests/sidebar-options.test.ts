import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  navFolded,
  otherScheme,
  panelCollapsed,
  parseFoldedSections,
  phoneBarItems,
  railCurrent,
  railList,
  serverOf,
  shownParts,
  sidebarParts,
  splitSections,
  storedPanel,
  toggleSection,
  unfoldSection,
} from '../frontend/src/elements/shell/options.ts';
import {
  applyPreset,
  DEFAULT_THEME,
  MAX_LOGIN_LINKS,
  MAX_RAIL_SERVER_COUNT,
  normalizeTheme,
  PRESETS,
} from '../frontend/src/lib/theme.ts';

const server = (uuid: string) => ({ uuid, name: uuid });
const group = (uuid: string, serverOrder: string[]) => ({ uuid, name: uuid, order: 0, serverOrder });

describe('rail options in the theme', () => {
  test('a theme saved before them gets the rail exactly as it was', () => {
    const old = normalizeTheme({ accent: '#123456', sidebar: 'rail', navStyle: 'glow' });
    assert.equal(old.railFollowsNav, false);
    assert.equal(old.railPanelDefault, 'open');
    assert.equal(old.railPanelWidth, 'default');
    assert.equal(old.railLabels, false);
    assert.equal(old.railServers, 'all');
    assert.equal(old.railServerCount, 8);
    assert.equal(old.railSearch, true);
    assert.equal(old.railAdmin, true);
    assert.deepEqual(old.railLinks, []);
    assert.equal(old.railSchemeToggle, false);
    assert.equal(old.phoneNav, 'drawer');
  });

  test('unknown choices fall back, the count is clamped to whole servers', () => {
    const theme = normalizeTheme({
      railPanelDefault: 'half',
      railPanelWidth: '999px',
      railServers: 'some',
      railServerCount: 40,
      railSearch: 'yes',
      phoneNav: 'dock',
    });
    assert.equal(theme.railPanelDefault, 'open');
    assert.equal(theme.railPanelWidth, 'default');
    assert.equal(theme.railServers, 'all');
    assert.equal(theme.railServerCount, MAX_RAIL_SERVER_COUNT);
    assert.equal(theme.railSearch, true);
    assert.equal(theme.phoneNav, 'drawer');
    assert.equal(normalizeTheme({ railServerCount: -3 }).railServerCount, 0);
  });

  test('rail links keep only safe addresses with a label, at most four', () => {
    const links = normalizeTheme({
      railLinks: [
        { label: 'Status', url: 'https://status.example.com', icon: 'status' },
        { label: 'Bad', url: 'javascript:alert(1)', icon: 'link' },
        { label: '', url: '/docs', icon: 'docs' },
        { label: 'Docs', url: '/docs', icon: 'rocket' },
        { label: 'A', url: '/a', icon: 'link' },
        { label: 'B', url: '/b', icon: 'link' },
        { label: 'C', url: '/c', icon: 'link' },
      ],
    }).railLinks;
    assert.ok(links.length <= MAX_LOGIN_LINKS);
    assert.deepEqual(links[0], { label: 'Status', url: 'https://status.example.com', icon: 'status' });
    assert.deepEqual(links[1], { label: 'Docs', url: '/docs', icon: 'link' });
    assert.ok(links.every((link) => link.label !== '' && link.url !== 'javascript:alert(1)'));
  });

  test('a preset keeps the layout the site picked', () => {
    for (const sidebar of ['floating', 'docked'] as const) {
      const site = normalizeTheme({ ...DEFAULT_THEME, sidebar });
      for (const preset of PRESETS) assert.equal(applyPreset(site, preset.look).sidebar, sidebar, preset.id);
    }
  });
});

describe('rail rules', () => {
  test("the visitor's own toggle wins over the theme's default, which applies until they toggle", () => {
    assert.equal(panelCollapsed(storedPanel(null), { railPanelDefault: 'closed' }), true);
    assert.equal(panelCollapsed(storedPanel(null), { railPanelDefault: 'open' }), false);
    assert.equal(panelCollapsed(storedPanel('open'), { railPanelDefault: 'closed' }), false);
    assert.equal(panelCollapsed(storedPanel('collapsed'), { railPanelDefault: 'open' }), true);
    assert.equal(storedPanel('garbage'), null);
  });

  test('the current item keeps the classic look until it follows the link style', () => {
    assert.equal(railCurrent({ railFollowsNav: false, navStyle: 'glow' }), 'classic');
    for (const navStyle of ['pill', 'glow', 'bar', 'subtle'] as const)
      assert.equal(railCurrent({ railFollowsNav: true, navStyle }), navStyle);
  });

  test('what the rail lists: folders and loose servers up to the count, folders only, or nothing', () => {
    const servers = ['a', 'b', 'c', 'd', 'e'].map(server);
    const groups = [group('g', ['b'])];
    const all = railList(servers, groups, { railServers: 'all', railServerCount: 3 });
    assert.equal(all.folders, true);
    assert.deepEqual(
      all.loose.map((s) => s.uuid),
      ['a', 'c', 'd'],
    );
    assert.deepEqual(railList(servers, groups, { railServers: 'all', railServerCount: 0 }).loose, []);
    assert.deepEqual(railList(servers, groups, { railServers: 'folders', railServerCount: 8 }), {
      folders: true,
      loose: [],
    });
    assert.deepEqual(railList(servers, groups, { railServers: 'none', railServerCount: 8 }), {
      folders: false,
      loose: [],
    });
  });

  test('the scheme switch goes to the other scheme', () => {
    assert.equal(otherScheme('dark'), 'light');
    assert.equal(otherScheme('light'), 'dark');
  });

  test('the phone bar shows the current server only on its pages', () => {
    assert.deepEqual(phoneBarItems(serverOf('/server/ab12cd/files')), ['home', 'server', 'search', 'menu']);
    assert.equal(serverOf('/server/ab12cd'), 'ab12cd');
    assert.deepEqual(phoneBarItems(serverOf('/account')), ['home', 'search', 'menu']);
    assert.equal(serverOf('/servers'), null);
  });
});

describe('side navigation options', () => {
  test('an upgrading site keeps the rail as it was', () => {
    for (const theme of [DEFAULT_THEME, normalizeTheme({ accent: '#123456' })]) {
      assert.equal(theme.sidebar, 'rail');
      assert.equal(theme.navCollapse, 'toggle');
      assert.equal(theme.navGroups, 'flat');
      assert.equal(theme.serverBlock, 'top');
      assert.equal(theme.navFrame, 'flush');
      assert.equal(theme.navOrder, 'pages');
    }
  });

  test('folding: the visitor toggles, hover follows the pointer, never stays open', () => {
    const closed = { railPanelDefault: 'closed' } as const;
    assert.equal(navFolded('toggle', null, false, closed), true);
    assert.equal(navFolded('toggle', false, false, closed), false);
    // hover ignores both the stored toggle and the default
    assert.equal(navFolded('hover', false, false, { railPanelDefault: 'open' }), true);
    assert.equal(navFolded('hover', true, true, closed), false);
    assert.equal(navFolded('never', true, false, closed), false);
  });

  test('the sidebar lists pages or servers first', () => {
    assert.deepEqual(sidebarParts('pages'), ['pages', 'servers']);
    assert.deepEqual(sidebarParts('servers'), ['servers', 'pages']);
  });

  test('the second list waits until the first has everything, so it is never pushed down', () => {
    const all = { pages: true, servers: true };
    assert.deepEqual(shownParts('pages', all), ['pages', 'servers']);
    assert.deepEqual(shownParts('servers', all), ['servers', 'pages']);
    // only the first list's state matters: the second may still be loading, nothing is under it
    assert.deepEqual(shownParts('pages', { pages: false, servers: true }), ['pages']);
    assert.deepEqual(shownParts('pages', { pages: true, servers: false }), ['pages', 'servers']);
    assert.deepEqual(shownParts('servers', { pages: true, servers: false }), ['servers']);
  });

  test('the menu splits at its labelled dividers, links before the first one leading', () => {
    const label = (node: string) => (node.startsWith('#') ? node.slice(1) : null);
    assert.deepEqual(splitSections(['a', '#One', 'b', 'c', '#Two', 'd'], label), [
      { label: null, heading: null, items: ['a'] },
      { label: 'One', heading: '#One', items: ['b', 'c'] },
      { label: 'Two', heading: '#Two', items: ['d'] },
    ]);
    // no lead section when the menu opens with a heading, and an empty section keeps its heading
    assert.deepEqual(
      splitSections(['#One', '#Two', 'x'], label).map((section) => [section.label, section.items]),
      [
        ['One', []],
        ['Two', ['x']],
      ],
    );
    assert.deepEqual(splitSections([], label), []);
  });

  test('folded sections are kept per area and survive bad storage', () => {
    assert.deepEqual(parseFoldedSections(null), {});
    assert.deepEqual(parseFoldedSections('not json'), {});
    assert.deepEqual(parseFoldedSections('["System"]'), {});
    assert.deepEqual(
      parseFoldedSections(
        JSON.stringify({ admin: ['System', 'System', 4, 'x'.repeat(200)], server: 'Files', elsewhere: ['A'] }),
      ),
      { admin: ['System'] },
    );
    const once = toggleSection({}, 'admin', 'System');
    assert.deepEqual(once, { admin: ['System'] });
    assert.deepEqual(toggleSection(once, 'home', 'Account'), { admin: ['System'], home: ['Account'] });
    // unfolding the last one drops the area
    assert.deepEqual(toggleSection(once, 'admin', 'System'), {});
  });

  test('arriving on a page opens its folded section, and only that one', () => {
    const folded = { admin: ['System', 'Storage'] };
    assert.deepEqual(unfoldSection(folded, 'admin', 'Storage'), { admin: ['System'] });
    // nothing to open: the same object, so nothing is written
    assert.equal(unfoldSection(folded, 'admin', 'Nodes'), folded);
    assert.equal(unfoldSection(folded, 'server', 'System'), folded);
  });
});
