import { useReducedMotion } from '@mantine/hooks';
import { useSyncExternalStore } from 'react';
import { BOOT_THEME_PROPERTY, parseCssString } from './boot.ts';
import { parseTerminalPrefs, TERMINAL_PREFS_KEY, type TerminalPrefs, withTerminalPrefs } from './terminal.ts';
import {
  buildCss,
  DEFAULT_THEME,
  FONT_STACKS,
  MOTION_PREF_KEY,
  type MotionPref,
  normalizeTheme,
  parseMotionPref,
  sameTheme,
  themeAttributes,
  withMotionPref,
  type ZoronTheme,
} from './theme.ts';

const STYLE_ID = 'zoron-theme';
const CACHE_KEY = 'zoron:theme';
export const THEME_URL = '/zoron/theme';
const PREVIEW_MSG = 'zoron:preview';
export const READY_MSG = 'zoron:ready';
/** Editor to frame: pick mode on or off (`on`). */
const PICK_MODE_MSG = 'zoron:pick-mode';
/** Frame to editor: the admin clicked a part of the page that `field` styles. */
export const PICK_MSG = 'zoron:pick';
/** Frame to editor: Escape inside the frame left pick mode. */
export const PICK_END_MSG = 'zoron:pick-end';
/**
 * A first visit with no cached theme and no theme from /zoron/boot.css (the stylesheet failed) keeps the page hidden
 * (`data-zoron-pending`, app.css) until loadTheme() settles, and at most this long, so a slow or failing request
 * never leaves it blank.
 */
const PENDING_MS = 1500;
/** Zoron's frontend identifier, as index.html lists it among the inactive extensions (panel 1.2.9+). */
const IDENTIFIER = 'dev_caloptreyx_zoron';

let saved: ZoronTheme = DEFAULT_THEME;
/** The theme given to paint (the site's, or a draft in the editor's preview), before the visitor's terminal look. */
let base: ZoronTheme = DEFAULT_THEME;
/** What is on screen: `base` with the visitor's terminal look and motion choice over it. */
let current: ZoronTheme = DEFAULT_THEME;
let terminalPrefs: TerminalPrefs = {};
/**
 * The visitor's rail "Reduce motion" switch. Studio's preview frame shares the editor's storage, so there it neither
 * reads nor writes the key: a press in the frame lasts while the frame does.
 */
let motionPref: MotionPref = null;
let previewing = false;
let pendingTimer: number | undefined;
/** bootTheme() painted before core initialised the extensions. */
let booted = false;
/** Core initialised Zoron (startTheme()). */
let started = false;
/** Core mounted without initialising Zoron (disabled on a panel before 1.2.9): nothing paints any more. */
let dropped = false;
const listeners = new Set<() => void>();
/** Studio's preview frame shows the admin's terminal look and motion, never the ones this browser keeps. */
export const inPreviewFrame = window.parent !== window;

export const savedTheme = () => saved;

/**
 * Calls `listener` whenever the theme on screen (a draft included), the site's or the visitor's terminal look
 * changes; returns the unsubscribe.
 */
