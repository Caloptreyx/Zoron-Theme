import { alpha, contrastRatio, HEX, hsl, luminance, mix, readable, shades } from './color.ts';
import { GRID_COLUMNS, GRID_MAX_HEIGHT, type GridItem, gridRows, normalizeGrid, settleGrid } from './grid.ts';

/**
 * The saved theme is operator supplied JSON that ends up in a stylesheet served to every visitor (the login page
 * included). normalizeTheme() is the only way in: colours must be hex, numbers are clamped, choices allow listed,
 * URLs checked by SAFE_URL, unknown fields dropped. Nothing reaches buildCss() or the html attributes without it.
 */

export const FONTS = ['geist', 'inter', 'jakarta', 'space', 'outfit', 'system', 'panel'] as const;
export type Font = (typeof FONTS)[number];
export const MONO_FONTS = ['geistMono', 'jetbrains', 'system', 'panel'] as const;
export type MonoFont = (typeof MONO_FONTS)[number];
/** The ambient layer behind everything: drifting colour fields, a single glow, a four corner mesh, or none. */
export const BACKDROPS = ['aurora', 'spotlight', 'mesh', 'solid'] as const;
export type Backdrop = (typeof BACKDROPS)[number];
/** A faint texture over the backdrop. */
export const PATTERNS = ['none', 'grid', 'dots', 'noise'] as const;
export type Pattern = (typeof PATTERNS)[number];
/** Cards: translucent and blurred, opaque, or see-through with a stronger outline. */
export const SURFACES = ['glass', 'solid', 'outline'] as const;
export type Surface = (typeof SURFACES)[number];
export const SHADOWS = ['none', 'soft', 'deep'] as const;
export type Shadow = (typeof SHADOWS)[number];
/**
 * Navigation: Zoron's own layouts (elements/shell): the icon rail and context panel, one labelled sidebar, an icon only
 * dock, or a top bar (`topNavStyle`); or core's sidebar floating or flush.
 */
export const SIDEBARS = ['rail', 'sidebar', 'dock', 'top', 'floating', 'docked'] as const;
export type Sidebar = (typeof SIDEBARS)[number];
/** The layouts Zoron draws itself; core's own sidebar draws 'floating' and 'docked'. */
export const ZORON_NAVS = ['rail', 'sidebar', 'dock', 'top'] as const satisfies readonly Sidebar[];
export type ZoronNav = (typeof ZORON_NAVS)[number];
export const isZoronNav = (sidebar: Sidebar): sidebar is ZoronNav =>
  (ZORON_NAVS as readonly Sidebar[]).includes(sidebar);
/**
 * The top bar (`sidebar: 'top'`): one full width bar with the page links in it; a floating bar with the links centred;
 * a slim bar of areas over a second row of the page links; or the rail of servers beside a bar of the page links.
 */
export const TOP_NAV_STYLES = ['bar', 'centred', 'tabs', 'rail'] as const;
export type TopNavStyle = (typeof TOP_NAV_STYLES)[number];
/**
 * How the side panel (rail) or the sidebar folds: a button, kept per visitor; resting narrow and opening over the page
 * under the pointer or keyboard focus; or never.
 */
export const NAV_COLLAPSES = ['toggle', 'hover', 'never'] as const;
export type NavCollapse = (typeof NAV_COLLAPSES)[number];
/** Core's labelled sections in the side panel and the sidebar: plain headings, or headings that fold their links. */
export const NAV_GROUPS = ['flat', 'collapsible'] as const;
export type NavGroups = (typeof NAV_GROUPS)[number];
/** The sidebar's order: the page links first, or the servers and groups first. */
export const NAV_ORDERS = ['pages', 'servers'] as const;
export type NavOrder = (typeof NAV_ORDERS)[number];
/** Where the server block (name, state, power) sits in the side panel and the sidebar on a server's pages. */
export const SERVER_BLOCKS = ['top', 'bottom'] as const;
export type ServerBlock = (typeof SERVER_BLOCKS)[number];
/** Zoron's side navigation flush with the window's edge, or a floating card inset from it. */
export const NAV_FRAMES = ['flush', 'floating'] as const;
export type NavFrame = (typeof NAV_FRAMES)[number];
export const BUTTON_STYLES = ['gradient', 'solid', 'soft', 'outline'] as const;
export type ButtonStyle = (typeof BUTTON_STYLES)[number];
/** The current sidebar link: a filled gradient pill, a soft tint with a glow, an edge bar, or a plain tint. */
export const NAV_STYLES = ['pill', 'glow', 'bar', 'subtle'] as const;
export type NavStyle = (typeof NAV_STYLES)[number];
export const DENSITIES = ['compact', 'comfortable', 'spacious'] as const;
export type Density = (typeof DENSITIES)[number];
/**
 * 'subtle' keeps hovers but stops the backdrop drifting and plays every page transition as a short fade; 'none'
 * turns every animation off.
 */
export const MOTIONS = ['full', 'subtle', 'none'] as const;
export type Motion = (typeof MOTIONS)[number];
export const TRANSITIONS = ['rise', 'fade', 'zoom', 'none'] as const;
export type Transition = (typeof TRANSITIONS)[number];

/**
 * The server overview's blocks: live usage, recent activity, how to connect, backups, schedules and addresses, other
 * extensions' cards (core's console `statCards` and `statBlocks` slots; left out while none are installed), the
 * console's newest lines, the quick commands as buttons, and the site's own notes.
 */
export const OVERVIEW_SECTIONS = [
  'usage',
  'activity',
  'connect',
  'glance',
  'extensions',
  'console',
  'commands',
  'notes',
] as const;
export type OverviewSection = (typeof OVERVIEW_SECTIONS)[number];
/**
 * The five blocks the overview had before the console, commands and notes blocks: the default grid and a theme saved
 * before the grid lay these out, so neither changes; the newer blocks join only from Studio.
 */
export const CLASSIC_OVERVIEW_BLOCKS = [
  'usage',
  'activity',
  'connect',
  'glance',
  'extensions',
] as const satisfies readonly OverviewSection[];
/** A block on the overview's snap grid (lib/grid.ts). */
export type OverviewItem = GridItem<OverviewSection>;
/**
 * Ready made overview grids (`overviewTemplate()`), which Studio offers to start from and which themes saved before
 * the grid had as `overviewLayout`: activity beside a column of the connect and glance cards (usage across the
 * top), one block a row, or usage and activity across with the connect and glance cards side by side; then two built
 * around the console block: 'focus' (usage across, the console wide beside a column of the rest) and 'dashboard'
 * (two blocks a row).
 */
export const OVERVIEW_TEMPLATES = ['split', 'stacked', 'wide', 'focus', 'dashboard'] as const;
export type OverviewTemplate = (typeof OVERVIEW_TEMPLATES)[number];
/** The usage figures: a bar against the limit, a sparkline of the last minute, the figures alone, or a ring meter. */
export const OVERVIEW_USAGE = ['bars', 'graphs', 'numbers', 'rings'] as const;
export type OverviewUsage = (typeof OVERVIEW_USAGE)[number];
/**
 * The overview's head: the name on the page, a tinted band with the server's tile, one slim line, or a tall header
 * over the site's image (`overviewHeroImage`) or an accent gradient.
 */
export const OVERVIEW_HEADERS = ['plain', 'banner', 'compact', 'hero'] as const;
export type OverviewHeader = (typeof OVERVIEW_HEADERS)[number];
/** How many activity entries the overview may list; one page of core's activity holds 25. */
export const MIN_OVERVIEW_ACTIVITY = 3;
export const MAX_OVERVIEW_ACTIVITY = 20;

/**
 * The servers page: a grid of cards, a denser grid of small cards, one row per server, a dense table with sortable
 * columns and live usage, large cards with live resource bars, square launcher tiles, or a board of columns by state.
 */
export const HOME_LAYOUTS = ['cards', 'compact', 'list', 'table', 'detailed', 'tiles', 'board'] as const;
export type HomeLayout = (typeof HOME_LAYOUTS)[number];
/** What the servers page's sections (`homeGroups`) follow: the server groups (the rail's folders), the node, the game. */
export const HOME_GROUP_BY = ['folder', 'node', 'game'] as const;
export type HomeGroupBy = (typeof HOME_GROUP_BY)[number];

/**
 * The console's colours: derived from the theme, core's own (no override), or a named scheme. Named schemes keep
 * their own background in either mode, as a terminal usually does.
 */
export const TERMINAL_SCHEMES = [
  'theme',
  'panel',
  'oneDark',
  'dracula',
  'nord',
  'gruvbox',
  'tokyoNight',
  'catppuccin',
  'solarized',
  'monokai',
  'githubDark',
  'rosePine',
  'everforest',
  'kanagawa',
  'githubLight',
  'solarizedLight',
  'phosphor',
  'amber',
] as const;
export type TerminalScheme = (typeof TERMINAL_SCHEMES)[number];

/** The schemes as Studio and the console's picker list them: matched to the panel, dark, light, retro. */
export const TERMINAL_SCHEME_GROUPS = [
  { id: 'matched', schemes: ['theme', 'panel'] },
  {
    id: 'dark',
    schemes: [
      'oneDark',
      'dracula',
      'nord',
      'gruvbox',
      'tokyoNight',
      'catppuccin',
      'solarized',
      'monokai',
      'githubDark',
      'rosePine',
      'everforest',
      'kanagawa',
    ],
  },
  { id: 'light', schemes: ['githubLight', 'solarizedLight'] },
  { id: 'retro', schemes: ['phosphor', 'amber'] },
] as const satisfies readonly { id: string; schemes: readonly TerminalScheme[] }[];

/**
 * The frame around every console (app.css, on the card holding `.xterm`): core's card, a window with a title bar,
 * none, frosted glass, a CRT (static glow, scanlines, vignette) or a neon accent outline.
 */
export const TERMINAL_SKINS = ['card', 'window', 'flush', 'glass', 'crt', 'neon'] as const;
export type TerminalSkin = (typeof TERMINAL_SKINS)[number];

/** The figures the console's command bar can show; `consoleMetrics` keeps its own order of them. */
export const CONSOLE_METRICS = ['cpu', 'memory', 'disk', 'netIn', 'netOut'] as const;
export type ConsoleMetric = (typeof CONSOLE_METRICS)[number];
/**
 * What the console's bars hold: the server's name, state and uptime; the live figures; core's power controls. Each
 * sits in the bar above the terminal (`consoleBar`), the one under it (`consoleFooter`), or neither (hidden).
 */
export const CONSOLE_BAR_ITEMS = ['identity', 'metrics', 'power'] as const;
export type ConsoleBarItem = (typeof CONSOLE_BAR_ITEMS)[number];
/**
 * Where the quick commands show: as chips just above the prompt or just under the terminal's toolbar, only in the
 * details panel's Commands tab, or nowhere.
 */
export const CONSOLE_CHIPS = ['prompt', 'toolbar', 'panel', 'off'] as const;
export type ConsoleChips = (typeof CONSOLE_CHIPS)[number];
/** The command bar's sparklines: a line over a faint fill, the line alone, thin columns, or none (figures only). */
export const CONSOLE_GRAPHS = ['area', 'line', 'bars', 'none'] as const;
export type ConsoleGraph = (typeof CONSOLE_GRAPHS)[number];
/** Where the console's details panel sits (docked or sliding in from that side), or 'off' for none at all. */
export const CONSOLE_INSPECTORS = ['right', 'left', 'off'] as const;
export type ConsoleInspector = (typeof CONSOLE_INSPECTORS)[number];
/**
 * When the details panel opens for visitors who never toggled it: docked open where it fits beside the terminal
 * (sliding over it, closed, where it doesn't); docked open at every desktop width; or closed until asked for.
 */
export const DETAILS_OPEN = ['wide', 'always', 'asked'] as const;
export type DetailsOpen = (typeof DETAILS_OPEN)[number];
/** Site wide quick commands: at most this many, each at most MAX_SITE_COMMAND characters. */
export const MAX_SITE_COMMANDS = 12;
export const MAX_SITE_COMMAND = 200;

/** The login page's links (a demo login, docs, a Discord): their icons, how many, how long a label may be. */
export const LOGIN_LINK_ICONS = ['link', 'github', 'discord', 'docs', 'status', 'mail'] as const;
export type LoginLinkIcon = (typeof LOGIN_LINK_ICONS)[number];
export const MAX_LOGIN_LINKS = 4;
export const MAX_LOGIN_LINK_LABEL = 48;

/** The rail's context panel: how it starts for a visitor who never toggled it, and its width (224, 256, 296 px). */
export const RAIL_PANEL_DEFAULTS = ['open', 'closed'] as const;
export type RailPanelDefault = (typeof RAIL_PANEL_DEFAULTS)[number];
export const RAIL_PANEL_WIDTHS = ['narrow', 'default', 'wide'] as const;
export type RailPanelWidth = (typeof RAIL_PANEL_WIDTHS)[number];
/** The servers the rail lists: folders and loose servers, folders only, or none. */
export const RAIL_SERVERS = ['all', 'folders', 'none'] as const;
export type RailServers = (typeof RAIL_SERVERS)[number];
/** How many servers in no group the rail lists at most. */
export const MAX_RAIL_SERVER_COUNT = 12;
/** Phones: the top bar's menu opens the drawer, or a bar along the bottom edge (Home, this server, search, Menu). */
export const PHONE_NAVS = ['drawer', 'bar'] as const;
export type PhoneNav = (typeof PHONE_NAVS)[number];

