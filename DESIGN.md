---
name: Zoron Theme
description: A configurable theme for Calagopus Panel; the default look is Steel (Carbon before 2.0).
colors:
  steel-accent: "#61a3e6"
  steel-accent-step: "#8bbcef"
  steel-accent-ink: "#0c0c0c"
  steel-light-accent: "#116bb5"
  link: "#87b9ec"
  link-light: "#125e9c"
  page: "#0d0e10"
  canvas: "#121314"
  surface: "#161718"
  raised: "#1d1e1f"
  control: "#1e1f20"
  control-border: "#2b2c2e"
  control-edge: "#67686a"
  ink: "#e6e8ea"
  dimmed: "#8f9193"
  placeholder: "#8e9092"
  light-page: "#f3f4f6"
  light-surface: "#ffffff"
  light-ink: "#17181a"
  light-dimmed: "#666768"
  success: "#40c057"
  warning: "#fab005"
  danger: "#fa5252"
typography:
  page-title:
    fontFamily: "Geist Variable, Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  section:
    fontFamily: "Geist Variable, Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.3
  card-title:
    fontFamily: "Geist Variable, Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.3
  figure:
    fontFamily: "Geist Mono Variable, Geist Mono, ui-monospace, Menlo, Consolas, monospace"
    fontSize: "1.25rem"
    fontWeight: 500
    lineHeight: 1.2
  body:
    fontFamily: "Geist Variable, Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Geist Variable, Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 500
    lineHeight: 1.3
  mono:
    fontFamily: "Geist Mono Variable, Geist Mono, ui-monospace, Menlo, Consolas, monospace"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.2
rounded:
  control: "8px"
  card: "12px"
  frame: "16px"
  tile: "0.27 x size"
  pill: "999px"
spacing:
  pad: "1rem"
  pad-lg: "1.5rem"
  gap: "1rem"
  stack: "1.5rem"
components:
  button-primary:
    backgroundColor: "{colors.steel-accent}"
    textColor: "{colors.steel-accent-ink}"
    rounded: "{rounded.control}"
    height: "36px"
  button-secondary:
    backgroundColor: "{colors.control}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    height: "36px"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "1rem"
  well:
    backgroundColor: "4.5% ink tint"
    rounded: "{rounded.control}"
  input:
    backgroundColor: "{colors.control}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    height: "36px"
  chip:
    backgroundColor: "{colors.control}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    height: "28px"
  rail-tile:
    rounded: "{rounded.tile}"
    size: "44px"
  nav-link-current:
    backgroundColor: "10% ink tint"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
---

# Design System: Zoron Theme

> First captured by `/impeccable document` on 2026-11-30; rewritten for 2.0, when the default became **Steel** and the
> Taste Skill's "one system" pass landed. The tokens above are Steel's; every one of them is an admin setting (Zoron
> Studio), so treat them as the default, not a constant. Carbon, the default before 2.0, is a preset, and a theme
> saved before 2.0 keeps Carbon's value for any look field it lacks (`LEGACY_THEME`).

## Overview

**Creative North Star: "The Quiet Control Room"**

Zoron is the room a game-server owner works in: dark, calm, with the servers and the console in front and the
chrome receding. The default Steel look is near neutral graphite, its tones one step apart, with one steel blue that
only ever means "act here": the primary button, focus, links and the current bar. Cards are flat tones, hairlines are
12 to 15% of the ink, nothing glows, and there is no backdrop or grain. Light mode is a neutral paper with its own
deeper blue. Expression lives in precise details: the rail's tiles and folders, the console's telemetry, the current
link bar.

Underneath, Zoron is a **theme engine**, not a single look: the same structure renders twelve presets (minimal Steel,
Carbon, Graphite, Mono, Sandstone, Walnut, Signal; glass Aurora, Nebula, Lagoon, Verdant, Ember) and any admin's
palette, in dark and light. Rules here describe the structure every look shares and the Steel defaults.

**Key Characteristics:**
- One accent hue (`accent2` is a lighter step of it); colour carries action and state, not decoration. 90 to 95%
  of a screen is neutral.
- Tonal layering (page, canvas, surface, raised, well) before shadows; two boxes deep at most.
- One radius family from two settings: 8px controls, 12px cards, 16px frames, tiles at 0.27 of their size.
- Geist for UI text, Geist Mono for addresses, figures and the terminal.
- Dense where people work (console, lists), roomy where they orient (greeting, overview header).

## Colors

A near-neutral graphite ramp (OKLCH chroma at most 0.005) with a single steel blue accent (OKLCH h250); status
colours are Mantine's defaults unless the admin overrides them.

### Primary
- **Steel** (`steel-accent`): primary buttons, focus rings, the current bar, progress bars, the selected filter chip.
  Text on it is `steel-accent-ink` (near black, picked by `accentInk()`).
- **Steel Step** (`steel-accent-step`): the second stop and the charts' second series; a lighter step of the same hue.
- **Light Steel** (`steel-light-accent`, the `lightAccent` field): light mode's own accent, a deeper blue that stands
  off the paper at 5:1 as a fill with white labels.
