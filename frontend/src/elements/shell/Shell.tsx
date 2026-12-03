import { type ReactElement, useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import { isZoronNav } from '../../lib/theme.ts';
import { inPreviewFrame, useZoronTheme } from '../../lib/store.ts';
import { PhoneChrome, SkipLink } from './Chrome.tsx';
import { accountCards, areaOf, pageOwnsPower, panelNodes, type SidebarProps } from './nav.ts';
import { PANEL_KEY, panelCollapsed, storedPanel } from './options.ts';
import { Panel } from './Panel.tsx';
import { Rail } from './Rail.tsx';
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

/**
 * `sidebar: 'rail'`: an icon rail of areas and servers beside a collapsible context panel with core's own links.
 */
function RailShell({ header, footer, children }: SidebarProps) {
  const theme = useZoronTheme();
  const { pathname } = useLocation();
  // null until the visitor toggles the panel: it then follows the theme's default, live in Studio's preview
  const [toggled, setToggled] = useState(readPanel);
  const collapsed = panelCollapsed(toggled, theme);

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

  return (
    <>
      <SkipLink area={area} />

      <div className='zoron-shell sticky top-0 z-40 hidden h-screen shrink-0 lg:flex'>
        <Rail area={area} account={account} collapsed={collapsed} onToggle={toggle} />
        <Panel area={area} nodes={nodes} ownsPower={ownsPower} collapsed={collapsed} width={theme.railPanelWidth} />
      </div>

      <PhoneChrome area={area} account={account} nodes={nodes} ownsPower={ownsPower} />
    </>
  );
}