/** Buttons the overview's header may show beside power, in this order; each needs its page's permission. */
export const OVERVIEW_SHORTCUTS = [
  'console',
  'history',
  'files',
  'backups',
  'databases',
  'schedules',
  'settings',
] as const;
export type OverviewShortcut = (typeof OVERVIEW_SHORTCUTS)[number];
/** The overview's console block: how many of the newest lines it shows. */
export const MIN_OVERVIEW_CONSOLE_LINES = 8;
export const MAX_OVERVIEW_CONSOLE_LINES = 20;
/** The overview's notes block: the site's own plain text, line breaks kept. */
export const MAX_OVERVIEW_NOTES = 1000;
/** Every page's tab bar (core's sub navigation): a pill bar, an underline, or one segmented control. */
export const TAB_STYLES = ['pill', 'underline', 'segmented'] as const;
export type TabStyle = (typeof TAB_STYLES)[number];
/** Page content across the whole column, or held to a readable width and centred. */
export const CONTENT_WIDTHS = ['full', 'contained'] as const;
export type ContentWidth = (typeof CONTENT_WIDTHS)[number];
/** Page titles at core's size, or a smaller one that gives the content more room. */
export const PAGE_TITLES = ['large', 'compact'] as const;
export type PageTitle = (typeof PAGE_TITLES)[number];

/**
 * The sign in pages: the form on the backdrop as core lays it out, in a surface card, beside a brand panel, or in a
 * card over a full bleed image.
 */
export const LOGIN_LAYOUTS = ['centred', 'card', 'split', 'image'] as const;
export type LoginLayout = (typeof LOGIN_LAYOUTS)[number];
export const LOGIN_LOGO_SIZES = ['small', 'medium', 'large'] as const;
export type LoginLogoSize = (typeof LOGIN_LOGO_SIZES)[number];
/** The logo above the form, or in the page's top left corner. */
export const LOGIN_LOGO_PLACES = ['form', 'corner'] as const;
export type LoginLogoPlace = (typeof LOGIN_LOGO_PLACES)[number];
/** The link chips under the logo, in a bar along the page's top, or under the form. */
export const LOGIN_LINK_PLACES = ['logo', 'top', 'form'] as const;
export type LoginLinkPlace = (typeof LOGIN_LINK_PLACES)[number];
/** The passkey and OAuth buttons as the theme's buttons, or quiet full width ones with the provider's icon. */
export const LOGIN_BUTTONS = ['theme', 'quiet'] as const;
export type LoginButtons = (typeof LOGIN_BUTTONS)[number];
export const MAX_LOGIN_TITLE = 60;
export const MAX_LOGIN_SUBTITLE = 160;
export const MAX_LOGIN_FOOTER = 200;

/** The default server tile colours: a hue hashed from the name ('hash'), or tones of the accent ('accent'). */
export const TILE_COLORS = ['hash', 'accent', 'even'] as const;
export type TileColors = (typeof TILE_COLORS)[number];
/** The sign in page's display line: core's step title ('core'), or the panel's name set large ('name'). */
export const LOGIN_HEADINGS = ['core', 'name'] as const;
export type LoginHeading = (typeof LOGIN_HEADINGS)[number];
/** Text links: underlined on hover only ('hover'), or a faint line at rest the ink line draws over ('underline'). */
export const LINK_STYLES = ['hover', 'underline'] as const;
export type LinkStyle = (typeof LINK_STYLES)[number];
/** Touch targets under a coarse pointer: 44px for power and primary actions, 40px for chips ('standard'); 44 for all. */
export const TOUCH_SIZES = ['standard', 'large'] as const;
export type TouchSize = (typeof TOUCH_SIZES)[number];
/** The console's figures: label, value and sparkline in a row ('inline'), or the sparkline under the value. */
export const CONSOLE_FIGURE_STYLES = ['inline', 'stacked'] as const;
export type ConsoleFigureStyle = (typeof CONSOLE_FIGURE_STYLES)[number];

export interface LoginLink {
  label: string;
  /** http(s) or root relative, checked by SAFE_URL. */
  url: string;
  icon: LoginLinkIcon;
}

/** The new options' fields, kept together; ZoronTheme extends it. */
export interface ZoronOptions {
  /** The rail's current item takes `navStyle`'s look; off (the default) keeps the gradient pill. */
  railFollowsNav: boolean;
  railPanelDefault: RailPanelDefault;
  railPanelWidth: RailPanelWidth;
  /** Names under the rail's icons, the rail 72px wide. */
  railLabels: boolean;
  railServers: RailServers;
  /** Servers in no group the rail lists, 0 to MAX_RAIL_SERVER_COUNT. */
  railServerCount: number;
  railSearch: boolean;
  railAdmin: boolean;
  /** Site links pinned at the rail's bottom, like `loginLinks`. */
  railLinks: LoginLink[];
  /** A light and dark switch above the rail's avatar. */
  railSchemeToggle: boolean;
  phoneNav: PhoneNav;

  /** http(s) or root relative (SAFE_URL); empty: the hero header shows an accent gradient. */
  overviewHeroImage: string;
  /** The overview header's buttons beside power, in order, each at most once. */
  overviewShortcuts: OverviewShortcut[];
  overviewConsoleLines: number;
  overviewNotes: string;
  tabStyle: TabStyle;
  contentWidth: ContentWidth;
  pageTitle: PageTitle;
  /** A strip with the server's name, state, address, uptime and power above every server sub page. */
  serverStrip: boolean;

  loginLayout: LoginLayout;
  /** The sign in pages' own image (SAFE_URL), and an optional one for light mode; empty for none. */
  loginImage: string;
  loginImageLight: string;
  /** Percent of the page colour veiling the sign in image. */
  loginDim: number;
  loginLogoSize: LoginLogoSize;
  loginLogoPlace: LoginLogoPlace;
  /** Plain text over the form; empty shows none. */
  loginTitle: string;
  loginSubtitle: string;
  /** Plain text under the form; empty shows none. */
  loginFooter: string;
  loginLinksPlace: LoginLinkPlace;
  loginButtons: LoginButtons;

  /** Real full colour logos on tiles of runtime eggs (Node.js, Python, Java…) that otherwise get a generic glyph. */
  tileLogos: boolean;
  tileColors: TileColors;
  loginHeading: LoginHeading;
  linkStyle: LinkStyle;
  touchSize: TouchSize;
  /** A "Reduce motion" switch in the rail, kept per visitor (this browser). */
  railMotionToggle: boolean;
  consoleFigureStyle: ConsoleFigureStyle;

  /** The top bar's design while `sidebar` is 'top'. */
  topNavStyle: TopNavStyle;
  navCollapse: NavCollapse;
  navGroups: NavGroups;
  navOrder: NavOrder;
  serverBlock: ServerBlock;
  navFrame: NavFrame;
  /** What the servers page's sections follow while `homeGroups` is on. */
  homeGroupBy: HomeGroupBy;
}

export interface ZoronTheme extends ZoronOptions {
  accent: string;
  /** The gradient's second stop and the backdrop's second colour. */
  accent2: string;
  background: string;
  surface: string;
  text: string;
  /** Empty keeps core's status colours. */
  success: string;
  warning: string;
  danger: string;
  /** Empty derives light mode from the dark colours. */
  lightBackground: string;
  lightSurface: string;
  lightText: string;
  /** Light mode's accent (fills, links, rings); empty uses `accent`, read to fit the light page. */
  lightAccent: string;

  backdrop: Backdrop;
  backdropIntensity: number;
  backdropAnimate: boolean;
  pattern: Pattern;
  patternOpacity: number;
  /** http(s) or root relative, checked by SAFE_URL; empty for none. */
  backgroundImage: string;
  backgroundDim: number;

  surfaceStyle: Surface;
  surfaceOpacity: number;
  blur: number;
  borderStrength: number;
  shadow: Shadow;
  radius: number;
  controlRadius: number;

  sidebar: Sidebar;
  density: Density;
  /** Percent of the browser's base font size; everything sized in rem follows. */
  uiScale: number;

  buttonStyle: ButtonStyle;
  navStyle: NavStyle;
  glow: number;

  font: Font;
  headingFont: Font;
  monoFont: MonoFont;
  headingWeight: number;
  gradientTitles: boolean;

  motion: Motion;
  pageTransition: Transition;
  hoverLift: boolean;
  /** A greeting with the user's name above the servers list. */
  greeting: boolean;
  /** Zoron's servers page (elements/home): filters, sorts and power controls in place of core's list. */
  homePage: boolean;
  /** How the servers page lays its servers out, unless the visitor picked their own (`homeLayoutChoice`). */
  homeLayout: HomeLayout;
  /** Whether the servers page shows a section per server group (the rail's folders), ungrouped servers last. */
  homeGroups: boolean;
  /** A switch on the servers page lets each visitor pick their own layout, kept in their browser. */
  homeLayoutChoice: boolean;
  /**
   * Server tiles show a glyph for the game their egg runs (lib/tiles.ts, `gameGlyph()`), initials for an egg it does
   * not know; a tile the user customized keeps their look.
   */
  tileGlyphs: boolean;
  /** Zoron's server overview (elements/server) as the page a server opens on; the console moves to `/terminal`. */
  serverOverview: boolean;
  /**
   * The overview's blocks on its snap grid (lib/grid.ts), settled: no overlaps, no empty rows. A block not on it is
   * hidden; each also needs its permission.
   */
  overviewGrid: OverviewItem[];
  overviewUsage: OverviewUsage;
  /** How many recent activity entries the overview lists, MIN_OVERVIEW_ACTIVITY to MAX_OVERVIEW_ACTIVITY. */
  overviewActivityCount: number;
  overviewHeader: OverviewHeader;
  /** Whether the overview shows the server's description under its name. */
  overviewDescription: boolean;
  /** Whether other extensions' cards are on the overview; kept in step with `overviewGrid` holding 'extensions'. */
  overviewExtensions: boolean;
  /** Zoron's console page (elements/console): a full height terminal, live readouts, a details panel. */
  consolePage: boolean;
  terminalScheme: TerminalScheme;
  terminalSkin: TerminalSkin;
  /** Line height in percent of the font size. */
  terminalLineHeight: number;
  /** Tints uncoloured console lines that read as errors or warnings (lib/terminal.ts). */
  consoleHighlight: boolean;
  /**
   * A button in the terminal's header lets each visitor pick their own scheme and frame, kept in their browser
   * (lib/terminal.ts, lib/store.ts).
   */
  terminalUserChoice: boolean;
  /** The figures the console's command bar shows, in this order; none hides the telemetry. */
  consoleMetrics: ConsoleMetric[];
  /** How the command bar draws each figure's last minute. */
  consoleGraphs: ConsoleGraph;
  consoleInspector: ConsoleInspector;
  /** The bar above the terminal: its items in order. The inspector toggle ends it. */
  consoleBar: ConsoleBarItem[];
  /** A bar under the terminal: its items in order, none in `consoleBar`; empty for no such bar. */
  consoleFooter: ConsoleBarItem[];
  consoleChips: ConsoleChips;
  /** When the details panel (`consoleInspector`) opens for visitors who never toggled it (`zoron:console-panel`). */
  consoleDetailsOpen: DetailsOpen;
  /** The spacing of the console's command bar, toolbar, chip row and prompt. */
  consoleDensity: Density;
  /** Quick commands the admins set for everyone who may use the console, shown before each visitor's own. */
  consoleCommands: string[];
  /** Links shown as chips above the form on every sign in page (the login, the password reset). */
  loginLinks: LoginLink[];
  /**
   * Zoron's layout for the panel's emails (backend/src/mail.rs). Off by default: the panel sends its own. Turning it
   * off restores every template Zoron wrote and nobody edited since.
   */
  emailTemplates: boolean;
  /** While the templates are on: the emails' colours and radii follow the saved theme. */
  emailSync: boolean;
  emailLogo: string;
  emailFooter: string;
  /** Looks the admins saved in Studio, applied like the built in presets. */
  customPresets: CustomPreset[];
}

export interface CustomPreset {
  name: string;
  look: PresetLook;
}

/**
 * What a preset sets: the whole look, light mode included. Density, scale, the code font, motion and the content
 * fields (greeting, servers page, background image) stay the draft's, since they are about the site, not the style;
 * so do the status colours, unless a preset sets its own (Walnut and Signal keep theirs apart from their accent).
 */
export type PresetLook = Pick<
  ZoronTheme,
  | 'accent'
  | 'accent2'
  | 'background'
  | 'surface'
  | 'text'
  | 'lightBackground'
  | 'lightSurface'
  | 'lightText'
  | 'lightAccent'
  | 'backdrop'
  | 'backdropIntensity'
  | 'backdropAnimate'
  | 'pattern'
  | 'patternOpacity'
  | 'surfaceStyle'
  | 'surfaceOpacity'
  | 'blur'
  | 'borderStrength'
  | 'shadow'
  | 'radius'
  | 'controlRadius'
  | 'sidebar'
  | 'buttonStyle'
  | 'navStyle'
  | 'glow'
  | 'font'
  | 'headingFont'
  | 'headingWeight'
  | 'gradientTitles'
  | 'pageTransition'
> &
  Partial<Pick<ZoronTheme, 'success' | 'warning' | 'danger'>>;

/** A look whose light mode is derived from its dark colours (every preset before Steel). */
type DerivedLook = Omit<PresetLook, 'lightBackground' | 'lightSurface' | 'lightText' | 'lightAccent'>;
const DERIVED_LIGHT = { lightBackground: '', lightSurface: '', lightText: '', lightAccent: '' };

/**
 * The default look before 1.0.11 and a preset since: a cool off-black base, one desaturated accent (accent2 only a
 * lighter step of it, so the "gradient" stays a single hue), solid surfaces, a faint spotlight and grain, no glow,
 * Geist. Themes saved before 1.0.11 fall back to it for any look field they lack (normalizeTheme()).
 */
const CARBON: PresetLook = {
  accent: '#7c9fe0',
  accent2: '#93b1e9',
  background: '#0c0d10',
  surface: '#15171b',
  text: '#e6e8ec',
  ...DERIVED_LIGHT,
  backdrop: 'spotlight',
  backdropIntensity: 22,
  backdropAnimate: false,
  pattern: 'noise',
  patternOpacity: 30,
  surfaceStyle: 'solid',
  surfaceOpacity: 100,
  blur: 0,
  borderStrength: 40,
  shadow: 'soft',
  radius: 14,
  controlRadius: 9,
  sidebar: 'rail',
  buttonStyle: 'solid',
  navStyle: 'bar',
  glow: 0,
  font: 'geist',
  headingFont: 'geist',
  headingWeight: 600,
  gradientTitles: false,
  pageTransition: 'fade',
};

