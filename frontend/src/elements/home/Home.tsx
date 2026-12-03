import {
  faArrowDown,
  faArrowDownWideShort,
  faArrowUp,
  faArrowUpWideShort,
  faCheck,
  faChevronDown,
  faGamepad,
  faGaugeHigh,
  faGrip,
  faList,
  faMagnifyingGlass,
  faServer,
  faSliders,
  faTableCells,
  faTableCellsLarge,
  faTableColumns,
  faTableList,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { type ComponentProps, cloneElement, type ReactElement, type ReactNode, useEffect, useState } from 'react';
import {
  AccountContentContainer,
  BulkActionBar,
  Button,
  Card,
  type CoreServer,
  getServers,
  Menu,
  Switch,
  TextInput,
  useAdminCan,
  useAuth,
  useBulkPowerActions,
  useServerListShowOthers,
  useUserStore,
} from '../../lib/core.ts';
import { useGroupServers, useLoadServerGroups } from '../../lib/groups.ts';
import { inPreviewFrame, useZoronTheme } from '../../lib/store.ts';
import { HOME_LAYOUTS, type HomeLayout } from '../../lib/theme.ts';
import { gameGlyph } from '../../lib/tiles.ts';
import { useExtTranslations } from '../../translations.ts';
import { TILE_ICON_DEFS } from '../tiles/TileFace.tsx';
import { useFolderColor, useServerTiles } from '../tiles/useTiles.ts';
import {
  type BoardColumn,
  boardOf,
  type HomeSection,
  homeLayoutOf,
  type LayoutPick,
  nextSortPick,
  parseLayoutPick,
  parseSortPick,
  SORTS,
  type Sort,
  type SortPick,
  STATUS_FILTERS,
  type StatusFilter,
  sectionsOf,
  sortDirection,
  sortPickKey,
  statusCounts,
  visibleServers,
} from './home.ts';
import HomeTable from './HomeTable.tsx';
import ServerCard from './ServerCard.tsx';

type ContainerProps = ComponentProps<typeof AccountContentContainer>;

/**
 * Core's two server lists (all, grouped) render through AccountContentContainer with their own registries; the
 * interceptor in index.ts hands those here. With `homePage` on, the container stays (page title, padding, every
 * extension's slots, Zoron's greeting among them) and its content becomes Zoron's page, which covers both lists.
 */
export function HomeSwitch({ element }: ContainerProps & { element: ReactElement<ContainerProps> }) {
  const theme = useZoronTheme();
  if (!theme.homePage) return element;
  return cloneElement(element, { hideTitleComponent: true, children: <Home /> });
}

/** The chosen sort and its direction, per browser (`sortPickKey`). */
const SORT_KEY = 'zoron:home-sort';
/** The visitor's own layout, per browser, while the site lets visitors pick (`homeLayoutChoice`). */
const LAYOUT_KEY = 'zoron:home-layout';
/** Pages of core's server list (26 servers each) loaded at most; past that, the page says how many it shows. */
const MAX_PAGES = 10;

const FILTER_LABEL = {
  all: 'home.all',
  online: 'home.filterOnline',
  offline: 'home.filterOffline',
  attention: 'home.filterAttention',
} as const satisfies Record<StatusFilter, string>;
const SORT_LABEL = {
  default: 'home.sortDefault',
  name: 'home.sortName',
  status: 'home.sortStatus',
  game: 'home.sortGame',
  node: 'home.sortNode',
  address: 'home.sortAddress',
  cpu: 'home.sortCpu',
  memory: 'home.sortMemory',
  disk: 'home.sortDisk',
  uptime: 'home.sortUptime',
} as const satisfies Record<Sort, string>;
const LAYOUT_LABEL = {
  cards: 'home.layoutCards',
  compact: 'home.layoutCompact',
  list: 'home.layoutList',
  table: 'home.layoutTable',
  detailed: 'home.layoutDetailed',
  tiles: 'home.layoutTiles',
  board: 'home.layoutBoard',
} as const satisfies Record<HomeLayout, string>;
const LAYOUT_ICON = {
  cards: faTableCellsLarge,
  compact: faTableCells,
  list: faList,
  table: faTableList,
  detailed: faGaugeHigh,
  tiles: faGrip,
  board: faTableColumns,
} satisfies Record<HomeLayout, typeof faList>;
const BOARD_LABEL = {
  running: 'home.boardRunning',
  changing: 'home.boardChanging',
  offline: 'home.boardOffline',
  attention: 'home.boardAttention',
} as const satisfies Record<BoardColumn, string>;
/** The state colour each board column's dot takes (home.css's status colours). */
const BOARD_PHASE = {
  running: 'running',
  changing: 'starting',
  offline: 'offline',
  attention: 'failed',
} as const satisfies Record<BoardColumn, string>;

/** Every server the user can list (or, for an admin who asks, other users' servers), up to MAX_PAGES pages. */
async function loadServers(others: boolean): Promise<{ servers: CoreServer[]; total: number }> {
  const first = await getServers(1, undefined, others);
  const pages = Math.min(MAX_PAGES, Math.ceil(first.total / Math.max(1, first.perPage)));
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, pages - 1) }, (_, i) => getServers(i + 2, undefined, others)),
  );
  return { servers: [first, ...rest].flatMap((page) => page.data), total: first.total };
}

