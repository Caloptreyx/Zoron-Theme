import { faDownload, faEllipsis, faEraser } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useRef } from 'react';
import { ActionIcon, downloadTextFile, Menu, Tooltip, useServerStore } from '../../lib/core.ts';
import { useExtTranslations } from '../../translations.ts';
import { type BufferLine, bufferText, logFileName } from './console.ts';
import TerminalLook from './TerminalLook.tsx';
import { terminalNear } from './xterm.ts';

/**
 * Zoron's buttons in core's terminal header (every console: Zoron's page, core's, the popout): the visitor's terminal
 * look (and text size) while the theme allows it, clear the terminal, and download what it holds as a plain text log.
 * Styled as core's header buttons. On a phone (terminal.css) clear and download fold into a ⋯ menu, so the toolbar
 * keeps search, popout and history in view.
 */
export default function TerminalButtons() {
  const { t } = useExtTranslations();
  const serverName = useServerStore((state) => state.server.name);
  // the menu's items are portalled out of the card, so they find its terminal through the ⋯ button
  const more = useRef<HTMLButtonElement>(null);

  const clear = (node: Element | null) => node && terminalNear(node)?.clear();
  const download = (node: Element | null) => {
    const term = node && terminalNear(node);
    if (!term) return;
    const buffer = term.buffer.active;
    const lines: BufferLine[] = [];
    for (let i = 0; i < buffer.length; i++) {
      const line = buffer.getLine(i);
      if (line) lines.push({ text: line.translateToString(true), wrapped: line.isWrapped });
    }
    downloadTextFile(bufferText(lines), logFileName(serverName, new Date()));
  };

  return (
    <>
      <TerminalLook />
      <Tooltip label={t('console.clear', {})} innerClassName='zoron-term-tool'>
        <ActionIcon
          className='group zoron-term-button'
          size='xs'
          radius={0}
          variant='transparent'
          aria-label={t('console.clear', {})}
          onClick={(event) => clear(event.currentTarget)}
        >
          <FontAwesomeIcon
            icon={faEraser}
            className='text-(--mantine-color-dimmed) group-hover:text-(--mantine-color-text)'
          />
        </ActionIcon>
      </Tooltip>
      <Tooltip label={t('console.download', {})} innerClassName='zoron-term-tool'>
        <ActionIcon
          className='group zoron-term-button'
          size='xs'
          radius={0}
          variant='transparent'
          aria-label={t('console.download', {})}
          onClick={(event) => download(event.currentTarget)}
        >
          <FontAwesomeIcon
            icon={faDownload}
            className='text-(--mantine-color-dimmed) group-hover:text-(--mantine-color-text)'
          />
        </ActionIcon>
      </Tooltip>
      <Menu position='bottom-end' withinPortal>
        <Menu.Target>
          <ActionIcon
            ref={more}
            className='group zoron-term-button zoron-term-more'
            size='xs'
            radius={0}
            variant='transparent'
            aria-label={t('console.more', {})}
          >
            <FontAwesomeIcon
              icon={faEllipsis}
              className='text-(--mantine-color-dimmed) group-hover:text-(--mantine-color-text)'
            />
          </ActionIcon>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Item leftSection={<FontAwesomeIcon icon={faEraser} />} onClick={() => clear(more.current)}>
            {t('console.clear', {})}
          </Menu.Item>
          <Menu.Item leftSection={<FontAwesomeIcon icon={faDownload} />} onClick={() => download(more.current)}>
            {t('console.download', {})}
          </Menu.Item>
        </Menu.Dropdown>
      </Menu>
    </>
  );
}