/**
 * The default look since 1.0.11: near neutral graphite one tone apart, a steel blue (OKLCH h250) that only marks what
 * acts (the primary fill, focus, links, the current bar), flat solid surfaces, no backdrop or grain, Geist; a neutral
 * light mode with its own deeper blue that reads as a fill and as link text.
 */
const STEEL: PresetLook = {
  accent: '#61a3e6',
  accent2: '#8bbcef',
  background: '#0d0e10',
  surface: '#161718',
  text: '#e6e8ea',
  lightBackground: '#f3f4f6',
  lightSurface: '#ffffff',
  lightText: '#17181a',
  lightAccent: '#116bb5',
  backdrop: 'solid',
  backdropIntensity: 0,
  backdropAnimate: false,
  pattern: 'none',
  patternOpacity: 0,
  surfaceStyle: 'solid',
  surfaceOpacity: 100,
  blur: 0,
  borderStrength: 55,
  shadow: 'soft',
  radius: 12,
  controlRadius: 8,
  sidebar: 'rail',
  buttonStyle: 'solid',
  navStyle: 'bar',
  glow: 0,
  font: 'geist',
  headingFont: 'geist',
  headingWeight: 600,
  gradientTitles: false,
  pageTransition: 'fade',
};

const AURORA: DerivedLook = {
  accent: '#7c5cff',
  accent2: '#22d3ee',
  background: '#09090f',
  surface: '#12121c',
  text: '#e9e9f2',
  backdrop: 'aurora',
  backdropIntensity: 60,
  backdropAnimate: true,
  pattern: 'grid',
  patternOpacity: 35,
  surfaceStyle: 'glass',
  surfaceOpacity: 72,
  blur: 18,
  borderStrength: 45,
  shadow: 'soft',
  radius: 16,
  controlRadius: 10,
  sidebar: 'rail',
  buttonStyle: 'gradient',
  navStyle: 'pill',
  glow: 55,
  font: 'inter',
  headingFont: 'inter',
  headingWeight: 650,
  gradientTitles: false,
  pageTransition: 'rise',
};

export const DEFAULT_THEME: ZoronTheme = {
  ...STEEL,
  success: '',
  warning: '',
  danger: '',
  backgroundImage: '',
  backgroundDim: 70,
  density: 'comfortable',
  uiScale: 100,
  monoFont: 'geistMono',
  motion: 'full',
  hoverLift: true,
  greeting: true,
  homePage: true,
  homeLayout: 'cards',
  homeGroups: false,
  homeLayoutChoice: true,
  tileGlyphs: true,
  serverOverview: true,
  overviewGrid: overviewTemplate(CLASSIC_OVERVIEW_BLOCKS, 'split'),
  overviewUsage: 'bars',
  overviewActivityCount: 8,
  overviewHeader: 'plain',
  overviewDescription: true,
  overviewExtensions: true,
  consolePage: true,
  terminalScheme: 'theme',
  terminalSkin: 'card',
  terminalLineHeight: 120,
  consoleHighlight: true,
  terminalUserChoice: true,
  consoleMetrics: [...CONSOLE_METRICS],
  consoleGraphs: 'area',
  consoleInspector: 'right',
  consoleBar: [...CONSOLE_BAR_ITEMS],
  consoleFooter: [],
  consoleChips: 'prompt',
  consoleDetailsOpen: 'wide',
  consoleDensity: 'comfortable',
  consoleCommands: [],
  loginLinks: [],
  emailTemplates: false,
  emailSync: true,
  emailLogo: '',
  emailFooter: '',
  customPresets: [],
  railFollowsNav: true,
  railPanelDefault: 'open',
  railPanelWidth: 'default',
  railLabels: false,
  railServers: 'all',
  railServerCount: 8,
  railSearch: true,
  railAdmin: true,
  railLinks: [],
  railSchemeToggle: false,
  phoneNav: 'drawer',
  overviewHeroImage: '',
  overviewShortcuts: ['console', 'history'],
  overviewConsoleLines: 12,
  overviewNotes: '',
  tabStyle: 'pill',
  contentWidth: 'full',
  pageTitle: 'large',
  serverStrip: false,
  loginLayout: 'centred',
  loginImage: '',
  loginImageLight: '',
  loginDim: 55,
  loginLogoSize: 'medium',
  loginLogoPlace: 'form',
  loginTitle: '',
  loginSubtitle: '',
  loginFooter: '',
  loginLinksPlace: 'logo',
  loginButtons: 'theme',
  tileLogos: false,
  tileColors: 'even',
  loginHeading: 'name',
  linkStyle: 'underline',
  touchSize: 'standard',
  railMotionToggle: false,
  consoleFigureStyle: 'inline',
  topNavStyle: 'bar',
  navCollapse: 'toggle',
  navGroups: 'flat',
  navOrder: 'pages',
  serverBlock: 'top',
  navFrame: 'flush',
  homeGroupBy: 'folder',
};

/**
 * The defaults every look field and 1.0.11 option had before Steel. A stored theme was saved by Studio (it has an
 * `accent`), so a field it lacks predates that save: it falls back to what the site showed then, never to Steel.
 */
const LEGACY_THEME: ZoronTheme = {
  ...DEFAULT_THEME,
  ...CARBON,
  railFollowsNav: false,
  tileColors: 'hash',
  loginHeading: 'core',
  linkStyle: 'hover',
};

export type PresetId =
  | 'steel'
  | 'carbon'
  | 'aurora'
  | 'nebula'
  | 'lagoon'
  | 'verdant'
  | 'ember'
  | 'graphite'
  | 'mono'
  | 'sandstone'
  | 'walnut'
  | 'signal';

export interface Preset {
  id: PresetId;
  style: 'glass' | 'minimal';
  look: PresetLook;
}

const BUILT_IN: { id: PresetId; style: Preset['style']; look: DerivedLook | PresetLook }[] = [
  { id: 'steel', style: 'minimal', look: STEEL },
  { id: 'carbon', style: 'minimal', look: CARBON },
  { id: 'aurora', style: 'glass', look: AURORA },
  {
    id: 'nebula',
    style: 'glass',
    look: {
      accent: '#ec4899',
      accent2: '#8b5cf6',
      background: '#0c0710',
      surface: '#171019',
      text: '#f4e9f3',
      backdrop: 'aurora',
      backdropIntensity: 70,
      backdropAnimate: true,
      pattern: 'noise',
      patternOpacity: 40,
      surfaceStyle: 'glass',
      surfaceOpacity: 68,
      blur: 22,
      borderStrength: 40,
      shadow: 'deep',
      radius: 20,
      controlRadius: 12,
      sidebar: 'rail',
      buttonStyle: 'gradient',
      navStyle: 'glow',
      glow: 70,
      font: 'jakarta',
      headingFont: 'jakarta',
      headingWeight: 700,
      gradientTitles: true,
      pageTransition: 'zoom',
    },
  },
  {
    id: 'lagoon',
    style: 'glass',
    look: {
      accent: '#06b6d4',
      accent2: '#3b82f6',
      background: '#050d12',
      surface: '#0b1820',
      text: '#e2f3f8',
      backdrop: 'spotlight',
      backdropIntensity: 65,
      backdropAnimate: true,
      pattern: 'dots',
      patternOpacity: 35,
      surfaceStyle: 'glass',
      surfaceOpacity: 74,
      blur: 16,
      borderStrength: 45,
      shadow: 'soft',
      radius: 14,
      controlRadius: 10,
      sidebar: 'rail',
      buttonStyle: 'gradient',
      navStyle: 'pill',
      glow: 50,
      font: 'inter',
      headingFont: 'space',
      headingWeight: 600,
      gradientTitles: false,
      pageTransition: 'rise',
    },
  },
  {
    id: 'verdant',
    style: 'glass',
    look: {
      accent: '#10b981',
      accent2: '#a3e635',
      background: '#060f0b',
      surface: '#0d1a14',
      text: '#e5f4ec',
      backdrop: 'mesh',
      backdropIntensity: 55,
      backdropAnimate: true,
      pattern: 'grid',
      patternOpacity: 30,
      surfaceStyle: 'glass',
      surfaceOpacity: 76,
      blur: 16,
      borderStrength: 45,
      shadow: 'soft',
      radius: 16,
      controlRadius: 10,
      sidebar: 'rail',
      buttonStyle: 'gradient',
      navStyle: 'bar',
      glow: 45,
      font: 'outfit',
      headingFont: 'outfit',
      headingWeight: 600,
      gradientTitles: false,
      pageTransition: 'rise',
    },
  },
  {
    id: 'ember',
    style: 'glass',
    look: {
      accent: '#f97316',
      accent2: '#f43f5e',
      background: '#100907',
      surface: '#1b1210',
      text: '#f8ece6',
      backdrop: 'aurora',
      backdropIntensity: 55,
      backdropAnimate: true,
      pattern: 'noise',
      patternOpacity: 35,
      surfaceStyle: 'glass',
      surfaceOpacity: 74,
      blur: 18,
      borderStrength: 40,
      shadow: 'deep',
      radius: 18,
      controlRadius: 12,
      sidebar: 'rail',
      buttonStyle: 'gradient',
      navStyle: 'glow',
      glow: 60,
      font: 'jakarta',
      headingFont: 'jakarta',
      headingWeight: 700,
      gradientTitles: true,
      pageTransition: 'rise',
    },
  },
  {
    id: 'graphite',
    style: 'minimal',
    look: {
      accent: '#3b82f6',
      accent2: '#0078f0',
      background: '#0b0b0d',
      surface: '#141417',
      text: '#ededf0',
      backdrop: 'solid',
      backdropIntensity: 0,
      backdropAnimate: false,
      pattern: 'none',
      patternOpacity: 0,
      surfaceStyle: 'solid',
      surfaceOpacity: 100,
      blur: 0,
      borderStrength: 55,
      shadow: 'none',
      radius: 10,
      controlRadius: 8,
      sidebar: 'rail',
      buttonStyle: 'solid',
      navStyle: 'subtle',
      glow: 0,
      font: 'inter',
      headingFont: 'inter',
      headingWeight: 600,
      gradientTitles: false,
      pageTransition: 'fade',
    },
  },
  {
    id: 'mono',
    style: 'minimal',
    look: {
      accent: '#fafafa',
      accent2: '#a1a1aa',
      background: '#000000',
      surface: '#0a0a0a',
      text: '#ededed',
      backdrop: 'spotlight',
      backdropIntensity: 18,
      backdropAnimate: false,
      pattern: 'grid',
      patternOpacity: 25,
      surfaceStyle: 'outline',
      surfaceOpacity: 100,
      blur: 0,
      borderStrength: 70,
      shadow: 'none',
      radius: 12,
      controlRadius: 8,
      sidebar: 'rail',
      buttonStyle: 'solid',
      navStyle: 'bar',
      glow: 0,
      font: 'inter',
      headingFont: 'inter',
      headingWeight: 600,
      gradientTitles: false,
      pageTransition: 'fade',
    },
  },
  {
    id: 'sandstone',
    style: 'minimal',
    look: {
      accent: '#e4b363',
      accent2: '#e07a5f',
      background: '#11100d',
      surface: '#1a1814',
      text: '#efe8dc',
      backdrop: 'spotlight',
      backdropIntensity: 30,
      backdropAnimate: false,
      pattern: 'noise',
      patternOpacity: 30,
      surfaceStyle: 'solid',
      surfaceOpacity: 100,
      blur: 0,
      borderStrength: 40,
      shadow: 'soft',
      radius: 14,
      controlRadius: 10,
      sidebar: 'rail',
      buttonStyle: 'soft',
      navStyle: 'subtle',
      glow: 15,
      font: 'jakarta',
      headingFont: 'space',
      headingWeight: 600,
      gradientTitles: false,
      pageTransition: 'rise',
    },
  },
  {
    id: 'walnut',
    style: 'minimal',
    look: {
      accent: '#c9ab8c',
      accent2: '#d9c4a8',
      background: '#13100d',
      surface: '#1d1915',
      text: '#e8e4dd',
      lightBackground: '#f6f2ea',
      lightSurface: '#fdfcf8',
      lightText: '#1f1915',
      lightAccent: '#81593a',
      success: '#5bbd74',
      warning: '#efbd24',
      danger: '#e5564a',
      backdrop: 'solid',
      backdropIntensity: 0,
      backdropAnimate: false,
      pattern: 'noise',
      patternOpacity: 20,
      surfaceStyle: 'solid',
      surfaceOpacity: 100,
      blur: 0,
      borderStrength: 45,
      shadow: 'soft',
      radius: 14,
      controlRadius: 10,
      sidebar: 'rail',
      buttonStyle: 'solid',
      navStyle: 'subtle',
      glow: 0,
      font: 'jakarta',
      headingFont: 'jakarta',
      headingWeight: 600,
      gradientTitles: false,
      pageTransition: 'fade',
    },
  },
  {
    id: 'signal',
    style: 'minimal',
    look: {
      accent: '#dafa9c',
      accent2: '#bce177',
      background: '#0f0f0f',
      surface: '#1a1a1a',
      text: '#f2f2ef',
      lightBackground: '#f4f4f2',
      lightSurface: '#ffffff',
      lightText: '#111111',
      lightAccent: '#4e700d',
      // running moves to jade, away from the lime that marks what acts
      success: '#37ccac',
      warning: '#faab3f',
      danger: '#f4514f',
      backdrop: 'solid',
      backdropIntensity: 0,
      backdropAnimate: false,
      pattern: 'none',
      patternOpacity: 0,
      surfaceStyle: 'solid',
      surfaceOpacity: 100,
      blur: 0,
      borderStrength: 60,
      shadow: 'soft',
      radius: 8,
      controlRadius: 6,
      sidebar: 'rail',
      buttonStyle: 'solid',
      navStyle: 'bar',
      glow: 0,
      font: 'geist',
      headingFont: 'space',
      headingWeight: 600,
      gradientTitles: false,
      pageTransition: 'fade',
    },
  },
];

