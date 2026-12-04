import { faAnglesLeft, faAnglesRight } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Tooltip as MantineTooltip } from '@mantine/core';
import { type FocusEvent, type PointerEvent, type ReactNode, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { Avatar, useAuth, useGlobalStore } from '../../lib/core.ts';
import { useZoronTheme } from '../../lib/store.ts';
import { useExtTranslations } from '../../translations.ts';
import { ServerBlockButton } from './Block.tsx';
import { type Area, menuWaiting, type PanelNodes } from './nav.ts';
import { shownParts } from './options.ts';
import {
  AppMark,
  currentServer,
  IconEntries,
  MotionButton,
  NavLinks,
  NavStart,
  RailButton,
  RailServers,
  RowEntries,
  SchemeButton,
  useAccountMenu,
  useRailServersSettled,
} from './Rail.tsx';
import { NavMenu } from './Sections.tsx';

/** The link a tooltip names, and where it sits in the list. */
type Tip = { label: string; top: number; height: number };

/**
 * Names core's page links in Zoron's tooltip where they show as icons only (the dock, a folded sidebar): one tooltip
 * for the list, on the link under the pointer or keyboard focus, its name the link's own (still its accessible name).
 */
export function LinkTips({
  enabled,
  className,
  children,
}: {
  enabled: boolean;
  className: string;
  children: ReactNode;
}) {
  const [tip, setTip] = useState<Tip | null>(null);
  const show = (target: EventTarget, box: HTMLElement) => {
    const link = target instanceof Element ? target.closest('a') : null;
    if (!enabled || !link || !box.contains(link)) {
      setTip(null);
      return;
    }
    const outer = box.getBoundingClientRect();
    const inner = link.getBoundingClientRect();
    setTip({ label: link.textContent?.trim() ?? '', top: inner.top - outer.top, height: inner.height });
  };
  return (
    <div
      className={`relative ${className}`}
      onPointerOver={(event: PointerEvent<HTMLDivElement>) => {
        if (event.pointerType === 'mouse') show(event.target, event.currentTarget);
      }}
      onPointerLeave={() => setTip(null)}
      onFocus={(event: FocusEvent<HTMLDivElement>) => {
        if (event.target.matches(':focus-visible')) show(event.target, event.currentTarget);
      }}
      onBlur={() => setTip(null)}
    >
      {children}
      {/* Mantine's own tooltip: core's wraps its trigger in a span before panel 1.2.11's `unwrapped` */}
      <MantineTooltip
        label={tip?.label ?? ''}
        opened={tip !== null && tip.label !== ''}
        position='right'
        withArrow
        classNames={{ tooltip: 'zoron-tip' }}
      >
        <span className='zoron-tip-anchor' style={{ top: tip?.top ?? 0, height: tip?.height ?? 0 }} aria-hidden />
      </MantineTooltip>
    </div>
  );
}

/**
 * `sidebar: 'sidebar'`: one labelled column in place of the rail and panel. The app and its name, search, Home and
 * Admin, then the area's page links (core's menu, the server block pinned above or below it on a server's pages) and
 * the servers in `navOrder`'s order, then the pinned links and the account row with the scheme and motion switches
 * and the fold toggle. `folded`: the icon only column it folds to (`navCollapse`), where the server block is its
 * tile's popover and section labels are rules.
 */
export function SideNav({
  area,
  nodes,
  account,
  ownsPower,
  folded,
  tips,
  onToggle,
}: {
  area: Area;
  nodes: PanelNodes;
  account: ReactNode[];
  ownsPower: boolean;
  folded: boolean;
  /** name the icons in tooltips (a folded sidebar that stays folded under the pointer) */
  tips: boolean;
  /** `navCollapse: 'toggle'`: folds and unfolds it */
  onToggle?: () => void;
}) {
  const { t } = useExtTranslations();
  const theme = useZoronTheme();
  const { pathname } = useLocation();
  const { user } = useAuth();
  const app = useGlobalStore((state) => state.settings.app);
  const accountMenu = useAccountMenu();
  const signedIn = !!user && !user.suspended;
  // what arrives late: a server page's links come with the server, the servers with their queries
  const settled = { pages: !menuWaiting(nodes.menu), servers: useRailServersSettled(signedIn, theme) };
  // until a server page's server loads, its block is a placeholder that grows and its links are spinners: both are
  // held out of sight (keeping their room), then shown together, so nothing in the list moves
  const waiting = !settled.pages || undefined;

  const block =
    nodes.head.length > 0 &&
    (folded ? (
      <div className='zoron-side-blockbtn shrink-0' data-waiting={waiting}>
        <ServerBlockButton head={nodes.head} ownsPower={ownsPower} />
      </div>
    ) : (
      <div
        className='zoron-panel-head zoron-side-block shrink-0'
        data-place={theme.serverBlock}
        data-page-power={ownsPower || undefined}
        data-waiting={waiting}
      >
        {nodes.head}
      </div>
    ));
  const parts = {
    pages: (
      <LinkTips key='pages' enabled={tips} className='zoron-side-pages flex flex-col'>
        <NavMenu area={area} menu={nodes.menu} collapsible={!folded && theme.navGroups === 'collapsible'} />
      </LinkTips>
    ),
    servers: theme.railServers !== 'none' && (
      <section key='servers' className='zoron-side-group flex flex-col' aria-label={t('shell.servers', {})}>
        <h2 className='zoron-side-heading' aria-hidden>
          <span>{t('shell.servers', {})}</span>
        </h2>
        <RailServers current={currentServer(area, pathname)} signedIn={signedIn} list={theme} inline />
      </section>
    ),
  };

  return (
    <RowEntries tips={tips}>
      <nav
        id='sidebar-content'
        className='zoron-side flex h-full flex-col'
        aria-label={t('shell.menu', {})}
        data-folded={folded || undefined}
        data-width={theme.railPanelWidth}
      >
        <Link to='/' className='zoron-side-brand' aria-label={folded ? app.name : undefined}>
          <AppMark />
          <span className='zoron-side-label truncate'>{app.name}</span>
        </Link>
        <div className='zoron-side-start flex flex-col'>
          <NavStart area={area} />
        </div>
        {theme.serverBlock === 'top' && block}
        <div className='zoron-side-scroll flex min-h-0 flex-1 flex-col' data-waiting={waiting}>
          {shownParts(theme.navOrder, settled).map((part) => parts[part])}
        </div>
        {theme.serverBlock === 'bottom' && block}
        <div className='zoron-side-foot flex shrink-0 flex-col'>
          <NavLinks />
          <div className='zoron-side-account flex items-center'>
            {user && (
              <RailButton
                label={t('shell.account', {})}
                tip={user.username}
                onClick={accountMenu.open}
                popup
                active={pathname.startsWith('/account')}
                className='zoron-side-avatar'
              >
                <Avatar src={user.avatar} name={user.username} size={24} radius='xl' />
              </RailButton>
            )}
            <ToolEntries>
              {theme.railSchemeToggle && <SchemeButton />}
              {theme.railMotionToggle && <MotionButton />}
              {onToggle && (
                <RailButton label={folded ? t('shell.expandNav', {}) : t('shell.collapseNav', {})} onClick={onToggle}>
                  <FontAwesomeIcon icon={folded ? faAnglesRight : faAnglesLeft} />
                </RailButton>
              )}
            </ToolEntries>
          </div>
        </div>
        <div ref={accountMenu.ref} hidden>
          {account}
        </div>
      </nav>
    </RowEntries>
  );
}

/** The account row's switches: small icon buttons named in tooltips, not rows. */
function ToolEntries({ children }: { children: ReactNode }) {
  return (
    <IconEntries>
      <div className='zoron-side-tools flex items-center'>{children}</div>
    </IconEntries>
  );
}
