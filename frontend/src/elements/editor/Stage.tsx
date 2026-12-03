import { createContext, useContext } from 'react';
import type { ZoronTheme } from '../../lib/theme.ts';
import type { SectionId } from './fields.ts';
import { Button, SegmentedControl } from '../../lib/core.ts';
import { useExtTranslations } from '../../translations.ts';
import { ConsoleArrange } from './ConsoleArrange.tsx';
import { gridPatch, OverviewArrange } from './OverviewArrange.tsx';

/** The pages Studio's preview can show; ThemeEditor turns each into a path. */
export const PREVIEW_PAGES = [
  'servers',
  'server',
  'console',
  'account',
  'admin',
  'login',
  'register',
  'forgot',
] as const;
export type PreviewPage = (typeof PREVIEW_PAGES)[number];

export const PAGE_LABEL = {
  servers: 'preview.servers',
  server: 'preview.server',
  console: 'preview.console',
  account: 'preview.account',
  admin: 'preview.admin',
  login: 'preview.login',
  register: 'preview.register',
  forgot: 'preview.forgot',
} as const satisfies Record<PreviewPage, string>;

/**
 * The page a tab's settings show on, which the preview switches to when the tab opens (unless the admin picked one by
 * hand there); null for a tab whose settings show everywhere, which keeps the page on screen.
 */
export function sectionPage(section: SectionId, theme: ZoronTheme): PreviewPage | null {
  switch (section) {
    case 'server':
      return theme.serverOverview ? 'server' : 'console';
    case 'terminal':
      return 'console';
    case 'signin':
      return 'login';
    case 'pages':
      return 'servers';
    default:
      return null;
  }
}

/** The server page canvases Studio's Arrange mode draws on the stage. */
export type ArrangeTarget = 'console' | 'overview';

/** The page an arrange canvas edits, which the preview under it shows. */
export const ARRANGE_PAGE = { console: 'console', overview: 'server' } as const satisfies Record<
  ArrangeTarget,
  PreviewPage
>;

/** Studio's own UI choices (not the theme), kept in this browser under `zoron:studio-*`. */
const PREF_PREFIX = 'zoron:studio-';

export function readPref<T extends string>(name: string, allowed: readonly T[]): T | null {
  try {
    const value = localStorage.getItem(PREF_PREFIX + name);
    return allowed.find((option) => option === value) ?? null;
  } catch {
    return null;
  }
}

/** Keeps `value` (null forgets it). */
export function writePref(name: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(PREF_PREFIX + name);
    else localStorage.setItem(PREF_PREFIX + name, value);
  } catch {
    // storage blocked: the choice lasts until Studio closes
  }
}

/** What a section may ask of the stage around it. */
export interface StudioStage {
  /** The page the preview shows. */
  page: PreviewPage;
  /** The pages the preview can show (the server pages need a server). */
  pages: readonly PreviewPage[];
  /** Shows `page` in the preview, as if the admin picked it (on a phone, the preview opens). */
  show: (page: PreviewPage) => void;
  /** The canvas Arrange mode draws on the stage, if any. */
  arranging: ArrangeTarget | null;
  /** Opens `target` in Arrange mode; where the stage is hidden (a phone), scrolls to its canvas in the tab instead. */
  arrange: (target: ArrangeTarget) => void;
}

export const StudioContext = createContext<StudioStage | null>(null);

export const useStudioStage = () => useContext(StudioContext);

/**
 * "Shown on Console · Show", for a group whose settings show on another page than the preview's: put it in the
 * group's `action` (`<Group action={<ShownOn page='console' />}>`). Nothing while that page is on screen or can't be
 * shown.
 */
export function ShownOn({ page }: { page: PreviewPage }) {
  const { t } = useExtTranslations();
  const stage = useStudioStage();
  if (!stage || stage.page === page || !stage.pages.includes(page)) return null;
  const name = t(PAGE_LABEL[page], {});
  return (
    <button
      type='button'
      aria-label={t('preview.showPage', { page: name })}
      onClick={() => stage.show(page)}
      className='zoron-target -my-1 min-h-[24px] shrink-0 cursor-pointer rounded-[var(--zoron-control-radius)] px-1.5 py-0.5 text-xs whitespace-nowrap text-(--mantine-color-dimmed) transition-colors duration-150 hover:bg-(--mantine-color-default-hover) hover:text-(--mantine-color-text) focus-visible:outline-2 focus-visible:outline-(--zoron-accent-ui) pointer-coarse:min-h-[40px]'
    >
      {t('preview.shownOn', { page: name })}
      <span aria-hidden> · </span>
      <span className='font-medium text-(--mantine-color-anchor)'>{t('preview.show', {})}</span>
    </button>
  );
}

/**
 * Arrange mode: the console's or the overview's canvas at the stage's width, above the preview of the page it edits.
 * The same canvases as in the Server page tab (same fields, one `set()` per gesture, the keyboard paths included).
 */
export function ArrangeStage({
  target,
  valid,
  set,
  onTarget,
  onDone,
}: {
  target: ArrangeTarget;
  valid: ZoronTheme;
  set: (patch: Partial<ZoronTheme>) => void;
  onTarget: (target: ArrangeTarget) => void;
  onDone: () => void;
}) {
  const { t } = useExtTranslations();
  const targets = [
    ...(valid.consolePage ? [{ value: 'console', label: t('preview.console', {}) }] : []),
    ...(valid.serverOverview ? [{ value: 'overview', label: t('overviewSection.overview', {}) }] : []),
  ];

  return (
    <section
      aria-labelledby='zoron-arrange-title'
      className='zoron-arrange flex w-full max-w-[72rem] flex-col gap-4 rounded-[var(--zoron-frame-radius)] border border-(--mantine-color-default-border) bg-(--zoron-card-solid) p-4'
    >
      <header className='flex flex-wrap items-start justify-between gap-3'>
        <div className='min-w-0'>
          <h2 id='zoron-arrange-title' className='text-sm font-semibold'>
            {t('preview.arrangeTitle', {})}
          </h2>
          <p className='mt-0.5 text-xs text-(--mantine-color-dimmed)'>
            {target === 'console' ? t('consoleSection.arrangeHint', {}) : t('overviewSection.arrangeHint', {})}
          </p>
        </div>
        <div className='flex items-center gap-2'>
          {targets.length > 1 && (
            <SegmentedControl
              size='xs'
              value={target}
              onChange={(value) => onTarget(value as ArrangeTarget)}
              data={targets}
            />
          )}
          <Button size='xs' onClick={onDone}>
            {t('preview.arrangeDone', {})}
          </Button>
        </div>
      </header>
      {target === 'console' ? (
        <ConsoleArrange valid={valid} set={set} stage />
      ) : (
        <OverviewArrange grid={valid.overviewGrid} onChange={(grid) => set(gridPatch(grid))} rowHeight={64} />
      )}
    </section>
  );
}