/** The built in looks; those without a light mode of their own derive it. */
export const PRESETS: Preset[] = BUILT_IN.map(({ id, style, look }) => ({
  id,
  style,
  look: { ...DERIVED_LIGHT, ...look },
}));

// anything that could close the url("...") or the rule it sits in is refused outright; `//host` is protocol
// relative (another origin), not root relative, so a leading `/` must not be followed by another
export const SAFE_URL = /^(https?:\/\/|\/(?!\/))[^\s"'()\\<>;{}]+$/i;
const MAX_URL = 2048;

const color = (v: unknown, fallback: string) => (typeof v === 'string' && HEX.test(v) ? v.toLowerCase() : fallback);
const optionalColor = (v: unknown, fallback: string) => (v === '' ? '' : color(v, fallback));
const choice = <T extends string>(v: unknown, list: readonly T[], fallback: T): T =>
  list.includes(v as T) ? (v as T) : fallback;
const int = (v: unknown, min: number, max: number, fallback: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : fallback;
const flag = (v: unknown, fallback: boolean) => (typeof v === 'boolean' ? v : fallback);
const record = (v: unknown) =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null;

/** The fields a preset sets, in PresetLook's order. */
export const LOOK_KEYS = Object.keys(CARBON) as (keyof PresetLook)[];
export const MAX_CUSTOM_PRESETS = 12;
export const MAX_PRESET_NAME = 32;

/** A name as shown: control characters dropped, trimmed; null when nothing or too much is left. */
export function presetName(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  // oxlint-disable-next-line no-control-regex -- control characters are what it removes
  const name = v.replace(/[\u0000-\u001f\u007f]/g, '').trim();
  return name.length > 0 && name.length <= MAX_PRESET_NAME ? name : null;
}

export const pickLook = (t: ZoronTheme): PresetLook =>
  Object.fromEntries(LOOK_KEYS.map((key) => [key, t[key]])) as PresetLook;

/** The fields a layout preset sets: the navigation and the servers page, never the look. */
export const LAYOUT_KEYS = [
  'sidebar',
  'topNavStyle',
  'navCollapse',
  'navGroups',
  'navOrder',
  'serverBlock',
  'navFrame',
  'railLabels',
  'railPanelWidth',
  'homeLayout',
  'homeGroups',
  'homeGroupBy',
] as const satisfies readonly (keyof ZoronTheme)[];
export type LayoutKey = (typeof LAYOUT_KEYS)[number];
export type LayoutLook = Pick<ZoronTheme, LayoutKey>;

export const LAYOUT_PRESET_IDS = ['classic', 'workspace', 'launcher', 'operations', 'dock'] as const;
export type LayoutPresetId = (typeof LAYOUT_PRESET_IDS)[number];

/** Today's layout: the rail and its side panel over the cards; every other preset starts from it. */
const CLASSIC_LAYOUT: LayoutLook = {
  sidebar: 'rail',
  topNavStyle: 'bar',
  navCollapse: 'toggle',
  navGroups: 'flat',
  navOrder: 'pages',
  serverBlock: 'top',
  navFrame: 'flush',
  railLabels: false,
  railPanelWidth: 'default',
  homeLayout: 'cards',
  homeGroups: false,
  homeGroupBy: 'folder',
};

/**
 * Studio's ready made layouts (the Presets tab's Layouts group), each a whole combination of LAYOUT_KEYS: Classic
 * (today's rail and cards), Workspace (one wide sidebar, servers first, folding sections, a table in sections by
 * folder), Launcher (a top bar with a row of areas over the page links, square tiles), Operations (the rail of servers
 * beside a top bar, a board by state in sections by node) and Dock (an icon dock floating off the edge that opens under
 * the pointer, the server block at its foot, large cards with live usage). Not stored: a layout reads as picked while
 * the theme matches it. Fields a layout does not use keep their defaults, so picking one clears what another left.
 */
const LAYOUT_FIELDS: Record<LayoutPresetId, LayoutLook> = {
  classic: CLASSIC_LAYOUT,
  workspace: {
    ...CLASSIC_LAYOUT,
    sidebar: 'sidebar',
    navGroups: 'collapsible',
    navOrder: 'servers',
    railPanelWidth: 'wide',
    homeLayout: 'table',
    homeGroups: true,
  },
  launcher: { ...CLASSIC_LAYOUT, sidebar: 'top', topNavStyle: 'tabs', homeLayout: 'tiles' },
  operations: {
    ...CLASSIC_LAYOUT,
    sidebar: 'top',
    topNavStyle: 'rail',
    homeLayout: 'board',
    homeGroups: true,
    homeGroupBy: 'node',
  },
  dock: {
    ...CLASSIC_LAYOUT,
    sidebar: 'dock',
    navCollapse: 'hover',
    serverBlock: 'bottom',
    navFrame: 'floating',
    homeLayout: 'detailed',
  },
};

export const LAYOUT_PRESETS: { id: LayoutPresetId; layout: LayoutLook }[] = LAYOUT_PRESET_IDS.map((id) => ({
  id,
  layout: LAYOUT_FIELDS[id],
}));

/** `base` laid out as layout preset `id`; the look and every other option stay. */
export const applyLayoutPreset = (base: ZoronTheme, id: LayoutPresetId): ZoronTheme =>
  normalizeTheme({ ...base, ...LAYOUT_FIELDS[id] }, base);

/** The layout preset `theme` is laid out as, or null for a layout of its own. */
export const layoutPresetOf = (theme: ZoronTheme): LayoutPresetId | null =>
  LAYOUT_PRESET_IDS.find((id) => LAYOUT_KEYS.every((key) => LAYOUT_FIELDS[id][key] === theme[key])) ?? null;

/** A site command as shown and sent: control characters dropped, trimmed; null when nothing or too much is left. */
export function siteCommand(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  // oxlint-disable-next-line no-control-regex -- control characters are what it removes
  const command = v.replace(/[\u0000-\u001f\u007f]/g, '').trim();
  return command.length > 0 && command.length <= MAX_SITE_COMMAND ? command : null;
}

/** Valid site commands only, no repeats, at most MAX_SITE_COMMANDS. */
function siteCommands(v: unknown, fallback: string[]): string[] {
  if (!Array.isArray(v)) return fallback;
  const out: string[] = [];
  for (const item of v) {
    const command = siteCommand(item);
    if (command && !out.includes(command)) out.push(command);
    if (out.length === MAX_SITE_COMMANDS) break;
  }
  return out;
}

/** Links with a label and a SAFE_URL address only, at most MAX_LOGIN_LINKS; an unknown icon becomes 'link'. */
function loginLinks(v: unknown, fallback: LoginLink[]): LoginLink[] {
  if (!Array.isArray(v)) return fallback;
  const out: LoginLink[] = [];
  for (const item of v) {
    const r = record(item);
    // by code points, so a cut never splits an emoji into a lone surrogate
    const label =
      typeof r?.label === 'string'
        ? // oxlint-disable-next-line no-control-regex -- control characters are what it removes
          [...r.label.replace(/[\u0000-\u001f\u007f]/g, '').trim()].slice(0, MAX_LOGIN_LINK_LABEL).join('')
        : '';
    const url = typeof r?.url === 'string' && r.url.length <= MAX_URL && SAFE_URL.test(r.url) ? r.url : '';
    if (label && url) out.push({ label, url, icon: choice(r?.icon, LOGIN_LINK_ICONS, 'link') });
    if (out.length === MAX_LOGIN_LINKS) break;
  }
  return out;
}

/**
 * Plain text an admin wrote for every visitor: control characters dropped (line breaks kept when `lines`), trimmed,
 * cut to `max` code points so a cut never splits an emoji. React renders it as text, never as markup.
 */
export function plainText(v: unknown, max: number, lines = false): string | null {
  if (typeof v !== 'string') return null;
  const kept = lines
    ? // oxlint-disable-next-line no-control-regex -- control characters are what it removes
      v.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '')
    : // oxlint-disable-next-line no-control-regex -- control characters are what it removes
      v.replace(/[\u0000-\u001f\u007f]/g, '');
  return [...kept.trim()].slice(0, max).join('');
}

/** A URL SAFE_URL accepts, at most MAX_URL long; '' clears it; anything else keeps `fallback`. */
function safeUrl(v: unknown, fallback: string): string {
  if (v === '') return '';
  return typeof v === 'string' && v.length <= MAX_URL && SAFE_URL.test(v) ? v : fallback;
}

/** Each allow listed item at most once, in the given order. */
function uniqueChoices<T extends string>(v: unknown, list: readonly T[], fallback: T[]): T[] {
  if (!Array.isArray(v)) return fallback;
  return [...new Set(v)].filter((item): item is T => list.includes(item as T));
}

/** The allow listed figures in `v`, each once, in the order given. */
function consoleMetrics(v: unknown, fallback: ConsoleMetric[]): ConsoleMetric[] {
  if (!Array.isArray(v)) return fallback;
  return [...new Set(v)].filter((item): item is ConsoleMetric => CONSOLE_METRICS.includes(item));
}

/**
 * The bars' items: allow listed, each once, in the order given, and none in both bars: a bar given wins over one
 * taken from the fallback, and the top bar over the bottom one when both are given. With no figures picked the
 * figures are in neither, so an empty pick and a hidden piece are the same thing.
 */
function consoleBars(
  r: Record<string, unknown>,
  d: ZoronTheme,
  metrics: readonly ConsoleMetric[],
): Pick<ZoronTheme, 'consoleBar' | 'consoleFooter'> {
  const none: ConsoleBarItem[] = metrics.length === 0 ? ['metrics'] : [];
  const items = (v: unknown, taken: readonly ConsoleBarItem[]) =>
    [...new Set(Array.isArray(v) ? v : [])].filter(
      (item): item is ConsoleBarItem =>
        CONSOLE_BAR_ITEMS.includes(item) && !taken.includes(item) && !none.includes(item),
    );
  if (!Array.isArray(r.consoleBar) && Array.isArray(r.consoleFooter)) {
    const consoleFooter = items(r.consoleFooter, []);
    return { consoleBar: items(d.consoleBar, consoleFooter), consoleFooter };
  }
  const consoleBar = items(Array.isArray(r.consoleBar) ? r.consoleBar : d.consoleBar, []);
  return {
    consoleBar,
    consoleFooter: items(Array.isArray(r.consoleFooter) ? r.consoleFooter : d.consoleFooter, consoleBar),
  };
}

/**
 * Where the quick commands show. Themes saved before 'panel' had a `consoleQuickCommands` switch: off is 'off', and
 * on with the chips off (which then meant the Commands tab only) is 'panel'. 'panel' needs the details panel;
 * without one it is 'off', as nothing showed them there before either.
 */
function consoleChips(r: Record<string, unknown>, d: ZoronTheme, inspector: ConsoleInspector): ConsoleChips {
  let chips = choice(r.consoleChips, CONSOLE_CHIPS, d.consoleChips);
  if (r.consoleQuickCommands === false) chips = 'off';
  else if (r.consoleQuickCommands === true && chips === 'off') chips = 'panel';
  return chips === 'panel' && inspector === 'off' ? 'off' : chips;
}

/**
 * Studio's ready made console layouts: Workspace (the default: name, figures and power on top, details docked
 * right), Mirrored (details left), Focus (figures in a bar under the terminal, details only when asked) and Minimal
 * (name and power only, the commands under the toolbar, details only when asked). A tile writes these fields; it is
 * not stored, and reads as picked while the theme matches it.
 */
export const CONSOLE_LAYOUTS = ['workspace', 'mirrored', 'focus', 'minimal'] as const;
export type ConsoleLayout = (typeof CONSOLE_LAYOUTS)[number];
type ConsoleLayoutFields = Pick<
  ZoronTheme,
  'consoleBar' | 'consoleFooter' | 'consoleInspector' | 'consoleChips' | 'consoleDetailsOpen'
>;
const CONSOLE_LAYOUT_FIELDS: Record<ConsoleLayout, ConsoleLayoutFields> = {
  workspace: {
    consoleBar: ['identity', 'metrics', 'power'],
    consoleFooter: [],
    consoleInspector: 'right',
    consoleChips: 'prompt',
    consoleDetailsOpen: 'wide',
  },
  mirrored: {
    consoleBar: ['identity', 'metrics', 'power'],
    consoleFooter: [],
    consoleInspector: 'left',
    consoleChips: 'prompt',
    consoleDetailsOpen: 'wide',
  },
  focus: {
    consoleBar: ['identity', 'power'],
    consoleFooter: ['metrics'],
    consoleInspector: 'right',
    consoleChips: 'prompt',
    consoleDetailsOpen: 'asked',
  },
  minimal: {
    consoleBar: ['identity', 'power'],
    consoleFooter: [],
    consoleInspector: 'right',
    consoleChips: 'toolbar',
    consoleDetailsOpen: 'asked',
  },
};

/** The fields `layout` sets on `theme`, with every figure when it places the figures and none are picked. */
export function consoleLayoutPatch(theme: ZoronTheme, layout: ConsoleLayout): Partial<ZoronTheme> {
  const fields = CONSOLE_LAYOUT_FIELDS[layout];
  const patch = { ...fields, consoleBar: [...fields.consoleBar], consoleFooter: [...fields.consoleFooter] };
  const figures = [...fields.consoleBar, ...fields.consoleFooter].includes('metrics');
  return figures && theme.consoleMetrics.length === 0 ? { ...patch, consoleMetrics: [...CONSOLE_METRICS] } : patch;
}

/** The layout `theme` is laid out as, or null for one of its own (Studio's "Custom"). */
export function consoleLayoutOf(theme: ZoronTheme): ConsoleLayout | null {
  const same = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x, i) => x === b[i]);
  return (
    CONSOLE_LAYOUTS.find((layout) => {
      const fields = CONSOLE_LAYOUT_FIELDS[layout];
      return (
        same(fields.consoleBar, theme.consoleBar) &&
        same(fields.consoleFooter, theme.consoleFooter) &&
        fields.consoleInspector === theme.consoleInspector &&
        fields.consoleChips === theme.consoleChips &&
        fields.consoleDetailsOpen === theme.consoleDetailsOpen
      );
    }) ?? null
  );
}

