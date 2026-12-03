/**
 * Server tiles: the square that stands for a server in the rail, on the servers page, the overview and the console.
 * By default a glyph for the game its egg runs (`gameGlyph()`, while the theme's `tileGlyphs` is on), else its
 * initials, on a muted colour from its name (or tones of the accent, or a flat fill at one even lightness, by the
 * theme's `tileColors`); each user may give a server their own name, colour and icon, saved in
 * core's user settings (account scope) under TILES_KEY as a map of server uuid to `TileStyle`.
 * Pure, so the tests can run it without the panel. The saved map comes back from the API as any JSON, so
 * `normalizeTiles()` checks every field before anything shows it.
 */

import type { ZoronTheme } from './theme.ts';
import { contrastRatio, HEX, hsl, mix, oklchToHex, toHsl, toOklch } from './color.ts';

/** The user setting holding the map. */
export const TILES_KEY = 'zoron::server_tiles';
/** Servers a map keeps at most; saving one more drops the one edited longest ago. */
export const MAX_TILE_SERVERS = 300;
/** A custom name's length, in characters. */
export const TILE_NAME_MAX = 32;

/**
 * The icons a tile may show instead of its initials: FontAwesome solid icons (`fa` plus the name in PascalCase,
 * mapped in elements/tiles/TileFace.tsx), picked to fit game servers.
 */
export const TILE_ICONS = [
  'cube',
  'cubes',
  'gamepad',
  'dice-d20',
  'chess-rook',
  'chess-knight',
  'dungeon',
  'dragon',
  'khanda',
  'hammer',
  'shield-halved',
  'crown',
  'gem',
  'coins',
  'trophy',
  'skull',
  'ghost',
  'hat-wizard',
  'wand-magic-sparkles',
  'flask',
  'book-skull',
  'scroll',
  'fire',
  'bolt',
  'leaf',
  'seedling',
  'tree',
  'mountain',
  'water',
  'snowflake',
  'sun',
  'moon',
  'star',
  'rocket',
  'user-astronaut',
  'robot',
  'meteor',
  'globe',
  'anchor',
  'crosshairs',
  'person-rifle',
  'jet-fighter',
  'bomb',
  'biohazard',
  'paw',
  'campground',
  'gear',
  'industry',
  'wrench',
  'truck',
  'car',
  'flag-checkered',
  'train',
  'hockey-puck',
  'guitar',
  'headset',
  'database',
  'server',
  'terminal',
] as const;
export type TileIcon = (typeof TILE_ICONS)[number];

/** A user's pick of the initials over the game glyph their server's tile would show by default. */
export const TILE_INITIALS = 'initials';

/**
 * A user's own look for one server; a field left out keeps the default (the real name, the colour, the game glyph or
 * the initials). `icon: 'initials'` keeps the initials where the default would be a game glyph.
 */
export type TileStyle = { name?: string; color?: string; icon?: TileIcon | typeof TILE_INITIALS };
/** Every customized server's look, by server uuid. */
export type ServerTiles = Readonly<Record<string, TileStyle>>;

/**
 * The colours the editor offers: the default tiles' own muted range (50% saturation, 48% lightness), eleven hues
 * round the wheel, none of them violet (with "from the name", one row in the editor).
 */
export const TILE_SWATCHES = [0, 28, 45, 90, 140, 170, 183, 195, 215, 315, 335].map((hue) => hsl(hue, 50, 48));

