import {
  faArrowDown,
  faArrowUp,
  faChevronRight,
  faPlus,
  faTableCellsLarge,
  faTerminal,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Textarea } from '@mantine/core';
import { useState } from 'react';
import type { SectionProps } from './types.ts';
import { ActionIcon, Button, SegmentedControl, TextInput } from '../../../lib/core.ts';
import {
  CONSOLE_FIGURE_STYLES,
  CONSOLE_GRAPHS,
  CONSOLE_LAYOUTS,
  CONSOLE_METRICS,
  type ConsoleGraph,
  type ConsoleLayout,
  type ConsoleMetric,
  consoleLayoutOf,
  consoleLayoutPatch,
  DENSITIES,
  DETAILS_OPEN,
  type Density,
  type DetailsOpen,
  MAX_OVERVIEW_ACTIVITY,
  MAX_OVERVIEW_CONSOLE_LINES,
  MAX_OVERVIEW_NOTES,
  MAX_SITE_COMMAND,
  MAX_SITE_COMMANDS,
  MIN_OVERVIEW_ACTIVITY,
  MIN_OVERVIEW_CONSOLE_LINES,
  OVERVIEW_HEADERS,
  OVERVIEW_SHORTCUTS,
  OVERVIEW_TEMPLATES,
  OVERVIEW_USAGE,
  type OverviewTemplate,
  SAFE_URL,
  siteCommand,
  terminalPalette,
} from '../../../lib/theme.ts';
import { useExtTranslations } from '../../../translations.ts';
import { placeBarItem } from '../../console/console.ts';
import { ConsoleArrange, METRIC_LABEL } from '../ConsoleArrange.tsx';
import { ChoiceTiles, Group, Setting, SliderField, ToggleChips, ToggleField } from '../controls.tsx';
import {
  ConsoleGraphMock,
  ConsoleLayoutMock,
  OverviewHeaderMock,
  OverviewLayoutMock,
  OverviewUsageMock,
} from '../mocks.tsx';
import { gridPatch, OverviewArrange, templateGrid, templateOf } from '../OverviewArrange.tsx';
import { ShownOn, useStudioStage } from '../Stage.tsx';

const GRAPH_LABEL = {
  area: 'consoleSection.graphArea',
  line: 'consoleSection.graphLine',
  bars: 'consoleSection.graphBars',
  none: 'consoleSection.graphNone',
} as const satisfies Record<ConsoleGraph, string>;

const DETAILS_LABEL = {
  wide: 'consoleSection.detailsWide',
  always: 'consoleSection.detailsAlways',
  asked: 'consoleSection.detailsAsked',
} as const satisfies Record<DetailsOpen, string>;

/**
 * The quick commands every console user gets (`consoleCommands`): added with Enter or the button, removed, moved up
 * and down; the same limits normalizeTheme() keeps (siteCommand(), no repeats, at most MAX_SITE_COMMANDS).
 */
