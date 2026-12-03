import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  barLayout,
  barNarrowAt,
  bufferText,
  commandOf,
  logFileName,
  MAX_COMMAND,
  MAX_COMMAND_SERVERS,
  MAX_COMMANDS,
  normalizeCommandMap,
  parseCommands,
  placeBarItem,
  placed,
  SCHEME_STEP,
  schemeInk,
  shownBarItems,
  toggleBar,
  withCommand,
  withServerCommands,
} from '../frontend/src/elements/console/console.ts';
import { contrastRatio, mix } from '../frontend/src/lib/color.ts';
import { type ConsoleBarItem, DEFAULT_THEME, TERMINAL_SCHEMES, terminalPalette } from '../frontend/src/lib/theme.ts';

describe('console page', () => {
  test('a command is one trimmed line within the limit', () => {
    assert.equal(commandOf('  say hi  '), 'say hi');
    assert.equal(commandOf('   '), null);
    assert.equal(commandOf('stop\nop me'), null);
    assert.equal(commandOf('x'.repeat(MAX_COMMAND)), 'x'.repeat(MAX_COMMAND));
    assert.equal(commandOf('x'.repeat(MAX_COMMAND + 1)), null);
    assert.equal(commandOf(42), null);
  });

  test('saved commands survive anything storage holds', () => {
    assert.deepEqual(parseCommands(null), []);
    assert.deepEqual(parseCommands('{not json'), []);
    assert.deepEqual(parseCommands('{"0":"list"}'), []);
    assert.deepEqual(parseCommands(JSON.stringify(['list', 3, ' list ', '', 'a\u0007b', 'save-all'])), [
      'list',
      'save-all',
    ]);
    const many = Array.from({ length: MAX_COMMANDS + 5 }, (_, i) => `cmd ${i}`);
    assert.equal(parseCommands(JSON.stringify(many)).length, MAX_COMMANDS);
  });

  test('adding refuses repeats and a full list', () => {
    assert.deepEqual(withCommand(['list'], ' save-all '), ['list', 'save-all']);
    assert.equal(withCommand(['list'], 'list'), null);
    assert.equal(withCommand(['list'], ''), null);
    const full = Array.from({ length: MAX_COMMANDS }, (_, i) => `cmd ${i}`);
    assert.equal(withCommand(full, 'one more'), null);
  });

  test("the account's map keeps valid lists under server uuids only", () => {
    const a = '0b9e7c2c-6f1e-4d5a-9c3b-1a2b3c4d5e6f';
    const b = '1c8f6d3d-7a2f-4e6b-8d4c-2b3c4d5e6f70';
    assert.deepEqual(normalizeCommandMap(null), {});
    assert.deepEqual(normalizeCommandMap(['list']), {});
    assert.deepEqual(
      normalizeCommandMap({
        [a.toUpperCase()]: ['list', 'list', ' save-all ', 7],
        [a]: ['ignored, the key came already'],
        [b]: [],
        'not-a-uuid': ['list'],
        '__proto__': ['list'],
      }),
      { [a]: ['list', 'save-all'] },
    );
  });

  test('saving a server moves it last, an empty list removes it, the oldest goes past the limit', () => {
    const uuid = (i: number) => `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`;
    const map = withServerCommands(withServerCommands({}, uuid(1), ['list']), uuid(2), ['stop']);
    assert.deepEqual(Object.keys(withServerCommands(map, uuid(1), ['list', 'say hi'])), [uuid(2), uuid(1)]);
    assert.deepEqual(withServerCommands(map, uuid(1), []), { [uuid(2)]: ['stop'] });
    assert.deepEqual(withServerCommands(map, 'nope', ['list']), map);
    let full = {};
    for (let i = 0; i < MAX_COMMAND_SERVERS; i++) full = withServerCommands(full, uuid(i), ['list']);
    const next = withServerCommands(full, uuid(MAX_COMMAND_SERVERS), ['list']);
    assert.equal(Object.keys(next).length, MAX_COMMAND_SERVERS);
    assert.equal(uuid(0) in next, false);
    assert.equal(uuid(MAX_COMMAND_SERVERS) in next, true);
  });

  test('the log is named after the server, safe for any file system', () => {
    const at = new Date(2026, 9, 7, 9, 5);
    assert.equal(logFileName('My Server', at), 'My-Server-2026-10-07-0905.log');
    assert.equal(logFileName('a/b:c*?', at), 'a-b-c-2026-10-07-0905.log');
    assert.equal(logFileName('..hidden', at), 'hidden-2026-10-07-0905.log');
    assert.equal(logFileName(' <> ', at), 'console-2026-10-07-0905.log');
  });

  test('wrapped rows rejoin their line and trailing blanks go', () => {
    const lines = [
      { text: 'first', wrapped: false },
      { text: 'long line ', wrapped: false },
      { text: 'continued', wrapped: true },
      { text: '', wrapped: false },
      { text: '   ', wrapped: false },
    ];
    assert.equal(bufferText(lines), 'first\nlong line continued\n');
    assert.equal(bufferText([{ text: ' ', wrapped: false }]), '');
    assert.equal(bufferText([{ text: 'orphan', wrapped: true }]), 'orphan\n');
  });

  test('the default bar is the grid the page always had', () => {
    assert.deepEqual(barLayout(['identity', 'metrics', 'power'], true), {
      wide: {
        areas: '"id meters power toggle"',
        columns: 'minmax(0, auto) minmax(0, 1fr) auto auto',
      },
      narrow: { areas: '"id power toggle" "meters meters meters"', columns: 'minmax(0, 1fr) auto auto' },
      phone: { areas: '"id toggle" "power power" "meters meters"', columns: 'minmax(0, 1fr) auto' },
    });
  });

  test('a reordered bar keeps its order, the figures under the rest when narrow', () => {
    const layout = barLayout(['power', 'metrics', 'identity'], true);
    assert.equal(layout.wide.areas, '"power meters id toggle"');
    assert.equal(layout.wide.columns, 'auto minmax(0, 1fr) minmax(0, auto) auto');
    assert.equal(layout.narrow.areas, '"power id toggle" "meters meters meters"');
    assert.equal(layout.narrow.columns, 'auto minmax(0, 1fr) auto');
    assert.equal(layout.phone.areas, '"power power" "id toggle" "meters meters"');
  });

  test('without figures identity takes the room, without either an empty column does', () => {
    const plain = barLayout(['identity', 'power'], true);
    assert.deepEqual(plain.wide, { areas: '"id power toggle"', columns: 'minmax(0, 1fr) auto auto' });
    assert.deepEqual(plain.narrow, plain.wide);
    assert.equal(plain.phone.areas, '"id toggle" "power power"');
    const powerOnly = barLayout(['power'], true);
    assert.deepEqual(powerOnly.wide, { areas: '". power toggle"', columns: 'minmax(0, 1fr) auto auto' });
    assert.deepEqual(barLayout([], true).wide, { areas: '". toggle"', columns: 'minmax(0, 1fr) auto' });
  });

  test('without the toggle power ends the row and phones need one column', () => {
    const layout = barLayout(['identity', 'metrics', 'power'], false);
    assert.deepEqual(layout.wide, { areas: '"id meters power"', columns: 'minmax(0, auto) minmax(0, 1fr) auto' });
    assert.deepEqual(layout.narrow, { areas: '"id power" "meters meters"', columns: 'minmax(0, 1fr) auto' });
    assert.deepEqual(layout.phone, { areas: '"id" "power" "meters"', columns: 'minmax(0, 1fr)' });
  });

  test('with identity elsewhere the toggle gets a row of its own on phones', () => {
    const layout = barLayout(['metrics', 'power'], true);
    assert.equal(layout.wide.areas, '"meters power toggle"');
    assert.equal(layout.wide.columns, 'minmax(0, 1fr) auto auto');
    assert.equal(layout.narrow.areas, '". power toggle" "meters meters meters"');
    assert.equal(layout.phone.areas, '"power power" ". toggle" "meters meters"');
  });

  test('a footer of figures alone is one row at every size', () => {
    const layout = barLayout(['metrics'], false);
    assert.deepEqual(layout.wide, { areas: '"meters"', columns: 'minmax(0, 1fr)' });
    assert.deepEqual(layout.narrow, layout.wide);
    assert.deepEqual(layout.phone, layout.wide);
    assert.deepEqual(barLayout([], false).wide, { areas: 'none', columns: 'none' });
  });

  test("the window frame's dots lead the first row, the other rows stretch under them", () => {
    const layout = barLayout(['identity', 'metrics', 'power'], true, true);
    assert.deepEqual(layout.wide, {
      areas: '"dots id meters power toggle"',
      columns: 'auto minmax(0, auto) minmax(0, 1fr) auto auto',
    });
    assert.equal(layout.narrow.areas, '"dots id power toggle" "meters meters meters meters"');
    assert.equal(layout.phone.areas, '"dots id toggle" "power power power" "meters meters meters"');
    assert.equal(layout.phone.columns, 'auto minmax(0, 1fr) auto');
  });

  test('a piece moves between the bars and is only ever in one', () => {
    const start = { consoleBar: ['identity', 'metrics', 'power'] as ConsoleBarItem[], consoleFooter: [] };
    assert.deepEqual(placeBarItem(start, 'metrics', 'footer', 0), {
      consoleBar: ['identity', 'power'],
      consoleFooter: ['metrics'],
    });
    assert.deepEqual(placeBarItem(start, 'identity', 'bar', 2), {
      consoleBar: ['metrics', 'power', 'identity'],
      consoleFooter: [],
    });
    assert.deepEqual(placeBarItem(start, 'power', null), { consoleBar: ['identity', 'metrics'], consoleFooter: [] });
    assert.deepEqual(placed(['a', 'b', 'c'], 'a', 9), ['b', 'c', 'a']);
    assert.deepEqual(placed(['a', 'b'], 'c', -1), ['c', 'a', 'b']);
  });

  test('the toggle ends the top bar unless only the bottom one has pieces', () => {
    assert.equal(toggleBar(['identity'], ['power'], true), 'top');
    assert.equal(toggleBar([], ['power'], true), 'bottom');
    assert.equal(toggleBar([], [], true), 'top');
    assert.equal(toggleBar(['identity'], [], false), null);
    assert.deepEqual(shownBarItems(['identity', 'metrics', 'power'], []), ['identity', 'power']);
    assert.deepEqual(shownBarItems(['metrics'], ['cpu']), ['metrics']);
  });

  test('the figures take a row of their own before their sparklines would squeeze', () => {
    const five = {
      consoleMetrics: ['cpu', 'memory', 'disk', 'netIn', 'netOut'],
      consoleFigureStyle: 'inline',
      consoleGraphs: 'area',
    } as const;
    const full = ['identity', 'metrics', 'power'] as ConsoleBarItem[];
    const inline = barNarrowAt(full, true, five);
    // a 1440 window with the side panel open leaves the workspace about 68rem: five figures beside the rest don't fit
    assert.ok(inline > 68);
    // stacked figures, or figures without graphs, keep one row in less room; fewer figures too
    assert.ok(barNarrowAt(full, true, { ...five, consoleFigureStyle: 'stacked' }) <= 68);
    assert.ok(barNarrowAt(full, true, { ...five, consoleGraphs: 'none' }) < inline);
    assert.ok(barNarrowAt(full, true, { ...five, consoleMetrics: ['cpu', 'memory'] }) < inline);
    // never earlier than the original 60rem break, and a bar without the figures has nothing to move
    assert.equal(barNarrowAt(['metrics'], false, { ...five, consoleMetrics: ['cpu'] }), 60);
    assert.equal(barNarrowAt(['identity', 'power'], true, five), 60);
    assert.equal(barNarrowAt(full, true, { ...five, consoleMetrics: [] }), 60);
  });
});