/** A server's uuid as core sends it, lower case; the key of every per server map kept in user settings. */
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
/** Control characters and the invisible bidi controls that would reorder the text around a name. */
const CONTROL = /[\p{Cc}\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu;

export const isTileIcon = (value: unknown): value is TileIcon => TILE_ICONS.some((icon) => icon === value);

/**
 * Egg names to the glyph a server's default tile shows, first match winning: the eggs in Caloptreyx/game-eggs, the
 * stock Pterodactyl and Pelican ones, and common runtimes. Matched against the egg's name in lower case, apostrophes
 * dropped and other punctuation made a space, so a custom egg called "Paper 1.21" or "Rust (modded)" finds its game
 * too; an egg nothing matches shows initials.
 */
const GAME_GLYPHS: readonly (readonly [RegExp, TileIcon])[] = [
  // proxies before the Minecraft servers they front
  [/\b(bungee ?cord|waterfall|velocity|waterdog(pe)?|gate ?proxy)\b/, 'cubes'],
  [
    /minecraft|\b(paper(mc)?|spigot|(craft)?bukkit|purpur|folia|pufferfish|(neo)?forge|fabric|quilt|sponge(forge|vanilla)?|mohist|magma|arclight|canvas ?mc|nanolimbo|viaaas|cuberite|pocketmine( mp)?|(power)?nukkitx?|bedrock|geyser|ftb|modrinth|technic|curseforge|classicube|mcgalaxy|glowstone|minestom|luanti|minetest)\b/,
    'cube',
  ],
  [/\brust\b/, 'gear'],
  [/counter ?strike|\bcs ?(go|2d|2|source|1 6)\b|global offensive/, 'crosshairs'],
  [
    /\b(quake|xonotic|openarena|urban terror|et legacy|enemy territory|assaultcube|sauerbraten|teeworlds|ddnet|soldat|zandronum|open fortress|team fortress|tf2|fistful of frags|deathmatch)\b/,
    'crosshairs',
  ],
  [/\b(half life|hlds|black mesa|sven co ?op)\b/, 'flask'],
  [
    /\b(arma|reforger|squad|insurgency|ground branch|harsh doorstop|americas army|battalion|holdfast|post scriptum|hell let loose|day of defeat)\b/,
    'person-rifle',
  ],
  [/\b(nuclear option|dcs world)\b/, 'jet-fighter'],
  [
    /zomboid|left 4 dead|\b(l4d2?|no more room in hell|nmrih|killing floor|contagion|7 days to die|humanitz|dayz|unturned|zombies?)\b/,
    'biohazard',
  ],
  [/\b(scp|secret laboratory)\b/, 'skull'],
  [/\b(ark|pixark|path of titans|the isle|dragonwilds)\b/, 'dragon'],
  [/\bpalworld\b/, 'paw'],
  [/\bvalheim\b/, 'mountain'],
  [/\b(conan exiles|mordhau|chivalry|mount blade|renown|swords n magic)\b/, 'khanda'],
  [/\bv rising\b/, 'moon'],
  [/\b(terraria|tmodloader)\b/, 'tree'],
  [/\bcore ?keeper\b/, 'gem'],
  [/\b(enshrouded|frozen flame)\b/, 'fire'],
  [/\bcryofall\b/, 'snowflake'],
  [/\bhytale\b/, 'chess-rook'],
  [/\bveloren\b/, 'hat-wizard'],
  [/\brimworld\b/, 'seedling'],
  [
    /\b(dont starve|icarus|longvinter|smalland|necesse|sons of the forest|the forest|green hell|scum|rising world|wurm|vintage story|plains of pain|solace crafting|romestead|soulmask|voyagers of nera)\b/,
    'campground',
  ],
  [/\b(satisfactory|factorio|clusterio|foundry|mindustry|eco|colony survival|captain of industry)\b/, 'industry'],
  [/\b(among us|crewlink|impostor)\b/, 'user-astronaut'],
  [/\b(barotrauma|windrose)\b/, 'anchor'],
  [
    /\b(space engineers|empyrion|avorion|astroneer|starmade|space station|tachyons|kerbal|ksp|archean|starbound|stationeers)\b/,
    'rocket',
  ],
  [/\b(truck simulator|ets ?2)\b/, 'truck'],
  [/\b(beammp|kissmp|beamng|automobilista|assetto corsa|supertuxkart|rfactor)\b/, 'flag-checkered'],
  [
    /\b(gta|grand theft|multi theft|mta|fivem|redm|rage ?mp|ragecoop|alt ?v|open mp|samp|onset|los angeles crimes|lac online|nova life)\b/,
    'car',
  ],
  [/\b(garrys mod|gmod|s&box|sbox)\b/, 'wrench'],
  [/\bopenttd\b/, 'train'],
  [/\bopenra\b/, 'chess-knight'],
  [/\btower unite\b/, 'dice-d20'],
  [/\bpuck\b/, 'hockey-puck'],
  [/\bclone hero\b/, 'guitar'],
  [/\bsonic robo blast\b/, 'bolt'],
  [/teamspeak|\b(ts3|mumble|murmur)\b/, 'headset'],
  // a Source game the rules above do not name
  [/\bsource engine\b/, 'gamepad'],
  [/\b(discord|bot)\b/, 'robot'],
  [/\b(mariadb|mysql|postgres(ql)?|redis|mongo(db)?|influxdb|database)\b/, 'database'],
  [/\b(nginx|caddy|apache|web ?server|php|wordpress)\b/, 'globe'],
  [/\b(node ?js|nodejs|python|java|bun|deno|golang|dotnet|lua|generic)\b/, 'terminal'],
];

/**
 * Products whose own logo a runtime tile may show (`tileLogos`): eggs that `gameGlyph()` gives a generic glyph
 * (robot, database, globe, terminal), mapped by `gameLogo()`. The files and their licence: assets/logos/.
 */
export const TILE_LOGOS = [
  'discord',
  'mariadb',
  'mysql',
  'postgresql',
  'redis',
  'mongodb',
  'influxdb',
  'nginx',
  'apache',
  'wordpress',
  'php',
  'nodejs',
  'bun',
  'deno',
  'python',
  'java',
  'go',
  'dotnet',
  'lua',
] as const;
export type TileLogo = (typeof TILE_LOGOS)[number];

/** The generic glyphs a product logo may stand in for; a game's glyph never gives way to one. */
const GENERIC_GLYPHS: readonly TileIcon[] = ['robot', 'database', 'globe', 'terminal'];

/** Egg names (as GAME_GLYPHS reads them) to their product's logo, first match winning: a Discord bot in Python is a bot. */
const RUNTIME_LOGOS: readonly (readonly [RegExp, TileLogo])[] = [
  [/\bdiscord\b/, 'discord'],
  [/\bmariadb\b/, 'mariadb'],
  [/\bmysql\b/, 'mysql'],
  [/\bpostgres(ql)?\b/, 'postgresql'],
  [/\bredis\b/, 'redis'],
  [/\bmongo(db)?\b/, 'mongodb'],
  [/\binfluxdb\b/, 'influxdb'],
  [/\bnginx\b/, 'nginx'],
  [/\bapache\b/, 'apache'],
  [/\bwordpress\b/, 'wordpress'],
  [/\bphp\b/, 'php'],
  [/\b(node ?js|nodejs)\b/, 'nodejs'],
  [/\bbun\b/, 'bun'],
  [/\bdeno\b/, 'deno'],
  [/\bpython\b/, 'python'],
  [/\bjava\b/, 'java'],
  [/\bgo(lang)?\b/, 'go'],
  [/\bdotnet\b/, 'dotnet'],
  [/\blua\b/, 'lua'],
];

/** An egg's name as the patterns read it: lower case, apostrophes dropped, other punctuation a space. */
function eggKey(egg: string): string {
  return egg
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^\p{L}\p{N}&]+/gu, ' ')
    .trim();
}

