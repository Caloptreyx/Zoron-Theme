import type { ReactNode } from 'react';
import { faArrowUpRightFromSquare, faCopy } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import type { OverviewUsage } from '../../lib/theme.ts';
import {
  bytesToString,
  Card,
  CopyOnClick,
  useAuth,
  useRedactAddresses,
  useRedactedAddress,
  useServerStore,
} from '../../lib/core.ts';
import { useExtTranslations } from '../../translations.ts';
import { SAMPLES, sparkPath } from '../console/telemetry.ts';
import { NETWORK_FLOOR, useLimits, useTelemetry } from '../console/Telemetry.tsx';
import { addressOf, type Phase, phaseOf } from '../home/home.ts';
import { levelOf, percentOf } from './overview.ts';

/** The server overview's pieces; the console page's inspector shares the connect details. */

/** The server's state as a tinted chip with a dot in its colour. */
export function StatusChip({ phase }: { phase: Phase }) {
  const { t } = useExtTranslations();
  return (
    <span className='zoron-status' data-phase={phase}>
      <span className='zoron-status-dot' />
      {t(`home.${phase}`, {})}
    </span>
  );
}

/** A card with a heading and an optional footer row after its content. */
export function Section({ title, footer, children }: { title: string; footer?: ReactNode; children: ReactNode }) {
  return (
    <Card className='zoron-ov-section'>
      <h2 className='text-base font-semibold tracking-tight'>{title}</h2>
      {children}
      {footer && <div className='zoron-ov-foot'>{footer}</div>}
    </Card>
  );
}

/** A labelled value people copy (address, SFTP host, username, ID); a click copies it. */
function CopyRow({ label, value, redact = false }: { label: string; value: string; redact?: boolean }) {
  const displayValue = useRedactedAddress(value);
  return (
    <div className='zoron-ov-row'>
      <span className='text-xs text-(--mantine-color-dimmed)'>{label}</span>
      <CopyOnClick content={value} className='zoron-ov-copy'>
        <span className='truncate'>{redact ? displayValue : value}</span>
        <FontAwesomeIcon icon={faCopy} className='shrink-0 opacity-50' />
      </CopyOnClick>
    </div>
  );
}

/** How to reach the server: its address, SFTP host and username, its ID, and an SFTP link. */
export function ConnectDetails() {
  const { t } = useExtTranslations();
  const { user } = useAuth();
  const server = useServerStore((state) => state.server);
  const [redactAddresses] = useRedactAddresses();
  const address = addressOf(server);
  const sftpUser = user ? `${user.username}.${server.uuidShort}` : null;

  return (
    <div className='flex flex-col gap-3'>
      {address ? (
        <CopyRow label={t('overview.address', {})} value={address} redact />
      ) : (
        <div className='zoron-ov-row'>
          <span className='text-xs text-(--mantine-color-dimmed)'>{t('overview.address', {})}</span>
          <span className='text-sm text-(--mantine-color-dimmed)'>{t('overview.noAddress', {})}</span>
        </div>
      )}
      <CopyRow label={t('overview.sftp', {})} value={`${server.sftpHost}:${server.sftpPort}`} redact />
      {sftpUser && <CopyRow label={t('overview.username', {})} value={sftpUser} />}
      <CopyRow label={t('overview.serverId', {})} value={server.uuidShort} />
      {sftpUser && !redactAddresses && (
        <a
          href={`sftp://${sftpUser}@${server.sftpHost}:${server.sftpPort}`}
          className='zoron-ov-link inline-flex items-center gap-1.5'
        >
          {t('overview.openSftp', {})}
          <FontAwesomeIcon icon={faArrowUpRightFromSquare} className='text-[0.7em]' />
        </a>
      )}
    </div>
  );
}

/** A usage sparkline's drawing box; CSS sizes it, the stroke keeps its width (`non-scaling-stroke`). */
const SPARK_WIDTH = 120;
const SPARK_HEIGHT = 24;
const FLAT = sparkPath(
  Array.from({ length: SAMPLES }, () => 0),
  SPARK_WIDTH,
  SPARK_HEIGHT,
).line;

