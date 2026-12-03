import {
  faCheck,
  faCopy,
  faEllipsis,
  faFolderPlus,
  faPalette,
  faPlay,
  faRotateLeft,
  faRotateRight,
  faSkull,
  faUsers,
  type IconDefinition,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { type MouseEvent, type ReactNode, useState, useSyncExternalStore } from 'react';
import { Link } from 'react-router';
import type { HomeLayout } from '../../lib/theme.ts';
import {
  ActionIcon,
  Card,
  ConfirmationModal,
  CopyOnClick,
  type CoreServer,
  type CoreServerUsage,
  formatMilliseconds,
  Menu,
  ServerAddGroupModal,
  Tooltip,
  useAuth,
  useBulkPowerActions,
  useRedactedAddress,
  useToast,
} from '../../lib/core.ts';
import { inPreviewFrame } from '../../lib/store.ts';
import { useExtTranslations } from '../../translations.ts';
import { TileEditor } from '../tiles/TileEditor.tsx';
import { TileGlyph, tileStyle } from '../tiles/TileFace.tsx';
import { useServerTile } from '../tiles/useTiles.ts';
import { addressOf, type Phase, phaseOf } from './home.ts';

type PowerAction = 'start' | 'stop' | 'restart' | 'kill';
/** The actions that kick players and wait out UNDO_DELAY first. */
type DelayedAction = 'stop' | 'restart';
/** A waiting action, its timer and its toast. */
type Delayed = { action: DelayedAction; timer: number; toast: number };

/** How long a stop or restart from a card waits, its toast offering Undo meanwhile. */
const UNDO_DELAY = 4000;

/**
 * The stops and restarts waiting out UNDO_DELAY, by server uuid: kept outside the cards, so leaving the page or a
 * filter hiding the card doesn't cancel one, and every card of the server (one per group section) shows it.
 */
const delayed = new Map<string, Delayed>();
const delayListeners = new Set<() => void>();

function setDelayed(uuid: string, entry: Delayed | null) {
  if (entry) delayed.set(uuid, entry);
  else delayed.delete(uuid);
  for (const listener of delayListeners) listener();
}

function subscribeDelayed(listener: () => void) {
  delayListeners.add(listener);
  return () => {
    delayListeners.delete(listener);
  };
}

/** An outline stop square: drawn, so it reads as "stop" rather than as a filled colour swatch. */
function StopGlyph() {
  return (
    <svg viewBox='0 0 16 16' width='1em' height='1em' fill='none' stroke='currentColor' strokeWidth='1.75' aria-hidden>
      <rect x='2.5' y='2.5' width='11' height='11' rx='2.5' />
    </svg>
  );
}

/**
 * A server on the servers page, in the page's layout (`homeLayout`, home.ts's `homeLayoutOf`). 'cards': its tile
 * (the user's own look, lib/tiles.ts), name, game and status, its address (click to copy), uptime, and power controls
 * for what the user may do. 'compact': a small card of the tile, name, game and state. 'list': one row of a list
 * (Home.tsx draws the surface around the rows), the card's parts in columns the rows share. A name of the user's own
 * is the title, the real one quiet beside the game. The name is the link, stretched over the card or row, so the
 * controls on top stay real buttons. The tile turns into the selection check; a right click opens the menu, which
 * holds the power actions too. Every layout shares the one set of power rules, menu and dialogs below.
 *
 * Stop and restart kick players, and a card is easy to tap while scrolling past it, so they wait UNDO_DELAY behind a
 * toast with Undo (the card's button turns into Undo too); kill asks first. In Studio's preview frame, which is the
 * live panel, every power action asks first.
 */
export default function ServerCard({
  server,
  usage,
  layout,
  selected,
  selecting,
  onSelect,
}: {
  server: CoreServer;
  usage: CoreServerUsage | undefined;
  layout: HomeLayout;
  selected: boolean;
  /** Some server is selected, so every tile shows its check. */
  selecting: boolean;
  onSelect: (selected: boolean) => void;
}) {
  const { t } = useExtTranslations();
  const { user } = useAuth();
  const { addToast, dismissToast } = useToast();
  const { handleBulkPowerAction, bulkActionLoading } = useBulkPowerActions();
  const [menu, setMenu] = useState(false);
  const [dialog, setDialog] = useState<'group' | 'kill' | 'tile' | null>(null);
  // the action Studio's preview frame asks about
  const [live, setLive] = useState<Exclude<PowerAction, 'kill'> | null>(null);
  const waiting = useSyncExternalStore(subscribeDelayed, () => delayed.get(server.uuid)?.action ?? null);

  const phase: Phase = phaseOf(server, usage);
  const tile = useServerTile(server);
  const address = addressOf(server);
  const displayAddress = useRedactedAddress(address);
  const permissions = new Set([...server.permissions, ...(user?.role?.serverPermissions ?? [])]);
  const may = (permission: string) => permissions.has('*') || permissions.has(permission);
  // as core: no power while installing, restoring, transferring, suspended, or the node is in maintenance
  const blocked =
    !!server.status ||
    server.isSuspended ||
    server.isTransferring ||
    server.nodeMaintenanceEnabled ||
    !!bulkActionLoading;
  const state = usage?.state;
  const can: Record<PowerAction, boolean> = {
    start: may('control.start') && !blocked && state === 'offline',
    restart: may('control.restart') && !blocked && !!state && state !== 'offline',
    stop: may('control.stop') && !blocked && (state === 'running' || state === 'starting'),
    kill: may('control.stop') && !blocked && state === 'stopping',
  };

  const undo = () => {
    const entry = delayed.get(server.uuid);
    if (!entry) return;
    window.clearTimeout(entry.timer);
    dismissToast(entry.toast);
    setDelayed(server.uuid, null);
  };
  const delay = (action: DelayedAction) => {
    if (delayed.has(server.uuid)) return;
    const uuid = server.uuid;
    const toast = addToast(t(action === 'stop' ? 'home.stopSoon' : 'home.restartSoon', { name: tile.label }), 'info', [
      { name: t('home.undo', {}), icon: faRotateLeft, onClick: undo },
    ]);
    const timer = window.setTimeout(() => {
      setDelayed(uuid, null);
      dismissToast(toast);
      void handleBulkPowerAction([uuid], action);
    }, UNDO_DELAY);
    setDelayed(uuid, { action, timer, toast });
  };
  const power = (action: PowerAction) => {
    if (action === 'kill') setDialog('kill');
    else if (inPreviewFrame) setLive(action);
    else if (action === 'start') void handleBulkPowerAction([server.uuid], 'start');
    else delay(action);
  };
  const uptime =
    phase === 'running' && usage && usage.uptime > 0
      ? t('home.uptime', { time: formatMilliseconds(usage.uptime, true, false) })
      : null;
  // the list's rows are slimmer than a card, so their buttons are a step smaller
  const buttonSize = layout === 'list' ? 'md' : 'lg';
  const undoLabel = waiting && t(waiting === 'stop' ? 'home.undoStop' : 'home.undoRestart', {});

  const iconButton = (
    key: string,
    icon: ReactNode,
    label: string,
    onClick: () => void,
    look: { variant: 'light' | 'subtle'; color?: string; stop?: boolean },
  ) => (
    <Tooltip label={label} key={key} classNames={{ tooltip: 'zoron-tip' }}>
      <ActionIcon
        variant={look.variant}
        color={look.color}
        size={buttonSize}
        aria-label={label}
        className={`zoron-home-raise zoron-home-power${look.stop ? ' zoron-home-stop' : ''}`}
        loading={bulkActionLoading === key}
        onClick={onClick}
      >
        {icon}
      </ActionIcon>
    </Tooltip>
  );
  const fa = (icon: IconDefinition) => <FontAwesomeIcon icon={icon} />;
  const powerButtons = undoLabel ? (
    iconButton('undo', fa(faRotateLeft), undoLabel, undo, { variant: 'light' })
  ) : (
    <>
      {can.start &&
        iconButton('start', fa(faPlay), t('home.start', {}), () => power('start'), {
          variant: 'light',
          color: 'green',
        })}
      {can.restart &&
        iconButton('restart', fa(faRotateRight), t('home.restart', {}), () => power('restart'), {
          variant: 'subtle',
          color: 'gray',
        })}
      {can.stop &&
        iconButton('stop', <StopGlyph />, t('home.stop', {}), () => power('stop'), {
          variant: 'subtle',
          color: 'gray',
          stop: true,
        })}
      {can.kill &&
        iconButton('kill', fa(faSkull), t('home.kill', {}), () => power('kill'), { variant: 'light', color: 'red' })}
    </>
  );

  const openMenu = (event: MouseEvent) => {
    event.preventDefault();
    setMenu(true);
  };

  const tileButton = (
    <button
      type='button'
      className='zoron-home-tile zoron-home-raise'
      data-selecting={selecting || undefined}
      aria-pressed={selected}
      aria-label={t('home.select', { name: tile.label })}
      style={tileStyle(tile)}
      onClick={() => onSelect(!selected)}
    >
      <span className='zoron-home-tile-initials'>
        <TileGlyph tile={tile} />
      </span>
      <span className='zoron-home-tile-check'>
        <FontAwesomeIcon icon={faCheck} />
      </span>
    </button>
  );

  const name = (
    <div className='min-w-0 flex-1'>
      <Link to={`/server/${server.uuidShort}`} className='zoron-home-card-link'>
        {tile.label}
      </Link>
      <p className='flex items-center gap-1.5 truncate text-(length:--zoron-label) text-(--mantine-color-dimmed)'>
        {!server.isOwner && (
          <Tooltip label={t('home.shared', {})}>
            <FontAwesomeIcon icon={faUsers} className='zoron-home-raise text-(--mantine-color-yellow-filled)' />
          </Tooltip>
        )}
        {tile.custom && <span className='truncate'>{server.name}</span>}
        {tile.custom && <span aria-hidden>·</span>}
        <span className='truncate'>{server.egg.name}</span>
      </p>
    </div>
  );

  const status = (
    <span className='zoron-status' data-phase={phase} data-bare={layout === 'compact' || undefined}>
      <span className='zoron-status-dot' />
      {t(`home.${phase}`, {})}
    </span>
  );

  const addressPill = address ? (
    <CopyOnClick content={address} className='zoron-home-address zoron-home-raise'>
      <FontAwesomeIcon icon={faCopy} className='opacity-60' />
      <span className='truncate'>{displayAddress}</span>
    </CopyOnClick>
  ) : (
    <span className='zoron-home-address' data-empty>
      {t('home.noAddress', {})}
    </span>
  );

  const menuButton = (
    <Menu opened={menu} onChange={setMenu} position='bottom-end' withinPortal>
      <Menu.Target>
        <ActionIcon
          variant='subtle'
          color='gray'
          size={buttonSize}
          aria-label={t('home.more', { name: tile.label })}
          className='zoron-home-raise zoron-home-power'
        >
          <FontAwesomeIcon icon={faEllipsis} />
        </ActionIcon>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Label>{tile.label}</Menu.Label>
        {undoLabel ? (
          <Menu.Item leftSection={<FontAwesomeIcon icon={faRotateLeft} />} onClick={undo}>
            {undoLabel}
          </Menu.Item>
        ) : (
          <>
            {can.start && (
              <Menu.Item leftSection={<FontAwesomeIcon icon={faPlay} />} onClick={() => power('start')}>
                {t('home.start', {})}
              </Menu.Item>
            )}
            {can.restart && (
              <Menu.Item leftSection={<FontAwesomeIcon icon={faRotateRight} />} onClick={() => power('restart')}>
                {t('home.restart', {})}
              </Menu.Item>
            )}
            {can.stop && (
              <Menu.Item color='red' leftSection={<StopGlyph />} onClick={() => power('stop')}>
                {t('home.stop', {})}
              </Menu.Item>
            )}
            {can.kill && (
              <Menu.Item color='red' leftSection={<FontAwesomeIcon icon={faSkull} />} onClick={() => power('kill')}>
                {t('home.kill', {})}
              </Menu.Item>
            )}
          </>
        )}
        <Menu.Item leftSection={<FontAwesomeIcon icon={faFolderPlus} />} onClick={() => setDialog('group')}>
          {t('home.addToGroup', {})}
        </Menu.Item>
        <Menu.Item leftSection={<FontAwesomeIcon icon={faPalette} />} onClick={() => setDialog('tile')}>
          {t('tiles.customize', {})}
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );

  return (
    <>
      {layout === 'list' ? (
        // one cell per column of the list's grid, every one always there, so the rows' columns line up
        <div
          className='zoron-home-row'
          data-phase={phase}
          data-selected={selected || undefined}
          onContextMenu={openMenu}
        >
          {tileButton}
          {name}
          <span className='zoron-home-row-status'>{status}</span>
          <span className='zoron-home-row-address'>{addressPill}</span>
          <span className='zoron-home-row-uptime'>{uptime}</span>
          <span className='zoron-home-row-power'>{powerButtons}</span>
          {menuButton}
        </div>
      ) : layout === 'compact' ? (
        <Card
          className='zoron-home-card cursor-pointer'
          data-layout='compact'
          data-phase={phase}
          data-selected={selected || undefined}
          onContextMenu={openMenu}
        >
          {tileButton}
          <div className='flex min-w-0 flex-1 flex-col gap-1'>
            {name}
            {status}
          </div>
          {menuButton}
        </Card>
      ) : (
        <Card
          className='zoron-home-card cursor-pointer'
          data-phase={phase}
          data-selected={selected || undefined}
          onContextMenu={openMenu}
        >
          <div className='flex items-start gap-3'>
            {tileButton}
            {name}
            {status}
          </div>

          {addressPill}

          <div className='zoron-home-card-foot mt-auto flex items-center gap-2 pt-1'>
            <span className='min-w-0 flex-1 truncate text-(length:--zoron-label) text-(--mantine-color-dimmed)'>
              {uptime}
            </span>
            {powerButtons}
            {menuButton}
          </div>
        </Card>
      )}

      <ServerAddGroupModal server={server} opened={dialog === 'group'} onClose={() => setDialog(null)} />
      {dialog === 'tile' && <TileEditor server={server} onClose={() => setDialog(null)} />}
      <ConfirmationModal
        opened={dialog === 'kill'}
        onClose={() => setDialog(null)}
        title={t('home.killTitle', { name: tile.label })}
        confirm={t('home.kill', {})}
        onConfirmed={async () => {
          setDialog(null);
          await handleBulkPowerAction([server.uuid], 'kill');
        }}
      >
        {t('home.killBody', {})}
      </ConfirmationModal>
      <ConfirmationModal
        opened={live !== null}
        onClose={() => setLive(null)}
        title={t('home.liveTitle', { action: t(`home.${live ?? 'start'}`, {}), name: tile.label })}
        confirm={t(`home.${live ?? 'start'}`, {})}
        onConfirmed={async () => {
          if (!live) return;
          setLive(null);
          await handleBulkPowerAction([server.uuid], live);
        }}
      >
        {t('home.liveBody', {})}
      </ConfirmationModal>
    </>
  );
}
