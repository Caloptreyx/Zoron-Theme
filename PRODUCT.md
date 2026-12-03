# Product

<!-- impeccable:product-schema 1 -->

> Written by `/impeccable init` on 2026-11-30 from the repository (README.md, AGENTS.md, the code) and the owner's
> brief for the design review. No interview round was possible in that run (a dispatched worker with no channel to
> the owner); facts marked _(inferred)_ come from the brief or the code and await the owner's confirmation.

## Platform

web

## Users

- **Panel admins**: hosting companies, game communities and individuals who run a Calagopus Panel. They install Zoron
  from **Admin → Extensions**, brand their panel in **Zoron Studio** (`/admin/zoron`), and manage nodes, users and
  servers in the admin pages. They usually set Zoron up once on a desktop or laptop and revisit it for updates.
- **Their customers**: game-server owners and the subusers they invite. They sign in daily or weekly to start,
  stop and watch servers, read and type into the console, edit files, schedules and backups, and manage their
  account. They use desktops and, often, phones _(inferred)_. They did not choose Zoron and may not know it exists:
  to them it is simply "the panel".

## Product Purpose

Zoron is a theme extension for Calagopus Panel (`dev.caloptreyx.zoron`, MIT): it gives the panel a distinct,
configurable look and a set of reworked surfaces (an icon rail with server folders, a servers page, a server
overview, a full-height console workspace) while keeping every panel page, permission and behaviour intact. Success
means an admin can make the panel look like their brand without code, and their customers find servers, the console
and their files faster than in the stock panel.

## Positioning

A live, no-code theme editor (Zoron Studio) previewing the real panel in a frame, combined with reworked server
surfaces that are themselves configurable (layouts, blocks, bars, terminal schemes and frames), all stored as one
validated JSON document that every visitor gets. Nothing is baked in at build time.

## Operating Context

- Runs inside the panel's own React + Mantine frontend; the panel compiles every extension's frontend into itself.
- Admins configure through Studio; customers never see Studio, only its result.
- Each visitor may keep personal choices where Zoron offers them: server tiles (name, icon, colour), quick
  commands, the servers page layout, the terminal scheme and frame, the side panel toggle.
- Panel admins also run other extensions (other themes, installers, tools) whose cards and pages Zoron must host.
- A public demo runs the latest release: https://zoron-demo.caloptreyx.com (`demo` / `zorondemo`).

## Capabilities and Constraints

- Panel **1.2.2 or newer**; newer core APIs are detected at runtime.
- Must stay a theme of the panel: Mantine components, the panel's pages and behaviour. Core pages (files, settings,
  account, admin) are restyled through CSS, not replaced; some fixes need a panel change instead.
- The settings Zoron offers are product truth and must keep working: twelve presets plus custom presets; colours
  (two accents, background, surface, text, status colours, light mode overrides); backdrops, patterns (none, grid,
  dots, noise) and background images; surface styles (glass, solid, outline); radius, borders, shadow, glow;
  navigation (rail, sidebar, dock, a top bar in four designs, core's floating and docked sidebars) with folding,
  menu sections, server block placement and a floating frame; layout presets; button and current-link styles; fonts
  (Geist, Inter, Plus Jakarta Sans, Space Grotesk, Outfit, system, panel) and mono fonts; opt-in gradient page titles;
  density and UI scale; motion and page transitions; servers page layouts (cards, compact, list, table, detailed,
  tiles, board) with sections by group, node or game; server overview grid; console bars, figures, graphs, details
  panel, chips, density; terminal schemes and frames; sign-in page links; opt-in email templates.
- The saved theme is public (served to the sign-in page too): `normalizeTheme()` validates every field.
- Fonts ship with the extension (the panel's CSP allows fonts from `'self'` only).
- Every user-facing string lives in `frontend/src/translations.ts` (English only today).
- Heavy builds run in CI (Blacksmith), not on the development VM.

## Brand Commitments

- Name: **Zoron Theme** / **Zoron Studio**, by Caloptreyx. Logo files in `docs/` (logo, logo-dark, logo-light).
- The default look is the **Steel** preset (since 2.0): near neutral graphite, one steel blue for actions only, flat
  solid surfaces, no glow, Geist and Geist Mono, a neutral light mode with its own deeper blue. **Carbon**, the default
  before, stays a preset, and themes saved before 2.0 keep it. Aurora (violet to cyan glass) and the other presets
  remain choices.
- Zoron's own pieces follow the design-taste-frontend / redesign-existing-projects skills: gradient only where a
  preset asks for it, sentence case labels, no looping animation on idle content, one card per group of figures,
  muted server tile colours.
- Voice: plain, short, sentence case; no marketing tone inside the panel _(inferred from translations.ts)_.

## Evidence on Hand

- Screenshots in `docs/` (README), release notes in `docs/releases/`.
- The public demo (two Paper servers, Studio with saving off).
- No usage analytics, customer testimonials or user research exist; do not invent any.

## Product Principles

1. **The panel stays the panel.** Zoron reshapes how the panel looks and flows, never what it can do; every core page,
   permission and other extension keeps working.
2. **The admin's choice wins.** Each setting an admin picks is respected in every surface, light and dark, desktop and
   phone; defaults are tasteful, not mandatory.
3. **Servers first.** The customer came to run a game server: status, power, console and address are always one
   step away.
4. **Safe by construction.** Anything an admin saves is validated before any visitor sees it.
5. **Live, not baked.** Every change shows in Studio's preview as it is made, with undo, compare and reset.

## Accessibility & Inclusion

No formal standard has been set by the owner _(inferred)_. Working target for reviews: WCAG 2.2 AA for Zoron's own
UI in its default look, in both colour schemes, with touch targets of at least 40px on phones (already a rule in the
console) and respect for reduced motion.
