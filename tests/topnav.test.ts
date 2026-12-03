import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  centredRoom,
  fitLinks,
  moreStart,
  serverPlace,
  type TopItem,
  topAreas,
} from '../frontend/src/elements/shell/topnav.ts';
import { DEFAULT_THEME, normalizeTheme, TOP_NAV_STYLES } from '../frontend/src/lib/theme.ts';

const link = (width: number): TopItem => ({ kind: 'link', width });
const rule: TopItem = { kind: 'divider', width: 13 };
const label: TopItem = { kind: 'label', width: 13 };

describe('fitLinks', () => {
  test('every link shows when the row has room, with no More button', () => {
    assert.equal(fitLinks([link(80), link(80), link(80)], 248, 70, 4), 3);
  });

  test('the links that do not fit leave room for the More button', () => {
    // 3 links take 248; in 240 the More button (70 + gap) leaves 166: two links (164)
    assert.equal(fitLinks([link(80), link(80), link(80)], 240, 70, 4), 2);
  });

  test('a section rule or label never ends the row: it goes into the menu with its links', () => {
    const items = [link(80), link(80), rule, link(80), link(80)];
    // room for the two links and the rule beside More, but not the link after it
    assert.equal(fitLinks(items, 260, 70, 4), 2);
    assert.equal(fitLinks([link(60), label, link(60)], 140, 50, 4), 1);
  });

  test('links a permission wrapper left empty take no room and no gap', () => {
    assert.equal(fitLinks([link(80), link(0), link(80)], 164, 70, 4), 3);
    // nor do they end the row
    assert.equal(fitLinks([link(80), link(0), link(80), link(80)], 200, 70, 4), 1);
  });

  test('nothing shows when not even one link fits beside More', () => {
    assert.equal(fitLinks([link(120), link(120)], 150, 70, 4), 0);
  });

  test('an empty menu fits anywhere', () => {
    assert.equal(fitLinks([], 0, 70, 4), 0);
  });
});

describe('moreStart', () => {
  test('the menu starts where the row stops, minus plain rules that would lead it', () => {
    assert.equal(moreStart(['link', 'link', 'divider', 'link'], 2), 3);
    assert.equal(moreStart(['link', 'divider', 'divider', 'link'], 1), 3);
  });

  test("a section's label heads its links in the menu", () => {
    assert.equal(moreStart(['link', 'label', 'link'], 1), 1);
  });

  test('nothing waits when the row shows everything', () => {
    assert.equal(moreStart(['link', 'link'], 2), 2);
  });
});

describe('centredRoom', () => {
  test('the wider side is kept on both sides, so the links sit at the centre', () => {
    // 1000 wide, sides 200 and 120, gaps 8: 1000 - 400 - 16
    assert.equal(centredRoom(1000, 200, 120, 8), 584);
    assert.equal(centredRoom(1000, 120, 200, 8), 584);
  });

  test('never below zero', () => {
    assert.equal(centredRoom(300, 200, 200, 8), 0);
  });
});

describe('serverPlace', () => {
  test("the one row styles keep core's server block behind the server chip, the others lead their link row with it", () => {
    assert.equal(serverPlace('bar'), 'popover');
    assert.equal(serverPlace('centred'), 'popover');
    assert.equal(serverPlace('tabs'), 'row');
    assert.equal(serverPlace('rail'), 'row');
  });
});

describe('topAreas', () => {
  test('the servers always, Admin for admins, the server a page is on', () => {
    assert.deepEqual(topAreas({ admin: false, server: null }), ['home']);
    assert.deepEqual(topAreas({ admin: true, server: null }), ['home', 'admin']);
    assert.deepEqual(topAreas({ admin: true, server: '25ef3d35' }), ['home', 'admin', 'server']);
    assert.deepEqual(topAreas({ admin: false, server: '25ef3d35' }), ['home', 'server']);
  });
});

describe('topNavStyle', () => {
  test("defaults to 'bar' and keeps the rail layout the default navigation", () => {
    assert.equal(DEFAULT_THEME.topNavStyle, 'bar');
    assert.equal(DEFAULT_THEME.sidebar, 'rail');
  });

  test('every style survives normalizing; anything else falls back to the default', () => {
    for (const style of TOP_NAV_STYLES) assert.equal(normalizeTheme({ topNavStyle: style }).topNavStyle, style);
    assert.equal(normalizeTheme({ topNavStyle: 'floating' }).topNavStyle, 'bar');
  });
});
