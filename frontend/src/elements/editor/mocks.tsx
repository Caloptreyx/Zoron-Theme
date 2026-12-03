import type { CSSProperties, ReactNode } from 'react';
import { alpha, mix } from '../../lib/color.ts';
import { GRID_COLUMNS, gridRows } from '../../lib/grid.ts';
import {
  type Backdrop,
  type ButtonStyle,
  type ConsoleBarItem,
  type ConsoleGraph,
  FONT_STACKS,
  type ContentWidth,
  type Font,
  type HomeLayout,
  type LayoutLook,
  type LoginButtons,
  type LoginLayout,
  type LoginLinkPlace,
  type NavCollapse,
  type NavFrame,
  type NavStyle,
  type OverviewHeader,
  type OverviewItem,
  type OverviewUsage,
  type PageTitle,
  type Pattern,
  type PhoneNav,
  type PresetLook,
  type RailPanelWidth,
  type RailServers,
  type ServerBlock,
  type Sidebar,
  type Surface,
  type TabStyle,
  type TerminalPalette,
  type TerminalScheme,
  type TerminalSkin,
  type TileColors,
  type TopNavStyle,
  type Transition,
  type ZoronTheme,
} from '../../lib/theme.ts';
import { serverTile, tilePaint } from '../../lib/tiles.ts';
import { sparkBars, sparkPath } from '../console/telemetry.ts';

/**
 * Small drawings of each option, painted with the draft's own colours, so a choice shows what it does before it is
 * picked. They mirror app.css's rules at thumbnail scale; they never touch the real page.
 */

type Look = Pick<PresetLook, 'accent' | 'accent2' | 'background' | 'surface' | 'text'> &
  Partial<Pick<PresetLook, 'backdropIntensity' | 'radius' | 'controlRadius'>> &
  Partial<Pick<ZoronTheme, 'tileColors'>>;

const gradient = (t: Look) => `linear-gradient(135deg,${t.accent},${t.accent2})`;

/** The backdrop's light fields as one CSS background, the page colour last. */
export function backdropBackground(t: Look, backdrop: Backdrop, strength = (t.backdropIntensity ?? 60) / 100): string {
  const f1 = alpha(t.accent, 0.55 * strength);
  const f2 = alpha(t.accent2, 0.45 * strength);
  const f3 = alpha(mix(t.accent, t.accent2, 0.5), 0.35 * strength);
  const layers: Record<Backdrop, string[]> = {
    aurora: [
      `radial-gradient(70% 60% at 18% 12%,${f1},transparent 70%)`,
      `radial-gradient(60% 55% at 86% 18%,${f2},transparent 70%)`,
      `radial-gradient(80% 60% at 58% 100%,${f3},transparent 70%)`,
    ],
    spotlight: [
      `radial-gradient(90% 60% at 50% 0%,${f1},transparent 72%)`,
      `radial-gradient(45% 35% at 62% 4%,${f2},transparent 70%)`,
    ],
    mesh: [
      `radial-gradient(60% 55% at 8% 8%,${f1},transparent 70%)`,
      `radial-gradient(60% 55% at 94% 10%,${f2},transparent 70%)`,
      `radial-gradient(60% 55% at 90% 94%,${f1},transparent 70%)`,
      `radial-gradient(60% 55% at 10% 92%,${f3},transparent 70%)`,
    ],
    solid: [],
  };
  return [...layers[backdrop], t.background].join(',');
}

const frame = (t: Look, backdrop: Backdrop, children: ReactNode, extra: CSSProperties = {}, strength?: number) => (
  <div
    className='relative h-full w-full overflow-hidden'
    style={{ background: backdropBackground(t, backdrop, strength), ...extra }}
  >
    {children}
  </div>
);

const card = (t: Look, style: CSSProperties = {}) => (
  <div
    className='absolute'
    style={{
      inset: '22% 14% 18% 30%',
      borderRadius: Math.max(3, (t.radius ?? 16) / 3),
      background: alpha(t.surface, 0.75),
      border: `1px solid ${alpha(t.text, 0.12)}`,
      ...style,
    }}
  />
);

/**
 * The backdrop styles drawn at a fixed demonstration strength, not the draft's intensity: at a quiet intensity (Carbon's
 * 22%) every style would be a near-black rectangle. The intensity slider below them sets the real strength.
 */
const BACKDROP_DEMO = 0.9;

export const BackdropMock = ({ look, backdrop }: { look: Look; backdrop: Backdrop }) =>
  frame(look, backdrop, card(look), {}, BACKDROP_DEMO);

function patternStyle(t: Look, pattern: Pattern): CSSProperties {
  const ink = alpha(t.text, 0.14);
  if (pattern === 'grid') {
    return {
      backgroundImage: `linear-gradient(${ink} 1px,transparent 1px),linear-gradient(90deg,${ink} 1px,transparent 1px)`,
      backgroundSize: '12px 12px',
    };
  }
  if (pattern === 'dots')
    return { backgroundImage: `radial-gradient(${ink} 1px,transparent 1.5px)`, backgroundSize: '8px 8px' };
  if (pattern === 'noise') {
    return {
      opacity: 0.35,
      backgroundImage:
        "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
    };
  }
  return {};
}

export const PatternMock = ({ look, pattern }: { look: Look; pattern: Pattern }) =>
  frame(look, 'spotlight', <div className='absolute inset-0' style={patternStyle(look, pattern)} />);

export function SurfaceMock({ look, surface }: { look: Look; surface: Surface }) {
  const fill =
    surface === 'glass' ? alpha(look.surface, 0.55) : surface === 'outline' ? alpha(look.surface, 0.3) : look.surface;
  return frame(
    look,
    'aurora',
    <>
      <div
        className='absolute rounded-full'
        style={{ width: 26, height: 26, left: '40%', top: '30%', background: gradient(look) }}
      />
      {card(look, {
        background: fill,
        backdropFilter: surface === 'glass' ? 'blur(6px)' : undefined,
        border: `1px solid ${alpha(look.text, surface === 'outline' ? 0.3 : 0.12)}`,
      })}
    </>,
    { backgroundColor: look.background },
  );
}

