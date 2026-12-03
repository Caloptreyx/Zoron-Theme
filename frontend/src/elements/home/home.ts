import { HOME_LAYOUTS, type HomeGroupBy, type HomeLayout } from '../../lib/theme.ts';

/**
 * The servers page's rules: a server's phase, the filters, the sorts, the layout a visitor sees, the sections (by
 * group, node or game) and the board's columns. Pure, so the tests can run it without the panel.
 */

/** The fields of core's servers these rules read. */
export type HomeServer = {
  uuid: string;
  name: string;
  status: string | null;
  isSuspended: boolean;
  isTransferring: boolean;
  allocation: { ip: string; ipAlias: string | null; port: number } | null;
  egg: { name: string };
  nodeUuid: string;
  nodeName: string;
};
/** The fields of core's live resource usage these rules read; the figures are there once the node has sent them. */
export type HomeUsage = {
  state: 'offline' | 'starting' | 'stopping' | 'running';
  cpuAbsolute?: number;
  memoryBytes?: number;
  diskBytes?: number;
  uptime?: number;
};

/** What a server is doing: its power state, or what keeps it from having one. */
export type Phase =
  | 'running'
  | 'starting'
  | 'stopping'
  | 'offline'
  | 'installing'
  | 'restoring'
  | 'transferring'
  | 'failed'
  | 'suspended';

export function phaseOf(server: HomeServer, usage: HomeUsage | undefined): Phase {
  if (server.isSuspended) return 'suspended';
  if (server.status === 'install_failed' || server.status === 'backup_restore_failed') return 'failed';
  if (server.status === 'installing') return 'installing';
  if (server.status === 'restoring_backup') return 'restoring';
  if (server.isTransferring) return 'transferring';
  // no usage yet (the node hasn't answered) reads as offline until it does
  return usage?.state ?? 'offline';
}

export const STATUS_FILTERS = ['all', 'online', 'offline', 'attention'] as const;
export type StatusFilter = (typeof STATUS_FILTERS)[number];
const FILTER_PHASES: Record<Exclude<StatusFilter, 'all'>, readonly Phase[]> = {
  online: ['running', 'starting'],
  offline: ['offline', 'stopping'],
  attention: ['installing', 'restoring', 'transferring', 'failed', 'suspended'],
};

/**
 * The sorts: the menu's and the table's column headers'. Each has a first direction (names and states from the top,
 * the figures largest first); picking the sort that is on again reverses it.
 */
export const SORTS = [
  'default',
  'name',
  'status',
  'game',
  'node',
  'address',
  'cpu',
  'memory',
  'disk',
  'uptime',
] as const;
export type Sort = (typeof SORTS)[number];
/** The sorts whose first direction is the largest first. */
const LARGEST_FIRST: readonly Sort[] = ['cpu', 'memory', 'disk', 'uptime'];
/** The sort shown, and whether it runs against its first direction. */
export type SortPick = { sort: Sort; reversed: boolean };
export const DEFAULT_SORT: SortPick = { sort: 'default', reversed: false };

/** A stored sort (`zoron:home-sort`): a sort's name, `:reversed` after it when reversed; anything else is the default. */
export function parseSortPick(raw: string | null): SortPick {
  const [name, flag, ...rest] = (raw ?? '').split(':');
  const sort = SORTS.find((option) => option === name);
  if (!sort || rest.length > 0 || (flag !== undefined && flag !== 'reversed')) return DEFAULT_SORT;
  return { sort, reversed: sort !== 'default' && flag === 'reversed' };
}

/** A sort as stored, read back by parseSortPick. */
export function sortPickKey(pick: SortPick): string {
  return pick.reversed ? `${pick.sort}:reversed` : pick.sort;
}

/** The pick after choosing `sort`: the same sort reverses (your order has no direction), another starts on its first. */
export function nextSortPick(current: SortPick, sort: Sort): SortPick {
  if (sort === current.sort) return { sort, reversed: sort !== 'default' && !current.reversed };
  return { sort, reversed: false };
}

/** The direction a sort runs in, as `aria-sort` says it; your order has none. */
export function sortDirection(pick: SortPick): 'ascending' | 'descending' | null {
  if (pick.sort === 'default') return null;
  return LARGEST_FIRST.includes(pick.sort) !== pick.reversed ? 'descending' : 'ascending';
}
/** The status sort: live servers first, then the ones busy or in trouble, then the stopped ones. */
const PHASE_RANK: Record<Phase, number> = {
  running: 0,
  starting: 1,
  stopping: 2,
  installing: 3,
  restoring: 3,
  transferring: 3,
  failed: 4,
  suspended: 5,
  offline: 6,
};

