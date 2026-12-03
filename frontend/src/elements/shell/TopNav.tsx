import { useLocation } from 'react-router';
import { useZoronTheme } from '../../lib/store.ts';
import { PhoneChrome, SkipLink } from './Chrome.tsx';
import { accountCards, areaOf, pageOwnsPower, panelNodes, type SidebarProps } from './nav.ts';

/** `sidebar: 'top'`: navigation in a bar across the top (`topNavStyle`); the phone chrome below lg. */
export function TopShell({ header, footer, children }: SidebarProps) {
  const theme = useZoronTheme();
  const { pathname } = useLocation();
  const area = areaOf(pathname);
  const nodes = panelNodes(header, children);
  const account = accountCards(footer);
  const ownsPower = pageOwnsPower(pathname, theme);
  return (
    <>
      <SkipLink area={area} />
      <PhoneChrome area={area} account={account} nodes={nodes} ownsPower={ownsPower} />
    </>
  );
}