/** The glyph for the game an egg runs, or null when it is not one Zoron knows (the tile keeps its initials). */
export function gameGlyph(egg: string | null | undefined): TileIcon | null {
  if (!egg) return null;
  const key = eggKey(egg);
  return GAME_GLYPHS.find(([pattern]) => pattern.test(key))?.[1] ?? null;
}

/** The product logo for an egg that `gameGlyph()` gives a generic glyph, or null (a game, or a product with none). */
export function gameLogo(egg: string | null | undefined): TileLogo | null {
  const glyph = gameGlyph(egg);
  if (!egg || !glyph || !GENERIC_GLYPHS.includes(glyph)) return null;
  const key = eggKey(egg);
  return RUNTIME_LOGOS.find(([pattern]) => pattern.test(key))?.[1] ?? null;
}

/** A name's hash: the seed of its default colour, so a server tile or folder keeps it wherever it shows. */
export function nameHash(name: string): number {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) | 0;
  return Math.abs(hash);
}

/**
 * The HSL hues that read as violet (OKLCH h270 to 330) at the default tile's saturation and lightness (50%, 48%),
 * and at its darker gradient stop's (54%, 36%). Folders have their own band (folders.ts).
 */
const TILE_VIOLET = [230, 302] as const;
const TILE_DEEP_VIOLET = [231, 302] as const;

/**
 * A hue out of a band: one inside turns to its mirror image on the band's nearer side, so the hashed hues keep their
 * spread and every hue outside the band, and so every name's colour outside it, stays as it was.
 */
export function foldHue(hue: number, [lo, hi]: readonly [number, number]): number {
  const h = ((hue % 360) + 360) % 360;
  if (h < lo || h > hi) return h;
  return h - lo < hi - h ? 2 * lo - 1 - h : 2 * hi + 1 - h;
}

