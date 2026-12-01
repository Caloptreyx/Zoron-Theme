import { faPlus, faXmark } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { ActionIcon, Button, Menu, TextInput } from '../../lib/core.ts';
import { LOGIN_LINK_ICONS, type LoginLink, MAX_LOGIN_LINK_LABEL, MAX_LOGIN_LINKS, SAFE_URL } from '../../lib/theme.ts';
import { useExtTranslations } from '../../translations.ts';
import { LOGIN_LINK_GLYPHS } from '../LoginLinks.tsx';
import { Setting } from './controls.tsx';

/**
 * A list of site links (`loginLinks` on the sign in pages, `railLinks` at the rail's bottom): an icon, a label and an
 * address each, at most MAX_LOGIN_LINKS. Edited from the draft so a half typed address stays in its field; the
 * preview and the saved theme keep only the links normalizeTheme() accepts (a label and a SAFE_URL address).
 */
export function LinksField({
  field,
  links,
  onChange,
}: {
  field: 'loginLinks' | 'railLinks';
  links: LoginLink[];
  onChange: (links: LoginLink[]) => void;
}) {
  const { t } = useExtTranslations();
  const update = (index: number, patch: Partial<LoginLink>) =>
    onChange(links.map((link, i) => (i === index ? { ...link, ...patch } : link)));

  return (
    <Setting field={field}>
      <div className='flex flex-col gap-2'>
        {links.map((link, index) => (
          <div
            key={index}
            className='flex flex-col gap-1.5 rounded-lg border border-(--mantine-color-default-border) bg-(--mantine-color-default) p-2'
          >
            <div className='flex items-center gap-1.5'>
              <Menu position='bottom-start' zIndex={400}>
                <Menu.Target>
                  <ActionIcon variant='default' size='input-xs' aria-label={t('layout.loginIcon', {})}>
                    <FontAwesomeIcon icon={LOGIN_LINK_GLYPHS[link.icon] ?? LOGIN_LINK_GLYPHS.link} />
                  </ActionIcon>
                </Menu.Target>
                <Menu.Dropdown>
                  {LOGIN_LINK_ICONS.map((icon) => (
                    <Menu.Item
                      key={icon}
                      leftSection={<FontAwesomeIcon icon={LOGIN_LINK_GLYPHS[icon]} />}
                      onClick={() => update(index, { icon })}
                    >
                      {t(`layout.loginIcons.${icon}`, {})}
                    </Menu.Item>
                  ))}
                </Menu.Dropdown>
              </Menu>
              <TextInput
                size='xs'
                className='flex-1'
                placeholder={t('layout.loginLabel', {})}
                aria-label={t('layout.loginLabel', {})}
                value={link.label}
                maxLength={MAX_LOGIN_LINK_LABEL}
                onChange={(event) => update(index, { label: event.currentTarget.value })}
              />
              <ActionIcon
                size='input-xs'
                variant='subtle'
                color='gray'
                aria-label={t('layout.loginRemove', {})}
                onClick={() => onChange(links.filter((_, i) => i !== index))}
              >
                <FontAwesomeIcon icon={faXmark} />
              </ActionIcon>
            </div>
            <TextInput
              size='xs'
              classNames={{ input: 'font-mono' }}
              placeholder={t('layout.loginUrlPlaceholder', {})}
              aria-label={t('layout.loginUrl', {})}
              value={link.url}
              onChange={(event) => update(index, { url: event.currentTarget.value.trim() })}
              error={link.url !== '' && !SAFE_URL.test(link.url) ? t('layout.loginUrlInvalid', {}) : undefined}
            />
          </div>
        ))}
        <Button
          size='xs'
          variant='default'
          className='self-start'
          disabled={links.length >= MAX_LOGIN_LINKS}
          leftSection={<FontAwesomeIcon icon={faPlus} />}
          onClick={() => onChange([...links, { label: '', url: '', icon: 'link' }])}
        >
          {t('layout.loginAdd', {})}
        </Button>
      </div>
    </Setting>
  );
}
