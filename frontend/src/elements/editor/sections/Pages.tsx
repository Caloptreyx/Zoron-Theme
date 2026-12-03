import type { SectionProps } from './types.ts';
import { SegmentedControl } from '../../../lib/core.ts';
import {
  CONTENT_WIDTHS,
  HOME_GROUP_BY,
  HOME_LAYOUTS,
  type HomeGroupBy,
  PAGE_TITLES,
  TAB_STYLES,
  TILE_COLORS,
  type TileColors,
  type ZoronTheme,
} from '../../../lib/theme.ts';
import { serverTile, tileLook } from '../../../lib/tiles.ts';
import { useExtTranslations } from '../../../translations.ts';
import { TileSquare } from '../../tiles/TileFace.tsx';
import { ChoiceTiles, Group, Setting, ToggleField } from '../controls.tsx';
import { HomeLayoutMock } from '../homeMocks.tsx';
import { PageFrameMock, TileColorsMock } from '../mocks.tsx';

/** Made up servers and their eggs, drawn as the tile settings draw them under their controls. */
const SAMPLE_SERVERS = [
  ['Survival', 'Paper'],
  ['Lobby', 'Velocity'],
  ['Rust main', 'Rust'],
  ['Valheim', 'Valheim'],
  ['Retakes', 'Counter-Strike 2'],
  ['API', 'Node.js'],
  ['Bot', 'Custom app'],
] as const;

const TILE_COLORS_LABEL = {
  hash: 'layout.tileColorsHash',
  accent: 'layout.tileColorsAccent',
  even: 'layout.tileColorsEven',
} as const satisfies Record<TileColors, string>;

const HOME_LAYOUT_LABEL = {
  cards: 'layout.homeCards',
  compact: 'layout.homeCompact',
  list: 'layout.homeList',
  table: 'layout.homeTable',
  detailed: 'layout.homeDetailed',
  tiles: 'layout.homeTiles',
  board: 'layout.homeBoard',
} as const satisfies Record<ZoronTheme['homeLayout'], string>;

const HOME_GROUP_BY_LABEL = {
  folder: 'layout.homeGroupByFolder',
  node: 'layout.homeGroupByNode',
  game: 'layout.homeGroupByGame',
} as const satisfies Record<HomeGroupBy, string>;

