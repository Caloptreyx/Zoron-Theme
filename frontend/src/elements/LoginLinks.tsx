import { faDiscord, faGithub } from '@fortawesome/free-brands-svg-icons';
import { faBook, faEnvelope, faHeartPulse, faLink, type IconDefinition } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import type { LoginLinkIcon } from '../lib/theme.ts';
import { useZoronTheme } from '../lib/store.ts';
import { useExtTranslations } from '../translations.ts';

/** Also drawn beside the icon picker in Studio. */
export const LOGIN_LINK_GLYPHS: Record<LoginLinkIcon, IconDefinition> = {
  link: faLink,
  github: faGithub,
  discord: faDiscord,
  docs: faBook,
  status: faHeartPulse,
  mail: faEnvelope,
};

/**
 * `loginLinks`: a row of chips on every sign in page (core's auth pages slot, before the logo; app.css moves them
 * under it), such as a demo's shared login or a link to the docs. Addresses passed SAFE_URL in normalizeTheme();
 * root relative ones load in place, the rest open in a new tab. Without links an empty marker stays, so app.css can
 * still find core's sign in column and keep its text off a phone's edge.
 */
export default function LoginLinks() {
  const { t } = useExtTranslations();
  const { loginLinks } = useZoronTheme();
  if (loginLinks.length === 0) return <span className='zoron-auth-mark' hidden />;

  return (
    // three or more fill their rows edge to edge, so a wrap never leaves one chip alone under the others
    <nav
      aria-label={t('login.links', {})}
      className='zoron-login-links'
      data-fill={loginLinks.length >= 3 || undefined}
    >
      {loginLinks.map((link, index) => {
        const external = !link.url.startsWith('/');
        return (
          <a
            key={index}
            href={link.url}
            target={external ? '_blank' : undefined}
            rel={external ? 'noopener noreferrer' : undefined}
            className='zoron-login-link'
          >
            <FontAwesomeIcon icon={LOGIN_LINK_GLYPHS[link.icon]} />
            <span>{link.label}</span>
          </a>
        );
      })}
    </nav>
  );
}