function Chip({
  active,
  onClick,
  count,
  color,
  children,
}: {
  active: boolean;
  onClick: () => void;
  count?: number;
  color?: string;
  children: ReactNode;
}) {
  return (
    <button type='button' className='zoron-chip' data-active={active || undefined} onClick={onClick}>
      {color && <span className='zoron-chip-dot' style={{ background: color }} />}
      {children}
      {count !== undefined && <span className='zoron-chip-count'>{count}</span>}
    </button>
  );
}

function Empty({ title, hint, action }: { title: string; hint: string; action?: ReactNode }) {
  return (
    <Card className='zoron-home-empty'>
      <span className='zoron-home-empty-icon'>
        <FontAwesomeIcon icon={faServer} />
      </span>
      <span className='text-(length:--mantine-h3-font-size) font-semibold'>{title}</span>
      <span className='text-sm text-(--mantine-color-dimmed)'>{hint}</span>
      {action}
    </Card>
  );
}

const bar = (width: string) => (
  <div className={`zoron-skeleton h-3 ${width} max-w-[50%] rounded bg-(--mantine-color-default)`} />
);
const tileBlock = (size: number) => (
  <div
    className='zoron-skeleton shrink-0 bg-(--mantine-color-default)'
    style={{ width: size, height: size, borderRadius: `calc(${size}px * var(--zoron-tile-ratio))` }}
  />
);

