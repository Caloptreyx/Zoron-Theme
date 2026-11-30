---
name: Zoron Theme
description: A configurable theme for Calagopus Panel; the default look is Carbon.
colors:
  carbon-accent: "#7c9fe0"
  carbon-accent-step: "#93b1e9"
  carbon-accent-ink: "#0b0b10"
  accent-text: "#9bb6e7"
  accent-soft-text: "#b3c7ed"
  off-black-page: "#0c0d10"
  canvas: "#111316"
  surface: "#15171b"
  raised: "#1c1e22"
  control: "#1d1f23"
  control-border: "#26272a"
  divider: "#2f3033"
  ink: "#e6e8ec"
  dimmed: "#8f9094"
  placeholder: "#68696c"
  success: "#40c057"
  warning: "#fab005"
  danger: "#fa5252"
typography:
  display:
    fontFamily: "Geist Variable, Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.125rem"
    fontWeight: 600
    lineHeight: 1.2
  greeting:
    fontFamily: "Geist Variable, Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 500
    lineHeight: 1.2
  title:
    fontFamily: "Geist Variable, Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.3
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
  control-xs: "5px"
  control: "9px"
  card: "14px"
  card-lg: "18px"
  card-xl: "22px"
  canvas: "20px"
  pill: "999px"
spacing:
  xs: "0.625rem"
  sm: "0.75rem"
  md: "1rem"
  lg: "1.25rem"
  xl: "2rem"
components:
  button-primary:
    backgroundColor: "{colors.carbon-accent}"
    textColor: "{colors.carbon-accent-ink}"
    rounded: "{rounded.control}"
    height: "36px"
  button-default:
    backgroundColor: "{colors.control}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    height: "36px"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "1rem"
  input:
    backgroundColor: "{colors.control}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    height: "36px"
  chip:
    backgroundColor: "{colors.control}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    height: "30px"
    padding: "4px 12px"
  rail-tile:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card-xl}"
    size: "44px"
  nav-link-current:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
---

# Design System: Zoron Theme

> Captured by `/impeccable document` (scan mode) on 2026-11-30 from `frontend/src/lib/theme.ts` (`CARBON`,
> `buildCss()`), `frontend/src/styles/*.css` and the computed styles of the public demo. The tokens above are the
> **default Carbon look**; every one of them is an admin setting (Zoron Studio), so treat them as the default, not a
> constant. The qualitative names (North Star, rules) are proposals from this scan, not yet confirmed by the owner.

## Overview

**Creative North Star: "The Quiet Control Room"** _(proposed)_

Zoron is the room a game-server owner works in: dark, calm, with the servers and the console in front and the
chrome receding. The default Carbon look is an off-black page with a cool, desaturated blue accent used sparingly,
solid surfaces one tonal step above the page, hairline borders and soft shadows. A faint spotlight and grain give
the page depth without decoration. Expression lives in precise details: the rail's tiles and folders, the console's
telemetry, the current link bar.

Underneath, Zoron is a **theme engine**, not a single look: the same structure renders nine presets (minimal Carbon,
Graphite, Mono, Sandstone; glass Aurora, Nebula, Lagoon, Verdant, Ember) and any admin's palette, in dark and a
derived light mode. Rules here describe the structure every look shares and the Carbon defaults.

**Key Characteristics:**
- One accent hue (`accent2` is a lighter step of it in Carbon); colour mostly carries state, not decoration.
- Tonal layering (page → canvas → surface → raised) over shadows.
- Rounded but not soft: 9px controls, 14px cards, 22px rail tiles.
- Geist for UI text, Geist Mono for addresses, figures and the terminal.
- Dense where people work (console, lists), roomy where they orient (greeting, overview header).

## Colors

A near-neutral dark ramp with a single muted periwinkle accent; status colours are Mantine's defaults unless the
admin overrides them.

### Primary
- **Carbon Periwinkle** (`carbon-accent`): primary buttons, the current item in the rail and context panel, focus
  rings, progress bars, the selected filter chip. Text on it is `carbon-accent-ink` (near black), picked by
  `accentInk()` for contrast.
