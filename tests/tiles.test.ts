import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { contrastRatio, hsl, mix, toHsl, toOklch } from '../frontend/src/lib/color.ts';
import { DEFAULT_THEME, PRESETS } from '../frontend/src/lib/theme.ts';
import {
  cleanTileName,
  gameGlyph,
  gameLogo,
  initialsOf,
  MAX_TILE_SERVERS,
  normalizeTiles,
  serverTile,
  TILE_ICONS,
  TILE_LOGOS,
  TILE_NAME_MAX,
  TILE_SWATCHES,
  tileLook,
  tilePaint,
  withTile,
} from '../frontend/src/lib/tiles.ts';
import { isViolet, oldHue, randomNames } from './oklch.ts';

/** A tile's two gradient stops and the middle its glyph sits on. */
const stopsOf = (background: string) => {
  const [from, to] = background.match(/#[0-9a-f]{6}/g) ?? [];
  return [from, to, mix(from, to, 0.5)];
};
/** Every accent a theme ships with, and a few extremes. */
const ACCENTS = [
  ...PRESETS.map((preset) => preset.look.accent),
  '#ffffff',
  '#000000',
  '#ffff00',
  '#00ffff',
  '#7c5cff',
  '#808080',
];

const uuid = (n: number) => `00000000-0000-4000-8000-${n.toString(16).padStart(12, '0')}`;
const A = uuid(1);
const B = uuid(2);

describe('server tiles', () => {
  test('anything that is not a map reads as no customization', () => {
    for (const raw of [undefined, null, 'x', 42, true, [], [{ name: 'a' }]]) {
      assert.deepEqual(normalizeTiles(raw), {});
    }
  });

  test('keys must be server uuids, lowercased, the first spelling winning', () => {
    const mixed = 'abcdef00-0000-4000-8000-00000000000a';
    assert.deepEqual(
      normalizeTiles({
        'not-a-uuid': { name: 'x' },
        __proto__: { name: 'x' },
        constructor: { name: 'x' },
        [mixed.toUpperCase()]: { name: 'Upper' },
        [mixed]: { name: 'Lower' },
      }),
      { [mixed]: { name: 'Upper' } },
    );
  });

  test('names are one line, trimmed, free of control characters, 1 to 32 characters', () => {
    assert.equal(cleanTileName('  Survival \n\t world  '), 'Survival world');
    assert.equal(cleanTileName('a\u0000b\u0007c\u202eevil\u2066'), 'abcevil');
    assert.equal(cleanTileName('x'.repeat(40)), 'x'.repeat(TILE_NAME_MAX));
    // counted by code point: an emoji is one character, never cut in half
    assert.equal([...cleanTileName('🐉'.repeat(40))].length, TILE_NAME_MAX);
    assert.equal(cleanTileName(`${'a'.repeat(31)} b`), 'a'.repeat(31));
    assert.deepEqual(normalizeTiles({ [A]: { name: '   ' } }), {});
    assert.deepEqual(normalizeTiles({ [A]: { name: '\u0000\u0001' } }), {});
    assert.deepEqual(normalizeTiles({ [A]: { name: 7, color: '#AABBCC' } }), { [A]: { color: '#aabbcc' } });
  });

  test('colours must be #rrggbb, icons from the list or the initials; unknown fields go', () => {
    assert.deepEqual(
      normalizeTiles({
        [A]: { color: 'red', icon: 'dragon', extra: 1, style: 'x' },
        [B]: { color: '#abc', icon: 'not-an-icon' },
        [uuid(3)]: { color: 'url(x)#aabbcc' },
        [uuid(4)]: { icon: 'initials', name: 'Hub' },
        [uuid(5)]: { icon: 'Initials' },
      }),
      { [A]: { icon: 'dragon' }, [uuid(4)]: { icon: 'initials', name: 'Hub' } },
    );
  });

  test('at most MAX_TILE_SERVERS servers are kept', () => {
    const raw = Object.fromEntries(Array.from({ length: 320 }, (_, i) => [uuid(i), { icon: 'cube' }]));
    const tiles = normalizeTiles(raw);
    assert.equal(Object.keys(tiles).length, MAX_TILE_SERVERS);
    assert.ok(uuid(0) in tiles);
    assert.ok(!(uuid(MAX_TILE_SERVERS) in tiles));
  });

  test('withTile replaces, removes, and drops the oldest edit when full', () => {
    const one = withTile({}, A, { name: ' Lobby ', icon: 'crown' });
    assert.deepEqual(one, { [A]: { name: 'Lobby', icon: 'crown' } });
    assert.deepEqual(withTile(one, A, { name: '', color: 'nope' }), {});
    assert.deepEqual(withTile(one, A, null), {});
    assert.deepEqual(withTile(one, 'bad', { name: 'x' }), one);
    // the edited server moves last
    assert.deepEqual(Object.keys(withTile({ [A]: { icon: 'cube' }, [B]: { icon: 'gem' } }, A, { icon: 'fire' })), [B, A]);
    const full = Object.fromEntries(Array.from({ length: MAX_TILE_SERVERS }, (_, i) => [uuid(i), { icon: 'cube' }]));
    const next = withTile(full, uuid(999), { icon: 'gem' });
    assert.equal(Object.keys(next).length, MAX_TILE_SERVERS);
    assert.ok(!(uuid(0) in next));
    assert.deepEqual(next[uuid(999)], { icon: 'gem' });
  });

  test("a tile shows the user's name, icon and colour, the default from the real name otherwise", () => {
    const plain = serverTile('Survival World');
    assert.equal(plain.label, 'Survival World');
    assert.equal(plain.custom, false);
    assert.equal(plain.initials, 'SW');
    assert.equal(plain.icon, null);
    const custom = serverTile('Survival World', { name: 'Creative hub', icon: 'cube', color: '#336699' });
    assert.equal(custom.label, 'Creative hub');
    assert.equal(custom.custom, true);
    assert.equal(custom.initials, 'CH');
    assert.equal(custom.icon, 'cube');
    assert.match(custom.background, /^linear-gradient\(135deg,#336699,#[0-9a-f]{6}\)$/);
    // a new name alone keeps the colour, which comes from the real name
    assert.equal(serverTile('Survival World', { name: 'Other' }).background, plain.background);
  });

  test('initials keep a leading emoji whole; the lists are sane', () => {
    assert.equal(initialsOf('🐉 dragons'), '🐉D');
    assert.equal(initialsOf('🐉'), '🐉');
    assert.equal(initialsOf(''), '?');
    assert.equal(initialsOf(' - '), '?');
    assert.equal(new Set(TILE_ICONS).size, TILE_ICONS.length);
    assert.ok(TILE_SWATCHES.every((swatch) => /^#[0-9a-f]{6}$/.test(swatch)));
  });

  test('a one-word name keeps two characters, so names that start alike stay apart', () => {
    assert.equal(initialsOf('Survival'), 'Su');
    assert.equal(initialsOf('SMP'), 'SM');
    assert.equal(initialsOf('skyblock'), 'Sk');
    assert.equal(initialsOf('a'), 'A');
    // only a letter or digit is second: no stray symbol or emoji half
    assert.equal(initialsOf('X!'), 'X');
    assert.equal(serverTile('Survival').initials, 'Su');
    assert.equal(serverTile('Survival', { name: 'Lobby two' }).initials, 'LT');
  });

  test('the glyph ink reads at 4.5:1 on the middle of every tile, default, accent toned, logo or custom', () => {
    const names = Array.from({ length: 400 }, (_, i) => `server ${i}`);
    const colors = [...TILE_SWATCHES, '#ffffff', '#000000', '#ffff00', '#00ffff', '#777777', '#3d99b8'];
    const tiles = [
      ...names.map((name) => serverTile(name)),
      ...ACCENTS.flatMap((accent) => names.map((name) => serverTile(name, undefined, { accent }))),
      serverTile('API', undefined, { glyph: 'terminal', logo: 'nodejs' }),
      ...colors.map((color) => serverTile('x', { color })),
    ];
    for (const tile of tiles) {
      assert.ok(contrastRatio(tile.ink, stopsOf(tile.background)[2]) >= 4.5, `${tile.ink} on ${tile.background}`);
    }
    // dark tiles keep white letters, light ones turn dark
    assert.equal(serverTile('x', { color: '#3d3db8' }).ink, '#ffffff');
    assert.equal(serverTile('x', { color: '#b8993d' }).ink, '#000000');
  });

  test('no default tile, swatch or tone of the default accent is violet; other names keep their old colour', () => {
    const accent = DEFAULT_THEME.accent;
    let kept = 0;
    for (const name of randomNames(10_000)) {
      for (const look of [{}, { accent }]) {
        for (const stop of stopsOf(serverTile(name, undefined, look).background)) {
          assert.ok(!isViolet(stop), `${name}: ${stop}`);
        }
      }
      // a name whose old tile showed no violet keeps it to the last digit
      const hue = oldHue(name);
      const old = [hsl(hue, 50, 48), hsl(hue + 18, 54, 36)];
      if (old.every((stop) => !isViolet(stop))) {
        kept++;
        assert.equal(serverTile(name).background, `linear-gradient(135deg,${old[0]},${old[1]})`, name);
      }
    }
    // about a quarter of the names had a violet stop and changed; the rest stayed
    assert.ok(kept > 7000 && kept < 8000, `${kept} kept`);
    for (const swatch of TILE_SWATCHES) assert.ok(!isViolet(swatch), swatch);
    assert.equal(new Set(TILE_SWATCHES).size, TILE_SWATCHES.length);
  });

  test("accent tones keep the accent's hue, stay muted, and still tell tiles apart; a picked colour wins", () => {
    for (const accent of ACCENTS) {
      const [hue, saturation] = toHsl(accent);
      const backgrounds = randomNames(200).map((name) => serverTile(name, undefined, { accent }).background);
      for (const background of backgrounds) {
        for (const stop of stopsOf(background).slice(0, 2)) {
          const [h, s] = toHsl(stop);
          assert.ok(s <= Math.min(saturation, 44) + 1.5, `${accent}: ${stop} too saturated`);
          // a grey has no hue; rounding to whole channels moves a muted one a few degrees
          if (s > 8) assert.ok(Math.abs(((h - hue + 540) % 360) - 180) < 8, `${accent}: ${stop} off hue`);
        }
      }
      // a grey accent's tones differ in lightness alone
      const tones = new Set(backgrounds).size;
      assert.ok(tones >= (saturation < 5 ? 6 : 12), `${accent}: only ${tones} tones`);
    }
    // not the hashed hue; a colour the user picked wins
    const toned = serverTile('Survival', undefined, { accent: '#7c9fe0' });
    assert.notEqual(toned.background, serverTile('Survival').background);
    assert.match(
      serverTile('Survival', { color: '#336699' }, { accent: '#7c9fe0' }).background,
      /^linear-gradient\(135deg,#336699,/,
    );
    assert.equal(tileLook({ ...DEFAULT_THEME, tileColors: 'accent' }, 'Paper').accent, DEFAULT_THEME.accent);
    assert.equal(tileLook(DEFAULT_THEME, 'Paper').accent, null);
  });

  test("even tiles: each name's hue flat at one lightness, never violet, a white glyph at 4.5:1; a pick wins", () => {
    const even = tilePaint({ ...DEFAULT_THEME, tileColors: 'even' });
    // one character names hash to their code point: every hue the hash can give
    const names = [...Array.from({ length: 360 }, (_, i) => String.fromCharCode(i)), ...randomNames(10_000)];
    for (const name of names) {
      const tile = serverTile(name, undefined, even);
      const [from, to] = stopsOf(tile.background);
      assert.equal(from, to, `${name}: not flat`);
      assert.ok(!isViolet(from), `${name}: ${from}`);
      assert.equal(tile.ink, '#ffffff', `${name}: ${from}`);
      assert.ok(contrastRatio('#ffffff', from) >= 4.5, `${name}: ${from}`);
      const { l, c, h } = toOklch(from);
      assert.ok(l <= 0.535 && l > 0.45 && c <= 0.105, `${name}: ${from} l ${l} c ${c}`);
      // the hashed tile's colour family: its first stop's hue
      const hashed = toOklch(stopsOf(serverTile(name).background)[0]).h;
      assert.ok(Math.abs(((h - hashed + 540) % 360) - 180) < 4, `${name}: ${from} off ${hashed}`);
    }
    // a colour, an icon or a logo of the user's wins as with the other paints; 'hash' is the tiles as they were
    assert.match(serverTile('Survival', { color: '#336699' }, even).background, /^linear-gradient\(135deg,#336699,/);
    const logo = serverTile('API', undefined, { ...even, logo: 'nodejs' });
    assert.ok(stopsOf(logo.background).every((stop) => toHsl(stop)[2] > 85), logo.background);
    const hash = tilePaint({ ...DEFAULT_THEME, tileColors: 'hash' });
    for (const name of randomNames(500)) {
      assert.equal(serverTile(name, undefined, hash).background, serverTile(name).background, name);
    }
  });

  test('an egg finds its game glyph, punctuation and case aside; an unknown one keeps the initials', () => {
    const cases: [string | undefined, string | null][] = [
      ['Paper', 'cube'],
      ['Minecraft: Java Edition (Fabric)', 'cube'],
      ['Forge Minecraft', 'cube'],
      ['Minecraft: Bedrock Edition (PocketMine-MP)', 'cube'],
      ['Minecraft: Java Edition (Velocity proxy)', 'cubes'],
      ['Bungeecord', 'cubes'],
      ['Rust (Autowipe)', 'gear'],
      ['Counter-Strike: Global Offensive', 'crosshairs'],
      ['Counter-Strike 1.6 - ReHLDS', 'crosshairs'],
      ['CS2D', 'crosshairs'],
      ['Valheim Plus', 'mountain'],
      ["Garry's Mod", 'wrench'],
      ['Garrys Mod', 'wrench'],
      ['s&box', 'wrench'],
      ['ARK: Survival Ascended', 'dragon'],
      ["Don't Starve Together", 'campground'],
      ['Euro Truck Simulator 2', 'truck'],
      ['Teamspeak3 Server', 'headset'],
      ['Terraria: tModLoader', 'tree'],
      ['Project Zomboid', 'biohazard'],
      ['Nodejs Generic', 'terminal'],
      ['Discord.js generic', 'robot'],
      // "Java" in a Minecraft egg is Minecraft, not a runtime
      ['Minecraft: Java Edition (Vanilla)', 'cube'],
      // a word inside another does not count
      ['Trusty Proxy', null],
      ['Economy', null],
      ['Modiverse', null],
      ['', null],
      [undefined, null],
    ];
    for (const [egg, glyph] of cases) assert.equal(gameGlyph(egg), glyph, egg);
    for (const [, glyph] of cases) assert.ok(glyph === null || TILE_ICONS.some((icon) => icon === glyph));
  });

  test("the game glyph is the default; the user's icon, or their pick of initials, wins", () => {
    assert.equal(serverTile('Survival', undefined, { glyph: 'cube' }).icon, 'cube');
    assert.equal(serverTile('Survival', { color: '#336699' }, { glyph: 'cube' }).icon, 'cube');
    assert.equal(serverTile('Survival', { icon: 'dragon' }, { glyph: 'cube' }).icon, 'dragon');
    const initials = serverTile('Survival', { icon: 'initials' }, { glyph: 'cube' });
    assert.equal(initials.icon, null);
    assert.equal(initials.initials, 'Su');
    assert.equal(serverTile('Survival', { icon: 'initials' }).icon, null);
    // the glyph changes nothing else: the hue still comes from the name
    assert.equal(serverTile('Survival', undefined, { glyph: 'cube' }).background, serverTile('Survival').background);
  });

  test('a runtime egg finds its product logo; a game, or a runtime without one, keeps its glyph', () => {
    const cases: [string | undefined, string | null][] = [
      ['Nodejs Generic', 'nodejs'],
      ['Node.js', 'nodejs'],
      ['Python Generic', 'python'],
      ['Java Generic', 'java'],
      ['Bun generic', 'bun'],
      ['Deno', 'deno'],
      ['Golang Generic', 'go'],
      ['Go Generic', 'go'],
      ['dotnet generic', 'dotnet'],
      ['Lua generic', 'lua'],
      ['PostgreSQL 16', 'postgresql'],
      ['Postgres', 'postgresql'],
      ['MariaDB 11', 'mariadb'],
      ['MySQL', 'mysql'],
      ['Redis', 'redis'],
      ['MongoDB 7', 'mongodb'],
      ['InfluxDB', 'influxdb'],
      ['NGINX', 'nginx'],
      ['Apache web server', 'apache'],
      ['WordPress', 'wordpress'],
      ['PHP', 'php'],
      // a bot is a Discord bot before it is the language it is written in
      ['Discord.js generic', 'discord'],
      ['discord.py', 'discord'],
      ['Red Discord Bot', 'discord'],
      ['Node.js bot', 'nodejs'],
      // a game's glyph never gives way to a logo, nor does a generic one with no product named
      ['Minecraft: Java Edition (Vanilla)', null],
      ['Paper', null],
      ['Rust (Autowipe)', null],
      ['Generic', null],
      ['Database', null],
      ['Telegram bot', null],
      ['Caddy', null],
      ['Custom app', null],
      ['', null],
      [undefined, null],
    ];
    for (const [egg, logo] of cases) assert.equal(gameLogo(egg), logo, egg);
    for (const [, logo] of cases) assert.ok(logo === null || TILE_LOGOS.some((known) => known === logo));
  });

  test("a logo shows with tileGlyphs and tileLogos on, on a near white tile; the user's icon or colour wins", () => {
    const on = { ...DEFAULT_THEME, tileLogos: true };
    assert.deepEqual(tileLook(on, 'Python Generic'), {
      glyph: 'terminal',
      logo: 'python',
      accent: null,
      even: DEFAULT_THEME.tileColors === 'even',
    });
    assert.equal(tileLook(DEFAULT_THEME, 'Python Generic').logo, null);
    assert.equal(tileLook({ ...on, tileGlyphs: false }, 'Python Generic').logo, null);
    assert.equal(tileLook(on, 'Paper').logo, null);

    const look = tileLook({ ...on, tileColors: 'accent' }, 'Redis');
    const tile = serverTile('Cache', undefined, look);
    assert.equal(tile.logo, 'redis');
    assert.equal(tile.icon, 'database');
    assert.equal(tile.ink, '#000000');
    // near white, neither the hashed hue nor the accent, so the logo's own colours read on it
    assert.ok(stopsOf(tile.background).every((stop) => toHsl(stop)[2] > 85), tile.background);
    assert.equal(serverTile('Cache', { name: 'Sessions' }, look).logo, 'redis');
    const picked = serverTile('Cache', { icon: 'bolt' }, look);
    assert.equal(picked.logo, null);
    assert.equal(picked.icon, 'bolt');
    assert.equal(serverTile('Cache', { icon: 'initials' }, look).logo, null);
    const colored = serverTile('Cache', { color: '#336699' }, look);
    assert.equal(colored.logo, null);
    assert.equal(colored.icon, 'database');
  });
});