/**
 * Up to two initials from a name: the first letter of its first two words, or the first two characters of a lone
 * word ("Survival" is "Su", "SMP" is "SM"), so one-word names that start alike stay apart; `?` when it has none.
 */
export function initialsOf(name: string): string {
  // by code point, so a name starting with an emoji keeps it whole
  const words = name
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((word) => [...word]);
  if (words.length === 0) return '?';
  if (words.length > 1) return words[0][0].toUpperCase() + words[1][0].toUpperCase();
  const [first, second] = words[0];
  // only a letter or digit follows: a lone emoji's variation selector or a symbol would draw as junk
  return first.toUpperCase() + (second && /[\p{L}\p{N}]/u.test(second) ? second : '');
}

/** A custom name as it is kept: one line, no control characters, trimmed, at most TILE_NAME_MAX characters. */
export function cleanTileName(raw: string): string {
  const clean = raw.replace(/\s+/g, ' ').replace(CONTROL, '').trim();
  return [...clean].slice(0, TILE_NAME_MAX).join('').trim();
}

/** One server's look with every field checked, or null when nothing in it is usable. */
export function normalizeTile(raw: unknown): TileStyle | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
  const tile: TileStyle = {};
  const name = 'name' in raw && typeof raw.name === 'string' ? cleanTileName(raw.name) : '';
  if (name) tile.name = name;
  if ('color' in raw && typeof raw.color === 'string' && HEX.test(raw.color)) tile.color = raw.color.toLowerCase();
  if ('icon' in raw && (isTileIcon(raw.icon) || raw.icon === TILE_INITIALS)) tile.icon = raw.icon;
  return tile.name || tile.color || tile.icon ? tile : null;
}

/**
 * The saved map, whatever it holds: keys must be server uuids (lowercased), each look is checked field by field,
 * looks with nothing usable and unknown fields are dropped, and only the first MAX_TILE_SERVERS servers are kept.
 * Anything that is not a map reads as no customization.
 */
export function normalizeTiles(raw: unknown): ServerTiles {
  const tiles: Record<string, TileStyle> = {};
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return tiles;
  let count = 0;
  for (const [key, value] of Object.entries(raw)) {
    if (count >= MAX_TILE_SERVERS) break;
    const uuid = key.toLowerCase();
    if (!UUID.test(uuid) || Object.hasOwn(tiles, uuid)) continue;
    const tile = normalizeTile(value);
    if (!tile) continue;
    tiles[uuid] = tile;
    count++;
  }
  return tiles;
}

/**
 * The map with one server's look replaced (null, or a look with nothing in it, removes it). The edited server moves
 * to the end, so when the map is full the server edited longest ago is the one dropped.
 */
export function withTile(tiles: ServerTiles, uuid: string, style: TileStyle | null): ServerTiles {
  const key = uuid.toLowerCase();
  const tile = normalizeTile(style);
  const rest = Object.entries(tiles).filter(([other]) => other !== key);
  const entries = tile && UUID.test(key) ? [...rest, [key, tile] as const] : rest;
  return Object.fromEntries(entries.slice(Math.max(0, entries.length - MAX_TILE_SERVERS)));
}

/** A server's tile as every place draws it. */
export type Tile = {
  /** the name it shows: the user's own, or the real one */
  label: string;
  /** whether `label` is the user's own name */
  custom: boolean;
  /** from `label` */
  initials: string;
  /** null shows the initials */
  icon: TileIcon | null;
  /** the product's own logo, shown in place of `icon` on a neutral tile */
  logo: TileLogo | null;
  /** a CSS background */
  background: string;
  /** the initials' and icon's colour on it (`--zoron-tile-ink`): white, or black on a light tile */
  ink: string;
};

/**
 * How default tiles and folders take their colour (`tileColors`): a hue hashed from the name; with `even` that hue
 * flat at one OKLCH lightness; with `accent` tones of the accent.
 */
export type TilePaint = { accent?: string | null; even?: boolean };

/**
 * What the theme gives a default tile beyond its name: the game's glyph (`tileGlyphs`), the product's logo
 * (`tileLogos`, with the glyphs), and its paint (`tileColors`).
 */
export type TileLook = TilePaint & { glyph?: TileIcon | null; logo?: TileLogo | null };

type TileTheme = Pick<ZoronTheme, 'tileGlyphs' | 'tileLogos' | 'tileColors' | 'accent'>;