/**
 * `blocks` (the shown ones, in order) laid on the grid as `template` lays them. 'split' gives usage a row and sets
 * activity, as tall as the blocks listed next to it (at most GRID_MAX_HEIGHT rows), beside a narrower column of them,
 * on the side it was listed; 'stacked' is one block a row; 'wide' gives usage and activity rows and sets neighbouring
 * cards side by side at equal widths. 'focus' and 'dashboard' are built around the console block and lay it out even
 * when `blocks` lacks it, under usage across the top (likewise added): 'focus' sets the console 8 columns wide beside
 * a column of the rest (the quick commands first, added too), 'dashboard' sets the console and the rest two a row.
 * Other extensions' cards always take a row of their own.
 */
export function overviewTemplate(blocks: readonly OverviewSection[], template: OverviewTemplate): OverviewItem[] {
  const items: OverviewItem[] = [];
  let y = 0;
  const row = (block: OverviewSection, x = 0, w = GRID_COLUMNS, h = 1) => items.push({ block, x, y, w, h });
  // side by side at equal widths in as few rows as hold them, at most four a row (each GRID_MIN_WIDTH wide then)
  const shared = (side: readonly OverviewSection[]) => {
    const rows = Math.ceil(side.length / 4);
    for (let r = 0, i = 0; r < rows; r++, y++) {
      const count = Math.ceil((side.length - i) / (rows - r));
      const w = GRID_COLUMNS / count;
      for (let k = 0; k < count; k++) row(side[i + k], k * w, w);
      i += count;
    }
  };
  if (template === 'stacked') {
    for (const block of blocks) {
      row(block);
      y++;
    }
    return items;
  }
  if (template === 'focus' || template === 'dashboard') {
    const rest = blocks.filter((block) => block !== 'usage' && block !== 'console' && block !== 'extensions');
    row('usage');
    y++;
    if (template === 'focus') {
      const side: OverviewSection[] = rest.includes('commands') ? rest : ['commands', ...rest];
      const beside = side.slice(0, GRID_MAX_HEIGHT);
      const MAIN = 8;
      row('console', 0, MAIN, beside.length);
      beside.forEach((block, i) => items.push({ block, x: MAIN, y: y + i, w: GRID_COLUMNS - MAIN, h: 1 }));
      y += beside.length;
      shared(side.slice(GRID_MAX_HEIGHT));
    } else {
      const pairs: OverviewSection[] = ['console', ...rest];
      for (let i = 0; i < pairs.length; i += 2) shared(pairs.slice(i, i + 2));
    }
    if (blocks.includes('extensions')) row('extensions');
    return settleGrid(items);
  }
  // the main column takes 7 of the 12 columns, near the 3 to 2 the overview had before its grid
  const MAIN = 7;
  let run: OverviewSection[] = [];
  const flush = () => {
    const side = run.filter((block) => block !== 'activity');
    if (template === 'wide') {
      shared(side);
    } else if (side.length === run.length || side.length === 0) {
      for (const block of run) {
        row(block);
        y++;
      }
    } else {
      const mainFirst = run[0] === 'activity';
      row('activity', mainFirst ? 0 : GRID_COLUMNS - MAIN, MAIN, Math.min(side.length, GRID_MAX_HEIGHT));
      side.forEach((block, i) => {
        items.push({ block, x: mainFirst ? MAIN : 0, y: y + i, w: GRID_COLUMNS - MAIN, h: 1 });
      });
      y += side.length;
    }
    run = [];
  };
  for (const block of blocks) {
    if (block === 'usage' || block === 'extensions' || (template === 'wide' && block === 'activity')) {
      flush();
      row(block);
      y++;
    } else {
      run.push(block);
    }
  }
  flush();
  return settleGrid(items);
}

/**
 * The saved grid; a theme saved before the grid had `overviewSections` (the shown blocks in order, of the classic
 * five) and `overviewLayout` (a template), which become the grid they drew. `extensions` (`overviewExtensions`)
 * decides the extensions block, so a grid saved before it existed gets it at the bottom.
 */
function overviewGrid(r: Record<string, unknown>, fallback: OverviewItem[], extensions: boolean): OverviewItem[] {
  let grid = normalizeGrid(r.overviewGrid, OVERVIEW_SECTIONS);
  if (!grid && (Array.isArray(r.overviewSections) || r.overviewLayout !== undefined)) {
    const classic: readonly OverviewSection[] = CLASSIC_OVERVIEW_BLOCKS;
    const blocks = Array.isArray(r.overviewSections)
      ? [...new Set(r.overviewSections)].filter((block): block is OverviewSection => classic.includes(block))
      : [...classic];
    grid = overviewTemplate(blocks, choice(r.overviewLayout, ['split', 'stacked', 'wide'] as const, 'split'));
  }
  grid ??= fallback;
  const has = grid.some((item) => item.block === 'extensions');
  if (extensions && !has) {
    return settleGrid([...grid, { block: 'extensions', x: 0, y: gridRows(grid), w: GRID_COLUMNS, h: 1 }]);
  }
  return extensions || !has ? grid : settleGrid(grid.filter((item) => item.block !== 'extensions'));
}

/** At most MAX_CUSTOM_PRESETS entries with a valid, unique name; each look normalized like a theme. */
function customPresets(v: unknown, fallback: CustomPreset[]): CustomPreset[] {
  if (!Array.isArray(v)) return fallback;
  const out: CustomPreset[] = [];
  for (const item of v) {
    const entry = record(item);
    const name = presetName(entry?.name);
    const look = record(entry?.look);
    if (!name || !look || out.some((p) => p.name === name)) continue;
    // a look never carries presets of its own, so this does not recurse
    out.push({ name, look: pickLook(normalizeTheme({ ...look, customPresets: [] })) });
    if (out.length === MAX_CUSTOM_PRESETS) break;
  }
  return out;
}

export function normalizeTheme(raw: unknown, fallback: ZoronTheme = DEFAULT_THEME): ZoronTheme {
  const r = record(raw) ?? {};
  // a stored theme Studio saved (every one has an accent) keeps the look it had for any field it lacks
  const d = fallback === DEFAULT_THEME && r.accent !== undefined ? LEGACY_THEME : fallback;
  const image = r.backgroundImage;
  const overviewExtensions = flag(r.overviewExtensions, d.overviewExtensions);
  const metrics = consoleMetrics(r.consoleMetrics, d.consoleMetrics);
  const inspector = choice(r.consoleInspector, CONSOLE_INSPECTORS, d.consoleInspector);

  return {
    accent: color(r.accent, d.accent),
    accent2: color(r.accent2, d.accent2),
    background: color(r.background, d.background),
    surface: color(r.surface, d.surface),
    text: color(r.text, d.text),
    success: optionalColor(r.success, d.success),
    warning: optionalColor(r.warning, d.warning),
    danger: optionalColor(r.danger, d.danger),
    lightBackground: optionalColor(r.lightBackground, d.lightBackground),
    lightSurface: optionalColor(r.lightSurface, d.lightSurface),
    lightText: optionalColor(r.lightText, d.lightText),
    lightAccent: optionalColor(r.lightAccent, d.lightAccent),

    backdrop: choice(r.backdrop, BACKDROPS, d.backdrop),
    backdropIntensity: int(r.backdropIntensity, 0, 100, d.backdropIntensity),
    backdropAnimate: flag(r.backdropAnimate, d.backdropAnimate),
    pattern: choice(r.pattern, PATTERNS, d.pattern),
    patternOpacity: int(r.patternOpacity, 0, 100, d.patternOpacity),
    backgroundImage:
      image === ''
        ? ''
        : typeof image === 'string' && image.length <= MAX_URL && SAFE_URL.test(image)
          ? image
          : d.backgroundImage,
    backgroundDim: int(r.backgroundDim, 0, 95, d.backgroundDim),

    surfaceStyle: choice(r.surfaceStyle, SURFACES, d.surfaceStyle),
    surfaceOpacity: int(r.surfaceOpacity, 30, 100, d.surfaceOpacity),
    blur: int(r.blur, 0, 40, d.blur),
    borderStrength: int(r.borderStrength, 0, 100, d.borderStrength),
    shadow: choice(r.shadow, SHADOWS, d.shadow),
    radius: int(r.radius, 0, 32, d.radius),
    controlRadius: int(r.controlRadius, 0, 24, d.controlRadius),

    sidebar: choice(r.sidebar, SIDEBARS, d.sidebar),
    density: choice(r.density, DENSITIES, d.density),
    uiScale: int(r.uiScale, 85, 115, d.uiScale),

    buttonStyle: choice(r.buttonStyle, BUTTON_STYLES, d.buttonStyle),
    navStyle: choice(r.navStyle, NAV_STYLES, d.navStyle),
    glow: int(r.glow, 0, 100, d.glow),

    font: choice(r.font, FONTS, d.font),
    headingFont: choice(r.headingFont, FONTS, d.headingFont),
    monoFont: choice(r.monoFont, MONO_FONTS, d.monoFont),
    headingWeight: int(r.headingWeight, 400, 800, d.headingWeight),
    gradientTitles: flag(r.gradientTitles, d.gradientTitles),

    motion: choice(r.motion, MOTIONS, d.motion),
    pageTransition: choice(r.pageTransition, TRANSITIONS, d.pageTransition),
    hoverLift: flag(r.hoverLift, d.hoverLift),
    greeting: flag(r.greeting, d.greeting),
    homePage: flag(r.homePage, d.homePage),
    homeLayout: choice(r.homeLayout, HOME_LAYOUTS, d.homeLayout),
    homeGroups: flag(r.homeGroups, d.homeGroups),
    homeLayoutChoice: flag(r.homeLayoutChoice, d.homeLayoutChoice),
    // a theme saved before the switch (every saved theme has an accent) keeps the initials it showed
    tileGlyphs: flag(r.tileGlyphs, r.accent === undefined ? d.tileGlyphs : false),
    serverOverview: flag(r.serverOverview, d.serverOverview),
    overviewGrid: overviewGrid(r, d.overviewGrid, overviewExtensions),
    overviewUsage: choice(r.overviewUsage, OVERVIEW_USAGE, d.overviewUsage),
    overviewActivityCount: int(
      r.overviewActivityCount,
      MIN_OVERVIEW_ACTIVITY,
      MAX_OVERVIEW_ACTIVITY,
      d.overviewActivityCount,
    ),
    overviewHeader: choice(r.overviewHeader, OVERVIEW_HEADERS, d.overviewHeader),
    overviewDescription: flag(r.overviewDescription, d.overviewDescription),
    overviewExtensions,
    consolePage: flag(r.consolePage, d.consolePage),
    terminalScheme: choice(r.terminalScheme, TERMINAL_SCHEMES, d.terminalScheme),
    terminalSkin: choice(r.terminalSkin, TERMINAL_SKINS, d.terminalSkin),
    terminalLineHeight: int(r.terminalLineHeight, 100, 180, d.terminalLineHeight),
    consoleHighlight: flag(r.consoleHighlight, d.consoleHighlight),
    terminalUserChoice: flag(r.terminalUserChoice, d.terminalUserChoice),
    consoleMetrics: metrics,
    consoleGraphs: choice(r.consoleGraphs, CONSOLE_GRAPHS, d.consoleGraphs),
    consoleInspector: inspector,
    ...consoleBars(r, d, metrics),
    consoleChips: consoleChips(r, d, inspector),
    // themes saved before the choice had a switch: open by default on wide screens, or not
    consoleDetailsOpen:
      r.consoleDetailsOpen === undefined && typeof r.consoleInspectorOpen === 'boolean'
        ? r.consoleInspectorOpen
          ? 'wide'
          : 'asked'
        : choice(r.consoleDetailsOpen, DETAILS_OPEN, d.consoleDetailsOpen),
    consoleDensity: choice(r.consoleDensity, DENSITIES, d.consoleDensity),
    consoleCommands: siteCommands(r.consoleCommands, d.consoleCommands),
    loginLinks: loginLinks(r.loginLinks, d.loginLinks),
    emailTemplates: flag(r.emailTemplates, d.emailTemplates),
    emailSync: flag(r.emailSync, d.emailSync),
    emailLogo:
      typeof r.emailLogo === 'string'
        ? SAFE_URL.test(r.emailLogo.trim()) && r.emailLogo.trim().length <= MAX_URL
          ? r.emailLogo.trim()
          : ''
        : d.emailLogo,
    emailFooter:
      typeof r.emailFooter === 'string' ? Array.from(r.emailFooter.trim()).slice(0, 200).join('') : d.emailFooter,
    customPresets: customPresets(r.customPresets, d.customPresets),
    railFollowsNav: flag(r.railFollowsNav, d.railFollowsNav),
    railPanelDefault: choice(r.railPanelDefault, RAIL_PANEL_DEFAULTS, d.railPanelDefault),
    railPanelWidth: choice(r.railPanelWidth, RAIL_PANEL_WIDTHS, d.railPanelWidth),
    railLabels: flag(r.railLabels, d.railLabels),
    railServers: choice(r.railServers, RAIL_SERVERS, d.railServers),
    railServerCount: int(r.railServerCount, 0, MAX_RAIL_SERVER_COUNT, d.railServerCount),
    railSearch: flag(r.railSearch, d.railSearch),
    railAdmin: flag(r.railAdmin, d.railAdmin),
    railLinks: loginLinks(r.railLinks, d.railLinks),
    railSchemeToggle: flag(r.railSchemeToggle, d.railSchemeToggle),
    phoneNav: choice(r.phoneNav, PHONE_NAVS, d.phoneNav),
    overviewHeroImage: safeUrl(r.overviewHeroImage, d.overviewHeroImage),
    overviewShortcuts: uniqueChoices(r.overviewShortcuts, OVERVIEW_SHORTCUTS, d.overviewShortcuts),
    overviewConsoleLines: int(
      r.overviewConsoleLines,
      MIN_OVERVIEW_CONSOLE_LINES,
      MAX_OVERVIEW_CONSOLE_LINES,
      d.overviewConsoleLines,
    ),
    overviewNotes: plainText(r.overviewNotes, MAX_OVERVIEW_NOTES, true) ?? d.overviewNotes,
    tabStyle: choice(r.tabStyle, TAB_STYLES, d.tabStyle),
    contentWidth: choice(r.contentWidth, CONTENT_WIDTHS, d.contentWidth),
    pageTitle: choice(r.pageTitle, PAGE_TITLES, d.pageTitle),
    serverStrip: flag(r.serverStrip, d.serverStrip),
    loginLayout: choice(r.loginLayout, LOGIN_LAYOUTS, d.loginLayout),
    loginImage: safeUrl(r.loginImage, d.loginImage),
    loginImageLight: safeUrl(r.loginImageLight, d.loginImageLight),
    loginDim: int(r.loginDim, 0, 95, d.loginDim),
    loginLogoSize: choice(r.loginLogoSize, LOGIN_LOGO_SIZES, d.loginLogoSize),
    loginLogoPlace: choice(r.loginLogoPlace, LOGIN_LOGO_PLACES, d.loginLogoPlace),
    loginTitle: plainText(r.loginTitle, MAX_LOGIN_TITLE) ?? d.loginTitle,
    loginSubtitle: plainText(r.loginSubtitle, MAX_LOGIN_SUBTITLE) ?? d.loginSubtitle,
    loginFooter: plainText(r.loginFooter, MAX_LOGIN_FOOTER) ?? d.loginFooter,
    loginLinksPlace: choice(r.loginLinksPlace, LOGIN_LINK_PLACES, d.loginLinksPlace),
    loginButtons: choice(r.loginButtons, LOGIN_BUTTONS, d.loginButtons),
    tileLogos: flag(r.tileLogos, d.tileLogos),
    tileColors: choice(r.tileColors, TILE_COLORS, d.tileColors),
    loginHeading: choice(r.loginHeading, LOGIN_HEADINGS, d.loginHeading),
    linkStyle: choice(r.linkStyle, LINK_STYLES, d.linkStyle),
    touchSize: choice(r.touchSize, TOUCH_SIZES, d.touchSize),
    railMotionToggle: flag(r.railMotionToggle, d.railMotionToggle),
    consoleFigureStyle: choice(r.consoleFigureStyle, CONSOLE_FIGURE_STYLES, d.consoleFigureStyle),
    topNavStyle: choice(r.topNavStyle, TOP_NAV_STYLES, d.topNavStyle),
    navCollapse: choice(r.navCollapse, NAV_COLLAPSES, d.navCollapse),
    navGroups: choice(r.navGroups, NAV_GROUPS, d.navGroups),
    navOrder: choice(r.navOrder, NAV_ORDERS, d.navOrder),
    serverBlock: choice(r.serverBlock, SERVER_BLOCKS, d.serverBlock),
    navFrame: choice(r.navFrame, NAV_FRAMES, d.navFrame),
    homeGroupBy: choice(r.homeGroupBy, HOME_GROUP_BY, d.homeGroupBy),
  };
}

