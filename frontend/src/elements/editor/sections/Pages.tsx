import type { SectionProps } from './types.ts';
import { HOME_LAYOUTS, type ZoronTheme } from '../../../lib/theme.ts';
import { useExtTranslations } from '../../../translations.ts';
import { ChoiceTiles, Group, ToggleField } from '../controls.tsx';
import { HomeLayoutMock } from '../mocks.tsx';

const HOME_LAYOUT_LABEL = {
  cards: 'layout.homeCards',
  compact: 'layout.homeCompact',
  list: 'layout.homeList',
} as const satisfies Record<ZoronTheme['homeLayout'], string>;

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
              columns={3}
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
    </div>
  );
}
