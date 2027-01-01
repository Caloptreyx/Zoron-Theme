# Working on this theme

Zoron is a Calagopus Panel extension (`dev.caloptreyx.zoron`, panel **1.2.2 or newer**): a Rust crate that stores
the theme, and a TypeScript frontend the panel compiles into itself.

## Layout

```
Metadata.toml                     package name, display name, panel version range
backend/src/lib.rs                Extension impl: routers, permissions, settings deserializer
backend/src/settings.rs           one opaque setting, `theme` (the editor's JSON, empty for the default look)
backend/src/routes.rs             GET /zoron/theme (public, `{ theme, version }`, ETag, 304) and the admin PUT
backend/src/boot.rs               GET /zoron/boot.css (public): the saved theme's first frame, which app.css imports
backend/src/permissions.rs        the `zoron-theme.update` admin permission; the PUT takes it or settings.update
backend/src/updates.rs            Admin → Updates: the newest GitHub release carrying the zip above the installed version,
                                  with every newer release's bullet points (Mint's checker; 10 minute cache, ETag)
backend/src/mail.rs               the panel emails: the opt-in Carbon layout (`mails/carbon.html`) and its colour sync
frontend/src/index.ts             entry: applies the theme, greeting, servers page, server routes, console hooks, sign
                                  in page hooks and previews, admin route
frontend/src/lib/theme.ts         the theme model, presets, normalizeTheme(), buildCss(), themeAttributes()
frontend/src/lib/color.ts         hex colour maths (mix, contrast, shades, hsl, OKLCH both ways, toHexColor)
frontend/src/lib/boot.ts          reads the theme /zoron/boot.css carries (`--zoron-boot-theme`, parseCssString())
frontend/src/lib/store.ts         paints the theme (with the visitor's terminal look), caches it, the editor's preview
                                  bridge, useZoronTheme()
frontend/src/lib/core.ts          every core (`@/`) import, in one place
frontend/src/lib/groups.ts        the server group queries the rail and the servers page share
frontend/src/lib/scrollers.ts     sideways rows (tab bars, chip rows): mouse wheel scrolling, the current tab in view
frontend/src/lib/grid.ts          the overview's snap grid: settle, move, resize, place, remove, fill gaps (pure)
frontend/src/lib/tiles.ts         server tiles: the default look, each user's own look (normalizeTiles(), pure)
frontend/src/app.css              imports styles/ in cascade order
frontend/src/styles/              static CSS keyed off html's data-zoron-* attributes, one file per area: fonts,
                                  page, shell, core, pieces, auth, overview, console, terminal, home
frontend/src/pages/ThemeEditor.tsx  Zoron Studio (a lazy chunk of its own, index.ts)
frontend/src/elements/editor/     sections/ (one file per Studio tab, SectionProps in types.ts), controls, mocks (the
                                  option drawings), fields.ts (each section's theme fields and their search labels),
                                  OverviewArrange.tsx and ConsoleArrange.tsx (the drag and drop canvases under the
                                  Overview and console tab's Customise, and on the stage in Arrange mode), Stage.tsx
                                  (what a section asks of the stage: each tab's preview page, ShownOn, Arrange mode,
                                  prefs)
frontend/src/elements/shell/      Zoron's navigation: Shell.tsx (dispatch; one `.zoron-shell` for rail, sidebar and
                                  dock, folding), Chrome.tsx (skip link, phone top bar, drawer and bottom bar),
                                  Panel.tsx (context panel), Rail.tsx (the rail, folders, drag and drop, rows for the
                                  sidebar), Side.tsx (the sidebar), Sections.tsx (folding sections), Block.tsx (the
                                  server block popover), TopNav.tsx (the top bar), nav.ts (core's sidebar nodes),
                                  folders.ts, options.ts and topnav.ts (pure rules)
frontend/src/elements/home/       the servers page: Home.tsx (page, HomeSwitch), ServerCard.tsx, HomeTable.tsx,
                                  Resources.tsx (usage bars and cells), home.ts (pure rules)
frontend/src/elements/tiles/      server tiles everywhere: useTiles.ts (the user setting), TileFace.tsx (icons, the
                                  glyph, a lone tile, the console's heading), TileEditor.tsx ("Customise tile")
frontend/src/elements/server/     the server overview: Overview.tsx (page, ServerHome), parts.tsx (the usage strip,
                                  status chip, section card, and the connect details the console's inspector shares),
                                  ConsoleTail.tsx (the console block), ServerStrip.tsx (the strip over the other
                                  server pages), overview.ts (pure helpers)
frontend/src/elements/console/    the console page: Console.tsx (the workspace, ConsoleSwitch), Telemetry.tsx (the
                                  command bar's figures), Inspector.tsx, QuickCommands.tsx (chips, the list, their
                                  storage), xterm.ts (hooks into every console's xterm), TerminalButtons.tsx (clear,
                                  download, and TerminalLook.tsx, the visitor's own scheme and frame), console.ts and
                                  telemetry.ts (pure)
frontend/src/elements/Greeting.tsx  the greeting above the servers list
frontend/src/elements/auth/       the sign in pages: AuthFrame.tsx (the layout around core's AuthWrapper, the logo,
                                  the body), auth.ts (`loginPlan`, `loginImageOf`; pure)
frontend/src/elements/LoginLinks.tsx  `loginLinks`: the chips on every sign in page, where `loginLinksPlace` puts them,
                                  e.g. a demo's shared login; edited in Studio's Sign-in & email tab
frontend/src/translations.ts      every user facing string (English)
tests/*.test.ts                   node:test cases for lib/theme.ts, lib/grid.ts, lib/color.ts, lib/terminal.ts,
                                  lib/tiles.ts, shell/folders.ts, home/home.ts, server/overview.ts, console/console.ts,
                                  console/telemetry.ts, editor/fields.ts, auth/auth.ts, and one per option set
                                  (sidebar-, server- and signin-options) (not shipped)
scripts/package.py                packs dist/dev_caloptreyx_zoron.c7s.zip locally, without panel-rs
```

## How the theming works

Nothing is baked in at build time. `buildCss(theme)` turns the saved JSON into CSS variables in one
`<style id="zoron-theme">`, and `themeAttributes(theme)` sets `data-zoron-*` attributes on html that pick the
variants in `app.css` (backdrop, texture, surface, sidebar, buttons, current link, motion, transitions, terminal
frame). Both are rewritten only when they change, so the editor repaints its preview live without a reload.

- The panel loads every extension's `app.css` even when the extension is disabled, so every rule there is scoped
  to `html[data-zoron…]`, which only a running Zoron sets. The exception is page.css's `html:not([data-zoron])`:
  the frames the browser paints before Zoron's script runs (a refresh waits about 150 ms for core's bundle), in the
  scheme core will show (panel 1.2.11's `theme-boot.js` sets `data-mantine-color-scheme` in the head); from 1.2.9
  index.html disables the stylesheet for a disabled Zoron; before, core disables it as its script starts, so that
  first frame is all it can touch.
- The first frame is the saved theme's. app.css starts with `@import url('/zoron/boot.css?first-frame')` (the query
  keeps vite's postcss-import from inlining it; the build hoists it to the top of the extension's CSS file), and an
  import holds the first paint until it has loaded. The route (backend/src/boot.rs, revalidated on every load, ETag)
  writes `--zoron-boot-bg`, `--zoron-boot-accent` and the backdrop and texture variables per scheme, which page.css's
  first-frame rules read with the default look's values as fallbacks, plus the backdrop, texture and image rules for
  `html:not([data-zoron])`. boot.rs mirrors `lightBase()`, the colour maths, `surfaceVars()`' fields, page.css's
  backdrop and texture rules and the defaults (Steel with nothing stored, Carbon for a stored theme's missing fields,
  as `normalizeTheme()` picks them): change those and boot.rs together; `backend/src/boot-cases.json` holds expected
  output that its Rust test produces and tests/boot.test.ts checks against `buildCss()`. It also carries the stored
  theme's JSON as `--zoron-boot-theme`, a CSS string the script reads (`parseCssString`, lib/boot.ts) before core mounts.
- Selectors in `buildCss` use `html:root` and `html:root[data-mantine-color-scheme=…]` to outrank Mantine's `:root`
  and core's pinned scheme overrides. Colours come from five values (two accents, background, surface, text);
  light mode takes the light trio and `lightAccent` where set and derives the rest (`lightBase()`; an empty
  `lightAccent` reads the dark accent onto the light page), so the light block's fills, tints, links, rings and the
  label on them follow `lightAccent` when it is set.
- `--button-bg` is the fill Mantine sets inline per colour, so the gradient only replaces accent buttons and the
  soft and outline styles keep red and green buttons their own colour. Text on accent fills is `accentInk()`,
  white or near black, whichever reads on the worst of the fills (both gradient stops with gradient buttons or
  pill links).
