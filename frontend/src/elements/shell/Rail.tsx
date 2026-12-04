import {
  type CollisionDetection,
  DndContext,
  type DragEndEvent,
  type DragMoveEvent,
  DragOverlay,
  type DragStartEvent,
  MouseSensor,
  pointerWithin,
  TouchSensor,
  type UniqueIdentifier,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  faAnglesLeft,
  faAnglesRight,
  faArrowDown,
  faArrowUp,
  faChevronDown,
  faChevronRight,
  faFolder,
  faFolderMinus,
  faFolderOpen,
  faFolderPlus,
  faHouse,
  faMagnifyingGlass,
  faMoon,
  faPalette,
  faPen,
  faShieldHalved,
  faSun,
  faWandMagicSparkles,
  type IconDefinition,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Tooltip as MantineTooltip, useComputedColorScheme, useMantineColorScheme } from '@mantine/core';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  type CSSProperties,
  createContext,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  useContext,
  useRef,
  useState,
} from 'react';
import { createPortal, flushSync } from 'react-dom';
import { Link, useLocation, useNavigate } from 'react-router';
import type { ServerBlock, ZoronTheme } from '../../lib/theme.ts';
import type { Area } from './nav.ts';
import {
  Avatar,
  Button,
  ConfirmationModal,
  createServerGroup,
  deleteServerGroup,
  getServers,
  httpErrorToHuman,
  isAdmin,
  Menu,
  Modal,
  ModalFooter,
  TextInput,
  Tooltip,
  updateServerGroup,
  updateServerGroupsOrder,
  useAuth,
  useGlobalStore,
  useQuickActionsStore,
  useToast,
  useUserStore,
} from '../../lib/core.ts';
import { useGroupServers, useLoadServerGroups } from '../../lib/groups.ts';
import { setMotionPref, useMotionPref, useZoronTheme } from '../../lib/store.ts';
import { useExtTranslations } from '../../translations.ts';
import { LOGIN_LINK_GLYPHS } from '../LoginLinks.tsx';
import { TileEditor } from '../tiles/TileEditor.tsx';
import { TileGlyph, TileSquare, tileStyle } from '../tiles/TileFace.tsx';
import { useFolderColor, useServerTile, useTileOf } from '../tiles/useTiles.ts';
import {
  type DropPart,
  dropAction,
  dropPart,
  FOLDER_PREVIEW,
  FOLDERS_KEY,
  parseOpenFolders,
  type RailDrag,
  type RailDropAction,
  type RailDropTarget,
  type RailGroup,
  type RailServer,
  stepAction,
} from './folders.ts';
import { opensNewTab, otherScheme, railCurrent, railList } from './options.ts';

/** The fields of core's server list entries the rail reads. */
type Server = RailServer & { uuidShort: string; isSuspended: boolean; egg?: { name: string } };
/** What a dragged tile carries: the drag, and the name (and a server's egg) its floating copy is drawn from. */
type DragData = { drag: RailDrag; name: string; egg?: { name: string } };

/** The droppable for the rail's free space, where a server dropped leaves its folder. */
const LOOSE_ID = 'zoron-loose';

export function AppMark() {
  const app = useGlobalStore((state) => state.settings.app);
  const light = useComputedColorScheme('dark') === 'light';
  return <img src={(light && app.iconLight) || app.icon} alt={app.name} className='size-9 shrink-0 object-contain' />;
}

/**
 * How the rail's entries draw: tiles (the rail and the dock), named under the tile while `labelled` (the phone drawer,
 * or `railLabels`); or rows of an icon and a name (the sidebar). `tips` names an entry in Zoron's tooltip.
 */
type EntryLook = { rows: boolean; labelled: boolean; tips: boolean };
const EntryContext = createContext<EntryLook>({ rows: false, labelled: false, tips: true });

/** Draws the rail's entries inside as rows (the sidebar), named in a tooltip while `tips` (a folded sidebar). */
export function RowEntries({ tips, children }: { tips: boolean; children: ReactNode }) {
  return <EntryContext.Provider value={{ rows: true, labelled: false, tips }}>{children}</EntryContext.Provider>;
}

/** Draws the rail's entries inside as small icon buttons named in tooltips (the sidebar's account row). */
export function IconEntries({ children }: { children: ReactNode }) {
  return <EntryContext.Provider value={{ rows: false, labelled: false, tips: true }}>{children}</EntryContext.Provider>;
}

/** Whether the rail's entries draw as rows here (the sidebar). */
export const useRowEntries = () => useContext(EntryContext).rows;

/**
 * One rail entry: a tile on the tile ratio that changes tone when hovered or current, with Zoron's tooltip naming it;
 * or, as a row (the sidebar), the icon and its name.
 */
