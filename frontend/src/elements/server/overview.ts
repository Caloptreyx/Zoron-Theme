import type { OverviewItem, OverviewSection, OverviewShortcut } from '../../lib/theme.ts';
import {
  fillGaps,
  GRID_COLUMNS,
  GRID_MAX_HEIGHT,
  GRID_MIN_WIDTH,
  moveItem,
  placeItem,
  removeItem,
  resizeItem,
  settleGrid,
} from '../../lib/grid.ts';

/**
 * The server overview's small rules: activity labels, relative times, usage levels, the grid a visitor sees, and the
 * geometry of Studio's arrange canvas (pointer distances to cells, drops, keyboard nudges). Pure, so the tests can run
 * it without the panel.
 */

/** An activity event as a short sentence-case label: `server:power.start` reads "Power start". */
export function eventLabel(event: string): string {
  const words = event
    .slice(event.indexOf(':') + 1)
    .replace(/[._-]+/g, ' ')
    .trim();
  return words ? words[0].toUpperCase() + words.slice(1) : event;
}

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 86_400],
  ['month', 30 * 86_400],
  ['week', 7 * 86_400],
  ['day', 86_400],
  ['hour', 3_600],
  ['minute', 60],
];

/** How long ago (or how soon) `date` is from `now`, in its largest whole unit: "3 minutes ago", "yesterday". */
export function timeAgo(date: Date, now: Date, locale?: string): string {
  const seconds = Math.round((date.getTime() - now.getTime()) / 1000);
  const format = new Intl.RelativeTimeFormat(locale || undefined, { numeric: 'auto' });
  for (const [unit, size] of UNITS) {
    if (Math.abs(seconds) >= size) return format.format(Math.trunc(seconds / size), unit);
  }
  return format.format(seconds, 'second');
}

/** A used amount as a share of its limit, 0 to 100; null without a limit (0 is core's "unlimited"). */
export function percentOf(used: number, limit: number | null): number | null {
  return limit && limit > 0 ? Math.min(100, Math.max(0, (used / limit) * 100)) : null;
}

/** A usage bar's level: calm below 80%, warning to 95%, then danger, as core colours usage. */
export function levelOf(percent: number | null): 'warn' | 'danger' | undefined {
  if (percent === null || percent < 80) return undefined;
  return percent < 95 ? 'warn' : 'danger';
}

/** The newest of some dated items by one of their dates, or null when none has it. */
export function newest<T>(items: readonly T[], dateOf: (item: T) => Date | null): T | null {
  let best: T | null = null;
  let bestTime = Number.NEGATIVE_INFINITY;
  for (const item of items) {
    const time = dateOf(item)?.getTime();
    if (time !== undefined && time > bestTime) {
      best = item;
      bestTime = time;
    }
  }
  return best;
}

/**
 * The theme's grid as a visitor sees it: without the blocks they may not see. When one was left out, the rest settle
 * and widen over the empty columns beside them, so the page has no hole; otherwise the grid is the theme's as is.
 */
export function visibleGrid(grid: readonly OverviewItem[], allowed: Record<OverviewSection, boolean>): OverviewItem[] {
  const shown = grid.filter((item) => allowed[item.block]);
  return shown.length === grid.length ? [...grid] : fillGaps(settleGrid(shown));
}

/**
 * The size a block takes when it is added to the grid: usage across the page, activity tall beside the cards, the
 * console wide and two rows tall, the quick commands a side card, the notes half the page.
 */
export const BLOCK_SIZE: Record<OverviewSection, { w: number; h: number }> = {
  usage: { w: GRID_COLUMNS, h: 1 },
  activity: { w: 7, h: 2 },
  connect: { w: 5, h: 1 },
  glance: { w: 5, h: 1 },
  extensions: { w: GRID_COLUMNS, h: 1 },
  console: { w: 8, h: 2 },
  commands: { w: 4, h: 1 },
  notes: { w: 6, h: 1 },
};

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/**
 * The cell a dragged block `w` columns wide snaps to when its top left corner is `left`, `top` pixels from the grid's
 * top left corner: the nearest one, kept inside the columns and no lower than `rows` (the row just under the others,
 * the bottom a block can be dropped at).
 */
export function snapCell(left: number, top: number, cellWidth: number, rowHeight: number, w: number, rows: number) {
  return {
    x: clamp(Math.round(left / cellWidth), 0, GRID_COLUMNS - w),
    y: clamp(Math.round(top / rowHeight), 0, rows),
  };
}

/**
 * The size a block at column `item.x` takes when its corner is dragged `dx`, `dy` pixels: whole columns and rows, at
 * least GRID_MIN_WIDTH columns and no wider than the columns right of `item.x`, 1 to GRID_MAX_HEIGHT rows.
 */
export function snapSize(item: OverviewItem, dx: number, dy: number, cellWidth: number, rowHeight: number) {
  return {
    w: clamp(item.w + Math.round(dx / cellWidth), GRID_MIN_WIDTH, GRID_COLUMNS - item.x),
    h: clamp(item.h + Math.round(dy / rowHeight), 1, GRID_MAX_HEIGHT),
  };
}

/**
 * Where a drag of `block` leaves the grid: dropped on a cell it moves there (or, from the hidden blocks, joins at its
 * BLOCK_SIZE, kept inside the columns), dropped on the hidden blocks it leaves the grid, and dropped nowhere nothing
 * changes.
 */
