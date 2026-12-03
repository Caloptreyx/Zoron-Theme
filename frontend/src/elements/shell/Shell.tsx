import { faBars, faHouse, faMagnifyingGlass, faServer } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Drawer } from '@mantine/core';
import { type MouseEvent, type ReactElement, type ReactNode, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import type { RailPanelWidth } from '../../lib/theme.ts';
import {
  ActionIcon,
  useGlobalStore,
  useQuickActionsStore,
  useRelativePageStore,
  useServerStore,
  useVisualViewportBottomInset,
} from '../../lib/core.ts';
import { inPreviewFrame, useResting, useZoronTheme } from '../../lib/store.ts';
import { useExtTranslations } from '../../translations.ts';
import { TileSquare } from '../tiles/TileFace.tsx';
import { type TileServer, useServerTile } from '../tiles/useTiles.ts';
import {
  accountCards,
  type Area,
  areaOf,
  type PanelNodes,
  pageOwnsPower,
  panelNodes,
  type SidebarProps,
} from './nav.ts';
import { PANEL_KEY, panelCollapsed, phoneBarItems, serverOf, storedPanel } from './options.ts';
import { AppMark, Rail } from './Rail.tsx';

/** Each area's router content column, where "Skip to content" lands. */
const ROOT_IDS = { home: 'dashboard-root', server: 'server-root', admin: 'admin-root' } as const satisfies Record<
  Area,
  string
>;

/**
 * `sidebar: 'rail'` replaces core's sidebar on the dashboard, server and admin pages: an icon rail of areas and
 * servers, a collapsible context panel with core's own links, and below lg a top bar whose menu opens both in a
 * drawer (or, with `phoneNav: 'bar'`, a bar along the bottom edge). The setup wizard (its sidebar lists its steps)
 * and the other layouts keep core's element; there html carries `data-zoron-page-power` while the page has its own
 * power controls, so the server block in core's header leaves its row out as the panel's does.
 */
export default function Shell({ element, ...props }: SidebarProps & { element: ReactElement }) {
  const theme = useZoronTheme();
  const { pathname } = useLocation();
  const core = theme.sidebar !== 'rail' || pathname.startsWith('/oobe');
  const corePower = core && pageOwnsPower(pathname, theme);
  useEffect(() => {
    if (!corePower) return;
    const root = document.documentElement;
    root.setAttribute('data-zoron-page-power', '');
    return () => root.removeAttribute('data-zoron-page-power');
  }, [corePower]);
  if (core) return element;
  return <RailShell {...props} />;
}

/** The visitor's own panel toggle; the preview frame shares the editor's storage, so it neither reads nor writes it. */
function readPanel(): boolean | null {
  if (inPreviewFrame) return null;
  try {
    return storedPanel(localStorage.getItem(PANEL_KEY));
  } catch {
    return null;
  }
}

function RailShell({ header, footer, children }: SidebarProps) {
  const theme = useZoronTheme();
  const { t } = useExtTranslations();
  const { pathname } = useLocation();
  const app = useGlobalStore((state) => state.settings.app);
  const setHasMobileNavbar = useRelativePageStore((state) => state.setHasMobileNavbar);
  const pageHeader = useRelativePageStore((state) => state.pageHeader);
  const quickActionsOpen = useQuickActionsStore((state) => state.open);
  const setQuickActionsOpen = useQuickActionsStore((state) => state.setOpen);
  const [drawer, setDrawer] = useState(false);
  // null until the visitor toggles the panel: it then follows the theme's default, live in Studio's preview
  const [toggled, setToggled] = useState(readPanel);
  const collapsed = panelCollapsed(toggled, theme);
  const phoneBar = theme.phoneNav === 'bar';
  const resting = useResting();

  // as core's drawer: closed by a navigation and by the quick actions palette opening over it
  useEffect(() => setDrawer(false), [pathname]);
  useEffect(() => {
    if (quickActionsOpen) setDrawer(false);
  }, [quickActionsOpen]);
  // as core's sidebar (panel 1.2.4): the top bar takes the page's title, which pages then hide below lg
  useEffect(() => {
    if (!setHasMobileNavbar) return;
    setHasMobileNavbar(true);
    return () => setHasMobileNavbar(false);
  }, [setHasMobileNavbar]);

  const toggle = () => {
    const next = !collapsed;
    setToggled(next);
    if (inPreviewFrame) return;
    try {
      localStorage.setItem(PANEL_KEY, next ? 'collapsed' : 'open');
    } catch {
      // storage blocked: the state lasts until the next load
    }
  };

  const area = areaOf(pathname);
  const nodes = panelNodes(header, children);
  const account = accountCards(footer);
  const ownsPower = pageOwnsPower(pathname, theme);

  // the router's content column: focused (made focusable once) rather than navigated to, so the URL keeps no hash
  const skipToContent = (event: MouseEvent<HTMLAnchorElement>) => {
    const content = document.getElementById(ROOT_IDS[area]);
    if (!content) return;
    event.preventDefault();
    if (!content.hasAttribute('tabindex')) content.setAttribute('tabindex', '-1');
    content.focus();
  };

  return (
    <>
      <a href={`#${ROOT_IDS[area]}`} className='zoron-skip' onClick={skipToContent}>
        {t('shell.skip', {})}
      </a>

      <div className='zoron-shell sticky top-0 z-40 hidden h-screen shrink-0 lg:flex'>
        <Rail area={area} account={account} collapsed={collapsed} onToggle={toggle} />
        <Panel area={area} nodes={nodes} ownsPower={ownsPower} collapsed={collapsed} width={theme.railPanelWidth} />
      </div>

      {/* with the phone bar, its Menu and search take the top bar's buttons, which keeps the page's title */}
      <div
        className='zoron-topbar sticky top-0 z-50 flex h-14 items-center gap-2 px-3 lg:hidden'
        data-phone-bar={phoneBar || undefined}
      >
        {!phoneBar && (
          <ActionIcon
            variant='subtle'
            color='gray'
            size='lg'
            aria-label={t('shell.menu', {})}
            onClick={() => setDrawer(true)}
          >
            <FontAwesomeIcon icon={faBars} />
          </ActionIcon>
        )}
        <Link
          to='/'
          className={`flex min-w-0 items-center gap-2 ${pageHeader ? 'shrink-0' : ''}`}
          aria-label={pageHeader ? app.name : undefined}
        >
          <AppMark />
          {!pageHeader && <span className='truncate text-sm font-semibold'>{app.name}</span>}
        </Link>
        {pageHeader ? (
          <div className='flex min-w-0 flex-1 flex-col'>
            <span className='truncate text-sm leading-tight font-semibold'>{pageHeader.title}</span>
            {pageHeader.subtitle && (
              <span className='truncate text-xs leading-tight text-(--mantine-color-dimmed)'>
                {pageHeader.subtitle}
              </span>
            )}
          </div>
        ) : (
          <div className='flex-1' />
        )}
        {!phoneBar && (
          <ActionIcon
            variant='subtle'
            color='gray'
            size='lg'
            aria-label={t('shell.search', {})}
            onClick={() => setQuickActionsOpen(true)}
          >
            <FontAwesomeIcon icon={faMagnifyingGlass} />
          </ActionIcon>
        )}
      </div>

      {phoneBar && <PhoneBar area={area} drawer={drawer} onMenu={() => setDrawer(true)} />}

      <Drawer
        opened={drawer}
        onClose={() => setDrawer(false)}
        withCloseButton={false}
        // leaves a strip of the page to tap out on, however narrow the phone
        size='min(360px, calc(100vw - 3rem))'
        padding={0}
        classNames={{ content: 'zoron-drawer' }}
        // resting motion (reduced, or 'none'): the drawer is there at once rather than sliding
        transitionProps={resting ? { duration: 0 } : undefined}
        styles={{ body: { height: '100%' } }}
      >
        <div className='flex h-full'>
          {/* no hover on a phone: the rail names its tiles under them */}
          <Rail area={area} account={account} labelled />
          <Panel area={area} nodes={nodes} ownsPower={ownsPower} collapsed={false} />
        </div>
      </Drawer>
    </>
  );
}

/**
 * `phoneNav: 'bar'`: below lg, Home, the server the page is on, search and Menu (the drawer) along the bottom edge,
 * named under their icons as a tab bar is. It steps aside while the on-screen keyboard is up.
 */
function PhoneBar({ area, drawer, onMenu }: { area: Area; drawer: boolean; onMenu: () => void }) {
  const { t } = useExtTranslations();
  const { pathname } = useLocation();
  const setQuickActionsOpen = useQuickActionsStore((state) => state.setOpen);
  const keyboard = useVisualViewportBottomInset() > 0;
  const server = area === 'server' ? serverOf(pathname) : null;
  return (
    <nav
      className='zoron-phonebar'
      aria-label={t('shell.phoneBar', {})}
      data-hidden={keyboard || undefined}
      inert={keyboard}
    >
      {phoneBarItems(server).map((item) => {
        if (item === 'home')
          return (
            <PhoneBarEntry
              key={item}
              label={t('shell.home', {})}
              to='/'
              active={area === 'home' && !pathname.startsWith('/account')}
            >
              <FontAwesomeIcon icon={faHouse} />
            </PhoneBarEntry>
          );
        if (item === 'server') return server && <PhoneServer key={item} id={server} />;
        if (item === 'search')
          return (
            <PhoneBarEntry key={item} label={t('shell.search', {})} onClick={() => setQuickActionsOpen(true)}>
              <FontAwesomeIcon icon={faMagnifyingGlass} />
            </PhoneBarEntry>
          );
        return (
          <PhoneBarEntry key={item} label={t('shell.menu', {})} expanded={drawer} onClick={onMenu}>
            <FontAwesomeIcon icon={faBars} />
          </PhoneBarEntry>
        );
      })}
    </nav>
  );
}

function PhoneBarEntry({
  label,
  to,
  active = false,
  expanded,
  onClick,
  children,
}: {
  label: string;
  to?: string;
  active?: boolean;
  expanded?: boolean;
  onClick?: () => void;
  children: ReactNode;
}) {
  const body = (
    <>
      <span className='zoron-phonebar-icon' aria-hidden>
        {children}
      </span>
      <span className='zoron-phonebar-name'>{label}</span>
    </>
  );
  return to ? (
    <Link
      to={to}
      className='zoron-phonebar-item'
      data-active={active || undefined}
      aria-current={active ? 'page' : undefined}
    >
      {body}
    </Link>
  ) : (
    <button type='button' className='zoron-phonebar-item' aria-expanded={expanded} onClick={onClick}>
      {body}
    </button>
  );
}

/** The server the page is on: its tile and name once core's store holds it, a plain server icon until then. */
function PhoneServer({ id }: { id: string }) {
  const { t } = useExtTranslations();
  const server = useServerStore((state) => state.server);
  if (server && (server.uuidShort === id || server.uuid === id)) return <PhoneServerTile id={id} server={server} />;
  return (
    <PhoneBarEntry label={t('shell.server', {})} to={`/server/${id}`} active>
      <FontAwesomeIcon icon={faServer} />
    </PhoneBarEntry>
  );
}

function PhoneServerTile({ id, server }: { id: string; server: TileServer }) {
  const tile = useServerTile(server);
  return (
    <PhoneBarEntry label={tile.label} to={`/server/${id}`} active>
      <TileSquare tile={tile} size={24} />
    </PhoneBarEntry>
  );
}

function Panel({
  area,
  nodes,
  ownsPower,
  collapsed,
  width = 'default',
}: {
  area: Area;
  nodes: PanelNodes;
  /** the page has its own power controls, so the server block leaves its out */
  ownsPower: boolean;
  collapsed: boolean;
  /** `railPanelWidth`; the drawer's panel fills what the rail leaves instead */
  width?: RailPanelWidth;
}) {
  const { t } = useExtTranslations();
  return (
    <aside
      id='sidebar-content'
      className='zoron-panel h-full shrink-0 overflow-hidden'
      data-collapsed={collapsed || undefined}
      data-width={width}
      inert={collapsed}
    >
      <div className='zoron-panel-body flex h-full flex-col py-3 pr-3 pl-1'>
        {/* a server page opens with core's server block, which names it */}
        {area !== 'server' && (
          <h2 className='px-2 pt-2 pb-3 text-lg font-semibold tracking-tight'>
            {t(area === 'admin' ? 'shell.adminTitle' : 'shell.homeTitle', {})}
          </h2>
        )}
        {nodes.head.length > 0 && (
          <div className='zoron-panel-head shrink-0' data-page-power={ownsPower || undefined}>
            {nodes.head}
          </div>
        )}
        <div className='zoron-panel-scroll flex min-h-0 flex-1 flex-col overflow-y-auto'>{nodes.menu}</div>
      </div>
    </aside>
  );
}
