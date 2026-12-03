import type { SectionProps } from './types.ts';
import { SegmentedControl } from '../../../lib/core.ts';
import {
  BUTTON_STYLES,
  DENSITIES,
  type Density,
  isZoronNav,
  LINK_STYLES,
  type LinkStyle,
  MAX_RAIL_SERVER_COUNT,
  NAV_COLLAPSES,
  NAV_FRAMES,
  NAV_GROUPS,
  NAV_ORDERS,
  NAV_STYLES,
  type NavGroups,
  type NavOrder,
  PHONE_NAVS,
  RAIL_PANEL_DEFAULTS,
  RAIL_PANEL_WIDTHS,
  RAIL_SERVERS,
  type RailPanelDefault,
  SERVER_BLOCKS,
  SIDEBARS,
  TOUCH_SIZES,
  type TouchSize,
  type ZoronTheme,
} from '../../../lib/theme.ts';
import { useExtTranslations } from '../../../translations.ts';
import { ChoiceTiles, Group, Setting, SliderField, ToggleField } from '../controls.tsx';
import { LinksField } from '../LinksField.tsx';
import {
  ButtonMock,
  NavCollapseMock,
  NavFrameMock,
  NavMock,
  PhoneNavMock,
  RailServersMock,
  RailWidthMock,
  ServerBlockMock,
  SidebarMock,
  TopNavMock,
} from '../mocks.tsx';
import { TopNavGroup } from './TopNavGroup.tsx';

const SIDEBAR_LABEL = {
  rail: 'layout.rail',
  sidebar: 'layout.navSidebar',
  dock: 'layout.navDock',
  top: 'layout.navTop',
  floating: 'layout.floating',
  docked: 'layout.docked',
} as const satisfies Record<ZoronTheme['sidebar'], string>;

const COLLAPSE_LABEL = {
  toggle: 'layout.collapseToggle',
  hover: 'layout.collapseHover',
  never: 'layout.collapseNever',
} as const satisfies Record<ZoronTheme['navCollapse'], string>;

const GROUPS_LABEL = {
  flat: 'layout.groupsFlat',
  collapsible: 'layout.groupsCollapsible',
} as const satisfies Record<NavGroups, string>;

const ORDER_LABEL = {
  pages: 'layout.orderPages',
  servers: 'layout.orderServers',
} as const satisfies Record<NavOrder, string>;

const BLOCK_LABEL = {
  top: 'layout.blockTop',
  bottom: 'layout.blockBottom',
} as const satisfies Record<ZoronTheme['serverBlock'], string>;

const FRAME_LABEL = {
  flush: 'layout.frameFlush',
  floating: 'layout.frameFloating',
} as const satisfies Record<ZoronTheme['navFrame'], string>;

const BUTTON_LABEL = {
  gradient: 'layout.gradient',
  solid: 'layout.buttonSolid',
  soft: 'layout.soft',
  outline: 'layout.outline',
} as const satisfies Record<ZoronTheme['buttonStyle'], string>;

const RAIL_SERVERS_LABEL = {
  all: 'layout.railServersAll',
  folders: 'layout.railServersFolders',
  none: 'layout.railServersNone',
} as const satisfies Record<ZoronTheme['railServers'], string>;

const PANEL_START_LABEL = {
  open: 'layout.panelOpen',
  closed: 'layout.panelClosed',
} as const satisfies Record<RailPanelDefault, string>;

const PANEL_WIDTH_LABEL = {
  narrow: 'layout.panelNarrow',
  default: 'layout.panelDefault',
  wide: 'layout.panelWide',
} as const satisfies Record<ZoronTheme['railPanelWidth'], string>;

const PHONE_NAV_LABEL = {
  drawer: 'layout.phoneDrawer',
  bar: 'layout.phoneBar',
} as const satisfies Record<ZoronTheme['phoneNav'], string>;

const LINK_STYLE_LABEL = {
  hover: 'layout.linksHover',
  underline: 'layout.linksUnderline',
} as const satisfies Record<LinkStyle, string>;

