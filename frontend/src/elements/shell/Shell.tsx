import { faBars, faMagnifyingGlass } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Drawer } from '@mantine/core';
import { type MouseEvent, type ReactElement, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { ActionIcon, useGlobalStore, useQuickActionsStore, useRelativePageStore } from '../../lib/core.ts';
import { useZoronTheme } from '../../lib/store.ts';
import { useExtTranslations } from '../../translations.ts';
import {
  accountCards,
  type Area,
  areaOf,
  type PanelNodes,
  pageOwnsPower,
  panelNodes,
  type SidebarProps,
} from './nav.ts';
import { AppMark, Rail } from './Rail.tsx';

/** The panel's collapsed state, per browser. */
const PANEL_KEY = 'zoron:panel';

/** Each area's router content column, where "Skip to content" lands. */
const ROOT_IDS = { home: 'dashboard-root', server: 'server-root', admin: 'admin-root' } as const satisfies Record<
  Area,
  string
>;

/**
 * `sidebar: 'rail'` replaces core's sidebar on the dashboard, server and admin pages: an icon rail of areas and
 * servers, a collapsible context panel with core's own links, and below lg a top bar whose menu opens both in a
 * drawer. The setup wizard (its sidebar lists its steps) and the other layouts keep core's element.
 */
export default function Shell({ element, ...props }: SidebarProps & { element: ReactElement }) {
  const theme = useZoronTheme();
  const { pathname } = useLocation();
  if (theme.sidebar !== 'rail' || pathname.startsWith('/oobe')) return element;
  return <RailShell {...props} />;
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
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(PANEL_KEY) === 'collapsed';
    } catch {
      return false;
    }
  });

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
    setCollapsed(next);
    try {
      if (next) localStorage.setItem(PANEL_KEY, 'collapsed');
      else localStorage.removeItem(PANEL_KEY);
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
        <Panel area={area} nodes={nodes} ownsPower={ownsPower} collapsed={collapsed} />
      </div>

      <div className='zoron-topbar sticky top-0 z-50 flex h-14 items-center gap-2 px-3 lg:hidden'>
        <ActionIcon
          variant='subtle'
          color='gray'
          size='lg'
          aria-label={t('shell.menu', {})}
          onClick={() => setDrawer(true)}
        >
          <FontAwesomeIcon icon={faBars} />
        </ActionIcon>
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
        <ActionIcon
          variant='subtle'
          color='gray'
          size='lg'
          aria-label={t('shell.search', {})}
          onClick={() => setQuickActionsOpen(true)}
        >
          <FontAwesomeIcon icon={faMagnifyingGlass} />
        </ActionIcon>
      </div>

      <Drawer
        opened={drawer}
        onClose={() => setDrawer(false)}
        withCloseButton={false}
        // leaves a strip of the page to tap out on, however narrow the phone
        size='min(360px, calc(100vw - 3rem))'
        padding={0}
        classNames={{ content: 'zoron-drawer' }}
        styles={{ body: { height: '100%' } }}
      >
        <div className='flex h-full'>
          {/* no hover on a phone: the rail names its tiles beside them */}
          <Rail area={area} account={account} labelled />
          <Panel area={area} nodes={nodes} ownsPower={ownsPower} collapsed={false} />
        </div>
      </Drawer>
    </>
  );
}

function Panel({
  area,
  nodes,
  ownsPower,
  collapsed,
}: {
  area: Area;
  nodes: PanelNodes;
  /** the page has its own power controls, so the server block leaves its out */
  ownsPower: boolean;
  collapsed: boolean;
}) {
  const { t } = useExtTranslations();
  return (
    <aside
      id='sidebar-content'
      className='zoron-panel h-full shrink-0 overflow-hidden'
      data-collapsed={collapsed || undefined}
      inert={collapsed}
    >
      <div className='flex h-full w-[256px] flex-col py-3 pr-3 pl-1'>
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
