import {
  faChevronDown,
  faFolder,
  faMagnifyingGlass,
  faMoon,
  faServer,
  faSun,
  faWandMagicSparkles,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Menu, useComputedColorScheme } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import {
  isValidElement,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import type { TopNavStyle } from '../../lib/theme.ts';
import type { RailGroup } from './folders.ts';
import {
  Avatar,
  getServers,
  isAdmin,
  Popover,
  Sidebar,
  Tooltip,
  useAuth,
  useGlobalStore,
  useQuickActionsStore,
  useServerStore,
  useUserStore,
} from '../../lib/core.ts';
import { useGroupServers, useLoadServerGroups } from '../../lib/groups.ts';
import { setMotionPref, useMotionPref, useZoronTheme } from '../../lib/store.ts';
import { useExtTranslations } from '../../translations.ts';
import { phaseOf } from '../home/home.ts';
import { LOGIN_LINK_GLYPHS } from '../LoginLinks.tsx';
import { TileSquare } from '../tiles/TileFace.tsx';
import { type TileServer, useFolderColor, useServerTile, useTileOf } from '../tiles/useTiles.ts';
import { PhoneChrome, SkipLink } from './Chrome.tsx';
import {
  type Area,
  accountCards,
  areaOf,
  dividerLabel,
  type PanelNodes,
  pageOwnsPower,
  panelNodes,
  type SidebarProps,
} from './nav.ts';
import { opensNewTab, railList, serverOf } from './options.ts';
import { Rail, useSchemeSwitch } from './Rail.tsx';
import { centredRoom, fitLinks, moreStart, serverPlace, type TopItemKind, topAreas } from './topnav.ts';

const PAGES_LABEL = {
  home: 'topnav.pagesHome',
  admin: 'topnav.pagesAdmin',
  server: 'topnav.pagesServer',
} as const satisfies Record<Area, string>;

/**
 * `sidebar: 'top'`: from lg up a bar across the top in the theme's `topNavStyle` ('bar', 'centred', 'tabs', or 'rail'
 * with Zoron's rail beside it), below lg the phone chrome every Zoron layout shares. The bar renders from the theme the
 * store holds when core first mounts (bootTheme), so a refresh never shows another layout first.
 */
export function TopShell({ header, footer, children }: SidebarProps) {
  const theme = useZoronTheme();
  const { pathname } = useLocation();
  const area = areaOf(pathname);
  const nodes = panelNodes(header, children);
  const account = accountCards(footer);
  const ownsPower = pageOwnsPower(pathname, theme);
  const style = theme.topNavStyle;
  return (
    <>
      <SkipLink area={area} />
      {style === 'rail' && (
        <div className='zoron-topnav-side sticky top-0 z-40 hidden h-screen shrink-0 lg:flex'>
          <Rail area={area} account={account} />
        </div>
      )}
      {/* with the rail, its avatar opens the account menu, so core's account card is mounted there only */}
      <TopBar style={style} area={area} nodes={nodes} account={style === 'rail' ? [] : account} ownsPower={ownsPower} />
      <PhoneChrome area={area} account={account} nodes={nodes} ownsPower={ownsPower} />
    </>
  );
}

function TopBar({
  style,
  area,
  nodes,
  account,
  ownsPower,
}: {
  style: TopNavStyle;
  area: Area;
  nodes: PanelNodes;
  account: ReactNode[];
  ownsPower: boolean;
}) {
  const { t } = useExtTranslations();
  const theme = useZoronTheme();
  const { pathname } = useLocation();
  const { user } = useAuth();
  const server = area === 'server' ? serverOf(pathname) : null;
  const place = serverPlace(style);
  const admin = theme.railAdmin && isAdmin(user);
  const pages = t(PAGES_LABEL[area], {});
  // core's server block (name, state, power), its power row left out where the page has its own
  const block = server && nodes.head.length > 0 && (
    <div className='zoron-panel-head zoron-topnav-head' data-page-power={ownsPower || undefined}>
      {nodes.head}
    </div>
  );

  if (style === 'rail') {
    return (
      <header className='zoron-topnav hidden lg:block' data-style={style}>
        {/* the rail lights the area; on a server's pages core's server block leads the links */}
        <div className='zoron-topnav-inner'>
          {block}
          <TopLinks menu={nodes.menu} label={pages} fit />
        </div>
      </header>
    );
  }

  const areas = (
    <AreaNav
      area={area}
      admin={admin}
      server={place === 'row' ? server : null}
      chip={server && place === 'popover' ? <ServerChip id={server} block={block || null} /> : null}
    />
  );
  const end = (
    <div className='zoron-topnav-end'>
      <TopActions server={server} />
      <TopAccount account={account} />
    </div>
  );

  if (style === 'tabs') {
    return (
      <header className='zoron-topnav hidden lg:block' data-style={style}>
        <div className='zoron-topnav-inner'>
          <Brand />
          {areas}
          {end}
        </div>
        <div className='zoron-topnav-inner zoron-topnav-second'>
          {block}
          <TopLinks menu={nodes.menu} label={pages} fit={false} />
        </div>
      </header>
    );
  }

  return (
    <header className='zoron-topnav hidden lg:block' data-style={style}>
      <div className='zoron-topnav-inner'>
        <Brand />
        <TopLinks menu={nodes.menu} label={pages} lead={areas} fit centred={style === 'centred'} />
        {end}
      </div>
    </header>
  );
}

/** The app's mark and name, the way home. */
function Brand() {
  const app = useGlobalStore((state) => state.settings.app);
  const light = useComputedColorScheme('dark') === 'light';
  return (
    <Link to='/' className='zoron-topnav-start zoron-topnav-brand'>
      <img src={(light && app.iconLight) || app.icon} alt='' className='size-8 shrink-0 object-contain' />
      <span className='truncate'>{app.name}</span>
    </Link>
  );
}

/** The areas: the servers list, Admin for admins, and on a server's pages that server (its tile, or its chip). */
function AreaNav({
  area,
  admin,
  server,
  chip,
}: {
  area: Area;
  admin: boolean;
  /** the server a page is on, named as an area of its own (the two row style) */
  server: string | null;
  /** the server a page is on as a chip opening its block (the one row styles) */
  chip: ReactNode;
}) {
  const { t } = useExtTranslations();
  const { pathname } = useLocation();
  return (
    <nav className='zoron-topnav-areas' aria-label={t('topnav.areas', {})}>
      {topAreas({ admin, server }).map((entry) => {
        if (entry === 'server') return server && <ServerTab key={entry} id={server} />;
        const active = entry === 'home' ? area === 'home' && !pathname.startsWith('/account') : area === 'admin';
        return (
          <Link
            key={entry}
            to={entry === 'home' ? '/' : '/admin'}
            className='zoron-topnav-link'
            data-active={active || undefined}
            aria-current={active ? 'page' : undefined}
          >
            {t(entry === 'home' ? 'topnav.servers' : 'topnav.admin', {})}
          </Link>
        );
      })}
      {chip}
    </nav>
  );
}

/** The server a page is on once core's store holds it (the store keeps the last one until the next loads). */
function useCurrentServer(id: string) {
  const server = useServerStore((state) => state.server);
  return server && (server.uuidShort === id || server.uuid === id) ? server : null;
}

/** The two row style's area for the server a page is on: its tile and the user's own name for it. */
function ServerTab({ id }: { id: string }) {
  const { t } = useExtTranslations();
  const server = useCurrentServer(id);
  return (
    <Link to={`/server/${id}`} className='zoron-topnav-link zoron-topnav-server' data-active aria-current='page'>
      {server ? <ServerName server={server} /> : t('shell.server', {})}
    </Link>
  );
}

function ServerName({ server }: { server: TileServer }) {
  const tile = useServerTile(server);
  return (
    <>
      <TileSquare tile={tile} size={22} />
      <span className='truncate'>{tile.label}</span>
    </>
  );
}

/**
 * The one row styles' server chip, on a server's pages: the server's tile, name and state, opening core's server
 * block (a link to its first page and its power, which the block leaves out where the page has its own). Kept mounted
 * while closed, so the block's force stop confirmation outlives the popover.
 */
function ServerChip({ id, block }: { id: string; block: ReactNode }) {
  const { t } = useExtTranslations();
  const { pathname } = useLocation();
  const server = useCurrentServer(id);
  const state = useServerStore((store) => store.state);
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);
  const phase = server ? phaseOf(server, { state }) : null;

  const face = (
    <>
      {server ? <ServerName server={server} /> : <span className='truncate'>{t('shell.server', {})}</span>}
      {phase && (
        <span className='zoron-status' data-phase={phase} data-bare aria-hidden>
          <span className='zoron-status-dot' />
        </span>
      )}
    </>
  );
  if (!block || !server || !phase) {
    return (
      <Link to={`/server/${id}`} className='zoron-topnav-link zoron-topnav-server' data-active aria-current='page'>
        {face}
      </Link>
    );
  }
  const label = t('topnav.serverDetails', { name: server.name, state: t(`home.${phase}`, {}) });
  return (
    <Popover opened={open} onChange={setOpen} position='bottom-start' offset={8} width={280} keepMounted>
      <Popover.Target>
        <button
          type='button'
          className='zoron-topnav-link zoron-topnav-server'
          data-active
          aria-label={label}
          aria-expanded={open}
          aria-haspopup='dialog'
          onClick={() => setOpen((shown) => !shown)}
        >
          {face}
          <FontAwesomeIcon icon={faChevronDown} className='zoron-topnav-caret' />
        </button>
      </Popover.Target>
      <Popover.Dropdown className='zoron-topnav-pop'>{block}</Popover.Dropdown>
    </Popover>
  );
}