export function SidebarMock({ look, sidebar }: { look: Look; sidebar: Sidebar }) {
  const edge = `1px solid ${alpha(look.text, 0.12)}`;
  const lines = (
    <>
      <div className='h-1.5 w-3/4 rounded-sm' style={{ background: alpha(look.text, 0.3) }} />
      <div className='h-1.5 w-2/3 rounded-sm' style={{ background: alpha(look.text, 0.18) }} />
      <div className='h-1.5 w-1/2 rounded-sm' style={{ background: alpha(look.text, 0.18) }} />
    </>
  );
  if (sidebar === 'rail') {
    return frame(
      look,
      'aurora',
      <>
        {/* the rail, its first square current */}
        <div className='absolute top-1.5 bottom-1.5 left-1 flex flex-col items-center gap-1'>
          {(['current', 'b', 'c', 'd'] as const).map((square) => (
            <div
              key={square}
              className='size-2.5 rounded-[3px]'
              style={{ background: square === 'current' ? gradient(look) : alpha(look.text, 0.18) }}
            />
          ))}
        </div>
        <div className='absolute top-2 bottom-2 flex flex-col gap-1' style={{ left: 18, width: '22%' }}>
          {lines}
        </div>
        {card(look, { inset: '6% 5% 6% 44%', background: alpha(mix(look.surface, look.background, 0.55), 0.8) })}
      </>,
    );
  }
  if (sidebar === 'sidebar') {
    // one labelled column: the mark and name, rows of an icon and a name, the first current
    return frame(
      look,
      'aurora',
      <>
        <div className='absolute top-1.5 bottom-1.5 left-1.5 flex flex-col gap-1' style={{ width: '30%' }}>
          <div className='flex items-center gap-1'>
            <div className='size-2 rounded-[2px]' style={{ background: alpha(look.text, 0.45) }} />
            <div className='h-1.5 flex-1 rounded-sm' style={{ background: alpha(look.text, 0.35) }} />
          </div>
          {[0, 1, 2, 3].map((row) => (
            <div
              key={row}
              className='flex h-2 items-center gap-1 rounded-[2px] px-0.5'
              style={{ background: row === 0 ? alpha(look.accent, 0.35) : undefined }}
            >
              <div className='size-1 rounded-[1px]' style={{ background: alpha(look.text, 0.4) }} />
              <div className='h-1 flex-1 rounded-sm' style={{ background: alpha(look.text, row === 0 ? 0.4 : 0.2) }} />
            </div>
          ))}
        </div>
        {card(look, { inset: '6% 5% 6% 38%', background: alpha(mix(look.surface, look.background, 0.55), 0.8) })}
      </>,
    );
  }
  if (sidebar === 'dock') {
    // one icon column: areas, a rule, the page icons, a rule, server tiles; no side panel
    const shown = homeTiles(look);
    const square = (key: string, background: string) => (
      <div key={key} className='size-2.5 shrink-0 rounded-[3px]' style={{ background }} />
    );
    const rule = (key: string) => (
      <div key={key} className='h-px w-2 shrink-0' style={{ background: alpha(look.text, 0.25) }} />
    );
    return frame(
      look,
      'aurora',
      <>
        <div className='absolute top-1 bottom-1 left-1 flex flex-col items-center gap-[3px] overflow-hidden'>
          {square('home', alpha(look.text, 0.18))}
          {rule('a')}
          {square('page', gradient(look))}
          {square('page2', alpha(look.text, 0.18))}
          {rule('b')}
          {shown.slice(0, 2).map((tile) => square(tile.name, tile.background))}
        </div>
        {card(look, { inset: '6% 5% 6% 20px', background: alpha(mix(look.surface, look.background, 0.55), 0.8) })}
      </>,
    );
  }
  const inset = sidebar === 'docked' ? 0 : 6;
  return frame(
    look,
    'aurora',
    <>
      <div
        className='absolute flex flex-col gap-1 p-1.5'
        style={{
          left: inset,
          top: inset,
          bottom: inset,
          width: '30%',
          borderRadius: sidebar === 'docked' ? 0 : 8,
          background: alpha(look.surface, 0.7),
          border: sidebar === 'docked' ? undefined : edge,
          borderRight: edge,
        }}
      >
        <div className='h-1.5 rounded-sm' style={{ background: gradient(look) }} />
        {lines}
      </div>
      {/* the raised content canvas, as the rail's */}
      {card(look, {
        inset: sidebar === 'docked' ? '5% 4% 5% 36%' : '6% 5% 6% 40%',
        background: alpha(mix(look.surface, look.background, 0.55), 0.8),
      })}
    </>,
  );
}

/** The canvas beside a side navigation drawing, as SidebarMock's. */
const sideCanvas = (look: Look, left: string) =>
  card(look, { inset: `6% 5% 6% ${left}`, background: alpha(mix(look.surface, look.background, 0.55), 0.8) });

/** A side panel's rows, the first current, for the option drawings below. */
const panelRows = (look: Look, count = 4) =>
  Array.from({ length: count }, (_, row) => (
    <div
      key={row}
      className='h-1.5 rounded-sm'
      style={{ width: `${[78, 62, 70, 54][row % 4]}%`, background: alpha(look.text, row === 0 ? 0.35 : 0.18) }}
    />
  ));

/** A rail's squares, the first current. */
const railSquares = (look: Look) => (
  <div className='absolute top-1.5 bottom-1.5 left-1 flex flex-col items-center gap-1'>
    {[0, 1, 2, 3].map((square) => (
      <div
        key={square}
        className='size-2.5 rounded-[3px]'
        style={{ background: square === 0 ? gradient(look) : alpha(look.text, 0.18) }}
      />
    ))}
  </div>
);

/**
 * `navCollapse`: 'toggle' the panel with its fold button at the foot; 'hover' the panel lying over the page, a shadow
 * under it; 'never' the panel open with no button.
 */
export function NavCollapseMock({ look, collapse }: { look: Look; collapse: NavCollapse }) {
  const over = collapse === 'hover';
  return frame(
    look,
    'aurora',
    <>
      {railSquares(look)}
      {sideCanvas(look, over ? '20px' : '46%')}
      <div
        className='absolute top-1.5 bottom-1.5 flex flex-col gap-1 p-1'
        style={{
          left: 18,
          width: '34%',
          borderRadius: 4,
          background: over ? look.surface : undefined,
          border: over ? `1px solid ${alpha(look.text, 0.16)}` : undefined,
          boxShadow: over ? `0 4px 10px ${alpha('#000000', 0.35)}` : undefined,
        }}
      >
        {panelRows(look)}
        {collapse === 'toggle' && (
          <div className='mt-auto size-2 rounded-[2px]' style={{ background: alpha(look.text, 0.35) }} />
        )}
      </div>
    </>,
  );
}

/** `serverBlock`: the server's card above the panel's links or at its foot. */
export function ServerBlockMock({ look, place }: { look: Look; place: ServerBlock }) {
  const block = (
    <div
      className='flex h-3.5 shrink-0 flex-col justify-center gap-0.5 rounded-[3px] px-1'
      style={{ background: alpha(look.text, 0.1) }}
    >
      <div className='h-1 w-3/5 rounded-sm' style={{ background: alpha(look.text, 0.4) }} />
      <div className='h-0.5 w-2/5 rounded-sm' style={{ background: look.accent }} />
    </div>
  );
  return frame(
    look,
    'aurora',
    <>
      {railSquares(look)}
      <div className='absolute top-1.5 bottom-1.5 flex flex-col gap-1' style={{ left: 18, width: '30%' }}>
        {place === 'top' && block}
        {panelRows(look, 3)}
        {place === 'bottom' && <div className='mt-auto'>{block}</div>}
      </div>
      {sideCanvas(look, '44%')}
    </>,
  );
}

/** `navFrame`: the navigation flush with the window's edge, or one card inset from it. */
export function NavFrameMock({ look, frame: navFrame }: { look: Look; frame: NavFrame }) {
  const floating = navFrame === 'floating';
  return frame(
    look,
    'aurora',
    <>
      <div
        className='absolute flex flex-col gap-1 p-1'
        style={{
          left: floating ? 5 : 0,
          top: floating ? '6%' : 0,
          bottom: floating ? '6%' : 0,
          width: '30%',
          borderRadius: floating ? 6 : 0,
          background: floating ? alpha(look.surface, 0.85) : undefined,
          border: floating ? `1px solid ${alpha(look.text, 0.14)}` : undefined,
        }}
      >
        {panelRows(look)}
      </div>
      {sideCanvas(look, floating ? '38%' : '34%')}
    </>,
  );
}

/**
 * The top bar (`sidebar: 'top'`) in its `topNavStyle`, the page's canvas under it: 'bar' one flush row (mark, links,
 * actions), 'centred' a floating card with the links in a pill at its centre, 'tabs' a slim row over a tab row with its
 * current tab underlined, 'rail' the rail down the left and a row of links across the content column.
 */
