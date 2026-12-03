import {
  faAnglesLeft,
  faAnglesRight,
  faArrowPointer,
  faArrowRotateLeft,
  faArrowRotateRight,
  faCheck,
  faCodeCompare,
  faDesktop,
  faDownload,
  faDroplet,
  faEllipsisVertical,
  faFont,
  faLayerGroup,
  faMobileScreen,
  faMoon,
  faRotateRight,
  faRightToBracket,
  faServer,
  faSun,
  faSwatchbook,
  faTableCellsLarge,
  faTableColumns,
  faTabletScreenButton,
  faTerminal,
  faTrashArrowUp,
  faUpload,
  faWandMagicSparkles,
  faWater,
  faXmark,
  type IconDefinition,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Loader, Select, useComputedColorScheme } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { isAxiosError } from 'axios';
import { type FC, useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react';
import { useBeforeUnload, useNavigate } from 'react-router';
import type { SectionProps } from '../elements/editor/sections/types.ts';
import saveTheme from '../api/saveTheme.ts';
import { SECTION_IDS, type SectionId, sectionChanged, sectionFields } from '../elements/editor/fields.ts';
import { SaveReview } from '../elements/editor/SaveReview.tsx';
import { SectionActions } from '../elements/editor/SectionActions.tsx';
import { BackdropSection } from '../elements/editor/sections/Backdrop.tsx';
import { ColorsSection } from '../elements/editor/sections/Colors.tsx';
import { LayoutSection } from '../elements/editor/sections/Layout.tsx';
import { MotionSection } from '../elements/editor/sections/Motion.tsx';
import { PagesSection } from '../elements/editor/sections/Pages.tsx';
import { PresetsSection } from '../elements/editor/sections/Presets.tsx';
import { ServerSection } from '../elements/editor/sections/Server.tsx';
import { SignInSection } from '../elements/editor/sections/SignIn.tsx';
import { SurfacesSection } from '../elements/editor/sections/Surfaces.tsx';
import { TerminalSection } from '../elements/editor/sections/Terminal.tsx';
import { TypographySection } from '../elements/editor/sections/Typography.tsx';
import { SettingsSearch } from '../elements/editor/SettingsSearch.tsx';
import {
  ARRANGE_PAGE,
  type ArrangeTarget,
  ArrangeStage,
  PAGE_LABEL,
  type PreviewPage,
  readPref,
  sectionPage,
  StudioContext,
  type StudioStage,
  writePref,
} from '../elements/editor/Stage.tsx';
import {
  ActionIcon,
  Button,
  ConfirmationModal,
  getServers,
  httpErrorToHuman,
  Menu,
  SegmentedControl,
  Tooltip,
  useAdminCan,
  useBlocker,
  useKeyboardShortcuts,
  useToast,
} from '../lib/core.ts';
import { useCanSaveTheme } from '../lib/permissions.ts';
import { AUTH_PREVIEW_PATHS } from '../lib/routes.ts';
import {
  loadTheme,
  PICK_END_MSG,
  PICK_MSG,
  type PreviewScheme,
  READY_MSG,
  rememberTheme,
  savedTheme,
  sendPickMode,
  sendPreview,
  useResting,
} from '../lib/store.ts';
import { DEFAULT_THEME, normalizeTheme, SAFE_URL, sameTheme, type ZoronTheme } from '../lib/theme.ts';
import { useExtTranslations } from '../translations.ts';

const SECTIONS: Record<SectionId, { icon: IconDefinition; Component: FC<SectionProps> }> = {
  presets: { icon: faSwatchbook, Component: PresetsSection },
  colors: { icon: faDroplet, Component: ColorsSection },
  backdrop: { icon: faWater, Component: BackdropSection },
  surfaces: { icon: faLayerGroup, Component: SurfacesSection },
  typography: { icon: faFont, Component: TypographySection },
  layout: { icon: faTableColumns, Component: LayoutSection },
  pages: { icon: faTableCellsLarge, Component: PagesSection },
  server: { icon: faServer, Component: ServerSection },
  terminal: { icon: faTerminal, Component: TerminalSection },
  signin: { icon: faRightToBracket, Component: SignInSection },
  motion: { icon: faWandMagicSparkles, Component: MotionSection },
};

const DEVICES = ['desktop', 'tablet', 'phone'] as const;
type Device = (typeof DEVICES)[number];
const DEVICE_WIDTH: Record<Device, number> = { desktop: 1280, tablet: 834, phone: 390 };
const DEVICE_ICON: Record<Device, IconDefinition> = {
  desktop: faDesktop,
  tablet: faTabletScreenButton,
  phone: faMobileScreen,
};
/**
 * The frame's height as a share of its width, at least and at most: as tall as the stage allows, within the
 * proportions a real screen of the kind has (a 16:9 to 5:4 desktop, a portrait tablet, a phone).
 */
const DEVICE_ASPECT: Record<Device, readonly [number, number]> = {
  desktop: [0.5625, 0.8],
  tablet: [0.75, 1.432],
  phone: [1.6, 2.164],
};
/** Below this scale a device's text is too small to judge, so with none picked the preview takes a smaller one. */
const MIN_SCALE = 0.55;
const ZOOMS = ['fit', 'actual'] as const;
type Zoom = (typeof ZOOMS)[number];
const STAGE_PADDING = 28;
const STAGE_PADDING_NARROW = 12;
/** The row above the frame (the live panel chip, the scale) and its gap. */
const STAGE_BAR = 40;
/** Below this Studio is one column: the settings or the preview, switched at the bottom of the screen. */
const NARROW = '(max-width: 899.98px)';
const PAGE_PATH = { servers: '/', account: '/account', admin: '/admin', ...AUTH_PREVIEW_PATHS } as const;

/** The Navigation API (Chromium, Safari 26, Firefox 147): this window's own history entries, never its frames'. */
interface NavigationHistory {
  currentEntry: { index: number } | null;
  entries(): { key: string; url: string | null }[];
  traverseTo(key: string): unknown;
}
const HISTORY = 60;

/** Debounced undo and redo over whole drafts: a burst of edits (a slider drag) is one step. */
function useHistory(draft: ZoronTheme, setDraft: (theme: ZoronTheme) => void) {
  const past = useRef<ZoronTheme[]>([]);
  const future = useRef<ZoronTheme[]>([]);
  const committed = useRef(draft);
  const latest = useRef(draft);
  const [, rerender] = useReducer((n: number) => n + 1, 0);

  /** Records the live draft as a step of its own, so undo inside the debounce window doesn't lose it. */
  const flush = () => {
    if (latest.current === committed.current) return;
    // a save swaps in the normalized copy of the same draft; that is not a step anyone wants to undo
    if (sameTheme(latest.current, committed.current)) {
      committed.current = latest.current;
      return;
    }
    past.current = [...past.current.slice(-(HISTORY - 1)), committed.current];
    future.current = [];
    committed.current = latest.current;
  };

  useEffect(() => {
    latest.current = draft;
    const id = setTimeout(() => {
      flush();
      rerender();
    }, 400);
    return () => clearTimeout(id);
  }, [draft]);

  const step = (from: typeof past, to: typeof past) => {
    flush();
    const next = from.current.pop();
    if (!next) return rerender();
    to.current.push(committed.current);
    committed.current = next;
    latest.current = next;
    setDraft(next);
    rerender();
  };

  const pending = draft !== committed.current;
  return {
    canUndo: past.current.length > 0 || pending,
    canRedo: future.current.length > 0 && !pending,
    undo: () => step(past, future),
    redo: () => step(future, past),
    restart: (theme: ZoronTheme) => {
      past.current = [];
      future.current = [];
      committed.current = theme;
      latest.current = theme;
    },
  };
}

/** An imported file must be a JSON object with at least one theme field; normalizeTheme() handles the rest. */
const isThemeFile = (value: unknown) =>
  !!value &&
  typeof value === 'object' &&
  !Array.isArray(value) &&
  Object.keys(value).some((key) => key in DEFAULT_THEME);

export default function ThemeEditor() {
  const { t } = useExtTranslations();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [draft, setDraft] = useState<ZoronTheme>(savedTheme);
  const [saved, setSaved] = useState<ZoronTheme>(savedTheme);
  // the cache can be stale or missing, so nothing is saved until the stored theme has loaded
  const [load, setLoad] = useState<'pending' | 'ok' | 'failed'>('pending');
  // the stored theme's version, sent as `base` so a save never replaces a theme saved elsewhere meanwhile
  const version = useRef('');
  const [conflict, setConflict] = useState<ZoronTheme | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [section, setSection] = useState<SectionId>('presets');
  // the section fades in (`.zoron-pop`) when Studio opens, not again on every switch: the first section's, until
  // another is picked
  const [opening, setOpening] = useState(true);
  if (opening && section !== 'presets') setOpening(false);
  // the device picked by hand, kept in this browser (on a phone only while Studio is open); else the largest that fits
  const [devicePick, setDevicePick] = useState<Device | null>(() => readPref('device', DEVICES));
  const [phoneDevice, setPhoneDevice] = useState<Device | null>(null);
  const [zoom, setZoom] = useState<Zoom>(() => readPref('zoom', ZOOMS) ?? 'fit');
  const [settingsHidden, setSettingsHidden] = useState(() => readPref('settings', ['hidden'] as const) !== null);
  // the preview starts in the admin's own scheme; the toggle only ever touches the frame
  const adminScheme = useComputedColorScheme('dark', { getInitialValueInEffect: false });
  const [scheme, setScheme] = useState<PreviewScheme>(adminScheme);
  // a page picked by hand (the picker, a "Show" link) holds in the tab it was picked in; elsewhere a tab shows its own
  // page (sectionPage()), and a tab without one keeps the page last shown
  const [pagePick, setPagePick] = useState<{ page: PreviewPage; section: SectionId } | null>(null);
  const [lastPage, setLastPage] = useState<PreviewPage>('servers');
  const [arrangeTarget, setArrangeTarget] = useState<ArrangeTarget | null>(null);
  // pick mode: a click in the frame opens the setting behind what was clicked
  const [picking, setPicking] = useState(false);
  // one column (NARROW): the settings or the preview
  const narrow = useMediaQuery(NARROW, false, { getInitialValueInEffect: false });
  const [view, setView] = useState<'settings' | 'preview'>('settings');
  const [frameKey, setFrameKey] = useState(0);
  const [serverId, setServerId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [stage, setStage] = useState({ width: 0, height: 0 });
  // the stage's first measures (as Studio lays out) size the frame at once; only later changes animate its width
  const [sized, setSized] = useState(false);
  const resting = useResting();
  // the draft can hold half typed colours; the preview, drawings and checks use the last valid one
  const [valid, setValid] = useState(draft);
  // held down on the compare button: the frame shows the saved theme until it is let go
  const [holding, setHolding] = useState(false);
  // a setting picked in the search (a theme field, or another `data-zoron-setting` mark such as Colours' "brand");
  // a fresh object each time, so picking the same one again scrolls again
  const [jump, setJump] = useState<{ field: string } | null>(null);

  const frame = useRef<HTMLIFrameElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const asideRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const shown = useRef(draft);
  // what the frame shows: the valid draft, or the saved theme while comparing; re-sent when the frame reloads
  const onScreen = useRef(draft);
  const history = useHistory(draft, setDraft);

  const set = (patch: Partial<ZoronTheme>) => setDraft((d) => ({ ...d, ...patch }));
  const dirty = !sameTheme(normalizeTheme(draft, saved), saved);
  const badUrl = draft.backgroundImage !== '' && !SAFE_URL.test(draft.backgroundImage);
  const comparing = holding && dirty;
  const canSaveTheme = useCanSaveTheme();
  const canSave = dirty && load === 'ok' && !badUrl && canSaveTheme;
  // a role holding only the Zoron permission reaches the admin area, not necessarily its extensions page
  const closeTo = useAdminCan('extensions.*') ? '/admin/extensions' : '/admin';

  /** Back to the panel page the admin came from (not a sign in page), else to closeTo. */
  const close = () => {
    // typed here: the DOM types of the oldest panel this builds against predate the Navigation API
    const { navigation: nav } = window as unknown as { navigation?: NavigationHistory };
    const index = nav?.currentEntry?.index ?? 0;
    const previous = index > 0 ? nav?.entries()[index - 1] : undefined;
    const from = previous?.url ? new URL(previous.url) : null;
    if (nav && previous && from?.origin === window.location.origin && !from.pathname.startsWith('/auth'))
      nav.traverseTo(previous.key);
    else navigate(closeTo);
  };

  const showSettings = () => {
    setSettingsHidden(false);
    writePref('settings', null);
  };

  /** Opens setting `field` in tab `target` (pick mode's and the search's path). A canvas on the stage goes back into
   * its tab first, so its settings are there to scroll to. */
  const openSetting = (target: SectionId, field: string) => {
    setSection(target);
    setJump({ field });
    setPicking(false);
    setArrangeTarget(null);
    setView('settings');
    showSettings();
  };

  const blocker = useBlocker(dirty);
  useBeforeUnload((e) => {
    if (!dirty) return;
    e.preventDefault();
    e.returnValue = '';
  });

  /** Loads the stored theme; `replace` drops the draft, otherwise edits made meanwhile are kept. */
  const fetchTheme = (replace: boolean) => {
    const start = draft;
    setLoad('pending');
    loadTheme().then((res) => {
      if (!res) {
        setLoad('failed');
        return;
      }
      version.current = res.version;
      setSaved(res.theme);
      setDraft((d) => {
        if (!replace && d !== start) return d;
        history.restart(res.theme);
        return res.theme;
      });
      setLoad('ok');
    });
  };

  useEffect(() => {
    fetchTheme(false);
    // the admin's own first server, else (an admin who owns none) the first of everyone else's
    getServers(1, undefined, false)
      .then(async (res) => res.data[0] ?? (await getServers(1, undefined, true)).data[0])
      .then((server) => setServerId(server?.uuidShort ?? null))
      .catch(() => {
        // the server pages are simply left out of the picker
      });
  }, []);

  // Studio covers the whole window: the navigation behind it (shell.css) leaves the tab order while it is open
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-zoron-studio', '');
    return () => root.removeAttribute('data-zoron-studio');
  }, []);

  // measured before the first paint, so the frame never shows at a placeholder size and jumps (a layout shift)
  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    let settle = 0;
    setStage({ width: el.clientWidth, height: el.clientHeight });
    const observer = new ResizeObserver(() => {
      setStage({ width: el.clientWidth, height: el.clientHeight });
      window.clearTimeout(settle);
      settle = window.setTimeout(() => setSized(true), 200);
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      window.clearTimeout(settle);
    };
  }, []);

  useEffect(() => {
    shown.current = normalizeTheme(draft, shown.current);
    setValid(shown.current);
  }, [draft]);

  // drafts reach the frame at most every 50ms, so a slider drag stays smooth
  useEffect(() => {
    onScreen.current = comparing ? saved : valid;
    const id = setTimeout(() => sendPreview(frame.current, onScreen.current, scheme), 50);
    return () => clearTimeout(id);
  }, [valid, saved, comparing, scheme]);

  // the frame announces itself once Zoron runs in it (after every load); in pick mode it names the setting clicked
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return;
      const msg = event.data as { type?: string; field?: unknown } | null;
      if (msg?.type === READY_MSG) {
        sendPreview(frame.current, onScreen.current, scheme);
        sendPickMode(frame.current, picking);
      } else if (msg?.type === PICK_MSG && typeof msg.field === 'string') {
        const field = msg.field;
        const target = SECTION_IDS.find((id) => sectionFields(id).some((other) => other === field));
        if (target) openSetting(target, field);
      } else if (msg?.type === PICK_END_MSG) {
        setPicking(false);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [scheme, picking]);

  useEffect(() => {
    sendPickMode(frame.current, picking);
    if (!picking) return;
    // Escape here leaves pick mode too (inside the frame, the frame reports it)
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPicking(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [picking]);

  // the one column layout's section row keeps the open section in view
  useEffect(() => {
    if (narrow)
      navRef.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [narrow, section]);

  // a setting picked in the search: scrolled into view in its (now open) section and briefly lit, once; a setting in
  // a closed disclosure (the Server page tab's Customize) opens it first
  useEffect(() => {
    if (!jump) return;
    const el = asideRef.current?.querySelector<HTMLElement>(`[data-zoron-setting="${jump.field}"]`);
    if (!el) return;
    const details = el.closest('details');
    if (details) details.open = true;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
    const lit = 'color-mix(in srgb, var(--zoron-accent) 20%, transparent)';
    el.animate(
      [
        { borderRadius: '10px', backgroundColor: lit, boxShadow: `0 0 0 6px ${lit}` },
        { borderRadius: '10px', backgroundColor: 'transparent', boxShadow: '0 0 0 6px transparent' },
      ],
      { duration: 1600, easing: 'ease-out' },
    );
  }, [jump]);

  /** Stores `theme` (made from the draft `sent`); without `base` it replaces whatever is stored. */
  const store = (theme: ZoronTheme, sent: ZoronTheme, base?: string) => {
    setSaving(true);
    saveTheme(theme, base)
      .then((newVersion) => {
        version.current = newVersion;
        rememberTheme(theme);
        setSaved(theme);
        // edits made while the request was out stay in the draft (and count as unsaved)
        setDraft((d) => (d === sent ? theme : d));
        setConflict(null);
        addToast(t('editor.saved', {}), 'success');
      })
      .catch((err) => {
        if (base !== undefined && isAxiosError(err) && err.response?.status === 409) setConflict(theme);
        else addToast(httpErrorToHuman(err), 'error');
      })
      .finally(() => setSaving(false));
  };

  const doSave = () => {
    if (canSave && !saving) store(normalizeTheme(draft, saved), draft, version.current);
  };

  useKeyboardShortcuts({
    shortcuts: [
      { key: 's', modifiers: ['ctrlOrMeta'], allowWhenInputFocused: true, callback: doSave },
      // not while typing: there the field's own undo wins
      { key: 'z', modifiers: ['ctrlOrMeta', 'shift'], callback: history.redo },
      { key: 'z', modifiers: ['ctrlOrMeta'], callback: history.undo },
    ],
  });

  const doExport = () => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify(normalizeTheme(draft, saved), null, 2)], { type: 'application/json' }),
    );
    link.download = 'zoron-theme.json';
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const doImport = (file: File) =>
    file
      .text()
      .then((body) => {
        const parsed: unknown = JSON.parse(body);
        if (!isThemeFile(parsed)) throw new Error('not a theme');
        setDraft(normalizeTheme(parsed, valid));
        addToast(t('editor.imported', {}), 'success');
      })
      .catch(() => addToast(t('editor.importFailed', {}), 'error'));

  const serverPath = serverId ? `/server/${serverId}` : null;
  // with the overview on, a server opens on it and its console moves to /terminal (index.ts)
  const pageList: PreviewPage[] = [
    'servers',
    ...(serverPath && valid.serverOverview ? (['server'] as const) : []),
    ...(serverPath ? (['console'] as const) : []),
    'account',
    'admin',
    'login',
    'register',
    'forgot',
  ];
  /** `wanted` as the preview can show it (a server's own page is its console while the overview is off), or null. */
  const usable = (wanted: PreviewPage | null) => {
    const shown = wanted === 'server' && !valid.serverOverview ? 'console' : wanted;
    return shown && pageList.includes(shown) ? shown : null;
  };
  // Arrange mode draws a canvas on the stage, while the Server page tab is open and the page it edits is on
  const arranging =
    !narrow &&
    section === 'server' &&
    arrangeTarget &&
    (arrangeTarget === 'console' ? valid.consolePage : valid.serverOverview)
      ? arrangeTarget
      : null;
  const page =
    usable(arranging && ARRANGE_PAGE[arranging]) ??
    usable(pagePick?.section === section ? pagePick.page : null) ??
    usable(sectionPage(section, valid)) ??
    usable(lastPage) ??
    'servers';
  // what the next tab without a page of its own keeps showing
  if (page !== lastPage) setLastPage(page);
  const path =
    page === 'server'
      ? serverPath
      : page === 'console'
        ? valid.serverOverview
          ? `${serverPath}/terminal`
          : serverPath
        : PAGE_PATH[page];

  const showPage = (target: PreviewPage) => {
    setPagePick({ page: target, section });
    setArrangeTarget(null);
    if (narrow) setView('preview');
  };

  const studio: StudioStage = {
    page,
    pages: pageList,
    show: showPage,
    arranging,
    // a phone has no stage beside the settings: the canvas in the tab is scrolled to instead
    arrange: (target) => {
      if (narrow) openSetting('server', target === 'console' ? 'consoleBar' : 'overviewGrid');
      else setArrangeTarget(arranging === target ? null : target);
    },
  };

  const changed = SECTION_IDS.filter((id) => sectionChanged(id, valid, saved));

  const pad = narrow ? STAGE_PADDING_NARROW : STAGE_PADDING;
  const available = Math.max(280, stage.width - pad * 2);
  // the desktop preview is at least 1280px wide (the panel's sidebar layout), scaled down on a narrower stage
  const widthOf = (of: Device) => (of === 'desktop' ? Math.max(available, DEVICE_WIDTH.desktop) : DEVICE_WIDTH[of]);
  const fitScale = (of: Device) => Math.min(1, available / widthOf(of));
  // none picked: the largest device still drawn big enough to read (the desktop until the stage is measured)
  const autoDevice: Device =
    stage.width === 0 || fitScale('desktop') >= MIN_SCALE
      ? 'desktop'
      : fitScale('tablet') >= MIN_SCALE
        ? 'tablet'
        : 'phone';
  const device = (narrow ? phoneDevice : devicePick) ?? autoDevice;
  const logicalWidth = widthOf(device);
  // 100% shows the page at its real size, the stage scrolling around it; a phone always fits
  const scale = zoom === 'actual' && !narrow ? 1 : fitScale(device);
  const [shortest, tallest] = DEVICE_ASPECT[device];
  const logicalHeight = Math.round(
    Math.min(
      logicalWidth * tallest,
      Math.max(logicalWidth * shortest, Math.max(320, stage.height - pad * 2 - STAGE_BAR) / scale),
    ),
  );
  const settingsShown = narrow ? view === 'settings' : !settingsHidden;
  const stageShown = !narrow || view === 'preview';

  const chooseDevice = (next: Device) => {
    if (narrow) {
      setPhoneDevice(next);
      return;
    }
    setDevicePick(next);
    writePref('device', next);
  };
  const chooseZoom = (next: Zoom) => {
    setZoom(next);
    writePref('zoom', next === 'fit' ? null : next);
  };
  const hideSettings = () => {
    setSettingsHidden(true);
    writePref('settings', 'hidden');
  };
  const togglePick = () => {
    if (!picking) setView('preview');
    setPicking(!picking);
  };
  // the icon shows the preview's scheme now; the label names what a press does
  const schemeLabel = scheme === 'dark' ? t('preview.toLight', {}) : t('preview.toDark', {});
  const schemeIcon = scheme === 'dark' ? faMoon : faSun;
  const flipScheme = () => setScheme(scheme === 'dark' ? 'light' : 'dark');

  const saveBlocked = !canSaveTheme
    ? t('editor.noPermission', {})
    : load === 'pending'
      ? t('editor.loading', {})
      : load === 'failed'
        ? t('editor.loadFailed', {})
        : null;

  const SectionComponent = SECTIONS[section].Component;

  const iconButton = (label: string, icon: IconDefinition, onClick: () => void, disabled = false) => (
    <Tooltip label={label}>
      <ActionIcon
        variant='subtle'
        color='gray'
        size={narrow ? 'xl' : 'lg'}
        aria-label={label}
        disabled={disabled}
        onClick={onClick}
      >
        <FontAwesomeIcon icon={icon} />
      </ActionIcon>
    </Tooltip>
  );

  const checkMark = (on: boolean) => (on ? <FontAwesomeIcon icon={faCheck} className='text-xs' /> : null);

  // the title and the save state; a grid column of its own on a wide screen, so the controls beside never move
  const status = (
    <div className='flex min-w-0 flex-col leading-tight'>
      <span className='truncate text-sm font-semibold'>{t('editor.title', {})}</span>
      <span className='flex min-w-0 items-center gap-1.5 text-xs text-(--mantine-color-dimmed)'>
        <span
          aria-hidden
          className={`size-1.5 shrink-0 rounded-full ${dirty ? 'bg-(--mantine-color-yellow-filled)' : 'bg-(--mantine-color-green-filled)'}`}
        />
        <span aria-live='polite' className='truncate'>
          {dirty ? t('editor.unsaved', {}) : t('editor.upToDate', {})}
        </span>
      </span>
    </div>
  );

  const saveButton = (
    <SaveReview
      valid={valid}
      saved={saved}
      disabled={!canSave}
      saving={saving}
      hint={saveBlocked ?? 'Ctrl / ⌘ + S'}
      onSave={doSave}
    />
  );

  const compareButton = (
    <Tooltip label={t('editor.compare', {})}>
      <ActionIcon
        variant={comparing ? 'light' : 'subtle'}
        color='gray'
        size='lg'
        className='touch-none'
        aria-label={t('editor.compare', {})}
        aria-pressed={comparing}
        disabled={!dirty}
        onPointerDown={(e) => {
          if (e.button === 0) setHolding(true);
        }}
        onPointerUp={() => setHolding(false)}
        onPointerLeave={() => setHolding(false)}
        onPointerCancel={() => setHolding(false)}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
            e.preventDefault();
            setHolding(true);
          }
        }}
        onKeyUp={(e) => {
          if (e.key === ' ' || e.key === 'Enter') setHolding(false);
        }}
        onBlur={() => setHolding(false)}
      >
        <FontAwesomeIcon icon={faCodeCompare} />
      </ActionIcon>
    </Tooltip>
  );

  // on a wide screen: reload and the theme file actions; in one column the preview's controls and undo too
  const moreMenu = (
    <Menu position='bottom-end' zIndex={400}>
      <Menu.Target>
        <ActionIcon variant='subtle' color='gray' size={narrow ? 'xl' : 'lg'} aria-label={t('editor.more', {})}>
          <FontAwesomeIcon icon={faEllipsisVertical} />
        </ActionIcon>
      </Menu.Target>
      <Menu.Dropdown className='max-h-[calc(100dvh-5rem)] overflow-y-auto'>
        {narrow && (
          <>
            <Menu.Item
              leftSection={<FontAwesomeIcon icon={faArrowRotateLeft} />}
              disabled={!history.canUndo}
              onClick={history.undo}
            >
              {t('editor.undo', {})}
            </Menu.Item>
            <Menu.Item
              leftSection={<FontAwesomeIcon icon={faArrowRotateRight} />}
              disabled={!history.canRedo}
              onClick={history.redo}
            >
              {t('editor.redo', {})}
            </Menu.Item>
            <Menu.Divider />
            <Menu.Label>{t('preview.page', {})}</Menu.Label>
            {pageList.map((option) => (
              <Menu.Item key={option} rightSection={checkMark(option === page)} onClick={() => showPage(option)}>
                {t(PAGE_LABEL[option], {})}
              </Menu.Item>
            ))}
            <Menu.Divider />
            <Menu.Label>{t('preview.device', {})}</Menu.Label>
            {DEVICES.map((option) => (
              <Menu.Item
                key={option}
                leftSection={<FontAwesomeIcon icon={DEVICE_ICON[option]} />}
                rightSection={checkMark(option === device)}
                onClick={() => chooseDevice(option)}
              >
                {t(`preview.${option}`, {})}
              </Menu.Item>
            ))}
            <Menu.Divider />
            <Menu.Item leftSection={<FontAwesomeIcon icon={schemeIcon} />} onClick={flipScheme}>
              {schemeLabel}
            </Menu.Item>
            <Menu.Item
              leftSection={<FontAwesomeIcon icon={faCodeCompare} />}
              disabled={!dirty}
              onClick={() => {
                setHolding(!comparing);
                setView('preview');
              }}
            >
              {comparing ? t('preview.compareOff', {}) : t('preview.compareOn', {})}
            </Menu.Item>
            <Menu.Item leftSection={<FontAwesomeIcon icon={faArrowPointer} />} onClick={togglePick}>
              {picking ? t('preview.pickStop', {}) : t('preview.pick', {})}
            </Menu.Item>
          </>
        )}
        <Menu.Item leftSection={<FontAwesomeIcon icon={faRotateRight} />} onClick={() => setFrameKey((k) => k + 1)}>
          {t('preview.reload', {})}
        </Menu.Item>
        <Menu.Divider />
        <Menu.Item leftSection={<FontAwesomeIcon icon={faUpload} />} onClick={() => importRef.current?.click()}>
          {t('editor.import', {})}
        </Menu.Item>
        <Menu.Item leftSection={<FontAwesomeIcon icon={faDownload} />} onClick={doExport}>
          {t('editor.export', {})}
        </Menu.Item>
        <Menu.Divider />
        <Menu.Item
          leftSection={<FontAwesomeIcon icon={faArrowRotateLeft} />}
          disabled={!dirty}
          onClick={() => setDraft(saved)}
        >
          {t('editor.discard', {})}
        </Menu.Item>
        <Menu.Item
          color='red'
          leftSection={<FontAwesomeIcon icon={faTrashArrowUp} />}
          onClick={() => setConfirmReset(true)}
        >
          {t('editor.reset', {})}
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );

  const frameWidth = logicalWidth * scale;

  return (
    <div className='zoron-editor fixed inset-0 z-[120] flex flex-col bg-(--mantine-color-body) text-(--mantine-color-text)'>
      {narrow ? (
        <header className='flex h-14 shrink-0 items-center gap-1.5 border-b border-(--mantine-color-default-border) bg-(--zoron-card-solid) px-2'>
          {iconButton(t('editor.close', {}), faXmark, close)}
          <div className='min-w-0 flex-1'>{status}</div>
          {saveButton}
          {moreMenu}
        </header>
      ) : (
        <header className='grid h-14 shrink-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 border-b border-(--mantine-color-default-border) bg-(--zoron-card-solid) px-3'>
          <div className='flex min-w-0 items-center gap-2'>
            {iconButton(t('editor.close', {}), faXmark, close)}
            <Tooltip label={settingsHidden ? t('preview.showSettings', {}) : t('preview.hideSettings', {})}>
              <ActionIcon
                variant={settingsHidden ? 'light' : 'subtle'}
                color='gray'
                size='lg'
                aria-label={t('preview.hideSettings', {})}
                aria-pressed={settingsHidden}
                onClick={settingsHidden ? showSettings : hideSettings}
              >
                <FontAwesomeIcon icon={settingsHidden ? faAnglesRight : faAnglesLeft} />
              </ActionIcon>
            </Tooltip>
            <div
              aria-hidden
              className='ml-1 grid size-8 shrink-0 place-items-center rounded-[var(--zoron-control-radius)] bg-(--zoron-current-bg) text-sm font-bold text-(--zoron-current-fg) max-[1100px]:hidden'
            >
              Z
            </div>
            {status}
          </div>

          <div className='flex items-center gap-2'>
            <Select
              size='xs'
              w={152}
              allowDeselect={false}
              aria-label={t('preview.page', {})}
              data={pageList.map((option) => ({ value: option, label: t(PAGE_LABEL[option], {}) }))}
              value={page}
              onChange={(value) => value && showPage(value as PreviewPage)}
              comboboxProps={{ zIndex: 400 }}
            />
            <SegmentedControl
              size='xs'
              value={device}
              onChange={(value) => chooseDevice(value as Device)}
              data={DEVICES.map((value) => ({
                value,
                label: (
                  <Tooltip label={t(`preview.${value}`, {})}>
                    <span className='flex items-center px-0.5' aria-label={t(`preview.${value}`, {})}>
                      <FontAwesomeIcon icon={DEVICE_ICON[value]} />
                    </span>
                  </Tooltip>
                ),
              }))}
            />
            <SegmentedControl
              size='xs'
              aria-label={t('preview.zoom', {})}
              value={zoom}
              onChange={(value) => chooseZoom(value as Zoom)}
              data={[
                { value: 'fit', label: t('preview.zoomFit', {}) },
                { value: 'actual', label: t('preview.zoomActual', {}) },
              ]}
            />
            {iconButton(schemeLabel, schemeIcon, flipScheme)}
            {compareButton}
            <Tooltip label={picking ? t('preview.pickStop', {}) : t('preview.pick', {})}>
              <ActionIcon
                variant={picking ? 'light' : 'subtle'}
                color='gray'
                size='lg'
                aria-label={t('preview.pick', {})}
                aria-pressed={picking}
                onClick={togglePick}
              >
                <FontAwesomeIcon icon={faArrowPointer} />
              </ActionIcon>
            </Tooltip>
          </div>

          <div className='flex items-center justify-end gap-1'>
            {iconButton(t('editor.undo', {}), faArrowRotateLeft, history.undo, !history.canUndo)}
            {iconButton(t('editor.redo', {}), faArrowRotateRight, history.redo, !history.canRedo)}
            {moreMenu}
            {saveButton}
          </div>
        </header>
      )}
      <input
        ref={importRef}
        type='file'
        accept='application/json,.json'
        className='hidden'
        onChange={(e) => {
          const file = e.currentTarget.files?.[0];
          e.currentTarget.value = '';
          if (file) void doImport(file);
        }}
      />

      <StudioContext.Provider value={studio}>
        <div className={`flex min-h-0 flex-1 ${narrow ? 'flex-col' : ''}`}>
          {(!narrow || view === 'settings') && (
            <nav
              ref={navRef}
              className={
                narrow
                  ? 'flex shrink-0 gap-1.5 overflow-x-auto overscroll-x-contain border-b border-(--mantine-color-default-border) bg-(--zoron-card-solid) px-3 py-2 [scrollbar-width:none]'
                  : 'flex w-[76px] shrink-0 flex-col items-stretch gap-1 overflow-y-auto border-r border-(--mantine-color-default-border) bg-(--zoron-card-solid) p-2'
              }
            >
              {SECTION_IDS.map((id) => {
                const active = id === section;
                return (
                  <button
                    key={id}
                    type='button'
                    aria-current={active ? 'page' : undefined}
                    onClick={() => {
                      setSection(id);
                      if (settingsHidden) showSettings();
                    }}
                    className={`relative flex shrink-0 cursor-pointer items-center font-medium transition-colors duration-(--zoron-m-out) ease-(--zoron-ease-ui) hover:duration-(--zoron-m-in) ${
                      narrow
                        ? 'gap-1.5 rounded-full px-3 py-1.5 whitespace-nowrap pointer-coarse:min-h-[44px]'
                        : 'flex-col gap-1 rounded-[var(--zoron-radius)] px-0.5 py-2'
                    } ${
                      active
                        ? 'bg-(--zoron-current-bg) text-(--zoron-current-fg)'
                        : 'text-(--mantine-color-dimmed) hover:bg-(--mantine-color-default-hover) hover:text-(--mantine-color-text)'
                    }`}
                  >
                    <FontAwesomeIcon icon={SECTIONS[id].icon} className={narrow ? 'text-xs' : 'text-base'} />
                    {/* core's unlayered `button { font-size: inherit }` beats a utility on the button itself */}
                    <span
                      className={
                        narrow
                          ? 'text-[0.8125rem]'
                          : 'block w-full text-center text-[0.6875rem] leading-tight text-balance break-words'
                      }
                    >
                      {t(`section.${id}`, {})}
                    </span>
                    {changed.includes(id) && (
                      <>
                        <span
                          aria-hidden
                          className={`absolute size-1.5 rounded-full bg-(--mantine-color-yellow-filled) ${
                            narrow ? 'top-1 right-1.5' : 'top-1.5 right-2'
                          }`}
                        />
                        <span className='sr-only'>{t('editor.changed', {})}</span>
                      </>
                    )}
                  </button>
                );
              })}
            </nav>
          )}

          <aside
            className={`min-h-0 shrink-0 flex-col bg-(--zoron-card-solid) ${settingsShown ? 'flex' : 'hidden'} ${
              narrow ? 'w-full flex-1' : 'w-[360px] border-r border-(--mantine-color-default-border)'
            }`}
          >
            <div className='border-b border-(--mantine-color-default-border) px-5 py-4'>
              <SettingsSearch onPick={openSetting} />
              <div className='flex items-start justify-between gap-3'>
                <div className='min-w-0'>
                  <h2 className='text-lg font-semibold tracking-tight'>{t(`section.${section}`, {})}</h2>
                  <p className='mt-0.5 text-xs text-(--mantine-color-dimmed)'>{t(`section.${section}Hint`, {})}</p>
                </div>
                {/* presets are the admins' own saves, not settings with a default */}
                {section !== 'presets' && (
                  <SectionActions section={section} valid={valid} saved={saved} setDraft={setDraft} />
                )}
              </div>
              {saveBlocked && load !== 'pending' && (
                <div className='mt-2 flex flex-col items-start gap-1.5 text-xs text-(--mantine-color-yellow-text)'>
                  {saveBlocked}
                  {load === 'failed' && (
                    <Button size='compact-xs' variant='default' onClick={() => fetchTheme(false)}>
                      {t('editor.retry', {})}
                    </Button>
                  )}
                </div>
              )}
            </div>
            <div
              ref={asideRef}
              key={section}
              className={`min-h-0 flex-1 overflow-y-auto px-5 py-5 ${opening ? 'zoron-pop' : ''}`}
            >
              <SectionComponent draft={draft} valid={valid} set={set} />
            </div>
          </aside>

          <main
            ref={stageRef}
            className={`zoron-stage relative min-h-0 min-w-0 flex-1 overflow-auto ${stageShown ? 'block' : 'hidden'}`}
          >
            {/* as wide as the stage, or as the frame at 100%, so the stage scrolls to every edge of it */}
            <div className='flex w-max min-w-full flex-col items-center gap-3' style={{ padding: pad }}>
              {arranging && (
                <div style={{ width: Math.min(available, 1152) }}>
                  <ArrangeStage
                    target={arranging}
                    valid={valid}
                    set={set}
                    onTarget={setArrangeTarget}
                    onDone={() => setArrangeTarget(null)}
                  />
                </div>
              )}
              <div className='flex min-h-7 flex-wrap items-center justify-between gap-2' style={{ width: frameWidth }}>
                <div className='flex min-w-0 flex-wrap items-center gap-2'>
                  <Tooltip label={t('preview.liveHint', {})} multiline w={260}>
                    <span className='inline-flex items-center gap-1.5 rounded-full border border-(--mantine-color-default-border) bg-(--zoron-card-solid) px-2.5 py-0.5 text-xs font-medium'>
                      <span aria-hidden className='size-1.5 rounded-full bg-(--mantine-color-red-filled)' />
                      {t('preview.live', {})}
                      <span className='sr-only'>{t('preview.liveHint', {})}</span>
                    </span>
                  </Tooltip>
                  {comparing && (
                    <span className='rounded-full bg-(--mantine-color-default) px-2.5 py-0.5 text-xs text-(--mantine-color-dimmed)'>
                      {t('preview.comparing', {})}
                    </span>
                  )}
                  {picking && (
                    <span
                      role='status'
                      className='rounded-full border border-(--zoron-accent-ui) px-2.5 py-0.5 text-xs text-(--mantine-color-text)'
                    >
                      {t('preview.pickHint', {})}
                    </span>
                  )}
                </div>
                <span className='text-xs tabular-nums text-(--mantine-color-dimmed)'>
                  {t('preview.scale', { percent: `${Math.round(scale * 100)}` })}
                </span>
              </div>
              <div
                className={`relative shrink-0 overflow-hidden rounded-[var(--zoron-frame-radius)] border border-(--mantine-color-default-border) shadow-[0_30px_80px_-30px_var(--zoron-shadow-color)] ${sized && !resting ? 'transition-[width] duration-300' : ''} ${stage.width ? '' : 'invisible'}`}
                style={{ width: frameWidth, height: logicalHeight * scale }}
              >
                {load === 'pending' && (
                  <div className='absolute inset-0 z-10 grid place-items-center bg-(--mantine-color-body)'>
                    <Loader size='sm' />
                  </div>
                )}
                {/* a new frame per page: changing a frame's src would add an entry to the browser's history */}
                <iframe
                  key={`${frameKey}:${path}`}
                  ref={frame}
                  title={t('preview.page', {})}
                  src={path ?? '/'}
                  className='origin-top-left border-0'
                  style={{ width: logicalWidth, height: logicalHeight, transform: `scale(${scale})` }}
                />
              </div>
            </div>
          </main>
        </div>
      </StudioContext.Provider>

      {narrow && (
        <div className='shrink-0 border-t border-(--mantine-color-default-border) bg-(--zoron-card-solid) px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]'>
          <SegmentedControl
            fullWidth
            size='md'
            aria-label={t('preview.view', {})}
            value={view}
            onChange={(value) => setView(value as 'settings' | 'preview')}
            data={[
              { value: 'settings', label: t('preview.settings', {}) },
              { value: 'preview', label: t('preview.preview', {}) },
            ]}
          />
        </div>
      )}

      <ConfirmationModal
        opened={confirmReset}
        onClose={() => setConfirmReset(false)}
        title={t('editor.resetTitle', {})}
        confirm={t('editor.resetConfirm', {})}
        onConfirmed={() => {
          // the admins' own presets are saves, not part of the look being reset
          setDraft((d) => ({ ...DEFAULT_THEME, customPresets: d.customPresets }));
          setConfirmReset(false);
        }}
      >
        {t('editor.resetBody', {})}
      </ConfirmationModal>

      <ConfirmationModal
        opened={conflict !== null}
        onClose={() => setConflict(null)}
        title={t('editor.conflictTitle', {})}
        confirm={t('editor.conflictOverwrite', {})}
        onConfirmed={() => {
          if (conflict) store(conflict, draft);
        }}
      >
        <div className='flex flex-col items-start gap-3'>
          {t('editor.conflictBody', {})}
          <Button
            variant='default'
            onClick={() => {
              setConflict(null);
              fetchTheme(true);
            }}
          >
            {t('editor.conflictReload', {})}
          </Button>
        </div>
      </ConfirmationModal>

      <ConfirmationModal
        opened={blocker.state === 'blocked'}
        onClose={blocker.reset}
        title={t('editor.leaveTitle', {})}
        confirm={t('editor.leaveConfirm', {})}
        onConfirmed={blocker.proceed}
      >
        {t('editor.leaveBody', {})}
      </ConfirmationModal>
    </div>
  );
}