export function RailButton({
  label,
  caption = label,
  tip = label,
  to,
  href,
  active = false,
  expanded,
  popup = false,
  pressed,
  quiet = false,
  onClick,
  className = '',
  style,
  trail,
  children,
}: {
  label: string;
  /** the name under the entry in a labelled rail, where the label is too long for it */
  caption?: string;
  /** the tooltip, and a row's name, where it differs from the label */
  tip?: string;
  to?: string;
  /** an address outside the panel, opened in a new tab */
  href?: string;
  active?: boolean;
  expanded?: boolean;
  /** opens a menu */
  popup?: boolean;
  /** a switch: on or off (`aria-pressed`) */
  pressed?: boolean;
  /** no tooltip, while a menu opened from the entry names it instead */
  quiet?: boolean;
  onClick?: (event: ReactMouseEvent<HTMLButtonElement>) => void;
  className?: string;
  style?: CSSProperties;
  /** a row's end: a folder's chevron */
  trail?: ReactNode;
  children: ReactNode;
}) {
  const { rows, labelled, tips } = useContext(EntryContext);
  const shared = {
    'aria-label': label,
    'data-active': active || undefined,
    className: `${rows ? 'zoron-side-row' : 'zoron-rail-btn'} ${className}`,
    style,
  };
  const body = rows ? (
    <>
      <span className='zoron-side-icon' aria-hidden>
        {children}
      </span>
      <span className='zoron-side-label' aria-hidden>
        {tip}
      </span>
      {trail}
    </>
  ) : (
    <>
      {children}
      {labelled && (
        <span className='zoron-rail-name' aria-hidden>
          {caption}
        </span>
      )}
    </>
  );
  const trigger = href ? (
    <a href={href} target='_blank' rel='noopener noreferrer' draggable={false} {...shared}>
      {body}
    </a>
  ) : to ? (
    // not natively draggable: the rail's own drag and drop moves servers
    <Link to={to} draggable={false} aria-current={active ? 'page' : undefined} {...shared}>
      {body}
    </Link>
  ) : (
    <button
      type='button'
      onClick={onClick}
      aria-expanded={expanded}
      aria-haspopup={popup ? 'menu' : undefined}
      aria-pressed={pressed}
      {...shared}
    >
      {body}
    </button>
  );
  const tooltip = {
    label: tip,
    position: 'right',
    withArrow: true,
    openDelay: 150,
    disabled: quiet || !tips,
    classNames: { tooltip: 'zoron-tip' },
  } as const;
  // a row fills the sidebar's width, so no inline wrapper round it: Mantine's own tooltip (core's wraps its trigger in
  // a span before panel 1.2.11's `unwrapped`); a row names itself, so it needs none of core's naming
  return rows ? <MantineTooltip {...tooltip}>{trigger}</MantineTooltip> : <Tooltip {...tooltip}>{trigger}</Tooltip>;
}

/** The target under the pointer and the part of it, while a drop there would do something. */
type Hover = { id: UniqueIdentifier; part: DropPart } | null;
const HoverContext = createContext<Hover>(null);

/** A drop target; `part` says where a drop would land while one is over it. */
function useRailDrop(id: string, target: RailDropTarget) {
  const hover = useContext(HoverContext);
  const { setNodeRef } = useDroppable({ id, data: target });
  return { ref: setNodeRef, part: hover?.id === id ? hover.part : undefined };
}

/** A rail server's drag id, which also names its open menu: `loose` or its folder, then the server. */
const serverDragId = (server: Server, from: string | null) => `${from ?? 'loose'}:${server.uuid}`;

/**
 * A server's tile (the user's own look, lib/tiles.ts), draggable. Loose, it is a target that makes a folder of the
 * two; in a folder, a place in it. A right click (or the context menu key), or a finger held on it and let go, opens
 * its menu: customize tile, and the keyboard's way to do what dragging does (move up or down its folder, to another
 * group or a new one, out of its group). `shown` lists the servers of its open folder as the rail shows them, null
 * for a loose one.
 */
function ServerButton({
  server,
  current,
  from,
  shown,
  menu,
  onMenu,
  edits,
}: {
  server: Server;
  current: string | null;
  from: string | null;
  shown: readonly string[] | null;
  menu: boolean;
  onMenu: (open: boolean) => void;
  edits: GroupEdits;
}) {
  const { t } = useExtTranslations();
  const { rows } = useContext(EntryContext);
  const tile = useServerTile(server);
  const groups = useUserStore((state) => state.serverGroups);
  const [dialog, setDialog] = useState<'tile' | 'move' | null>(null);
  const data: DragData = {
    drag: { kind: 'server', serverUuid: server.uuid, from },
    name: server.name,
    egg: server.egg,
  };
  const drag = useDraggable({ id: serverDragId(server, from), data });
  const drop = useRailDrop(
    from ? `member:${from}:${server.uuid}` : `server:${server.uuid}`,
    from ? { kind: 'member', groupUuid: from, serverUuid: server.uuid } : { kind: 'server', serverUuid: server.uuid },
  );
  const up = shown && stepAction(data.drag, shown, -1, groups);
  const down = shown && stepAction(data.drag, shown, 1, groups);
  const leave = from ? dropAction(data.drag, { kind: 'loose' }, 'onto', groups) : null;
  return (
    <>
      {/* opened only by a right click or a held finger; the tile's own click opens the server */}
      <Menu
        opened={menu}
        onChange={(opened) => {
          if (!opened) onMenu(false);
        }}
        position='right-start'
        withinPortal
        returnFocus
      >
        <Menu.Target>
          <div
            ref={(node) => {
              drag.setNodeRef(node);
              drop.ref(node);
            }}
            {...drag.listeners}
            className='zoron-rail-drag'
            data-dragging={drag.isDragging || undefined}
            data-drop={drop.part}
            onContextMenu={(event) => {
              event.preventDefault();
              onMenu(true);
            }}
          >
            <RailButton
              label={tile.label}
              to={`/server/${server.uuidShort}`}
              // core's routes take a server's short or full uuid
              active={current === server.uuidShort || current === server.uuid}
              quiet={menu}
              className={`${rows ? 'zoron-side-server' : 'zoron-rail-server'}${server.isSuspended ? ' opacity-50' : ''}`}
              style={rows ? undefined : tileStyle(tile)}
            >
              {rows ? (
                <TileSquare tile={tile} size={24} />
              ) : (
                <span className='zoron-rail-glyph text-sm font-semibold'>
                  <TileGlyph tile={tile} />
                </span>
              )}
            </RailButton>
          </div>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Label>{tile.label}</Menu.Label>
          <Menu.Item leftSection={<FontAwesomeIcon icon={faPalette} />} onClick={() => setDialog('tile')}>
            {t('tiles.customize', {})}
          </Menu.Item>
          <Menu.Divider />
          {shown && (
            <>
              <Menu.Item
                leftSection={<FontAwesomeIcon icon={faArrowUp} />}
                disabled={!up}
                onClick={() => up && void edits.apply(up)}
              >
                {t('shell.moveUp', {})}
              </Menu.Item>
              <Menu.Item
                leftSection={<FontAwesomeIcon icon={faArrowDown} />}
                disabled={!down}
                onClick={() => down && void edits.apply(down)}
              >
                {t('shell.moveDown', {})}
              </Menu.Item>
            </>
          )}
          <Menu.Item leftSection={<FontAwesomeIcon icon={faFolderPlus} />} onClick={() => setDialog('move')}>
            {t('shell.moveToGroup', {})}
          </Menu.Item>
          {leave && (
            <Menu.Item leftSection={<FontAwesomeIcon icon={faFolderMinus} />} onClick={() => void edits.apply(leave)}>
              {t('shell.removeFromGroup', {})}
            </Menu.Item>
          )}
        </Menu.Dropdown>
      </Menu>
      {dialog === 'tile' && <TileEditor server={server} onClose={() => setDialog(null)} />}
      {dialog === 'move' && (
        <MoveModal
          label={tile.label}
          drag={{ kind: 'server', serverUuid: server.uuid, from }}
          onClose={() => setDialog(null)}
          onMove={(action) => void edits.apply(action)}
        />
      )}
    </>
  );
}

