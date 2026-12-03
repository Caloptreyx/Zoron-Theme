import { type ReactNode, useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import { Popover, useServerStore } from '../../lib/core.ts';
import { useExtTranslations } from '../../translations.ts';
import { TileGlyph, TileSquare, tileStyle } from '../tiles/TileFace.tsx';
import { type TileServer, useServerTile } from '../tiles/useTiles.ts';
import { serverOf } from './options.ts';
import { RailButton, useRowEntries } from './Rail.tsx';

type PowerState = 'offline' | 'starting' | 'stopping' | 'running';

/**
 * The server block (core's header on a server's pages: the name, its state, power) one step away where there is no
 * room to pin it: the dock and a folded sidebar. The server's tile with a dot for its state opens it in a popover.
 * Nothing shows until core's store holds the server the page is on.
 */
export function ServerBlockButton({ head, ownsPower }: { head: ReactNode[]; ownsPower: boolean }) {
  const { pathname } = useLocation();
  const id = serverOf(pathname);
  const server = useServerStore((state) => state.server);
  const state = useServerStore((state) => state.state);
  if (head.length === 0 || !id || !server || (server.uuidShort !== id && server.uuid !== id)) return null;
  return <BlockTile server={server} state={state} head={head} ownsPower={ownsPower} />;
}

function BlockTile({
  server,
  state,
  head,
  ownsPower,
}: {
  server: TileServer;
  state: PowerState;
  head: ReactNode[];
  ownsPower: boolean;
}) {
  const { t } = useExtTranslations();
  const { pathname } = useLocation();
  const rows = useRowEntries();
  const tile = useServerTile(server);
  const [open, setOpen] = useState(false);
  const label = t('shell.serverBlock', { name: tile.label, state: t(`home.${state}`, {}) });

  // a link in the block (core's, to the server's pages) leaves it behind
  useEffect(() => setOpen(false), [pathname]);

  return (
    <Popover opened={open} onChange={setOpen} position='right-start' offset={12} width={272} trapFocus returnFocus>
      <Popover.Target>
        <div className='zoron-block-target'>
          <RailButton
            label={label}
            caption={tile.label}
            onClick={() => setOpen(!open)}
            expanded={open}
            quiet={open}
            className={rows ? 'zoron-side-server zoron-block-btn' : 'zoron-rail-server zoron-block-btn'}
            style={rows ? undefined : tileStyle(tile)}
          >
            {rows ? (
              <TileSquare tile={tile} size={24} />
            ) : (
              <span className='zoron-rail-glyph text-sm font-semibold'>
                <TileGlyph tile={tile} />
              </span>
            )}
            <span className='zoron-block-dot' data-state={state} />
          </RailButton>
        </div>
      </Popover.Target>
      <Popover.Dropdown className='zoron-block-pop' aria-label={label}>
        <div className='zoron-panel-head' data-page-power={ownsPower || undefined}>
          {head}
        </div>
      </Popover.Dropdown>
    </Popover>
  );
}