export function PagesSection({ valid, set }: SectionProps) {
  const { t } = useExtTranslations();
  return (
    <div className='flex flex-col gap-7'>
      <Group title={t('layout.home', {})}>
        <ToggleField
          field='homePage'
          label={t('layout.homePage', {})}
          description={t('layout.homePageHint', {})}
          checked={valid.homePage}
          onChange={(homePage) => set({ homePage })}
        />
        {valid.homePage && (
          <>
            <ChoiceTiles
              field='homeLayout'
              label={t('layout.homeLayout', {})}
              columns={4}
              value={valid.homeLayout}
              onChange={(homeLayout) => set({ homeLayout })}
              options={HOME_LAYOUTS.map((layout) => ({
                value: layout,
                label: t(HOME_LAYOUT_LABEL[layout], {}),
                preview: <HomeLayoutMock look={valid} layout={layout} />,
              }))}
            />
            <ToggleField
              field='homeGroups'
              label={t('layout.homeGroups', {})}
              description={t('layout.homeGroupsHint', {})}
              checked={valid.homeGroups}
              onChange={(homeGroups) => set({ homeGroups })}
            />
            {valid.homeGroups && (
              <Setting field='homeGroupBy'>
                <div className='flex flex-col gap-1.5'>
                  <span className='text-sm'>{t('layout.homeGroupBy', {})}</span>
                  <SegmentedControl
                    fullWidth
                    aria-label={t('layout.homeGroupBy', {})}
                    value={valid.homeGroupBy}
                    onChange={(homeGroupBy) => set({ homeGroupBy: homeGroupBy as HomeGroupBy })}
                    data={HOME_GROUP_BY.map((by) => ({ value: by, label: t(HOME_GROUP_BY_LABEL[by], {}) }))}
                  />
                  <p className='text-xs text-(--mantine-color-dimmed)'>{t('layout.homeGroupByHint', {})}</p>
                </div>
              </Setting>
            )}
            <ToggleField
              field='homeLayoutChoice'
              label={t('layout.homeLayoutChoice', {})}
              description={t('layout.homeLayoutChoiceHint', {})}
              checked={valid.homeLayoutChoice}
              onChange={(homeLayoutChoice) => set({ homeLayoutChoice })}
            />
          </>
        )}
        <ToggleField
          field='greeting'
          label={t('layout.greeting', {})}
          description={t('layout.greetingHint', {})}
          checked={valid.greeting}
          onChange={(greeting) => set({ greeting })}
        />
      </Group>
      <Group title={t('layout.tiles', {})}>
        <ToggleField
          field='tileGlyphs'
          label={t('layout.tileGlyphs', {})}
          description={t('layout.tileGlyphsHint', {})}
          checked={valid.tileGlyphs}
          onChange={(tileGlyphs) => set({ tileGlyphs })}
        />
        <ToggleField
          field='tileLogos'
          label={t('layout.tileLogos', {})}
          description={valid.tileGlyphs ? t('layout.tileLogosHint', {}) : t('layout.tileLogosNeedsGlyphs', {})}
          checked={valid.tileLogos}
          disabled={!valid.tileGlyphs}
          onChange={(tileLogos) => set({ tileLogos })}
        />
        <ChoiceTiles
          field='tileColors'
          label={t('layout.tileColors', {})}
          value={valid.tileColors}
          options={TILE_COLORS.map((colors) => ({
            value: colors,
            label: t(TILE_COLORS_LABEL[colors], {}),
            preview: <TileColorsMock look={valid} colors={colors} />,
          }))}
          onChange={(tileColors) => set({ tileColors })}
        />
        <p className='text-xs text-(--mantine-color-dimmed)'>{t('layout.tileColorsHint', {})}</p>
        <div className='flex flex-wrap gap-2' aria-hidden>
          {SAMPLE_SERVERS.map(([name, egg]) => (
            <TileSquare key={name} tile={serverTile(name, undefined, tileLook(valid, egg))} size={36} />
          ))}
        </div>
      </Group>
      <Group title={t('frame.title', {})} hint={t('frame.hint', {})}>
        <ChoiceTiles
          field='tabStyle'
          label={t('frame.tabs', {})}
          columns={3}
          value={valid.tabStyle}
          onChange={(tabStyle) => set({ tabStyle })}
          options={TAB_STYLES.map((tabs) => ({
            value: tabs,
            label: t(`frame.${tabs}`, {}),
            preview: <PageFrameMock look={valid} tabs={tabs} width={valid.contentWidth} title={valid.pageTitle} />,
          }))}
        />
        <ChoiceTiles
          field='contentWidth'
          label={t('frame.width', {})}
          value={valid.contentWidth}
          onChange={(contentWidth) => set({ contentWidth })}
          options={CONTENT_WIDTHS.map((width) => ({
            value: width,
            label: t(`frame.${width}`, {}),
            preview: <PageFrameMock look={valid} tabs={valid.tabStyle} width={width} title={valid.pageTitle} />,
          }))}
        />
        <ChoiceTiles
          field='pageTitle'
          label={t('frame.pageTitle', {})}
          value={valid.pageTitle}
          onChange={(pageTitle) => set({ pageTitle })}
          options={PAGE_TITLES.map((title) => ({
            value: title,
            label: t(`frame.${title}`, {}),
            preview: <PageFrameMock look={valid} tabs={valid.tabStyle} width={valid.contentWidth} title={title} />,
          }))}
        />
      </Group>
    </div>
  );
}