/**
 * "Move to group…": the server's other groups (one it is already in, or a full one, can't take it) and a new group
 * of its own, the keyboard's way to make a folder.
 */
function MoveModal({
  label,
  drag,
  onClose,
  onMove,
}: {
  label: string;
  drag: Extract<RailDrag, { kind: 'server' }>;
  onClose: () => void;
  onMove: (action: RailDropAction) => void;
}) {
  const { t } = useExtTranslations();
  const groups = useUserStore((state) => state.serverGroups);
  const folderColor = useFolderColor();
  const others = groups
    .filter((group) => group.uuid !== drag.from && group.serverOrder.length > 0)
    .sort((a, b) => a.order - b.order);
  const move = (action: RailDropAction) => {
    onClose();
    onMove(action);
  };

  return (
    <Modal opened onClose={onClose} title={t('shell.moveTitle', { name: label })}>
      <div className='flex flex-col gap-2'>
        {others.map((group) => {
          const action = dropAction(drag, { kind: 'folder', groupUuid: group.uuid }, 'onto', groups);
          return (
            <Button
              key={group.uuid}
              variant='default'
              fullWidth
              justify='flex-start'
              disabled={!action}
              leftSection={<FontAwesomeIcon icon={faFolder} style={{ color: folderColor(group.name) }} />}
              onClick={() => {
                if (action) move(action);
              }}
            >
              {group.name}
            </Button>
          );
        })}
        <Button
          variant='default'
          fullWidth
          justify='flex-start'
          leftSection={<FontAwesomeIcon icon={faFolderPlus} />}
          // a folder of the server alone, named and placed as one made by a drop
          onClick={() =>
            move({ kind: 'create', serverOrder: [drag.serverUuid], serverUuid: drag.serverUuid, from: drag.from })
          }
        >
          {t('shell.newGroup', {})}
        </Button>
      </div>
      <ModalFooter>
        <Button variant='default' onClick={onClose}>
          {t('shell.cancel', {})}
        </Button>
      </ModalFooter>
    </Modal>
  );
}

/** The group changes the rail makes. */
type GroupEdits = {
  apply: (action: RailDropAction) => Promise<void>;
  rename: (group: RailGroup, name: string) => Promise<void>;
  ungroup: (group: RailGroup) => Promise<void>;
};

/**
 * The group changes the rail makes, each applied to core's store first (so the rail and the dashboard move at
 * once) and then saved; a failure says why and reloads the groups.
 */
function useGroupEdits(): GroupEdits {
  const { t } = useExtTranslations();
  const { addToast } = useToast();
  const queryClient = useQueryClient();

  const run = async (edit: () => Promise<void>) => {
    try {
      await edit();
    } catch (err) {
      addToast(httpErrorToHuman(err), 'error');
      await queryClient.invalidateQueries({ queryKey: ['zoron', 'rail-groups'] });
    }
  };
  const setOrder = (uuid: string, serverOrder: string[]) => {
    useUserStore.getState().updateServerGroup(uuid, { serverOrder });
    return updateServerGroup(uuid, { serverOrder });
  };
  const setGroupOrder = (order: string[]) => {
    const { serverGroups, setServerGroups } = useUserStore.getState();
    setServerGroups(serverGroups.map((group) => ({ ...group, order: order.indexOf(group.uuid) })));
    return updateServerGroupsOrder(order);
  };
  const remove = (group: RailGroup) => {
    const { serverGroups, setServerGroups } = useUserStore.getState();
    setServerGroups(serverGroups.filter((other) => other.uuid !== group.uuid));
    return deleteServerGroup(group.uuid);
  };

  return {
    /** A drop. A folder emptied by one goes, as on Discord. */
    apply: (action: RailDropAction) =>
      run(async () => {
        if (action.kind === 'groups') return setGroupOrder(action.order);
        if (action.kind === 'create') {
          const before = [...useUserStore.getState().serverGroups].sort((a, b) => a.order - b.order);
          const group = await createServerGroup({ name: t('shell.newGroup', {}), serverOrder: action.serverOrder });
          useUserStore.getState().addServerGroup(group);
          // core starts a new group at order 0; it belongs after the others, next to the loose servers it came from
          if (before.length > 0) await setGroupOrder([...before.map((other) => other.uuid), group.uuid]);
        } else if (action.to) {
          await setOrder(action.to, action.serverOrder);
        }
        // a reorder within one folder has nothing to take out
        if (!action.from || (action.kind === 'move' && action.from === action.to)) return;
        const source = useUserStore.getState().serverGroups.find((group) => group.uuid === action.from);
        if (!source) return;
        const rest = source.serverOrder.filter((uuid) => uuid !== action.serverUuid);
        await (rest.length > 0 ? setOrder(source.uuid, rest) : remove(source));
      }),
    rename: (group: RailGroup, name: string) =>
      run(async () => {
        useUserStore.getState().updateServerGroup(group.uuid, { name });
        await updateServerGroup(group.uuid, { name });
      }),
    ungroup: (group: RailGroup) => run(() => remove(group)),
  };
}

