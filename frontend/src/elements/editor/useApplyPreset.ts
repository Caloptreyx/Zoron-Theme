import { faArrowRotateLeft } from '@fortawesome/free-solid-svg-icons';
import type { SectionProps } from './sections/types.ts';
import { useToast } from '../../lib/core.ts';
import { applyPreset, type PresetLook, type ZoronTheme } from '../../lib/theme.ts';
import { useExtTranslations } from '../../translations.ts';
import { changedSettings, SECTION_IDS } from './fields.ts';

/**
 * Lays a preset's look over the draft and says which tabs it changed, with an Undo that puts back what it replaced
 * (only the settings it changed, so edits made since in other settings stay).
 */
export function useApplyPreset(valid: ZoronTheme, set: SectionProps['set']) {
  const { t } = useExtTranslations();
  const { addToast } = useToast();

  return (name: string, look: PresetLook) => {
    const next = applyPreset(valid, look);
    set(next);
    const changed = SECTION_IDS.map((id) => [id, changedSettings(id, next, valid)] as const).filter(
      ([, settings]) => settings.length > 0,
    );
    if (changed.length === 0) return;
    const before = Object.fromEntries(
      changed.flatMap(([, settings]) => settings.map(([field]) => [field, valid[field]])),
    ) as Partial<ZoronTheme>;
    addToast(
      t('editor.presetApplied', { name, sections: changed.map(([id]) => t(`section.${id}`, {})).join(', ') }),
      'info',
      [{ name: t('editor.undo', {}), icon: faArrowRotateLeft, onClick: () => set(before) }],
    );
  };
}
