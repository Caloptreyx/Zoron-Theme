import { type CoreServer, type CoreServerUsage, mbToBytes } from '../../lib/core.ts';
import { useExtTranslations } from '../../translations.ts';
import { coreCount } from '../console/telemetry.ts';
import { formatBytes } from '../console/Telemetry.tsx';
import { levelOf, percentOf } from '../server/overview.ts';
import { figuresOf } from './home.ts';

/** One live figure of a server: its label, its value (null while the server isn't running), its limit as text. */
type Figure = {
  key: 'cpu' | 'memory' | 'disk';
  label: string;
  value: string | null;
  /** "of 2 cores", "of 1 GiB", or "no limit" (core's 0). */
  limit: string;
  percent: number | null;
};

/**
 * CPU, memory and disk of a server on the servers page ('table' and 'detailed'), from core's store, against the
 * server's limits as the overview measures them. A server that isn't running, starting or stopping has no figures
 * (`figuresOf`), only its limits.
 */
function useFigures(server: CoreServer, usage: CoreServerUsage | undefined): Figure[] {
  const { t } = useExtTranslations();
  const figures = figuresOf(server, usage);
  const { limits } = server;
  const cores = coreCount(limits.cpu);
  const memory = limits.memory > 0 ? mbToBytes(limits.memory) : null;
  const disk = limits.disk > 0 ? mbToBytes(limits.disk) : null;
  const of = (text: string | null) => (text === null ? t('overview.noLimit', {}) : t('overview.of', { total: text }));
  return [
    {
      key: 'cpu',
      label: t('overview.cpu', {}),
      value: figures && `${figures.cpu.toFixed(1)}%`,
      limit: of(limits.cpu > 0 ? t(cores === 1 ? 'overview.core' : 'overview.cores', { count: `${cores}` }) : null),
      percent: figures && percentOf(figures.cpu, limits.cpu > 0 ? limits.cpu : null),
    },
    {
      key: 'memory',
      label: t('overview.memory', {}),
      value: figures && formatBytes(figures.memory),
      limit: of(memory === null ? null : formatBytes(memory)),
      percent: figures && percentOf(figures.memory, memory),
    },
    {
      key: 'disk',
      label: t('overview.disk', {}),
      value: figures && formatBytes(figures.disk),
      limit: of(disk === null ? null : formatBytes(disk)),
      percent: figures && percentOf(figures.disk, disk),
    },
  ];
}

/** The overview's usage bar: the track, and the fill scaled from its start (it glides only while motion is on). */
function Meter({ percent }: { percent: number | null }) {
  return (
    <div className='zoron-meter' data-level={levelOf(percent)} aria-hidden>
      <div className='zoron-meter-track'>
        <div className='zoron-meter-fill' style={{ transform: `scaleX(${(percent ?? 0) / 100})` }} />
      </div>
    </div>
  );
}

/** The detailed card's figures: a row each of label, value and limit over a bar. */
export function UsageBars({ server, usage }: { server: CoreServer; usage: CoreServerUsage | undefined }) {
  const { t } = useExtTranslations();
  const figures = useFigures(server, usage);
  return (
    <div className='zoron-home-usage'>
      {figures.map((figure) => (
        <div key={figure.key} className='zoron-home-usage-row'>
          <span className='zoron-home-usage-label'>{figure.label}</span>
          <span className='zoron-home-usage-value'>
            {figure.value ?? (
              <>
                <span aria-hidden>—</span>
                <span className='sr-only'>{t('home.noUsage', {})}</span>
              </>
            )}
            <span className='zoron-home-usage-limit'> {figure.limit}</span>
          </span>
          <Meter percent={figure.percent} />
        </div>
      ))}
    </div>
  );
}

/** The table's CPU, memory and disk cells: the value in tabular figures over a slim bar, the limit for readers. */
export function UsageCells({ server, usage }: { server: CoreServer; usage: CoreServerUsage | undefined }) {
  const { t } = useExtTranslations();
  return useFigures(server, usage).map((figure) => (
    <td key={figure.key} data-col={figure.key} className='zoron-home-tfigure' title={figure.limit}>
      {figure.value === null ? (
        <>
          <span aria-hidden className='zoron-home-tnone'>
            —
          </span>
          <span className='sr-only'>{t('home.noUsage', {})}</span>
        </>
      ) : (
        <>
          <span className='zoron-home-tvalue'>{figure.value}</span>
          <span className='sr-only'> {figure.limit}</span>
          {figure.percent !== null && <Meter percent={figure.percent} />}
        </>
      )}
    </td>
  ));
}
