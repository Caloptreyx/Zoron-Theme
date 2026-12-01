import type { NavStyle, ZoronTheme } from '../../lib/theme.ts';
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