describe('scheme ink', () => {
  test("dimmed and placeholder text at 4.5:1, field edges at 3:1, on the scheme and its bars; the panel's alone", () => {
    assert.equal(schemeInk(terminalPalette({ ...DEFAULT_THEME, terminalScheme: 'panel' }, true)), null);
    for (const scheme of TERMINAL_SCHEMES) {
      for (const dark of [true, false]) {
        const palette = terminalPalette({ ...DEFAULT_THEME, terminalScheme: scheme }, dark);
        const ink = schemeInk(palette);
        if (!palette || !ink) continue;
        const { foreground, background } = palette;
        const bar = mix(foreground, background, SCHEME_STEP);
        const own = Math.min(contrastRatio(foreground, background), contrastRatio(foreground, bar));
        const name = `${scheme} ${dark ? 'dark' : 'light'}`;
        for (const paper of [background, bar]) {
          for (const color of [ink.dimmed, ink.placeholder]) {
            assert.ok(contrastRatio(color, paper) >= Math.min(4.5, own), `${name}: ${color} on ${paper}`);
          }
          assert.ok(contrastRatio(ink.edge, paper) >= Math.min(3, own), `${name}: edge ${ink.edge} on ${paper}`);
        }
        // the edge stays a line, not the text, wherever the text has room above 3:1
        if (own >= 4.5) assert.notEqual(ink.edge, foreground, `${name}: edge`);
      }
    }
  });
});