export function TopNavMock({ look, style }: { look: Look; style: TopNavStyle }) {
  const edge = `1px solid ${alpha(look.text, 0.12)}`;
  const quiet = alpha(look.text, 0.22);
  const canvas = alpha(mix(look.surface, look.background, 0.55), 0.8);
  const mark = <div className='size-2 shrink-0 rounded-[2px]' style={{ background: gradient(look) }} />;
  const links = (current: number, count = 4, underline = false) =>
    Array.from({ length: count }, (_, i) => (
      <div
        key={i}
        className='h-1 w-3 shrink-0 rounded-sm'
        style={{
          background: i === current && !underline ? gradient(look) : quiet,
          boxShadow: i === current && underline ? `0 3px 0 ${look.accent}` : undefined,
        }}
      />
    ));
  const actions = (
    <div className='ml-auto flex shrink-0 items-center gap-1'>
      <div className='size-1.5 rounded-full' style={{ background: quiet }} />
      <div className='size-1.5 rounded-full' style={{ background: quiet }} />
      <div className='size-2.5 rounded-full' style={{ background: alpha(look.text, 0.4) }} />
    </div>
  );

  if (style === 'rail') {
    return frame(
      look,
      'aurora',
      <>
        <div className='absolute top-1 bottom-1 left-1 flex flex-col items-center gap-1'>
          {mark}
          {[0, 1, 2].map((i) => (
            <div key={i} className='size-2 rounded-[2px]' style={{ background: alpha(look.text, 0.18) }} />
          ))}
        </div>
        <div className='absolute top-0 right-1 flex h-3 items-center gap-1' style={{ left: 16 }}>
          {links(0)}
        </div>
        {card(look, { inset: '13px 4px 4px 16px', background: canvas })}
      </>,
    );
  }
  if (style === 'tabs') {
    return frame(
      look,
      'aurora',
      <>
        <div
          className='absolute inset-x-0 top-0 flex flex-col'
          style={{ background: alpha(look.surface, 0.7), borderBottom: edge }}
        >
          <div className='flex h-2.5 items-center gap-1 px-1.5'>
            {mark}
            <div className='h-1 w-2.5 rounded-sm' style={{ background: quiet }} />
            <div className='h-1 w-2.5 rounded-sm' style={{ background: quiet }} />
            {actions}
          </div>
          <div className='flex h-2.5 items-center gap-1.5 px-1.5'>{links(1, 5, true)}</div>
        </div>
        {card(look, { inset: '25px 4px 4px 4px', background: canvas })}
      </>,
    );
  }
  const floating = style === 'centred';
  return frame(
    look,
    'aurora',
    <>
      <div
        className='absolute flex items-center gap-1 px-1.5'
        style={{
          left: floating ? 4 : 0,
          right: floating ? 4 : 0,
          top: floating ? 3 : 0,
          height: 12,
          borderRadius: floating ? Math.max(3, (look.radius ?? 16) / 4) : 0,
          background: alpha(look.surface, floating ? 0.85 : 0.7),
          border: floating ? edge : undefined,
          borderBottom: edge,
        }}
      >
        {mark}
        {floating ? (
          <div
            className='absolute top-1/2 left-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-1 rounded-full px-1 py-0.5'
            style={{ background: alpha(look.text, 0.08) }}
          >
            {links(0)}
          </div>
        ) : (
          <div className='flex items-center gap-1 pl-1'>{links(0)}</div>
        )}
        {actions}
      </div>
      {card(look, { inset: `${floating ? 19 : 16}px 4px 4px 4px`, background: canvas })}
    </>,
  );
}

/** The panel beside the rail at `railPanelWidth`, the page's canvas taking what it leaves. */
export function RailWidthMock({ look, width }: { look: Look; width: RailPanelWidth }) {
  const panel = { narrow: 18, default: 26, wide: 36 }[width];
  return frame(
    look,
    'aurora',
    <>
      <div className='absolute top-1.5 bottom-1.5 left-1 flex flex-col items-center gap-1'>
        {(['current', 'b', 'c', 'd'] as const).map((square) => (
          <div
            key={square}
            className='size-2.5 rounded-[3px]'
            style={{ background: square === 'current' ? gradient(look) : alpha(look.text, 0.18) }}
          />
        ))}
      </div>
      <div className='absolute top-2 bottom-2 flex flex-col gap-1' style={{ left: 18, width: panel }}>
        {(['72%', '58%', '64%', '50%'] as const).map((line, index) => (
          <div
            key={index}
            className='h-1.5 rounded-sm'
            style={{ width: line, background: alpha(look.text, index === 0 ? 0.3 : 0.18) }}
          />
        ))}
      </div>
      {card(look, {
        inset: `6% 5% 6% ${18 + panel + 6}px`,
        background: alpha(mix(look.surface, look.background, 0.55), 0.8),
      })}
    </>,
  );
}

/** What the rail lists (`railServers`): Home, then a folder and loose server tiles, the folders alone, or nothing. */
export function RailServersMock({ look, servers }: { look: Look; servers: RailServers }) {
  const shown = homeTiles(look);
  const folder = (key: number) => (
    <div
      key={`folder-${key}`}
      className='grid size-3 grid-cols-2 gap-px rounded-[3px] p-px'
      style={{ background: alpha(look.text, 0.14) }}
    >
      {shown.slice(key * 4, key * 4 + 4).map((tile) => (
        <div key={tile.name} className='rounded-[1px]' style={{ background: tile.background }} />
      ))}
    </div>
  );
  const tiles =
    servers === 'none'
      ? []
      : servers === 'folders'
        ? [folder(0), folder(1)]
        : [
            folder(0),
            ...shown
              .slice(4, 6)
              .map((tile) => (
                <div key={tile.name} className='size-3 rounded-full' style={{ background: tile.background }} />
              )),
          ];
  return frame(
    look,
    'aurora',
    <>
      <div className='absolute top-1.5 bottom-1.5 left-1.5 flex w-4 flex-col items-center gap-1'>
        <div className='size-3 rounded-[4px]' style={{ background: gradient(look) }} />
        <div className='h-px w-2.5' style={{ background: alpha(look.text, 0.25) }} />
        {tiles}
        <div className='mt-auto size-3 rounded-full' style={{ background: alpha(look.text, 0.3) }} />
      </div>
      {card(look, { inset: '6% 5% 6% 30%', background: alpha(mix(look.surface, look.background, 0.55), 0.8) })}
    </>,
  );
}

/** A phone: the top bar's menu (`'drawer'`), or a tab bar along the bottom edge, its first entry current. */
export function PhoneNavMock({ look, nav }: { look: Look; nav: PhoneNav }) {
  const ink = alpha(look.text, 0.45);
  return frame(
    look,
    'aurora',
    <div
      className='absolute inset-y-1 left-1/2 flex w-10 -translate-x-1/2 flex-col overflow-hidden rounded-[5px]'
      style={{ background: look.background, border: `1px solid ${alpha(look.text, 0.18)}` }}
    >
      <div className='flex h-2.5 shrink-0 items-center gap-1 px-1'>
        {nav === 'drawer' && (
          <div className='flex w-1.5 flex-col gap-px'>
            {[0, 1, 2].map((line) => (
              <div key={line} className='h-px' style={{ background: ink }} />
            ))}
          </div>
        )}
        <div className='h-1 w-3 rounded-sm' style={{ background: alpha(look.text, 0.3) }} />
      </div>
      <div
        className='mx-0.5 flex-1 rounded-[3px]'
        style={{ background: alpha(mix(look.surface, look.background, 0.55), 0.9) }}
      />
      {nav === 'bar' ? (
        <div
          className='flex h-2.5 shrink-0 items-center justify-around px-0.5'
          style={{ borderTop: `1px solid ${alpha(look.text, 0.12)}` }}
        >
          {[0, 1, 2, 3].map((entry) => (
            <div
              key={entry}
              className='h-1 w-1.5 rounded-full'
              style={{ background: entry === 0 ? look.accent : ink }}
            />
          ))}
        </div>
      ) : (
        <div className='h-0.5 shrink-0' />
      )}
    </div>,
  );
}

/** A few made up servers in their default tiles (in the draft's `tileColors`), for the servers page drawings. */
export const homeTiles = (look: Look) =>
  ['Survival', 'Creative', 'Lobby', 'Modded', 'Skyblock', 'Proxy', 'Factions', 'Hub', 'Events'].map((name) => ({
    name,
    background: serverTile(name, undefined, tilePaint(look)).background,
  }));

function navActive(t: Look, nav: NavStyle): CSSProperties {
  if (nav === 'pill') return { background: gradient(t), boxShadow: `0 3px 10px -4px ${alpha(t.accent, 0.7)}` };
  if (nav === 'glow')
    return {
      background: alpha(t.accent, 0.2),
      boxShadow: `inset 0 0 0 1px ${alpha(t.accent, 0.45)}, 0 0 10px ${alpha(t.accent, 0.45)}`,
    };
  if (nav === 'bar') return { background: alpha(t.text, 0.08), boxShadow: `inset 3px 0 0 ${t.accent}` };
  return { background: alpha(t.text, 0.1) };
}

export function NavMock({ look, nav }: { look: Look; nav: NavStyle }) {
  return (
    <div className='flex h-full flex-col justify-center gap-1 px-3' style={{ background: look.surface }}>
      {(['above', 'current', 'below'] as const).map((row) => (
        <div
          key={row}
          className='flex h-3 items-center gap-1 rounded px-1'
          style={row === 'current' ? navActive(look, nav) : undefined}
        >
          <div
            className='size-1.5 rounded-full'
            style={{ background: alpha(look.text, row === 'current' ? 0.9 : 0.35) }}
          />
          <div
            className='h-1 w-10 rounded-sm'
            style={{ background: alpha(look.text, row === 'current' ? 0.8 : 0.25) }}
          />
        </div>
      ))}
    </div>
  );
}