- Contrast: every indicator reads at 3:1 on the card and the page in both schemes, text at 4.5:1. Checked boxes, radio
  dots, slider bars and the switch paint with `--zoron-accent-ui` (core.css; Mantine's `--checkbox-color`,
  `--radio-color`, `--slider-color`, `--switch-color` on each root), text fields' edge is `--zoron-control-edge` and
  their focus a 2px `--zoron-accent-ui` outline drawn at once; page.css's focus ring (2px, offset 2px, never
  transitioned) covers links, buttons, check boxes, radios, tabs, switches and sliders. Where the accent fill (both
  stops with gradient buttons) is under 3:1 on the card or the page, buildCss gives solid and gradient filled
  primaries a 1px `--zoron-accent-ui` edge in that scheme. Light dimmed is the lightest of a few weights that reads at
  4.5:1 on the card, the page and a 4% ink tint of either. Status fills get dark labels where white cannot read, in
  both schemes whether the colour is set or not (Mantine's green filled is 3.45:1 under white). Links (Zoron's
  `.zoron-ov-link` and Studio's) take `--mantine-color-anchor`; `--zoron-accent-ui` is never small text.
- One system (page.css's static tokens, after taste-skill's system.md): one primary (the filled accent) and one
  secondary, `--zoron-secondary-bg/-edge/-hover` (the control fill, a 12% ink hairline, ink text), which Mantine's
  `default` and core's accent `outline` and `light` Buttons and ActionIcons take unless `aria-pressed` (core.css);
  green, red and grey ones keep their status colour; `subtle` stays the icon row look. On a fine pointer default
  buttons and fields are `--zoron-control-h` (36px), chips `--zoron-chip-h` (28px). Tone before shadow: cards inside
  the canvas rest flat (the inset sheen, `--zoron-card-shadow`), the canvas and the floating sidebar are hairline
  frames (`--zoron-canvas-shadow`), both none unless `shadow` is 'deep'; menus, sheets, drags and a lifted card keep
  `--zoron-shadow`. The third level (a card in a card, copy rows, address pills, command chips) is `--zoron-well`, a
  4.5% ink tint with no resting edge; "you are here" `--zoron-current-bg/-fg`. One heading scale: Mantine's h1-h5
  tokens at 28/20/18/16/16px (core.css), Zoron's page titles (the greeting, a server's name) on them as `.zoron-h1`,
  card titles `--zoron-card-title` (16px), figures `--zoron-figure` (20px), labels people read `--zoron-label`
  (13px). Core's TitleCard header is a transparent band over a hairline, core's EmptyState takes Zoron's empty recipe
  (pieces.css). Spacing: `--zoron-pad` (16px card padding), `--zoron-pad-lg` (24), `--zoron-gap` (16, card grids),
  `--zoron-stack` (24, a page's sections), all following `density`.
- Touch (`touchSize`, `data-zoron-touch`, Studio's Layout tab): under a coarse pointer power rows (overview header,
  server block, strip, console) and accent filled buttons are 44px, every other Zoron control (chips, copy address
  chips, nav entries, menu rows, Studio's controls, the servers page's menus and fields) 40px; 'large' lifts every
  Zoron target to 44px. These minimums are px floors (`max(2.5rem, 40px)`, `max(2.75rem, 44px)`), since `uiScale`
  and phones scale the root font. On a fine pointer no Zoron control is under 24px. Shadows Zoron paints use
  `--zoron-shadow-color`, never black.
- `linkStyle` (`data-zoron-links`, Studio's Layout tab): 'hover' is Mantine's underline on hover; 'underline' gives
  Mantine Anchors (not `underline='never'`) and `.zoron-ov-link` a 1px line at 35% of the link colour that turns full
  under the pointer or focus (a colour transition, none with motion off or reduced).
- The backdrop is `html::before` (light fields, blurred, drifting with a transform only) and the texture
  `html::after`; body is transparent. Glass blur is applied to outermost cards only; nested cards become wells.
  The first frame's fallbacks (page.css, for a failed boot stylesheet) are Steel's page and accent, no backdrop or
  texture.
- Core's PreviewCard (extension and egg library cards, panel 1.2.8+) opens a fuller copy of the card on hover; page.css
  pins it to the card's bottom edge and width so it grows upward and its footer (Configure, the switch, delete) never
  moves under the pointer. Core centres it and widens it 24px a side.
- Page transitions animate the routed page element inside core's Container (`#…-root > div > div:first-child`),
  without fill mode: fade 200ms, rise (6px) and zoom 240ms; the editor (fixed, full screen) is excluded because a
  transform would pin it to the column. A load plays none, nor Studio's section fade (`.zoron-pop`, 150ms, opacity
  only; the greeting has no entrance of its own, its page already plays one): `data-zoron-landing` holds them
  until the visitor's first pointer, key or history event, which marks what is then on screen `data-zoron-landed`.
  `motion: 'subtle'` plays rise, fade and zoom alike as a 150ms fade (`data-zoron-transition='subtle'`) and stops the
  backdrop drift; 'none' plays nothing.
- Hover and press (page.css tokens, after taste-skill's motion.md): hovers come in at 150ms and leave at 120ms, presses
  take 90ms, on one UI ease (`--zoron-ease-ui`; `--zoron-ease` only for entrances). Under a fine pointer a Mantine
  Button steps 1px up (`--zoron-step`); a press sinks buttons and chips 1px below rest at .985 (`--zoron-press`),
  tiles and rows only scale (`--zoron-press-tile`). The segmented power groups and Mantine's button groups set both to
  none and keep their tone press. A linked card (`hoverLift`) lifts 2px with an accent edge under a mouse or on
  keyboard focus, in 150 and out 120. Moving hovers wait for `(hover: hover) and (pointer: fine)`. Every duration
  is a page.css token (`--zoron-m-*`), every curve `--zoron-ease-ui` or `--zoron-ease`.
- Resting motion: reduced motion (the system's) and `motion: 'none'` (the theme's, or the visitor's rail switch) rest
  what Zoron draws and the core pieces it restyles, in one block in core.css written once per trigger (keep both
  alike): the press and step tokens are none, a press shows as a deeper tone (`--zoron-press-tone` over the fill, or a
  darker filled button or tile), transitions keep to colours and opacity (every `zoron-*` class, Mantine's buttons,
  dropdowns, tooltips, modals, drawers, switch knobs and indicators), so the side panel's slide, the rail's pill, the
  phone bar and Studio's tiles jump and menus fade. Zoron's two Drawers (the phone menu, the console's
  sheet) open with no transition (`useResting()`, lib/store.ts), and Studio's frame only animates its width after the
  stage's first measures have settled, never while resting.
- A first visit whose boot stylesheet failed and has no cached theme hides the page (`data-zoron-pending`) until the
  fetch settles, at most 1.5s.
- The look paints before core mounts. Core's entry awaits its startup requests (settings, and icons from 1.2.7)
  before it initialises extensions, showing its boot spinner meanwhile, so index.ts calls `bootTheme()` as the module
  loads: it sets Mantine's `data-mantine-color-scheme` as the provider will (the stored choice, `auto` resolved, else
  core's dark), paints the theme `--zoron-boot-theme` carried (no fetch then; it keeps the localStorage cache current
  for a load whose stylesheet fails, which paints the cache and fetches) and starts the theme's text fonts loading. It
  skips a Zoron that index.html's `inactive-extensions` meta lists (1.2.9+); on older panels a disabled Zoron is only
  noticed when core's first render into `#root` finds `startTheme()` (called by `initialize()`) never ran, and the
  paint is taken back.
- The default look is the Steel preset (`DEFAULT_THEME` spreads it, since 2.0): near neutral graphite one tone
  apart, a steel blue (OKLCH h250) that only marks what acts, flat solid surfaces, no backdrop, grain or glow, Geist
  and Geist Mono, a neutral light mode with its own `lightAccent`; with it `railFollowsNav`, `tileColors: 'even'`,
  `loginHeading: 'name'` and `linkStyle: 'underline'` are on. Carbon, the default before, is a preset. A stored
  theme was saved by Studio and has an `accent`: `normalizeTheme()` gives it `LEGACY_THEME` (Carbon and the 1.0.10
  option values) for any field it lacks, so no site that saved changes look (the `tileGlyphs` pattern). Presets set
  the light trio and `lightAccent` too (empty for those that derive light mode); Walnut and Signal also set the
  status colours, so their accent never sits beside a status of the same family. Zoron's own pieces follow the
  `design-taste-frontend` skill (taste-skill, installed for every agent on this VM in `~/.agents/skills`,
  `~/.claude/skills` and `~/.codex/skills`): one system (one primary and one secondary button, one card recipe, one
  radius family, one link look, one heading scale, two boxes deep at most), the gradient only where a preset asks for
  it, sentence case labels, no looping animation on idle content, one card per group of figures, no violet in the
  default look (tiles fold it out).

**`normalizeTheme()` is the security boundary.** The saved JSON is served to every visitor, the login page
included. Colours must be `#rrggbb`, numbers are clamped, choices are allow listed, `backgroundImage` must pass
`SAFE_URL` (http(s) or root relative, no quotes, parens, semicolons, braces, backslashes or spaces), unknown
fields are dropped. Never put a raw value into CSS or an attribute without it.

## Navigation: the rail, the sidebar, the dock and the top bar

`sidebar` picks the navigation. Zoron's own layouts (`ZORON_NAVS`, `isZoronNav()`: 'rail', the default, 'sidebar',
'dock' and 'top') are a `Sidebar.addRenderInterceptor` (index.ts): `Shell` returns core's element for core's layouts
('floating', 'docked') and on `/oobe` (the setup wizard's sidebar lists its steps), and otherwise renders its own
navigation from the props core gave the Sidebar: `TopShell` (TopNav.tsx) for 'top', one `.zoron-shell` (Shell.tsx;
`data-nav`, `data-frame`, `data-collapse`, `data-open`) for the other three. With core's element it still sets
`data-zoron-page-power` on html while `pageOwnsPower()` holds, so the server block in core's header (floating,
docked) drops its power row too. Every Zoron layout starts with `SkipLink` and shows `PhoneChrome` (Chrome.tsx)
below lg: the phone top bar, the drawer with Rail and Panel, and the `phoneNav: 'bar'` tab bar. The rail's options
(`railServers`, `railServerCount`, `railSearch`, `railAdmin`, `railLinks`, the scheme and motion switches,
`railFollowsNav`, `phoneNav`) apply to every Zoron layout. Look presets never change `sidebar` (`applyPreset()` keeps
the base's; it stays in PresetLook for stored custom presets); layout presets do.

- 'sidebar' (Side.tsx): one labelled column, 232/264/304px by `railPanelWidth`: app mark and name, search, Home,
  Admin, then the area's page links (`panelNodes`, the server block on a server's pages) and the servers (the rail's
  entries drawn as rows: folders fold, menus and drag and drop come along) in the order `navOrder` gives, then the
  footer (pinned links, account row opening core's account menu, the scheme and motion switches, the fold button).
  Folded it is a 72px icon column with tooltips, short rules for section labels and the server block behind its tile.
- 'dock': the rail with the area's page links as tiles above the servers in one scrolling list, separators between
  groups, one shared tooltip naming the icon under the pointer or focus (accessible names kept), names under the icons
  with `railLabels`. The server block sits behind the server's tile with a state dot (Block.tsx, a popover holding
  core's header nodes), at the list's head or foot by `serverBlock`.
- `navCollapse` (rail and sidebar): 'toggle' (the button, kept per visitor in `zoron:panel`, starting per
  `railPanelDefault`); 'hover' (rests folded and opens over the page, so the canvas never moves, while the pointer is
  over it or keyboard focus is inside; a mouse click's focus doesn't count; folds about 280ms after leaving; on touch a
  tap opens it and a tap outside closes it; transform and opacity only, instant while resting); 'never' (always open,
  no button).
- `navGroups: 'collapsible'` (Sections.tsx): core's labelled `Sidebar.Divider`s become fold buttons (`aria-expanded`,
  a chevron) over the links up to the next labelled divider; folds kept per area in `zoron:nav-sections` (never in
  Studio's preview frame); arriving on a page inside a folded section unfolds it.
- `serverBlock`: 'top' pins core's server block above the menu, 'bottom' above the footer (the rail's panel then gets
  a "Server" heading on top).
- `navFrame: 'floating'`: the navigation is one card 10px from the window's edges and the canvas keeps 10px gutters
  (lg and up).

### The top bar

`sidebar: 'top'` (TopNav.tsx, topnav.css, pure rules in topnav.ts) in `topNavStyle`:
- 'bar': a full-width sticky bar with a hairline: the app mark and name, Servers, Admin (`railAdmin`), on server
  pages a server chip (tile, the visitor's name for it, a state dot) opening core's server block in a popover, the
  area's page links (core's nodes, permission wrappers kept, text only; `fitLinks`/`moreStart` measure before the
  first paint and send what doesn't fit into a More menu, lit while the current page is in it; section rules are
  hairlines, labels head their links in the menu), then search, pinned links, the scheme and motion switches, "Jump to
  a server" (folders, loose servers, All servers) and the avatar (core's account menu, as the rail's).
- 'centred': the same content as a floating card 10px inset (frame radius, card surface, glass blur), the links in a
  pill centred on the window (`centredRoom`).
- 'tabs': a slim first row (mark, Servers / Admin / the current server's tile and name, actions, avatar) and a second
  row with core's server block in row form, then the page links as a sideways scrolling tab row (`SCROLLERS` in
  lib/scrollers.ts), section labels as quiet group labels, the current tab underlined.
- 'rail': Zoron's `Rail` at full height with no panel or toggle, and a bar across the content column with the server
  block and the fitted links.

Under the bar core's layout row becomes a column (a grid for 'rail') and the content is the rounded canvas with 10px
gutters. Row heights are fixed per style (bar 56; centred 54 plus its inset; tabs 52 + 52, the second 60 under a
coarse pointer; rail 56, 64 coarse) and `--zoron-topnav-h` comes from CSS on the first frame (html `:has()`), so
nothing shifts as links load (core's link spinner is hidden in the row); it offsets core's sticky headers and
`scroll-padding-top`. The server block (`serverPlace`: a chip for 'bar'/'centred', a row for 'tabs'/'rail') takes
the panel's `data-page-power` rule, so power never shows twice. `contentWidth: 'contained'` lines the bar's content up
with the 80rem page. Every control is 44px under a coarse pointer.

### The rail

- The rail: a "Skip to content" link first (focuses the router's content column), app icon, search (core's quick
  actions store, `setOpen`), Home and Admin (`isAdmin`), the user's server groups as folders, then up to
  `railServerCount` servers in no group (`getServers(1)` minus every group's `serverOrder`), the site's pinned links,
  the scheme and motion switches, the panel toggle (`zoron:panel` in localStorage) and the account avatar. Home is not
  lit on `/account` pages; the avatar is. The avatar opens core's account menu (the account, colour scheme, address
  redaction, logging out) by sending a right click to core's own account card (`Sidebar.Footer`, `accountCards()` in
  nav.ts), mounted hidden in the rail; without that card it goes to `/account`. In the phone drawer, and on the
  desktop with `railLabels`, the rail names each entry under it (`data-labelled`, captions as in a tab bar, so the
  panel keeps its room; a long label such as the panel toggle's gets a short `caption`). Zoron's tooltips
  (`classNames.tooltip` `zoron-tip`, the floating label, not its trigger) are hidden without hover, so a tap never
  leaves one stuck.
- The rail options (Studio's Layout tab: each group shows for the layouts it applies to, core's layouts get a note
  instead). `railFollowsNav` (on for the default look; Carbon's off): the
  current entry takes `navStyle`'s look (`data-current` on the rail: Home and Admin as the panel's links, with 'bar'
  and 'subtle' "you are here", the `--zoron-current-bg` tint with `--zoron-current-fg` ink, 'bar' adding the
  `--zoron-accent-ui` edge pill; tiles and folders keep their colour with that style's ring, halo, accent edge bar or
  quiet ring); off, the gradient square and the accent ring. Every rail entry is a 44px tile rounded by the tile ratio
  (below), with no radius morph: hover and current change its tone, the edge pill (always 28px) shows by `scaleY`
  (hovered under a fine pointer .43, current 1), a press takes `--zoron-press-tile`. `railPanelDefault`: how the panel
  starts until the visitor toggles it (the toggle then stores 'collapsed' or 'open'; an older browser with no key reads
  as never toggled); Studio's frame neither reads nor writes the key, so the preview follows the draft.
  `railPanelWidth`: 224, 256 or 296px (`--zoron-panel-width`). The width never animates: closing, the body slides out
  under the rail (`--zoron-m-panel`) and the width then drops in one step (a zero length transition delayed by the
  slide); opening, the width is there at once and the body slides in.
  `railServers`: groups and loose servers, groups only, or none (`railList()` in options.ts); `railSearch`,
  `railAdmin` (core's account menu keeps its Admin link). `railLinks` (as `loginLinks`, LinksField.tsx edits both,
  icons from LoginLinks.tsx): root relative ones are router links, the rest open a new tab and say so to screen
  readers. `railSchemeToggle`: the other scheme in one press (Mantine's `setColorScheme`, leaving 'auto'), opening
  out from the button in a view transition as core's menu does, unless motion is off or reduced. `railMotionToggle`
  (Studio's Motion tab): a "Reduce motion" switch beside it (`aria-pressed`, the accent tint while on), kept per
  browser in `zoron:motion` ('reduce' or absent, `parseMotionPref`); store.ts paints the theme through
  `withMotionPref()`, which makes `motion` 'none' for that visitor while the rail offers the switch, without writing
  the theme. Studio's frame neither reads nor writes the key; a press there lasts while the frame does.
- Server tiles (lib/tiles.ts, elements/tiles/): by default a glyph for the game the server's egg runs (`gameGlyph()`:
  `GAME_GLYPHS`, ordered patterns over the egg's name covering Caloptreyx/game-eggs, the stock Pterodactyl and Pelican
  eggs and common runtimes; first match wins) while the theme's `tileGlyphs` is on (Studio's Pages tab; on for the
  default look and new saves, off for a theme saved before 1.0.10, which has an `accent` but no `tileGlyphs`), else the
  initials (two words' first letters, or a lone word's first two characters: "Survival" is "Su"), on a muted gradient
  of a hue hashed from the real name (`serverTile`, `nameHash`). The hashed hues are folded out of the violet band
  (OKLCH h270 to 330; `foldHue()` mirrors an HSL hue inside its band to the nearer side, the band measured for each
  colour: the tile's two stops, the folder's), so every name outside it keeps the colour it had before 2.0.
  `tileColors` (`tilePaint()`): 'hash' is that; 'even' (the default look's; saved themes without the field read
  'hash') paints a default tile flat (both stops one colour) at `oklch(0.53 0.10 H)`, H the OKLCH hue of its 'hash'
  colour's first stop (`toOklch`/`oklchToHex`, lib/color.ts; out of sRGB the chroma gives way), a step darker for a hue
  until its white glyph reads 4.5:1 (none needs it at 0.53: 4.98 to 5.61), cached per hue, and a folder at
  `oklch(0.72 0.09 H)` of its own hash colour, so every server and folder keeps its colour family at one lightness;
  'accent' paints default tiles and folders in tones of the accent (its hue, a muted saturation
  no higher than its own and a lightness from the name's hash). `tileLogos` (with `tileGlyphs`; Studio disables it
  without) gives an egg whose glyph is a generic one (robot, database, globe, terminal) its product's real logo
  (`gameLogo()`: `RUNTIME_LOGOS`, a Discord bot before its language), on a near white tile so its colours read (with a
  hairline in light mode, so it holds its edge on a white card):
  the CC0 marks of gilbarbara/logos, optimised SVGs in `frontend/src/assets/logos` (sources in its LICENSES.md),
  imported in TileFace.tsx, so vite ships each as a hashed asset or a data URL. `tileLook(theme, egg)` gathers the
  glyph, logo and paint every caller passes to `serverTile`; `useTileOf()` and `useFolderColor()` read the theme.
  Every tile, wherever it shows (rail, folder previews, servers page cards, compact and list rows, the overview's
  header tile and its button, the strip, the phone bar, the drag ghost, the tile editor's preview, Studio's samples),
  rounds at `size × --zoron-tile-ratio` (buildCss: radius / 44, at most 0.5), so a 44px tile matches the card radius.
  Each user may give a server their own name (1 to 32 characters, one line, no control or bidi characters), icon
  (`TILE_ICONS`, FontAwesome solid, mapped in TileFace.tsx; or `'initials'`, which keeps the initials where the default
  would be a game glyph; either drops the logo, as a colour does) and colour (`TILE_SWATCHES`, the tiles' own range
  without violet, or any `#rrggbb`), in core's user settings, account scope, under
  `zoron::server_tiles` (uuid to `{ name?, color?, icon? }`, at most 300 servers, the oldest edit dropped). Core's
  `useUserSetting` reads it through a zod schema that is `normalizeTiles()`, so a missing or malformed value reads as
  defaults. Core's setter only logs a refusal (a value over the panel's size limit, 16 KiB by default; an
  impersonating admin), so `useSaveTile` shows the new map at once from its own pending copy, sends it with
  `updateUserSettings`, then hands it to core's store (`setUserSetting`, which syncs it once more); a refusal drops
  the pending copy, so the saved map shows again, with core's toast. The look applies to rail tiles, folder previews
  and the drag ghost, the servers page cards, the overview header and the console's command bar; tooltips and menus
  use the custom name; core's own UI keeps the real one. "Customise tile" (TileEditor.tsx: live preview, name with
  the real one as placeholder, searchable icon grid, swatches and a custom hex, Reset to default) opens from a rail
  tile's menu, a servers page card's menu and the overview header's tile.