/** The status colours built in presets bring (Walnut, Signal): they leave with the preset that brought them. */
const PRESET_STATUS = new Set(PRESETS.flatMap(({ look }) => [look.success, look.warning, look.danger]));

/**
 * A preset's look laid over `base`, which keeps the fields a preset leaves alone. `sidebar` stays in PresetLook (stored
 * custom presets carry it) but is never applied: the layout is about the site, so a preset keeps the base's. A status
 * colour another preset brought is cleared by one that sets none; the site's own stays.
 */
export function applyPreset(base: ZoronTheme, look: PresetLook): ZoronTheme {
  const status = Object.fromEntries(
    (['success', 'warning', 'danger'] as const).map((key) => [
      key,
      look[key] ?? (PRESET_STATUS.has(base[key]) ? '' : base[key]),
    ]),
  );
  return normalizeTheme({ ...base, ...look, ...status, sidebar: base.sidebar }, base);
}

/** Field by field equality; comparing JSON would depend on key order, which differs between sources. */
export function sameTheme(a: ZoronTheme, b: ZoronTheme): boolean {
  return (Object.keys(DEFAULT_THEME) as (keyof ZoronTheme)[]).every((key) => {
    if (key === 'customPresets') {
      const [x, y] = [a.customPresets, b.customPresets];
      return (
        x.length === y.length &&
        x.every((p, i) => p.name === y[i].name && LOOK_KEYS.every((look) => p.look[look] === y[i].look[look]))
      );
    }
    const [x, y] = [a[key], b[key]];
    // list items are strings or objects normalizeTheme() built, so their JSON is stable
    return Array.isArray(x) && Array.isArray(y)
      ? x.length === y.length && x.every((item, i) => JSON.stringify(item) === JSON.stringify(y[i]))
      : x === y;
  });
}

export type Palette = Pick<ZoronTheme, 'accent' | 'accent2' | 'background' | 'surface' | 'text'>;

/**
 * A dark palette around one hue: a bright accent, an analogous second stop `spread` degrees on, and near black
 * neutrals tinted with the hue. Lightness is fixed per role, so text always reads on the surface.
 */
export function generatePalette(hue: number, spread = 48): Palette {
  return {
    accent: hsl(hue, 86, 64),
    accent2: hsl(hue + spread, 84, 60),
    background: hsl(hue, 32, 4.5),
    surface: hsl(hue, 26, 8.5),
    text: hsl(hue, 22, 93),
  };
}

export const FONT_STACKS: Record<Font, string | null> = {
  geist: "'Geist Variable', 'Geist', ui-sans-serif, system-ui, sans-serif",
  inter: "'Inter Variable', 'Inter', ui-sans-serif, system-ui, sans-serif",
  jakarta: "'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif",
  space: "'Space Grotesk', ui-sans-serif, system-ui, sans-serif",
  outfit: "'Outfit', ui-sans-serif, system-ui, sans-serif",
  system: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  panel: null,
};

export const MONO_STACKS: Record<MonoFont, string | null> = {
  geistMono: "'Geist Mono Variable', 'Geist Mono', ui-monospace, Menlo, Consolas, monospace",
  jetbrains: "'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace",
  system: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
  panel: null,
};

/** Mantine's spacing scale in rem, multiplied per density. */
const SPACING: [string, number][] = [
  ['xs', 0.625],
  ['sm', 0.75],
  ['md', 1],
  ['lg', 1.25],
  ['xl', 2],
];
const DENSITY_SCALE: Record<Density, number> = { compact: 0.8, comfortable: 1, spacious: 1.2 };

/** Light mode's base colours: the dark page becomes the ink, the surfaces near white with a hint of accent. */
export function lightBase(t: ZoronTheme) {
  const ink = mix(t.background, '#0b0b10', 0.5);
  const text = t.lightText || (luminance(ink) < 0.03 ? ink : '#14141c');
  return {
    background: t.lightBackground || mix(t.accent, '#f4f4f7', 0.05),
    surface: t.lightSurface || mix(t.accent, '#ffffff', 0.015),
    text,
  };
}

/** Mantine's dark scale: 0 is text, 4 borders, 6 cards, 7 the page. */
function darkScale(t: ZoronTheme): string[] {
  const { text, background, surface } = t;
  return [
    text,
    mix(text, background, 0.8),
    mix(text, background, 0.6),
    mix(text, background, 0.42),
    mix(text, background, 0.16),
    mix(text, background, 0.09),
    surface,
    background,
    mix(background, '#000000', 0.75),
    mix(background, '#000000', 0.55),
  ];
}

/** The fills text sits on: the accent, and with gradient buttons or pill links both gradient stops. */
const accentFills = (t: ZoronTheme) =>
  t.buttonStyle === 'gradient' || t.navStyle === 'pill' ? [t.accent, t.accent2] : [t.accent];

/** The near black labels take where white would not read. */
const DARK_INK = '#0c0c0c';

/** White or near black, whichever reads better on the worst of the accent fills; white wins ties. */
export function accentInk(t: ZoronTheme): string {
  const fills = accentFills(t);
  const worst = (ink: string) => Math.min(...fills.map((fill) => contrastRatio(ink, fill)));
  return worst('#ffffff') >= worst(DARK_INK) ? '#ffffff' : DARK_INK;
}

/** Mantine's own green, yellow and red, which core paints with until the admin picks a status colour. */
const MANTINE_STATUS: Record<'green' | 'yellow' | 'red', string[]> = {
  green: ['#ebfbee', '#d3f9d8', '#b2f2bb', '#8ce99a', '#69db7c', '#51cf66', '#40c057', '#37b24d', '#2f9e44', '#2b8a3e'],
  yellow: [
    '#fff9db',
    '#fff3bf',
    '#ffec99',
    '#ffe066',
    '#ffd43b',
    '#fcc419',
    '#fab005',
    '#f59f00',
    '#f08c00',
    '#e67700',
  ],
  red: ['#fff5f5', '#ffe3e3', '#ffc9c9', '#ffa8a8', '#ff8787', '#ff6b6b', '#fa5252', '#f03e3e', '#e03131', '#c92a2a'],
};

/**
 * A filled status colour (Stop, Reinstall, a red badge) and the label ink on it, picked by contrast as accentInk()
 * does: the scale's base shade (6), or the first darker one, on which `ink` (Mantine's white) reads at 4.5:1; failing
 * every shade (Mantine's yellow) the base shade with near black labels. The hue stays the admin's.
 */
export function statusFill(s: string[], ink: string): { fill: number; ink: string } {
  const fill = [6, 7, 8, 9].find((i) => contrastRatio(ink, s[i]) >= 4.5);
  if (fill !== undefined) return { fill, ink };
  return contrastRatio(DARK_INK, s[6]) > contrastRatio(ink, s[9]) ? { fill: 6, ink: DARK_INK } : { fill: 9, ink };
}

/** xterm's sixteen colour names in ANSI order: SGR 30 to 37, then the bright 90 to 97. */
export const ANSI_NAMES = [
  'black',
  'red',
  'green',
  'yellow',
  'blue',
  'magenta',
  'cyan',
  'white',
  'brightBlack',
  'brightRed',
  'brightGreen',
  'brightYellow',
  'brightBlue',
  'brightMagenta',
  'brightCyan',
  'brightWhite',
] as const;

export interface TerminalPalette {
  background: string;
  foreground: string;
  /** In ANSI_NAMES order. */
  ansi: string[];
}

/**
 * The named schemes as their authors publish them (Catppuccin is Mocha, Everforest dark medium, Kanagawa Wave,
 * GitHub the Primer defaults; Solarized dark's bright black is base01 rather than the background, as most ports do,
 * so dim text stays visible). Phosphor and Amber are Zoron's own monochrome screens: every colour is a shade of the
 * one hue, so coloured output stays readable.
 */
