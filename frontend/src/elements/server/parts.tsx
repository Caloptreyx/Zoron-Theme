import type { ReactNode } from 'react';
import { faArrowUpRightFromSquare, faCopy } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import type { OverviewUsage } from '../../lib/theme.ts';
import { Card, CopyOnClick, useAuth, useRedactAddresses, useRedactedAddress, useServerStore } from '../../lib/core.ts';
import { useExtTranslations } from '../../translations.ts';
import { SAMPLES, sparkPath } from '../console/telemetry.ts';
import { formatBytes, NETWORK_FLOOR, useLimits, useTelemetry } from '../console/Telemetry.tsx';
import { addressOf, type Phase, phaseOf } from '../home/home.ts';
import { levelOf, percentOf, ringOffset } from './overview.ts';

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
      <h2 className='text-(length:--zoron-card-title) font-semibold tracking-tight'>{title}</h2>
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
      <span className='text-(length:--zoron-label) text-(--mantine-color-dimmed)'>{label}</span>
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
          <span className='text-(length:--zoron-label) text-(--mantine-color-dimmed)'>{t('overview.address', {})}</span>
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

/**
 * A ring meter: a track and the share used drawn round it from the top (`ringOffset`, a circle of `pathLength` 100),
 * turning amber then red as the bars do, the percentage in its middle; an empty track without a limit.
 */
function Ring({ percent }: { percent: number | null }) {
  return (
    <span className='zoron-ring' data-level={levelOf(percent)} aria-hidden='true'>
      <svg viewBox='0 0 36 36'>
        <circle className='zoron-ring-track' cx='18' cy='18' r='15.5' />
        <circle
          className='zoron-ring-fill'
          cx='18'
          cy='18'
          r='15.5'
          pathLength={100}
          strokeDasharray='100'
          strokeDashoffset={ringOffset(percent)}
        />
      </svg>
      {percent !== null && <span className='zoron-ring-value'>{Math.round(percent)}%</span>}
    </span>
  );
}

/**
 * One figure of the usage strip, with a bar when it has a limit (`percent`), a sparkline (`chart`) or a ring meter
 * before it (`ring`).
 */
function Stat({
  label,
  value,
  detail,
  percent,
  chart,
  ring,
}: {
  label: string;
  value: string;
  detail: string;
  percent?: number | null;
  chart?: ReactNode;
  ring?: number | null;
}) {
  const text = (
    <>
      <span className='text-sm text-(--mantine-color-dimmed)'>{label}</span>
      <span className='zoron-stat-value whitespace-nowrap font-semibold tabular-nums tracking-tight'>{value}</span>
      <span className='truncate text-(length:--zoron-label) text-(--mantine-color-dimmed)'>{detail}</span>
    </>
  );
  if (ring !== undefined) {
    return (
      <div className='zoron-stat' data-ring>
        <Ring percent={ring} />
        <div className='flex min-w-0 flex-col gap-1'>{text}</div>
      </div>
    );
  }
  return (
    <div className='zoron-stat'>
      {text}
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
 * minute (seeded from core's history where the panel has it), the figures alone, or a ring meter before each figure
 * with a limit to measure against (the network has none, so it stands alone). The network is a rate in every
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
  const rings = usage === 'rings';
  const rate = (samples: number[]) => t('console.rate', { amount: formatBytes(live ? (samples.at(-1) ?? 0) : 0) });

  return (
    <Card className='zoron-stats' data-usage={usage}>
      <Stat
        label={t('overview.cpu', {})}
        value={`${cpu.toFixed(1)}%`}
        detail={ofLimit(limits.cpu.text)}
        percent={bars ? percentOf(cpu, limits.cpu.max) : undefined}
        ring={rings ? percentOf(cpu, limits.cpu.max) : undefined}
        chart={graphs && <Spark samples={history.cpu} max={limits.cpu.max ?? 100} live={live} />}
      />
      <Stat
        label={t('overview.memory', {})}
        value={formatBytes(memory)}
        detail={ofLimit(limits.memory.text)}
        percent={bars ? percentOf(memory, limits.memory.max) : undefined}
        ring={rings ? percentOf(memory, limits.memory.max) : undefined}
        chart={graphs && <Spark samples={history.memory} max={limits.memory.max ?? 0} live={live} />}
      />
      <Stat
        label={t('overview.disk', {})}
        value={formatBytes(disk)}
        detail={ofLimit(limits.disk.text)}
        percent={bars ? percentOf(disk, limits.disk.max) : undefined}
        ring={rings ? percentOf(disk, limits.disk.max) : undefined}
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