function buttonFill(t: Look, style: ButtonStyle): CSSProperties {
  if (style === 'gradient') return { background: gradient(t), boxShadow: `0 4px 12px -5px ${alpha(t.accent, 0.8)}` };
  if (style === 'solid') return { background: t.accent };
  if (style === 'soft')
    return { background: alpha(t.accent, 0.22), boxShadow: `inset 0 0 0 1px ${alpha(t.accent, 0.35)}` };
  return { boxShadow: `inset 0 0 0 1px ${alpha(t.accent, 0.8)}` };
}

export const ButtonMock = ({ look, style }: { look: Look; style: ButtonStyle }) => (
  <div className='flex h-full items-center justify-center' style={{ background: look.surface }}>
    <div
      className='h-5 w-16'
      style={{ borderRadius: Math.max(2, (look.controlRadius ?? 10) / 1.6), ...buttonFill(look, style) }}
    />
  </div>
);

/** A font's name set in that font; for 'panel', core's own font (app.css: Helvetica). */
export const FontMock = ({ look, font, name }: { look: Look; font: Font; name: string }) => (
  <div
    className='flex h-full items-center justify-center truncate px-1.5 text-lg leading-none'
    style={{
      background: look.surface,
      color: look.text,
      fontFamily: FONT_STACKS[font] ?? 'Helvetica, Arial, sans-serif',
      fontWeight: 600,
    }}
  >
    {name}
  </div>
);

/**
 * A card arriving by the transition: still, a dashed ghost marks where it comes from (below for rise, smaller for
 * zoom, a fill fading in for fade, nothing for none); the tile plays the move on hover, on keyboard focus and once
 * when picked (pieces.css, app.css's keyframes, never under reduced motion).
 */
export function TransitionMock({ look, transition }: { look: Look; transition: Transition }) {
  const fill = alpha(look.text, 0.14);
  const edge = `1px solid ${alpha(look.text, 0.22)}`;
  const ghost: CSSProperties = { border: `1px dashed ${alpha(look.text, 0.4)}` };
  return (
    <div className='relative flex h-full items-center justify-center' style={{ background: look.surface }}>
      {transition === 'rise' && (
        <div className='absolute h-6 w-12 rounded-md' style={{ ...ghost, transform: 'translateY(9px)' }} />
      )}
      <div
        className={`relative h-6 w-12 rounded-md zoron-tile-anim-${transition}`}
        style={{
          background: transition === 'fade' ? `linear-gradient(90deg,transparent,${fill})` : fill,
          border: edge,
          transform: transition === 'rise' ? 'translateY(-3px)' : undefined,
        }}
      >
        {transition === 'zoom' && <div className='absolute inset-[5px] rounded-[3px]' style={ghost} />}
      </div>
    </div>
  );
}

/** Core's dark terminal: no background of its own (the card shows through), xterm's default (Tango) colours. */
const PANEL_TERMINAL = {
  foreground: '#f8f8f2',
  dim: '#555753',
  green: '#4e9a06',
  yellow: '#c4a000',
  red: '#cc0000',
  blue: '#3465a4',
};

/** The colours the drawings use from a scheme; core's own for 'panel'. */
export const terminalInk = (palette: TerminalPalette | null) =>
  palette
    ? {
        foreground: palette.foreground,
        dim: palette.ansi[8],
        green: palette.ansi[2],
        yellow: palette.ansi[3],
        red: palette.ansi[1],
        blue: palette.ansi[4],
      }
    : PANEL_TERMINAL;

/** One log line's run of text; `glow` is the crt frame's. */
const inkBar = (color: string, width: string, glow = false) => (
  <div
    className='h-1 rounded-sm'
    style={{ width, background: color, boxShadow: glow ? `0 0 3px ${color}` : undefined }}
  />
);

/** A few log lines in a terminal scheme: a timestamped line, a success, a warning, an error and the prompt. */
export function TerminalMock({ look, palette }: { look: Look; palette: TerminalPalette | null }) {
  const c = terminalInk(palette);
  return (
    <div
      className='flex h-full flex-col justify-center gap-1 px-2'
      style={{ background: palette?.background ?? look.surface }}
    >
      <div className='flex gap-1'>
        {inkBar(c.dim, '22%')}
        {inkBar(c.foreground, '50%')}
      </div>
      <div className='flex gap-1'>
        {inkBar(c.green, '30%')}
        {inkBar(c.foreground, '28%')}
      </div>
      <div className='flex gap-1'>{inkBar(c.yellow, '62%')}</div>
      <div className='flex gap-1'>
        {inkBar(c.red, '40%')}
        {inkBar(c.foreground, '22%')}
      </div>
      <div className='flex items-center gap-1'>
        <div className='h-1 w-1.5 rounded-sm' style={{ background: c.blue }} />
        <div className='h-1.5 w-1 rounded-[1px]' style={{ background: c.foreground }} />
      </div>
    </div>
  );
}

/**
 * A terminal frame (`terminalSkin`) on the page's canvas around three log lines in `palette`, as app.css draws it:
 * card, window (title bar), flush (no card; 'theme' and 'panel' on the canvas), glass, crt (scanlines, vignette,
 * glow) and neon (accent outline and glow).
 */
export function TerminalSkinMock({
  look,
  palette,
  scheme,
  skin,
}: {
  look: Look;
  palette: TerminalPalette | null;
  scheme: TerminalScheme;
  skin: TerminalSkin;
}) {
  const c = terminalInk(palette);
  const radius = Math.max(3, (look.radius ?? 16) / 3);
  const bg = palette?.background ?? look.surface;
  const block: CSSProperties = {
    inset: '16% 12%',
    borderRadius: radius,
    border: `1px solid ${alpha(look.text, 0.14)}`,
    background: bg,
  };
  if (skin === 'flush') {
    Object.assign(block, {
      border: '1px solid transparent',
      borderRadius: 0,
      background: scheme === 'theme' || !palette ? 'transparent' : bg,
    });
  } else if (skin === 'glass') {
    Object.assign(block, {
      border: `1px solid ${alpha(c.foreground, 0.16)}`,
      background: alpha(bg, 0.72),
      backdropFilter: 'blur(3px)',
    });
  } else if (skin === 'crt') {
    Object.assign(block, { borderRadius: radius * 2 + 2, boxShadow: `0 0 0 2px ${alpha('#000000', 0.45)}` });
  } else if (skin === 'neon') {
    Object.assign(block, { border: `1px solid ${look.accent}`, boxShadow: `0 0 8px ${alpha(look.accent, 0.55)}` });
  }
  const glow = skin === 'crt';
  return frame(
    look,
    'spotlight',
    <div className='absolute flex flex-col overflow-hidden' style={block}>
      {skin === 'window' && (
        <div
          className='flex h-[26%] shrink-0 items-center gap-[2px] px-1'
          style={{ borderBottom: `1px solid ${alpha(c.foreground, 0.14)}` }}
        >
          {[0, 1, 2].map((dot) => (
            <span key={dot} className='size-[3px] rounded-full' style={{ background: alpha(c.foreground, 0.35) }} />
          ))}
        </div>
      )}
      <div className='flex flex-1 flex-col justify-center gap-1 px-1.5'>
        <div className='flex gap-1'>
          {inkBar(c.dim, '22%', glow)}
          {inkBar(c.foreground, '46%', glow)}
        </div>
        <div className='flex gap-1'>
          {inkBar(c.green, '30%', glow)}
          {inkBar(c.foreground, '26%', glow)}
        </div>
        <div className='flex gap-1'>{inkBar(c.red, '40%', glow)}</div>
      </div>
      {glow && (
        <div
          className='pointer-events-none absolute inset-0'
          style={{
            background: `repeating-linear-gradient(to bottom, ${alpha('#000000', 0.22)} 0 1px, transparent 1px 3px)`,
            boxShadow: `inset 0 0 10px ${alpha('#000000', 0.5)}`,
          }}
        />
      )}
    </div>,
  );
}