/**
 * One of core's server groups as a Discord style folder: closed, a tile previewing its first servers, lit while the
 * page shows one of them; open, its servers on a tinted pill under the folder's head. Either is a drop target and
 * draggable (by the head when open) to reorder the folders. A right click (or the context menu key), or a finger
 * held on it and let go, opens its menu (move up or down among `shownFolders`, rename, ungroup); `serverMenu` is the
 * drag id of its server whose menu is open. Empty groups are left out.
 */
function RailFolder({
  group,
  shownFolders,
  open,
  current,
  menu,
  onMenu,
  serverMenu,
  onServerMenu,
  onToggle,
  edits,
}: {
  group: RailGroup;
  shownFolders: readonly string[];
  open: boolean;
  current: string | null;
  menu: boolean;
  onMenu: (open: boolean) => void;
  serverMenu: string | null;
  onServerMenu: (id: string | null) => void;
  onToggle: () => void;
  edits: GroupEdits;
}) {
  const { t } = useExtTranslations();
  const { rows } = useContext(EntryContext);
  const [dialog, setDialog] = useState<'rename' | 'ungroup' | null>(null);
  const drop = useRailDrop(`folder:${group.uuid}`, { kind: 'folder', groupUuid: group.uuid });
  const data: DragData = { drag: { kind: 'folder', groupUuid: group.uuid }, name: group.name };
  const drag = useDraggable({ id: `folder:${group.uuid}`, data });
  const { servers, loaded } = useGroupServers(group);
  const tileOf = useTileOf();
  const folderColor = useFolderColor();
  const groups = useUserStore((state) => state.serverGroups);
  if (group.serverOrder.length === 0 || (loaded && servers.length === 0)) return null;

  const up = stepAction(data.drag, shownFolders, -1, groups);
  const down = stepAction(data.drag, shownFolders, 1, groups);
  const members = servers.map((server) => server.uuid);

  const color = folderColor(group.name);
  const tint = `color-mix(in srgb, ${color} 28%, transparent)`;
  const chevron = (icon: IconDefinition) => <FontAwesomeIcon icon={icon} className='zoron-side-chevron' />;
  const preview =
    servers.length > 0 ? (
      <span
        className={rows ? 'zoron-side-folder-grid' : 'zoron-rail-folder-grid'}
        style={rows ? { background: tint } : undefined}
      >
        {servers.slice(0, FOLDER_PREVIEW).map((server) => {
          const tile = tileOf(server);
          return (
            <span key={server.uuid} style={tileStyle(tile)}>
              {!rows && <TileGlyph tile={tile} letters={1} />}
            </span>
          );
        })}
      </span>
    ) : (
      <FontAwesomeIcon icon={faFolderOpen} style={{ color }} />
    );
  const folder = open ? (
    <div ref={drop.ref} className={rows ? 'zoron-side-folder-open' : 'zoron-rail-folder-open'} data-drop={drop.part}>
      <div
        ref={drag.setNodeRef}
        {...drag.listeners}
        className='zoron-rail-drag'
        data-dragging={drag.isDragging || undefined}
      >
        <RailButton
          label={group.name}
          onClick={onToggle}
          expanded
          quiet={menu}
          className='zoron-rail-folder-head'
          trail={chevron(faChevronDown)}
        >
          <FontAwesomeIcon icon={faFolderOpen} style={{ color }} />
        </RailButton>
      </div>
      {servers.map((server) => (
        <ServerButton
          key={server.uuid}
          server={server}
          current={current}
          from={group.uuid}
          shown={members}
          menu={serverMenu === serverDragId(server, group.uuid)}
          onMenu={(open) => onServerMenu(open ? serverDragId(server, group.uuid) : null)}
          edits={edits}
        />
      ))}
    </div>
  ) : (
    <div
      ref={(node) => {
        drag.setNodeRef(node);
        drop.ref(node);
      }}
      {...drag.listeners}
      className='zoron-rail-drag'
      data-dragging={drag.isDragging || undefined}
      data-drop={drop.part}
    >
      <RailButton
        label={group.name}
        onClick={onToggle}
        expanded={false}
        quiet={menu}
        active={servers.some((server) => current === server.uuidShort || current === server.uuid)}
        className={rows ? 'zoron-side-folder' : 'zoron-rail-folder'}
        style={rows ? undefined : { background: tint }}
        trail={chevron(faChevronRight)}
      >
        {preview}
      </RailButton>
    </div>
  );

  return (
    <>
      {/* opened only by a right click or a held finger; the target's own click toggles the folder */}
      <Menu
        opened={menu}
        onChange={(opened) => {
          if (!opened) onMenu(false);
        }}
        position='right-start'
        withinPortal
        returnFocus
      >
        <Menu.Target>
          <div
            className={`zoron-rail-folder-wrap flex shrink-0 ${rows ? 'flex-col' : 'justify-center'}`}
            onContextMenu={(event) => {
              event.preventDefault();
              onMenu(true);
            }}
          >
            {folder}
          </div>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Label>{group.name}</Menu.Label>
          <Menu.Item
            leftSection={<FontAwesomeIcon icon={faArrowUp} />}
            disabled={!up}
            onClick={() => up && void edits.apply(up)}
          >
            {t('shell.moveUp', {})}
          </Menu.Item>
          <Menu.Item
            leftSection={<FontAwesomeIcon icon={faArrowDown} />}
            disabled={!down}
            onClick={() => down && void edits.apply(down)}
          >
            {t('shell.moveDown', {})}
          </Menu.Item>
          <Menu.Divider />
          <Menu.Item leftSection={<FontAwesomeIcon icon={faPen} />} onClick={() => setDialog('rename')}>
            {t('shell.renameGroup', {})}
          </Menu.Item>
          <Menu.Item
            color='red'
            leftSection={<FontAwesomeIcon icon={faFolderMinus} />}
            onClick={() => setDialog('ungroup')}
          >
            {t('shell.ungroup', {})}
          </Menu.Item>
        </Menu.Dropdown>
      </Menu>

      {dialog === 'rename' && (
        <RenameModal group={group} onClose={() => setDialog(null)} onRename={(name) => edits.rename(group, name)} />
      )}
      <ConfirmationModal
        opened={dialog === 'ungroup'}
        onClose={() => setDialog(null)}
        title={t('shell.ungroupTitle', { name: group.name })}
        confirm={t('shell.ungroup', {})}
        onConfirmed={async () => {
          setDialog(null);
          await edits.ungroup(group);
        }}
      >
        {t('shell.ungroupBody', {})}
      </ConfirmationModal>
    </>
  );
}