function SiteCommands({ valid, set }: Omit<SectionProps, 'draft'>) {
  const { t } = useExtTranslations();
  const [raw, setRaw] = useState('');
  const commands = valid.consoleCommands;
  const command = siteCommand(raw);
  const taken = command !== null && commands.includes(command);
  const full = commands.length >= MAX_SITE_COMMANDS;
  const swap = (from: number, to: number) => {
    const next = [...commands];
    [next[from], next[to]] = [next[to], next[from]];
    set({ consoleCommands: next });
  };

  return (
    <Setting field='consoleCommands'>
      <div className='flex flex-col gap-2'>
        <div className='flex items-center justify-between gap-2 text-sm'>
          <span>{t('consoleSection.siteCommands', {})}</span>
          <span className='rounded-[var(--zoron-control-radius)] bg-(--mantine-color-default) px-1.5 py-0.5 font-mono text-xs tabular-nums text-(--mantine-color-dimmed)'>
            {t('consoleSection.siteCommandsCount', { count: commands.length, max: MAX_SITE_COMMANDS })}
          </span>
        </div>
        <p className='text-xs text-(--mantine-color-dimmed)'>{t('consoleSection.siteCommandsHint', {})}</p>
        {commands.length > 0 && (
          <ul className='flex flex-col gap-1'>
            {commands.map((item, i) => (
              <li
                key={item}
                className='flex items-center gap-0.5 rounded-[var(--zoron-control-radius)] border border-(--mantine-color-default-border) bg-(--mantine-color-default) py-0.5 pr-0.5 pl-2.5'
              >
                <span className='min-w-0 flex-1 truncate font-mono text-xs' title={item}>
                  {item}
                </span>
                <ActionIcon
                  size='sm'
                  variant='subtle'
                  color='gray'
                  disabled={i === 0}
                  aria-label={t('consoleSection.moveUp', { command: item })}
                  onClick={() => swap(i, i - 1)}
                >
                  <FontAwesomeIcon icon={faArrowUp} />
                </ActionIcon>
                <ActionIcon
                  size='sm'
                  variant='subtle'
                  color='gray'
                  disabled={i === commands.length - 1}
                  aria-label={t('consoleSection.moveDown', { command: item })}
                  onClick={() => swap(i, i + 1)}
                >
                  <FontAwesomeIcon icon={faArrowDown} />
                </ActionIcon>
                <ActionIcon
                  size='sm'
                  variant='subtle'
                  color='gray'
                  aria-label={t('consoleSection.removeSiteCommand', { command: item })}
                  onClick={() => set({ consoleCommands: commands.filter((other) => other !== item) })}
                >
                  <FontAwesomeIcon icon={faXmark} />
                </ActionIcon>
              </li>
            ))}
          </ul>
        )}
        <form
          className='flex items-start gap-2'
          onSubmit={(event) => {
            event.preventDefault();
            if (!command || taken || full) return;
            set({ consoleCommands: [...commands, command] });
            setRaw('');
          }}
        >
          <TextInput
            size='xs'
            className='flex-1'
            classNames={{ input: 'font-mono' }}
            placeholder={t('consoleSection.siteCommandPlaceholder', {})}
            aria-label={t('consoleSection.siteCommand', {})}
            value={raw}
            maxLength={MAX_SITE_COMMAND}
            disabled={full}
            onChange={(event) => setRaw(event.currentTarget.value)}
            error={taken ? t('consoleSection.siteCommandTaken', {}) : undefined}
          />
          <Button
            type='submit'
            size='xs'
            variant='default'
            disabled={!command || taken || full}
            leftSection={<FontAwesomeIcon icon={faPlus} />}
          >
            {t('consoleSection.addSiteCommand', {})}
          </Button>
        </form>
        {full && (
          <p className='text-xs text-(--mantine-color-dimmed)'>
            {t('consoleSection.siteCommandsFull', { max: MAX_SITE_COMMANDS })}
          </p>
        )}
      </div>
    </Setting>
  );
}

/**
 * Studio's Overview and console tab: how a server's two pages are laid out. First Arrange (each page's canvas drawn on
 * the stage at full width, Stage.tsx), the page a server opens on and whether the console is Zoron's, then ready made
 * layouts for the console and the overview (tiles that write the fields Customise edits, never stored as a name; a
 * theme that matches none reads as Custom), when the console's details panel opens, the overview's head and its
 * shortcuts, and the strip over the other server pages; then Customise, a disclosure holding every single setting
 * those layouts set: the arrange canvases, the figures and their style, the spacing, the commands for everyone (which
 * feed the console's chips and the overview's commands block, so they stay editable whatever the chips are), the
 * overview's console lines and notes.
 * The settings search opens it when it picks a setting inside (ThemeEditor). Groups shown on a page the preview
 * isn't on offer to show it (ShownOn).
 */