/** A page link entry: core's node and what it is, a section's label read off core's divider. */
type Entry = { key: string; kind: TopItemKind; node: ReactNode; label?: string };

/** Core's menu as row entries: links (in their permission wrappers), rules and section labels; spacers left out. */
function entriesOf(menu: ReactNode[]): Entry[] {
  return menu.flatMap((node, index): Entry[] => {
    if (!isValidElement(node) || node.type === 'div') return [];
    const key = String(node.key ?? index);
    if (node.type !== Sidebar.Divider) return [{ key, kind: 'link', node }];
    const label = dividerLabel(node) ?? undefined;
    return [{ key, kind: label ? 'label' : 'divider', node, label }];
  });
}

/** The room the links get: their region's width, or in the centred bar what keeps them at the window's centre. */
function availableRoom(region: HTMLElement, centred: boolean): number {
  const inner = region.parentElement;
  if (!centred || !inner) return region.clientWidth;
  const style = getComputedStyle(inner);
  const width = inner.clientWidth - Number.parseFloat(style.paddingLeft) - Number.parseFloat(style.paddingRight);
  const side = (selector: string) => inner.querySelector<HTMLElement>(`:scope > ${selector}`)?.offsetWidth ?? 0;
  return centredRoom(
    width,
    side('.zoron-topnav-start'),
    side('.zoron-topnav-end'),
    Number.parseFloat(style.columnGap) || 0,
  );
}

