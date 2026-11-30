import { faMagnifyingGlass } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { type ComboboxItem, Select } from '@mantine/core';
import { useState } from 'react';
import { useExtTranslations } from '../../translations.ts';
import { SECTION_IDS, type SectionId, searchRank, sectionSettings } from './fields.ts';

/**
 * The panel's name and logo are core's (Admin → Settings): not a theme field, but searched for, so the search lists a
 * read-only entry that opens Colours, where Brand shows them (`data-zoron-setting="brand"`).
 */
const BRAND = 'brand';

/**
 * Studio's settings search: every setting as "Tab › Label", found by its label, its tab's name or its keywords.
 * Picking one hands its tab and setting to `onPick`, which opens the tab and lights the control.
 */
export function SettingsSearch({ onPick }: { onPick: (section: SectionId, setting: string) => void }) {
  const { t } = useExtTranslations();
  const [query, setQuery] = useState('');

  const entries = SECTION_IDS.flatMap((section) => {
    const tab = t(`section.${section}`, {});
    const settings = sectionSettings(section).map(([field, label]) => ({
      value: field as string,
      section,
      tab,
      label: t(label, {}),
      keywords: t(`search.keywords.${field}`, {}),
    }));
    return section === 'colors'
      ? [
          {
            value: BRAND,
            section,
            tab,
            label: t('colors.identity', {}),
            keywords: `${t('search.brandKeywords', {})} ${t('colors.identityLink', {})}`,
          },
          ...settings,
        ]
      : settings;
  });
  const byValue = new Map(entries.map((entry) => [entry.value, entry]));

  return (
    <Select
      size='xs'
      mb='md'
      searchable
      aria-label={t('editor.search', {})}
      placeholder={t('editor.search', {})}
      leftSection={<FontAwesomeIcon icon={faMagnifyingGlass} className='text-xs' />}
      // a search field, not a picker: no chevron
      rightSection={null}
      nothingFoundMessage={t('editor.searchEmpty', {})}
      data={entries.map((entry) => ({ value: entry.value, label: `${entry.tab} › ${entry.label}` }))}
      filter={({ options, search }) =>
        (options as ComboboxItem[])
          .flatMap((option) => {
            const entry = byValue.get(option.value);
            const rank =
              entry && searchRank(search, entry.label, `${entry.tab} ${entry.label} ${entry.keywords}`.toLowerCase());
            return rank === undefined || rank === null ? [] : [{ option, rank }];
          })
          .sort((a, b) => a.rank - b.rank)
          .map(({ option }) => option)
      }
      renderOption={({ option }) =>
        option.value === BRAND ? (
          <span className='flex flex-col'>
            {option.label}
            <span className='text-xs text-(--mantine-color-dimmed)'>{t('colors.identityLink', {})}</span>
          </span>
        ) : (
          option.label
        )
      }
      value={null}
      searchValue={query}
      onSearchChange={setQuery}
      onChange={(value) => {
        const entry = value === null ? undefined : byValue.get(value);
        if (entry) onPick(entry.section, entry.value);
        setQuery('');
      }}
      maxDropdownHeight={320}
      comboboxProps={{ zIndex: 400 }}
    />
  );
}