export function subscribeTheme(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The theme on screen, a draft included while the editor previews one; re-renders when it changes. */
export const useZoronTheme = () => useSyncExternalStore(subscribeTheme, () => current);
/** The theme on screen, for code that runs outside a component (route names and filters); no re-render. */
export const currentTheme = () => current;
/** The theme before the visitor's terminal look: what "Site default" shows. */
export const useBaseTheme = () => useSyncExternalStore(subscribeTheme, () => base);
export const useTerminalPrefs = () => useSyncExternalStore(subscribeTheme, () => terminalPrefs);
export const useMotionPref = () => useSyncExternalStore(subscribeTheme, () => motionPref);

/** Motion rests: the theme on screen (the visitor's switch included) says 'none', or the system asks for less. */
export function useResting() {
  const reduced = useReducedMotion();
  return useZoronTheme().motion === 'none' || reduced;
}

/**
 * Writes only what changed: a new stylesheet restyles the whole page, so a repaint with the same theme (the fetch
 * after the cached paint) must not replace it.
 */
function applyTheme(theme: ZoronTheme) {
  if (dropped) return;
  const shown = withMotionPref(inPreviewFrame ? theme : withTerminalPrefs(theme, terminalPrefs), motionPref);
  let el = document.getElementById(STYLE_ID);
  if (!el) {
    el = document.createElement('style');
    el.id = STYLE_ID;
    document.head.appendChild(el);
  }
  const css = buildCss(shown);
  if (el.textContent !== css) el.textContent = css;

  const data = document.documentElement.dataset;
  for (const [key, value] of Object.entries(themeAttributes(shown))) {
    if (data[key] !== value) data[key] = value;
  }
  if ('zoronPending' in data) delete data.zoronPending;

  let changed = false;
  if (!sameTheme(theme, base)) {
    base = theme;
    changed = true;
  }
  if (!sameTheme(shown, current)) {
    current = shown;
    changed = true;
  }
  if (changed) for (const listener of listeners) listener();
}

/** Takes the visitor's terminal look (the picker, or another window's), repainting once the page is shown. */
function takeTerminalPrefs(prefs: TerminalPrefs) {
  terminalPrefs = prefs;
  if ('zoronPending' in document.documentElement.dataset) return;
  const before = current;
  applyTheme(base);
  // the picker shows the choice even when the look on screen stays the same (the site's own scheme picked)
  if (current === before) for (const listener of listeners) listener();
}

/** Keeps the visitor's terminal look in this browser and paints it; empty prefs return to the site's. */
export function setTerminalPrefs(prefs: TerminalPrefs) {
  try {
    if (prefs.scheme || prefs.skin) localStorage.setItem(TERMINAL_PREFS_KEY, JSON.stringify(prefs));
    else localStorage.removeItem(TERMINAL_PREFS_KEY);
  } catch {
    // private mode or full storage: the choice lasts until the page closes
  }
  takeTerminalPrefs(prefs);
}

/** Takes the visitor's motion choice (the rail's switch, or another window's), repainting once the page is shown. */
function takeMotionPref(pref: MotionPref) {
  motionPref = pref;
  if ('zoronPending' in document.documentElement.dataset) return;
  const before = current;
  applyTheme(base);
  if (current === before) for (const listener of listeners) listener();
}

/** The rail's "Reduce motion": kept in this browser (not in Studio's preview frame) and painted at once. */
export function setMotionPref(pref: MotionPref) {
  if (!inPreviewFrame) {
    try {
      if (pref) localStorage.setItem(MOTION_PREF_KEY, pref);
      else localStorage.removeItem(MOTION_PREF_KEY);
    } catch {
      // private mode or full storage: the choice lasts until the page closes
    }
  }
  takeMotionPref(pref);
}

/** Ends the first visit guard with whatever is known by then. */
function reveal() {
  window.clearTimeout(pendingTimer);
  if ('zoronPending' in document.documentElement.dataset) applyTheme(previewing ? base : saved);
}

/** Makes `theme` the site theme on this page (the editor after a save) and caches it for the next load. */
export function rememberTheme(theme: ZoronTheme) {
  saved = theme;
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(theme));
  } catch {
    // private mode or full storage: the next load waits for the fetch again
  }
  if (!previewing) applyTheme(theme);
}

/**
 * The site theme /zoron/boot.css carried into this load (app.css imports it, and the browser revalidates it on every
 * load, so it is the stored one), or null where it did not load (a vite dev server, a failed request).
 */
function bootCssTheme(): ZoronTheme | null {
  const json = parseCssString(getComputedStyle(document.documentElement).getPropertyValue(BOOT_THEME_PROPERTY));
  if (json === null) return null;
  try {
    return normalizeTheme(JSON.parse(json));
  } catch {
    return null;
  }
}

/**
 * Paints the site theme right away so the look never changes after the first frame: the one /zoron/boot.css carried
 * (the first frame already shows it), else the last one this browser cached. With the visitor's terminal look,
 * which other windows (the console popout) may change later. Returns whether the theme is the stored one, which
 * spares the fetch.
 */
function applyKnownTheme(): boolean {
  let cached: string | null = null;
  try {
    cached = localStorage.getItem(CACHE_KEY);
    terminalPrefs = parseTerminalPrefs(localStorage.getItem(TERMINAL_PREFS_KEY));
    if (!inPreviewFrame) motionPref = parseMotionPref(localStorage.getItem(MOTION_PREF_KEY));
  } catch {
    // storage blocked: nothing cached
  }
  window.addEventListener('storage', (event) => {
    if (event.key === TERMINAL_PREFS_KEY) takeTerminalPrefs(parseTerminalPrefs(event.newValue));
    else if (event.key === MOTION_PREF_KEY && !inPreviewFrame) takeMotionPref(parseMotionPref(event.newValue));
  });
  const fresh = bootCssTheme();
  if (fresh) {
    saved = fresh;
    // the cache serves the loads whose stylesheet fails
    const json = JSON.stringify(fresh);
    if (json !== cached) {
      try {
        localStorage.setItem(CACHE_KEY, json);
      } catch {
        // private mode or full storage
      }
    }
    applyTheme(saved);
    return true;
  }
  if (cached !== null) {
    try {
      saved = normalizeTheme(JSON.parse(cached));
    } catch {
      cached = null;
    }
  }
  if (cached === null) {
    document.documentElement.dataset.zoronPending = '';
    pendingTimer = window.setTimeout(reveal, PENDING_MS);
    return false;
  }
  applyTheme(saved);
  return false;
}

