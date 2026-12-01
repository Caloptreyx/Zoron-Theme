import type { ComponentProps, ReactElement } from 'react';
import { faClock, faCopy } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Link, useLocation } from 'react-router';
import {
  Card,
  CopyOnClick,
  formatMilliseconds,
  type ServerContentContainer,
  ServerPowerControls,
  useCurrentWindow,
  useRedactedAddress,
  useServerStore,
} from '../../lib/core.ts';
import { useZoronTheme } from '../../lib/store.ts';
import { useExtTranslations } from '../../translations.ts';
import { addressOf, phaseOf } from '../home/home.ts';
import { TileSquare } from '../tiles/TileFace.tsx';
import { useServerTile } from '../tiles/useTiles.ts';
import { stripShown } from './overview.ts';
import { StatusChip } from './parts.tsx';

/**
 * `serverStrip`: a slim strip above every server page core wraps in its `ServerContentContainer` (Files, Databases,
 * Schedules…), so a server's name, state, address, uptime and power stay in view off the overview: the render
 * interceptor in index.ts hands every container's element here. Not on the overview and the console (`stripShown`:
 * `/` and `/terminal`, which carry their own), in a virtual window (core's floating windows) or a fullscreen page.
 * Read with the theme hook, so Studio switches it live.
 */
export function ServerStripSwitch({
  element,
  fullscreen,
}: ComponentProps<typeof ServerContentContainer> & { element: ReactElement }) {
  const theme = useZoronTheme();
  const { pathname } = useLocation();
  const { id } = useCurrentWindow();
  if (!theme.serverStrip || fullscreen || id || !stripShown(pathname)) return element;
  return (
    <>
      <div className='px-4 pt-2 lg:px-6 lg:pt-6'>
        <ServerStrip />
      </div>
      {element}
    </>
  );
}

/**
 * The strip: the server's tile and name (a link to its first page), its state, its address (a click copies it, masked
 * while the visitor redacts addresses), the uptime while it runs, and core's own power controls, as the overview's
 * header has them. One row; on a narrow page (a container query) the address and uptime drop out.
 */
function ServerStrip() {
  const { t } = useExtTranslations();
  const server = useServerStore((state) => state.server);
  const state = useServerStore((state) => state.state);
  const stats = useServerStore((state) => state.stats);
  const tile = useServerTile(server);
  const address = addressOf(server);
  const displayAddress = useRedactedAddress(address);
  const phase = phaseOf(server, { state });
  const live = phase === 'running' || phase === 'starting';

  return (
    <Card className='zoron-strip'>
      <Link to={`/server/${server.uuidShort}`} className='zoron-strip-name'>
        <TileSquare tile={tile} size={28} />
        <span className='truncate'>{tile.label}</span>
      </Link>
      <StatusChip phase={phase} />
      {address && (
        <CopyOnClick content={address} className='zoron-strip-extra zoron-strip-copy'>
          <span className='truncate'>{displayAddress}</span>
          <FontAwesomeIcon icon={faCopy} className='shrink-0 opacity-50' />
        </CopyOnClick>
      )}
      {live && stats && stats.uptime > 0 && (
        <span className='zoron-strip-extra inline-flex items-center gap-1.5 text-sm tabular-nums text-(--mantine-color-dimmed)'>
          <FontAwesomeIcon icon={faClock} className='opacity-60' />
          {t('overview.uptime', { time: formatMilliseconds(stats.uptime, true, false) })}
        </span>
      )}
      <div className='zoron-ov-power zoron-strip-power'>
        <ServerPowerControls />
      </div>
    </Card>
  );
}