- **Link** (`link`, `link-light`): anchors, one look everywhere (`--mantine-color-anchor`), underlined faintly at rest
  (`linkStyle: 'underline'`).

### Neutral
- **Page** (`page`), **Canvas** (`canvas`: the rounded content column), **Surface** (`surface`: cards, the context
  panel, the console workspace), **Raised** and **Control** (hovered rows, inputs, secondary buttons).
- **Well:** a 4.5% ink tint for the third level (address pills, copy rows, command rows), never a third border.
- **Control Border** and **Control Edge** (input outlines at 3:1), **Hairline** (card edges, separators).
- **Ink** (`ink`): body text. **Dimmed** (`dimmed`): secondary text and labels, 4.5:1 on cards and tints.

### Status
- **Running Green** (`success`), **Starting Amber** (`warning`), **Offline Red** (`danger`): server state dots and
  chips, power buttons (Stop is red), alerts. The steel blue sits 100 degrees or more from all three. Admins may
  override them; Walnut and Signal set their own.

### Named Rules
**The One Hue Rule.** In the default look the accent is the only chromatic colour besides status.

**The Status Owns Colour Rule.** Green, amber and red mean server state or danger; never use them as decoration.

**The No Violet Rule.** Nothing in the default look paints OKLCH h270 to 330: accent, tints, shadows, tiles
(`foldHue()`). Presets that ask for violet (Aurora, Nebula) are the admin's choice.

**The Both Schemes Rule.** New colours must define both schemes through `buildCss()`. A theme sets light mode with
the light trio and `lightAccent`, or leaves them empty to derive it (`lightBase()`).

## Typography

**Display and Body Font:** Geist (variable, shipped with the extension)
**Label/Mono Font:** Geist Mono (addresses, figures, the terminal, the command prompt)

**Character:** A neutral grotesk with a matching mono, so figures and addresses sit in the same family as the prose.
Admins may pick Inter, Plus Jakarta Sans, Space Grotesk, Outfit, the system stack or the panel's own font, and
JetBrains Mono for code; headings follow their own picker and weight (600).

### Hierarchy
- **Page title** (600, 1.75rem, -0.02em): Mantine h1, the greeting and the overview's server name (`.zoron-h1`).
- **Section** (600, 1.25rem): h2.
- **Card title** (600, 1rem): card and section titles ("Recent activity", "Connection").
- **Figure** (500, 1.25rem, mono): usage figures; never larger than the page title.
- **Body** (400, 1rem, 1.55): prose, descriptions, menu items.
- **Label** (500, 0.8125rem): chips, figure labels, state, uptime; sentence case. Nothing people read is smaller.
- **Mono** (400, 0.875rem): addresses, telemetry values, the terminal.

### Named Rules
**The Sentence Case Rule.** Labels are sentence case; no uppercase tracking anywhere, Studio's headings included.

**The Figures In Mono Rule.** Numbers a user compares (usage, addresses, uptime) use Geist Mono with tabular figures.

## Layout

- **Shell (default):** a 72px icon rail (app icon, search, Home, Admin, folders, servers, panel toggle, avatar), a
  256px context panel (`--zoron-canvas` neighbour) that collapses, and the router's content column as a rounded canvas
  inset 10px from the viewport with `overflow: clip`. The same canvas sits beside the other Zoron layouts: a labelled
  sidebar (232/264/304px), an icon-only dock (72px), or under a top bar (four designs, fixed row heights, the canvas
  10px below). A floating frame turns the side navigation into a card with equal 10px gutters.