// Mantine's localStorage colour scheme manager keeps the admin's choice under this key
const SCHEME_KEY = 'mantine-color-scheme-value';
const SCHEME_ATTR = 'data-mantine-color-scheme';

/**
 * The scheme core's MantineProvider will set when it mounts (core's default is dark), set now so the scheme blocks of
 * the cached theme apply to the boot spinner too, as Mantine's own ColorSchemeScript would.
 */
function seedScheme() {
  const root = document.documentElement;
  if (root.hasAttribute(SCHEME_ATTR)) return;
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(SCHEME_KEY);
  } catch {
    // storage blocked: Mantine falls back to the default too
  }
  const light = stored === 'light' || (stored === 'auto' && window.matchMedia('(prefers-color-scheme: light)').matches);
  root.setAttribute(SCHEME_ATTR, light ? 'light' : 'dark');
}

/** Takes back what bootTheme() painted, for a Zoron core never initialised. */
function dropTheme() {
  dropped = true;
  window.clearTimeout(pendingTimer);
  document.getElementById(STYLE_ID)?.remove();
  const data = document.documentElement.dataset;
  for (const key of Object.keys(data)) if (key.startsWith('zoron')) delete data[key];
}

/** What ends a load's hold on the page transitions: the visitor's first act. */
const LANDING_END = ['pointerdown', 'keydown', 'popstate'] as const;
/** What enters with an animation: the routed pages (core.css's transitions) and the entrances (pieces.css). */
const ENTERING = ':is(#dashboard-root, #server-root, #admin-root) > div > div:first-child > *, .zoron-pop';

/**
 * A load shows its page without a transition or entrance: nothing animates until the visitor first acts, and what is
 * on screen then is marked as landed, so only what mounts next plays one.
 */
function holdTransitions() {
  const root = document.documentElement;
  root.dataset.zoronLanding = '';
  const end = () => {
    for (const type of LANDING_END) window.removeEventListener(type, end, true);
    for (const el of document.querySelectorAll(ENTERING)) el.setAttribute('data-zoron-landed', '');
    delete root.dataset.zoronLanding;
  };
  for (const type of LANDING_END) window.addEventListener(type, end, { capture: true, passive: true });
}

/**
 * Starts the theme's text fonts loading while core still waits for its startup requests, so the page's first text
 * paints in them rather than swapping from a fallback (fonts.css loads a face only once text uses it).
 */
function loadFonts(theme: ZoronTheme) {
  for (const font of new Set([theme.font, theme.headingFont])) {
    const family = FONT_STACKS[font]?.match(/^'([^']+)'/)?.[1];
    if (family) document.fonts.load(`1em "${family}"`).catch(() => {});
  }
}

/**
 * Runs while core's entry imports the extensions, before its startup requests, which core awaits before initialising
 * extensions and mounting, its boot spinner meanwhile. Paints the site theme in the scheme Mantine will pick, so the
 * spinner and the page wear the look the first frame showed; only without /zoron/boot.css's theme does it fetch, to
 * correct a stale cache, usually before the page mounts. A disabled Zoron paints nothing: from panel 1.2.9 index.html
 * says so; before, core mounts without calling initialize(), and its first render into `#root` takes the paint back.
 */
export function bootTheme() {
  const inactive = document.querySelector<HTMLMetaElement>('meta[name="inactive-extensions"]')?.content.split(',');
  if (inactive?.includes(IDENTIFIER)) return;
  booted = true;
  seedScheme();
  holdTransitions();
  if (!applyKnownTheme()) void loadTheme();
  loadFonts(base);

  const root = document.getElementById('root');
  if (!root) return;
  const mount = new MutationObserver(() => {
    mount.disconnect();
    if (!started) dropTheme();
  });
  mount.observe(root, { childList: true });
}

/** Core initialised Zoron: keeps what bootTheme() painted, or paints now if index.html had listed it as inactive. */
export function startTheme() {
  started = true;
  if (booted) return;
  holdTransitions();
  if (!applyKnownTheme()) void loadTheme();
  loadFonts(base);
}