const TOUCH_SIZE_LABEL = {
  standard: 'layout.touchStandard',
  large: 'layout.touchLarge',
} as const satisfies Record<TouchSize, string>;

export function LayoutSection({ draft, valid, set }: SectionProps) {
  const { t } = useExtTranslations();
  const nav = valid.sidebar;
  const zoron = isZoronNav(nav);
  // what each option applies to: the rail's icons (rail, dock), the servers in the navigation and the side
  // navigation's frame and server block (rail, sidebar, dock), folding (rail's panel, sidebar)
  const icons = nav === 'rail' || nav === 'dock';
  const side = icons || nav === 'sidebar';
  const folds = nav === 'rail' || nav === 'sidebar';
  return (
    <div className='flex flex-col gap-7'>
      <Group title={t('layout.sidebar', {})}>
        <ChoiceTiles
          field='sidebar'
          columns={3}
          value={nav}
          onChange={(sidebar) => set({ sidebar })}
          options={SIDEBARS.map((sidebar) => ({
            value: sidebar,
            label: t(SIDEBAR_LABEL[sidebar], {}),
            preview:
              sidebar === 'top' ? (
                <TopNavMock look={valid} style={valid.topNavStyle} />
              ) : (
                <SidebarMock look={valid} sidebar={sidebar} />
              ),
          }))}
        />
        {!zoron && <p className='text-xs text-(--mantine-color-placeholder)'>{t('layout.coreNavNote', {})}</p>}
      </Group>

      {valid.sidebar === 'top' && <TopNavGroup draft={draft} valid={valid} set={set} />}

      <Group title={t('layout.nav', {})}>
        <ChoiceTiles
          field='navStyle'
          value={valid.navStyle}
          onChange={(navStyle) => set({ navStyle })}
          options={NAV_STYLES.map((style) => ({
            value: style,
            label: t(`layout.${style}`, {}),
            preview: <NavMock look={valid} nav={style} />,
          }))}
        />
      </Group>

      {icons && (
        <Group title={t(nav === 'dock' ? 'layout.dockGroup' : 'layout.railGroup', {})} hint={t('layout.railHint', {})}>
          <ToggleField
            field='railFollowsNav'
            label={t('layout.railFollowsNav', {})}
            description={t('layout.railFollowsNavHint', {})}
            checked={valid.railFollowsNav}
            onChange={(railFollowsNav) => set({ railFollowsNav })}
          />
          <ToggleField
            field='railLabels'
            label={t('layout.railLabels', {})}
            description={t('layout.railLabelsHint', {})}
            checked={valid.railLabels}
            onChange={(railLabels) => set({ railLabels })}
          />
        </Group>
      )}

      {side && (
        <Group title={t('layout.serversGroup', {})} hint={t('layout.serversHint', {})}>
          <ChoiceTiles
            field='railServers'
            label={t('layout.railServers', {})}
            columns={3}
            value={valid.railServers}
            onChange={(railServers) => set({ railServers })}
            options={RAIL_SERVERS.map((servers) => ({
              value: servers,
              label: t(RAIL_SERVERS_LABEL[servers], {}),
              preview: <RailServersMock look={valid} servers={servers} />,
            }))}
          />
          {valid.railServers === 'all' && (
            <SliderField
              field='railServerCount'
              label={t('layout.railServerCount', {})}
              value={valid.railServerCount}
              min={0}
              max={MAX_RAIL_SERVER_COUNT}
              format={(count) => (count === 0 ? t('layout.railServerCountNone', {}) : String(count))}
              onChange={(railServerCount) => set({ railServerCount })}
            />
          )}
          {nav === 'sidebar' && (
            <Setting field='navOrder'>
              <div className='flex flex-col gap-1.5'>
                <span className='text-sm'>{t('search.navOrder', {})}</span>
                <SegmentedControl
                  fullWidth
                  aria-label={t('search.navOrder', {})}
                  value={valid.navOrder}
                  onChange={(order) => set({ navOrder: order as NavOrder })}
                  data={NAV_ORDERS.map((order) => ({ value: order, label: t(ORDER_LABEL[order], {}) }))}
                />
              </div>
            </Setting>
          )}
        </Group>
      )}

      {side && (
        <Group title={t('layout.sideGroup', {})} hint={t('layout.sideHint', {})}>
          <ChoiceTiles
            field='navFrame'
            label={t('search.navFrame', {})}
            value={valid.navFrame}
            onChange={(navFrame) => set({ navFrame })}
            options={NAV_FRAMES.map((frame) => ({
              value: frame,
              label: t(FRAME_LABEL[frame], {}),
              preview: <NavFrameMock look={valid} frame={frame} />,
            }))}
          />
          {folds && (
            <>
              <ChoiceTiles
                field='navCollapse'
                label={t('search.navCollapse', {})}
                columns={3}
                value={valid.navCollapse}
                onChange={(navCollapse) => set({ navCollapse })}
                options={NAV_COLLAPSES.map((collapse) => ({
                  value: collapse,
                  label: t(COLLAPSE_LABEL[collapse], {}),
                  preview: <NavCollapseMock look={valid} collapse={collapse} />,
                }))}
              />
              <p className='-mt-1.5 text-xs text-(--mantine-color-dimmed)'>{t('layout.collapseHint', {})}</p>
              {valid.navCollapse === 'toggle' && (
                <Setting field='railPanelDefault'>
                  <div className='flex flex-col gap-1.5'>
                    <span className='text-sm'>{t('search.railPanelDefault', {})}</span>
                    <SegmentedControl
                      fullWidth
                      aria-label={t('search.railPanelDefault', {})}
                      value={valid.railPanelDefault}
                      onChange={(start) => set({ railPanelDefault: start as RailPanelDefault })}
                      data={RAIL_PANEL_DEFAULTS.map((start) => ({
                        value: start,
                        label: t(PANEL_START_LABEL[start], {}),
                      }))}
                    />
                    <p className='text-xs text-(--mantine-color-dimmed)'>{t('layout.panelHint', {})}</p>
                  </div>
                </Setting>
              )}
              <ChoiceTiles
                field='railPanelWidth'
                label={t('search.railPanelWidth', {})}
                columns={3}
                value={valid.railPanelWidth}
                onChange={(railPanelWidth) => set({ railPanelWidth })}
                options={RAIL_PANEL_WIDTHS.map((width) => ({
                  value: width,
                  label: t(PANEL_WIDTH_LABEL[width], {}),
                  preview: <RailWidthMock look={valid} width={width} />,
                }))}
              />
              <Setting field='navGroups'>
                <div className='flex flex-col gap-1.5'>
                  <span className='text-sm'>{t('search.navGroups', {})}</span>
                  <SegmentedControl
                    fullWidth
                    aria-label={t('search.navGroups', {})}
                    value={valid.navGroups}
                    onChange={(groups) => set({ navGroups: groups as NavGroups })}
                    data={NAV_GROUPS.map((groups) => ({ value: groups, label: t(GROUPS_LABEL[groups], {}) }))}
                  />
                  <p className='text-xs text-(--mantine-color-dimmed)'>{t('layout.groupsHint', {})}</p>
                </div>
              </Setting>
            </>
          )}
          <ChoiceTiles
            field='serverBlock'
            label={t('search.serverBlock', {})}
            value={valid.serverBlock}
            onChange={(serverBlock) => set({ serverBlock })}
            options={SERVER_BLOCKS.map((place) => ({
              value: place,
              label: t(BLOCK_LABEL[place], {}),
              preview: <ServerBlockMock look={valid} place={place} />,
            }))}
          />
          <p className='-mt-1.5 text-xs text-(--mantine-color-dimmed)'>{t('layout.blockHint', {})}</p>
        </Group>
      )}

      {zoron && (
        <>
          <Group title={t('layout.navButtons', {})} hint={t('layout.navButtonsHint', {})}>
            <ToggleField
              field='railSearch'
              label={t('layout.railSearchButton', {})}
              checked={valid.railSearch}
              onChange={(railSearch) => set({ railSearch })}
            />
            <ToggleField
              field='railAdmin'
              label={t('layout.railAdminButton', {})}
              description={t('layout.railAdminHint', {})}
              checked={valid.railAdmin}
              onChange={(railAdmin) => set({ railAdmin })}
            />
            <ToggleField
              field='railSchemeToggle'
              label={t('layout.railSchemeToggle', {})}
              description={t('layout.railSchemeToggleHint', {})}
              checked={valid.railSchemeToggle}
              onChange={(railSchemeToggle) => set({ railSchemeToggle })}
            />
          </Group>

          <Group title={t('layout.railLinks', {})} hint={t('layout.railLinksHint', {})}>
            <LinksField field='railLinks' links={draft.railLinks} onChange={(railLinks) => set({ railLinks })} />
          </Group>

          <Group title={t('layout.phone', {})} hint={t('layout.phoneHint', {})}>
            <ChoiceTiles
              field='phoneNav'
              value={valid.phoneNav}
              onChange={(phoneNav) => set({ phoneNav })}
              options={PHONE_NAVS.map((phoneNav) => ({
                value: phoneNav,
                label: t(PHONE_NAV_LABEL[phoneNav], {}),
                preview: <PhoneNavMock look={valid} nav={phoneNav} />,
              }))}
            />
          </Group>
        </>
      )}

      <Group title={t('layout.buttons', {})}>
        <ChoiceTiles
          field='buttonStyle'
          value={valid.buttonStyle}
          onChange={(buttonStyle) => set({ buttonStyle })}
          options={BUTTON_STYLES.map((style) => ({
            value: style,
            label: t(BUTTON_LABEL[style], {}),
            preview: <ButtonMock look={valid} style={style} />,
          }))}
        />
        <SliderField
          field='glow'
          label={t('layout.glowStrength', {})}
          value={valid.glow}
          min={0}
          max={100}
          unit='%'
          onChange={(glow) => set({ glow })}
        />
        <Setting field='linkStyle'>
          <div className='flex flex-col gap-1.5'>
            <span className='text-sm'>{t('search.linkStyle', {})}</span>
            <SegmentedControl
              fullWidth
              aria-label={t('search.linkStyle', {})}
              value={valid.linkStyle}
              onChange={(linkStyle) => set({ linkStyle: linkStyle as LinkStyle })}
              data={LINK_STYLES.map((style) => ({ value: style, label: t(LINK_STYLE_LABEL[style], {}) }))}
            />
            <p className='text-xs text-(--mantine-color-dimmed)'>{t('layout.linkStyleHint', {})}</p>
          </div>
        </Setting>
      </Group>

      <Group title={t('layout.density', {})}>
        <Setting field='density'>
          <SegmentedControl
            fullWidth
            value={valid.density}
            onChange={(density) => set({ density: density as Density })}
            data={DENSITIES.map((density) => ({ value: density, label: t(`layout.${density}`, {}) }))}
          />
        </Setting>
        <SliderField
          field='uiScale'
          label={t('layout.scale', {})}
          value={valid.uiScale}
          min={85}
          max={115}
          unit='%'
          onChange={(uiScale) => set({ uiScale })}
        />
        <Setting field='touchSize'>
          <div className='flex flex-col gap-1.5'>
            <span className='text-sm'>{t('search.touchSize', {})}</span>
            <SegmentedControl
              fullWidth
              aria-label={t('search.touchSize', {})}
              value={valid.touchSize}
              onChange={(touchSize) => set({ touchSize: touchSize as TouchSize })}
              data={TOUCH_SIZES.map((size) => ({ value: size, label: t(TOUCH_SIZE_LABEL[size], {}) }))}
            />
            <p className='text-xs text-(--mantine-color-dimmed)'>{t('layout.touchSizeHint', {})}</p>
          </div>
        </Setting>
      </Group>
    </div>
  );
}