export function dropGrid(
  grid: readonly OverviewItem[],
  block: OverviewSection,
  target: { x: number; y: number } | 'hide' | null,
): OverviewItem[] {
  if (target === 'hide') return removeItem(grid, block);
  if (!target) return [...grid];
  if (grid.some((item) => item.block === block)) return moveItem(grid, block, target.x, target.y);
  return placeItem(grid, { block, ...BLOCK_SIZE[block], ...target });
}

/**
 * A keyboard step on `block`: moved one cell (`dx`, `dy` of -1, 0 or 1), or with `resize` grown or shrunk by one
 * column or row from its top left corner. A step past an edge changes nothing.
 */
export function nudgeItem(
  grid: readonly OverviewItem[],
  block: OverviewSection,
  dx: number,
  dy: number,
  resize: boolean,
): OverviewItem[] {
  const item = grid.find((other) => other.block === block);
  if (!item) return [...grid];
  if (resize) {
    const w = clamp(item.w + dx, GRID_MIN_WIDTH, GRID_COLUMNS - item.x);
    const h = clamp(item.h + dy, 1, GRID_MAX_HEIGHT);
    return w === item.w && h === item.h ? [...grid] : resizeItem(grid, block, w, h);
  }
  const x = clamp(item.x + dx, 0, GRID_COLUMNS - item.w);
  const y = Math.max(0, item.y + dy);
  return x === item.x && y === item.y ? [...grid] : moveItem(grid, block, x, y);
}

/**
 * The header's shortcuts: each one's page under the server's base path, and the permission core's route for it asks
 * (any of a list), for those whose route asks one. The console is `/terminal`, where it lives while the overview is
 * on; the resource history needs no permission, only a panel that has it (`corePages.history`).
 */
export const SHORTCUT_PATHS: Record<OverviewShortcut, string> = {
  console: '/terminal',
  history: '/console/history',
  files: '/files',
  backups: '/backups',
  databases: '/databases',
  schedules: '/schedules',
  settings: '/settings',
};

export const SHORTCUT_PERMISSIONS = {
  files: 'files.read',
  backups: 'backups.read',
  databases: ['databases.read', 'database-instances.read'],
  schedules: 'schedules.read',
  settings: 'settings.*',
} as const satisfies Partial<Record<OverviewShortcut, string | readonly string[]>>;

/** The picked shortcuts the visitor gets, in the theme's order: each only with its permission and where its page exists. */
export function shownShortcuts(
  picked: readonly OverviewShortcut[],
  allowed: Record<OverviewShortcut, boolean>,
): OverviewShortcut[] {
  return picked.filter((shortcut) => allowed[shortcut]);
}

/**
 * A ring meter's unfilled share for a used `percent` of its limit, as the dash offset of a circle drawn with a
 * `pathLength` of 100: 100 is an empty ring (no limit, or nothing used), 0 a full one; one decimal.
 */
export function ringOffset(percent: number | null): number {
  if (percent === null || !Number.isFinite(percent)) return 100;
  return Math.round((100 - clamp(percent, 0, 100)) * 10) / 10;
}

// CSI (colours, cursor moves), OSC (titles, links; ended by BEL or ST), and the other two character escapes
// oxlint-disable-next-line no-control-regex -- escape sequences are what it removes
const ANSI = /\u001b(?:\[[0-?]*[ -/]*[@-~]|\][^\u0007\u001b]*(?:\u0007|\u001b\\)?|[@-Z\\-_])/g;
// oxlint-disable-next-line no-control-regex -- control characters are what it removes
const CONTROL = /[\u0000-\u0008\u000b-\u001f\u007f]/g;

/**
 * A console line as plain text for the overview's console block: escape sequences (colours, cursor moves, titles)
 * removed, a carriage return keeping what was written after it as a terminal would, tabs as spaces, other control
 * characters dropped, trailing space trimmed.
 */
export function plainLine(raw: string): string {
  const text = raw.replace(ANSI, '');
  const cut = text.replace(/\r+$/, '').lastIndexOf('\r');
  return (cut === -1 ? text : text.slice(cut + 1)).replace(/\t/g, '  ').replace(CONTROL, '').trimEnd();
}

/**
 * `lines` with each line of `chunks` added (split at line breaks, a closing one ending the last line rather than
 * starting an empty one; each as plainLine() reads it), the newest `max` kept.
 */
export function appendLines(lines: readonly string[], chunks: readonly string[], max: number): string[] {
  const next = [...lines];
  for (const chunk of chunks) {
    const parts = chunk.split('\n');
    if (parts.length > 1 && parts.at(-1) === '') parts.pop();
    for (const line of parts) next.push(plainLine(line));
  }
  return next.length > max ? next.slice(next.length - max) : next;
}

/**
 * Whether the server strip goes above the server page at `pathname`: every page under `/server/<id>/` but the first
 * (the overview, or the console with the overview off) and `/terminal` (the console), whose headers have it all.
 */
export function stripShown(pathname: string): boolean {
  const page = /^\/server\/[^/]+(\/.*)?$/.exec(pathname);
  if (!page) return false;
  const rest = (page[1] ?? '').replace(/\/+$/, '');
  return rest !== '' && rest !== '/terminal';
}