/**
 * The area's page links (core's Sidebar.Link nodes, wrappers kept) in one row. `fit`: the links that do not fit go
 * into a More menu (sections' labels head their links there; the rules between sections show as hairlines in the row);
 * else the row scrolls sideways (the two row style), with the section labels as quiet group labels. `lead` (the areas)
 * goes before the links in the same group, which the centred style draws as one pill.
 */
function TopLinks({
  menu,
  label,
  lead,
  fit,
  centred = false,
}: {
  menu: ReactNode[];
  label: string;
  lead?: ReactNode;
  fit: boolean;
  centred?: boolean;
}) {
  const { t } = useExtTranslations();
  const { pathname } = useLocation();
  const entries = entriesOf(menu);
  const [cut, setCut] = useState(entries.length);
  const [moreCurrent, setMoreCurrent] = useState(false);
  const [open, setOpen] = useState(false);
  const region = useRef<HTMLDivElement>(null);
  const leadBox = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const more = useRef<HTMLSpanElement>(null);
  const signature = entries.map((entry) => entry.key).join('|');

  useEffect(() => setOpen(false), [pathname]);

  useLayoutEffect(() => {
    const box = region.current;
    const links = row.current;
    const button = more.current;
    if (!fit || !box || !links || !button) return;
    const measure = () => {
      if (!box.offsetParent) return;
      const gap = Number.parseFloat(getComputedStyle(links).columnGap) || 0;
      // each entry's outer width (a rule's margins included), rounded up so subpixel text never spills
      const items = [...links.children].map((child) => {
        const style = getComputedStyle(child);
        const width = child.getBoundingClientRect().width;
        return {
          kind: ((child as HTMLElement).dataset.kind ?? 'link') as TopItemKind,
          width:
            width > 0
              ? Math.ceil(width + Number.parseFloat(style.marginLeft) + Number.parseFloat(style.marginRight))
              : 0,
        };
      });
      const group = box.firstElementChild as HTMLElement | null;
      const groupStyle = group ? getComputedStyle(group) : null;
      const padding = groupStyle
        ? Number.parseFloat(groupStyle.paddingLeft) + Number.parseFloat(groupStyle.paddingRight)
        : 0;
      const groupGap = groupStyle ? Number.parseFloat(groupStyle.columnGap) || 0 : 0;
      const leading = leadBox.current ? Math.ceil(leadBox.current.getBoundingClientRect().width) + groupGap : 0;
      const room = Math.floor(availableRoom(box, centred)) - padding - leading;
      const count = fitLinks(items, room, button.getBoundingClientRect().width, gap);
      setCut(count);
      setMoreCurrent([...links.children].slice(count).some((child) => child.querySelector('[aria-current="page"]')));
    };
    measure();
    const observer = new ResizeObserver(measure);
    const watched = [box, box.parentElement, leadBox.current, button, ...links.children];
    if (centred) watched.push(...(box.parentElement?.children ?? []));
    for (const element of watched) if (element) observer.observe(element);
    return () => observer.disconnect();
  }, [fit, centred, signature, pathname]);

  // the two row style's tab row keeps the current page's link in view, clear of the edge fades
  useLayoutEffect(() => {
    const links = row.current;
    if (fit || !links || links.scrollWidth <= links.clientWidth) return;
    const current = links.querySelector('[aria-current="page"]');
    if (!current) return;
    const outer = links.getBoundingClientRect();
    const inner = current.getBoundingClientRect();
    if (inner.left < outer.left + 32) links.scrollLeft -= outer.left + 32 - inner.left;
    else if (inner.right > outer.right - 32) links.scrollLeft += inner.right - outer.right + 32;
  }, [fit, pathname]);

  const shown = fit ? Math.min(cut, entries.length) : entries.length;
  const idle = shown >= entries.length;
  const overflow = entries.slice(
    moreStart(
      entries.map((entry) => entry.kind),
      shown,
    ),
  );

  return (
    <div ref={region} className='zoron-topnav-links'>
      <div className='zoron-topnav-group'>
        {lead && (
          <div ref={leadBox} className='zoron-topnav-lead'>
            {lead}
          </div>
        )}
        <nav className='zoron-topnav-pages' aria-label={label}>
          <div ref={row} className='zoron-topnav-row' data-scroll={!fit || undefined}>
            {entries.map((entry, index) => {
              const over = index >= shown || undefined;
              if (entry.kind === 'link')
                return (
                  <span key={entry.key} className='zoron-topnav-item' data-kind='link' data-over={over}>
                    {entry.node}
                  </span>
                );
              if (entry.kind === 'label' && !fit)
                return (
                  <span key={entry.key} className='zoron-topnav-item zoron-topnav-label' data-kind='label'>
                    {entry.label}
                  </span>
                );
              return (
                <span
                  key={entry.key}
                  className='zoron-topnav-item zoron-topnav-sep'
                  data-kind={entry.kind}
                  data-over={over}
                  aria-hidden
                />
              );
            })}
          </div>
          {fit && (
            <span ref={more} className='zoron-topnav-more-box' data-idle={idle || undefined}>
              <Menu
                opened={open && !idle}
                onChange={setOpen}
                position='bottom-end'
                offset={8}
                width={240}
                classNames={{ dropdown: 'zoron-topnav-more' }}
              >
                <Menu.Target>
                  <button
                    type='button'
                    className='zoron-topnav-link'
                    data-active={moreCurrent || undefined}
                    tabIndex={idle ? -1 : undefined}
                    aria-hidden={idle || undefined}
                  >
                    {t('topnav.more', {})}
                    <FontAwesomeIcon icon={faChevronDown} className='zoron-topnav-caret' />
                  </button>
                </Menu.Target>
                <Menu.Dropdown
                  onClick={(event) => {
                    if ((event.target as Element).closest('a')) setOpen(false);
                  }}
                >
                  {overflow.map((entry) =>
                    entry.kind === 'link' ? (
                      <div key={entry.key} className='zoron-topnav-more-item'>
                        {entry.node}
                      </div>
                    ) : entry.kind === 'label' ? (
                      <Menu.Label key={entry.key}>{entry.label}</Menu.Label>
                    ) : (
                      <Menu.Divider key={entry.key} />
                    ),
                  )}
                </Menu.Dropdown>
              </Menu>
            </span>
          )}
        </nav>
      </div>
    </div>
  );
}