- **Periwinkle Step** (`carbon-accent-step`): the second gradient stop; in Carbon only a lighter step of the accent, so
  gradients stay one hue.
- **Readable Periwinkle** (`accent-text`, `accent-soft-text`): links, anchor text and light-variant labels on dark
  surfaces.

### Neutral
- **Off-Black Page** (`off-black-page`): the page behind everything, under the backdrop (`html::before`) and grain
  (`html::after`).
- **Canvas** (`canvas`): the rounded content column next to the rail (halfway between page and surface).
- **Surface** (`surface`): cards, the context panel, the console workspace.
- **Raised** (`raised`) and **Control** (`control`): hovered rows, current links, inputs and default buttons.
- **Control Border** (`control-border`) and **Divider** (`divider`): input outlines, card hairlines, separators.
- **Ink** (`ink`): body text. **Dimmed** (`dimmed`): secondary text and labels. **Placeholder** (`placeholder`).

### Status
- **Running Green** (`success`), **Starting Amber** (`warning`), **Offline Red** (`danger`): server state dots and
  chips, power buttons (Stop is red), alerts. Admins may override all three.

### Named Rules
**The One Hue Rule.** In the default look the accent is the only chromatic colour besides status; a second hue only
appears when the admin picks a preset or `accent2` that asks for it.

**The Status Owns Colour Rule.** Green, amber and red mean server state or danger; never use them as decoration.

**The Light Mode Is Derived Rule.** Light mode is computed from the dark palette (`lightBase()`): the dark page becomes
the ink, surfaces go near white with a hint of accent. New colours must define both schemes through `buildCss()`.

## Typography

**Display Font:** Geist (variable, shipped with the extension)
**Body Font:** Geist
**Label/Mono Font:** Geist Mono (addresses, figures, the terminal, the command prompt)

**Character:** A neutral grotesk with a matching mono, so figures and addresses sit in the same family as the prose.
Admins may pick Inter, Plus Jakarta Sans, Space Grotesk, Outfit, the system stack or the panel's own font, and
JetBrains Mono for code; headings follow their own picker and weight (Carbon 600).

### Hierarchy
- **Display** (600, 2.125rem): core page titles (Mantine h1, weight from `headingWeight`).
- **Greeting** (500, 1.875rem): the servers page greeting and the overview's server name.
- **Title** (600, ~1.125rem): card and section titles ("Recent activity", "Connect", Studio section heads).
- **Body** (400, 1rem, 1.55): prose, descriptions, menu items.
- **Label** (500, 0.8125rem): chips, figure labels, Studio control labels; sentence case, never tracked capitals.
- **Mono** (400, 0.875rem): addresses, uptime figures, telemetry values, the terminal (line height setting, 1.2).

### Named Rules
**The Sentence Case Rule.** Labels are sentence case; no uppercase tracking (Studio's group headings are the one
exception today and are flagged in the review).

**The Figures In Mono Rule.** Numbers a user compares (usage, addresses, uptime) use Geist Mono with tabular figures.

## Layout

- **Shell:** a 72px icon rail (app icon, search, Home, Admin, folders, servers, panel toggle, avatar), a 256px
  context panel (`--zoron-canvas` neighbour) that collapses, and the router's content column as a rounded canvas
  inset 10px from the viewport with `overflow: clip`.