/** A made up minute of load for the graph drawings, drawn with the console's own path builders. */
const GRAPH_SAMPLE = [3, 4, 4, 6, 5, 7, 9, 8, 6, 7, 10, 12, 11, 9, 8, 10, 13, 15, 14, 12, 11, 13, 16, 15];

/**
 * One of the command bar's figures in a graph style (`consoleGraphs`), on the scheme's background: a label over a
 * value, and beside it (or with `stacked`, `consoleFigureStyle`, under it, short) the line over a faint fill, the
 * line, thin columns, or nothing.
 */
export function ConsoleGraphMock({
  look,
  palette,
  graph,
  stacked = false,
}: {
  look: Look;
  palette: TerminalPalette | null;
  graph: ConsoleGraph;
  stacked?: boolean;
}) {
  const c = terminalInk(palette);
  const size = GRAPH_SAMPLE.length;
  const path = sparkPath(GRAPH_SAMPLE, 60, 20, 0, size);
  return (
    <div
      className={`flex h-full px-2.5 ${stacked ? 'flex-col justify-center gap-1' : 'items-center gap-1.5'}`}
      style={{ background: palette?.background ?? look.surface }}
    >
      <div className='flex shrink-0 flex-col gap-1'>
        <div className='h-1 w-3.5 rounded-sm' style={{ background: c.dim }} />
        <div className='h-1.5 w-6 rounded-sm' style={{ background: c.foreground }} />
      </div>
      {graph !== 'none' && (
        <svg
          viewBox='0 0 60 20'
          preserveAspectRatio='none'
          className={stacked ? 'h-2.5 w-8 shrink-0' : 'h-5 min-w-0 flex-1'}
          aria-hidden='true'
        >
          {graph === 'bars' ? (
            <path d={sparkBars(GRAPH_SAMPLE, 60, 20, 0, size, 12)} fill={alpha(look.accent, 0.75)} />
          ) : (
            <>
              {graph === 'area' && <path d={path.area} fill={alpha(look.accent, 0.16)} />}
              <path
                d={path.line}
                fill='none'
                stroke={look.accent}
                strokeWidth={1.25}
                strokeLinecap='round'
                strokeLinejoin='round'
                vectorEffect='non-scaling-stroke'
              />
            </>
          )}
        </svg>
      )}
    </div>
  );
}

/** A whole preset at a glance: backdrop, sidebar, a card and a button. */
export function PresetMock({ look }: { look: PresetLook }) {
  const fill =
    look.surfaceStyle === 'solid' ? look.surface : alpha(look.surface, look.surfaceStyle === 'glass' ? 0.7 : 0.35);
  const edge = alpha(look.text, 0.08 + (look.borderStrength / 100) * 0.14);
  const docked = look.sidebar === 'docked';
  return frame(
    look,
    look.backdrop,
    <>
      <div
        className='absolute flex flex-col gap-1 p-1.5'
        style={{
          left: docked ? 0 : 6,
          top: docked ? 0 : 6,
          bottom: docked ? 0 : 6,
          width: '28%',
          borderRadius: docked ? 0 : look.radius / 2,
          background: fill,
          border: `1px solid ${edge}`,
        }}
      >
        <div className='h-2 rounded-sm' style={navActive(look, look.navStyle)} />
        <div className='h-1.5 w-3/4 rounded-sm' style={{ background: alpha(look.text, 0.18) }} />
        <div className='h-1.5 w-2/3 rounded-sm' style={{ background: alpha(look.text, 0.18) }} />
      </div>
      <div
        className='absolute flex flex-col justify-between p-2'
        style={{
          left: '36%',
          right: 8,
          top: 10,
          bottom: 10,
          borderRadius: look.radius / 2,
          background: fill,
          border: `1px solid ${edge}`,
        }}
      >
        <div className='h-1.5 w-1/2 rounded-sm' style={{ background: alpha(look.text, 0.55) }} />
        <div className='h-1.5 w-3/4 rounded-sm' style={{ background: alpha(look.text, 0.18) }} />
        <div
          className='h-3.5 w-12 self-end'
          style={{ borderRadius: look.controlRadius / 2, ...buttonFill(look, look.buttonStyle) }}
        />
      </div>
    </>,
  );
}

/**
 * An overview grid (`overviewGrid`, or a template Studio offers to start from): the header's line, then each block
 * at its place on the twelve columns, every row the same height; the usage strip a faint accent, the others cards.
 */
export function OverviewLayoutMock({ look, grid }: { look: Look; grid: readonly OverviewItem[] }) {
  const radius = Math.max(2, (look.radius ?? 16) / 5);
  return frame(
    look,
    'spotlight',
    <div className='absolute inset-1.5 flex flex-col gap-[3px]'>
      <div className='h-1.5 w-1/3 shrink-0 rounded-sm' style={{ background: alpha(look.text, 0.45) }} />
      <div
        className='grid min-h-0 flex-1 gap-[3px]'
        style={{
          gridTemplateColumns: `repeat(${GRID_COLUMNS}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${Math.max(1, gridRows(grid))}, minmax(0, 1fr))`,
        }}
      >
        {grid.map((item) => (
          <div
            key={item.block}
            style={{
              gridColumn: `${item.x + 1} / span ${item.w}`,
              gridRow: `${item.y + 1} / span ${item.h}`,
              borderRadius: radius,
              background:
                item.block === 'usage'
                  ? alpha(look.accent, 0.22)
                  : item.block === 'console'
                    ? mix(look.background, '#000000', 0.35)
                    : alpha(look.surface, 0.85),
              border: `1px solid ${alpha(look.text, 0.12)}`,
            }}
          />
        ))}
      </div>
    </div>,
  );
}

/**
 * A console layout (Studio's console layout tiles): the top and bottom bars with their pieces (the name, the figures,
 * power at the end), the terminal with its quick command chips where they sit, and the details panel on its side.
 */
export function ConsoleLayoutMock({
  look,
  layout,
}: {
  look: Look;
  layout: Pick<ZoronTheme, 'consoleBar' | 'consoleFooter' | 'consoleInspector' | 'consoleChips'>;
}) {
  const radius = Math.max(2, (look.radius ?? 16) / 5);
  const edge = `1px solid ${alpha(look.text, 0.12)}`;
  const bar = (items: readonly ConsoleBarItem[]) =>
    items.length > 0 && (
      <div
        className='flex h-2.5 shrink-0 items-center gap-[3px] px-[3px]'
        style={{ background: alpha(look.surface, 0.9), border: edge, borderRadius: radius }}
      >
        {items.map((item) => (
          <div
            key={item}
            className={`h-[3px] rounded-sm ${item === 'power' ? 'ml-auto' : ''}`}
            style={{
              width: item === 'metrics' ? '38%' : '16%',
              background:
                item === 'power' ? alpha(look.accent, 0.75) : alpha(look.text, item === 'metrics' ? 0.3 : 0.55),
            }}
          />
        ))}
      </div>
    );
  const chips = (
    <div className='flex gap-[2px]'>
      {[0, 1, 2].map((i) => (
        <div key={i} className='h-[3px] w-2 rounded-sm' style={{ background: alpha(look.accent, 0.55) }} />
      ))}
    </div>
  );
  return frame(
    look,
    'spotlight',
    <div className='absolute inset-1.5 flex flex-col gap-[3px]'>
      {bar(layout.consoleBar)}
      <div className={`flex min-h-0 flex-1 gap-[3px] ${layout.consoleInspector === 'left' ? 'flex-row-reverse' : ''}`}>
        <div
          className='flex min-w-0 flex-1 flex-col gap-[3px] p-[3px]'
          style={{ background: mix(look.background, '#000000', 0.35), border: edge, borderRadius: radius }}
        >
          {layout.consoleChips === 'toolbar' && chips}
          <div className='h-[2px] w-3/4 rounded-sm' style={{ background: alpha(look.text, 0.4) }} />
          <div className='h-[2px] w-1/2 rounded-sm' style={{ background: alpha(look.text, 0.25) }} />
          <div className='mt-auto flex flex-col gap-[3px]'>
            {layout.consoleChips === 'prompt' && chips}
            <div className='h-[2px] w-1/4 rounded-sm' style={{ background: alpha(look.accent, 0.6) }} />
          </div>
        </div>
        {layout.consoleInspector !== 'off' && (
          <div
            className='w-1/4 shrink-0'
            style={{ background: alpha(look.surface, 0.9), border: edge, borderRadius: radius }}
          />
        )}
      </div>
      {bar(layout.consoleFooter)}
    </div>,
  );
}