/** One of the bar's icon buttons, named by a tooltip under it. */
function BarButton({
  label,
  tip = label,
  pressed,
  onClick,
  children,
}: {
  label: string;
  tip?: string;
  pressed?: boolean;
  onClick: (event: ReactMouseEvent<HTMLButtonElement>) => void;
  children: ReactNode;
}) {
  return (
    <Tooltip label={tip} position='bottom' withArrow openDelay={150} classNames={{ tooltip: 'zoron-tip' }}>
      <button type='button' className='zoron-topnav-icon' aria-label={label} aria-pressed={pressed} onClick={onClick}>
        {children}
      </button>
    </Tooltip>
  );
}

/**
 * The bar's actions, as the rail's options ask: search (core's quick actions), the site's pinned links, the scheme
 * and motion switches, and the servers menu.
 */
function TopActions({ server }: { server: string | null }) {
  const { t } = useExtTranslations();
  const theme = useZoronTheme();
  const setQuickActionsOpen = useQuickActionsStore((state) => state.setOpen);
  const reduce = useMotionPref() === 'reduce';
  return (
    <>
      {theme.railSearch && (
        <BarButton label={t('shell.search', {})} onClick={() => setQuickActionsOpen(true)}>
          <FontAwesomeIcon icon={faMagnifyingGlass} />
        </BarButton>
      )}
      {theme.railLinks.map((link, index) => {
        const external = opensNewTab(link.url);
        const body = <FontAwesomeIcon icon={LOGIN_LINK_GLYPHS[link.icon]} />;
        const label = external ? t('shell.newTab', { name: link.label }) : link.label;
        return (
          <Tooltip
            key={index}
            label={link.label}
            position='bottom'
            withArrow
            openDelay={150}
            classNames={{ tooltip: 'zoron-tip' }}
          >
            {external ? (
              <a
                href={link.url}
                target='_blank'
                rel='noopener noreferrer'
                className='zoron-topnav-icon'
                aria-label={label}
              >
                {body}
              </a>
            ) : (
              <Link to={link.url} className='zoron-topnav-icon' aria-label={label}>
                {body}
              </Link>
            )}
          </Tooltip>
        );
      })}
      {theme.railSchemeToggle && <SchemeSwitch />}
      {theme.railMotionToggle && (
        <BarButton
          label={t('shell.reduceMotion', {})}
          pressed={reduce}
          onClick={() => setMotionPref(reduce ? null : 'reduce')}
        >
          <FontAwesomeIcon icon={faWandMagicSparkles} />
        </BarButton>
      )}
      {theme.railServers !== 'none' && <JumpMenu current={server} />}
    </>
  );
}