- **Breakpoint:** below `lg` (64rem, a `page` container query like core's) a sticky top bar replaces rail and panel;
  its menu opens both in a drawer (`min(360px, 100vw - 3rem)`), the rail naming each tile under it.
- **Servers page:** cards from ~21rem, compact cards from 13rem, or a list with a shared subgrid; filter chips and
  tab bars are one sideways-scrolling row each.
- **Server overview:** a 12-column snap grid from 64rem (`overviewGrid`), one column below.
- **Console:** one full-height workspace from its top to the viewport bottom (min 24rem), bars above and below the
  terminal, a 20rem details column docked from 52rem of workspace width, a sheet on phones.
- **Density:** `density` scales Mantine's spacing by 0.8 / 1 / 1.2; `consoleDensity` sets the workspace's own spacing.

## Elevation & Depth

Depth is mostly tonal: page, canvas, surface and raised are four steps of the same off-black. Carbon adds a soft
shadow (`shadow: soft`) under outermost cards and none on nested ones; glass presets swap solid surfaces for
translucent ones with backdrop blur, applied to outermost cards only (nested cards become wells).

### Shadow Vocabulary
- **Soft card** (`0 14px 30px -10px rgb(0 0 0 / 0.55)`): rail tiles being dragged and floating pieces.
- **Accent glow** (`0 8px 22px -10px var(--zoron-glow-color)`): the rail's current tile; zero in Carbon (`glow: 0`).

### Named Rules
**The Tone Before Shadow Rule.** Separate layers by tone first; a shadow only marks something that floats (menus,
drags, popovers) or the outermost card.

## Shapes

Rounded rectangles throughout, from two admin settings: `controlRadius` (9px: inputs, buttons, menu items, current
link) and `radius` (14px: cards; +4 and +8 for larger containers; the canvas +6). Rail tiles are 44px squircles (22px
radius) that stay round; chips and counters are pills. Borders are hairlines (`--zoron-hairline`, ~10% ink).

## Components

### Buttons
- **Shape:** control radius (9px).
- **Primary:** solid accent with accent ink (Carbon `buttonStyle: solid`); gradient presets fill accent buttons with
  the two-stop gradient. Soft and outline styles keep red and green buttons their own colour.
- **Default:** control fill with a control border; icon-only action icons for power on server cards.
- **Power:** core's `ServerPowerControls`, restyled as one quiet segmented group in the console bar, the overview's
  header and the panel's server block: each action's colour as text on a hairline outline, filled only while
  pressed; core's stop square drawn as an outline.

### Chips
- **Style:** pill, 30px high, control fill, label type; counts in a small inner pill.
- **State:** the selected filter takes the accent's light variant and an accent outline.

### Cards / Containers
- **Corner Style:** card radius (14px).
- **Background:** surface; nested cards become wells.
- **Shadow Strategy:** see Elevation; soft on outermost cards only.
- **Border:** hairline.
- **Internal Padding:** Mantine `md` (1rem), density scaled.

### Inputs / Fields
- **Style:** control fill, control border, control radius, 36px.
- **Focus:** accent ring.

### Navigation
- **Rail:** 44px tiles; Home, Admin and server tiles; the current one shows a 4px accent bar at the rail's edge and
  an accent-tinted tile. Folders are rounded squares previewing four tiles.
- **Context panel links:** icon + label rows; the current link per `navStyle` (Carbon: `bar`, a raised row with an
  accent bar; others: pill, glow, subtle).
- **Phone:** a sticky top bar (menu, app, search) and a drawer holding rail and panel.

### Server tile (signature)
Initials on a muted gradient of a hue hashed from the server name, or the user's own name, icon and colour. Used on
the rail, folder previews, server cards, the overview header and the console's bar.

### Console workspace (signature)
One surface: top bar (identity, telemetry figures with sparklines, power, details toggle), core's terminal with a
slim toolbar, quick command chips, a prompt along the bottom edge, and a docked details panel. Terminal schemes and
frames (card, window, flush, glass, crt, neon) are admin settings with a per-visitor override.

## Do's and Don'ts

### Do:
- **Do** take every colour, radius and font from the CSS variables `buildCss()` writes; the admin's theme must reach it.
- **Do** scope every rule to `html[data-zoron…]` (the panel loads app.css even when Zoron is disabled).
- **Do** keep text on accent fills in `--zoron-accent-ink`.
- **Do** check each change in dark and light, Carbon and one glass preset, desktop and a 390px phone.
- **Do** keep touch targets at least 40px on phones.

### Don't:
- **Don't** add a second accent hue, gradient text or a glow to the default look; those are preset or opt-in choices.
- **Don't** animate idle content in a loop (no pulsing status dots, no shimmer at rest).
- **Don't** use tracked uppercase labels.
- **Don't** put a card around each figure; one card per group of figures.
- **Don't** hard-code colours in `styles/*.css` that the theme should control.
