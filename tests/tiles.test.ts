import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { contrastRatio, mix } from '../frontend/src/lib/color.ts';
import {
  cleanTileName,
  gameGlyph,
  initialsOf,
  MAX_TILE_SERVERS,
  normalizeTiles,
  serverTile,
  TILE_ICONS,
  TILE_NAME_MAX,
  TILE_SWATCHES,
  withTile,
} from '../frontend/src/lib/tiles.ts';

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

  test('the glyph ink reads at 4.5:1 on the middle of every tile, default or custom', () => {
    const middle = (background: string) => {
      const [from, to] = background.match(/#[0-9a-f]{6}/g) ?? [];
      return mix(from, to, 0.5);
    };
    const names = Array.from({ length: 400 }, (_, i) => `server ${i}`);
    const colors = [...TILE_SWATCHES, '#ffffff', '#000000', '#ffff00', '#00ffff', '#777777', '#3d99b8'];
    const tiles = [...names.map((name) => serverTile(name)), ...colors.map((color) => serverTile('x', { color }))];
    for (const tile of tiles) {
      assert.ok(contrastRatio(tile.ink, middle(tile.background)) >= 4.5, `${tile.ink} on ${tile.background}`);
    }
    // dark tiles keep white letters, light ones turn dark
    assert.equal(serverTile('x', { color: '#3d3db8' }).ink, '#ffffff');
    assert.equal(serverTile('x', { color: '#b8993d' }).ink, '#000000');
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
    assert.equal(serverTile('Survival', undefined, 'cube').icon, 'cube');
    assert.equal(serverTile('Survival', { color: '#336699' }, 'cube').icon, 'cube');
    assert.equal(serverTile('Survival', { icon: 'dragon' }, 'cube').icon, 'dragon');
    const initials = serverTile('Survival', { icon: 'initials' }, 'cube');
    assert.equal(initials.icon, null);
    assert.equal(initials.initials, 'Su');
    assert.equal(serverTile('Survival', { icon: 'initials' }).icon, null);
    // the glyph changes nothing else: the hue still comes from the name
    assert.equal(serverTile('Survival', undefined, 'cube').background, serverTile('Survival').background);
  });
});
