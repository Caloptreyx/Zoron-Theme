import { faClockRotateLeft } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import type { ConsoleGraph, ConsoleMetric } from '../../lib/theme.ts';
import {
  axiosInstance,
  mapUnitToLocale,
  mbToBytes,
  Tooltip,
  useServerStore,
  useServerStoreApi,
} from '../../lib/core.ts';
import { corePages } from '../../lib/routes.ts';
import { useExtTranslations } from '../../translations.ts';
import {
  byteSize,
  coreCount,
  EMPTY_TELEMETRY,
  type HistoryPoint,
  historySeed,
  SAMPLES,
  seedTelemetry,
  sparkBars,
  sparkPath,
  withReading,
} from './telemetry.ts';

/** The sparklines' drawing box; CSS sizes them, the stroke keeps its width (`non-scaling-stroke`). */
const SPARK_WIDTH = 60;
const SPARK_HEIGHT = 20;

/** Network rates below this many bytes a second draw near the floor, so an idle server's chatter stays flat. */
export const NETWORK_FLOOR = 1024;

/** The flat line and the row of stubs a stopped server's figures show. */
const IDLE = Array.from({ length: SAMPLES }, () => 0);
const FLAT = sparkPath(IDLE, SPARK_WIDTH, SPARK_HEIGHT).line;
const FLAT_BARS = sparkBars(IDLE, SPARK_WIDTH, SPARK_HEIGHT);

/**
 * The last minute of the server's stats (telemetry.ts), from core's server store: every update the websocket brings
 * adds a sample. With `seed`, where the panel has core's resource history (1.2.9), the minute before the page opened
 * is fetched from it once and put before the samples, so the sparklines don't start empty; a node that keeps no
 * history (off in its config) just leaves them to fill in. Mount it keyed by the server, so another server starts
 * its own.
 */
export function useTelemetry(seed: boolean) {
  const store = useServerStoreApi();
  const uuid = useServerStore((state) => state.server.uuid);
  const [history, setHistory] = useState(() => withReading(EMPTY_TELEMETRY, store.getState().stats, performance.now()));
  const seeded = useRef(false);
  useEffect(
    () =>
      store.subscribe((state, previous) => {
        if (state.stats === previous.stats) return;
        setHistory((current) => withReading(current, state.stats, performance.now()));
      }),
    [store],
  );
  useEffect(() => {
    if (!seed || !corePages.history || seeded.current) return;
    let cancelled = false;
    // a minute of whole seconds up to the last one, a point a second
    const end = Math.floor(Date.now() / 1000) * 1000;
    axiosInstance
      .get<{ history: { points: HistoryPoint[] } }>(`/api/client/servers/${uuid}/resources/history`, {
        params: {
          start: new Date(end - SAMPLES * 1000).toISOString(),
          end: new Date(end).toISOString(),
          points: SAMPLES,
        },
      })
      .then(({ data }) => {
        // an offline server's curves started over; its past minute is not what they show
        if (cancelled || store.getState().stats?.state === 'offline') return;
        const points = historySeed(data.history.points, 1);
        seeded.current = true;
        if (points) setHistory((current) => seedTelemetry(current, points));
      })
      .catch(() => {
        // no history on this node (switched off in its config, or unreachable): the curves fill in as they come
      });
    return () => {
      cancelled = true;
    };
  }, [seed, store, uuid]);
  return history;
}

/**
 * A byte figure as both server pages show it, limits, live values, rates and totals alike (byteSize: 1280 MiB is
 * "1.3 GiB", nothing is "0 B").
 */
export function formatBytes(bytes: number): string {
  const { value, unit } = byteSize(bytes);
  return `${value} ${mapUnitToLocale(unit)}`;
}

/**
 * The server's limits, each the scale its figure is drawn against (null without one: core's 0 is unlimited) and the
 * limit as text: CPU in cores ("1 core", "2.5 cores"), memory and disk by formatBytes.
 */
export function useLimits() {
  const { t } = useExtTranslations();
  const limits = useServerStore((state) => state.server.limits);
  const cores = coreCount(limits.cpu);
  const memory = limits.memory > 0 ? mbToBytes(limits.memory) : null;
  const disk = limits.disk > 0 ? mbToBytes(limits.disk) : null;
  return {
    cpu: {
      max: limits.cpu > 0 ? limits.cpu : null,
      text: limits.cpu > 0 ? t(cores === 1 ? 'overview.core' : 'overview.cores', { count: `${cores}` }) : null,
    },
    memory: { max: memory, text: memory === null ? null : formatBytes(memory) },
    disk: { max: disk, text: disk === null ? null : formatBytes(disk) },
  };
}

/**
 * One figure: a dimmed label over its value, and its sparkline in the theme's style ('none' leaves it out); the
 * title holds the limit or the total.
 */