- Folders are core's own server groups (also made on the dashboard's Grouped Servers tab), Discord style: closed, a
  rail tile previewing the first four tiles and ringed while one of its servers is open; open (`zoron:folders`
  in localStorage, uuids), the folder head and its servers on a tinted column rounded as its tiles. The rail fetches
  the groups into core's
  `useUserStore().serverGroups`, which the dashboard edits in place, so renames, reorders, moves and new groups show
  at once; each folder's servers are fetched under `[...queryKeys.user.servers.all(), groupUuid, …]`, the prefix
  core's drag and drop invalidates. Empty groups are hidden.
- Drag and drop (`@dnd-kit/core`, a direct panel dependency; mouse after 6px, touch after a 250ms press): a server
  onto a loose one creates a group of the two ("New group", put after the other folders), onto a folder appends it,
  onto the upper or lower half of a server in an open folder takes that place (a reorder within the folder, or a
  move from elsewhere), onto the free space takes it out; a group emptied that way is deleted, as Discord drops an
  empty folder. A folder (closed, or an open one by its head) dropped on another's upper or lower half reorders the
  folders (`updateServerGroupsOrder`). `dropPart()`/`dropAction()` in folders.ts decide from the target and the
  pointer's place on it, refusing no-ops, a full group or a duplicate as core does; the collision check prefers a
  server over the folder around it over the free space, and a dragged folder only sees folders. A ring marks "onto",
  a bar in the gap marks a place. `useGroupEdits` writes core's store first, then the API, and reloads the groups
  on failure. A drag swallows the click that ends it. A folder's menu (Move up, Move down, Rename, 2 to 31 characters
  as core allows; Ungroup, confirmed) and a server's (Customise tile; Move up and Move down in its open folder, Move
  to group…, a dialog of the other groups and a new one, Remove from group) open on right click or the context menu
  key, or when a finger holds one and lets go without moving (iOS sends no contextmenu). The moves are the keyboard
  path for drag and drop: `stepAction()` and `dropAction()` give the same actions a drop would.
- The context panel (`id='sidebar-content'`, so app.css's link styles apply) lists `panelNodes(header, children)`:
  core's header and menu flattened (Mint's `flatten`), in core's order, wrappers kept (`ServerCan`, `AdminCan`),
  minus what the rail covers (the logo `NavLink`, `QuickActionsTrigger`, links to `/` and `/admin`) and the plain
  dividers that leaves stranded. What is left of core's header (the server block) is pinned above the scrolling
  menu, as in core's sidebar; its power row is restyled as the console's quiet segmented group, and hidden where the
  page has its own power (`pageOwnsPower()`, `data-page-power`: the overview, a console with power, and with
  `serverStrip` every other server page). Core's footer (server switcher, account card) is not shown: quick search and
  the rail's avatar cover it. Nodes are
  matched by component identity, so a core rename shows up as a duplicate, never a missing link. The menu and the
  rail's servers fade at an edge while there is more to scroll that way (a scroll driven animation of two
  registered properties, so browsers without it, and lists that don't scroll, show no fade).