function RenameModal({
  group,
  onClose,
  onRename,
}: {
  group: RailGroup;
  onClose: () => void;
  onRename: (name: string) => Promise<void>;
}) {
  const { t } = useExtTranslations();
  const [name, setName] = useState(group.name);
  const trimmed = name.trim();
  // core's limits on a group name, in characters
  const valid = [...trimmed].length >= 2 && [...trimmed].length <= 31;

  const save = () => {
    if (!valid) return;
    onClose();
    if (trimmed !== group.name) void onRename(trimmed);
  };

  return (
    <Modal opened onClose={onClose} title={t('shell.renameTitle', { name: group.name })}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <TextInput
          label={t('shell.groupName', {})}
          value={name}
          onChange={(event) => setName(event.currentTarget.value)}
          error={trimmed && !valid ? t('shell.groupNameLength', {}) : undefined}
          data-autofocus
        />
        <ModalFooter>
          <Button variant='default' onClick={onClose}>
            {t('shell.cancel', {})}
          </Button>
          <Button type='submit' disabled={!valid}>
            {t('shell.save', {})}
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  );
}

/** Which targets win when the pointer is over several: a server before the folder around it, before free space. */
const RANK: Record<RailDropTarget['kind'], number> = { server: 0, member: 0, folder: 1, loose: 2 };

/** The best ranked targets under the pointer; a folder being dragged only looks at other folders. */
const collision: CollisionDetection = (args) => {
  // set by useDraggable in this file
  const data = args.active.data.current as DragData | undefined;
  const ranked = pointerWithin(args).flatMap((hit) => {
    // set by useDroppable in this file
    const target = args.droppableContainers.find((container) => container.id === hit.id)?.data.current as
      | RailDropTarget
      | undefined;
    if (!target || (data?.drag.kind === 'folder' && target.kind !== 'folder')) return [];
    return [{ hit, rank: RANK[target.kind] }];
  });
  const best = Math.min(...ranked.map((entry) => entry.rank));
  return ranked.filter((entry) => entry.rank === best).map((entry) => entry.hit);
};

/** The finger that started a drag, or null when a mouse did. */
function touchOf(event: Event): Touch | null {
  return typeof TouchEvent !== 'undefined' && event instanceof TouchEvent ? (event.touches[0] ?? null) : null;
}

/** Where a drop lands: the target, the part of it under the pointer, and what it does there. */
function resolveDrop({ active, over, delta, activatorEvent }: DragMoveEvent) {
  // set by useDraggable and useDroppable in this file
  const data = active.data.current as DragData | undefined;
  const target = over?.data.current as RailDropTarget | undefined;
  if (!data || !over || !target) return null;
  const startY =
    touchOf(activatorEvent)?.clientY ?? (activatorEvent instanceof MouseEvent ? activatorEvent.clientY : 0);
  const part = dropPart(data.drag, target, (startY + delta.y - over.rect.top) / over.rect.height);
  const action = dropAction(data.drag, target, part, useUserStore.getState().serverGroups);
  return action && { id: over.id, part, action };
}

/** A drag ends with a mouseup over a tile, whose click would follow the link; this eats that one click. */
function swallowNextClick() {
  const stop = (event: MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
  };
  window.addEventListener('click', stop, { capture: true, once: true });
  setTimeout(() => window.removeEventListener('click', stop, { capture: true }), 0);
}

