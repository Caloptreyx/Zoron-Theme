import { faArrowRotateLeft, faEllipsis, faTrashArrowUp } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { type Dispatch, type SetStateAction, useState } from 'react';
import { ActionIcon, Button, ConfirmationModal, Menu, Tooltip } from '../../lib/core.ts';
import { DEFAULT_THEME, type ZoronTheme } from '../../lib/theme.ts';
import { useExtTranslations } from '../../translations.ts';
import { type SectionId, sectionChanged, withSection } from './fields.ts';

/**
 * The open tab's own undo: "Revert to saved" (its settings back to the saved theme) while it differs from it, and a
 * menu with "Default values" (back to the default look, confirmed). Each is one draft change, so one undo step.
 */
export function SectionActions({
  section,
  valid,
  saved,
  setDraft,
}: {
  section: SectionId;
  valid: ZoronTheme;
  saved: ZoronTheme;
  setDraft: Dispatch<SetStateAction<ZoronTheme>>;
}) {
  const { t } = useExtTranslations();
  const [confirm, setConfirm] = useState(false);

  return (
    <div className='mt-1 flex shrink-0 items-center gap-0.5'>
      {sectionChanged(section, valid, saved) && (
        <Tooltip label={t('editor.revertSectionHint', {})}>
          <Button
            size='compact-xs'
            variant='subtle'
            color='gray'
            leftSection={<FontAwesomeIcon icon={faArrowRotateLeft} />}
            onClick={() => setDraft((d) => withSection(d, section, saved))}
          >
            {t('editor.revertSection', {})}
          </Button>
        </Tooltip>
      )}
      <Menu position='bottom-end' zIndex={400}>
        <Menu.Target>
          <ActionIcon size='sm' variant='subtle' color='gray' aria-label={t('editor.sectionMenu', {})}>
            <FontAwesomeIcon icon={faEllipsis} />
          </ActionIcon>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Item
            leftSection={<FontAwesomeIcon icon={faTrashArrowUp} />}
            disabled={!sectionChanged(section, valid, DEFAULT_THEME)}
            onClick={() => setConfirm(true)}
          >
            {t('editor.defaultValues', {})}
          </Menu.Item>
        </Menu.Dropdown>
      </Menu>
      <ConfirmationModal
        opened={confirm}
        onClose={() => setConfirm(false)}
        title={t('editor.defaultTitle', { section: t(`section.${section}`, {}) })}
        confirm={t('editor.defaultConfirm', {})}
        onConfirmed={() => {
          setDraft((d) => withSection(d, section, DEFAULT_THEME));
          setConfirm(false);
        }}
      >
        {t('editor.defaultBody', {})}
      </ConfirmationModal>
    </div>
  );
}
