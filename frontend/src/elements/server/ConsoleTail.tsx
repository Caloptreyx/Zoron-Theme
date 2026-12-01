import { faChevronRight } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { type CSSProperties, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { redactConsoleLine, SocketEvent, SocketRequest, useRedactAddresses, useServerStore } from '../../lib/core.ts';
import { MAX_OVERVIEW_CONSOLE_LINES } from '../../lib/theme.ts';
import { useExtTranslations } from '../../translations.ts';
import { appendLines } from './overview.ts';
import { Section } from './parts.tsx';

const NO_LINES: readonly string[] = [];
/** Lines a hidden tab (no animation frames) may hold back before the oldest are dropped. */
const PENDING_CAP = 200;

/**
 * The overview's console block: the newest `lines` lines of the server's console as plain mono text (escape sequences
 * removed, `plainLine`), live, read only. It listens on the server's websocket as core's console does and, once
 * connected, asks for the log as core's console does when it mounts (`SEND_LOGS`, which only answers this socket), so
 * it opens with the lines before it; it keeps MAX_OVERVIEW_CONSOLE_LINES so Studio's line count slider needs no new
 * request. Output arriving in bursts (the log, a busy server) is drawn once a frame. Addresses are masked as core's
 * console masks them while the visitor redacts them. A click on the output (not one ending a text selection) or the
 * link under it opens the console. The overview leaves it out without `control.read-console` (or, before panel 1.2.11,
 * `control.console`).
 */
export function ConsoleTail({ lines, base }: { lines: number; base: string }) {
  const { t } = useExtTranslations();
  const navigate = useNavigate();
  const state = useServerStore((state) => state.state);
  const socketConnected = useServerStore((state) => state.socketConnected);
  const socketInstance = useServerStore((state) => state.socketInstance);
  const [redact] = useRedactAddresses();
  const [tail, setTail] = useState<{ socket: unknown; lines: readonly string[] }>({ socket: null, lines: NO_LINES });

  useEffect(() => {
    if (!socketConnected || !socketInstance) return;
    let kept: string[] = [];
    let pending: string[] = [];
    let frame = 0;
    const flush = () => {
      frame = 0;
      kept = appendLines(kept, pending, MAX_OVERVIEW_CONSOLE_LINES);
      pending = [];
      setTail({ socket: socketInstance, lines: kept });
    };
    const add = (line: string) => {
      pending.push(redact ? redactConsoleLine(line) : line);
      if (pending.length > PENDING_CAP) pending = pending.slice(-MAX_OVERVIEW_CONSOLE_LINES);
      if (!frame) frame = window.requestAnimationFrame(flush);
    };
    socketInstance.addListener(SocketEvent.CONSOLE_OUTPUT, add);
    socketInstance.addListener(SocketEvent.DAEMON_MESSAGE, add);
    socketInstance.send(SocketRequest.SEND_LOGS);
    return () => {
      socketInstance.removeListener(SocketEvent.CONSOLE_OUTPUT, add);
      socketInstance.removeListener(SocketEvent.DAEMON_MESSAGE, add);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [socketConnected, socketInstance, redact]);

  // lines from another connection (a reconnect starts over with the log) are not shown
  const shown = (socketConnected && tail.socket === socketInstance ? tail.lines : NO_LINES).slice(-lines);
  const empty = !socketConnected
    ? t('overview.consoleConnecting', {})
    : state === 'offline'
      ? t('overview.consoleOffline', {})
      : t('overview.consoleEmpty', {});

  return (
    <Section
      title={t('overview.consoleBlock', {})}
      footer={
        <Link to={`${base}/terminal`} className='zoron-ov-link'>
          {t('overview.openConsole', {})}
          <FontAwesomeIcon icon={faChevronRight} className='text-[0.7em]' />
        </Link>
      }
    >
      {/* the link above is the keyboard's way in; a click here is the pointer's shortcut */}
      <div
        className='zoron-ov-tail'
        role='log'
        aria-label={t('overview.consoleOutput', {})}
        style={{ '--zoron-tail-lines': lines } as CSSProperties}
        onClick={() => {
          if (window.getSelection()?.isCollapsed !== false) navigate(`${base}/terminal`);
        }}
      >
        {shown.length > 0 ? (
          shown.map((line, i) => (
            <span key={i} className='zoron-ov-tail-line'>
              {line}
            </span>
          ))
        ) : (
          <span className='zoron-ov-tail-empty'>{empty}</span>
        )}
      </div>
    </Section>
  );
}