- **Breakpoint:** below `lg` (64rem, a `page` container query like core's) every Zoron layout shows the same sticky
  phone top bar; its menu opens rail and panel in a drawer (`min(360px, 100vw - 3rem)`), the rail naming each tile.
- **Servers page:** cards from ~21rem, compact cards from 13rem, a list with a shared subgrid, a table whose columns
  drop as it narrows, large cards with resource bars, 64px launcher tiles, or a board of state columns (stacked at
  820px and below); filter chips and tab bars are one sideways-scrolling row each.
- **Server overview:** a 12-column snap grid from 64rem (`overviewGrid`), one column below.
- **Console:** one full-height workspace from its top to the viewport bottom (min 24rem), bars above and below the
  terminal, a 20rem details column docked from 52rem of workspace width, a sheet on phones.
- **Density:** `density` scales Mantine's spacing by 0.8 / 1 / 1.2; `consoleDensity` sets the workspace's own spacing.

## Elevation & Depth

Depth is tonal: page, canvas, surface, raised and well are steps of the same graphite. Cards inside the canvas rest
flat (the faint inset sheen only); with `shadow: 'deep'` they keep a shadow. Glass presets swap solid surfaces for
translucent ones with backdrop blur, applied to outermost cards only (nested cards become wells).

### Shadow Vocabulary
- **Float** (`--zoron-shadow`, cast in `--zoron-shadow-color`: black in the dark, 12% of the ink in the light): menus,
  popovers, modals, drags and a card lifted under the pointer.
- **Accent glow** (`--zoron-glow-color`): only with `glow` above 0 (glass presets); zero in Steel.

### Named Rules
**The Tone Before Shadow Rule.** Separate layers by tone first; a shadow only marks something that floats.

**The Two Boxes Rule.** A card may hold a well; a well never holds a bordered box.

## Shapes

One radius family from two admin settings: `controlRadius` (8px: inputs, buttons, menu items, current link) and
`radius` (12px: cards). Frames around whole areas (the canvas, the sign-in card, sheets, Studio's stage) take
`radius + 4` (`--zoron-frame-radius`). Every server tile, wherever it shows, rounds at `radius / 44` of its size
(`--zoron-tile-ratio`): 12px on the 44px rail tile. Chips and counters are pills. Borders are hairlines.

## Components

### Buttons
- **Shape:** control radius, 36px on a fine pointer, 44px for power and primary actions under a coarse one.
- **Primary:** the one filled button of a view: solid accent with accent ink; gradient presets fill it with the
  two-stop gradient. Under 3:1 on the page it gets a 1px edge in the indicator shade.
- **Secondary:** one recipe for core's default, outline and light accent buttons: control fill, 12% hairline, ink
  text. Red, green and grey keep their status colour; `subtle` stays for icon rows.
- **Power:** core's `ServerPowerControls`, restyled as one quiet segmented group in the console bar, the overview's
  header and the panel's server block: each action's colour as text on a hairline outline, filled only while
  pressed; core's stop square drawn as an outline.
- **Motion:** a 1px step up on hover (fine pointer), a press of 1px and .985 in 90ms; a deeper tone instead while
  motion rests.

### Chips
- **Style:** pill, 28px high on a fine pointer (40px under a coarse one), control fill, label type.
- **State:** the selected filter takes the accent's light variant and an accent outline.

### Cards / Containers
- **Corner Style:** card radius (12px).
- **Background:** surface; the third level is a well.
- **Shadow Strategy:** flat at rest; a linked card lifts 2px with a float shadow (150ms in, 120ms out).
- **Border:** hairline. **Header:** core's title cards keep a transparent band over a hairline.
- **Internal Padding:** `--zoron-pad` (1rem, density scaled); grids gap `--zoron-gap`.

### Inputs / Fields
- **Style:** control fill, a 3:1 control edge, control radius, 36px.
- **Focus:** a 2px accent-ui outline drawn at once, never faded.

### Navigation
- **Rail:** 44px tiles; Home, Admin and server tiles. The current Home or Admin is a 10% ink tint with the 4px accent
  bar at the rail's edge (`railFollowsNav` with `navStyle: 'bar'`); a current server keeps its colour with a ring.
  Folders are rounded squares previewing four tiles.
- **Context panel and sidebar links:** icon and label rows; the current link per `navStyle` (Steel: `bar`). Labelled
  sections may fold under a heading with a chevron.
- **Dock:** the rail's 44px tiles for the page links too, names in one tooltip or under the icons.
- **Top bar:** text links in one row (overflow in a More menu), a centred pill on a floating card, or a tab row with
  the current tab underlined; actions and the avatar at the right edge.
- **Phone:** a sticky top bar (menu, app, search) and a drawer holding rail and panel, in every layout.

### Server tile (signature)
A game glyph or initials on an evenly lit flat fill (`tileColors: 'even'`: OKLCH lightness 0.53, chroma 0.10, the hue
hashed from the server name with violet folded out), or the user's own name, icon and colour. Used on the rail,
folder previews, server cards, the overview header and the console's bar.

### Console workspace (signature)
One surface: top bar (identity, telemetry figures with sparklines, power, details toggle), core's terminal with a
slim toolbar, quick command chips, a prompt along the bottom edge, and a docked details panel. Terminal schemes and
frames (card, window, flush, glass, crt, neon) are admin settings with a per-visitor override.

### Sign-in (the panel's one page)
Core's form, led by the panel's name (`loginHeading: 'name'`) on one left edge, core's step title a 16px label, one
filled button a step, link chips at their own width.

## Do's and Don'ts

### Do:
- **Do** take every colour, radius and font from the CSS variables `buildCss()` writes; the admin's theme must reach it.
- **Do** scope every rule to `html[data-zoron…]` (the panel loads app.css even when Zoron is disabled).
- **Do** keep text on accent fills in `--zoron-accent-ink`.
- **Do** check each change in dark and light, Steel, Carbon and one glass preset, desktop and a 390px phone.
- **Do** keep touch targets at least 44px for power and primary actions and 40px for chips on phones.

### Don't:
- **Don't** add a second accent hue, gradient text or a glow to the default look; those are preset or opt-in choices.
- **Don't** animate idle content in a loop (no pulsing status dots, no shimmer at rest).
- **Don't** use tracked uppercase labels.
- **Don't** put a card around each figure; one card per group of figures.
- **Don't** hard-code colours in `styles/*.css` that the theme should control.
- **Don't** write a literal radius, duration or shadow colour: use the tokens.
