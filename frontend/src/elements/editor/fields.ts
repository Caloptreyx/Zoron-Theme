import type { ExtTranslationKey } from '../../translations.ts';
import { sameTheme, type ZoronTheme } from '../../lib/theme.ts';

/** Studio's tabs, in the order the section nav lists them. */
export const SECTION_IDS = [
  'presets',
  'colors',
  'backdrop',
  'surfaces',
  'typography',
  'layout',
  'pages',
  'server',
  'terminal',
  'signin',
  'motion',
] as const;
export type SectionId = (typeof SECTION_IDS)[number];

type Field = keyof ZoronTheme;

/**
 * Each section's theme fields, with the label the settings search shows for them (one that reads on its own after the
 * tab's name, "Type › Body font"). The changed dots, "Revert to saved", "Default values", the save review and the
 * search all read this; every control carries its field as `data-zoron-setting`, which the search scrolls to. Every
 * ZoronTheme field belongs to exactly one section (tests/fields.test.ts), and has search keywords
 * (`search.keywords.<field>` in translations.ts).
 */
export const SECTION_FIELDS = {
  presets: {
    customPresets: 'presets.custom',
  },
  colors: {
    accent: 'colors.accent',
    accent2: 'colors.accent2',
    background: 'search.backgroundColour',
    surface: 'search.surfaceColour',
    text: 'search.textColour',
    success: 'colors.success',
    warning: 'colors.warning',
    danger: 'colors.danger',
    lightBackground: 'colors.lightBackground',
    lightSurface: 'colors.lightSurface',
    lightText: 'colors.lightText',
    lightAccent: 'colors.lightAccent',
  },
  backdrop: {
    backdrop: 'search.backdropStyle',
    backdropIntensity: 'search.backdropIntensity',
    backdropAnimate: 'backdrop.animate',
    pattern: 'backdrop.pattern',
    patternOpacity: 'backdrop.patternOpacity',
    backgroundImage: 'backdrop.image',
    backgroundDim: 'backdrop.dim',
  },
  surfaces: {
    surfaceStyle: 'surfaces.material',
    surfaceOpacity: 'search.surfaceOpacity',
    blur: 'search.glassBlur',
    borderStrength: 'surfaces.border',
    shadow: 'surfaces.shadow',
    radius: 'surfaces.radius',
    controlRadius: 'surfaces.controlRadius',
  },
  typography: {
    font: 'search.bodyFont',
    headingFont: 'search.headingFont',
    headingWeight: 'typography.weight',
    gradientTitles: 'typography.gradientTitles',
    monoFont: 'search.codeFont',
  },
  layout: {
    sidebar: 'layout.sidebar',
    navStyle: 'layout.nav',
    buttonStyle: 'search.buttonStyle',
    glow: 'search.buttonGlow',
    density: 'layout.density',
    uiScale: 'layout.scale',
    railFollowsNav: 'layout.railFollowsNav',
    railLabels: 'layout.railLabels',
    railServers: 'layout.railServers',
    railServerCount: 'layout.railServerCount',
    railSearch: 'search.railSearch',
    railAdmin: 'search.railAdmin',
    railSchemeToggle: 'layout.railSchemeToggle',
    railPanelDefault: 'search.railPanelDefault',
    railPanelWidth: 'search.railPanelWidth',
    railLinks: 'layout.railLinks',
    phoneNav: 'search.phoneNav',
    linkStyle: 'search.linkStyle',
    touchSize: 'search.touchSize',
    topNavStyle: 'search.topNavStyle',
    navCollapse: 'search.navCollapse',
    navGroups: 'search.navGroups',
    navOrder: 'search.navOrder',
    serverBlock: 'search.serverBlock',
    navFrame: 'search.navFrame',
  },
  pages: {
    homePage: 'layout.homePage',
    homeLayout: 'layout.homeLayout',
    homeGroups: 'layout.homeGroups',
    homeGroupBy: 'search.homeGroupBy',
    homeLayoutChoice: 'layout.homeLayoutChoice',
    greeting: 'layout.greeting',
    tileGlyphs: 'layout.tileGlyphs',
    tileLogos: 'layout.tileLogos',
    tileColors: 'search.tileColors',
    tabStyle: 'search.tabStyle',
    contentWidth: 'frame.width',
    pageTitle: 'search.pageTitle',
  },
  server: {
    serverOverview: 'overviewSection.opensOn',
    consoleDetailsOpen: 'search.detailsOpen',
    overviewUsage: 'overviewSection.usageStyle',
    overviewHeader: 'search.overviewHeader',
    consolePage: 'consoleSection.consolePage',
    consoleDensity: 'search.consoleSpacing',
    consoleBar: 'search.consoleBar',
    consoleFooter: 'search.consoleFooter',
    consoleInspector: 'consoleSection.inspector',
    consoleChips: 'consoleSection.chips',
    consoleMetrics: 'search.consoleFigures',
    consoleGraphs: 'search.consoleGraphs',
    consoleFigureStyle: 'search.consoleFigureStyle',
    consoleCommands: 'consoleSection.siteCommands',
    overviewGrid: 'search.overviewArrange',
    overviewExtensions: 'overviewSection.extensions',
    overviewActivityCount: 'overviewSection.activityCount',
    overviewDescription: 'overviewSection.description',
    overviewHeroImage: 'search.overviewHeroImage',
    overviewShortcuts: 'search.overviewShortcuts',
    overviewConsoleLines: 'search.overviewConsoleLines',
    overviewNotes: 'search.overviewNotes',
    serverStrip: 'overviewSection.strip',
  },
  terminal: {
    terminalScheme: 'consoleSection.scheme',
    terminalSkin: 'search.terminalFrame',
    terminalUserChoice: 'search.terminalChoice',
    terminalLineHeight: 'consoleSection.lineHeight',
    consoleHighlight: 'consoleSection.highlight',
  },
  signin: {
    loginLayout: 'signin.layout',
    loginImage: 'signin.picture',
    loginImageLight: 'signin.pictureLight',
    loginDim: 'signin.dim',
    loginLogoSize: 'signin.logoSize',
    loginLogoPlace: 'signin.logoPlace',
    loginTitle: 'signin.title',
    loginSubtitle: 'signin.subtitle',
    loginFooter: 'signin.footer',
    loginLinks: 'layout.login',
    loginLinksPlace: 'signin.linksPlace',
    loginButtons: 'signin.buttons',
    loginHeading: 'search.loginHeading',
    emailTemplates: 'layout.emailTemplates',
    emailSync: 'layout.emailSync',
    emailLogo: 'layout.emailLogo',
    emailFooter: 'layout.emailFooter',
  },
  motion: {
    motion: 'search.motionLevel',
    pageTransition: 'motion.transition',
    hoverLift: 'motion.lift',
    railMotionToggle: 'search.railMotionToggle',
  },
} as const satisfies Record<SectionId, Partial<Record<Field, ExtTranslationKey>>>;