export const NAMED_TERMINALS: Record<Exclude<TerminalScheme, 'theme' | 'panel'>, TerminalPalette> = {
  oneDark: {
    background: '#282c34',
    foreground: '#abb2bf',
    ansi: [
      '#3f4451',
      '#e06c75',
      '#98c379',
      '#e5c07b',
      '#61afef',
      '#c678dd',
      '#56b6c2',
      '#d7dae0',
      '#4f5666',
      '#ff7b86',
      '#b1e18b',
      '#efb074',
      '#67cdff',
      '#e48bff',
      '#63d4e0',
      '#e6e6e6',
    ],
  },
  dracula: {
    background: '#282a36',
    foreground: '#f8f8f2',
    ansi: [
      '#21222c',
      '#ff5555',
      '#50fa7b',
      '#f1fa8c',
      '#bd93f9',
      '#ff79c6',
      '#8be9fd',
      '#f8f8f2',
      '#6272a4',
      '#ff6e6e',
      '#69ff94',
      '#ffffa5',
      '#d6acff',
      '#ff92df',
      '#a4ffff',
      '#ffffff',
    ],
  },
  nord: {
    background: '#2e3440',
    foreground: '#d8dee9',
    ansi: [
      '#3b4252',
      '#bf616a',
      '#a3be8c',
      '#ebcb8b',
      '#81a1c1',
      '#b48ead',
      '#88c0d0',
      '#e5e9f0',
      '#4c566a',
      '#bf616a',
      '#a3be8c',
      '#ebcb8b',
      '#81a1c1',
      '#b48ead',
      '#8fbcbb',
      '#eceff4',
    ],
  },
  gruvbox: {
    background: '#282828',
    foreground: '#ebdbb2',
    ansi: [
      '#282828',
      '#cc241d',
      '#98971a',
      '#d79921',
      '#458588',
      '#b16286',
      '#689d6a',
      '#a89984',
      '#928374',
      '#fb4934',
      '#b8bb26',
      '#fabd2f',
      '#83a598',
      '#d3869b',
      '#8ec07c',
      '#ebdbb2',
    ],
  },
  tokyoNight: {
    background: '#1a1b26',
    foreground: '#c0caf5',
    ansi: [
      '#15161e',
      '#f7768e',
      '#9ece6a',
      '#e0af68',
      '#7aa2f7',
      '#bb9af7',
      '#7dcfff',
      '#a9b1d6',
      '#414868',
      '#f7768e',
      '#9ece6a',
      '#e0af68',
      '#7aa2f7',
      '#bb9af7',
      '#7dcfff',
      '#c0caf5',
    ],
  },
  catppuccin: {
    background: '#1e1e2e',
    foreground: '#cdd6f4',
    ansi: [
      '#45475a',
      '#f38ba8',
      '#a6e3a1',
      '#f9e2af',
      '#89b4fa',
      '#f5c2e7',
      '#94e2d5',
      '#bac2de',
      '#585b70',
      '#f38ba8',
      '#a6e3a1',
      '#f9e2af',
      '#89b4fa',
      '#f5c2e7',
      '#94e2d5',
      '#a6adc8',
    ],
  },
  solarized: {
    background: '#002b36',
    foreground: '#839496',
    ansi: [
      '#073642',
      '#dc322f',
      '#859900',
      '#b58900',
      '#268bd2',
      '#d33682',
      '#2aa198',
      '#eee8d5',
      '#586e75',
      '#cb4b16',
      '#586e75',
      '#657b83',
      '#839496',
      '#6c71c4',
      '#93a1a1',
      '#fdf6e3',
    ],
  },
  monokai: {
    background: '#272822',
    foreground: '#f8f8f2',
    ansi: [
      '#272822',
      '#f92672',
      '#a6e22e',
      '#f4bf75',
      '#66d9ef',
      '#ae81ff',
      '#a1efe4',
      '#f8f8f2',
      '#75715e',
      '#f92672',
      '#a6e22e',
      '#f4bf75',
      '#66d9ef',
      '#ae81ff',
      '#a1efe4',
      '#f9f8f5',
    ],
  },
  githubDark: {
    background: '#0d1117',
    foreground: '#e6edf3',
    ansi: [
      '#484f58',
      '#ff7b72',
      '#3fb950',
      '#d29922',
      '#58a6ff',
      '#bc8cff',
      '#39c5cf',
      '#b1bac4',
      '#6e7681',
      '#ffa198',
      '#56d364',
      '#e3b341',
      '#79c0ff',
      '#d2a8ff',
      '#56d4dd',
      '#ffffff',
    ],
  },
  rosePine: {
    background: '#191724',
    foreground: '#e0def4',
    ansi: [
      '#26233a',
      '#eb6f92',
      '#31748f',
      '#f6c177',
      '#9ccfd8',
      '#c4a7e7',
      '#ebbcba',
      '#e0def4',
      '#6e6a86',
      '#eb6f92',
      '#31748f',
      '#f6c177',
      '#9ccfd8',
      '#c4a7e7',
      '#ebbcba',
      '#e0def4',
    ],
  },
  everforest: {
    background: '#2d353b',
    foreground: '#d3c6aa',
    ansi: [
      '#475258',
      '#e67e80',
      '#a7c080',
      '#dbbc7f',
      '#7fbbb3',
      '#d699b6',
      '#83c092',
      '#d3c6aa',
      '#475258',
      '#e67e80',
      '#a7c080',
      '#dbbc7f',
      '#7fbbb3',
      '#d699b6',
      '#83c092',
      '#d3c6aa',
    ],
  },
  kanagawa: {
    background: '#1f1f28',
    foreground: '#dcd7ba',
    ansi: [
      '#090618',
      '#c34043',
      '#76946a',
      '#c0a36e',
      '#7e9cd8',
      '#957fb8',
      '#6a9589',
      '#c8c093',
      '#727169',
      '#e82424',
      '#98bb6c',
      '#e6c384',
      '#7fb4ca',
      '#938aa9',
      '#7aa89f',
      '#dcd7ba',
    ],
  },
  githubLight: {
    background: '#ffffff',
    foreground: '#1f2328',
    ansi: [
      '#24292f',
      '#cf222e',
      '#116329',
      '#4d2d00',
      '#0969da',
      '#8250df',
      '#1b7c83',
      '#6e7781',
      '#57606a',
      '#a40e26',
      '#1a7f37',
      '#633c01',
      '#218bff',
      '#a475f9',
      '#3192aa',
      '#8c959f',
    ],
  },
  solarizedLight: {
    background: '#fdf6e3',
    foreground: '#657b83',
    ansi: [
      '#073642',
      '#dc322f',
      '#859900',
      '#b58900',
      '#268bd2',
      '#d33682',
      '#2aa198',
      '#eee8d5',
      '#002b36',
      '#cb4b16',
      '#586e75',
      '#657b83',
      '#839496',
      '#6c71c4',
      '#93a1a1',
      '#fdf6e3',
    ],
  },
  phosphor: {
    background: '#050c07',
    foreground: '#5af58e',
    ansi: [
      '#1c3a27',
      '#c2ffd6',
      '#5af58e',
      '#a0fbbc',
      '#3dbd6b',
      '#7fe3a2',
      '#4fd69a',
      '#a8f0c0',
      '#4a8f62',
      '#dcffe8',
      '#8cffb2',
      '#c9ffda',
      '#5fd98a',
      '#acf5c6',
      '#7beec0',
      '#eafff1',
    ],
  },
  amber: {
    background: '#0e0903',
    foreground: '#ffb000',
    ansi: [
      '#3d2a0a',
      '#ffdcaa',
      '#ffb000',
      '#ffcc66',
      '#d98a00',
      '#ffc27a',
      '#e8a33a',
      '#ffd699',
      '#a8740f',
      '#ffe8c7',
      '#ffc23d',
      '#ffdb8f',
      '#f0a020',
      '#ffd3a3',
      '#f5bb5c',
      '#fff2dc',
    ],
  },
};

/**
 * The console's colours in dark or light mode; null for 'panel', which keeps core's. 'theme' sinks the terminal a
 * step below the page, takes red, green and yellow from the status colours and blue from the accent, and darkens or
 * lightens every hue until it reads on that background at 4.5:1.
 */
export function terminalPalette(t: ZoronTheme, dark: boolean): TerminalPalette | null {
  if (t.terminalScheme === 'panel') return null;
  if (t.terminalScheme !== 'theme') return NAMED_TERMINALS[t.terminalScheme];

  const light = lightBase(t);
  const fg = dark ? t.text : light.text;
  const bg = dark ? mix(t.background, '#000000', 0.7) : mix(light.text, light.surface, 0.035);
  // black, bright black, white, bright white: steps between the background and the text
  const [black, brightBlack, white, brightWhite] = (dark ? [0.3, 0.5, 0.8, 1] : [0.95, 0.65, 0.5, 0.35]).map((w) =>
    mix(fg, bg, w),
  );
  const hues = [
    t.danger || '#ef6b73',
    t.success || '#7fcf8b',
    t.warning || '#e5c07b',
    t.accent,
    mix('#c792ea', t.accent, 0.8),
    mix('#6fc8d6', t.accent, 0.8),
  ];
  const normal = hues.map((c) => readable(c, fg, bg));
  const bright = hues.map((c) => readable(dark ? mix(c, '#ffffff', 0.8) : mix(c, '#000000', 0.85), fg, bg));
  return { background: bg, foreground: fg, ansi: [black, ...normal, white, brightBlack, ...bright, brightWhite] };
}

export interface ContrastIssue {
  pair: 'text' | 'dimmed' | 'accentInk' | 'lightText';
  ratio: number;
  min: number;
}

/** WCAG AA pairs the theme paints, below their minimum: 4.5:1 for text, 3:1 for the label text on accent fills. */
export function contrastIssues(t: ZoronTheme): ContrastIssue[] {
  const light = lightBase(t);
  const dark = darkScale(t);
  const ink = accentInk(t);
  const pairs: [ContrastIssue['pair'], number, number][] = [
    ['text', contrastRatio(t.text, t.surface), 4.5],
    ['dimmed', contrastRatio(dark[2], t.surface), 4.5],
    ['accentInk', Math.min(...accentFills(t).map((fill) => contrastRatio(ink, fill))), 3],
    ['lightText', contrastRatio(light.text, light.surface), 4.5],
  ];
  return pairs
    .map(([pair, ratio, min]) => ({ pair, ratio: Math.round(ratio * 100) / 100, min }))
    .filter((issue) => issue.ratio < issue.min);
}

/**
 * The visitor's own "Reduce motion" (`railMotionToggle`, kept in this browser under MOTION_PREF_KEY): while the site
 * offers the switch (the rail layout with `railMotionToggle`), 'reduce' rests every animation for them, as `motion:
 * 'none'` does.
 */
export type MotionPref = 'reduce' | null;
export const MOTION_PREF_KEY = 'zoron:motion';

export const parseMotionPref = (raw: string | null): MotionPref => (raw === 'reduce' ? 'reduce' : null);

/** `t` as the visitor sees it with their motion choice; the theme itself when the site offers no switch. */
export function withMotionPref(t: ZoronTheme, pref: MotionPref): ZoronTheme {
  if (pref !== 'reduce' || !t.railMotionToggle || !isZoronNav(t.sidebar) || t.motion === 'none') return t;
  return { ...t, motion: 'none' };
}

/** What static CSS (app.css) keys off; every value is an allow listed choice. */
export function themeAttributes(t: ZoronTheme): Record<string, string> {
  return {
    zoron: '',
    zoronBackdrop: t.backgroundImage ? 'image' : t.backdrop,
    zoronAnimate: t.backdropAnimate && t.motion === 'full' && t.backdrop !== 'solid' ? 'on' : 'off',
    zoronPattern: t.patternOpacity > 0 ? t.pattern : 'none',
    zoronSurface: t.surfaceStyle,
    zoronShadow: t.shadow,
    zoronSidebar: t.sidebar,
    zoronButtons: t.buttonStyle,
    zoronNav: t.navStyle,
    zoronMotion: t.motion,
    // 'subtle' turns any of the moving transitions into the short fade
    zoronTransition:
      t.motion === 'none' || t.pageTransition === 'none' ? 'none' : t.motion === 'subtle' ? 'subtle' : t.pageTransition,
    zoronLift: t.hoverLift && t.motion !== 'none' ? 'on' : 'off',
    zoronTitles: t.gradientTitles ? 'gradient' : 'plain',
    zoronTerminal: t.terminalScheme === 'panel' ? 'panel' : 'custom',
    zoronTermSkin: t.terminalSkin,
    zoronTabs: t.tabStyle,
    zoronWidth: t.contentWidth,
    zoronPageTitle: t.pageTitle,
    zoronTouch: t.touchSize,
    zoronLinks: t.linkStyle,
  };
}

type Vars = [string, string][];

const vars = (entries: Vars) => entries.map(([k, v]) => `${k}:${v};`).join('');
const scale = (name: string, values: string[]): Vars => values.map((v, i) => [`--mantine-color-${name}-${i}`, v]);

/** The scheme dependent Zoron variables app.css paints with. */
function surfaceVars(t: ZoronTheme, s: { surface: string; text: string; background: string }, dark: boolean): Vars {
  const a = t.surfaceOpacity / 100;
  const card =
    t.surfaceStyle === 'glass'
      ? alpha(s.surface, a)
      : t.surfaceStyle === 'outline'
        ? alpha(s.surface, dark ? 0.35 : 0.55)
        : s.surface;
  const raised = mix(s.text, s.surface, dark ? 0.035 : 0.02);
  const border = (dark ? 0.05 : 0.08) + (t.borderStrength / 100) * (dark ? 0.13 : 0.14);
  const intensity = (t.backdropIntensity / 100) * (dark ? 1 : 0.55);
  const glow = t.glow / 100;
  return [
    ['--zoron-card', card],
    ['--zoron-card-solid', s.surface],
    ['--zoron-overlay', t.surfaceStyle === 'glass' ? alpha(raised, 0.9) : raised],
    // the rail layout's content canvas: halfway between page and card, translucent unless the surfaces are solid
    [
      '--zoron-canvas',
      t.surfaceStyle === 'solid'
        ? mix(s.surface, s.background, 0.55)
        : alpha(mix(s.surface, s.background, 0.55), dark ? 0.6 : 0.7),
    ],
    ['--zoron-hairline', alpha(s.text, t.surfaceStyle === 'outline' ? border * 1.5 : border)],
    ['--zoron-sheen', alpha('#ffffff', dark ? 0.035 + glow * 0.03 : 0.6)],
    // shadows are cast by the ink: black in the dark, the light text's own tone in the light
    ['--zoron-shadow-color', dark ? 'rgba(0, 0, 0, 0.55)' : alpha(s.text, 0.12)],
    ['--zoron-glow-color', alpha(t.accent, (dark ? 0.5 : 0.35) * glow)],
    ['--zoron-glow-color-2', alpha(t.accent2, (dark ? 0.4 : 0.28) * glow)],
    ['--zoron-field-1', alpha(t.accent, Math.min(1, 0.8 * intensity))],
    ['--zoron-field-2', alpha(t.accent2, Math.min(1, 0.6 * intensity))],
    ['--zoron-field-3', alpha(mix(t.accent, t.accent2, 0.5), Math.min(1, 0.45 * intensity))],
    ['--zoron-pattern-color', alpha(s.text, (dark ? 0.16 : 0.18) * (t.patternOpacity / 100))],
    ['--zoron-noise-opacity', String(Math.round((dark ? 0.22 : 0.14) * (t.patternOpacity / 100) * 1000) / 1000)],
    ['--zoron-ink', dark ? '#ffffff' : s.text],
  ];
}