/** The server's address as people type it. */
export function addressOf(server: HomeServer): string | null {
  const { allocation } = server;
  return allocation ? `${allocation.ipAlias || allocation.ip}:${allocation.port}` : null;
}

/**
 * A server's live figures: CPU (core's percent, 100 a thread), memory and disk in bytes, uptime in milliseconds (while
 * running). None while it is not running, starting or stopping: no usage reads as offline (`phaseOf`).
 */
export function figuresOf(
  server: HomeServer,
  usage: HomeUsage | undefined,
): { cpu: number; memory: number; disk: number; uptime: number | null } | null {
  const phase = phaseOf(server, usage);
  if (!usage || (phase !== 'running' && phase !== 'starting' && phase !== 'stopping')) return null;
  return {
    cpu: usage.cpuAbsolute ?? 0,
    memory: usage.memoryBytes ?? 0,
    disk: usage.diskBytes ?? 0,
    uptime: phase === 'running' && (usage.uptime ?? 0) > 0 ? (usage.uptime ?? 0) : null,
  };
}

/** The user's own names for servers (lib/tiles.ts), by uuid; the search matches them and the name sort uses them. */
export type CustomNames = Readonly<Record<string, { name?: string } | undefined>>;

function matchesQuery(server: HomeServer, query: string, names: CustomNames): boolean {
  if (!query) return true;
  const haystack = [
    server.name,
    names[server.uuid]?.name ?? '',
    server.egg.name,
    server.nodeName,
    addressOf(server) ?? '',
    server.allocation?.ip ?? '',
  ];
  return haystack.some((field) => field.toLowerCase().includes(query));
}

function matchesStatus(phase: Phase, status: StatusFilter): boolean {
  return status === 'all' || FILTER_PHASES[status].includes(phase);
}

const byText = (a: string, b: string) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });

/** The servers the grid shows: matching the search and the status filter, in the chosen order. */
export function visibleServers<S extends HomeServer>(
  servers: readonly S[],
  usage: Readonly<Record<string, HomeUsage | undefined>>,
  { query, status, sort, reversed = false }: { query: string; status: StatusFilter; sort: Sort; reversed?: boolean },
  names: CustomNames = {},
): S[] {
  const needle = query.trim().toLowerCase();
  const shown = servers.filter(
    (server) => matchesQuery(server, needle, names) && matchesStatus(phaseOf(server, usage[server.uuid]), status),
  );
  if (sort === 'default') return shown;
  // a key per server, null for one with nothing to sort by (no address, no live figures): those go last either way
  const keyOf = (server: S): string | number | null => {
    const live = usage[server.uuid];
    switch (sort) {
      case 'name':
        return names[server.uuid]?.name ?? server.name;
      case 'status':
        return PHASE_RANK[phaseOf(server, live)];
      case 'game':
        return server.egg.name;
      case 'node':
        return server.nodeName;
      case 'address':
        return addressOf(server);
      case 'uptime':
        return figuresOf(server, live)?.uptime ?? null;
      default:
        return figuresOf(server, live)?.[sort] ?? null;
    }
  };
  const sign = (LARGEST_FIRST.includes(sort) ? -1 : 1) * (reversed ? -1 : 1);
  const keyed = shown.map((server) => ({ server, key: keyOf(server) }));
  keyed.sort((a, b) => {
    if (a.key === null || b.key === null) return a.key === b.key ? 0 : a.key === null ? 1 : -1;
    const order =
      typeof a.key === 'number' && typeof b.key === 'number' ? a.key - b.key : byText(`${a.key}`, `${b.key}`);
    return sign * order;
  });
  return keyed.map((entry) => entry.server);
}

/** How many servers each status chip would show, for the search as typed. */
export function statusCounts(
  servers: readonly HomeServer[],
  usage: Readonly<Record<string, HomeUsage | undefined>>,
  query: string,
  names: CustomNames = {},
): Record<StatusFilter, number> {
  const needle = query.trim().toLowerCase();
  const counts: Record<StatusFilter, number> = { all: 0, online: 0, offline: 0, attention: 0 };
  for (const server of servers) {
    if (!matchesQuery(server, needle, names)) continue;
    const phase = phaseOf(server, usage[server.uuid]);
    counts.all++;
    for (const status of STATUS_FILTERS) if (status !== 'all' && matchesStatus(phase, status)) counts[status]++;
  }
  return counts;
}

/**
 * A visitor's own layout pick. `over` is the site layout it was made over in Studio's preview frame, where a pick is
 * never stored and gives way as soon as the draft's layout changes; a stored pick has none.
 */
export type LayoutPick = { layout: HomeLayout; over: HomeLayout | null };

