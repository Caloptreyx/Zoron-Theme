import {
  faBoxArchive,
  faChevronRight,
  faClock,
  faClockRotateLeft,
  faCopy,
  faDatabase,
  faFolderOpen,
  faGamepad,
  faGear,
  faServer,
  faStopwatch,
  faTerminal,
  type IconDefinition,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useQuery } from '@tanstack/react-query';
import { type CSSProperties, type FC, type ReactNode, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import type { OverviewSection, OverviewShortcut } from '../../lib/theme.ts';
import {
  Avatar,
  Button,
  Card,
  CopyOnClick,
  ExtensionSlot,
  formatMilliseconds,
  getAllocations,
  getBackups,
  getSchedules,
  getServerActivity,
  isConflictingState,
  queryKeys,
  ServerContentContainer,
  ServerPowerControls,
  useAuth,
  useRedactedAddress,
  useServerCan,
  useServerStore,
} from '../../lib/core.ts';
import { sortGrid } from '../../lib/grid.ts';
import { corePages } from '../../lib/routes.ts';
import { useZoronTheme } from '../../lib/store.ts';
import { useExtTranslations } from '../../translations.ts';
import { OverviewCommands } from '../console/QuickCommands.tsx';
import { addressOf, phaseOf } from '../home/home.ts';
import { TileButton } from '../tiles/TileEditor.tsx';
import { useServerTile } from '../tiles/useTiles.ts';
import { ConsoleTail } from './ConsoleTail.tsx';
import {
  eventLabel,
  newest,
  SHORTCUT_PATHS,
  SHORTCUT_PERMISSIONS,
  shownShortcuts,
  timeAgo,
  visibleGrid,
} from './overview.ts';
import { ConnectDetails, Section, StatusChip, UsageStrip } from './parts.tsx';

const SHORTCUT_ICONS: Record<OverviewShortcut, IconDefinition> = {
  console: faTerminal,
  history: faClockRotateLeft,
  files: faFolderOpen,
  backups: faBoxArchive,
  databases: faDatabase,
  schedules: faStopwatch,
  settings: faGear,
};

const SHORTCUT_LABELS = {
  console: 'overview.console',
  history: 'overview.history',
  files: 'overview.files',
  backups: 'overview.backups',
  databases: 'overview.databases',
  schedules: 'overview.schedules',
  settings: 'overview.settings',
} as const satisfies Record<OverviewShortcut, string>;

/**
 * The page a server opens on (route `/`). With `serverOverview` on it is Zoron's overview, else the console, which
 * the interceptor in index.ts hands in; reading the theme here (not in the route) lets Studio switch it live. While
 * the server installs, restores, transfers or is suspended for this user, core's ServerStateGuard lets only this
 * route (and the popout) through, so it is the console then, whose output is the one thing to watch.
 */
export function ServerHome({ Console }: { Console: FC }) {
  const theme = useZoronTheme();
  const { user } = useAuth();
  const conflicting = useServerStore((state) => isConflictingState(state.server, user));
  return theme.serverOverview && !conflicting ? <Overview /> : <Console />;
}

/** The clock relative times are measured against, ticking each minute so "3 minutes ago" moves on. */
function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

/** A row of the "at a glance" card: what, how many, a line about it, and a link to its page when allowed. */
function GlanceRow({ to, label, value, detail }: { to: string | null; label: string; value: string; detail: string }) {
  const body = (
    <>
      <div className='min-w-0 flex-1'>
        <span className='block text-sm font-medium'>{label}</span>
        <span className='block truncate text-(length:--zoron-label) text-(--mantine-color-dimmed)'>{detail}</span>
      </div>
      <span className='text-sm tabular-nums'>{value}</span>
      {to && <FontAwesomeIcon icon={faChevronRight} className='text-xs opacity-40' />}
    </>
  );
  return to ? (
    <Link to={to} className='zoron-ov-glance'>
      {body}
    </Link>
  ) : (
    <div className='zoron-ov-glance'>{body}</div>
  );
}

/**
 * Zoron's server overview: the server's name, status, game, node and uptime with core's own power controls, a way to
 * the console and, where the panel has it (1.2.9), to core's resource history; live CPU, memory, disk and network
 * from the server's websocket; recent activity; how to connect (address, SFTP, the ID); and backups, schedules and
 * addresses at a glance; the console's newest lines, the quick commands and the site's notes where the theme adds
 * them. The theme places the blocks on a snap grid and picks the usage style, how much activity, the head (plain,
 * banner, compact or hero), its shortcuts and the description. Each block needs the permission its page needs and is left out without it; the
 * blocks beside it then close the gap.
 */
function Overview() {
  const { t, language } = useExtTranslations();
  const theme = useZoronTheme();
  const server = useServerStore((state) => state.server);
  const state = useServerStore((state) => state.state);
  const stats = useServerStore((state) => state.stats);
  const now = useNow();
  const navigate = useNavigate();
  const canActivity = useServerCan('activity.read');
  const canBackups = useServerCan('backups.read');
  const canSchedules = useServerCan('schedules.read');
  const canAllocations = useServerCan('allocations.read');
  const canConsole = useServerCan('control.console');
  // core's console route asks for `control.read-console` from panel 1.2.11; before, reading it came with the console
  const canReadConsole = useServerCan('control.read-console') || canConsole;
  const canFiles = useServerCan(SHORTCUT_PERMISSIONS.files);
  const canDatabases = useServerCan([...SHORTCUT_PERMISSIONS.databases]);
  const canSettings = useServerCan(SHORTCUT_PERMISSIONS.settings);
  const keys = queryKeys.server(server.uuid);
  const base = `/server/${server.uuidShort}`;

  // the theme's grid without the blocks the visitor may not see (or that would be empty: no extension adds cards),
  // its neighbours widened over the hole that leaves
  const slots = window.extensionContext.extensionRegistry.pages.server.console;
  const allowed: Record<OverviewSection, boolean> = {
    usage: true,
    activity: canActivity,
    connect: true,
    glance: canBackups || canSchedules || canAllocations,
    extensions: slots.statCards.length + slots.statBlocks.length > 0,
    console: canReadConsole,
    commands: canConsole,
    notes: theme.overviewNotes !== '',
  };
  const grid = sortGrid(visibleGrid(theme.overviewGrid, allowed));
  const blocks = grid.map((item) => item.block);
  const glance = blocks.includes('glance');

  // under core's keys, so what core's own pages change (a new backup, a deleted schedule) refreshes these too
  const activity = useQuery({
    queryKey: [...keys.activity.all(null), 'zoron-overview'],
    queryFn: () => getServerActivity(server.uuid, null, 1),
    enabled: blocks.includes('activity'),
  });
  const backups = useQuery({
    queryKey: [...keys.backups.all(), 'zoron-overview'],
    queryFn: () => getBackups(server.uuid, 1),
    enabled: glance && canBackups,
  });
  const schedules = useQuery({
    queryKey: [...keys.schedules.all(), 'zoron-overview'],
    queryFn: () => getSchedules(server.uuid, 1, undefined, 100),
    enabled: glance && canSchedules,
  });
  const allocations = useQuery({
    queryKey: [...keys.network.all(), 'zoron-overview'],
    queryFn: () => getAllocations(server.uuid, 1),
    enabled: glance && canAllocations,
  });

  const phase = phaseOf(server, { state });
  const live = phase === 'running' || phase === 'starting';
  const ago = (date: Date) => timeAgo(date, now, language);
  const address = addressOf(server);
  const displayAddress = useRedactedAddress(address);
  const banner = theme.overviewHeader === 'banner';
  const hero = theme.overviewHeader === 'hero';
  const tile = useServerTile(server);

  // the shortcuts the theme picked that this visitor may open, on a panel that has the page
  const shortcuts = shownShortcuts(theme.overviewShortcuts, {
    console: true,
    history: corePages.history,
    files: canFiles,
    backups: canBackups,
    databases: canDatabases,
    schedules: canSchedules,
    settings: canSettings,
  }).map((shortcut) => (
    <Button
      key={shortcut}
      variant='default'
      className='zoron-ov-shortcut'
      leftSection={<FontAwesomeIcon icon={SHORTCUT_ICONS[shortcut]} />}
      onClick={() => navigate(`${base}${SHORTCUT_PATHS[shortcut]}`)}
    >
      {t(SHORTCUT_LABELS[shortcut], {})}
    </Button>
  ));
  const power = (
    <div className='zoron-ov-power w-full md:w-fit'>
      <ServerPowerControls />
    </div>
  );

  const lastBackup = newest(backups.data?.data ?? [], (backup) => backup.completed ?? backup.created);
  const lastRun = newest(schedules.data?.data ?? [], (schedule) => schedule.lastRun);
  const activeSchedules = (schedules.data?.data ?? []).filter((schedule) => schedule.enabled).length;
  const countOf = (count: number, limit: number) =>
    limit > 0 ? t('overview.countOf', { count: `${count}`, limit: `${limit}` }) : `${count}`;

  const header = (
    <header className='zoron-ov-head flex flex-col gap-4 md:flex-row md:items-start md:justify-between'>
      <div className='flex min-w-0 items-start gap-4'>
        <TileButton server={server} size={hero ? 64 : banner ? 56 : 40} />
        <div className='min-w-0'>
          <div className='flex flex-wrap items-center gap-3'>
            <h1 className='zoron-h1 truncate'>{tile.label}</h1>
            <StatusChip phase={phase} />
          </div>
          <p className='mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-(--mantine-color-dimmed)'>
            <span className='inline-flex items-center gap-1.5'>
              <FontAwesomeIcon icon={faGamepad} className='opacity-60' />
              {server.egg.name}
            </span>
            <span className='inline-flex items-center gap-1.5'>
              <FontAwesomeIcon icon={faServer} className='opacity-60' />
              {server.nodeName}
            </span>
            {live && stats && stats.uptime > 0 && (
              <span className='inline-flex items-center gap-1.5 tabular-nums'>
                <FontAwesomeIcon icon={faClock} className='opacity-60' />
                {t('overview.uptime', { time: formatMilliseconds(stats.uptime, true, false) })}
              </span>
            )}
          </p>
          {theme.overviewDescription && server.description && (
            <p className='mt-3 max-w-[65ch] text-sm text-pretty'>{server.description}</p>
          )}
        </div>
      </div>
      <div className='flex shrink-0 flex-wrap gap-2'>
        {shortcuts}
        {power}
      </div>
    </header>
  );

  // 'compact': one line of the tile, name, state, address, the shortcuts and power, wrapping only where it must
  const compactHeader = (
    <header className='zoron-ov-head zoron-ov-compact'>
      <div className='flex min-w-0 items-center gap-3'>
        <TileButton server={server} size={32} />
        <h1 className='truncate text-lg font-semibold tracking-tight'>{tile.label}</h1>
        <StatusChip phase={phase} />
        {address && (
          <CopyOnClick content={address} className='zoron-ov-compact-address'>
            <span className='truncate'>{displayAddress}</span>
            <FontAwesomeIcon icon={faCopy} className='shrink-0 opacity-50' />
          </CopyOnClick>
        )}
      </div>
      <div className='zoron-ov-compact-actions'>
        {shortcuts}
        {power}
      </div>
    </header>
  );

  const content: Record<OverviewSection, ReactNode> = {
    // keyed by the server, so another server's graphs start their own minute
    usage: <UsageStrip key={server.uuid} usage={theme.overviewUsage} />,
    // as tall as its rows (overview.css), so a new server's one entry isn't a tall empty well; the way to the rest
    // closes it
    activity: (
      <Section
        title={t('overview.activity', {})}
        footer={
          <Link to={`${base}/activity`} className='zoron-ov-link'>
            {t('overview.allActivity', {})}
            <FontAwesomeIcon icon={faChevronRight} className='text-[0.7em]' />
          </Link>
        }
      >
        {activity.isLoading ? (
          // as many rows as the theme shows, each built as a real one (its line heights), so the block keeps its
          // height when they arrive; it only shrinks for a server with fewer entries
          <ul className='zoron-ov-activity' aria-hidden>
            {Array.from({ length: theme.overviewActivityCount }, (_, i) => (
              <li key={i}>
                <span className='zoron-skeleton size-7 shrink-0 rounded-md bg-(--mantine-color-default)' />
                <div className='min-w-0 flex-1'>
                  <span className='zoron-skeleton block w-2/5 rounded-sm bg-(--mantine-color-default) text-sm'>
                    {'\u00a0'}
                  </span>
                  <span className='block text-(length:--zoron-label)'>{'\u00a0'}</span>
                </div>
              </li>
            ))}
          </ul>
        ) : (activity.data?.data.length ?? 0) === 0 ? (
          <p className='py-6 text-center text-sm text-(--mantine-color-dimmed)'>{t('overview.noActivity', {})}</p>
        ) : (
          <ul className='zoron-ov-activity'>
            {activity.data?.data.slice(0, theme.overviewActivityCount).map((entry) => (
              <li key={`${entry.event}-${entry.created.getTime()}`}>
                <Avatar
                  src={entry.user?.avatar ?? undefined}
                  name={entry.user?.username ?? undefined}
                  size={28}
                  radius='md'
                />
                <div className='min-w-0 flex-1'>
                  <span className='block truncate text-sm'>{eventLabel(entry.event)}</span>
                  <span className='block truncate text-(length:--zoron-label) text-(--mantine-color-dimmed)'>
                    {entry.user?.username ?? (entry.isSchedule ? t('overview.schedule', {}) : t('overview.system', {}))}
                  </span>
                </div>
                <time
                  dateTime={entry.created.toISOString()}
                  title={entry.created.toLocaleString(language || undefined)}
                  className='shrink-0 text-(length:--zoron-label) text-(--mantine-color-dimmed)'
                >
                  {ago(entry.created)}
                </time>
              </li>
            ))}
          </ul>
        )}
      </Section>
    ),
    connect: (
      <Section title={t('overview.connect', {})}>
        <ConnectDetails />
      </Section>
    ),
    glance: (
      <Section title={t('overview.glance', {})}>
        <div className='flex flex-col'>
          {canBackups && (
            <GlanceRow
              to={`${base}/backups`}
              label={t('overview.backups', {})}
              value={countOf(backups.data?.total ?? 0, server.featureLimits.backups)}
              detail={
                lastBackup
                  ? t('overview.lastBackup', { time: ago(lastBackup.completed ?? lastBackup.created) })
                  : t('overview.noBackups', {})
              }
            />
          )}
          {canSchedules && (
            <GlanceRow
              to={`${base}/schedules`}
              label={t('overview.schedules', {})}
              value={countOf(schedules.data?.total ?? 0, server.featureLimits.schedules)}
              detail={
                lastRun?.lastRun
                  ? t('overview.lastRun', { count: `${activeSchedules}`, time: ago(lastRun.lastRun) })
                  : t('overview.activeSchedules', { count: `${activeSchedules}` })
              }
            />
          )}
          {canAllocations && (
            <GlanceRow
              to={`${base}/network`}
              label={t('overview.addresses', {})}
              value={countOf(allocations.data?.total ?? 0, server.featureLimits.allocations)}
              detail={address ? displayAddress : t('overview.noAddress', {})}
            />
          )}
        </div>
      </Section>
    ),
    // core's console slots, where other extensions put their cards (an auto stop countdown, players online), which
    // the console's details panel shows too
    extensions: (
      <div className='zoron-ov-extensions'>
        <ExtensionSlot components={slots.statCards} name='console-stat-card' />
        <ExtensionSlot components={slots.statBlocks} name='console-stat-block' />
      </div>
    ),
    console: <ConsoleTail key={server.uuid} lines={theme.overviewConsoleLines} base={base} />,
    commands: (
      <Section title={t('console.commands', {})}>
        <OverviewCommands />
      </Section>
    ),
    // the site's own plain text (normalizeTheme's plainText), its line breaks kept by CSS
    notes: (
      <Section title={t('overview.notes', {})}>
        <p className='zoron-ov-notes'>{theme.overviewNotes}</p>
      </Section>
    ),
  };

  return (
    <ServerContentContainer title={t('overview.title', {})} hideTitleComponent>
      <div className='zoron-ov flex flex-col gap-(--zoron-stack)'>
        {theme.overviewHeader === 'compact' ? (
          compactHeader
        ) : hero ? (
          // the site's image (SAFE_URL, so it cannot leave the url()) under a veil of the page colour, or the accents
          <Card
            className='zoron-ov-hero'
            data-image={theme.overviewHeroImage ? '' : undefined}
            style={
              theme.overviewHeroImage
                ? ({ '--zoron-hero-image': `url("${theme.overviewHeroImage}")` } as CSSProperties)
                : undefined
            }
          >
            {header}
          </Card>
        ) : banner ? (
          <Card className='zoron-ov-banner'>{header}</Card>
        ) : (
          header
        )}

        {/* in reading order, so the one column a narrow page shows follows the grid row by row */}
        <div className='zoron-ov-grid'>
          {grid.map((item) => (
            <div
              key={item.block}
              className='zoron-ov-cell'
              data-block={item.block}
              style={
                {
                  '--zoron-col': item.x + 1,
                  '--zoron-span': item.w,
                  '--zoron-row': item.y + 1,
                  '--zoron-rows': item.h,
                } as CSSProperties
              }
            >
              {content[item.block]}
            </div>
          ))}
        </div>
      </div>
    </ServerContentContainer>
  );
}