/** Placeholders shaped like the layout's servers while the list loads. */
function Skeleton({ layout }: { layout: HomeLayout }) {
  const rows = [0, 1, 2, 3];
  if (layout === 'list' || layout === 'table') {
    return (
      <Card className={layout === 'list' ? 'zoron-home-list' : 'zoron-home-tcard'} data-skeleton>
        {rows.map((i) => (
          <div key={i} className='zoron-home-row-skeleton'>
            {tileBlock(layout === 'list' ? 34 : 28)}
            {bar('w-40')}
            {layout === 'table' && (
              <div className='ml-auto flex gap-6'>
                {[0, 1, 2].map((j) => (
                  <span key={j}>{bar('w-12')}</span>
                ))}
              </div>
            )}
          </div>
        ))}
      </Card>
    );
  }
  if (layout === 'tiles') {
    return (
      <div className='zoron-home-launch'>
        {rows.map((i) => (
          <div key={i} className='zoron-home-launch-item' data-skeleton>
            {tileBlock(64)}
            {bar('w-16')}
          </div>
        ))}
      </div>
    );
  }
  if (layout === 'board') {
    return (
      <div className='zoron-home-board'>
        {[2, 1, 1].map((count, i) => (
          <div key={i} className='zoron-home-board-col'>
            <div className='zoron-home-board-head'>{bar('w-20')}</div>
            {Array.from({ length: count }, (_, j) => (
              <Card key={j} className='zoron-home-card zoron-skeleton' data-layout='compact' data-skeleton />
            ))}
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className='zoron-home-grid' data-layout={layout}>
      {[0, 1, 2].map((i) => (
        <Card key={i} className='zoron-home-card zoron-skeleton' data-layout={layout} data-skeleton />
      ))}
    </div>
  );
}

/**
 * Zoron's servers page (`homePage` on), in place of both of core's lists: a search, status chips with counts, a chip
 * per server group (the rail's folders), a sort, then the servers in the theme's layout (`homeLayout`): 'cards', a
 * grid of server cards with address, uptime and power buttons; 'compact', a denser grid of small cards (tile, name,
 * game, state; power stays in the menu); 'list', one surface with a row per server in shared columns; 'table', a
 * sortable table with live CPU, memory and disk; 'detailed', large cards with live usage bars; 'tiles', a launcher
 * grid of big server tiles; 'board', a column per state (running, starting or stopping, offline, needing attention)
 * of compact cards. With `homeLayoutChoice` a menu beside the sort lets each visitor pick their own
 * (`zoron:home-layout`), except in Studio's preview, which shows the draft's. With `homeGroups` the servers come in
 * sections by `homeGroupBy` (server group, node or game); the board keeps its state columns instead. Selecting
 * servers brings up core's bulk power bar. Live state and usage come from core's store, polled per node while the
 * page is open.
 */
export default function Home() {
  const { t } = useExtTranslations();
  const { user } = useAuth();
  const isAdmin = useAdminCan('servers.read');
  const [showOthers, setShowOthers] = useServerListShowOthers();
  const others = isAdmin && showOthers;
  const groups = useUserStore((state) => state.serverGroups);
  const usage = useUserStore((state) => state.serverResourceUsage);
  const subscribeToNode = useUserStore((state) => state.subscribeToNode);
  const { handleBulkPowerAction, bulkActionLoading } = useBulkPowerActions();
  const tiles = useServerTiles();
  const folderColor = useFolderColor();
  useLoadServerGroups();
  const theme = useZoronTheme();

  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [groupUuid, setGroupUuid] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [sortPick, setSortPick] = useState<SortPick>(() => {
    try {
      return parseSortPick(localStorage.getItem(SORT_KEY));
    } catch {
      return parseSortPick(null);
    }
  });
  const { sort } = sortPick;
  // Studio's preview frame shares the editor's storage, so it neither reads nor keeps a pick: the draft decides
  const [pick, setPick] = useState<LayoutPick | null>(() => {
    if (inPreviewFrame) return null;
    try {
      return parseLayoutPick(localStorage.getItem(LAYOUT_KEY));
    } catch {
      return null;
    }
  });
  const layout = homeLayoutOf(theme, pick);

  const all = useQuery({
    queryKey: ['zoron', 'home-servers', user?.uuid, others],
    queryFn: () => loadServers(others),
    enabled: !!user && !user.suspended,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
  const shownGroups = [...groups].filter((group) => group.serverOrder.length > 0).sort((a, b) => a.order - b.order);
  const group = shownGroups.find((candidate) => candidate.uuid === groupUuid) ?? null;
  const grouped = useGroupServers(group);
  const pool = group ? grouped.servers : (all.data?.servers ?? []);
  const loading = group ? !grouped.loaded : !all.data;

  // poll every node the listed servers live on while the page is open, as core's cards do one by one
  const nodes = [...new Set(pool.map((server) => server.nodeUuid))].sort().join(',');
  useEffect(() => {
    const unsubscribe = nodes ? nodes.split(',').map((node) => subscribeToNode(node)) : [];
    return () => {
      for (const stop of unsubscribe) stop();
    };
  }, [nodes, subscribeToNode]);

  const shown = visibleServers(pool, usage, { query, status, sort, reversed: sortPick.reversed }, tiles);
  const counts = statusCounts(pool, usage, query, tiles);
  const filtered = query.trim() !== '' || status !== 'all' || group !== null;
  const shownUuids = shown.map((server) => server.uuid);
  const allShownSelected = shownUuids.length > 0 && shownUuids.every((uuid) => selected.includes(uuid));
  const someShownSelected = shownUuids.some((uuid) => selected.includes(uuid));
  // sections by group only over the user's own servers as a whole, and only once some shown server is in a group;
  // by node or game over whatever is shown. The board's columns are by state, so it takes none.
  const by = theme.homeGroupBy;
  const sections =
    theme.homeGroups && layout !== 'board' && (by !== 'folder' || (!group && !others))
      ? sectionsOf(shown, { by, groups: shownGroups, sort })
      : [];
  const sectioned = by === 'folder' ? sections.some((section) => section.group !== null) : sections.length > 0;

  const chooseSort = (next: Sort) => {
    const picked = nextSortPick(sortPick, next);
    setSortPick(picked);
    try {
      localStorage.setItem(SORT_KEY, sortPickKey(picked));
    } catch {
      // storage blocked: the sort lasts until the next load
    }
  };
  const chooseLayout = (next: HomeLayout) => {
    setPick({ layout: next, over: inPreviewFrame ? theme.homeLayout : null });
    if (inPreviewFrame) return;
    try {
      localStorage.setItem(LAYOUT_KEY, next);
    } catch {
      // storage blocked: the layout lasts until the next load
    }
  };
  const toggle = (uuid: string, on: boolean) =>
    setSelected((current) => (on ? [...current, uuid] : current.filter((other) => other !== uuid)));
  const toggleAllShown = () =>
    setSelected(
      allShownSelected
        ? selected.filter((uuid) => !shownUuids.includes(uuid))
        : [...new Set([...selected, ...shownUuids])],
    );
  const clearFilters = () => {
    setQuery('');
    setStatus('all');
    setGroupUuid(null);
  };
  const card = (server: (typeof shown)[number], as: HomeLayout = layout) => (
    <ServerCard
      key={server.uuid}
      server={server}
      usage={usage[server.uuid]}
      layout={as}
      selected={selected.includes(server.uuid)}
      selecting={selected.length > 0}
      onSelect={(on) => toggle(server.uuid, on)}
    />
  );
  const serverList = (list: typeof shown) => {
    const cards = list.map((server) => card(server));
    // the list is one surface, its rows sharing the columns of one grid
    if (layout === 'list') {
      return (
        <Card className='zoron-home-list'>
          <div className='zoron-home-rows'>{cards}</div>
        </Card>
      );
    }
    if (layout === 'tiles') return <div className='zoron-home-launch'>{cards}</div>;
    return (
      <div className='zoron-home-grid' data-layout={layout}>
        {cards}
      </div>
    );
  };
  // a section's heading: the folder's colour, the node, or the game's glyph where Zoron knows it
  const sectionHead = (section: HomeSection<(typeof shown)[number], (typeof shownGroups)[number]>) => {
    const glyph = by === 'game' ? gameGlyph(section.name) : null;
    return (
      <span className='zoron-home-section'>
        {section.group ? (
          <span className='zoron-chip-dot' style={{ background: folderColor(section.group.name) }} />
        ) : (
          by !== 'folder' && (
            <FontAwesomeIcon
              className='zoron-home-section-icon'
              icon={by === 'node' ? faServer : glyph ? TILE_ICON_DEFS[glyph] : faGamepad}
            />
          )
        )}
        <span className='truncate'>{section.name ?? t('home.otherServers', {})}</span>
        <span className='zoron-home-section-count'>{section.servers.length}</span>
      </span>
    );
  };
  const table = (
    <HomeTable
      sections={
        sectioned
          ? sections.map((section) => ({ key: section.key, head: sectionHead(section), servers: section.servers }))
          : [{ key: 'all', head: null, servers: shown }]
      }
      row={(server) => card(server)}
      pick={sortPick}
      onSort={chooseSort}
      allSelected={allShownSelected}
      someSelected={someShownSelected}
      onSelectAll={toggleAllShown}
    />
  );
  // the board: a column per state, each with its count, of compact cards
  const board = (
    <div className='zoron-home-board'>
      {boardOf(shown, usage).map(({ column, servers }) => (
        <section key={column} className='zoron-home-board-col' aria-labelledby={`zoron-board-${column}`}>
          <h3 className='zoron-home-board-head' id={`zoron-board-${column}`}>
            <span className='zoron-status' data-phase={BOARD_PHASE[column]} data-bare>
              <span className='zoron-status-dot' />
            </span>
            <span className='truncate'>{t(BOARD_LABEL[column], {})}</span>
            <span className='zoron-home-section-count'>{servers.length}</span>
          </h3>
          {servers.length > 0 ? (
            servers.map((server) => card(server, 'compact'))
          ) : (
            <p className='zoron-home-board-empty'>{t('home.boardEmpty', {})}</p>
          )}
        </section>
      ))}
    </div>
  );

  // the sort's choices, in the desktop's sort menu and the phone's View menu: the sort that is on shows its direction,
  // and picking it again reverses it
  const direction = sortDirection(sortPick);
  const sortItems = (
    <>
      <Menu.Label>{t('home.sort', {})}</Menu.Label>
      {SORTS.map((option) => (
        <Menu.Item
          key={option}
          closeMenuOnClick={option !== sort || option === 'default'}
          onClick={() => chooseSort(option)}
          rightSection={
            option !== sort ? null : direction === null ? (
              <FontAwesomeIcon icon={faCheck} />
            ) : (
              <>
                <FontAwesomeIcon icon={direction === 'ascending' ? faArrowUp : faArrowDown} />
                <span className='sr-only'>
                  {t(direction === 'ascending' ? 'home.ascending' : 'home.descending', {})}
                </span>
              </>
            )
          }
        >
          {t(SORT_LABEL[option], {})}
        </Menu.Item>
      ))}
    </>
  );
  const layoutItems = HOME_LAYOUTS.map((option) => (
    <Menu.Item
      key={option}
      leftSection={<FontAwesomeIcon icon={LAYOUT_ICON[option]} fixedWidth />}
      onClick={() => chooseLayout(option)}
      rightSection={option === layout ? <FontAwesomeIcon icon={faCheck} /> : null}
      aria-current={option === layout || undefined}
    >
      {t(LAYOUT_LABEL[option], {})}
    </Menu.Item>
  ));

  return (
    <div className='zoron-home flex flex-col gap-(--zoron-stack)'>
      <div className='flex flex-col gap-3'>
        <div className='flex flex-wrap items-center gap-3'>
          <h2 className='mr-auto text-(length:--mantine-h2-font-size) font-semibold tracking-tight'>
            {t('home.title', {})}
            <span className='ml-2 text-base font-normal text-(--mantine-color-dimmed)'>{pool.length}</span>
          </h2>
          {/* a bulk action, so it shows once a selection has started, beside the bar core brings up for it */}
          {selected.length > 0 && shown.length > 0 && (
            <button
              type='button'
              className='zoron-chip'
              data-active={allShownSelected || undefined}
              aria-pressed={allShownSelected}
              onClick={toggleAllShown}
            >
              <FontAwesomeIcon icon={faCheck} />
              {t('home.selectAll', {})}
            </button>
          )}
          {isAdmin && (
            <Switch
              label={t('home.showOthers', {})}
              checked={showOthers}
              onChange={(event) => {
                setGroupUuid(null);
                setSelected([]);
                setShowOthers(event.currentTarget.checked);
              }}
            />
          )}
          <div className='flex w-full gap-2 sm:w-auto'>
            <TextInput
              className='min-w-0 flex-1 sm:w-72 sm:flex-none'
              placeholder={t('home.search', {})}
              aria-label={t('home.search', {})}
              leftSection={<FontAwesomeIcon icon={faMagnifyingGlass} />}
              value={query}
              onChange={(event) => setQuery(event.currentTarget.value)}
            />
            {/* a phone folds the sort and the layout into one menu, so the search keeps the row */}
            <div className='sm:hidden'>
              <Menu position='bottom-end' withinPortal>
                <Menu.Target>
                  <Button
                    variant='default'
                    className='zoron-home-viewbtn'
                    leftSection={<FontAwesomeIcon icon={faSliders} />}
                  >
                    {t('home.view', {})}
                  </Button>
                </Menu.Target>
                <Menu.Dropdown className='zoron-home-viewmenu'>
                  {sortItems}
                  {theme.homeLayoutChoice && (
                    <>
                      <Menu.Divider />
                      <Menu.Label>{t('home.layout', {})}</Menu.Label>
                      {layoutItems}
                    </>
                  )}
                </Menu.Dropdown>
              </Menu>
            </div>
            <div className='hidden gap-2 sm:flex'>
              <Menu position='bottom-end' withinPortal>
                <Menu.Target>
                  <Button
                    variant='default'
                    className='zoron-home-viewbtn'
                    leftSection={
                      <FontAwesomeIcon icon={direction === 'ascending' ? faArrowUpWideShort : faArrowDownWideShort} />
                    }
                  >
                    {t(SORT_LABEL[sort], {})}
                  </Button>
                </Menu.Target>
                <Menu.Dropdown className='zoron-home-viewmenu'>{sortItems}</Menu.Dropdown>
              </Menu>
              {/* seven layouts: a menu naming the one shown, each choice with its icon */}
              {theme.homeLayoutChoice && (
                <Menu position='bottom-end' withinPortal>
                  <Menu.Target>
                    <Button
                      variant='default'
                      className='zoron-home-viewbtn zoron-home-views'
                      aria-label={t('home.layoutIs', { layout: t(LAYOUT_LABEL[layout], {}) })}
                      leftSection={<FontAwesomeIcon icon={LAYOUT_ICON[layout]} fixedWidth />}
                      rightSection={<FontAwesomeIcon icon={faChevronDown} className='text-[0.625rem] opacity-60' />}
                    >
                      {t(LAYOUT_LABEL[layout], {})}
                    </Button>
                  </Menu.Target>
                  <Menu.Dropdown className='zoron-home-viewmenu'>
                    <Menu.Label>{t('home.layout', {})}</Menu.Label>
                    {layoutItems}
                  </Menu.Dropdown>
                </Menu>
              )}
            </div>
          </div>
        </div>

        <div className='zoron-chips' role='toolbar'>
          {STATUS_FILTERS.filter((filter) => filter !== 'attention' || counts.attention > 0).map((filter) => (
            <Chip key={filter} active={status === filter} count={counts[filter]} onClick={() => setStatus(filter)}>
              {t(FILTER_LABEL[filter], {})}
            </Chip>
          ))}
          {shownGroups.length > 0 && !others && (
            <>
              <span className='zoron-chips-sep' />
              <Chip active={group === null} onClick={() => setGroupUuid(null)}>
                {t('home.allServers', {})}
              </Chip>
              {shownGroups.map((candidate) => (
                <Chip
                  key={candidate.uuid}
                  active={group?.uuid === candidate.uuid}
                  count={candidate.serverOrder.length}
                  color={folderColor(candidate.name)}
                  onClick={() => setGroupUuid(group?.uuid === candidate.uuid ? null : candidate.uuid)}
                >
                  {candidate.name}
                </Chip>
              ))}
            </>
          )}
        </div>
      </div>

      {loading ? (
        <Skeleton layout={layout} />
      ) : pool.length === 0 ? (
        <Empty title={t('home.noServers', {})} hint={t('home.noServersHint', {})} />
      ) : shown.length === 0 ? (
        <Empty
          title={t('home.noMatch', {})}
          hint={t('home.noMatchHint', {})}
          action={
            filtered && (
              <Button variant='default' onClick={clearFilters}>
                {t('home.clearFilters', {})}
              </Button>
            )
          }
        />
      ) : layout === 'board' ? (
        board
      ) : layout === 'table' ? (
        table
      ) : sectioned ? (
        sections.map((section) => (
          <section key={section.key} className='flex flex-col gap-3'>
            <h3>{sectionHead(section)}</h3>
            {serverList(section.servers)}
          </section>
        ))
      ) : (
        serverList(shown)
      )}

      {!group && all.data && all.data.total > all.data.servers.length && (
        <p className='text-center text-sm text-(--mantine-color-dimmed)'>
          {t('home.capped', { count: `${all.data.servers.length}`, total: `${all.data.total}` })}
        </p>
      )}

      <BulkActionBar
        selectedCount={selected.length}
        onClear={() => setSelected([])}
        onAction={async (action) => {
          await handleBulkPowerAction(selected, action);
          setSelected([]);
        }}
        loading={bulkActionLoading}
      />
    </div>
  );
}