/** The first page of the user's servers, for the ones in no group (only while `list` shows them). */
function useLooseServers(signedIn: boolean, list: Pick<ZoronTheme, 'railServers' | 'railServerCount'>) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['zoron', 'rail-servers', user?.uuid],
    queryFn: () => getServers(1),
    // folders fetch their own servers: the list is only for the loose ones
    enabled: signedIn && list.railServers === 'all' && list.railServerCount > 0,
    staleTime: 60_000,
  });
}

/**
 * Whether `RailServers` has what it lists (the groups, and the loose servers where they show), so a list placed above
 * other content (the sidebar's) can hold that content back rather than push it down as the servers arrive.
 */
export function useRailServersSettled(signedIn: boolean, list: Pick<ZoronTheme, 'railServers' | 'railServerCount'>) {
  const groupsLoaded = useLoadServerGroups();
  const loose = useLooseServers(signedIn, list);
  if (!signedIn || list.railServers === 'none') return true;
  const looseShown = list.railServers === 'all' && list.railServerCount > 0;
  return groupsLoaded && (!looseShown || loose.status !== 'pending');
}

/**
 * The folders and loose servers (as many as `list` asks for), with Discord's drag and drop: a server onto a loose one
 * makes a folder, onto a folder moves it in, between the servers of an open folder takes that place, onto free space
 * takes it out of its folder; a folder dragged between folders reorders them. A mouse drags after 6px; a finger after
 * a 250ms press, so a swipe still scrolls. `inline`: a part of a longer list that scrolls as a whole (the dock, the
 * sidebar), rather than a scroller of its own.
 */
export function RailServers({
  current,
  signedIn,
  list,
  inline = false,
}: {
  current: string | null;
  signedIn: boolean;
  list: Pick<ZoronTheme, 'railServers' | 'railServerCount'>;
  inline?: boolean;
}) {
  const servers = useLooseServers(signedIn, list);
  const groups = useUserStore((state) => state.serverGroups);
  const groupsLoaded = useLoadServerGroups();
  const edits = useGroupEdits();
  const [dragging, setDragging] = useState<DragData | null>(null);
  const [hover, setHover] = useState<Hover>(null);
  // a folder's group uuid, or a server's drag id (serverDragId)
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const tileOf = useTileOf();
  const folderColor = useFolderColor();
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 6 } }),
  );
  const [openFolders, setOpenFolders] = useState(() => {
    try {
      return parseOpenFolders(localStorage.getItem(FOLDERS_KEY));
    } catch {
      return [];
    }
  });

  const toggleFolder = (uuid: string) => {
    const next = openFolders.includes(uuid) ? openFolders.filter((open) => open !== uuid) : [...openFolders, uuid];
    setOpenFolders(next);
    try {
      localStorage.setItem(FOLDERS_KEY, JSON.stringify(next));
    } catch {
      // storage blocked: the state lasts until the next load
    }
  };

  const onDragStart = ({ active }: DragStartEvent) => {
    // set by useDraggable in this file
    const data = active.data.current as DragData | undefined;
    setDragging(data ?? null);
    setMenuFor(null);
  };
  const onDragMove = (event: DragMoveEvent) => {
    const drop = resolveDrop(event);
    if (drop?.id !== hover?.id || drop?.part !== hover?.part) setHover(drop && { id: drop.id, part: drop.part });
  };
  const onDragEnd = (event: DragEndEvent) => {
    const drop = resolveDrop(event);
    setDragging(null);
    setHover(null);
    swallowNextClick();
    // set by useDraggable in this file
    const data = event.active.data.current as DragData | undefined;
    // a finger held on a folder or a server and let go where it was opens its menu, the touch right click
    if (data && touchOf(event.activatorEvent) && Math.hypot(event.delta.x, event.delta.y) < 8) {
      setMenuFor(data.drag.kind === 'folder' ? data.drag.groupUuid : String(event.active.id));
      return;
    }
    if (drop) void edits.apply(drop.action);
  };
  const onDragCancel = () => {
    setDragging(null);
    setHover(null);
  };

  const ghostTile =
    dragging?.drag.kind === 'server'
      ? tileOf({ uuid: dragging.drag.serverUuid, name: dragging.name, egg: dragging.egg })
      : null;
  const ghostColor = dragging?.drag.kind === 'folder' ? folderColor(dragging.name) : null;
  const folders = [...groups].sort((a, b) => a.order - b.order);
  // the folders the rail shows (empty groups are left out), the list Move up and Move down step along
  const shownFolders = folders.filter((group) => group.serverOrder.length > 0).map((group) => group.uuid);

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collision}
      onDragStart={onDragStart}
      onDragMove={onDragMove}
      // `over` changes after the move that caused it; this catches the pointer resting on a new target
      onDragOver={onDragMove}
      onDragEnd={onDragEnd}
      onDragCancel={onDragCancel}
    >
      <HoverContext.Provider value={hover}>
        <LooseZone dragging={dragging !== null} inline={inline}>
          {folders.map((group) => (
            <RailFolder
              key={group.uuid}
              group={group}
              shownFolders={shownFolders}
              open={openFolders.includes(group.uuid)}
              current={current}
              menu={menuFor === group.uuid}
              onMenu={(open) => setMenuFor(open ? group.uuid : null)}
              serverMenu={menuFor}
              onServerMenu={setMenuFor}
              onToggle={() => toggleFolder(group.uuid)}
              edits={edits}
            />
          ))}
          {/* until the groups load, a grouped server can't be told from a loose one */}
          {groupsLoaded &&
            railList(servers.data?.data ?? [], groups, list).loose.map((server) => (
              <ServerButton
                key={server.uuid}
                server={server}
                current={current}
                from={null}
                shown={null}
                menu={menuFor === serverDragId(server, null)}
                onMenu={(open) => setMenuFor(open ? serverDragId(server, null) : null)}
                edits={edits}
              />
            ))}
        </LooseZone>
      </HoverContext.Provider>
      {/* on body, so the drawer's transform can't offset it */}
      {createPortal(
        <DragOverlay dropAnimation={null}>
          {ghostTile && (
            <div className='zoron-rail-btn zoron-rail-server zoron-rail-ghost' style={tileStyle(ghostTile)}>
              <span className='zoron-rail-glyph text-sm font-semibold'>
                <TileGlyph tile={ghostTile} />
              </span>
            </div>
          )}
          {ghostColor && (
            <div
              className='zoron-rail-btn zoron-rail-folder zoron-rail-ghost'
              style={{ background: `color-mix(in srgb, ${ghostColor} 28%, transparent)` }}
            >
              <FontAwesomeIcon icon={faFolderOpen} style={{ color: ghostColor }} />
            </div>
          )}
        </DragOverlay>,
        document.body,
      )}
    </DndContext>
  );
}

