import {
  Children,
  type ComponentProps,
  cloneElement,
  Fragment,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from 'react';
import { matchPath, NavLink } from 'react-router';
import type { ZoronTheme } from '../../lib/theme.ts';
import { AppIcon, QuickActionsTrigger, Sidebar, Spinner } from '../../lib/core.ts';

export type SidebarProps = ComponentProps<typeof Sidebar>;

/** Where a page lives; the rail highlights it and the panel is titled after it. */
export type Area = 'home' | 'admin' | 'server';

export function areaOf(pathname: string): Area {
  if (pathname === '/admin' || pathname.startsWith('/admin/')) return 'admin';
  if (pathname.startsWith('/server/')) return 'server';
  return 'home';
}

/** The props Zoron reads off core's sidebar nodes: a link's target, a divider's label, a wrapper's content. */
type NodeProps = { to?: unknown; end?: unknown; activeMatches?: unknown; label?: unknown; children?: ReactNode };

/**
 * The routers wrap menus in fragments, which Children.toArray keeps as single nodes. Children of a nested fragment
 * get its key as a prefix, so the admin categories (one fragment each) don't hand out the same keys twice.
 */
function flatten(children: ReactNode, prefix: string): ReactNode[] {
  return Children.toArray(children).flatMap((child) => {
    if (isValidElement<NodeProps>(child) && child.type === Fragment) {
      return flatten(child.props.children, `${prefix}${child.key}/`);
    }
    return isValidElement(child) ? [cloneElement(child, { key: `${prefix}${child.key}` })] : [child];
  });
}

function isDivider(node: ReactNode): node is ReactElement<NodeProps> {
  return isValidElement(node) && node.type === Sidebar.Divider;
}

/** A labelled divider's label (the heading of one of core's menu sections), null for any other node. */
export function dividerLabel(node: ReactNode): string | null {
  return isDivider(node) && typeof node.props.label === 'string' && node.props.label !== '' ? node.props.label : null;
}

/** Whether a link of core's (`Sidebar.Link`'s props) is lit on `pathname`, as core decides it. */
function linkCurrent({ to, end, activeMatches }: NodeProps, pathname: string): boolean {
  if (typeof to !== 'string') return false;
  const path = to.endsWith('/*') ? to.slice(0, -2) : to;
  if (matchPath({ path, end: !!end }, pathname)) return true;
  return (
    Array.isArray(activeMatches) &&
    activeMatches.some((pattern) => typeof pattern === 'string' && matchPath({ path: pattern, end: false }, pathname))
  );
}

/** Whether `nodes` hold one of core's links (inside its wrappers too, ServerCan, AdminCan) lit on `pathname`. */
export function holdsCurrent(nodes: ReactNode, pathname: string): boolean {
  return Children.toArray(nodes).some((node) => {
    if (!isValidElement<NodeProps>(node)) return false;
    if (node.type === Sidebar.Link) return linkCurrent(node.props, pathname);
    // a render prop is no content to search
    return typeof node.props.children !== 'function' && holdsCurrent(node.props.children, pathname);
  });
}

/**
 * Whether core's menu is still loading: a server's router shows its spinner in place of the server's links until the
 * server has loaded. A list under the links waits for them, so they never push it down.
 */
export const menuWaiting = (menu: readonly ReactNode[]) =>
  menu.some((node) => isValidElement(node) && node.type === Spinner.Centered);

/** The rail has the logo, search, Home and Admin, so the panel leaves out core's copies of them. */
function railCovers(node: ReactNode): boolean {
  if (!isValidElement<NodeProps>(node)) return false;
  if (node.type === QuickActionsTrigger) return true;
  if (node.type === NavLink) return isValidElement(node.props.children) && node.props.children.type === AppIcon;
  return node.type === Sidebar.Link && (node.props.to === '/' || node.props.to === '/admin');
}

/** The context panel's content: core's header, pinned above the scroll, and its menu. */
export type PanelNodes = { head: ReactNode[]; menu: ReactNode[] };

/**
 * What the context panel lists: core's header (the server block on server pages) and menu, in core's order, with
 * its wrappers (ServerCan, AdminCan) intact, minus what the rail covers. Plain rules left leading, trailing or
 * doubled by that are dropped; labelled ones title a section and stay. Spacer divs don't count as content. As in
 * core's sidebar, the header stays pinned above the scrolling menu; `head` is empty when nothing of it is left.
 */
export function panelNodes(header: ReactNode, children: ReactNode): PanelNodes {
  const fromHeader = flatten(header, 'h/').filter((node) => !railCovers(node));
  const kept = [...fromHeader, ...flatten(children, 'c/').filter((node) => !railCovers(node))];
  const content = (node: ReactNode) => isValidElement(node) && node.type !== 'div';
  const shown = kept.map((node, i) => {
    if (!isDivider(node) || node.props.label) return true;
    const next = kept.slice(i + 1).find(content);
    return kept.slice(0, i).some((n) => content(n) && !isDivider(n)) && next !== undefined && !isDivider(next);
  });
  const head = fromHeader.filter((_, i) => shown[i]);
  return {
    head: head.some(content) ? head : [],
    menu: kept.slice(fromHeader.length).filter((_, i) => shown[fromHeader.length + i]),
  };
}

/**
 * Core's account card (`Sidebar.Footer`: the account, the colour scheme, address redaction, logging out) from its
 * footer. The rail's avatar opens its menu, so the card itself stays hidden; the server switcher beside it is left
 * out, the rail and quick search cover it.
 */
export function accountCards(footer: ReactNode): ReactNode[] {
  return flatten(footer, 'f/').filter((node) => isValidElement(node) && node.type === Sidebar.Footer);
}

/**
 * Whether the page has its own power controls, so the server block in the panel (or core's sidebar) leaves its out:
 * the overview (its header), the console, core's or Zoron's with power in one of its bars, and with `serverStrip`
 * every other server page (the strip above it).
 */
export function pageOwnsPower(
  pathname: string,
  theme: Pick<ZoronTheme, 'serverOverview' | 'consolePage' | 'consoleBar' | 'consoleFooter' | 'serverStrip'>,
): boolean {
  const page = /^\/server\/[^/]+(\/terminal)?\/?$/.exec(pathname);
  if (!page) return theme.serverStrip && /^\/server\/[^/]+\/[^/]/.test(pathname);
  const terminal = page[1] !== undefined;
  // `/` is the overview while it is on, else the console; `/terminal` is the console only while the overview is on
  if (!terminal && theme.serverOverview) return true;
  if (terminal && !theme.serverOverview) return false;
  return !theme.consolePage || [...theme.consoleBar, ...theme.consoleFooter].includes('power');
}