/** A made up minute for the usage drawing's two figures. */
const USAGE_SAMPLES = [
  [4, 6, 5, 8, 7, 9, 12, 10, 9, 13, 15, 12],
  [10, 10, 11, 11, 12, 12, 12, 13, 13, 13, 14, 14],
];

/**
 * Two figures of the usage strip (`overviewUsage`) on one card split by a hairline: a label and a value over a bar
 * against the limit, a sparkline drawn by the console's builders, the value alone and larger, or a ring meter before
 * the label and value.
 */
export function OverviewUsageMock({ look, usage }: { look: Look; usage: OverviewUsage }) {
  const edge = alpha(look.text, 0.12);
  return (
    <div className='flex h-full' style={{ background: look.surface }}>
      {USAGE_SAMPLES.map((samples, i) => {
        const path = sparkPath(samples, 60, 20, 20, samples.length);
        const label = <div className='h-1 w-4 rounded-sm' style={{ background: alpha(look.text, 0.3) }} />;
        if (usage === 'rings') {
          return (
            <div
              key={samples.join()}
              className='flex min-w-0 flex-1 items-center gap-1.5 px-2'
              style={{ borderLeft: i > 0 ? `1px solid ${edge}` : undefined }}
            >
              <svg viewBox='0 0 36 36' className='size-6 shrink-0 -rotate-90' aria-hidden='true'>
                <circle cx='18' cy='18' r='14' fill='none' stroke={alpha(look.text, 0.1)} strokeWidth={5} />
                <circle
                  cx='18'
                  cy='18'
                  r='14'
                  fill='none'
                  stroke={look.accent}
                  strokeWidth={5}
                  pathLength={100}
                  strokeDasharray='100'
                  strokeDashoffset={55 - i * 20}
                />
              </svg>
              <div className='flex min-w-0 flex-col gap-1'>
                {label}
                <div className='h-1.5 w-6 rounded-sm' style={{ background: alpha(look.text, 0.8) }} />
              </div>
            </div>
          );
        }
        return (
          <div
            key={samples.join()}
            className='flex min-w-0 flex-1 flex-col justify-center gap-1 px-2'
            style={{ borderLeft: i > 0 ? `1px solid ${edge}` : undefined }}
          >
            {label}
            <div
              className={`${usage === 'numbers' ? 'h-2.5 w-9' : 'h-1.5 w-7'} rounded-sm`}
              style={{ background: alpha(look.text, 0.8) }}
            />
            {usage === 'bars' && (
              <div className='h-1 overflow-hidden rounded-full' style={{ background: alpha(look.text, 0.1) }}>
                <div className='h-full rounded-full' style={{ width: `${45 + i * 20}%`, background: look.accent }} />
              </div>
            )}
            {usage === 'graphs' && (
              <svg viewBox='0 0 60 20' preserveAspectRatio='none' className='h-3 w-full' aria-hidden='true'>
                <path d={path.area} fill={alpha(look.accent, 0.16)} />
                <path
                  d={path.line}
                  fill='none'
                  stroke={look.accent}
                  strokeWidth={1.25}
                  strokeLinecap='round'
                  strokeLinejoin='round'
                  vectorEffect='non-scaling-stroke'
                />
              </svg>
            )}
          </div>
        );
      })}
    </div>
  );
}

/**
 * The overview's head (`overviewHeader`): the server's tile, name, a status chip and the buttons on the page; the
 * same with a larger tile in a band tinted with the accent; one slim line with the address chip; or a tall header,
 * the head at its foot, over a wash of the accents (the site's image in its place on the page).
 */
export function OverviewHeaderMock({ look, header }: { look: Look; header: OverviewHeader }) {
  const banner = header === 'banner';
  const hero = header === 'hero';
  const radius = Math.max(3, (look.radius ?? 16) / 3);
  const sample = serverTile('Survival', undefined, tilePaint(look));
  const buttons = (
    <>
      <div className='h-2.5 w-4 shrink-0 rounded-[3px]' style={{ background: alpha(look.text, 0.18) }} />
      <div className='h-2.5 w-4 shrink-0 rounded-[3px]' style={{ background: look.accent }} />
    </>
  );
  const name = (
    <div className='flex items-center gap-1'>
      <div className='h-1.5 w-8 rounded-sm' style={{ background: alpha(look.text, 0.75) }} />
      <div className='h-1.5 w-3 rounded-full' style={{ background: alpha('#22c55e', 0.5) }} />
    </div>
  );
  if (header === 'compact') {
    return frame(
      look,
      'spotlight',
      <div className='absolute flex items-center gap-1 px-1.5' style={{ inset: '36% 6%' }}>
        <div className='size-2 shrink-0 rounded-[3px]' style={{ background: sample.background }} />
        {name}
        <div className='h-1.5 w-5 rounded-sm' style={{ border: `1px solid ${alpha(look.text, 0.25)}` }} />
        <div className='flex-1' />
        {buttons}
      </div>,
    );
  }
  return frame(
    look,
    'spotlight',
    <div
      className={`absolute flex gap-1.5 px-1.5 ${hero ? 'items-end pb-1.5' : 'items-center'}`}
      style={{
        inset: hero ? '10% 6%' : '22% 6%',
        borderRadius: radius,
        background: hero
          ? `linear-gradient(to top, ${alpha(look.background, 0.9)} 25%, transparent), linear-gradient(120deg, ${alpha(look.accent, 0.55)}, ${alpha(look.accent2, 0.3)})`
          : banner
            ? mix(look.surface, look.accent, 0.12)
            : undefined,
        border: banner || hero ? `1px solid ${alpha(look.accent, 0.3)}` : undefined,
      }}
    >
      <div
        className={`${hero ? 'size-5' : banner ? 'size-4' : 'size-3'} shrink-0 rounded-[4px]`}
        style={{ background: sample.background }}
      />
      <div className='flex min-w-0 flex-1 flex-col gap-1'>
        {name}
        <div className='h-1 w-10 rounded-sm' style={{ background: alpha(look.text, 0.25) }} />
      </div>
      {buttons}
    </div>,
  );
}

/**
 * The frame every page shares (Studio's Pages tab): the page's title at its size, core's tab bar in `tabs`' style (a
 * pill bar, an underline, or one outlined segmented control) and the content under it, across the column or held to
 * a narrower centred width.
 */
export function PageFrameMock({
  look,
  tabs,
  width,
  title,
}: {
  look: Look;
  tabs: TabStyle;
  width: ContentWidth;
  title: PageTitle;
}) {
  const radius = Math.max(2, (look.controlRadius ?? 10) / 4);
  const edge = alpha(look.text, 0.14);
  const tab = (current: boolean, i: number): CSSProperties => {
    if (tabs === 'underline') return { boxShadow: current ? `inset 0 -1.5px 0 ${look.accent}` : undefined };
    if (tabs === 'segmented')
      return {
        background: current ? alpha(look.accent, 0.22) : undefined,
        borderLeft: i > 0 ? `1px solid ${edge}` : undefined,
      };
    return { background: current ? look.surface : undefined, borderRadius: radius };
  };
  return frame(
    look,
    'spotlight',
    <div className='absolute flex flex-col gap-[3px]' style={{ inset: width === 'contained' ? '12% 20%' : '12% 6%' }}>
      <div
        className={`${title === 'compact' ? 'h-1 w-7' : 'h-2 w-12'} shrink-0 rounded-sm`}
        style={{ background: alpha(look.text, 0.7) }}
      />
      <div
        className='flex h-2.5 shrink-0 gap-[2px] self-start overflow-hidden'
        style={
          tabs === 'underline'
            ? { alignSelf: 'stretch', boxShadow: `inset 0 -1px 0 ${edge}` }
            : tabs === 'segmented'
              ? { gap: 0, border: `1px solid ${edge}`, borderRadius: radius }
              : { padding: 1, background: alpha(look.text, 0.08), borderRadius: radius + 1 }
        }
      >
        {[0, 1, 2].map((i) => (
          <div key={i} className='flex w-5 items-center justify-center' style={tab(i === 0, i)}>
            <div className='h-[2px] w-3 rounded-sm' style={{ background: alpha(look.text, i === 0 ? 0.7 : 0.3) }} />
          </div>
        ))}
      </div>
      <div
        className='min-h-0 flex-1'
        style={{ borderRadius: radius, background: alpha(look.surface, 0.85), border: `1px solid ${edge}` }}
      />
    </div>,
  );
}