/** `railSchemeToggle`: the other scheme in one press, the rail's switch (`useSchemeSwitch`) as a bar button. */
function SchemeSwitch() {
  const { t } = useExtTranslations();
  const { next, change } = useSchemeSwitch();
  return (
    <BarButton label={t(next === 'light' ? 'shell.toLight' : 'shell.toDark', {})} onClick={change}>
      <FontAwesomeIcon icon={next === 'light' ? faSun : faMoon} />
    </BarButton>
  );
}

/** The servers menu: the user's folders and their servers, then the loose ones (`railServers`, `railServerCount`). */
function JumpMenu({ current }: { current: string | null }) {
  const { t } = useExtTranslations();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);
  return (
    <Menu
      opened={open}
      onChange={setOpen}
      position='bottom-end'
      offset={8}
      width={272}
      classNames={{ dropdown: 'zoron-topnav-jump' }}
    >
      <Tooltip
        label={t('topnav.jump', {})}
        position='bottom'
        withArrow
        openDelay={150}
        disabled={open}
        classNames={{ tooltip: 'zoron-tip' }}
      >
        <Menu.Target>
          <button type='button' className='zoron-topnav-icon' aria-label={t('topnav.jump', {})}>
            <FontAwesomeIcon icon={faServer} />
          </button>
        </Menu.Target>
      </Tooltip>
      <Menu.Dropdown>
        <JumpList current={current} />
      </Menu.Dropdown>
    </Menu>
  );
}

