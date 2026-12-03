import type { TopNavStyle } from '../../lib/theme.ts';

/**
 * The top bar's rules (`sidebar: 'top'`, TopNav.tsx) as pure functions, so the tests can run them without the panel.
 */

/** One entry of the page links row: a link (or anything core puts there), a plain rule, or a section's label. */
export type TopItemKind = 'link' | 'divider' | 'label';
/** An entry as the row measured it; a link a permission wrapper left empty measures 0 and takes no room. */
export type TopItem = { kind: TopItemKind; width: number };

/** The row's width for its first `count` entries, `gap` between the ones that show. */
function rowWidth(items: readonly TopItem[], count: number, gap: number): number {
  let total = 0;
  let shown = 0;
  for (const item of items.slice(0, count)) {
    if (item.width <= 0) continue;
    total += item.width + (shown > 0 ? gap : 0);
    shown++;
  }
  return total;
}

/**
 * How many of the row's entries show in `room` pixels: all of them when they fit, else as many as fit beside the More
 * button (`more` wide, `gap` before it), the rest going into its menu. A section's rule or label never ends the row: it
 * goes into the menu with the links after it.
 */
export function fitLinks(items: readonly TopItem[], room: number, more: number, gap: number): number {
  if (rowWidth(items, items.length, gap) <= room) return items.length;
  const limit = room - more - gap;
  let count = 0;
  while (count < items.length && rowWidth(items, count + 1, gap) <= limit) count++;
  while (count > 0 && (items[count - 1].kind !== 'link' || items[count - 1].width <= 0)) count--;
  return count;
}

/** Where the More menu's list starts: after the row's `count` entries, minus plain rules that would lead it. */
export function moreStart(kinds: readonly TopItemKind[], count: number): number {
  let start = count;
  while (start < kinds.length && kinds[start] === 'divider') start++;
  return start;
}

/**
 * The room the centred bar's links get: the bar's inner width less the wider of its two sides on both sides (so the
 * links sit at the window's centre whatever the sides hold) and the gaps between them.
 */
export const centredRoom = (inner: number, start: number, end: number, gap: number) =>
  Math.max(0, inner - 2 * Math.max(start, end) - 2 * gap);

/**
 * Where core's server block (the server's name, state and power) goes on a server's pages: behind the server chip in
 * the bar (`popover`, one step away) for the one row styles, or leading the page links row (`row`) for the styles that
 * have a row of their own for them.
 */
export const serverPlace = (style: TopNavStyle): 'popover' | 'row' =>
  style === 'bar' || style === 'centred' ? 'popover' : 'row';

/** The area entries the bar names: the servers, Admin for admins (with `railAdmin`), and the server a page is on. */
export type TopArea = 'home' | 'admin' | 'server';

export function topAreas({ admin, server }: { admin: boolean; server: string | null }): TopArea[] {
  const areas: TopArea[] = ['home'];
  if (admin) areas.push('admin');
  if (server) areas.push('server');
  return areas;
}