/** A sign in form at thumbnail scale: the logo, a heading, a field and the button; `chips` under the logo. */
function loginForm(look: Look, chips: ReactNode = null, below: ReactNode = null) {
  return (
    <div className='flex w-10 flex-col items-center gap-[3px]'>
      <div className='size-2 shrink-0 rounded-[3px]' style={{ background: look.accent }} />
      {chips}
      <div className='h-1 w-7 rounded-sm' style={{ background: alpha(look.text, 0.6) }} />
      <div className='h-1.5 w-full rounded-[2px]' style={{ background: alpha(look.text, 0.12) }} />
      <div className='h-1.5 w-full rounded-[2px]' style={{ background: look.accent }} />
      {below}
    </div>
  );
}

/** Three link chips in a row. */
const loginChips = (look: Look) => (
  <div className='flex gap-[2px]'>
    {[0, 1, 2].map((chip) => (
      <div key={chip} className='h-1 w-2 rounded-full' style={{ background: alpha(look.text, 0.3) }} />
    ))}
  </div>
);

/** A made up photo for the sign in image drawings: two hues off the draft's accents, darkened. */
const loginPhoto = (look: Look) =>
  `linear-gradient(150deg,${mix(look.accent2, '#13261d', 0.65)},${mix(look.accent, '#2a1d14', 0.7)})`;

/**
 * The sign in layouts (`loginLayout`): the form on the backdrop, in a surface card, beside a brand panel (the backdrop
 * with the welcome text), or in a card over a full bleed image under the page colour's veil.
 */
export function LoginLayoutMock({ look, layout }: { look: Look; layout: LoginLayout }) {
  const radius = Math.max(3, (look.radius ?? 16) / 3);
  const card = {
    borderRadius: radius,
    background: alpha(look.surface, 0.9),
    border: `1px solid ${alpha(look.text, 0.12)}`,
  };
  if (layout === 'split') {
    return frame(
      look,
      'aurora',
      <>
        <div
          className='absolute inset-y-0 left-0 flex w-1/2 items-center justify-center'
          style={{ background: look.background }}
        >
          {loginForm(look)}
        </div>
        <div
          className='absolute flex flex-col justify-end gap-[3px] p-1.5'
          style={{
            inset: '3px 3px 3px calc(50% + 1px)',
            borderRadius: radius,
            border: `1px solid ${alpha(look.text, 0.12)}`,
          }}
        >
          <div className='h-1.5 w-3/4 rounded-sm' style={{ background: alpha(look.text, 0.75) }} />
          <div className='h-1 w-1/2 rounded-sm' style={{ background: alpha(look.text, 0.3) }} />
        </div>
      </>,
      {},
      0.9,
    );
  }
  const form =
    layout === 'centred' ? (
      loginForm(look)
    ) : (
      <div className='p-1' style={card}>
        {loginForm(look)}
      </div>
    );
  return frame(
    look,
    'spotlight',
    <>
      {layout === 'image' && (
        <div className='absolute inset-0' style={{ background: loginPhoto(look) }}>
          <div className='absolute inset-0' style={{ background: alpha(look.background, 0.35) }} />
        </div>
      )}
      <div className='absolute inset-0 flex items-center justify-center'>{form}</div>
    </>,
  );
}

/** Where the link chips sit (`loginLinksPlace`): under the logo, in a bar along the page's top, or under the form. */
export function LoginLinksMock({ look, place }: { look: Look; place: LoginLinkPlace }) {
  return frame(
    look,
    'spotlight',
    <>
      {place === 'top' && <div className='absolute top-1 right-1.5'>{loginChips(look)}</div>}
      <div className='absolute inset-0 flex items-center justify-center'>
        {loginForm(look, place === 'logo' ? loginChips(look) : null, place === 'form' ? loginChips(look) : null)}
      </div>
    </>,
  );
}

/**
 * The passkey and OAuth buttons (`loginButtons`): the theme's buttons (core's light passkey button, a secondary one per
 * provider), or quiet full width outlines with the provider's icon.
 */
export function LoginButtonsMock({ look, buttons }: { look: Look; buttons: LoginButtons }) {
  const radius = Math.max(2, (look.controlRadius ?? 10) / 2.5);
  const quiet = { borderRadius: radius, border: `1px solid ${alpha(look.text, 0.22)}` };
  const rows = [
    { borderRadius: radius, background: alpha(look.accent, 0.22) },
    { borderRadius: radius, background: alpha(look.text, 0.07), border: `1px solid ${alpha(look.text, 0.14)}` },
  ];
  return (
    <div className='flex h-full flex-col justify-center gap-1 px-4' style={{ background: look.surface }}>
      {rows.map((style, row) => (
        <div key={row} className='flex h-2.5 items-center gap-1 px-1' style={buttons === 'quiet' ? quiet : style}>
          <div
            className='size-1.5 rounded-full'
            style={{ background: buttons === 'quiet' ? alpha(look.text, 0.6) : alpha(look.text, 0.45) }}
          />
          <div
            className='h-1 w-8 rounded-sm'
            style={{ background: alpha(look.text, buttons === 'quiet' ? 0.5 : 0.4) }}
          />
        </div>
      ))}
    </div>
  );
}

/**
 * Default server tiles (`tileColors`): five made up servers' tiles, a hue from each name, flat at one even lightness,
 * or tones of the accent, rounded by the tile ratio.
 */
export function TileColorsMock({ look, colors }: { look: Look; colors: TileColors }) {
  const radius = 24 * Math.min(0.5, (look.radius ?? 16) / 44);
  return (
    <div className='flex h-full items-center justify-center gap-1.5' style={{ background: look.surface }}>
      {homeTiles({ ...look, tileColors: colors })
        .slice(0, 5)
        .map((tile) => (
          <div key={tile.name} className='size-6' style={{ background: tile.background, borderRadius: radius }} />
        ))}
    </div>
  );
}