export function ServerSection({ draft, valid, set }: SectionProps) {
  const { t } = useExtTranslations();
  const palette = terminalPalette(valid, true);
  const consoleLayout = consoleLayoutOf(valid);
  const overviewLayout = templateOf(valid.overviewGrid);
  const panel = valid.consolePage && valid.consoleInspector !== 'off';
  const heroInvalid = draft.overviewHeroImage !== '' && !SAFE_URL.test(draft.overviewHeroImage);
  const notesLength = [...draft.overviewNotes].length;

  // an empty pick is a hidden Figures piece; picking one again from none puts the piece back before power
  const setMetrics = (consoleMetrics: ConsoleMetric[]) => {
    if (consoleMetrics.length === 0) {
      set({ consoleMetrics, ...placeBarItem(valid, 'metrics', null) });
    } else if (valid.consoleMetrics.length === 0) {
      const power = valid.consoleBar.indexOf('power');
      const at = power === -1 ? valid.consoleBar.length : power;
      set({ consoleMetrics, ...placeBarItem(valid, 'metrics', 'bar', at) });
    } else {
      set({ consoleMetrics });
    }
  };

  const stage = useStudioStage();
  const arranging = stage?.arranging ?? null;
  const canArrange = valid.consolePage || valid.serverOverview;
  // a canvas drawn on the stage in Arrange mode leaves this note in its place, so it is never edited in two places
  const onStage = (
    <p className='rounded-[var(--zoron-radius)] border border-dashed border-(--mantine-color-default-border) px-3 py-2.5 text-xs text-(--mantine-color-dimmed)'>
      {t('preview.arrangingOnStage', {})}
    </p>
  );

  return (
    <div className='flex flex-col gap-7'>
      {stage && canArrange && (
        <Group title={t('preview.arrangeTitle', {})} hint={t('preview.arrangeLead', {})}>
          <div className='flex flex-wrap gap-2'>
            {valid.consolePage && (
              <Button
                size='xs'
                variant={arranging === 'console' ? 'light' : 'default'}
                aria-pressed={arranging === 'console'}
                leftSection={<FontAwesomeIcon icon={faTerminal} />}
                onClick={() => stage.arrange('console')}
              >
                {t('preview.arrangeConsole', {})}
              </Button>
            )}
            {valid.serverOverview && (
              <Button
                size='xs'
                variant={arranging === 'overview' ? 'light' : 'default'}
                aria-pressed={arranging === 'overview'}
                leftSection={<FontAwesomeIcon icon={faTableCellsLarge} />}
                onClick={() => stage.arrange('overview')}
              >
                {t('preview.arrangeOverview', {})}
              </Button>
            )}
          </div>
        </Group>
      )}

      <Group title={t('overviewSection.opensOn', {})} hint={t('overviewSection.opensOnHint', {})}>
        <Setting field='serverOverview'>
          <SegmentedControl
            fullWidth
            value={valid.serverOverview ? 'overview' : 'console'}
            onChange={(page) => set({ serverOverview: page === 'overview' })}
            data={[
              { value: 'overview', label: t('overviewSection.overview', {}) },
              { value: 'console', label: t('overviewSection.console', {}) },
            ]}
          />
        </Setting>
        <ToggleField
          field='consolePage'
          label={t('consoleSection.consolePage', {})}
          description={t('consoleSection.consolePageHint', {})}
          checked={valid.consolePage}
          onChange={(consolePage) => set({ consolePage })}
        />
      </Group>

      <Group
        title={t('consoleSection.layout', {})}
        hint={t('consoleSection.layoutHint', {})}
        action={valid.consolePage && <ShownOn page='console' />}
      >
        {valid.consolePage ? (
          <ChoiceTiles<ConsoleLayout | 'custom'>
            columns={consoleLayout ? 2 : 3}
            value={consoleLayout ?? 'custom'}
            onChange={(layout) => {
              if (layout !== 'custom') set(consoleLayoutPatch(valid, layout));
            }}
            options={[
              ...CONSOLE_LAYOUTS.map((layout) => ({
                value: layout,
                label: t(`consoleSection.${layout}`, {}),
                preview: <ConsoleLayoutMock look={valid} layout={{ ...valid, ...consoleLayoutPatch(valid, layout) }} />,
              })),
              ...(consoleLayout
                ? []
                : [
                    {
                      value: 'custom' as const,
                      label: t('consoleSection.custom', {}),
                      preview: <ConsoleLayoutMock look={valid} layout={valid} />,
                    },
                  ]),
            ]}
          />
        ) : (
          <p className='text-xs text-(--mantine-color-placeholder)'>{t('consoleSection.coreConsole', {})}</p>
        )}
      </Group>

      {panel && (
        <Group
          title={t('consoleSection.inspector', {})}
          hint={t('consoleSection.inspectorHint', {})}
          action={<ShownOn page='console' />}
        >
          <Setting field='consoleDetailsOpen'>
            <div className='flex flex-col gap-1.5'>
              <span className='text-sm'>{t('consoleSection.detailsOpen', {})}</span>
              <SegmentedControl
                fullWidth
                value={valid.consoleDetailsOpen}
                onChange={(open) => set({ consoleDetailsOpen: open as DetailsOpen })}
                data={DETAILS_OPEN.map((open) => ({ value: open, label: t(DETAILS_LABEL[open], {}) }))}
              />
              <p className='text-xs text-(--mantine-color-dimmed)'>{t('consoleSection.detailsOpenHint', {})}</p>
            </div>
          </Setting>
        </Group>
      )}

      {valid.serverOverview && (
        <Group title={t('overviewSection.layout', {})} action={<ShownOn page='server' />}>
          <ChoiceTiles<OverviewTemplate | 'custom'>
            columns={3}
            value={overviewLayout ?? 'custom'}
            onChange={(template) => {
              if (template !== 'custom') set(gridPatch(templateGrid(valid.overviewGrid, template)));
            }}
            options={[
              ...OVERVIEW_TEMPLATES.map((template) => ({
                value: template,
                label: t(`overviewSection.${template}`, {}),
                preview: <OverviewLayoutMock look={valid} grid={templateGrid(valid.overviewGrid, template)} />,
              })),
              ...(overviewLayout
                ? []
                : [
                    {
                      value: 'custom' as const,
                      label: t('overviewSection.custom', {}),
                      preview: <OverviewLayoutMock look={valid} grid={valid.overviewGrid} />,
                    },
                  ]),
            ]}
          />
          <ChoiceTiles
            field='overviewUsage'
            label={t('overviewSection.usageStyle', {})}
            columns={4}
            value={valid.overviewUsage}
            onChange={(overviewUsage) => set({ overviewUsage })}
            options={OVERVIEW_USAGE.map((usage) => ({
              value: usage,
              label: t(`overviewSection.${usage}`, {}),
              preview: <OverviewUsageMock look={valid} usage={usage} />,
            }))}
          />
          <ChoiceTiles
            field='overviewHeader'
            label={t('overviewSection.header', {})}
            value={valid.overviewHeader}
            onChange={(overviewHeader) => set({ overviewHeader })}
            options={OVERVIEW_HEADERS.map((header) => ({
              value: header,
              label: t(`overviewSection.${header}`, {}),
              preview: <OverviewHeaderMock look={valid} header={header} />,
            }))}
          />
          {valid.overviewHeader === 'hero' && (
            <Setting field='overviewHeroImage'>
              <TextInput
                label={t('overviewSection.heroImage', {})}
                description={t('overviewSection.heroImageHint', {})}
                placeholder='https://'
                value={draft.overviewHeroImage}
                error={heroInvalid ? t('backdrop.imageInvalid', {}) : undefined}
                onChange={(e) => set({ overviewHeroImage: e.currentTarget.value.trim() })}
              />
            </Setting>
          )}
          {/* switching one on adds it at the end, so switching them on in turn orders them */}
          <ToggleChips
            field='overviewShortcuts'
            label={t('overviewSection.shortcuts', {})}
            value={valid.overviewShortcuts}
            keepOrder
            onChange={(overviewShortcuts) => set({ overviewShortcuts })}
            options={OVERVIEW_SHORTCUTS.map((shortcut) => ({ value: shortcut, label: t(`overview.${shortcut}`, {}) }))}
          />
          <p className='-mt-1 text-xs text-(--mantine-color-dimmed)'>{t('overviewSection.shortcutsHint', {})}</p>
        </Group>
      )}

      <Group title={t('overviewSection.subPages', {})} hint={t('overviewSection.subPagesHint', {})}>
        <ToggleField
          field='serverStrip'
          label={t('overviewSection.strip', {})}
          description={t('overviewSection.stripHint', {})}
          checked={valid.serverStrip}
          onChange={(serverStrip) => set({ serverStrip })}
        />
      </Group>

      <details className='zoron-customize group/customize flex flex-col'>
        <summary className='flex cursor-pointer list-none items-start gap-2 rounded-[var(--zoron-control-radius)] py-1 select-none [&::-webkit-details-marker]:hidden'>
          <FontAwesomeIcon
            icon={faChevronRight}
            className='mt-1 text-[0.625rem] text-(--mantine-color-dimmed) transition-transform duration-150 group-open/customize:rotate-90'
          />
          <span className='min-w-0'>
            <span className='block text-sm font-medium'>{t('consoleSection.customize', {})}</span>
            <span className='mt-0.5 block text-xs text-(--mantine-color-placeholder)'>
              {t('consoleSection.customizeHint', {})}
            </span>
          </span>
        </summary>

        <div className='mt-5 flex flex-col gap-7'>
          {valid.consolePage && (
            <Group title={t('consoleSection.console', {})} action={<ShownOn page='console' />}>
              <Setting field='consoleDensity'>
                <div className='flex flex-col gap-1.5'>
                  <span className='text-sm'>{t('consoleSection.density', {})}</span>
                  <SegmentedControl
                    fullWidth
                    value={valid.consoleDensity}
                    onChange={(density) => set({ consoleDensity: density as Density })}
                    data={DENSITIES.map((density) => ({ value: density, label: t(`layout.${density}`, {}) }))}
                  />
                  <p className='text-xs text-(--mantine-color-dimmed)'>{t('consoleSection.densityHint', {})}</p>
                </div>
              </Setting>
              <div className='flex flex-col gap-1.5'>
                <span className='text-sm'>{t('consoleSection.arrange', {})}</span>
                <p className='text-xs text-(--mantine-color-dimmed)'>{t('consoleSection.arrangeHint', {})}</p>
                {arranging === 'console' ? onStage : <ConsoleArrange valid={valid} set={set} />}
              </div>
              {/* the canvas above orders the figures; switching one on here adds it at the end */}
              <ToggleChips
                field='consoleMetrics'
                label={t('consoleSection.metrics', {})}
                value={valid.consoleMetrics}
                keepOrder
                onChange={setMetrics}
                options={CONSOLE_METRICS.map((metric) => ({ value: metric, label: t(METRIC_LABEL[metric], {}) }))}
              />
              <p className='-mt-1 text-xs text-(--mantine-color-dimmed)'>{t('consoleSection.metricsHint', {})}</p>
              <ChoiceTiles
                field='consoleGraphs'
                label={t('consoleSection.graphs', {})}
                columns={4}
                value={valid.consoleGraphs}
                onChange={(consoleGraphs) => set({ consoleGraphs })}
                options={CONSOLE_GRAPHS.map((graph) => ({
                  value: graph,
                  label: t(GRAPH_LABEL[graph], {}),
                  preview: (
                    <ConsoleGraphMock
                      look={valid}
                      palette={palette}
                      graph={graph}
                      stacked={valid.consoleFigureStyle === 'stacked'}
                    />
                  ),
                }))}
              />
              <ChoiceTiles
                field='consoleFigureStyle'
                label={t('consoleSection.figureStyle', {})}
                value={valid.consoleFigureStyle}
                onChange={(consoleFigureStyle) => set({ consoleFigureStyle })}
                options={CONSOLE_FIGURE_STYLES.map((style) => ({
                  value: style,
                  label: t(style === 'stacked' ? 'consoleSection.figureStacked' : 'consoleSection.figureInline', {}),
                  preview: (
                    <ConsoleGraphMock
                      look={valid}
                      palette={palette}
                      graph={valid.consoleGraphs === 'none' ? 'area' : valid.consoleGraphs}
                      stacked={style === 'stacked'}
                    />
                  ),
                }))}
              />
              <p className='-mt-1 text-xs text-(--mantine-color-dimmed)'>{t('consoleSection.figureStyleHint', {})}</p>
            </Group>
          )}

          {/* the console's chips and the overview's commands block both show these, so they stay whatever the chips are */}
          <Group title={t('consoleSection.chips', {})} hint={t('consoleSection.commandsGroupHint', {})}>
            <SiteCommands valid={valid} set={set} />
          </Group>

          {valid.serverOverview && (
            <Group
              title={t('overviewSection.overview', {})}
              hint={t('overviewSection.arrangeHint', {})}
              action={<ShownOn page='server' />}
            >
              <Setting field='overviewGrid'>
                {arranging === 'overview' ? (
                  onStage
                ) : (
                  <OverviewArrange grid={valid.overviewGrid} onChange={(grid) => set(gridPatch(grid))} />
                )}
              </Setting>
              <SliderField
                field='overviewActivityCount'
                label={t('overviewSection.activityCount', {})}
                value={valid.overviewActivityCount}
                min={MIN_OVERVIEW_ACTIVITY}
                max={MAX_OVERVIEW_ACTIVITY}
                onChange={(overviewActivityCount) => set({ overviewActivityCount })}
              />
              <SliderField
                field='overviewConsoleLines'
                label={t('overviewSection.consoleLines', {})}
                value={valid.overviewConsoleLines}
                min={MIN_OVERVIEW_CONSOLE_LINES}
                max={MAX_OVERVIEW_CONSOLE_LINES}
                onChange={(overviewConsoleLines) => set({ overviewConsoleLines })}
              />
              <Setting field='overviewNotes'>
                <div className='flex flex-col gap-1.5'>
                  <div className='flex items-center justify-between gap-2 text-sm'>
                    <span>{t('overviewSection.notes', {})}</span>
                    <span className='rounded-[var(--zoron-control-radius)] bg-(--mantine-color-default) px-1.5 py-0.5 font-mono text-xs tabular-nums text-(--mantine-color-dimmed)'>
                      {t('overviewSection.notesCount', { count: notesLength, max: MAX_OVERVIEW_NOTES })}
                    </span>
                  </div>
                  <Textarea
                    autosize
                    minRows={3}
                    maxRows={10}
                    aria-label={t('overviewSection.notes', {})}
                    placeholder={t('overviewSection.notesPlaceholder', {})}
                    value={draft.overviewNotes}
                    maxLength={MAX_OVERVIEW_NOTES}
                    onChange={(e) => set({ overviewNotes: e.currentTarget.value })}
                  />
                  <p className='text-xs text-(--mantine-color-dimmed)'>{t('overviewSection.notesHint', {})}</p>
                </div>
              </Setting>
              <ToggleField
                field='overviewDescription'
                label={t('overviewSection.description', {})}
                description={t('overviewSection.descriptionHint', {})}
                checked={valid.overviewDescription}
                onChange={(overviewDescription) => set({ overviewDescription })}
              />
            </Group>
          )}
        </div>
      </details>
    </div>
  );
}