/** The scrolling list (or an `inline` part of one), which is also the free space a server leaves its folder through. */
function LooseZone({ dragging, inline, children }: { dragging: boolean; inline: boolean; children: ReactNode }) {
  const { rows } = useContext(EntryContext);
  const drop = useRailDrop(LOOSE_ID, { kind: 'loose' });
  const look = rows
    ? 'zoron-side-servers flex flex-col gap-0.5'
    : `zoron-rail-servers flex w-full flex-col items-center gap-2 py-1 ${inline ? 'shrink-0' : 'min-h-0 flex-1 overflow-y-auto'}`;
  return (
    <div ref={drop.ref} className={look} data-dragging={dragging || undefined} data-drop={drop.part}>
      {children}
    </div>
  );
}

const AREAS: { area: Area; to: string; icon: IconDefinition; label: 'shell.home' | 'shell.admin'; admin: boolean }[] = [
  { area: 'home', to: '/', icon: faHouse, label: 'shell.home', admin: false },
  { area: 'admin', to: '/admin', icon: faShieldHalved, label: 'shell.admin', admin: true },
];

/** The server a page is on (`/server/<id>/…`, as the URL has it), which the rail and the sidebar mark. */
export const currentServer = (area: Area, pathname: string) =>
  area === 'server' ? (pathname.split('/')[2] ?? null) : null;

/**
 * The head of every side layout: search (`railSearch`, core's quick actions), Home and Admin (`railAdmin`, admins
 * only). Home is not lit on `/account` pages; the avatar is.
 */
export function NavStart({ area }: { area: Area }) {
  const { t } = useExtTranslations();
  const theme = useZoronTheme();
  const { pathname } = useLocation();
  const { user } = useAuth();
  const setQuickActionsOpen = useQuickActionsStore((state) => state.setOpen);
  return (
    <>
      {theme.railSearch && (
        <RailButton label={t('shell.search', {})} onClick={() => setQuickActionsOpen(true)}>
          <FontAwesomeIcon icon={faMagnifyingGlass} />
        </RailButton>
      )}
      {AREAS.filter((entry) => !entry.admin || (theme.railAdmin && isAdmin(user))).map((entry) => (
        <RailButton
          key={entry.area}
          label={t(entry.label, {})}
          to={entry.to}
          // account pages belong to the dashboard, but the avatar at the bottom is the one lit for them
          active={area === entry.area && !pathname.startsWith('/account')}
        >
          <FontAwesomeIcon icon={entry.icon} />
        </RailButton>
      ))}
    </>
  );
}

/** The site's pinned links (`railLinks`): root relative ones load in place, the rest open a new tab and say so. */
export function NavLinks() {
  const { t } = useExtTranslations();
  const links = useZoronTheme().railLinks;
  return links.map((link, index) => {
    const external = opensNewTab(link.url);
    return (
      <RailButton
        key={index}
        label={external ? t('shell.newTab', { name: link.label }) : link.label}
        tip={link.label}
        caption={link.label}
        to={external ? undefined : link.url}
        href={external ? link.url : undefined}
      >
        <FontAwesomeIcon icon={LOGIN_LINK_GLYPHS[link.icon]} />
      </RailButton>
    );
  });
}

/**
 * Core's account menu (the account, colour scheme, address redaction, logging out), opened from core's own account
 * card: `ref` goes on a hidden box holding it, `open` sends it the right click core opens the menu on, beside the
 * button pressed. Without the card (a core that renamed it), `open` is a plain way to the account.
 */
export function useAccountMenu() {
  const navigate = useNavigate();
  const ref = useRef<HTMLDivElement>(null);
  const open = (event: ReactMouseEvent<HTMLButtonElement>) => {
    const card = ref.current?.querySelector('#sidebar-account-card');
    if (!card) {
      navigate('/account');
      return;
    }
    const box = event.currentTarget.getBoundingClientRect();
    card.dispatchEvent(
      new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: box.right + 8, clientY: box.top }),
    );
  };
  return { ref, open };
}

/**
 * `railSchemeToggle`'s switch, for every layout's button: `next` is the other scheme, `change` moves to it in one press
 * (from 'auto' too, which it then leaves), as core's account menu sets it, the new scheme opening out from the pressed
 * button where the browser has view transitions and motion is on.
 */