/** A figure's last minute as a line over a faint fill, drawn by the console's builders; flat and muted when idle. */
function Spark({ samples, max, live }: { samples: number[]; max: number; live: boolean }) {
  const path = live ? sparkPath(samples, SPARK_WIDTH, SPARK_HEIGHT, max) : { line: FLAT, area: '' };
  return (
    <svg
      className='zoron-stat-spark'
      viewBox={`0 0 ${SPARK_WIDTH} ${SPARK_HEIGHT}`}
      preserveAspectRatio='none'
      aria-hidden='true'
      data-live={live || undefined}
    >
      {path.area && <path className='zoron-stat-spark-area' d={path.area} />}
      <path className='zoron-stat-spark-line' d={path.line} vectorEffect='non-scaling-stroke' />
    </svg>
  );
}

/** One figure of the usage strip, with a bar when it has a limit (`percent`) or a sparkline (`chart`). */
function Stat({
  label,
  value,
  detail,
  percent,
  chart,
}: {
  label: string;
  value: string;
  detail: string;
  percent?: number | null;
  chart?: ReactNode;
}) {
  return (
    <div className='zoron-stat'>
      <span className='text-sm text-(--mantine-color-dimmed)'>{label}</span>
      <span className='zoron-stat-value whitespace-nowrap font-semibold tabular-nums tracking-tight'>{value}</span>
      <span className='truncate text-xs text-(--mantine-color-dimmed)'>{detail}</span>
      {chart}
      {percent !== undefined && (
        <div className='zoron-meter' data-level={levelOf(percent)}>
          <div className='zoron-meter-track'>
            <div className='zoron-meter-fill' style={{ transform: `scaleX(${(percent ?? 0) / 100})` }} />
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Live CPU, memory, disk and network against the server's limits, from its websocket, in one card split by
 * hairlines, in the theme's `overviewUsage` style: a bar against each limit, a sparkline of each figure's last
 * minute (seeded from core's history where the panel has it), or the figures alone. The network is a rate in every
 * style, as the console shows it, so one word never means two things.
 */
export function UsageStrip({ usage }: { usage: OverviewUsage }) {
  const { t } = useExtTranslations();
  const server = useServerStore((state) => state.server);
  const state = useServerStore((state) => state.state);
  const stats = useServerStore((state) => state.stats);
  const history = useTelemetry(usage === 'graphs');
  const limits = useLimits();

  const phase = phaseOf(server, { state });
  const live = phase === 'running' || phase === 'starting';
  const ofLimit = (text: string | null) =>
    text === null ? t('overview.noLimit', {}) : t('overview.of', { total: text });

  const cpu = live ? (stats?.cpuAbsolute ?? 0) : 0;
  const memory = live ? (stats?.memoryBytes ?? 0) : 0;
  const disk = stats?.diskBytes ?? 0;
  const bars = usage === 'bars';
  const graphs = usage === 'graphs';
  const rate = (samples: number[]) => t('console.rate', { amount: bytesToString(live ? (samples.at(-1) ?? 0) : 0, 1) });

  return (
    <Card className='zoron-stats' data-usage={usage}>
      <Stat
        label={t('overview.cpu', {})}
        value={`${cpu.toFixed(1)}%`}
        detail={ofLimit(limits.cpu.text)}
        percent={bars ? percentOf(cpu, limits.cpu.max) : undefined}
        chart={graphs && <Spark samples={history.cpu} max={limits.cpu.max ?? 100} live={live} />}
      />
      <Stat
        label={t('overview.memory', {})}
        value={bytesToString(memory, 1)}
        detail={ofLimit(limits.memory.text)}
        percent={bars ? percentOf(memory, limits.memory.max) : undefined}
        chart={graphs && <Spark samples={history.memory} max={limits.memory.max ?? 0} live={live} />}
      />
      <Stat
        label={t('overview.disk', {})}
        value={bytesToString(disk, 1)}
        detail={ofLimit(limits.disk.text)}
        percent={bars ? percentOf(disk, limits.disk.max) : undefined}
        // the disk is there while the server is stopped, so its line keeps going
        chart={graphs && <Spark samples={history.disk} max={limits.disk.max ?? 0} live />}
      />
      <Stat
        label={t('overview.network', {})}
        value={`↓ ${rate(history.rx)}`}
        detail={t('overview.sending', { amount: rate(history.tx) })}
        chart={graphs && <Spark samples={history.rx} max={NETWORK_FLOOR} live={live} />}
      />
    </Card>
  );
}