/** The labels SECTION_FIELDS uses: keys without parameters, so `t(label, {})` takes any of them. */
type SettingLabel = { [K in SectionId]: (typeof SECTION_FIELDS)[K][keyof (typeof SECTION_FIELDS)[K]] }[SectionId];

/** Section `id`'s fields, each with its search label. */
export const sectionSettings = (id: SectionId) => Object.entries(SECTION_FIELDS[id]) as [Field, SettingLabel][];

export const sectionFields = (id: SectionId) => sectionSettings(id).map(([field]) => field);

/** `theme` with section `id`'s fields taken from `from`. */
export const withSection = (theme: ZoronTheme, id: SectionId, from: ZoronTheme): ZoronTheme => ({
  ...theme,
  ...Object.fromEntries(sectionFields(id).map((key) => [key, from[key]])),
});

/** Whether any of section `id`'s fields differ between `theme` and `base`. */
export const sectionChanged = (id: SectionId, theme: ZoronTheme, base: ZoronTheme) =>
  !sameTheme(withSection(base, id, theme), base);

/** Section `id`'s settings whose value differs between `theme` and `base`, with their search labels. */
export const changedSettings = (id: SectionId, theme: ZoronTheme, base: ZoronTheme) =>
  sectionSettings(id).filter(([field]) => !sameTheme({ ...base, [field]: theme[field] }, base));

/**
 * Whether `haystack` (a setting's label, tab and keywords, lower case) holds every word of the search `query`; `null`
 * for no match, else a rank (lower first): a label starting with the query, a label holding it, the rest.
 */
export function searchRank(query: string, label: string, haystack: string): number | null {
  const q = query.trim().toLowerCase();
  if (!q) return 2;
  if (!q.split(/\s+/).every((word) => haystack.includes(word))) return null;
  const l = label.toLowerCase();
  return l.startsWith(q) ? 0 : l.includes(q) ? 1 : 2;
}
