import type { SectionProps } from './types.ts';
import { TOP_NAV_STYLES } from '../../../lib/theme.ts';
import { useExtTranslations } from '../../../translations.ts';
import { ChoiceTiles, Group } from '../controls.tsx';
import { TopNavMock } from '../mocks.tsx';

/** Layout tab, while `sidebar` is 'top': the top bar's design (`topNavStyle`), each drawn as it lays out. */
export function TopNavGroup({ valid, set }: SectionProps) {
  const { t } = useExtTranslations();
  return (
    <Group title={t('topnav.title', {})} hint={t('topnav.hint', {})}>
      <ChoiceTiles
        field='topNavStyle'
        value={valid.topNavStyle}
        onChange={(topNavStyle) => set({ topNavStyle })}
        options={TOP_NAV_STYLES.map((style) => ({
          value: style,
          label: t(`topnav.${style}`, {}),
          preview: <TopNavMock look={valid} style={style} />,
        }))}
      />
    </Group>
  );
}
