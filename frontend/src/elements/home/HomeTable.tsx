import type { ReactNode } from 'react';
import { faArrowDown, faArrowUp, faSort } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Checkbox } from '@mantine/core';
import { Card } from '../../lib/core.ts';
import { useExtTranslations } from '../../translations.ts';
import { type Sort, type SortPick, sortDirection } from './home.ts';

/** The table's sortable columns, in order, and their headers. */
const SORTED_COLUMNS = {
  name: 'home.colServer',
  status: 'home.sortStatus',
  game: 'home.sortGame',
  node: 'home.sortNode',
  address: 'home.sortAddress',
  cpu: 'home.sortCpu',
  memory: 'home.sortMemory',
  disk: 'home.sortDisk',
  uptime: 'home.sortUptime',
} as const satisfies Partial<Record<Sort, string>>;
type SortedColumn = keyof typeof SORTED_COLUMNS;
const COLUMN_ORDER = Object.keys(SORTED_COLUMNS) as SortedColumn[];
/** Every column: the check box, the sorted ones, power and the menu. */
const COLUMN_COUNT = COLUMN_ORDER.length + 3;

/** A run of the table's rows, headed by a section's name (`homeGroups`) or, for the whole list, by none. */
export type TableSection<S> = { key: string; head: ReactNode | null; servers: readonly S[] };

/**
 * The 'table' layout: one card holding a real table, a row per server (ServerCard's 'table' rows). Each header sorts
 * by its column (a button, so a click or Enter; `aria-sort` on the sorted one), feeding the page's own sort, and the
 * check box header selects every shown server. Sections are runs of rows under a heading row. The card is a
 * container: narrower tables drop columns (home.css) until the check box, name, state and menu are left.
 */
export default function HomeTable<S extends { uuid: string }>({
  sections,
  row,
  pick,
  onSort,
  allSelected,
  someSelected,
  onSelectAll,
}: {
  sections: readonly TableSection<S>[];
  row: (server: S) => ReactNode;
  pick: SortPick;
  onSort: (sort: Sort) => void;
  allSelected: boolean;
  someSelected: boolean;
  onSelectAll: () => void;
}) {
  const { t } = useExtTranslations();
  const direction = sortDirection(pick);
  return (
    <Card className='zoron-home-tcard'>
      <table className='zoron-home-table'>
        <thead>
          <tr>
            <th scope='col' data-col='select'>
              <label className='zoron-home-check'>
                <Checkbox
                  size='xs'
                  checked={allSelected}
                  indeterminate={someSelected && !allSelected}
                  aria-label={t('home.selectAll', {})}
                  onChange={onSelectAll}
                />
              </label>
            </th>
            {COLUMN_ORDER.map((column) => {
              const sorted = pick.sort === column && direction !== null;
              return (
                <th
                  key={column}
                  scope='col'
                  data-col={column}
                  aria-sort={sorted ? direction : undefined}
                  className='zoron-home-th-cell'
                >
                  <button
                    type='button'
                    className='zoron-home-th'
                    data-sorted={sorted || undefined}
                    onClick={() => onSort(column)}
                  >
                    <span className='zoron-home-th-label'>{t(SORTED_COLUMNS[column], {})}</span>
                    <FontAwesomeIcon
                      className='zoron-home-th-icon'
                      icon={sorted ? (direction === 'ascending' ? faArrowUp : faArrowDown) : faSort}
                      aria-hidden
                    />
                  </button>
                </th>
              );
            })}
            <th scope='col' data-col='power'>
              <span className='sr-only'>{t('home.colPower', {})}</span>
            </th>
            <th scope='col' data-col='menu'>
              <span className='sr-only'>{t('home.colActions', {})}</span>
            </th>
          </tr>
        </thead>
        {sections.map((section) => (
          <tbody key={section.key}>
            {section.head && (
              <tr className='zoron-home-tsection'>
                <th scope='colgroup' colSpan={COLUMN_COUNT}>
                  {section.head}
                </th>
              </tr>
            )}
            {section.servers.map(row)}
          </tbody>
        ))}
      </table>
    </Card>
  );
}