export function useSchemeSwitch() {
  const motion = useZoronTheme().motion;
  const { setColorScheme } = useMantineColorScheme();
  const next = otherScheme(useComputedColorScheme('dark'));

  const change = (event: ReactMouseEvent<HTMLButtonElement>) => {
    const still = motion === 'none' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still || !document.startViewTransition) {
      setColorScheme(next);
      return;
    }
    const box = event.currentTarget.getBoundingClientRect();
    const [x, y] = [box.left + box.width / 2, box.top + box.height / 2];
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    const transition = document.startViewTransition(() => flushSync(() => setColorScheme(next)));
    void transition.ready.then(() =>
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 450, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', pseudoElement: '::view-transition-new(root)' },
      ),
    );
  };

  return { next, change };
}

/** The scheme switch as a rail entry. */
export function SchemeButton() {
  const { t } = useExtTranslations();
  const { next, change } = useSchemeSwitch();
  return (
    <RailButton
      label={t(next === 'light' ? 'shell.toLight' : 'shell.toDark', {})}
      caption={t(next === 'light' ? 'shell.light' : 'shell.dark', {})}
      onClick={change}
    >
      <FontAwesomeIcon icon={next === 'light' ? faSun : faMoon} />
    </RailButton>
  );
}

/**
 * `railMotionToggle`: the visitor's own "Reduce motion", kept in this browser (lib/store.ts), which rests every
 * animation for them as `motion: 'none'` does.
 */
export function MotionButton() {
  const { t } = useExtTranslations();
  const reduce = useMotionPref() === 'reduce';
  return (
    <RailButton
      label={t('shell.reduceMotion', {})}
      caption={t('shell.motion', {})}
      pressed={reduce}
      onClick={() => setMotionPref(reduce ? null : 'reduce')}
    >
      <FontAwesomeIcon icon={faWandMagicSparkles} />
    </RailButton>
  );
}

/**
 * The rail: the app, search, Home and Admin, the user's folders and servers, the site's pinned links, the scheme and
 * motion switches, the panel's toggle (`onToggle`, the desktop's with `navCollapse: 'toggle'`) and the avatar, each
 * part as the theme's rail options ask. The avatar opens core's account menu from core's own account card, `account`,
 * kept mounted but hidden here in place of the panel's footer. `labelled` (the phone drawer) or `railLabels` names
 * each entry under it.
 *
 * The dock (`sidebar: 'dock'`) is this rail with the area's page links, `pages`, above the servers in one scrolling
 * list, and `block` (the server block's button) at the head or the foot as `blockAt` says. While `pagesWaiting` (core's
 * menu still loading, `menuWaiting`) the servers wait too, so the links arriving never push them down.
 */
export function Rail({
  area,
  account,
  labelled = false,
  collapsed,
  onToggle,
  pages,
  block,
  blockAt = 'top',
  pagesWaiting = false,
}: {
  area: Area;
  account: ReactNode[];
  labelled?: boolean;
  collapsed?: boolean;
  onToggle?: () => void;
  pages?: ReactNode;
  block?: ReactNode;
  blockAt?: ServerBlock;
  pagesWaiting?: boolean;
}) {
  const { t } = useExtTranslations();
  const theme = useZoronTheme();
  const { pathname } = useLocation();
  const { user } = useAuth();
  const accountMenu = useAccountMenu();
  const named = labelled || theme.railLabels;
  const look = railCurrent(theme);
  const servers = theme.railServers !== 'none' && !(pages !== undefined && pagesWaiting) && (
    <RailServers
      current={currentServer(area, pathname)}
      signedIn={!!user && !user.suspended}
      list={theme}
      inline={pages !== undefined}
    />
  );

  return (
    <EntryContext.Provider value={{ rows: false, labelled: named, tips: !named }}>
      <nav
        className='zoron-rail flex h-full w-[72px] shrink-0 flex-col items-center gap-2 py-3'
        aria-label={t('shell.menu', {})}
        data-labelled={named || undefined}
        data-current={look === 'classic' ? undefined : look}
      >
        <Link to='/' className='mb-1 grid size-11 place-items-center' aria-label={t('shell.home', {})}>
          <AppMark />
        </Link>
        <NavStart area={area} />
        {blockAt === 'top' && block}

        {pages !== undefined ? (
          <div
            className='zoron-dock-scroll flex min-h-0 w-full flex-1 flex-col items-center gap-2 overflow-y-auto py-1'
            data-waiting={pagesWaiting || undefined}
          >
            <div className='zoron-rail-sep' />
            {pages}
            {servers && (
              <>
                <div className='zoron-rail-sep' />
                {servers}
              </>
            )}
          </div>
        ) : servers ? (
          <>
            <div className='zoron-rail-sep' />
            {servers}
          </>
        ) : (
          <div className='flex-1' />
        )}

        {blockAt === 'bottom' && block}
        {theme.railLinks.length > 0 && (
          <>
            <div className='zoron-rail-sep' />
            <NavLinks />
          </>
        )}
        {theme.railSchemeToggle && <SchemeButton />}
        {theme.railMotionToggle && <MotionButton />}
        {onToggle && (
          <RailButton
            label={collapsed ? t('shell.expand', {}) : t('shell.collapse', {})}
            caption={t('shell.panel', {})}
            onClick={onToggle}
          >
            <FontAwesomeIcon icon={collapsed ? faAnglesRight : faAnglesLeft} />
          </RailButton>
        )}
        {user && (
          <RailButton
            label={t('shell.account', {})}
            onClick={accountMenu.open}
            popup
            active={pathname.startsWith('/account')}
            className='zoron-rail-avatar'
          >
            <Avatar src={user.avatar} name={user.username} size={40} radius='xl' />
          </RailButton>
        )}
        <div ref={accountMenu.ref} hidden>
          {account}
        </div>
      </nav>
    </EntryContext.Provider>
  );
}