function Meter({
  label,
  value,
  title,
  samples,
  max,
  live,
  graph,
}: {
  label: string;
  value: string;
  title: string;
  samples: number[];
  max: number;
  live: boolean;
  graph: ConsoleGraph;
}) {
  let spark: ReactNode = null;
  if (graph === 'bars') {
    spark = (
      <path
        className='zoron-con-spark-bars'
        d={live ? sparkBars(samples, SPARK_WIDTH, SPARK_HEIGHT, max) : FLAT_BARS}
      />
    );
  } else if (graph !== 'none') {
    const path = live ? sparkPath(samples, SPARK_WIDTH, SPARK_HEIGHT, max) : { line: FLAT, area: '' };
    spark = (
      <>
        {graph === 'area' && path.area && <path className='zoron-con-spark-area' d={path.area} />}
        <path className='zoron-con-spark-line' d={path.line} vectorEffect='non-scaling-stroke' />
      </>
    );
  }
  return (
    <div className='zoron-con-meter' title={title} data-live={live || undefined}>
      <span className='zoron-con-meter-label'>{label}</span>
      <span className='zoron-con-meter-value'>{value}</span>
      {spark && (
        <svg
          className='zoron-con-spark'
          viewBox={`0 0 ${SPARK_WIDTH} ${SPARK_HEIGHT}`}
          preserveAspectRatio='none'
          aria-hidden='true'
        >
          {spark}
        </svg>
      )}
    </div>
  );
}

/**
 * A command bar's live figures, those of `metrics` in its order (the theme's `consoleMetrics`, of CPU, memory, disk,
 * and the network's traffic each way as a rate), each with a sparkline of its last minute in the `graph` style (the
 * minute before the page opened seeded from core's history where the panel has it) against the server's limit where
 * it has one. A stopped server's figures read zero (the disk excepted) over a flat, muted line. Where the panel has
 * core's resource history (1.2.9), a link to it ends them.
 */
export function Telemetry({
  live,
  metrics,
  graph,
}: {
  live: boolean;
  metrics: readonly ConsoleMetric[];
  graph: ConsoleGraph;
}) {
  const { t } = useExtTranslations();
  const uuidShort = useServerStore((state) => state.server.uuidShort);
  const stats = useServerStore((state) => state.stats);
  const history = useTelemetry(graph !== 'none');
  const limits = useLimits();

  const titled = (label: string, value: string, limit: string | null) =>
    limit === null ? t('console.noLimit', { label, value }) : t('console.ofLimit', { label, value, limit });

  const cpu = `${(live ? (stats?.cpuAbsolute ?? 0) : 0).toFixed(1)}%`;
  const memory = formatBytes(live ? (stats?.memoryBytes ?? 0) : 0);
  const disk = formatBytes(stats?.diskBytes ?? 0);
  const rx = t('console.rate', { amount: formatBytes(live ? (history.rx.at(-1) ?? 0) : 0) });
  const tx = t('console.rate', { amount: formatBytes(live ? (history.tx.at(-1) ?? 0) : 0) });

  const meters: Record<ConsoleMetric, { label: string; value: string; title: string; samples: number[]; max: number }> =
    {
      cpu: {
        label: t('overview.cpu', {}),
        value: cpu,
        title: titled(t('overview.cpu', {}), cpu, limits.cpu.text),
        samples: history.cpu,
        max: limits.cpu.max ?? 100,
      },
      memory: {
        label: t('overview.memory', {}),
        value: memory,
        title: titled(t('overview.memory', {}), memory, limits.memory.text),
        samples: history.memory,
        max: limits.memory.max ?? 0,
      },
      disk: {
        label: t('overview.disk', {}),
        value: disk,
        title: titled(t('overview.disk', {}), disk, limits.disk.text),
        samples: history.disk,
        max: limits.disk.max ?? 0,
      },
      netIn: {
        label: t('console.netIn', {}),
        value: rx,
        title: t('console.received', {
          label: t('console.netIn', {}),
          value: rx,
          total: formatBytes(stats?.network.rxBytes ?? 0),
        }),
        samples: history.rx,
        max: NETWORK_FLOOR,
      },
      netOut: {
        label: t('console.netOut', {}),
        value: tx,
        title: t('console.sent', {
          label: t('console.netOut', {}),
          value: tx,
          total: formatBytes(stats?.network.txBytes ?? 0),
        }),
        samples: history.tx,
        max: NETWORK_FLOOR,
      },
    };

  return (
    <div className='zoron-con-meters' data-graph={graph}>
      {metrics.map((metric) => (
        <Meter key={metric} {...meters[metric]} live={live} graph={graph} />
      ))}
      {corePages.history && (
        <Tooltip label={t('console.history', {})} innerClassName='zoron-con-history'>
          <Link to={`/server/${uuidShort}/console/history`} aria-label={t('console.history', {})}>
            <FontAwesomeIcon icon={faClockRotateLeft} />
          </Link>
        </Tooltip>
      )}
    </div>
  );
}
