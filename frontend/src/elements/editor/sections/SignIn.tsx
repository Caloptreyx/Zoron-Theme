import { useId } from 'react';
import type { SectionProps } from './types.ts';
import { SegmentedControl, TextInput } from '../../../lib/core.ts';
import { useCanEditEmails } from '../../../lib/permissions.ts';
import {
  LOGIN_BUTTONS,
  LOGIN_HEADINGS,
  LOGIN_LAYOUTS,
  LOGIN_LINK_PLACES,
  LOGIN_LOGO_PLACES,
  LOGIN_LOGO_SIZES,
  type LoginHeading,
  type LoginLogoPlace,
  type LoginLogoSize,
  MAX_LOGIN_FOOTER,
  MAX_LOGIN_SUBTITLE,
  MAX_LOGIN_TITLE,
  SAFE_URL,
  type ZoronTheme,
} from '../../../lib/theme.ts';
import { useExtTranslations } from '../../../translations.ts';
import { ChoiceTiles, Group, Setting, SliderField, ToggleField } from '../controls.tsx';
import { LinksField } from '../LinksField.tsx';
import { LoginButtonsMock, LoginLayoutMock, LoginLinksMock } from '../mocks.tsx';

const LINK_PLACE_LABEL = {
  logo: 'signin.underLogo',
  top: 'signin.topBar',
  form: 'signin.underForm',
} as const;

const LOGO_PLACE_LABEL = { form: 'signin.form', corner: 'signin.corner' } as const;

const HEADING_LABEL = { core: 'signin.headingCore', name: 'signin.headingName' } as const;

export function SignInSection({ draft, valid, set }: SectionProps) {
  const { t } = useExtTranslations();
  const canEditEmails = useCanEditEmails();
  const imageLayout = valid.loginLayout === 'split' || valid.loginLayout === 'image';
  return (
    <div className='flex flex-col gap-7'>
      <Group title={t('signin.layout', {})} hint={t('signin.layoutHint', {})}>
        <ChoiceTiles
          field='loginLayout'
          value={valid.loginLayout}
          onChange={(loginLayout) => set({ loginLayout })}
          options={LOGIN_LAYOUTS.map((layout) => ({
            value: layout,
            label: t(`signin.${layout}`, {}),
            preview: <LoginLayoutMock look={valid} layout={layout} />,
          }))}
        />
        {valid.loginLayout === 'split' && (
          <p className='text-xs text-(--mantine-color-dimmed)'>{t('signin.splitNote', {})}</p>
        )}
        {imageLayout && (
          <>
            <UrlField
              field='loginImage'
              label={t('signin.picture', {})}
              description={t('signin.pictureHint', {})}
              value={draft.loginImage}
              onChange={(loginImage) => set({ loginImage })}
            />
            {valid.loginLayout === 'image' && !valid.loginImage && (
              <p className='text-xs text-(--mantine-color-dimmed)'>{t('signin.imageNote', {})}</p>
            )}
            <UrlField
              field='loginImageLight'
              label={t('signin.pictureLight', {})}
              description={t('signin.pictureLightHint', {})}
              value={draft.loginImageLight}
              onChange={(loginImageLight) => set({ loginImageLight })}
            />
            {(valid.loginImage || valid.loginImageLight) && (
              <SliderField
                field='loginDim'
                label={t('signin.dim', {})}
                value={valid.loginDim}
                min={0}
                max={95}
                unit='%'
                onChange={(loginDim) => set({ loginDim })}
              />
            )}
          </>
        )}
      </Group>

      <Group title={t('signin.logo', {})}>
        <Setting field='loginLogoSize'>
          <SegmentedControl
            fullWidth
            aria-label={t('signin.logoSize', {})}
            value={valid.loginLogoSize}
            onChange={(size) => set({ loginLogoSize: size as LoginLogoSize })}
            data={LOGIN_LOGO_SIZES.map((size) => ({ value: size, label: t(`signin.${size}`, {}) }))}
          />
        </Setting>
        <Setting field='loginLogoPlace'>
          <SegmentedControl
            fullWidth
            aria-label={t('signin.logoPlace', {})}
            value={valid.loginLogoPlace}
            onChange={(place) => set({ loginLogoPlace: place as LoginLogoPlace })}
            data={LOGIN_LOGO_PLACES.map((place) => ({ value: place, label: t(LOGO_PLACE_LABEL[place], {}) }))}
          />
        </Setting>
        <Setting field='loginHeading'>
          <div className='flex flex-col gap-1.5'>
            <span className='text-sm'>{t('search.loginHeading', {})}</span>
            <SegmentedControl
              fullWidth
              aria-label={t('search.loginHeading', {})}
              value={valid.loginHeading}
              onChange={(heading) => set({ loginHeading: heading as LoginHeading })}
              data={LOGIN_HEADINGS.map((heading) => ({ value: heading, label: t(HEADING_LABEL[heading], {}) }))}
            />
            <p className='text-xs text-(--mantine-color-dimmed)'>{t('signin.headingHint', {})}</p>
          </div>
        </Setting>
      </Group>

      <Group title={t('signin.text', {})} hint={t('signin.textHint', {})}>
        <CountedField
          field='loginTitle'
          label={t('signin.title', {})}
          value={draft.loginTitle}
          max={MAX_LOGIN_TITLE}
          onChange={(loginTitle) => set({ loginTitle })}
        />
        <CountedField
          field='loginSubtitle'
          label={t('signin.subtitle', {})}
          value={draft.loginSubtitle}
          max={MAX_LOGIN_SUBTITLE}
          onChange={(loginSubtitle) => set({ loginSubtitle })}
        />
        <CountedField
          field='loginFooter'
          label={t('signin.footer', {})}
          placeholder={t('signin.footerPlaceholder', {})}
          value={draft.loginFooter}
          max={MAX_LOGIN_FOOTER}
          onChange={(loginFooter) => set({ loginFooter })}
        />
      </Group>

      <Group title={t('layout.login', {})} hint={t('layout.loginHint', {})}>
        <LinksField field='loginLinks' links={draft.loginLinks} onChange={(loginLinks) => set({ loginLinks })} />
        <ChoiceTiles
          field='loginLinksPlace'
          label={t('signin.linksPlace', {})}
          columns={3}
          value={valid.loginLinksPlace}
          onChange={(loginLinksPlace) => set({ loginLinksPlace })}
          options={LOGIN_LINK_PLACES.map((place) => ({
            value: place,
            label: t(LINK_PLACE_LABEL[place], {}),
            preview: <LoginLinksMock look={valid} place={place} />,
          }))}
        />
      </Group>

      <Group title={t('signin.buttons', {})} hint={t('signin.buttonsHint', {})}>
        <ChoiceTiles
          field='loginButtons'
          value={valid.loginButtons}
          onChange={(loginButtons) => set({ loginButtons })}
          options={LOGIN_BUTTONS.map((buttons) => ({
            value: buttons,
            label: t(`signin.${buttons}`, {}),
            preview: <LoginButtonsMock look={valid} buttons={buttons} />,
          }))}
        />
      </Group>

      <Group title={t('layout.email', {})} hint={t('layout.emailHint', {})}>
        <ToggleField
          field='emailTemplates'
          label={t('layout.emailTemplates', {})}
          description={canEditEmails ? t('layout.emailTemplatesHint', {}) : t('layout.emailTemplatesLocked', {})}
          checked={valid.emailTemplates}
          disabled={!canEditEmails}
          onChange={(emailTemplates) => set({ emailTemplates })}
        />
        {valid.emailTemplates && (
          <>
            <ToggleField
              field='emailSync'
              label={t('layout.emailSync', {})}
              description={t('layout.emailSyncHint', {})}
              checked={draft.emailSync}
              disabled={!canEditEmails}
              onChange={(emailSync) => set({ emailSync })}
            />
            <Setting field='emailLogo'>
              <TextInput
                label={t('layout.emailLogo', {})}
                value={draft.emailLogo}
                maxLength={2048}
                disabled={!canEditEmails}
                error={draft.emailLogo.trim() !== valid.emailLogo ? t('layout.loginUrlInvalid', {}) : undefined}
                onChange={(event) => set({ emailLogo: event.currentTarget.value })}
              />
            </Setting>
            <Setting field='emailFooter'>
              <TextInput
                label={t('layout.emailFooter', {})}
                value={draft.emailFooter}
                maxLength={200}
                disabled={!canEditEmails}
                onChange={(event) => set({ emailFooter: event.currentTarget.value })}
              />
            </Setting>
          </>
        )}
      </Group>
    </div>
  );
}