/**
 * Fetches the site theme and the version the server holds (the editor sends it back on save, so a save over someone
 * else's is refused). The route answers 304 to the browser's revalidation. Null when it failed.
 */
export async function loadTheme(): Promise<{ theme: ZoronTheme; version: string } | null> {
  try {
    const res = await fetch(THEME_URL, { credentials: 'same-origin', headers: { accept: 'application/json' } });
    if (!res.ok) return null;
    const data = (await res.json()) as { theme?: unknown; version?: unknown };
    const theme = normalizeTheme(data.theme);
    rememberTheme(theme);
    return { theme, version: typeof data.version === 'string' ? data.version : '' };
  } catch {
    return null;
  } finally {
    reveal();
  }
}

export type PreviewScheme = 'light' | 'dark';

let previewScheme: PreviewScheme | null = null;

/** The editor renders the panel in an iframe and streams drafts into it, with the scheme to show them in. */
export function sendPreview(frame: HTMLIFrameElement | null, theme: ZoronTheme, scheme: PreviewScheme) {
  frame?.contentWindow?.postMessage({ type: PREVIEW_MSG, theme, scheme }, window.location.origin);
}

/** Turns the preview frame's pick mode on or off (sent again whenever the frame announces itself). */
export function sendPickMode(frame: HTMLIFrameElement | null, on: boolean) {
  frame?.contentWindow?.postMessage({ type: PICK_MODE_MSG, on }, window.location.origin);
}

/**
 * Pick mode's map from the page to the setting that styles it: the first rule the pointer's element sits in, the most
 * specific first. What none takes but the page's own background is the backdrop.
 */
const PICK_RULES: readonly (readonly [string, keyof ZoronTheme | ((theme: ZoronTheme) => keyof ZoronTheme)])[] = [
  ['.zoron-server-tile, .zoron-rail-server, .zoron-home-tile', 'tileGlyphs'],
  ['.zoron-login-links', 'loginLinks'],
  ['.zoron-auth-welcome', 'loginTitle'],
  ['.zoron-auth-footer', 'loginFooter'],
  ['.zoron-auth-corner', 'loginLogoPlace'],
  ['.zoron-auth-image, .zoron-auth-brand', 'loginImage'],
  ['.zoron-con-chips', 'consoleChips'],
  ['.zoron-con-meters', 'consoleMetrics'],
  ['.zoron-con-bar[data-place="bottom"]', 'consoleFooter'],
  ['.zoron-con-bar', 'consoleBar'],
  ['.zoron-con-aside, .zoron-con-inspect', 'consoleInspector'],
  ['.zoron-con-term, .mantine-Card-root:has(.xterm)', 'terminalScheme'],
  ['.zoron-strip', 'serverStrip'],
  ['.zoron-ov-tail', 'overviewConsoleLines'],
  ['.zoron-ov-commands', 'consoleCommands'],
  ['.zoron-ov-notes', 'overviewNotes'],
  ['.zoron-ov-head, .zoron-ov-banner', 'overviewHeader'],
  ['.zoron-ov-hero', 'overviewHeroImage'],
  ['.zoron-stats', 'overviewUsage'],
  ['.zoron-ov-cell', 'overviewGrid'],
  ['.zoron-home-views', 'homeLayoutChoice'],
  [
    '.zoron-home-card, .zoron-home-row, .zoron-home-grid, .zoron-home-list, .zoron-home-tcard, .zoron-home-launch, .zoron-home-board',
    'homeLayout',
  ],
  ['.zoron-greeting-title', 'greeting'],
  ['.mantine-Title-root[data-order="1"]', (theme) => (theme.gradientTitles ? 'gradientTitles' : 'headingFont')],
  ['.zoron-phonebar', 'phoneNav'],
  ['.zoron-topnav, .zoron-topnav-side', 'topNavStyle'],
  ['.zoron-shell .zoron-panel-head, .zoron-block-target, .zoron-block-pop', 'serverBlock'],
  ['.zoron-shell, .zoron-topbar, #sidebar-desktop, #sidebar-content', 'sidebar'],
];

/** The setting `el` shows and the element that stands for it (outlined while hovered), or null. */
function pickAt(el: EventTarget | null): { field: keyof ZoronTheme; box: Element } | null {
  if (!(el instanceof Element)) return null;
  for (const [selector, field] of PICK_RULES) {
    const box = el.closest(selector);
    if (box) return { field: typeof field === 'function' ? field(base) : field, box };
  }
  const root = document.documentElement;
  if (el === root || el === document.body || el.parentElement === document.body)
    return { field: 'backdrop', box: root };
  return null;
}

