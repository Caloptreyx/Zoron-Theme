import { useState } from 'react';
import type { ZoronTheme } from '../../lib/theme.ts';
import { Button, Popover, Tooltip } from '../../lib/core.ts';
import { useExtTranslations } from '../../translations.ts';
import { changedSettings, SECTION_IDS } from './fields.ts';

/**
 * Studio's Save button: it opens a review of what the save changes, tab by tab, and who sees it, with Save and
 * publish to confirm. Ctrl / ⌘ + S saves without it (ThemeEditor's shortcut).
 */
export function SaveReview({
  valid,
  saved,
  disabled,
  saving,
  hint,
  onSave,
}: {
  valid: ZoronTheme;
  saved: ZoronTheme;
  disabled: boolean;
  saving: boolean;
  /** The tooltip: why saving is off, else the shortcut. */
  hint: string;
  onSave: () => void;
}) {
  const { t } = useExtTranslations();
  // the saved theme the review was opened against: a save meanwhile (Ctrl / ⌘ + S) closes it for good
  const [reviewing, setReviewing] = useState<ZoronTheme | null>(null);
  const open = reviewing === saved && !disabled && !saving;
  const setOpened = (value: boolean) => setReviewing(value ? saved : null);
  // only worked out while the review is open
  const changes = open
    ? SECTION_IDS.flatMap((id) => {
        const settings = changedSettings(id, valid, saved);
        return settings.length > 0 ? [{ id, labels: settings.map(([, label]) => t(label, {})) }] : [];
      })
    : [];
  const email = valid.emailTemplates
    ? t('editor.reviewEmailOn', {})
    : saved.emailTemplates
      ? t('editor.reviewEmailOff', {})
      : null;

  return (
    <Popover
      opened={open}
      onChange={setOpened}
      position='bottom-end'
      width={340}
      zIndex={400}
      shadow='md'
      trapFocus
      returnFocus
    >
      <Tooltip label={hint} disabled={open}>
        <Popover.Target>
          <Button className='ml-1' disabled={disabled} loading={saving} onClick={() => setOpened(!open)}>
            {t('editor.save', {})}
          </Button>
        </Popover.Target>
      </Tooltip>
      <Popover.Dropdown>
        <div className='flex flex-col gap-3 text-sm'>
          <h2 className='text-sm font-semibold'>{t('editor.reviewTitle', {})}</h2>
          <ul className='flex max-h-64 flex-col gap-2 overflow-y-auto'>
            {changes.map(({ id, labels }) => (
              <li key={id} className='flex flex-col'>
                <span className='font-medium'>{t(`section.${id}`, {})}</span>
                <span className='text-xs text-(--mantine-color-dimmed)'>{labels.join(', ')}</span>
              </li>
            ))}
          </ul>
          <p className='text-xs text-(--mantine-color-dimmed)'>
            {t('editor.reviewEveryone', {})}
            {email && ` ${email}`}
          </p>
          <div className='flex justify-end gap-2'>
            <Button size='xs' variant='default' onClick={() => setOpened(false)}>
              {t('editor.reviewCancel', {})}
            </Button>
            <Button
              size='xs'
              data-autofocus
              onClick={() => {
                setOpened(false);
                onSave();
              }}
            >
              {t('editor.reviewConfirm', {})}
            </Button>
          </div>
        </div>
      </Popover.Dropdown>
    </Popover>
  );
}