/** A stored layout pick (`zoron:home-layout`); anything else reads as none. */
export function parseLayoutPick(raw: string | null): LayoutPick | null {
  const layout = HOME_LAYOUTS.find((option) => option === raw);
  return layout ? { layout, over: null } : null;
}

/** The layout the page shows: the visitor's pick while the site allows one (`homeLayoutChoice`), else the site's. */
export function homeLayoutOf(
  theme: { homeLayout: HomeLayout; homeLayoutChoice: boolean },
  pick: LayoutPick | null,
): HomeLayout {
  if (!theme.homeLayoutChoice || !pick) return theme.homeLayout;
  return pick.over === null || pick.over === theme.homeLayout ? pick.layout : theme.homeLayout;
}

/** The fields of core's server groups the sections read. */
export type HomeGroup = { uuid: string; name: string; order: number; serverOrder: readonly string[] };
/**
 * A section of the page: a group's servers (`group`), the servers in no group (`group` and `name` null), or a node's
 * or a game's servers (`name`, the node's name or the egg's).
 */
export type HomeSection<S, G> = { key: string; group: G | null; name: string | null; servers: S[] };

/** The fields of the shown servers the sections read. */
type SectionServer = { uuid: string; nodeUuid: string; nodeName: string; egg: { name: string } };

/**
 * The shown servers split into sections (`homeGroups`), by `homeGroupBy`:
 * - 'folder': one section per server group in the groups' order, then the servers in no group. A server in several
 *   groups shows in each. With the default sort a group keeps its own order (`serverOrder`, as the rail's folder
 *   does); any other sort keeps the order `shown` already has.
 * - 'node': one section per node, 'game': one per egg (names alike but for case are one game), both by name, each
 *   keeping the order `shown` has.
 * Sections left empty by the search or the filter are dropped.
 */
export function sectionsOf<S extends SectionServer, G extends HomeGroup>(
  shown: readonly S[],
  { by, groups, sort }: { by: HomeGroupBy; groups: readonly G[]; sort: Sort },
): HomeSection<S, G>[] {
  if (by !== 'folder') {
    const sections = new Map<string, HomeSection<S, G>>();
    for (const server of shown) {
      const key = by === 'node' ? `node:${server.nodeUuid}` : `game:${server.egg.name.trim().toLowerCase()}`;
      const section = sections.get(key);
      if (section) section.servers.push(server);
      else
        sections.set(key, {
          key,
          group: null,
          name: by === 'node' ? server.nodeName : server.egg.name,
          servers: [server],
        });
    }
    return [...sections.values()].sort((a, b) => byText(a.name ?? '', b.name ?? ''));
  }
  const byUuid = new Map(shown.map((server) => [server.uuid, server]));
  const grouped = new Set(groups.flatMap((group) => group.serverOrder));
  const sections: HomeSection<S, G>[] = [...groups]
    .sort((a, b) => a.order - b.order)
    .map((group) => {
      const members = new Set(group.serverOrder);
      const servers =
        sort === 'default'
          ? [...members].flatMap((uuid) => byUuid.get(uuid) ?? [])
          : shown.filter((server) => members.has(server.uuid));
      return { key: group.uuid, group, name: group.name, servers };
    });
  sections.push({
    key: 'other',
    group: null,
    name: null,
    servers: shown.filter((server) => !grouped.has(server.uuid)),
  });
  return sections.filter((section) => section.servers.length > 0);
}

/**
 * The board's columns (`homeLayout: 'board'`), by phase: running; starting or stopping; offline; and needing
 * attention (installing, restoring, transferring, failed, suspended).
 */
export const BOARD_COLUMNS = ['running', 'changing', 'offline', 'attention'] as const;
export type BoardColumn = (typeof BOARD_COLUMNS)[number];
const BOARD_COLUMN_OF: Record<Phase, BoardColumn> = {
  running: 'running',
  starting: 'changing',
  stopping: 'changing',
  offline: 'offline',
  installing: 'attention',
  restoring: 'attention',
  transferring: 'attention',
  failed: 'attention',
  suspended: 'attention',
};

/**
 * The shown servers in the board's columns, each keeping the order `shown` has. Every column stands, empty or not,
 * except 'attention', which shows only while some server needs it (as its status chip does).
 */
export function boardOf<S extends HomeServer>(
  shown: readonly S[],
  usage: Readonly<Record<string, HomeUsage | undefined>>,
): { column: BoardColumn; servers: S[] }[] {
  const columns = BOARD_COLUMNS.map((column) => ({ column, servers: [] as S[] }));
  for (const server of shown) {
    const column = BOARD_COLUMN_OF[phaseOf(server, usage[server.uuid])];
    columns[BOARD_COLUMNS.indexOf(column)].servers.push(server);
  }
  return columns.filter((entry) => entry.column !== 'attention' || entry.servers.length > 0);
}
