import type { NavCollapse, NavOrder, NavStyle, RailPanelWidth, ZoronTheme } from '../../lib/theme.ts';
import type { Area } from './nav.ts';
import { looseServers, type RailGroup, type RailServer } from './folders.ts';

/**
 * The rail layout's options (Studio's Layout tab) as pure rules, so the tests can run them without the panel.
 */

/** The panel's collapsed state, per browser: 'collapsed' or 'open' once the visitor toggled it. */
export const PANEL_KEY = 'zoron:panel';

/** The visitor's own toggle: collapsed (true), open (false), or null when they never toggled it. */
export function storedPanel(raw: string | null): boolean | null {
  if (raw === 'collapsed') return true;
  if (raw === 'open') return false;
  return null;
}

/** Whether the panel is collapsed: the visitor's toggle wins, else the theme's `railPanelDefault`. */
export const panelCollapsed = (stored: boolean | null, theme: Pick<ZoronTheme, 'railPanelDefault'>) =>
  stored ?? theme.railPanelDefault === 'closed';

/**
 * Whether the rail's side panel or the sidebar rests folded (`navCollapse`): 'toggle' as `panelCollapsed`, 'hover'
 * folded unless the pointer or keyboard focus is inside (`open`), 'never' always open.
 */
export function navFolded(
  collapse: NavCollapse,
  stored: boolean | null,
  open: boolean,
  theme: Pick<ZoronTheme, 'railPanelDefault'>,
): boolean {
  if (collapse === 'never') return false;
  if (collapse === 'hover') return !open;
  return panelCollapsed(stored, theme);
}

/** The sidebar's width (`railPanelWidth`), px: a little wider than the rail's panel, which has the rail beside it. */
export const SIDEBAR_WIDTHS = { narrow: 232, default: 264, wide: 304 } as const satisfies Record<
  RailPanelWidth,
  number
>;

/** The sidebar's two lists in `navOrder`'s order. */
export const sidebarParts = (order: NavOrder): readonly ['pages', 'servers'] | readonly ['servers', 'pages'] =>
  order === 'servers' ? (['servers', 'pages'] as const) : (['pages', 'servers'] as const);

/**
 * The sidebar's lists it renders now: the second only once the first has what it lists (`settled`), so nothing that
 * arrives late (a server page's links come with the server, the servers with their query) pushes the other down.
 */
export function shownParts(order: NavOrder, settled: Record<'pages' | 'servers', boolean>): ('pages' | 'servers')[] {
  const [first, second] = sidebarParts(order);
  return settled[first] ? [first, second] : [first];
}

/**
 * `navGroups: 'collapsible'`: the labelled sections folded per browser, a JSON object of each area's folded labels.
 * Studio's preview frame neither reads nor writes it.
 */
export const SECTIONS_KEY = 'zoron:nav-sections';

export type FoldedSections = Partial<Record<Area, string[]>>;

const AREAS: readonly Area[] = ['home', 'server', 'admin'];
/** Labels kept per area, and their length: core's are short, a stored list never grows past these. */
const MAX_FOLDED = 40;
const MAX_LABEL = 80;

/** The stored folds, anything malformed dropped (an unknown area, a label that isn't a short string, a duplicate). */
export function parseFoldedSections(raw: string | null): FoldedSections {
  if (!raw) return {};
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return {};
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const folded: FoldedSections = {};
  for (const area of AREAS) {
    const labels = (value as Record<string, unknown>)[area];
    if (!Array.isArray(labels)) continue;
    const kept = [
      ...new Set(labels.filter((label): label is string => typeof label === 'string' && label.length <= MAX_LABEL)),
    ];
    if (kept.length > 0) folded[area] = kept.slice(0, MAX_FOLDED);
  }
  return folded;
}

/** The folds with `label` in `area` folded or unfolded, as the heading's press asks. */
export function toggleSection(folded: FoldedSections, area: Area, label: string): FoldedSections {
  const labels = folded[area] ?? [];
  const next = labels.includes(label)
    ? labels.filter((other) => other !== label)
    : [...labels, label].slice(-MAX_FOLDED);
  const rest: FoldedSections = { ...folded };
  delete rest[area];
  return next.length > 0 ? { ...rest, [area]: next } : rest;
}

/** A section of the menu: the label of the divider heading it (null before the first one) and what follows it. */
export type MenuSection<T> = { label: string | null; heading: T | null; items: T[] };

/** The menu split at its labelled dividers (`labelOf` gives a node's label, null for anything else). */
export function splitSections<T>(nodes: readonly T[], labelOf: (node: T) => string | null): MenuSection<T>[] {
  const sections: MenuSection<T>[] = [{ label: null, heading: null, items: [] }];
  for (const node of nodes) {
    const label = labelOf(node);
    if (label === null) sections[sections.length - 1].items.push(node);
    else sections.push({ label, heading: node, items: [] });
  }
  return sections[0].items.length > 0 ? sections : sections.slice(1);
}

/**
 * The folds once the visitor arrives in `label`'s section (it holds the page now open): that section unfolded, so the
 * current link shows; the same object when it was not folded. They may fold it again while there.
 */
export function unfoldSection(folded: FoldedSections, area: Area, label: string): FoldedSections {
  return folded[area]?.includes(label) ? toggleSection(folded, area, label) : folded;
}

/**
 * The look of the rail's current entry: 'classic' (the gradient square, a ring round a server tile or folder) or,
 * with `railFollowsNav`, the panel's current link style.
 */
export type RailCurrent = 'classic' | NavStyle;

export const railCurrent = (theme: Pick<ZoronTheme, 'railFollowsNav' | 'navStyle'>): RailCurrent =>
  theme.railFollowsNav ? theme.navStyle : 'classic';

/**
 * What the rail lists under Home and Admin: the folders unless `railServers` is 'none', and the servers in no group
 * only with 'all', at most `railServerCount` of them.
 */
export function railList<S extends RailServer>(
  servers: readonly S[],
  groups: readonly RailGroup[],
  theme: Pick<ZoronTheme, 'railServers' | 'railServerCount'>,
): { folders: boolean; loose: S[] } {
  return {
    folders: theme.railServers !== 'none',
    loose: theme.railServers === 'all' ? looseServers(servers, groups, theme.railServerCount) : [],
  };
}

/** A site link (`railLinks`, `loginLinks`) loads in place when root relative and opens a new tab otherwise. */
export const opensNewTab = (url: string) => !url.startsWith('/');

/** The scheme the rail's switch moves to from the one showing ('auto' resolved), the other one. */
export const otherScheme = (shown: 'light' | 'dark') => (shown === 'light' ? 'dark' : 'light');

/** The phone bar's entries, in order: the current server only on a server's pages. */
export type PhoneBarItem = 'home' | 'server' | 'search' | 'menu';

export const phoneBarItems = (server: string | null): PhoneBarItem[] =>
  server ? ['home', 'server', 'search', 'menu'] : ['home', 'search', 'menu'];

/** The server a path is on (`/server/<id>/…`, id as the URL has it), or null. */
export function serverOf(pathname: string): string | null {
  const match = /^\/server\/([^/]+)/.exec(pathname);
  return match ? match[1] : null;
}
