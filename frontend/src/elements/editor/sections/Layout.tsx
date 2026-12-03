import type { SectionProps } from './types.ts';
import { SegmentedControl } from '../../../lib/core.ts';
import {
  BUTTON_STYLES,
  DENSITIES,
  type Density,
  LINK_STYLES,
  type LinkStyle,
  MAX_RAIL_SERVER_COUNT,
  NAV_STYLES,
  PHONE_NAVS,
  RAIL_PANEL_DEFAULTS,
  RAIL_PANEL_WIDTHS,
  RAIL_SERVERS,
  type RailPanelDefault,
  SIDEBARS,
  TOUCH_SIZES,
  type TouchSize,
  type ZoronTheme,
} from '../../../lib/theme.ts';
import { useExtTranslations } from '../../../translations.ts';
import { ChoiceTiles, Group, Setting, SliderField, ToggleField } from '../controls.tsx';
import { LinksField } from '../LinksField.tsx';
import { ButtonMock, NavMock, PhoneNavMock, RailServersMock, RailWidthMock, SidebarMock } from '../mocks.tsx';
import { TopNavGroup } from './TopNavGroup.tsx';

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
  const rail = valid.sidebar === 'rail';
  return (
    <div className='flex flex-col gap-7'>
      <Group title={t('layout.sidebar', {})}>
        <ChoiceTiles
          field='sidebar'
          columns={3}
          value={valid.sidebar}
          onChange={(sidebar) => set({ sidebar })}
          options={SIDEBARS.map((sidebar) => ({
            value: sidebar,
            label: t(`layout.${sidebar}`, {}),
            preview: <SidebarMock look={valid} sidebar={sidebar} />,
          }))}
        />
        {!rail && <p className='text-xs text-(--mantine-color-placeholder)'>{t('layout.railOnly', {})}</p>}
      </Group>

      {valid.sidebar === 'top' && <TopNavGroup draft={draft} valid={valid} set={set} />}

      <Group title={t('layout.nav', {})}>
        <ChoiceTiles
          field='navStyle'
          value={valid.navStyle}
          onChange={(navStyle) => set({ navStyle })}
          options={NAV_STYLES.map((nav) => ({
            value: nav,
            label: t(`layout.${nav}`, {}),
            preview: <NavMock look={valid} nav={nav} />,
          }))}
        />
      </Group>

      {rail && (
        <>
          <Group title={t('layout.railGroup', {})} hint={t('layout.railHint', {})}>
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

          <Group title={t('layout.panel', {})} hint={t('layout.panelHint', {})}>
            <Setting field='railPanelDefault'>
              <div className='flex flex-col gap-1.5'>
                <span className='text-sm'>{t('search.railPanelDefault', {})}</span>
                <SegmentedControl
                  fullWidth
                  aria-label={t('search.railPanelDefault', {})}
                  value={valid.railPanelDefault}
                  onChange={(start) => set({ railPanelDefault: start as RailPanelDefault })}
                  data={RAIL_PANEL_DEFAULTS.map((start) => ({ value: start, label: t(PANEL_START_LABEL[start], {}) }))}
                />
              </div>
            </Setting>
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
          </Group>

          <Group title={t('layout.railLinks', {})} hint={t('layout.railLinksHint', {})}>
            <LinksField field='railLinks' links={draft.railLinks} onChange={(railLinks) => set({ railLinks })} />
          </Group>

          <Group title={t('layout.phone', {})} hint={t('layout.railHint', {})}>
            <ChoiceTiles
              field='phoneNav'
              value={valid.phoneNav}
              onChange={(phoneNav) => set({ phoneNav })}
              options={PHONE_NAVS.map((nav) => ({
                value: nav,
                label: t(PHONE_NAV_LABEL[nav], {}),
                preview: <PhoneNavMock look={valid} nav={nav} />,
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
