import {
  type FocusEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactElement,
  useEffect,
  useRef,
  useState,
} from 'react';
import { useLocation } from 'react-router';
import { inPreviewFrame, useZoronTheme } from '../../lib/store.ts';
import { isZoronNav } from '../../lib/theme.ts';
import { ServerBlockButton } from './Block.tsx';
import { PhoneChrome, SkipLink } from './Chrome.tsx';
import { accountCards, areaOf, menuWaiting, pageOwnsPower, panelNodes, type SidebarProps } from './nav.ts';
import { navFolded, PANEL_KEY, storedPanel } from './options.ts';
import { Panel } from './Panel.tsx';
import { Rail } from './Rail.tsx';
import { LinkTips, SideNav } from './Side.tsx';
import { TopShell } from './TopNav.tsx';

/**
 * Zoron's own layouts (`isZoronNav`: 'rail', 'sidebar', 'dock', 'top') replace core's sidebar on the dashboard, server
 * and admin pages; below lg each shows the same phone chrome (Chrome.tsx). The setup wizard (its sidebar lists its
 * steps) and core's layouts ('floating', 'docked') keep core's element; there html carries `data-zoron-page-power`
 * while the page has its own power controls, so the server block in core's header leaves its row out as the panel's
 * does.
 */
export default function Shell({ element, ...props }: SidebarProps & { element: ReactElement }) {
  const theme = useZoronTheme();
  const { pathname } = useLocation();
  const core = !isZoronNav(theme.sidebar) || pathname.startsWith('/oobe');
  const corePower = core && pageOwnsPower(pathname, theme);
  useEffect(() => {
    if (!corePower) return;
    const root = document.documentElement;
    root.setAttribute('data-zoron-page-power', '');
    return () => root.removeAttribute('data-zoron-page-power');
  }, [corePower]);
  if (core) return element;
  if (theme.sidebar === 'top') return <TopShell {...props} />;
  return <SideShell {...props} />;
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

/** How long the navigation stays open over the page after the pointer or focus leaves it (`navCollapse: 'hover'`). */
const LEAVE_DELAY = 280;

/**
 * `navCollapse: 'hover'`: open while the pointer is over the navigation or keyboard focus is in it (a click's focus
 * doesn't count, so a link followed with the mouse lets it fold), folding a moment after both leave. A finger opens
 * it with a tap and a tap outside folds it.
 */
function useHoverOpen(enabled: boolean) {
  const [open, setOpen] = useState(false);
  const pointer = useRef(false);
  const focus = useRef(false);
  const timer = useRef(0);
  const box = useRef<HTMLDivElement>(null);

  const settle = (delay: number) => {
    window.clearTimeout(timer.current);
    if (pointer.current || focus.current) setOpen(true);
    else timer.current = window.setTimeout(() => setOpen(false), delay);
  };

  // a finger leaves no hover to end: a tap anywhere else folds it
  useEffect(() => {
    if (!enabled || !open) return;
    const outside = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' || box.current?.contains(event.target as Node)) return;
      pointer.current = false;
      focus.current = false;
      window.clearTimeout(timer.current);
      setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [enabled, open]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  return {
    open: enabled && open,
    ref: box,
    handlers: enabled
      ? {
          onPointerEnter: () => {
            pointer.current = true;
            settle(0);
          },
          onPointerLeave: (event: ReactPointerEvent<HTMLDivElement>) => {
            if (event.pointerType !== 'mouse') return;
            pointer.current = false;
            settle(LEAVE_DELAY);
          },
          onFocus: (event: FocusEvent<HTMLDivElement>) => {
            if (!event.target.matches(':focus-visible')) return;
            focus.current = true;
            settle(0);
          },
          onBlur: (event: FocusEvent<HTMLDivElement>) => {
            if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return;
            focus.current = false;
            settle(LEAVE_DELAY);
          },
        }
      : {},
  };
}

/**
 * Zoron's side layouts. 'rail': an icon rail of areas and servers beside a context panel with core's own links.
 * 'sidebar': one labelled column (Side.tsx). 'dock': the rail with the area's page links as icons and the server block
 * behind its tile. The rail's panel and the sidebar fold as `navCollapse` says; `navFrame: 'floating'` draws the
 * navigation as one inset card.
 */
function SideShell({ header, footer, children }: SidebarProps) {
  const theme = useZoronTheme();
  const { pathname } = useLocation();
  const nav = theme.sidebar === 'sidebar' || theme.sidebar === 'dock' ? theme.sidebar : 'rail';
  // the dock has nothing to fold
  const collapse = nav === 'dock' ? 'never' : theme.navCollapse;
  // null until the visitor toggles: it then follows the theme's default, live in Studio's preview
  const [toggled, setToggled] = useState(readPanel);
  const hover = useHoverOpen(collapse === 'hover');
  const folded = navFolded(collapse, toggled, hover.open, theme);

  const toggle = () => {
    const next = !folded;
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
  const onToggle = collapse === 'toggle' ? toggle : undefined;

  return (
    <>
      <SkipLink area={area} />

      <div
        ref={hover.ref}
        className='zoron-shell sticky top-0 z-40 hidden h-screen shrink-0 lg:flex'
        data-nav={nav}
        data-frame={theme.navFrame}
        data-collapse={collapse}
        data-open={hover.open || undefined}
        {...hover.handlers}
      >
        {nav === 'rail' && (
          <>
            <Rail area={area} account={account} collapsed={folded} onToggle={onToggle} />
            <Panel area={area} nodes={nodes} ownsPower={ownsPower} collapsed={folded} width={theme.railPanelWidth} />
          </>
        )}
        {nav === 'sidebar' && (
          <SideNav
            area={area}
            nodes={nodes}
            account={account}
            ownsPower={ownsPower}
            folded={folded}
            tips={folded && collapse === 'toggle'}
            onToggle={onToggle}
          />
        )}
        {nav === 'dock' && (
          <Rail
            area={area}
            account={account}
            pages={
              <LinkTips enabled={!theme.railLabels} className='zoron-dock-pages flex w-full flex-col items-center'>
                {nodes.menu}
              </LinkTips>
            }
            block={<ServerBlockButton head={nodes.head} ownsPower={ownsPower} />}
            blockAt={theme.serverBlock}
            pagesWaiting={menuWaiting(nodes.menu)}
          />
        )}
      </div>

      <PhoneChrome area={area} account={account} nodes={nodes} ownsPower={ownsPower} />
    </>
  );
}
