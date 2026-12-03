import type { ReactNode } from 'react';
import type { HomeLayout, PresetLook, ZoronTheme } from '../../lib/theme.ts';
import { alpha } from '../../lib/color.ts';
import { backdropBackground, homeTiles } from './mocks.tsx';

/** The draft's colours the servers page drawings paint with (mocks.tsx's look). */
type Look = Pick<PresetLook, 'accent' | 'accent2' | 'background' | 'surface' | 'text'> &
  Partial<Pick<PresetLook, 'backdropIntensity' | 'radius'>> &
  Partial<Pick<ZoronTheme, 'tileColors'>>;

const RUNNING = '#22c55e';
const STARTING = '#eab308';

/**
 * The servers page's layout (`homeLayout`), drawn with the draft's colours on its page: a grid of cards (tile, name
 * and game, a power button), a denser grid of small cards (tile and name), one surface with a row per server between
 * hairlines (tile, name, status, address, a power button), a table (a header, then a check box, tile, name, status
 * and three figures a row), large cards with three usage bars, a launcher grid of big tiles named under them, or a
 * board of state columns holding small cards.
 */
export function HomeLayoutMock({ look, layout }: { look: Look; layout: HomeLayout }) {
  const radius = Math.max(2, (look.radius ?? 16) / 5);
  const edge = `1px solid ${alpha(look.text, 0.12)}`;
  const surface = { borderRadius: radius, background: alpha(look.surface, 0.85), border: edge };
  const line = (width: string, strength = 0.45) => (
    <div className='h-1 shrink-0 rounded-sm' style={{ width, background: alpha(look.text, strength) }} />
  );
  const dot = (color: string) => (
    <div className='size-1 shrink-0 rounded-full' style={{ background: alpha(color, 0.75) }} />
  );
  const tiles = homeTiles(look);
  const page = (children: ReactNode) => (
    <div
      className='relative h-full w-full overflow-hidden'
      style={{ background: backdropBackground(look, 'spotlight') }}
    >
      {children}
    </div>
  );

  if (layout === 'list' || layout === 'table') {
    const table = layout === 'table';
    return page(
      <div className='absolute inset-1.5 flex flex-col overflow-hidden' style={surface}>
        {table && (
          <div className='flex h-1.5 shrink-0 items-center gap-[3px] px-[3px]' style={{ borderBottom: edge }}>
            <div className='w-1.5 shrink-0' />
            {line('22%', 0.25)}
            <div className='ml-auto flex gap-[3px]'>
              {line('8px', 0.25)}
              {line('8px', 0.25)}
              {line('8px', 0.25)}
            </div>
          </div>
        )}
        {tiles.slice(0, table ? 5 : 4).map((tile, i) => (
          <div
            key={tile.name}
            className='flex min-h-0 flex-1 items-center gap-[3px] px-[3px]'
            style={{ borderTop: i > 0 ? edge : undefined }}
          >
            {table && <div className='size-1 shrink-0 rounded-[1px]' style={{ border: edge }} />}
            <div className='size-1.5 shrink-0 rounded-[2px]' style={{ background: tile.background }} />
            {line(table ? '20%' : '28%')}
            <div
              className={`${table ? '' : 'ml-auto '}h-1 w-2 shrink-0 rounded-full`}
              style={{ background: alpha(i === 2 ? look.text : RUNNING, 0.5) }}
            />
            {table ? (
              <div className='ml-auto flex gap-[3px]'>
                {[0, 1, 2].map((j) => (
                  <div key={j} className='flex w-2 flex-col gap-[1px]'>
                    {line('100%', i === 2 ? 0.15 : 0.35)}
                  </div>
                ))}
              </div>
            ) : (
              <>
                {line('18%', 0.2)}
                <div className='h-1 w-1.5 shrink-0 rounded-sm' style={{ background: look.accent }} />
              </>
            )}
          </div>
        ))}
      </div>,
    );
  }
  if (layout === 'compact') {
    return page(
      <div className='absolute inset-1.5 grid grid-cols-3 grid-rows-3 gap-[3px]'>
        {tiles.map((tile) => (
          <div key={tile.name} className='flex min-w-0 items-center gap-[2px] px-[2px]' style={surface}>
            <div className='size-1.5 shrink-0 rounded-[2px]' style={{ background: tile.background }} />
            {line('55%')}
          </div>
        ))}
      </div>,
    );
  }
  if (layout === 'detailed') {
    return page(
      <div className='absolute inset-1.5 grid grid-cols-2 gap-[3px]'>
        {tiles.slice(0, 2).map((tile, i) => (
          <div key={tile.name} className='flex min-w-0 flex-col justify-between gap-[2px] p-[3px]' style={surface}>
            <div className='flex items-center gap-[3px]'>
              <div className='size-2 shrink-0 rounded-[2px]' style={{ background: tile.background }} />
              {line('55%')}
            </div>
            {[62, 38, 20].map((fill) => (
              <div
                key={fill}
                className='h-[2px] w-full overflow-hidden rounded-full'
                style={{ background: alpha(look.text, 0.15) }}
              >
                <div className='h-full' style={{ width: `${i === 0 ? fill : fill / 2}%`, background: look.accent }} />
              </div>
            ))}
          </div>
        ))}
      </div>,
    );
  }
  if (layout === 'tiles') {
    return page(
      <div className='absolute inset-x-2 inset-y-1.5 grid grid-cols-4 grid-rows-2 gap-x-[5px] gap-y-[3px]'>
        {tiles.slice(0, 8).map((tile, i) => (
          <div key={tile.name} className='flex min-w-0 flex-col items-center justify-center gap-[2px]'>
            <div className='aspect-square h-[60%] rounded-[3px]' style={{ background: tile.background }} />
            <div className='flex w-full items-center justify-center gap-[1px]'>
              {dot(i % 3 === 2 ? look.text : RUNNING)}
              {line('50%', 0.35)}
            </div>
          </div>
        ))}
      </div>,
    );
  }
  if (layout === 'board') {
    const columns = [
      { color: RUNNING, count: 3 },
      { color: STARTING, count: 1 },
      { color: look.text, count: 2 },
    ];
    return page(
      <div className='absolute inset-1.5 grid grid-cols-3 gap-[3px]'>
        {columns.map((column, c) => (
          <div
            key={column.color}
            className='flex min-w-0 flex-col gap-[2px] p-[2px]'
            style={{ borderRadius: radius, background: alpha(look.text, 0.06) }}
          >
            <div className='flex items-center gap-[2px]'>
              {dot(column.color)}
              {line('45%', 0.3)}
            </div>
            {tiles.slice(c * 3, c * 3 + column.count).map((tile) => (
              <div key={tile.name} className='flex h-2 items-center gap-[2px] px-[2px]' style={surface}>
                <div className='size-1 shrink-0 rounded-[1px]' style={{ background: tile.background }} />
                {line('50%', 0.35)}
              </div>
            ))}
          </div>
        ))}
      </div>,
    );
  }
  return page(
    <div className='absolute inset-1.5 grid grid-cols-2 grid-rows-2 gap-[3px]'>
      {tiles.slice(0, 4).map((tile) => (
        <div key={tile.name} className='flex min-w-0 flex-col justify-between p-[3px]' style={surface}>
          <div className='flex items-center gap-[3px]'>
            <div className='size-2 shrink-0 rounded-[2px]' style={{ background: tile.background }} />
            <div className='flex min-w-0 flex-1 flex-col gap-[2px]'>
              {line('80%')}
              {line('50%', 0.2)}
            </div>
          </div>
          <div className='h-1 w-2.5 self-end rounded-sm' style={{ background: look.accent }} />
        </div>
      ))}
    </div>,
  );
}