export function buildCss(t: ZoronTheme): string {
  const blue = shades(t.accent);
  const dark = darkScale(t);
  const light = lightBase(t);
  const ink = accentInk(t);
  const density = DENSITY_SCALE[t.density];

  const shared: Vars = [
    ...scale('blue', blue),
    ['--zoron-accent', t.accent],
    ['--zoron-accent-2', t.accent2],
    ['--zoron-gradient', `linear-gradient(135deg,${t.accent} 0%,${t.accent2} 100%)`],
    ['--zoron-accent-ink', ink],
    ['--zoron-radius', `${t.radius}px`],
    ['--zoron-control-radius', `${t.controlRadius}px`],
    // the frames around whole areas (the canvas, the sign-in card, sheets) and every tile's corner, as a share of its
    // size, both from the card radius so one setting rounds them all
    ['--zoron-frame-radius', `${t.radius + 4}px`],
    ['--zoron-tile-ratio', String(Math.round(Math.min(0.5, t.radius / 44) * 1000) / 1000)],
    ['--zoron-blur', `${t.blur}px`],
    ['--mantine-radius-xs', `${Math.round(t.controlRadius * 0.6)}px`],
    ['--mantine-radius-sm', `${t.controlRadius}px`],
    ['--mantine-radius-default', `${t.controlRadius}px`],
    ['--mantine-radius-md', `${t.radius}px`],
    ['--mantine-radius-lg', `${t.radius + 4}px`],
    ['--mantine-radius-xl', `${t.radius + 8}px`],
    ...([1, 2, 3, 4, 5, 6].map((h) => [`--mantine-h${h}-font-weight`, String(t.headingWeight)]) as Vars),
  ];
  if (density !== 1) {
    for (const [size, rem] of SPACING)
      shared.push([`--mantine-spacing-${size}`, `${Math.round(rem * density * 1000) / 1000}rem`]);
  }
  const body = FONT_STACKS[t.font];
  if (body) shared.push(['--mantine-font-family', body], ['--font-sans', body]);
  const heading = FONT_STACKS[t.headingFont];
  if (heading) shared.push(['--mantine-font-family-headings', heading]);
  const mono = MONO_STACKS[t.monoFont];
  if (mono) shared.push(['--mantine-font-family-monospace', mono], ['--font-mono', mono]);

  // every foreground colour reads on what it lands on: the card, the page and, for the `light` variants' text, their
  // tint; text at 4.5:1, indicators (focus ring, current link bar, meters, chart lines, control edges) at 3:1. A
  // colour that already reads stays as chosen; one that fails keeps its hue and moves toward the text.
  const darkOn = (c: string, ratio = 4.5) =>
    readable(c, t.text, [t.surface, t.background, mix(c, t.surface, 0.16)], ratio);
  const lightOn = (c: string, ratio = 4.5) =>
    readable(c, light.text, [light.surface, light.background, mix(c, light.background, 0.1)], ratio);

  const darkScheme: Vars = [
    ...scale('dark', dark),
    ...surfaceVars(t, t, true),
    ['--mantine-color-body', t.background],
    ['--mantine-color-text', t.text],
    ['--mantine-color-bright', mix(t.text, '#ffffff', 0.5)],
    ['--mantine-color-dimmed', dark[2]],
    ['--mantine-color-placeholder', darkOn(dark[3])],
    ['--mantine-color-default', mix(t.text, t.surface, 0.04)],
    ['--mantine-color-default-hover', mix(t.text, t.surface, 0.08)],
    ['--mantine-color-default-border', mix(t.text, t.background, 0.07 + (t.borderStrength / 100) * 0.12)],
    ['--mantine-color-anchor', darkOn(blue[4])],
    ['--mantine-color-blue-filled', blue[6]],
    ['--mantine-color-blue-filled-hover', blue[5]],
    ['--mantine-color-blue-light', alpha(t.accent, 0.16)],
    ['--mantine-color-blue-light-hover', alpha(t.accent, 0.24)],
    ['--mantine-color-blue-light-color', darkOn(blue[3])],
    ['--mantine-color-blue-outline', darkOn(blue[4])],
    ['--mantine-color-blue-outline-hover', alpha(blue[4], 0.08)],
    ['--mantine-color-blue-text', darkOn(blue[4])],
    ['--mantine-primary-color-contrast', ink],
    ['--zoron-accent-ui', darkOn(t.accent, 3)],
    ['--zoron-control-edge', darkOn(dark[4], 3)],
    ['--chart-series-1', darkOn(blue[4], 3)],
    ['--chart-series-2', darkOn(t.accent2, 3)],
  ];

  const gray = [0.03, 0.06, 0.09, 0.13, 0.19, 0.33, 0.5, 0.7, 0.8, 0.88].map((w) => mix(light.text, light.surface, w));
  // light mode's own accent, when the theme has one: the fills, tints, links and rings of the light block take it
  const la = t.lightAccent || t.accent;
  const la2 = t.lightAccent ? lightOn(t.accent2, 3) : t.accent2;
  const lightBlue = t.lightAccent ? shades(la) : blue;
  const lightAccentInk = t.lightAccent ? accentInk({ ...t, accent: la, accent2: la2 }) : ink;
  const lightInk = lightOn(la);
  const lightAccentUi = lightOn(la, 3);
  // muted text also lands on the faint ink tints Zoron paints (chips, the server block's row): the lightest step from
  // Mantine's own weight that reads at 4.5:1 there too
  const dimPapers = [
    light.surface,
    light.background,
    mix(light.text, light.background, 0.04),
    mix(light.text, light.surface, 0.04),
  ];
  const lightDimmed =
    [0.62, 0.63, 0.64, 0.66, 0.68]
      .map((w) => mix(light.text, light.surface, w))
      .find((c) => dimPapers.every((p) => contrastRatio(c, p) >= 4.5)) ??
    readable(mix(light.text, light.surface, 0.68), light.text, dimPapers);
  const lightScheme: Vars = [
    ...scale('gray', gray),
    ...surfaceVars(t, light, false),
    ['--mantine-color-white', light.surface],
    ['--mantine-color-black', light.text],
    ['--mantine-color-bright', light.text],
    ['--mantine-color-body', light.background],
    ['--mantine-color-text', light.text],
    ['--mantine-color-dimmed', lightDimmed],
    ['--mantine-color-placeholder', lightOn(gray[5])],
    ['--mantine-color-default', light.surface],
    ['--mantine-color-default-hover', gray[0]],
    ['--mantine-color-default-color', light.text],
    ['--mantine-color-default-border', gray[3]],
    ['--mantine-color-anchor', lightInk],
    ['--mantine-color-blue-filled', lightBlue[6]],
    ['--mantine-color-blue-filled-hover', lightBlue[7]],
    ['--mantine-color-blue-light', alpha(la, 0.1)],
    ['--mantine-color-blue-light-hover', alpha(la, 0.15)],
    ['--mantine-color-blue-light-color', lightInk],
    ['--mantine-color-blue-outline', lightInk],
    ['--mantine-color-blue-outline-hover', alpha(la, 0.05)],
    ['--mantine-color-blue-text', lightInk],
    ['--mantine-primary-color-contrast', lightAccentInk],
    ['--zoron-accent-ui', lightAccentUi],
    ['--zoron-control-edge', lightOn(gray[3], 3)],
    ['--chart-series-1', lightAccentUi],
    ['--chart-series-2', lightOn(t.accent2, 3)],
    ['--chart-tick-color', 'var(--mantine-color-dimmed)'],
  ];
  if (t.lightAccent)
    lightScheme.push(
      ...scale('blue', lightBlue),
      ['--zoron-accent', la],
      ['--zoron-accent-2', la2],
      ['--zoron-gradient', `linear-gradient(135deg,${la} 0%,${la2} 100%)`],
      ['--zoron-accent-ink', lightAccentInk],
    );

  // the console's card behind the transparent xterm (app.css, `data-zoron-terminal='custom'`); the flush frame drops
  // the card, which leaves 'theme' on the canvas (its palette is made for the page) and a named scheme on its own
  // background, the one its colours read on. The crt frame's scanlines, vignette and glow are strong on a dark screen
  // and faint on a light one, where a glow would only blur dark text ('panel' follows the mode, as core's does).
  for (const [block, dark] of [
    [darkScheme, true],
    [lightScheme, false],
  ] as const) {
    const palette = terminalPalette(t, dark);
    const lit = palette ? luminance(palette.background) > 0.3 : !dark;
    block.push(
      ['--zoron-term-scan', lit ? 'rgba(0, 0, 0, 0.05)' : 'rgba(0, 0, 0, 0.2)'],
      ['--zoron-term-vignette', lit ? 'rgba(0, 0, 0, 0.1)' : 'rgba(0, 0, 0, 0.4)'],
      ['--zoron-term-glow', lit ? 'none' : '0 0 1px currentColor, 0 0 6px currentColor'],
    );
    if (!palette) continue;
    block.push(
      ['--zoron-term-bg', palette.background],
      ['--zoron-term-fg', palette.foreground],
      ['--zoron-term-flush', t.terminalScheme === 'theme' ? 'transparent' : palette.background],
    );
  }

  // status colours repaint their Mantine palette and the server state dots; the scales go in plain html:root, the
  // variants in the scheme blocks because core and Mantine pin those on `:root[data-mantine-color-scheme]`. Unset,
  // core keeps Mantine's own, except where its light variants fail: those are picked by contrast like the rest.
  // A filled colour whose white labels cannot read keeps its shade and gets dark labels (`inkRules`), set or not
  // (Mantine's green filled is 3.45:1 under white).
  const inkRules: string[] = [];
  const filled = (block: Vars, scheme: 'dark' | 'light', name: string, s: string[], white: string) => {
    const { fill, ink } = statusFill(s, white);
    block.push(
      [`--mantine-color-${name}-filled`, s[fill]],
      [`--mantine-color-${name}-filled-hover`, s[scheme === 'dark' ? fill - 1 : Math.min(9, fill + 1)]],
    );
    if (ink === white) return;
    const on = (root: string, bg: string, color: string) =>
      `html:root[data-mantine-color-scheme="${scheme}"] .mantine-${root}-root[style*="${bg}: var(--mantine-color-${name}-filled)"]{${color}:${ink}!important;}`;
    inkRules.push(
      on('Button', '--button-bg', '--button-color'),
      on('ActionIcon', '--ai-bg', '--ai-color'),
      on('Badge', '--badge-bg', '--badge-color'),
      on('ThemeIcon', '--ti-bg', '--ti-color'),
    );
  };
  const status: [string, 'green' | 'yellow' | 'red'][] = [
    [t.success, 'green'],
    [t.warning, 'yellow'],
    [t.danger, 'red'],
  ];
  for (const [value, name] of status) {
    const s = value ? shades(value) : MANTINE_STATUS[name];
    const lightText = lightOn(s[6]);
    filled(darkScheme, 'dark', name, s, '#ffffff');
    if (value) {
      shared.push(...scale(name, s));
      darkScheme.push(
        [`--mantine-color-${name}-light`, alpha(value, 0.16)],
        [`--mantine-color-${name}-light-hover`, alpha(value, 0.24)],
        [`--mantine-color-${name}-light-color`, darkOn(s[3])],
        [`--mantine-color-${name}-outline`, darkOn(s[4])],
        [`--mantine-color-${name}-text`, darkOn(s[4])],
      );
      lightScheme.push(
        [`--mantine-color-${name}-light`, alpha(value, 0.1)],
        [`--mantine-color-${name}-light-hover`, alpha(value, 0.15)],
      );
    }
    filled(lightScheme, 'light', name, s, light.surface);
    lightScheme.push(
      [`--mantine-color-${name}-light-color`, lightText],
      [`--mantine-color-${name}-outline`, lightText],
      [`--mantine-color-${name}-text`, lightText],
    );
    // form errors: Mantine's red 8 in dark, 6 in light, as text
    if (name === 'red') {
      darkScheme.push(['--mantine-color-error', darkOn(s[8])]);
      lightScheme.push(['--mantine-color-error', lightText]);
    }
  }
  // the light scheme's grey fill (Restart) is Zoron's grey 6 unless that fails white labels
  filled(lightScheme, 'light', 'gray', gray, light.surface);
  if (t.success) shared.push(['--color-server-status-running', t.success]);
  if (t.warning)
    shared.push(['--color-server-status-starting', t.warning], ['--color-server-status-stopping', t.warning]);
  if (t.danger) shared.push(['--color-server-status-offline', t.danger]);
  // the server state colours paint dots and Zoron's state chips, whose text mixes them with the page text over a tint
  // of them: in the light scheme they read as text (core's defaults when unset, from its app.css)
  const states: [string, string[]][] = [
    [t.success || '#22c55e', ['running']],
    [t.warning || '#eab308', ['starting', 'stopping']],
    [t.danger || '#ef4444', ['offline']],
  ];
  for (const [value, names] of states)
    for (const n of names) lightScheme.push([`--color-server-status-${n}`, lightOn(value)]);

  // html:root outranks Mantine's :root; the scheme blocks outrank core's and Mantine's `:root[data-mantine-color-scheme]`
  const css = [
    `html:root{${vars(shared)}}`,
    `html:root[data-mantine-color-scheme="dark"]{${vars(darkScheme)}}`,
    `html:root[data-mantine-color-scheme="light"]{${vars(lightScheme)}}`,
  ];
  if (t.uiScale !== 100) css.push(`html:root{font-size:${t.uiScale}%;}`);
  if (t.backgroundImage) {
    // a veil of the page colour over the image, `backgroundDim` percent strong, keeps text readable on it
    const veil = `color-mix(in srgb,var(--mantine-color-body) ${t.backgroundDim}%,transparent)`;
    css.push(`html:root[data-zoron]{background-image:linear-gradient(${veil},${veil}),url("${t.backgroundImage}");}`);
  }

  // Mantine gives accent filled buttons, action icons and badges white text through an inline variable beside the
  // inline fill, so where that fill is the accent the text follows the accent's ink (a white accent gets dark text)
  const fill = (name: string) => `[style*="${name}: var(--mantine-color-blue-filled)"]`;
  css.push(
    `html:root .mantine-Button-root${fill('--button-bg')}{--button-color:var(--zoron-accent-ink)!important;}`,
    `html:root .mantine-ActionIcon-root${fill('--ai-bg')}{--ai-color:var(--zoron-accent-ink)!important;}`,
    `html:root .mantine-Badge-root:is(${fill('--badge-bg')},:not([style*="--badge-bg"])){--badge-color:var(--zoron-accent-ink)!important;}`,
    ...inkRules,
  );

  // a pale or deep accent whose fill does not stand off the card and the page at 3:1 gives the filled primary an edge
  // in the scheme's indicator shade; soft and outline buttons draw their own edge
  const gradient = t.buttonStyle === 'gradient';
  for (const [scheme, fills, papers] of [
    ['dark', gradient ? [t.accent, t.accent2] : [t.accent], [t.surface, t.background]],
    ['light', gradient ? [la, la2] : [la], [light.surface, light.background]],
  ] as const) {
    if (fills.every((f) => papers.every((p) => contrastRatio(f, p) >= 3))) continue;
    css.push(
      `html:root[data-mantine-color-scheme="${scheme}"]:is([data-zoron-buttons="solid"],[data-zoron-buttons="gradient"]) .mantine-Button-root[data-variant="filled"]${fill('--button-bg')}:not(:disabled,[data-disabled]){border-color:var(--zoron-accent-ui);}`,
    );
  }

  return css.join('\n');
}