- Below lg (a `page` container query, like core's) a sticky top bar (menu, app, search) replaces it; its menu opens
  rail and panel in a Mantine Drawer (`min(360px, 100vw - 3rem)`, the panel filling what the rail leaves), closed
  on navigation and when quick actions open, as core's drawer is. Since core's sidebar never mounts, the shell sets
  core's `hasMobileNavbar` as it would (panel 1.2.4; `useRelativePageStore` in core.ts, typed loosely so 1.2.2
  builds), so pages hoist their title into the top bar, where it replaces the app's name beside the mark, and hide
  it below lg. `phoneNav: 'bar'` moves Menu and search out of the top bar (`data-phone-bar`, which keeps the title)
  into a fixed tab bar along the bottom edge (Home, the server the page is on with its tile from core's server store,
  search, Menu opening the same drawer; 52px targets, padded by `env(safe-area-inset-bottom)`); the content column
  leaves it room, and it slides away while core's `useVisualViewportBottomInset()` says the on-screen keyboard is up.
- app.css makes the router's content column (`.zoron-shell ~ #…-root` or `.zoron-topbar ~ …`, so virtual windows
  without a sidebar are untouched) a canvas (`--zoron-canvas`) on the frame radius (`--zoron-frame-radius`, the card
  radius + 4, as the phone drawer's open edge), behind a hairline, its shadow `--zoron-canvas-shadow` (none unless
  `shadow: 'deep'`), with `overflow: clip`, which rounds the
  sticky page headers without making it a scroller; core's floating and docked sidebars get the same canvas from lg
  up (`#sidebar-desktop ~ #…-root`; below lg core's own phone menu keeps the page as core lays it out). Page tabs
  (core's SubNavigation and others) become a pill bar.
- Sideways scrollers (core.css, lib/scrollers.ts): that pill bar and Zoron's chip rows (the servers page's filters,
  the console's quick commands and its toolbar's buttons) are one row each, scrolling sideways with no scrollbar. A
  trackpad scrolls them natively; `watchSideScrollers()` gives each a wheel listener that turns a vertical mouse wheel
  into sideways scrolling until the row's end (then the page scrolls), and scrolls a tab bar to its current tab
  (`data-active`) as it mounts or changes. Found by one MutationObserver on body, coalesced per frame, which skips
  xterm's churn. An edge fades while there is more that way (scroll driven); browsers without scroll driven
  animations get a thin scrollbar instead, except with a coarse pointer. Both lists must match. Their
  `scroll-padding-inline` (the rail's lists `-block`) is the fade's width, so a control focused by Tab lands clear of
  the fade; the chip row has 4px of block padding for the focus ring, and the underline and segmented tab rows draw
  the ring inside the tab.

## The servers page

`homePage` (on by default) replaces core's two server lists (`/` and `/grouped`, or `/all` when grouped is the
start page) with one page. Core's routes are not interceptable, but both lists render `AccountContentContainer`
(hookable) with their own registries: the render interceptor in index.ts matches those registries
(`window.extensionContext…pages.dashboard.home.containerAll`/`containerGrouped`, read at render time) and
`HomeSwitch` clones core's element with `hideTitleComponent` and Zoron's page as its children, so the page title,
padding and every extension's slots (the greeting among them) stay. Core's list component still mounts and fetches
its first page; that is the cost of not owning the route.

- Data: every server the user lists, up to 10 pages of core's 26 (`loadServers`, a note says when there are more);
  an admin's "other users' servers" switch is core's own setting (`useServerListShowOthers`). A group chip shows that
  group through `useGroupServers` (lib/groups.ts, the rail's query and cache). Live state is core's store
  (`serverResourceUsage`); the page subscribes to every node its servers live on while it is open. Resource usage
  shows only in the 'table' and 'detailed' layouts (picked by the admin or the visitor); the others show none.
- home.ts: `phaseOf` (suspended, failed, installing, restoring, transferring outrank the power state; no usage reads
  offline), the status filters and their counts, the sorts (`SORTS`: your order, name, status, game, node, address,
  CPU, memory, disk, uptime; picking the current one reverses it, stored as e.g. `cpu:reversed` in `zoron:home-sort`;
  names A→Z and figures largest first; no address or no figures last), `figuresOf`, `parseLayoutPick`/`homeLayoutOf`
  (the layout shown), `sectionsOf` (sections by `homeGroupBy`) and `boardOf` (the board's columns). The search also
  matches the node's name.
- Layouts (`homeLayout`): 'cards' (the card grid), 'compact' (a denser grid of small cards from 13rem: tile, name,
  game, the state as a dot and text; power only in the menu) and 'list' (one card, a container `zoron-home-list`, with
  a subgrid row per server in columns shared across rows: tile, name, status, address, uptime, power, menu; under
  46rem of its width the address and uptime drop, under 28rem the power buttons too); 'table' (HomeTable.tsx, a real
  `<table>` in one card: select, tile and name, status, game, node, address, CPU, memory, disk with a thin bar against
  the limit, uptime, power, menu; headers are sort buttons with `aria-sort`; columns drop as the table narrows, node
  first, the status word last; sections are heading rows); 'detailed' (large cards with CPU, memory and disk bars
  against limits, the overview's bar look and `percentOf`/`levelOf`); 'tiles' (64px launcher tiles, name and a state
  dot under each, select and menu as corner badges under the pointer or focus, a tap selects while anything is
  selected); 'board' (columns by state: running, starting or stopping, offline, needs attention only when some server
  does; compact cards; the columns scroll sideways inside the board, and stack at 820px and below; sections are
  ignored there). With `homeLayoutChoice` (on by default) a layout menu beside the sort lets each visitor pick their
  own, kept in `zoron:home-layout` (`parseLayoutPick`); `homeLayoutOf(theme, pick)` decides. Studio's preview frame
  neither reads nor writes the pick: one made there stays in memory and gives way as soon as the draft's `homeLayout`
  changes. Every layout opens a server's menu on right click, the context menu key or a 500ms hold.
- Sections (`homeGroups`, off by default, by `homeGroupBy`): 'folder', with no group chip picked, not showing other
  users' servers, and some shown server in a group, one section per group in the groups' order (a folder colour dot,
  the name, a count), then "Other servers" for the ungrouped (with the default sort a group follows its `serverOrder`,
  other sorts apply within each section; a server in several groups shows in each); 'node' and 'game' one section per
  node or game (the egg name, case ignored, the glyph shown where `gameGlyph()` knows it), in name order, also with a
  group chip picked or other users' servers shown. Empty sections are left out.
- ServerCard (a `layout` prop; every layout shares one set of power rules, menu and dialogs): the name is the link,
  stretched over the card (`::after`), so the controls above it (`.zoron-home-raise`) stay real buttons. A name of the
  user's own (server tiles, above) is the title, the real one quiet before the game; the search matches both and the
  name sort uses the shown one. Power buttons follow core's rules: the server's permissions plus the role's, nothing
  while installing, restoring, transferring, suspended or in node maintenance; kill only while stopping, confirmed.
  Power goes through core's `useBulkPowerActions` (its toasts), add to group through core's `ServerAddGroupModal`.
  Stop and restart wait 4 seconds behind a toast with Undo (the button turns into Undo too; kept per server outside
  the cards, so leaving the page doesn't cancel one); in Studio's preview frame every power action asks first. The
  tile's glyph is white, or black on a light tile (`ink`, `--zoron-tile-ink`). The tile turns into a check box; any
  selection brings up core's `BulkActionBar` and a "Select all shown" chip beside the title. Phones fold the sort and
  layout into one View menu beside the search; touch targets are 44px under a coarse pointer.
- One system on the page: chips at `--zoron-chip-h` (28px on a fine pointer), the sort and layout menus at
  `--zoron-control-h`, card padding `--zoron-pad`, grid gaps `--zoron-gap`, the page stack `--zoron-stack`, the card
  title `--zoron-card-title`, the status chip, uptime and counts at `--zoron-label` (13px). The address to copy is the
  third level: a `--zoron-well` tone with no resting edge, an accent edge under the pointer or focus.

## The server overview

`serverOverview` (on by default) makes Zoron's overview the page a server opens on. A server route interceptor in
index.ts replaces core's console route at `/` with one route whose element is `ServerHome` (the overview, or core's
console when the setting is off, read with the theme hook so Studio switches it live) and whose name, icon and
`activeMatches` are getters on `currentTheme()` (resolved when the sidebar renders), and adds core's console again at
`/terminal`, filtered to when the overview is on. Core's console route lights on its subpages (`/console/history`,
`/console/crashes`, panel 1.2.9): with the overview on only the Console link keeps those matches, so Overview and
Console are never both current. `/console/popout` keeps no named parent, so it stays reachable. An egg with a
custom sidebar order (egg configurations) lists routes by path: `/` there shows as Overview, and Console appears only
once the admin adds `/terminal` to that order (core's editor lists it, since it runs the interceptors too). While the
server installs, restores, transfers or is suspended for the visitor (core's `isConflictingState`), core's
`ServerStateGuard` blocks every server page but `/` and the popout; `ServerHome` then shows the console there instead
of the overview, keeping the install log reachable.

- Resource history: the interceptor notes whether the panel has core's `/console/history` route (`corePages` in
  lib/routes.ts; only a sighting sets it, as core also runs the interceptors over partial route lists for quick
  actions and egg configurations); where it does, the overview's header may have a Resource history shortcut, and
  the console's figures end with a history link (Telemetry.tsx, held at the row's end outside the wrapping figures).
  Core's own link lives in its charts, which Zoron's console drops.
- Header shortcuts (`overviewShortcuts`, default Console and Resource history, today's two): buttons beside power in
  the theme's order, from `OVERVIEW_SHORTCUTS` (console, history, files, backups, databases, schedules, settings). Each
  shows only with the permission core's route for it asks (`SHORTCUT_PERMISSIONS`, overview.ts, through
  `useServerCan`) and, for Resource history, where the panel has the page; `shownShortcuts` filters, `SHORTCUT_PATHS`
  maps them under the server's base (the console is `/terminal`).

- Data: the server, its power state and its live stats are core's server store (`useServerStore`, fed by the
  server's websocket). Activity, backups, schedules and allocations are fetched under core's query keys plus
  `'zoron-overview'`, so core's own pages' changes refresh them; each needs its page's permission (`useServerCan`)
  and its part is left out without it, and nothing is fetched for a block the theme hides. Databases are not
  fetched (core's list includes passwords).
- Power is core's own `ServerPowerControls` (websocket, kill confirmation, other extensions' power buttons), in
  `.zoron-ov-power`: the server block's quiet segmented control (shell.css), core's filled stop square drawn as an
  outline, on the `default` buttons' fill (`--zoron-power-fill`) so it matches the shortcuts beside it.
- The blocks sit on a snap grid, `overviewGrid` (lib/grid.ts): `{ block, x, y, w, h }` per shown block (usage,
  activity, connect, glance, extensions, console, commands, notes; one not on it is hidden) on 12 columns, `w` 3 to 12,
  `h` 1 to 4 rows, rows as tall as their cards. normalizeTheme() allow lists, de-duplicates, clamps and settles it
  (`settleGrid`: no overlaps, every block as high as it fits, so no empty rows). The default grid and the grids of
  themes saved before the grid (`overviewSections` and `overviewLayout`, which normalizeTheme() turns into the grid
  they drew) only ever hold `CLASSIC_OVERVIEW_BLOCKS`, the five blocks there were then, and only the three templates
  there were; the console, commands and notes blocks join from Studio's tray or templates. `overviewTemplate` lays
  out the shown blocks in reading order: 'split', usage across and activity 7 columns wide (at most 4 rows tall)
  beside a column of the blocks listed next to it; 'stacked'; 'wide', usage and activity across and the cards between
  them side by side, at most four a row at whole equal widths; 'focus', usage across and the console 8 columns wide
  (as tall as the column, at most 4 rows) beside a column of the rest led by the quick commands, overflow in shared
  rows under it; 'dashboard', usage across, then the console and the rest two a row. 'focus' and 'dashboard' add the
  blocks they are built around (usage, the console; for 'focus' the commands) when they are missing. The extensions
  block always takes a row of its own. Each template applied to its own result gives it back, so Studio reads it as
  picked. The page renders `visibleGrid(grid, allowed)` (overview.ts: a block the visitor may not see is dropped and
  its neighbours widen over the gap, `fillGaps`) as one `.zoron-ov-grid` of `.zoron-ov-cell`s in reading order, each
  with whole number custom properties (`--zoron-col`, `--zoron-span`, `--zoron-row`, `--zoron-rows`) that app.css
  uses from 64rem; below, one column in reading order. Cards stretch to fill their cell, so neighbours share edges;
  Recent activity does not (`data-block` on the cell): it ends after its rows and its "All activity" footer link, so
  a new server's one entry is not a tall empty well.
- The console block (ConsoleTail.tsx, `control.read-console`, or `control.console` before panel 1.2.11): the newest
  `overviewConsoleLines` (8 to 20) lines, live and read only, in a mono well that keeps that many rows' height and
  puts the newest at its foot. It listens on core's
  server websocket (`SocketEvent.CONSOLE_OUTPUT` and `DAEMON_MESSAGE`, as core's console does) and, once connected,
  sends `SEND_LOGS` as core's console does when it mounts (the daemon answers that socket alone, and no console is
  mounted beside the overview), so it opens with the log's last lines; a reconnect starts over. It keeps
  MAX_OVERVIEW_CONSOLE_LINES whatever the setting, so Studio's slider sends nothing; bursts are drawn once a frame.
  `plainLine` (overview.ts) strips escape sequences, keeps what a carriage return leaves and drops control characters;
  `appendLines` splits and trims. Addresses are masked with core's `redactConsoleLine` while the visitor redacts them.
  A click on the well (not one ending a selection) or the "Open the console" link goes to `/terminal`; connecting,
  offline and empty states say so.
- The commands block (`OverviewCommands`, QuickCommands.tsx, `control.console`): the site's `consoleCommands` (marked)
  and the visitor's own as buttons, whatever `consoleChips` is, with the chips' sender (disabled with the reason while
  the console can't take one; confirmed first in Studio's preview frame) and a last button opening `CommandsEditor`
  in a popover. The notes block: `overviewNotes` (plain text up to 1000 code points, `plainText()` with line breaks,
  rendered as text with `white-space: pre-line`), left out while empty.
- The extensions block is core's console `statCards` and `statBlocks` slots, where other extensions put their cards
  (the details panel shows them too), in a wrapping grid; it is left out while no extension adds any.
  `overviewExtensions` (on by default) keeps it in step: normalizeTheme() adds it at the bottom of a grid that lacks
  it while the flag is on (so grids saved before it get it) and takes it out while it is off; Studio sets the flag
  from the grid on every change.
- The rest of the theme shapes it too, read with `useZoronTheme()` so Studio's preview follows each draft:
  `overviewUsage` ('bars' against the limits, the fills scaled with `scaleX`, gliding only with motion on;
  'graphs', sparklines of the last minute from the console's `useTelemetry` and `sparkPath`; 'numbers', the figures
  alone and larger; 'rings', an SVG ring meter before each figure with a limit, a circle of `pathLength` 100 whose
  dash offset is `ringOffset`, the percentage mono in its middle, amber and red as the bars; the network stands
  alone); the network is a rate in every style, as in the console. Limits read as the console's do
  (`useLimits`, Telemetry.tsx: CPU in cores, `coreCount`; memory and disk by `formatBytes`, one decimal, "1.3 GiB"),
  `overviewActivityCount` (3 to 20 of the 25 core's first page holds), `overviewHeader` ('plain'; 'banner': the
  head in a card tinted with the accent and a larger tile, the tint between the two accents only with gradient
  buttons; 'compact': one line of tile, name, state, the address to copy, the shortcuts and power; 'hero': the head at
  the foot of a tall card over `overviewHeroImage`, SAFE_URL checked and set inline as `--zoron-hero-image`, under a
  veil of the page colour, or a wash of the two accents without one, the text in the page's own colour) and
  `overviewDescription`.
- The server strip (`serverStrip`, off by default; ServerStrip.tsx): core's `ServerContentContainer` is hookable, so a
  render interceptor in index.ts puts `ServerStripSwitch` around every server page's container: above it, a slim card
  of the tile and name (a link to the server's first page), the status chip, the address to copy, the uptime and
  core's `ServerPowerControls` in `.zoron-ov-power`, except where `stripShown(pathname)` says no (the first page and
  `/terminal`, whose headers have all that), in a virtual window or a fullscreen page. Under 44rem of its own width
  the address and uptime drop out, under 30rem the state is its dot; power is 44px tall under a coarse pointer. The
  shell's server block hides its power on those pages too (`pageOwnsPower`).
- One system on the overview: the server's name is the page title (`.zoron-h1`), the stack `--zoron-stack`, the grid
  gap `--zoron-gap`, section padding `--zoron-pad` (the banner and hero `--zoron-pad-lg`), 'numbers' figures at
  1.2 × `--zoron-figure`, under the page title. The third level is a tone: the copy rows, the address chips (compact
  head, strip), the console tail and the command buttons drop their resting edge for `--zoron-well` and show an
  accent edge under the pointer or focus (the site's commands keep a faint accent edge as their mark, the editing
  one a dashed hairline); commands and address chips are `--zoron-chip-h` on a fine pointer.
- overview.ts: `eventLabel` (`server:power.start` reads "Power start"), `timeAgo`, `percentOf`/`levelOf` for the
  bars, `ringOffset`, `newest`, `visibleGrid`, the shortcuts, `plainLine`/`appendLines`, `stripShown`, and the arrange
  canvas's geometry: `BLOCK_SIZE` (a block added from the tray: the console 8 by 2, commands 4 by 1, notes 6 by 1),
  `snapCell`, `snapSize`, `dropGrid`, `nudgeItem`.

## The console

`consolePage` (on by default) replaces core's console page wherever core shows it: `/terminal`, and `/` when the
overview is off. The route interceptor in index.ts gives both a `ConsoleSwitch` around core's element, read with the
theme hook so Studio switches it live; `/console/popout` stays core's. The page's own settings (`consoleMetrics`,
`consoleGraphs`, `consoleBar`, `consoleFooter`, `consoleChips`, `consoleInspector`, `consoleDetailsOpen`,
`consoleDensity`, `consoleCommands`) are read with `useZoronTheme()` in the components, so Studio's preview follows
each draft. Themes saved before 1.0.6 had `consoleInspectorOpen` (true is 'wide', false 'asked') and
`consoleQuickCommands` (false is chips 'off'; true with chips 'off', which then meant the Commands tab only, is
'panel'); normalizeTheme() maps them over. An empty `consoleMetrics` takes the figures out of both bars, so picking
none and hiding the piece are the same thing.

- The page is one workspace: a single surface (`.zoron-con`) from where it starts (`--zoron-con-top`, measured when the
  page's height or the window changes) to the viewport's bottom, at least 24rem, shrinking above the on-screen
  keyboard as core's terminal does (`useVisualViewportBottomInset`); no cards around or inside it. A card inside the
  canvas, it rests flat (hairline and tone; `--zoron-card-shadow`, none unless `shadow: 'deep'`). It is wrapped in
  `ServerContentContainer` with core's title and container registry, so other extensions' container slots stay.
  Core's three charts are dropped.
- The bars: `consoleBar` (the bar above the terminal, `data-place="top"`) and `consoleFooter` (one under it,
  `data-place="bottom"`, its hairline on top) list the pieces in order, each piece in one bar at most (normalizeTheme()
  keeps it in the top bar), one in neither hidden: identity (the name, truncated, the state as text in its status
  colour, `phaseOf` and the status chip's colours, and the uptime while it runs), metrics (the telemetry, below) and
  power (core's `ServerPowerControls`, in core's `ServerCan`, restyled as one segmented group by CSS on core's
  markup). The inspector toggle ends the top bar, or the bottom one when only that has pieces, or sits alone in the
  top bar when both are empty (`toggleBar`); a bar with nothing in it is not rendered. `barLayout(items, toggle,
  dots)` (console.ts) builds each bar's `grid-template-areas` and columns for three sizes: one row; two (figures
  under, `data-rows='2'` on the bar) while the bar, as wide as the workspace, is under `barNarrowAt()` (the rem one row
  of its pieces and figures needs, estimated per piece and per figure in the figure style, at least the original
  60rem; CommandBar measures itself with a ResizeObserver); and phones (identity with the toggle, power, figures last,
  a row each). They are inline custom properties (`--zoron-bar-areas`, `--zoron-bar-cols`, their `-narrow`, `-phone`
  and `-dots` forms), safe since every area name is a fixed one, which app.css reads. The telemetry (Telemetry.tsx)
  shows the figures of `consoleMetrics` in its order (CPU, memory, disk, network in and out as rates), each a dimmed
  13px label (`--zoron-label`), a tabular value and a sparkline of the last 60 samples on a faint track, 52px wide and
  never squeezed (up to 6rem in the two-row form), limits (`useLimits`) and totals in the title; flat and muted while
  offline; none leaves the telemetry out (`shownBarItems`). The figures are one wrapping row clipped to one row's
  height, so where
  the estimate falls short (a long name, other extensions' power buttons) whole figures drop from the end instead of
  squeezing; the history link sits outside that wrap at the row's end. `consoleFigureStyle` (`data-figures` on the
  workspace): 'inline' (the sparkline beside label and value, the default) or 'stacked' (a 48px sparkline under the
  value, so five figures keep their trend in a narrow bar; phones keep their own grid). The sparkline style is
  `consoleGraphs` (`data-graph` on the figures): 'area' (the line over a faint fill, the default), 'line', 'bars'
  (thin columns) or 'none' (label over value only, in either figure style). Every byte figure on both server pages
  (limits, memory, disk, rates, totals) is `formatBytes` (Telemetry.tsx, `byteSize` in telemetry.ts: core's short
  units, one decimal, "0 B/s"). `useTelemetry` subscribes
  to core's server store (`useServerStoreApi`) and feeds telemetry.ts: `pushSample` (a 60 sample window), `ratesOf`
  (bytes per second from the running totals, none across a restart), `withReading` (an offline reading starts the
  curves over, the disk's excepted), `sparkPath` (the line and area paths, newest sample at the right edge, scaled to
  the limit or the largest sample, a sample above nothing lifted at least `LIFT` off the floor) and `sparkBars`
  (`BARS` columns, each the highest of its share of the samples, half a slot wide, a one unit stub for nothing; same
  scale). Where sparklines show and the panel has core's resource history (`corePages.history`), it seeds the
  window once with the minute before the page opened (`GET …/resources/history`, a point a second; `historySeed`,
  `seedTelemetry`); a node without history just fills in. Studio's graph drawings use the same builders and follow
  the figure style.
- Spacing: `consoleDensity` (`data-density` on the workspace) sets CSS variables there (`--zoron-con-edge`, the inset
  every row starts at, and the bar's padding, gap and control height, the toolbar's, chip row's and prompt's heights;
  'comfortable' is the original spacing). Phones keep their own touch sizes.
- Core's own terminal (`terminal/Console.tsx`: search, history, SSH, popout, features, input row slots) fills the
  middle. Its card is `display: contents` inside `.zoron-con-term`, so its children lay out in that column: the header
  is a slim toolbar (its connection dot small; terminal.css stops core's pulse on every console), the output inset,
  the input row (`order: 2`) a prompt along the bottom edge (a `›` cue, or core's prefix button where the panel has
  one, 1.2.4; mono, no box, focus lights its
  edge), and the quick command chips where `consoleChips` puts them (`data-chips` on the workspace): 'prompt' just
  above it (`order: 1`), 'toolbar' just under the toolbar (toolbar `order: -2`, chips `-1`), or 'off'. The
  scroll-to-bottom button clears the prompt, plus the chips when they sit above it. xterm.ts and TerminalButtons
  still find the card.
- The workspace paints the scheme (`--zoron-term-bg`, the solid card colour with 'panel') and, with a named scheme,
  sets Mantine's text, default and border colours and `--zoron-hairline` from it, dimmed and placeholder text and
  text fields' edge (`schemeInk`, console.ts, inline on the workspace: mixes pulled toward the text until they read at
  4.5:1, the edge as `--zoron-control-edge` at 3:1, each on the background and on the bars' step off it,
  `SCHEME_STEP`), so a dark scheme in light mode (or the reverse) reads; the bar and the inspector sit a step off it
  (the scheme's text at 4% mixed in). Quick command chips, the inspector's command and copy rows are a third level:
  `--zoron-well` (re-based on the scheme's text in the workspace) without a resting edge, the accent edge on hover
  and focus; chips and the inspector's tabs are `--zoron-chip-h` at every density, labels, uptime and state
  `--zoron-label`. A coarse pointer gets 40px controls, chips and toolbar buttons at every density, and 44px power.
- The details panel (Inspector.tsx; "inspector" in the code and fields): Details (the description, parts.tsx's
  `ConnectDetails`, then core's `statCards` and `statBlocks` slots, where other extensions put their pills, so none
  hides behind a tab; issue #2) and, with `control.console` and quick commands not 'off' (`useInspectorTabs`), a
  Commands tab; without that tab its head is a "Details" heading. It sits on the `consoleInspector` side ('right', or
  'left': `data-side` on the workspace) or is 'off': no column, toggle or sheet (quick commands stay, their last chip
  opening the list in a popover). The phone width is the page's (`usePageSize`, measured as core's
  `usePageBreakpoint` does: the virtual window, else the body; that hook only exists from panel 1.2.2, and core's
  Biome config up to 1.2.9 banned `useMediaQuery`); docking is the workspace's own width: from 52rem of it (so the
  sidebar, zoom and Interface size count) the panel docks as a 20rem column behind a hairline and the terminal
  narrows, and with `consoleDetailsOpen: 'always'` at every desktop width. Open state: the visitor's toggle in
  `zoron:console-panel` (`{ open, base }`, `base` the `consoleDetailsOpen` they toggled against; it applies only
  while that default is unchanged, so changing the default reaches everyone again; older values are ignored), else
  `consoleDetailsOpen` ('wide' and 'always' open, 'asked' closed). Narrower, it slides over the terminal from its
  side's edge (transform and opacity; none with the motion setting off or reduced motion), opens on demand only, and
  closes on Escape and a press outside it (toggles and portals excepted).
- Phones (`data-phone` under 64rem, the shell's top bar width): the workspace bleeds to the canvas's edges (core's
  `px-4` and `mb-4`), the bar rows as `barLayout` gives them, power a full width segmented row, the figures a grid of
  two or three columns, each sparkline under its value (power and figures hide while the keyboard is up, and a bar
  left with only those hides too; a bottom bar takes the safe area padding); the
  toolbar's buttons 40px scrolling sideways, clear and download folded into a ⋯ menu; the prompt at 16px so the
  browser doesn't zoom. The inspector is a
  Mantine `Drawer` from the bottom (at most 85dvh, safe area padded, on the frame radius) with the same tabs, on
  either side setting,
  titled "Details" (or the server's name above the tabs, when there are two).
  Touch targets are at least 40px; nothing depends on hover.
- Quick commands (`consoleChips`: chips above the prompt or under the toolbar, 'panel' for the details panel's
  Commands tab only, or 'off' for none anywhere; 'panel' without a panel is 'off'; the overview's commands block
  shows them whatever this is): the site's
  (`consoleCommands`, set in Studio: control characters dropped, trimmed, 1 to 200 characters, unique, at most 12,
  by normalizeTheme()'s `siteCommand()`) first, then the user's own, per server, in core's user settings (account
  scope) under `zoron::quick_commands` (server uuid to list, at most 100 servers, the oldest edit dropped; at most 20
  commands of 200 characters, one line each; `normalizeCommandMap()` validates the map as core reads it through a
  zod schema), so they follow the user to every browser. Saving works as server tiles do (`useSaveTile`): shown at
  once from a pending copy, sent with `updateUserSettings`, handed to core's store when accepted, dropped with core's
  toast when refused. A list a browser kept before 1.0.6 (`zoron:commands:<uuid>`) is added to the account's the
  first time that server's console opens once the settings have loaded, then removed from the browser. An own one
  the site already has is not shown twice, nor can it be added. Site chips carry `data-site` (a faint accent edge
  and cue) and the panel lists them under their own heading without a remove button. Shown only with
  `control.console`; a click sends one over the server's websocket (`SocketRequest.SEND_COMMAND`) while it is
  connected and the server is not offline, the disabled chips' title saying why. The last chip opens the panel at
  Commands, or with the panel off the same list (`CommandsEditor`) in a popover by the chip; with no own commands
  saved it is labelled. In Studio's preview frame (the live panel) a chip or row asks before it sends.
- xterm.ts hooks every console, core's page and the popout included (`pages.server.console.xterm`): the init handler
  sets the mono font (`MONO_STACKS`, core's when 'panel'), the line height and the palette (`terminalPalette`, with a
  transparent background: app.css paints `--zoron-term-bg` on the card holding `.xterm`, or on Zoron's workspace,
  while `data-zoron-terminal` is 'custom'). Core reassigns `term.options.theme` on every scheme change, so `theme` is
  redefined on that terminal's options object (xterm 6 defines each key as a configurable accessor): core's value is
  kept and Zoron's palette over it goes through, or core's own with the 'panel' scheme. A scheme attribute observer
  reapplies in case that fails. `subscribeTheme` reapplies colours, font and line height on every theme change
  (Studio's drafts too), then Zoron's own FitAddon refits; a web font that loads after the terminal opened triggers a
  remeasure.
- With `consoleHighlight`, `term.write` is wrapped so new uncoloured warning and error lines are tinted
  (lib/terminal.ts). Clear and download (`<server>-<date and time>.log`, the active buffer as plain text with soft
  wrapped rows joined) are core header buttons (`terminalHeaderRightComponents`), finding their terminal through
  the card they sit in (a ⋯ menu on a phone, Zoron's or core's under its md breakpoint, finds it through its button).
- Frames (`terminalSkin`, `data-zoron-term-skin`; `styles/terminal.css`) style the card holding
  `.xterm` on core's console and the popout, and the whole workspace on Zoron's page (the card rules that would draw
  around the dissolved card skip `.zoron-con-term > *`): card (plain), window (core's card: a title bar of `::before`
  dots, core's header moved down by a margin, since core's `p-2!` is a layered `!important`; the workspace: the dots
  are a `dots` column at the start of the top bar (`barLayout(…, true)`), none without a top bar, and that bar turns
  title bar), flush (no surface: 'theme' and 'panel' on the canvas, a
  named scheme on its own background, `--zoron-term-flush`), glass (the scheme's background translucent,
  `--zoron-blur`), crt (scanlines and vignette in a `::after` that clicks pass through, over the workspace's terminal
  column; text glow on the DOM renderer's row spans, still; `--zoron-term-scan/vignette/glow` from buildCss are faint
  on a light screen), neon (accent outline and glow, the workspace's edge). They paint with currentColor and fall
  back to the card's colour without `--zoron-term-bg`, so each works with every scheme in both modes. The selectors
  double the html attribute to outrank the glass surfaces' blur rule.
- Personal looks (`terminalUserChoice`, on by default): a palette button in core's terminal header (TerminalLook.tsx,
  rendered by TerminalButtons) opens a popover of core's text size (core's `console::font_size` user setting and its
  scope menu; core's own −/14px/+ is hidden in that header by terminal.css, and stays where the popover is off), every
  scheme (grouped as `TERMINAL_SCHEME_GROUPS`) and frame, "Panel
  default" first in each. The pick is this browser's: `zoron:terminal` in localStorage, `{ scheme?, skin? }`, allow
  listed on read (`parseTerminalPrefs`, lib/terminal.ts). lib/store.ts keeps the theme it was given as `base` and
  paints `withTerminalPrefs(base, prefs)`; `setTerminalPrefs` repaints and notifies, so xterm.ts recolours at once,
  and a `storage` event carries a pick to the other windows (the popout). The editor's preview frame ignores the
  visitor's pick (`inPreviewFrame`): drafts show the admin's choice, and the popover says so there.

## The sign in pages

Core draws every sign in page (login, the OAuth list, the two factor checkpoint, register, forgot and reset password,
email verification) inside `AuthWrapper` (pages/auth/AuthWrapper.tsx, hookable since panel 1.2.2): the page's
slots, `AppIcon`, the per page container slots, the page, language and copyright, in one column 25rem wide, centred in
a scroller sized to the viewport (`--auth-page-height`). Zoron never replaces it; three hooks in index.ts
(elements/auth/AuthFrame.tsx), each a component so it reads the theme and Studio's drafts:

- `AuthFrame` (a render interceptor on `AuthWrapper`) wraps core's element in `.zoron-auth` (`data-layout`,
  `data-page`: 'login' or 'oauth' from the registry it was given, compared at render time; `data-logo`,
  `data-buttons`, `data-heading`, the dim as `--zoron-login-dim`), with an optional top bar (`.zoron-auth-top`: the
  corner logo, the top links), core's page in `.zoron-auth-main`, and for 'split' the brand panel. It provides the
  page's plan (`loginPlan`, auth.ts) to the two hooks inside.
- `AuthLogo` (a render interceptor on `AppIcon`; every AppIcon outside the frame's plan passes through) renders
  core's logo (or, with the logo in the corner and `loginHeading: 'name'`, the panel's name as `.zoron-auth-name`),
  then the links under the logo and the welcome text, inside `.zoron-auth-logo` (`display: contents`),
  which also marks core's column for auth.css (`:has(> .zoron-auth-logo)`, no core class names). So other
  extensions' slots above the logo stay there (the chips were once a slot moved under the logo by CSS order, which
  moved every other slot sibling with them).
- `AuthBody` (a props interceptor on `AuthWrapper`) follows the page's children with the links under the form and
  `loginFooter`, before core's appended content slot, language and copyright. The captcha is the page's own child.

- `loginPlan(theme, light)`: the layout drawn ('image' without an image for the scheme is 'card'), the image
  (`loginImageOf`: `loginImageLight` in light mode when set, else `loginImage`; only split and image show one), where
  the links sit ('logo', 'top', 'form', or in split the panel's foot or top), where the welcome text sits (above the
  form, or the panel), the corner logo, the heading ('core'; with `loginHeading: 'name'`, 'logo' beside the logo or
  'line' with the logo in the corner). The scheme is read with `useComputedColorScheme(…, { getInitialValueInEffect:
  false })`, so light mode never shows the dark image first.
- Core's text: panels up to 1.2.6 print each step's intro and its dimmed links in Tailwind's `text-neutral-400!`, one
  grey for both schemes (2.3:1 in light mode). Tailwind's utilities sit in a cascade layer, which no unlayered
  `!important` outranks, so `.zoron-auth` points the variable they read (`--color-neutral-400`) at
  `--mantine-color-dimmed`; the same trick sets core's `font-bold!` app name to the heading weight.
- Layouts (`loginLayout`, auth.css): 'centred' is core's page untouched; 'card' and 'image' make core's column one
  surface card (`--zoron-card`, hairline, the card shadow, `--zoron-frame-radius`, glass blur with glass surfaces;
  28.5rem, inset on phones) and flatten core's form card inside it; 'image' puts the image in a layer behind the frame
  (`.zoron-auth-image`, `object-fit: cover`) under a veil of the page colour (`loginDim`), so it moves no layout as it
  loads and the backdrop shows until then; 'split' (from 48rem) is a grid of the form's side on the page colour and an
  inset brand panel on the frame radius showing the backdrop or the image (the veil stronger toward the text), the
  welcome text and links at its foot, top links at its top. Under 48rem split shows the form only: what the panel
  holds also renders in the column
  or top bar as `.zoron-auth-narrow` copies, hidden from 48rem. The first frame (boot.rs) can't know the route, so the
  sign in image appears when the script runs.
- Logo (`loginLogoSize`, `loginLogoPlace`): small and large resize core's AppIcon (its `img`, and its `h1` name; a
  banner by width, a large one up to 36rem centred over the column); 'corner' leaves it out of the column and renders
  core's AppIcon again in the top bar.
- Heading (`loginHeading`, `data-heading`): 'core' leaves core's step title ('Login', 'Register': Mantine's
  `.mantine-Title-root[data-order='2']`) as the page's heading. 'name' sets the panel's name at 30px with the heading
  font and weight: core's AppIcon `h1` beside the logo at any logo size (a banner has no name and leads as it is), or
  with the logo in the corner `.zoron-auth-name` (core's settings, `app.name`) atop the column while the corner shows
  the logo without its name. The step title then becomes a 16px label and a column welcome heading 20px. With the name
  leading, the column reads from one left edge in every layout from 40rem (where core centres its logo): the logo and
  name row as wide as the column, a small or medium banner at its start (a large one stays centred), the links under
  the logo and under the form, the welcome text; core's step label and form start there already.
- Text (`loginTitle`, `loginSubtitle`, `loginFooter`): plain text (`plainText()`), rendered as React text. The
  welcome heading is 28px; while one shows in the column, core's step title steps down to 20px under it.
- Buttons (`loginButtons`): CSS on core's markup: on the login page the buttons after its `.mantine-Divider-root` that
  carry a left section icon (passkey and OAuth; Forgot password and Back have none, each step's main button comes
  before the divider), on the OAuth list page every button with one. 'theme' gives the filled ones (core draws each
  provider filled in the accent) Mantine's default (secondary) look, so each step's main button is its one filled
  button; 'quiet' makes them all transparent full width outlines. The provider's icon is core's.
- The links (`.zoron-login-links`, `data-place`): chips at their own width and `--zoron-chip-h`, wrapping freely (a
  lone chip on the last row stays a chip, never a form wide pill); a coarse pointer gets a 40px hit area (`::after`).

## Email templates

`emailTemplates` ("Use Zoron email templates", Studio's Sign-in & email tab) is off by default: the panel sends its own emails.
backend/src/mail.rs never changes a template's default; `sync_current()` (every boot, every theme save) stores the
layout as the content of each core template while it is on, and clears it while it is off (`account_deleted`,
`invited_to_team` and `removed_from_team` from panel 1.3.0 included; a kind core does not know is skipped). A template is
Zoron's only while its stored content is exactly a layout Zoron wrote (`ours()`: the `MARKER` comment, the kind, one of
`LAYOUTS`; 1.0.8's unmarked default counts), so one an operator edited or wrote is never touched. When the layout
changes, put the new file first in `LAYOUTS` and keep the old ones. The `zoron_email_*` global variables (colours,
radii, logo, footer) are always registered and synced from the theme while the templates and `emailSync` are on. A
save that changes any email field also needs core's `email-templates.update` (routes.rs, `email_settings()`); Studio
disables those controls without it.

## The editor

`/admin/zoron` (permission `settings.read` or `zoron-theme.update`) and the extension's card page, both `Studio` in
index.ts: `lazy()` around pages/ThemeEditor.tsx in a Suspense that paints nothing, so Studio and everything only it
imports (elements/editor, api/saveTheme) are a chunk of their own, fetched the first time an admin opens it, never
parsed on the sign in page or by customers. Keep it that way: nothing outside Studio imports from elements/editor
statically (TerminalLook.tsx loads the frame drawings from mocks.tsx with `lazy()` too). It previews the
panel in an iframe: the frame's Zoron posts `zoron:ready`, the editor posts each draft (`zoron:preview`, debounced
50ms) with the scheme to show. Inside the frame the scheme and the theme cache are never written to localStorage,
which the frame shares with the editor. Auth routes redirect signed in users, so the sign in previews are core's
`Login`, `Register` and `ForgotPassword` at `AUTH_PREVIEW_PATHS` (lib/routes.ts, `/zoron-preview/…`, global routes).

Saving sends the loaded `version` as `base`; a 409 offers to load the other save or overwrite it. Saving is off
until the stored theme has loaded. Undo and redo are debounced whole drafts. Colour fields keep half typed text
in the draft; the preview and drawings use the last valid normalized draft.

- Sections: `SECTION_FIELDS` (elements/editor/fields.ts) lists each tab's theme fields with the label the search
  shows ("Type › Body font"); every field belongs to exactly one tab (a test checks it) and has search keywords
  (`search.keywords.<field>`, a type error when missing). Tabs: Presets, Colours, Backdrop, Surfaces, Type, Layout
  (navigation, current link, buttons, density), Pages (the servers page and the greeting), Overview and console,
  Terminal, Sign-in & email (layout, image, logo, text, links, buttons, email templates), Motion. It drives the dot on a tab
  whose fields differ from the saved theme, "Revert to saved" (shown on such a tab: its fields back to the saved
  theme) and the tab menu's "Default values" (back to `DEFAULT_THEME`, confirmed), each one undo step and not on
  Presets; the Save button's
  review (changed settings by tab, who sees them, the email templates' effect; Ctrl / ⌘ + S saves without it); and
  the settings search above the tab (SettingsSearch.tsx: label, tab name and keywords, plus a read-only "Name &
  logo" entry for core's Admin → Settings that opens Colours): every control carries its field as
  `data-zoron-setting`, and picking a result opens its tab, scrolls the control into view and lights it once. A
  control hidden by another setting (blur without glass) just opens the tab.
- Presets: Minimal first (Steel, the default, then Carbon, Graphite, Mono, Sandstone, Walnut, Signal in `PRESETS`
  order), then Glass. Picking one (useApplyPreset.ts) shows a toast naming the tabs it changed (Walnut and Signal also
  set the status colours, so Colours), with Undo putting back the settings it replaced. A preset reads as picked
  while every `LOOK_KEYS` field (the light trio and `lightAccent` too) matches.
- Studio's own chrome follows the theme's radius tokens (controls `--zoron-control-radius`, cards and option tiles
  `--zoron-radius`, the preview stage and the arrange stage `--zoron-frame-radius`), so a radius 4 theme gets square
  pieces; the option drawings (mocks.tsx) draw each look's own radii. The mark is an ink "Z" on `--zoron-current-bg`,
  the current tab the same tint. The section fades in (`.zoron-pop`) when Studio opens, not on later switches. The
  overview arrange grid's blocks move by transform only (FLIP: drawn at the new cell, shifted back, the transform
  played), size changes jump, and nothing moves while resting (`useResting()`). While Studio is mounted html carries
  `data-zoron-studio`, which hides Zoron's navigation behind it (shell.css) so keyboard focus never lands there.
- Compare: holding the compare button (pointer, Space or Enter) sends the saved theme to the frame, letting go the
  draft again; it is off while nothing is unsaved.
- Custom presets (`customPresets`): "Save current look" stores `pickLook()` of the draft under a name (`presetName()`,
  unique, at most `MAX_CUSTOM_PRESETS`). They are saved, undone, exported and imported with the theme like any field,
  so every visitor's theme JSON carries them; they hold looks only. "Reset to the default look" keeps them.
- Layout presets (`LAYOUT_PRESETS`, theme.ts; the Presets tab's Layouts group): Classic (the rail and cards, the
  defaults), Workspace (sidebar, folding sections, servers first, wide; table, sections by group), Launcher (top bar
  'tabs'; tiles), Operations (top bar 'rail'; board, sections by node) and Dock (dock, hover folding, block at the
  bottom, floating; detailed). Each sets every `LAYOUT_KEYS` field (`applyLayoutPreset`), read as picked while all
  match (`layoutPresetOf`), applied as one undo step with a toast naming the settings and Undo
  (`useApplyLayout`). Look presets never change a layout field, and layout presets no look field.
- The preview's page picker lists the first server's overview and console (`/terminal` while the overview is on,
  otherwise the console is the server's own page): the admin's own first server, else the first of everyone else's;
  and the sign in, register and forgot password pages. It follows the tab (`sectionPage()` in Stage.tsx: Overview and
  console → the page a server opens on, Terminal → Console, Sign-in & email → Sign in, Pages → Servers; other tabs keep the
  page shown) unless the admin picked a page by hand in that tab. A group whose settings show on another page carries
  "Shown on Console · Show" (`ShownOn`, in the group's `action`; sections reach the stage through `StudioContext`).
  Each page is a new frame, so switching adds no history.
- The stage: the desktop frame is at least 1280px wide and between 16:9 and 5:4 tall (tablet and phone their own
  portrait range), the stage scrolling past it; Fit or 100% zoom; with no device picked, the largest whose scale stays
  at 0.55 or more. A "Live panel" chip says the frame is the real panel. The settings column can be hidden. The
  device, zoom and hidden settings are kept in `zoron:studio-device`, `-zoom`, `-settings`. Below 900px Studio is one
  column: Close, title and status, Save and one menu (undo, redo, the preview's page, device, scheme, compare, pick,
  reload, the file actions); the tabs a sideways pill row; a Settings / Preview switch at the bottom. Close goes back
  to the panel page the admin came from (the Navigation API's previous entry), else to Extensions or Admin.
- Pick mode (the arrow button): the frame (lib/store.ts, `zoron:pick-mode`) outlines the part under the pointer that
  a setting styles (`PICK_RULES`: the rail, titles, server cards, the console's bars, chips and terminal, the overview's
  blocks, sign-in links, the page background as the backdrop) and swallows every press; a click posts `zoron:pick`
  with the field, which the editor (same origin and source checks as the bridge) opens like a search result. Escape
  in either window, or a pick, ends it.
- The Overview and console tab lays out both server pages. Server opens on (`serverOverview`, Overview or Console)
  with the Zoron console switch (`consolePage`) under it; Console
  layout, tiles (`ConsoleLayoutMock`) of `CONSOLE_LAYOUTS` (theme.ts: Workspace, Mirrored, Focus, Minimal) that write
  `consoleLayoutPatch()` (bars, details side, chips, `consoleDetailsOpen`, and every figure when a layout shows the
  figures and none are picked) and read as picked while `consoleLayoutOf()` matches, a Custom tile otherwise (a note
  instead while Zoron's console is off); Details panel, when it opens (`consoleDetailsOpen`, while there is one);
  Overview layout (while the overview is on), tiles of the five templates (`templateGrid`/`templateOf` in
  OverviewArrange.tsx: the shown blocks, or the classic five with none, as `overviewTemplate` lays them; Custom
  otherwise), usage figures, header (with the hero image field, checked as the backdrop image is, while 'hero') and
  the header shortcuts (`ToggleChips` with `keepOrder`, so one switched on joins the end); Other server pages
  (`serverStrip`). Then Customise, a `<details>` the settings search opens when it picks a setting inside
  (ThemeEditor): Console (while Zoron's is on: spacing with a note pointing at Layout's page density, the arrange
  canvas, the figures, graphs, the figure style), Quick commands (the commands for everyone, always, since the
  overview's commands block shows them whatever the chips are) and Overview (the arrange canvas, activity entries, the console block's lines,
  the notes with a code point counter, description). Arrange, at
  the top of the tab, draws either canvas on the stage at the stage's width (`ArrangeStage`) above the preview of its
  page, leaving a note in its place in Customise; on a phone it scrolls to the canvas in Customise instead.
- The overview's arrange canvas (OverviewArrange.tsx, `overviewGrid`): the 12 columns, rows drawn 56px tall (the
  stage's `rowHeight` taller, 100px under a coarse pointer, so a one row block holds its 40/44px controls), a fixed
  header strip on top. Drag a block to move it (the target cell is where its corner would be,
  rounded: `snapCell`; a dashed ghost marks it while the others reflow as `moveItem` leaves them), its corner to
  resize it (`snapSize`,
  `resizeItem`), its × or a drop on the "Hidden blocks" tray to hide it; drag a tray chip onto the canvas to place it
  there at its `BLOCK_SIZE`, or press it to add it at the bottom. Raw pointer events with capture (mouse and touch
  alike), a 5px move before a press drags, Escape cancels; the dragged block's element stays mounted as its ghost,
  since it holds the capture, and the canvas only fills its spare row during a drag, so the tray stays put.
  Keyboard: arrows move a block, Shift and the arrows resize it, Delete hides it, announced in a polite live region.
  Each gesture is one `set()` (with `overviewExtensions` following the grid), so one undo step.
- The Pages tab: the servers page switch, then while it is on `homeLayout` (each tile a `HomeLayoutMock`,
  homeMocks.tsx), `homeGroups` with `homeGroupBy` while it is on, and `homeLayoutChoice`; the greeting; Server tiles
  (`tileGlyphs`, `tileLogos`, `tileColors` with a
  `TileColorsMock` per choice, over a row of sample tiles drawn with the draft's settings, one of them a Node.js
  egg); Page frame, three rows of `PageFrameMock` tiles for what every page shares, each an
  html attribute from `themeAttributes()` that core.css keys off (the defaults match no rule beyond today's):
  `tabStyle` (`data-zoron-tabs`: 'pill', the pill bar; 'underline', the row on a hairline with a 2px accent line
  under the current tab; 'segmented', one outlined control with hairlines between the tabs, the current one tinted),
  `contentWidth` (`data-zoron-width`: 'contained' holds core's Container's first column, the announcements and the
  routed page, to 80rem and centres it; Studio left out) and `pageTitle` (`data-zoron-page-title`: 'compact' sets
  page titles, core's order 1 and `.zoron-h1`, at 1.375rem).
- The console's arrange canvas (ConsoleArrange.tsx): a drawing of the workspace with a top and a bottom bar, the
  terminal in the scheme's colours with a chip slot under its toolbar and one above its prompt, a labelled side slot
  left and right (the placed details panel holds a Commands tab slot, for chips kept to the panel), and a "Hidden"
  tray; each zone carries its field (`consoleBar` on the wrapper, `consoleFooter`, `consoleChips`,
  `consoleInspector`). The pieces (name and state, figures, power, quick commands, details panel) drag between the
  zones that take them (bar pieces snap between the items of either bar, marked by an accent bar; chips to either
  slot or the panel's; the panel to either side; any to the tray to hide it; a slot inside another passes a piece it
  does not take to the one around it); the zones that take a piece are tinted while it drags, the rest dimmed, and a
  drop elsewhere or Escape puts it back. A click, Enter or Space on a piece opens a menu of where it can go (the
  keyboard and touch path). Hiding the panel while it holds the chips moves them above the prompt; placing the
  figures with none picked picks them all. The figures piece shows the picked figures as chips that drag sideways (or
  move with the arrows) to reorder `consoleMetrics`; the figure toggle chips below (`keepOrder`, so a figure switched
  on joins the end) take the piece out with the last one and put it back before power with the first. `placeBarItem`
  and `placed` (console.ts) do the moves; each gesture is one `set()`.
- The Terminal tab: the scheme in groups (matched to the panel, dark, light, retro; each tile a `TerminalMock` of
  `terminalPalette()` in dark mode; Panel drawn as core's, on the surface), the frame (`TerminalSkinMock`, the draft's
  scheme in each frame), whether visitors may pick their own, line height and log highlighting. The code font stays
  under Type.

A new theme field needs: the `ZoronTheme` field and default, a line in `normalizeTheme()`, its use in `buildCss()`
or `themeAttributes()` plus `app.css` (or in a component, read with `useZoronTheme()`), a control in a section (with
its `field`), its entry in `SECTION_FIELDS`, its strings, and a test case. `sameTheme()` compares list fields by
value. Add it to `PresetLook` only if it is part of a look rather than about the site.

## Constraints

- The panel's CSP allows fonts from `'self'` only: fonts ship in `frontend/src/fonts` (OFL). No Google Fonts. Images
  are imported from `frontend/src/assets` (vite's hashed URLs or data URLs), never fetched from a CDN.
- Extension frontends may only import the panel's direct dependencies; core imports go through `lib/core.ts`.
- Every user facing string goes through `translations.ts`.
- The panel builds with the React Compiler; keep components pure.

## Verifying a change

`node --test "tests/*.test.ts"` runs the model tests. Everything else runs in CI: `.github/workflows/check.yml`
calls the org's shared extension check twice: against the newest panel release (typecheck, the panel's lint and
format check, `oxlint` and `oxfmt --check` from panel 1.2.10, Biome before; the frontend build, the node tests and
`cargo test -p dev_caloptreyx_zoron`) and against `release-1.2.2`, the floor in Metadata.toml, with `lint: false`
(its Biome disagrees with oxfmt's formatting) and `build-warnings: warn` (that panel's own crates warn under today's
stable Rust). `release.yml` waits for both. A core API newer than 1.2.2 is
detected at runtime (a route, a store field) and typed so 1.2.2 still compiles. Push and read those runs; do not
build the panel on the development VM.

For a quick visual check against the local dev panel, bind mount (not symlink: vite resolves `shared` from the
real path) `frontend/` at `calagopus-dev/frontend/extensions/dev_caloptreyx_zoron` and run vite there; the backend
routes only exist in a panel built with the extension.

Pack a zip locally with `python3 scripts/package.py` and check it with `panel-rs extensions inspect`; releases ship
a real `panel-rs extensions export` instead (below).

## Releasing and the demo

Set the new version in `backend/Cargo.toml`, commit, and push a tag `v<version>`: `.github/workflows/release.yml`
runs the check, refuses a tag that doesn't match the version, creates the GitHub release, and the org's
`extension-release.yml` builds panel-rs on Blacksmith, runs `panel-rs extensions export` on the tag and attaches the
zip (notes generated; edit them into a changelog afterwards), then publishes that zip as a SourceXchange release of
product `vars.SOURCEXCHANGE_PRODUCT_ID` (skipped while unset; secret `SOURCEXCHANGE_TOKEN`) with the notes as they
are then. "Run workflow" with a tag rebuilds an existing release's zip, and with "Also publish" ticked re-publishes it
to SourceXchange. README screenshots live in `docs/`, taken from the demo.

The public demo (https://zoron-demo.caloptreyx.com, `/root/zoron-demo` on the VM, like the Mint demo) installs the
newest release every 15 minutes (`update.sh`, systemd `zoron-demo-update.timer`) and resets to its clean snapshot
every hour (`reset.sh`). Its sign in links (the demo login, Get Zoron Theme, Discord) are part of its saved theme and
its welcome banner (with the Discord link) is a panel announcement; change either on a clean reset, then
`reset.sh snapshot`, or the next reset drops it. Its logo (rail, sign in page, favicon) is core's `app.icon` setting,
`/assets/branding/zoron-logo.png`: `docs/logo.png` uploaded through `PUT /api/admin/assets` into `./data`, which the
reset leaves alone; the Mint demo does the same with Mint's leaf (`mint-logo.png`).
