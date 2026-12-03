import { faArrowRotateLeft } from '@fortawesome/free-solid-svg-icons';
import type { SectionProps } from './sections/types.ts';
import { useToast } from '../../lib/core.ts';
import {
  applyLayoutPreset,
  applyPreset,
  type LayoutPresetId,
  type PresetLook,
  type ZoronTheme,
} from '../../lib/theme.ts';
import { useExtTranslations } from '../../translations.ts';
import { changedSettings, SECTION_IDS } from './fields.ts';

/**
 * Sets `next` as one change to the draft and toasts what it changed (`message` gets the names of the tabs and of the
 * settings it changed), with an Undo that puts back what it replaced (only the settings it changed, so edits made since
 * in other settings stay). A change that changes nothing says nothing.
 */
function useApplyTheme(valid: ZoronTheme, set: SectionProps['set']) {
  const { t } = useExtTranslations();
  const { addToast } = useToast();

  return (next: ZoronTheme, message: (tabs: string[], settings: string[]) => string) => {
    set(next);
    const changed = SECTION_IDS.map((id) => [id, changedSettings(id, next, valid)] as const).filter(
      ([, settings]) => settings.length > 0,
    );
    if (changed.length === 0) return;
    const before = Object.fromEntries(
      changed.flatMap(([, settings]) => settings.map(([field]) => [field, valid[field]])),
    ) as Partial<ZoronTheme>;
    addToast(
      message(
        changed.map(([id]) => t(`section.${id}`, {})),
        changed.flatMap(([, settings]) => settings.map(([, label]) => t(label, {}))),
      ),
      'info',
      [{ name: t('editor.undo', {}), icon: faArrowRotateLeft, onClick: () => set(before) }],
    );
  };
}

/** Lays a preset's look over the draft and says which tabs it changed, with Undo. */
export function useApplyPreset(valid: ZoronTheme, set: SectionProps['set']) {
  const { t } = useExtTranslations();
  const apply = useApplyTheme(valid, set);

  return (name: string, look: PresetLook) =>
    apply(applyPreset(valid, look), (tabs) => t('editor.presetApplied', { name, sections: tabs.join(', ') }));
}

/** Lays layout preset `id` over the draft and names the settings it changed, with Undo. */
export function useApplyLayout(valid: ZoronTheme, set: SectionProps['set']) {
  const { t } = useExtTranslations();
  const apply = useApplyTheme(valid, set);

  return (name: string, id: LayoutPresetId) =>
    apply(applyLayoutPreset(valid, id), (_, settings) =>
      t('presets.layoutApplied', { name, settings: settings.join(', ') }),
    );
}