/** The theme's paint for default tiles and folders. */
export const tilePaint = (theme: Partial<Pick<ZoronTheme, 'tileColors'>> & Pick<ZoronTheme, 'accent'>): TilePaint => ({
  accent: theme.tileColors === 'accent' ? theme.accent : null,
  even: theme.tileColors === 'even',
});

/** The theme's look for the tile of a server running `egg`. */
export function tileLook(theme: TileTheme, egg: string | null | undefined): TileLook {
  const glyph = theme.tileGlyphs ? gameGlyph(egg) : null;
  return { glyph, logo: glyph && theme.tileLogos ? gameLogo(egg) : null, ...tilePaint(theme) };
}

/**
 * `tileColors: 'even'`: OKLCH lightness and chroma of a tile (under a white glyph) and of a folder. One lightness
 * for every hue, where HSL's one lightness makes a yellow tile far lighter than a blue one.
 */
export const EVEN_TILE = { l: 0.53, c: 0.1 } as const;
export const EVEN_FOLDER = { l: 0.72, c: 0.09 } as const;

/** The even fills by the hashed (folded) HSL hue they stand in for: 360 at most. */
const evenTiles = new Map<number, string>();

/**
 * A default tile's even fill: the OKLCH hue of the hashed tile's colour (so a server keeps its colour family, and the
 * violet fold holds) at EVEN_TILE, a step darker per hue until its white glyph reads 4.5:1.
 */
function evenTile(hue: number): string {
  let fill = evenTiles.get(hue);
  if (fill) return fill;
  const { h } = toOklch(hsl(hue, 50, 48));
  let l = EVEN_TILE.l;
  fill = oklchToHex(l, EVEN_TILE.c, h);
  while (contrastRatio('#ffffff', fill) < 4.5) {
    l -= 0.01;
    fill = oklchToHex(l, EVEN_TILE.c, h);
  }
  evenTiles.set(hue, fill);
  return fill;
}

/** A logo's tile: near white in both schemes, as the marks are drawn for white, so their own colours read. */
const LOGO_STOPS = ['#f7f7f7', '#e2e2e2'] as const;

/**
 * A default tile's two stops in tones of the accent: its hue, with a muted saturation (never above the accent's own,
 * so a grey accent gives greys) and a lightness picked by the name, so tiles still tell apart.
 */
function accentStops(accent: string, hash: number): [string, string] {
  const [hue, saturation] = toHsl(accent);
  const tone = Math.floor(hash / 360);
  const sat = Math.min(saturation, 20 + (tone % 3) * 10);
  const light = 34 + (Math.floor(tone / 3) % 6) * 3;
  return [hsl(hue, sat, light), hsl(hue, Math.min(saturation, sat + 4), light - 12)];
}

/**
 * A server's tile. Without a colour of the user's, a muted two step gradient of one hue from the real name (never a
 * violet one), that hue flat at one even lightness with `look.even`, or of the accent's hue with `look.accent`, the
 * same in the rail and on the page, kept muted so a column of them reads as identity, not a rainbow beside the one
 * accent. Without an icon of the user's, the look's glyph (the game's, or none) or the initials; the look's logo
 * replaces the glyph, on a near white tile, unless the user picked an icon or a colour.
 */
export function serverTile(name: string, style?: TileStyle, look: TileLook = {}): Tile {
  const label = style?.name ?? name;
  const logo = style?.icon || style?.color ? null : (look.logo ?? null);
  const hash = nameHash(name);
  const hue = foldHue(hash % 360, TILE_VIOLET);
  // a colour of the user's runs to a darker step of itself
  const [from, to] = style?.color
    ? [style.color, mix(style.color, '#000000', 0.75)]
    : logo
      ? LOGO_STOPS
      : look.accent
        ? accentStops(look.accent, hash)
        : look.even
          ? [evenTile(hue), evenTile(hue)]
          : [hsl(hue, 50, 48), hsl(foldHue(hue + 18, TILE_DEEP_VIOLET), 54, 36)];
  return {
    label,
    custom: style?.name !== undefined,
    initials: initialsOf(label),
    icon: style?.icon === TILE_INITIALS ? null : (style?.icon ?? look.glyph ?? null),
    logo,
    background: `linear-gradient(135deg,${from},${to})`,
    // the glyph sits on the gradient's middle: white where it reads 4.5:1 there, else black, which then always does
    ink: contrastRatio('#ffffff', mix(from, to, 0.5)) >= 4.5 ? '#ffffff' : '#000000',
  };
}
