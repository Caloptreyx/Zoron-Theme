import type { CSSProperties } from 'react';
import {
  faAnchor,
  faBiohazard,
  faBolt,
  faBomb,
  faBookSkull,
  faCampground,
  faCar,
  faChessKnight,
  faChessRook,
  faCoins,
  faCrosshairs,
  faCrown,
  faCube,
  faCubes,
  faDatabase,
  faDiceD20,
  faDragon,
  faDungeon,
  faFire,
  faFlagCheckered,
  faFlask,
  faGamepad,
  faGear,
  faGem,
  faGhost,
  faGlobe,
  faGuitar,
  faHammer,
  faHatWizard,
  faHeadset,
  faHockeyPuck,
  faIndustry,
  faJetFighter,
  faKhanda,
  faLeaf,
  faMeteor,
  faMoon,
  faMountain,
  faPaw,
  faPersonRifle,
  faRobot,
  faRocket,
  faScroll,
  faSeedling,
  faServer,
  faShieldHalved,
  faSkull,
  faSnowflake,
  faStar,
  faSun,
  faTerminal,
  faTrain,
  faTree,
  faTrophy,
  faTruck,
  faUserAstronaut,
  faWandMagicSparkles,
  faWater,
  faWrench,
  type IconDefinition,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import type { Tile, TileIcon, TileLogo } from '../../lib/tiles.ts';
import apacheLogo from '../../assets/logos/apache.svg';
import bunLogo from '../../assets/logos/bun.svg';
import denoLogo from '../../assets/logos/deno.svg';
import discordLogo from '../../assets/logos/discord.svg';
import dotnetLogo from '../../assets/logos/dotnet.svg';
import goLogo from '../../assets/logos/go.svg';
import influxdbLogo from '../../assets/logos/influxdb.svg';
import javaLogo from '../../assets/logos/java.svg';
import luaLogo from '../../assets/logos/lua.svg';
import mariadbLogo from '../../assets/logos/mariadb.svg';
import mongodbLogo from '../../assets/logos/mongodb.svg';
import mysqlLogo from '../../assets/logos/mysql.svg';
import nginxLogo from '../../assets/logos/nginx.svg';
import nodejsLogo from '../../assets/logos/nodejs.svg';
import phpLogo from '../../assets/logos/php.svg';
import postgresqlLogo from '../../assets/logos/postgresql.svg';
import pythonLogo from '../../assets/logos/python.svg';
import redisLogo from '../../assets/logos/redis.svg';
import wordpressLogo from '../../assets/logos/wordpress.svg';
import { useExtTranslations } from '../../translations.ts';
import { type TileServer, useServerTile } from './useTiles.ts';

/**
 * lib/tiles.ts's product logos to their files (assets/logos, CC0, listed in LICENSES.md): vite makes each a hashed
 * asset URL, or a data URL when it is small, both of which the panel's CSP allows.
 */
export const TILE_LOGO_SRC: Record<TileLogo, string> = {
  apache: apacheLogo,
  bun: bunLogo,
  deno: denoLogo,
  discord: discordLogo,
  dotnet: dotnetLogo,
  go: goLogo,
  influxdb: influxdbLogo,
  java: javaLogo,
  lua: luaLogo,
  mariadb: mariadbLogo,
  mongodb: mongodbLogo,
  mysql: mysqlLogo,
  nginx: nginxLogo,
  nodejs: nodejsLogo,
  php: phpLogo,
  postgresql: postgresqlLogo,
  python: pythonLogo,
  redis: redisLogo,
  wordpress: wordpressLogo,
};

/** lib/tiles.ts's icon names to their FontAwesome icons. */
export const TILE_ICON_DEFS: Record<TileIcon, IconDefinition> = {
  cube: faCube,
  cubes: faCubes,
  gamepad: faGamepad,
  'dice-d20': faDiceD20,
  'chess-rook': faChessRook,
  'chess-knight': faChessKnight,
  dungeon: faDungeon,
  dragon: faDragon,
  khanda: faKhanda,
  hammer: faHammer,
  'shield-halved': faShieldHalved,
  crown: faCrown,
  gem: faGem,
  coins: faCoins,
  trophy: faTrophy,
  skull: faSkull,
  ghost: faGhost,
  'hat-wizard': faHatWizard,
  'wand-magic-sparkles': faWandMagicSparkles,
  flask: faFlask,
  'book-skull': faBookSkull,
  scroll: faScroll,
  fire: faFire,
  bolt: faBolt,
  leaf: faLeaf,
  seedling: faSeedling,
  tree: faTree,
  mountain: faMountain,
  water: faWater,
  snowflake: faSnowflake,
  sun: faSun,
  moon: faMoon,
  star: faStar,
  rocket: faRocket,
  'user-astronaut': faUserAstronaut,
  robot: faRobot,
  meteor: faMeteor,
  globe: faGlobe,
  anchor: faAnchor,
  crosshairs: faCrosshairs,
  'person-rifle': faPersonRifle,
  'jet-fighter': faJetFighter,
  bomb: faBomb,
  biohazard: faBiohazard,
  paw: faPaw,
  campground: faCampground,
  gear: faGear,
  industry: faIndustry,
  wrench: faWrench,
  truck: faTruck,
  car: faCar,
  'flag-checkered': faFlagCheckered,
  train: faTrain,
  'hockey-puck': faHockeyPuck,
  guitar: faGuitar,
  headset: faHeadset,
  database: faDatabase,
  server: faServer,
  terminal: faTerminal,
};

/** A product's logo at a tile glyph's size; the tile names the server, so it is decorative. */
export function TileLogoMark({ logo }: { logo: TileLogo }) {
  return <img className='zoron-tile-logo' src={TILE_LOGO_SRC[logo]} alt='' draggable={false} />;
}

/** What a tile shows: its product logo, its icon, or up to `letters` of its initials. */
export function TileGlyph({ tile, letters = 2 }: { tile: Tile; letters?: number }) {
  if (tile.logo) return <TileLogoMark logo={tile.logo} />;
  if (tile.icon) return <FontAwesomeIcon icon={TILE_ICON_DEFS[tile.icon]} />;
  return <>{[...tile.initials].slice(0, letters).join('')}</>;
}

/** A tile's fill and the colour its glyph reads in on it (`--zoron-tile-ink`), for every element drawn as a tile. */
export function tileStyle(tile: Tile): CSSProperties {
  return { background: tile.background, '--zoron-tile-ink': tile.ink } as CSSProperties;
}

/** A tile on its own (the overview, the console, the editor's preview), `size` pixels square, for sighted users only. */
export function TileSquare({ tile, size, className = '' }: { tile: Tile; size: number; className?: string }) {
  return (
    <span
      className={`zoron-server-tile ${className}`}
      aria-hidden
      style={{ ...tileStyle(tile), '--zoron-tile-size': `${size}px` } as CSSProperties}
    >
      <TileGlyph tile={tile} />
    </span>
  );
}

/**
 * A server's small tile and its name as a heading (the console's command bar): the user's own name when there is
 * one, the real one in the heading's title.
 */
export function TileHeading({ server, size, className }: { server: TileServer; size: number; className: string }) {
  const { t } = useExtTranslations();
  const tile = useServerTile(server);
  return (
    <>
      <TileSquare tile={tile} size={size} />
      <h1
        className={className}
        title={tile.custom ? t('tiles.titled', { name: tile.label, real: server.name }) : server.name}
      >
        {tile.label}
      </h1>
    </>
  );
}