/**
 * An image address, edited in the draft so a half typed one stays in its field; the preview and the saved theme keep
 * only what SAFE_URL accepts (normalizeTheme()), as the backdrop's image field does.
 */
function UrlField({
  field,
  label,
  description,
  value,
  onChange,
}: {
  field: keyof ZoronTheme;
  label: string;
  description: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const { t } = useExtTranslations();
  return (
    <Setting field={field}>
      <TextInput
        label={label}
        description={description}
        placeholder='https://'
        classNames={{ input: 'font-mono' }}
        value={value}
        error={value !== '' && !SAFE_URL.test(value) ? t('backdrop.imageInvalid', {}) : undefined}
        onChange={(event) => onChange(event.currentTarget.value.trim())}
      />
    </Setting>
  );
}

/**
 * Plain text with a count of what is left (by code points, as normalizeTheme()'s `plainText()` cuts); the draft keeps
 * what is typed, the preview and the save the cleaned text.
 */
function CountedField({
  field,
  label,
  placeholder,
  value,
  max,
  onChange,
}: {
  field: keyof ZoronTheme;
  label: string;
  placeholder?: string;
  value: string;
  max: number;
  onChange: (value: string) => void;
}) {
  const { t } = useExtTranslations();
  const id = useId();
  return (
    <div className='flex flex-col gap-1.5' data-zoron-setting={field}>
      <div className='flex items-center justify-between text-sm'>
        <label htmlFor={id}>{label}</label>
        <span
          id={`${id}-count`}
          className='rounded-[var(--zoron-control-radius)] bg-(--mantine-color-default) px-1.5 py-0.5 font-mono text-xs tabular-nums text-(--mantine-color-dimmed)'
        >
          {t('signin.count', { count: [...value].length, max })}
        </span>
      </div>
      <TextInput
        id={id}
        aria-describedby={`${id}-count`}
        placeholder={placeholder}
        value={value}
        maxLength={max}
        onChange={(event) => onChange(event.currentTarget.value)}
      />
    </div>
  );
}
