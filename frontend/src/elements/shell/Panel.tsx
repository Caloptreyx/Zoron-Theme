import type { RailPanelWidth } from '../../lib/theme.ts';
import { useExtTranslations } from '../../translations.ts';
import type { Area, PanelNodes } from './nav.ts';

/**
 * The context panel beside the rail (and in the phone drawer): the area's title, core's header (the server block on a
 * server's pages) pinned above core's scrolling menu.
 */
export function Panel({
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
