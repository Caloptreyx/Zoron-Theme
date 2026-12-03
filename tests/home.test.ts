import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  boardOf,
  DEFAULT_SORT,
  figuresOf,
  type HomeGroup,
  type HomeServer,
  type HomeUsage,
  homeLayoutOf,
  nextSortPick,
  parseLayoutPick,
  parseSortPick,
  phaseOf,
  type Sort,
  sectionsOf,
  sortDirection,
  sortPickKey,
  statusCounts,
  visibleServers,
} from '../frontend/src/elements/home/home.ts';

const server = (uuid: string, extra: Partial<HomeServer> = {}): HomeServer => ({
  uuid,
  name: uuid,
  status: null,
  isSuspended: false,
  isTransferring: false,
  allocation: { ip: '10.0.0.1', ipAlias: null, port: 25565 },
  egg: { name: 'Paper' },
  nodeUuid: 'n1',
  nodeName: 'Toronto',
  ...extra,
});
const live = (state: HomeUsage['state'], figures: Omit<HomeUsage, 'state'> = {}): HomeUsage => ({
  state,
  ...figures,
});

describe('servers page', () => {
  test('what blocks a server outranks its power state, and no usage reads as offline', () => {
    assert.equal(phaseOf(server('a', { isSuspended: true, status: 'installing' }), live('running')), 'suspended');
    assert.equal(phaseOf(server('a', { status: 'install_failed' }), live('running')), 'failed');
    assert.equal(phaseOf(server('a', { status: 'installing' }), live('offline')), 'installing');
    assert.equal(phaseOf(server('a', { isTransferring: true }), live('running')), 'transferring');
    assert.equal(phaseOf(server('a'), live('starting')), 'starting');
    assert.equal(phaseOf(server('a'), undefined), 'offline');
  });

  test('search, status and sort narrow and order the grid; counts follow the search', () => {
    const servers = [
      server('zeta', { egg: { name: 'Rust' } }),
      server('alpha'),
      server('beta', { allocation: { ip: '10.0.0.9', ipAlias: 'play.example.com', port: 30000 } }),
      server('gamma', { isSuspended: true }),
    ];
    const usage = { zeta: live('running'), alpha: live('offline'), beta: live('starting') };
    const names = (list: HomeServer[]) => list.map((s) => s.name);

    assert.deepEqual(names(visibleServers(servers, usage, { query: 'rust', status: 'all', sort: 'default' })), [
      'zeta',
    ]);
    assert.deepEqual(names(visibleServers(servers, usage, { query: 'play.example', status: 'all', sort: 'default' })), [
      'beta',
    ]);
    assert.deepEqual(names(visibleServers(servers, usage, { query: '', status: 'online', sort: 'name' })), [
      'beta',
      'zeta',
    ]);
    assert.deepEqual(names(visibleServers(servers, usage, { query: '', status: 'attention', sort: 'default' })), [
      'gamma',
    ]);
    // status sort: live first, suspended before stopped, ties keep the user's order
    assert.deepEqual(names(visibleServers(servers, usage, { query: '', status: 'all', sort: 'status' })), [
      'zeta',
      'beta',
      'gamma',
      'alpha',
    ]);
    assert.deepEqual(statusCounts(servers, usage, ''), {
      all: 4,
      online: 2,
      offline: 1,
      attention: 1,
    });
    assert.deepEqual(statusCounts(servers, usage, 'a'), {
      all: 4,
      online: 2,
      offline: 1,
      attention: 1,
    });
    assert.deepEqual(statusCounts(servers, usage, 'zz'), {
      all: 0,
      online: 0,
      offline: 0,
      attention: 0,
    });
  });

  test("the user's own names match the search and order the name sort, the real ones still match", () => {
    const servers = [server('zeta'), server('alpha'), server('beta')];
    const custom = { zeta: { name: 'Aardvark' }, beta: {} };
    const real = (list: HomeServer[]) => list.map((s) => s.name);
    const opts = { status: 'all', sort: 'name' } as const;
    assert.deepEqual(real(visibleServers(servers, {}, { ...opts, query: 'aard' }, custom)), ['zeta']);
    assert.deepEqual(real(visibleServers(servers, {}, { ...opts, query: 'zeta' }, custom)), ['zeta']);
    // sorted by the shown names: Aardvark (zeta), alpha, beta
    assert.deepEqual(real(visibleServers(servers, {}, { ...opts, query: '' }, custom)), ['zeta', 'alpha', 'beta']);
    assert.equal(statusCounts(servers, {}, 'aard', custom).all, 1);
  });

  test('a stored layout pick is allow listed, and applies only while visitors may pick', () => {
    assert.deepEqual(parseLayoutPick('list'), { layout: 'list', over: null });
    assert.equal(parseLayoutPick('grid'), null);
    assert.equal(parseLayoutPick(null), null);
    const site = { homeLayout: 'cards', homeLayoutChoice: true } as const;
    assert.equal(homeLayoutOf(site, null), 'cards');
    assert.equal(homeLayoutOf(site, { layout: 'list', over: null }), 'list');
    assert.equal(homeLayoutOf({ ...site, homeLayoutChoice: false }, { layout: 'list', over: null }), 'cards');
    // a pick in Studio's preview gives way once the draft's layout changes
    assert.equal(homeLayoutOf(site, { layout: 'compact', over: 'cards' }), 'compact');
    assert.equal(homeLayoutOf({ ...site, homeLayout: 'list' }, { layout: 'compact', over: 'cards' }), 'list');
  });

  test('sections follow the groups, repeat a server in several groups, put the ungrouped last', () => {
    const shown = ['a', 'b', 'c', 'd', 'e'].map((uuid) => server(uuid));
    const group = (uuid: string, order: number, serverOrder: string[]): HomeGroup => ({
      uuid,
      name: uuid,
      order,
      serverOrder,
    });
    const groups = [group('second', 2, ['b', 'a']), group('first', 1, ['c', 'a', 'gone']), group('empty', 3, ['x'])];
    const view = (sort: 'default' | 'name') =>
      sectionsOf(shown, { by: 'folder', groups, sort }).map((section) => [
        section.group?.uuid ?? null,
        section.servers.map((s) => s.uuid),
      ]);

    // the default sort follows each group's own order; empty sections are left out
    assert.deepEqual(view('default'), [
      ['first', ['c', 'a']],
      ['second', ['b', 'a']],
      [null, ['d', 'e']],
    ]);
    // any other sort keeps the order the servers were shown in
    assert.deepEqual(view('name'), [
      ['first', ['a', 'c']],
      ['second', ['a', 'b']],
      [null, ['d', 'e']],
    ]);
    // nothing ungrouped shown: no "other servers" section
    assert.deepEqual(
      sectionsOf([server('b')], { by: 'folder', groups, sort: 'default' }).map(
        (section) => section.group?.uuid ?? null,
      ),
      ['second'],
    );
  });

  test('sections by node and by game: one per node or egg (case aside), by name, each in the shown order', () => {
    const shown = [
      server('a', { nodeUuid: 'n2', nodeName: 'Paris', egg: { name: 'Rust' } }),
      server('b', { nodeUuid: 'n1', nodeName: 'Toronto' }),
      server('c', { nodeUuid: 'n2', nodeName: 'Paris', egg: { name: 'paper ' } }),
      server('d', { nodeUuid: 'n3', nodeName: 'amsterdam', egg: { name: 'Rust' } }),
    ];
    const view = (by: 'node' | 'game') =>
      sectionsOf(shown, { by, groups: [], sort: 'default' }).map((section) => [
        section.name,
        section.servers.map((s) => s.uuid),
      ]);
    assert.deepEqual(view('node'), [
      ['amsterdam', ['d']],
      ['Paris', ['a', 'c']],
      ['Toronto', ['b']],
    ]);
    assert.deepEqual(view('game'), [
      ['Paper', ['b', 'c']],
      ['Rust', ['a', 'd']],
    ]);
    // a section by node or game is never the ungrouped one, and the groups play no part
    const groups: HomeGroup[] = [{ uuid: 'g', name: 'g', order: 1, serverOrder: ['a'] }];
    assert.ok(sectionsOf(shown, { by: 'node', groups, sort: 'name' }).every((section) => section.group === null));
    assert.deepEqual(sectionsOf([], { by: 'game', groups, sort: 'default' }), []);
  });

  test('a stored sort reads back, and picking the sort that is on reverses it (your order never)', () => {
    for (const raw of ['name', 'cpu:reversed', 'default', 'uptime']) assert.equal(sortPickKey(parseSortPick(raw)), raw);
    for (const raw of [null, 'size', 'name:up', 'name:reversed:x', 'default:reversed'])
      assert.equal(sortPickKey(parseSortPick(raw)), 'default');
    assert.deepEqual(nextSortPick(DEFAULT_SORT, 'cpu'), { sort: 'cpu', reversed: false });
    assert.deepEqual(nextSortPick({ sort: 'cpu', reversed: false }, 'cpu'), {
      sort: 'cpu',
      reversed: true,
    });
    assert.deepEqual(nextSortPick({ sort: 'cpu', reversed: true }, 'name'), {
      sort: 'name',
      reversed: false,
    });
    assert.deepEqual(nextSortPick(DEFAULT_SORT, 'default'), DEFAULT_SORT);
    // names from the top, figures largest first; reversing turns either round
    assert.equal(sortDirection({ sort: 'name', reversed: false }), 'ascending');
    assert.equal(sortDirection({ sort: 'name', reversed: true }), 'descending');
    assert.equal(sortDirection({ sort: 'memory', reversed: false }), 'descending');
    assert.equal(sortDirection({ sort: 'memory', reversed: true }), 'ascending');
    assert.equal(sortDirection(DEFAULT_SORT), null);
  });

  test('the column sorts: text from the top, figures largest first, servers without one last either way', () => {
    const servers = [
      server('a', { egg: { name: 'Rust' }, nodeName: 'Paris', allocation: null }),
      server('b', { egg: { name: 'paper' }, nodeName: 'Toronto' }),
      server('c', { egg: { name: 'Valheim' }, nodeName: 'amsterdam', status: 'installing' }),
      server('d', { egg: { name: 'Ark' }, nodeName: 'Paris' }),
    ];
    const usage = {
      a: live('running', { cpuAbsolute: 40, memoryBytes: 300, diskBytes: 10, uptime: 5000 }),
      b: live('starting', { cpuAbsolute: 90, memoryBytes: 100, diskBytes: 30, uptime: 0 }),
      // installing: no figures, whatever the node last sent
      c: live('running', { cpuAbsolute: 99, memoryBytes: 999, diskBytes: 999, uptime: 9000 }),
      d: live('offline', { cpuAbsolute: 0, memoryBytes: 0, diskBytes: 50, uptime: 0 }),
    };
    const order = (sort: Sort, reversed = false) =>
      visibleServers(servers, usage, { query: '', status: 'all', sort, reversed }).map((s) => s.uuid);
    assert.deepEqual(order('game'), ['d', 'b', 'a', 'c']);
    assert.deepEqual(order('game', true), ['c', 'a', 'b', 'd']);
    // ties keep the user's order in both directions
    assert.deepEqual(order('node'), ['c', 'a', 'd', 'b']);
    assert.deepEqual(order('node', true), ['b', 'a', 'd', 'c']);
    assert.deepEqual(order('cpu'), ['b', 'a', 'c', 'd']);
    assert.deepEqual(order('cpu', true), ['a', 'b', 'c', 'd']);
    assert.deepEqual(order('memory'), ['a', 'b', 'c', 'd']);
    assert.deepEqual(order('disk'), ['b', 'a', 'c', 'd']);
    // uptime only while running: the starting server has none yet
    assert.deepEqual(order('uptime'), ['a', 'b', 'c', 'd']);
    // no address last
    assert.deepEqual(order('address', true).at(-1), 'a');
    assert.deepEqual(order('address').at(-1), 'a');
    // the search reads the node too
    assert.deepEqual(
      visibleServers(servers, usage, { query: 'amster', status: 'all', sort: 'default' }).map((s) => s.uuid),
      ['c'],
    );
  });

  test('live figures only while running, starting or stopping; uptime only while running', () => {
    const figures = { cpuAbsolute: 12.5, memoryBytes: 2048, diskBytes: 4096, uptime: 60_000 };
    assert.deepEqual(figuresOf(server('a'), live('running', figures)), {
      cpu: 12.5,
      memory: 2048,
      disk: 4096,
      uptime: 60_000,
    });
    assert.equal(figuresOf(server('a'), live('stopping', figures))?.uptime, null);
    assert.equal(figuresOf(server('a'), live('offline', figures)), null);
    assert.equal(figuresOf(server('a'), undefined), null);
    assert.equal(figuresOf(server('a', { isSuspended: true }), live('running', figures)), null);
  });

  test('the board: a column per phase group in the shown order, needing attention only while some server does', () => {
    const servers = [
      server('a'),
      server('b', { isSuspended: true }),
      server('c'),
      server('d', { status: 'installing' }),
      server('e'),
    ];
    const usage = { a: live('running'), c: live('stopping'), e: live('running') };
    const view = (list: HomeServer[]) =>
      boardOf(list, usage).map(({ column, servers }) => [column, servers.map((s) => s.uuid)]);
    assert.deepEqual(view(servers), [
      ['running', ['a', 'e']],
      ['changing', ['c']],
      ['offline', []],
      ['attention', ['b', 'd']],
    ]);
    assert.deepEqual(view([server('a')]), [
      ['running', ['a']],
      ['changing', []],
      ['offline', []],
    ]);
  });
});