let picking = false;
let pickBox: HTMLDivElement | null = null;
let hovered: Element | null = null;

/** Outlines `target` (the whole viewport for the backdrop), or takes the outline away. */
function outline(target: Element | null) {
  hovered = target;
  if (!target) {
    pickBox?.remove();
    return;
  }
  if (!pickBox) {
    pickBox = document.createElement('div');
    pickBox.className = 'zoron-pick-box';
    pickBox.setAttribute('aria-hidden', 'true');
  }
  const rect =
    target === document.documentElement
      ? { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight }
      : target.getBoundingClientRect();
  pickBox.style.left = `${rect.left}px`;
  pickBox.style.top = `${rect.top}px`;
  pickBox.style.width = `${rect.width}px`;
  pickBox.style.height = `${rect.height}px`;
  if (!pickBox.isConnected) document.body.append(pickBox);
}

/** In pick mode nothing on the page reacts: no button, link, menu or focus. */
const swallow = (event: Event) => {
  event.preventDefault();
  event.stopImmediatePropagation();
};

const PICK_LISTENERS: readonly (readonly [string, (event: Event) => void])[] = [
  ['pointerdown', swallow],
  ['pointerup', swallow],
  ['mousedown', swallow],
  ['mouseup', swallow],
  ['dblclick', swallow],
  ['auxclick', swallow],
  ['contextmenu', swallow],
  ['pointermove', (event) => outline(pickAt(event.target)?.box ?? null)],
  // scrolling moves what is outlined
  ['scroll', () => outline(hovered)],
  [
    'click',
    (event) => {
      swallow(event);
      const hit = pickAt(event.target);
      if (hit) window.parent.postMessage({ type: PICK_MSG, field: hit.field }, window.location.origin);
    },
  ],
  [
    'keydown',
    (event) => {
      if ((event as KeyboardEvent).key !== 'Escape') return;
      swallow(event);
      setPicking(false);
      window.parent.postMessage({ type: PICK_END_MSG }, window.location.origin);
    },
  ],
];

function setPicking(on: boolean) {
  if (on === picking) return;
  picking = on;
  for (const [type, listener] of PICK_LISTENERS) {
    if (on) window.addEventListener(type, listener, true);
    else window.removeEventListener(type, listener, true);
  }
  document.documentElement.toggleAttribute('data-zoron-picking', on);
  if (!on) outline(null);
}

/**
 * Keeps the preview frame in the scheme the editor asked for. The attribute repaints the CSS; the storage event is
 * Mantine's own cross tab sync, which moves its React state too (terminal colours, logos).
 */
function holdScheme() {
  const root = document.documentElement;
  if (!previewScheme || root.getAttribute(SCHEME_ATTR) === previewScheme) return;
  root.setAttribute(SCHEME_ATTR, previewScheme);
  window.dispatchEvent(
    new StorageEvent('storage', { key: SCHEME_KEY, newValue: previewScheme, storageArea: localStorage }),
  );
}

/**
 * Inside the editor's preview frame: paints the drafts the editor sends instead of the site theme, and runs pick mode
 * (hovered parts outlined, a click tells the editor which setting styles it) while the editor asks for it.
 */
export function listenForPreview() {
  if (window.parent === window) return;

  window.addEventListener('message', (event) => {
    if (event.origin !== window.location.origin || event.source !== window.parent) return;
    const msg = event.data as { type?: string; theme?: unknown; scheme?: unknown; on?: unknown } | null;
    if (msg?.type === PICK_MODE_MSG) {
      setPicking(msg.on === true);
      return;
    }
    if (msg?.type !== PREVIEW_MSG) return;

    previewing = true;
    applyTheme(normalizeTheme(msg.theme));
    if (msg.scheme === 'light' || msg.scheme === 'dark') {
      previewScheme = msg.scheme;
      holdScheme();
    }
  });

  // the frame shares localStorage with the editor: Mantine persists every scheme change, and a preview's scheme must
  // never become the admin's own; nor may the frame's cache write replace the editor's
  const setItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function (this: Storage, key: string, value: string) {
    if (previewScheme && key === SCHEME_KEY) return;
    if (previewing && key === CACHE_KEY) return;
    setItem.call(this, key, value);
  };
  // Mantine sets the attribute again when it mounts, when the OS scheme flips on 'auto' and from other tabs
  new MutationObserver(holdScheme).observe(document.documentElement, { attributeFilter: [SCHEME_ATTR] });

  // the panel initialises extensions after its settings request, so the editor waits for this before sending
  window.parent.postMessage({ type: READY_MSG }, window.location.origin);
}