/** The servers page in `layout`, drawn to fill the box it is put in (LayoutPresetMock's content area). */
function homeBody(look: Look, layout: HomeLayout) {
  const radius = Math.max(2, (look.radius ?? 16) / 6);
  const edge = `1px solid ${alpha(look.text, 0.12)}`;
  const surface = { borderRadius: radius, background: alpha(look.surface, 0.85), border: edge };
  const line = (width: string, strength = 0.4) => (
    <div className='h-1 shrink-0 rounded-sm' style={{ width, background: alpha(look.text, strength) }} />
  );
  const tile = (background: string, size = 'size-1.5') => (
    <div className={`${size} shrink-0 rounded-[2px]`} style={{ background }} />
  );
  const usage = (filled: string) => (
    <div className='h-[3px] w-full shrink-0 rounded-full' style={{ background: alpha(look.text, 0.12) }}>
      <div className='h-full rounded-full' style={{ width: filled, background: look.accent }} />
    </div>
  );
  const tiles = homeTiles(look);
  if (layout === 'tiles') {
    return (
      <div className='grid min-h-0 flex-1 grid-cols-4 grid-rows-2 gap-[3px]'>
        {tiles.slice(0, 8).map((server) => (
          <div key={server.name} style={{ borderRadius: radius, background: server.background }} />
        ))}
      </div>
    );
  }
  if (layout === 'board') {
    const columns = [
      { state: '#22c55e', servers: tiles.slice(0, 2) },
      { state: '#f59e0b', servers: tiles.slice(2, 3) },
      { state: alpha(look.text, 0.4), servers: tiles.slice(3, 5) },
    ];
    return (
      <div className='grid min-h-0 flex-1 grid-cols-3 gap-[3px]'>
        {columns.map(({ state, servers }) => (
          <div key={state} className='flex min-w-0 flex-col gap-[2px] rounded-[2px] p-[2px]' style={surface}>
            <div className='h-1 w-2 shrink-0 rounded-full' style={{ background: state }} />
            {servers.map((server) => (
              <div
                key={server.name}
                className='flex shrink-0 items-center gap-[2px] rounded-[2px] p-[2px]'
                style={{ background: alpha(look.text, 0.06) }}
              >
                {tile(server.background)}
                {line('60%', 0.3)}
              </div>
            ))}
          </div>
        ))}
      </div>
    );
  }
  if (layout === 'table' || layout === 'list') {
    return (
      <div className='flex min-h-0 flex-1 flex-col overflow-hidden' style={surface}>
        {layout === 'table' && (
          <div className='flex h-2 shrink-0 items-center gap-[3px] px-[3px]' style={{ borderBottom: edge }}>
            {line('22%', 0.25)}
            <div className='ml-auto' />
            {line('16%', 0.25)}
            {line('16%', 0.25)}
          </div>
        )}
        {tiles.slice(0, 3).map((server, i) => (
          <div
            key={server.name}
            className='flex min-h-0 flex-1 items-center gap-[3px] px-[3px]'
            style={{ borderTop: i > 0 ? edge : undefined }}
          >
            {tile(server.background)}
            {line('26%')}
            <div className='ml-auto h-1 w-1.5 shrink-0 rounded-full' style={{ background: '#22c55e' }} />
            {layout === 'table' ? (
              <>
                <div className='w-[16%]'>{usage(['60%', '25%', '80%'][i])}</div>
                <div className='w-[16%]'>{usage(['35%', '50%', '20%'][i])}</div>
              </>
            ) : (
              line('18%', 0.2)
            )}
          </div>
        ))}
      </div>
    );
  }
  if (layout === 'detailed') {
    return (
      <div className='grid min-h-0 flex-1 grid-cols-2 gap-[3px]'>
        {tiles.slice(0, 2).map((server, i) => (
          <div key={server.name} className='flex min-w-0 flex-col justify-between gap-[2px] p-[3px]' style={surface}>
            <div className='flex items-center gap-[3px]'>
              {tile(server.background, 'size-2')}
              {line('55%')}
            </div>
            {usage(['62%', '30%'][i])}
            {usage(['40%', '74%'][i])}
            {usage(['18%', '45%'][i])}
          </div>
        ))}
      </div>
    );
  }
  const compact = layout === 'compact';
  return (
    <div className={`grid min-h-0 flex-1 gap-[3px] ${compact ? 'grid-cols-3 grid-rows-3' : 'grid-cols-2 grid-rows-2'}`}>
      {tiles.slice(0, compact ? 9 : 4).map((server) => (
        <div key={server.name} className='flex min-w-0 items-center gap-[3px] p-[3px]' style={surface}>
          {tile(server.background, compact ? 'size-1.5' : 'size-2')}
          {line('50%')}
        </div>
      ))}
    </div>
  );
}

/**
 * A layout preset at a glance (the Presets tab's Layouts group): its navigation (the rail and its side panel, the
 * sidebar with its servers before or after the page links, the dock flush or floating, or the top bar in its style)
 * beside or under the servers page in its layout, a section heading over it while the page is in sections.
 */
export function LayoutPresetMock({ look, layout }: { look: Look; layout: LayoutLook }) {
  const edge = `1px solid ${alpha(look.text, 0.12)}`;
  const quiet = alpha(look.text, 0.18);
  const panel = alpha(look.surface, 0.7);
  const tiles = homeTiles(look);
  const square = (key: string | number, background: string) => (
    <div key={key} className='size-2.5 shrink-0 rounded-[3px]' style={{ background }} />
  );
  const line = (key: string | number, width: string, strength = 0.18) => (
    <div key={key} className='h-1.5 shrink-0 rounded-sm' style={{ width, background: alpha(look.text, strength) }} />
  );
  // the rail's column: Home current, then server tiles
  const railColumn = (
    <div className='absolute top-1.5 bottom-1.5 left-1 flex flex-col items-center gap-1'>
      {square('home', gradient(look))}
      {tiles.slice(0, 3).map((server) => square(server.name, server.background))}
    </div>
  );
  let nav: ReactNode;
  // where the servers page starts
  let content: CSSProperties;
  if (layout.sidebar === 'top') {
    const rail = layout.topNavStyle === 'rail';
    const floating = layout.topNavStyle === 'centred';
    const tabs = layout.topNavStyle === 'tabs';
    const height = tabs ? 20 : 12;
    nav = (
      <>
        {rail && railColumn}
        <div
          className='absolute flex flex-col justify-center gap-1 px-1.5'
          style={{
            left: rail ? 18 : floating ? '14%' : 0,
            right: floating ? '14%' : 0,
            top: floating ? 4 : 0,
            height,
            borderRadius: floating ? 6 : 0,
            background: panel,
            border: floating ? edge : undefined,
            borderBottom: edge,
          }}
        >
          {tabs && (
            <div className='flex items-center gap-1'>
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className='h-1 w-5 rounded-sm'
                  style={{ background: i === 0 ? alpha(look.text, 0.45) : quiet }}
                />
              ))}
            </div>
          )}
          <div className={`flex items-center gap-1 ${floating ? 'justify-center' : ''}`}>
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className='h-1.5 w-4 rounded-sm'
                style={{ background: i === 0 ? gradient(look) : alpha(look.text, 0.22) }}
              />
            ))}
          </div>
        </div>
      </>
    );
    content = { left: rail ? 22 : 6, top: height + (floating ? 9 : 5) };
  } else if (layout.sidebar === 'dock') {
    const floating = layout.navFrame === 'floating';
    nav = (
      <div
        className='absolute flex flex-col items-center gap-1 py-1.5'
        style={{
          left: floating ? 5 : 0,
          top: floating ? 5 : 0,
          bottom: floating ? 5 : 0,
          width: 16,
          borderRadius: floating ? 6 : 0,
          background: panel,
          border: floating ? edge : undefined,
          borderRight: edge,
        }}
      >
        {square('home', gradient(look))}
        {tiles.slice(0, 3).map((server) => square(server.name, server.background))}
        {/* the server block with its power, at the foot while `serverBlock` is 'bottom' */}
        <div
          className={`h-2.5 w-2.5 shrink-0 rounded-full ${layout.serverBlock === 'bottom' ? 'mt-auto' : ''}`}
          style={{ background: alpha(look.text, 0.3) }}
        />
      </div>
    );
    content = { left: floating ? 27 : 22, top: 5 };
  } else if (layout.sidebar === 'sidebar') {
    const servers = tiles.slice(0, 3).map((server) => (
      <div key={server.name} className='flex items-center gap-1'>
        <div className='size-2 shrink-0 rounded-[2px]' style={{ background: server.background }} />
        {line(server.name, '55%')}
      </div>
    ));
    const pages = [line('a', '70%', 0.3), line('b', '60%'), line('c', '50%')];
    const first = layout.navOrder === 'servers' ? servers : pages;
    const then = layout.navOrder === 'servers' ? pages : servers;
    nav = (
      <div
        className='absolute top-0 bottom-0 left-0 flex flex-col gap-1 p-1.5'
        style={{ width: '32%', background: panel, borderRight: edge }}
      >
        <div className='h-1.5 w-1/2 shrink-0 rounded-sm' style={{ background: gradient(look) }} />
        {first}
        <div className='h-px shrink-0' style={{ background: alpha(look.text, 0.12) }} />
        {then}
      </div>
    );
    content = { left: 'calc(32% + 5px)', top: 5 };
  } else {
    const width = layout.railPanelWidth === 'wide' ? '26%' : layout.railPanelWidth === 'narrow' ? '15%' : '20%';
    nav = (
      <>
        {railColumn}
        <div className='absolute top-2 bottom-2 flex flex-col gap-1' style={{ left: 18, width }}>
          {line('a', '75%', 0.3)}
          {line('b', '65%')}
          {line('c', '50%')}
        </div>
      </>
    );
    content = { left: `calc(${width} + 24px)`, top: 5 };
  }
  return frame(
    look,
    'aurora',
    <>
      {nav}
      <div className='absolute flex flex-col gap-[3px]' style={{ right: 5, bottom: 5, ...content }}>
        {layout.homeGroups && (
          <div className='h-1 w-1/4 shrink-0 rounded-sm' style={{ background: alpha(look.text, 0.45) }} />
        )}
        {homeBody(look, layout.homeLayout)}
      </div>
    </>,
  );
}