/** The menu's list, fetched as it opens: the rail's queries, so the two share one cache. */
function JumpList({ current }: { current: string | null }) {
  const { t } = useExtTranslations();
  const theme = useZoronTheme();
  const { user } = useAuth();
  const groups = useUserStore((state) => state.serverGroups);
  useLoadServerGroups();
  const signedIn = !!user && !user.suspended;
  const servers = useQuery({
    queryKey: ['zoron', 'rail-servers', user?.uuid],
    queryFn: () => getServers(1),
    enabled: signedIn && theme.railServers === 'all' && theme.railServerCount > 0,
    staleTime: 60_000,
  });
  const list = railList(servers.data?.data ?? [], groups, theme);
  return (
    <>
      {list.folders && groups.map((group) => <JumpGroup key={group.uuid} group={group} current={current} />)}
      {list.loose.length > 0 && (
        <>
          {list.folders && groups.length > 0 && <Menu.Label>{t('topnav.otherServers', {})}</Menu.Label>}
          {list.loose.map((server) => (
            <JumpServer key={server.uuid} server={server} current={current} />
          ))}
        </>
      )}
      <Menu.Divider />
      <Menu.Item component={Link} to='/' leftSection={<FontAwesomeIcon icon={faServer} className='w-5' />}>
        {t('topnav.allServers', {})}
      </Menu.Item>
    </>
  );
}

function JumpGroup({ group, current }: { group: RailGroup; current: string | null }) {
  const { servers } = useGroupServers(group);
  const folderColor = useFolderColor();
  if (servers.length === 0) return null;
  return (
    <>
      <Menu.Label className='zoron-topnav-folder'>
        <FontAwesomeIcon icon={faFolder} style={{ color: folderColor(group.name) }} />
        <span className='truncate'>{group.name}</span>
      </Menu.Label>
      {servers.map((server) => (
        <JumpServer key={server.uuid} server={server} current={current} />
      ))}
    </>
  );
}

function JumpServer({ server, current }: { server: TileServer & { uuidShort: string }; current: string | null }) {
  const tile = useTileOf()(server);
  const here = current === server.uuidShort || current === server.uuid;
  return (
    <Menu.Item
      component={Link}
      to={`/server/${server.uuidShort}`}
      aria-current={here ? 'page' : undefined}
      data-here={here || undefined}
      leftSection={<TileSquare tile={tile} size={24} />}
    >
      <span className='block truncate'>{tile.label}</span>
    </Menu.Item>
  );
}

/**
 * The avatar: core's account menu (the account, colour scheme, address redaction, logging out) from core's own
 * account card, mounted hidden here, as the rail's avatar opens it; without that card, the way to the account page.
 */
function TopAccount({ account }: { account: ReactNode[] }) {
  const { t } = useExtTranslations();
  const { user } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const cards = useRef<HTMLDivElement>(null);
  if (!user || account.length === 0) return null;

  const openAccount = (event: ReactMouseEvent<HTMLButtonElement>) => {
    const card = cards.current?.querySelector('#sidebar-account-card');
    if (!card) {
      navigate('/account');
      return;
    }
    const box = event.currentTarget.getBoundingClientRect();
    card.dispatchEvent(
      new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: box.right, clientY: box.bottom + 6 }),
    );
  };
  const active = pathname.startsWith('/account');

  return (
    <>
      <Tooltip
        label={t('shell.account', {})}
        position='bottom'
        withArrow
        openDelay={150}
        classNames={{ tooltip: 'zoron-tip' }}
      >
        <button
          type='button'
          className='zoron-topnav-icon zoron-topnav-avatar'
          aria-label={t('shell.account', {})}
          aria-haspopup='menu'
          data-active={active || undefined}
          onClick={openAccount}
        >
          <Avatar src={user.avatar} name={user.username} size={30} radius='xl' />
        </button>
      </Tooltip>
      <div ref={cards} hidden>
        {account}
      </div>
    </>
  );
}
