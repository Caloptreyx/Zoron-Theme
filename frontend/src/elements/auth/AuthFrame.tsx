import { useComputedColorScheme } from '@mantine/core';
import {
  type ComponentProps,
  createContext,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
  useContext,
} from 'react';
import { AppIcon, type AuthWrapper, useGlobalStore } from '../../lib/core.ts';
import { useZoronTheme } from '../../lib/store.ts';
import LoginLinks from '../LoginLinks.tsx';
import { type LoginPlan, loginPlan } from './auth.ts';

/**
 * The sign in pages (core's `AuthWrapper`, every auth page and Studio's previews of them). Three hooks on core's
 * hookable components, each a component here so it reads the theme (Studio's drafts too):
 * - `AuthFrame` around the wrapper's element (a render interceptor): the layout, its image, brand panel and top bar.
 * - `AuthLogo` around core's `AppIcon` inside it (a render interceptor; every other AppIcon passes through): the logo
 *   with what sits under it (the links under the logo, the welcome text), so other extensions' slots above the logo
 *   keep their place.
 * - `AuthBody` around the page's children (a props interceptor): the links under the form and the footer text.
 */

/** The page's plan, for the logo and the body inside core's wrapper; null outside the sign in pages. */
const LoginPlanContext = createContext<LoginPlan | null>(null);

/**
 * Core's page in a frame for the theme's layout (core's wrapper props pass through unused). `page` names the sign in
 * and OAuth pages, for their buttons.
 */
export function AuthFrame({
  element,
  page,
}: ComponentProps<typeof AuthWrapper> & { element: ReactElement; page: 'login' | 'oauth' | undefined }) {
  const theme = useZoronTheme();
  // read in render, not in an effect, so a light mode visitor never sees the dark image first
  const light = useComputedColorScheme('dark', { getInitialValueInEffect: false }) === 'light';
  const plan = loginPlan(theme, light);
  const split = plan.layout === 'split';
  const top = plan.corner || plan.links === 'top' || plan.links === 'panel-top';

  return (
    <LoginPlanContext.Provider value={plan}>
      <div
        className='zoron-auth'
        data-layout={plan.layout}
        data-page={page}
        data-logo={theme.loginLogoSize}
        data-buttons={theme.loginButtons}
        data-heading={plan.heading}
        style={{ '--zoron-login-dim': `${theme.loginDim}%` } as CSSProperties}
      >
        {plan.layout === 'image' && <LoginImage src={plan.image} />}
        {top && (
          <div className='zoron-auth-top' data-narrow={(!plan.corner && plan.links === 'panel-top') || undefined}>
            {plan.corner && (
              // core's logo, without the column's extras
              <LoginPlanContext.Provider value={null}>
                <div className='zoron-auth-corner'>
                  <AppIcon />
                </div>
              </LoginPlanContext.Provider>
            )}
            {plan.links === 'top' && <LoginLinks place='top' />}
            {plan.links === 'panel-top' && <LoginLinks place='top' narrow />}
          </div>
        )}
        <div className='zoron-auth-main'>{element}</div>
        {split && (
          <aside className='zoron-auth-brand'>
            {plan.image && <LoginImage src={plan.image} />}
            {plan.links === 'panel-top' && <LoginLinks place='top' />}
            {(plan.welcome || plan.links === 'panel') && (
              <div className='zoron-auth-brand-text'>
                {plan.welcome && <LoginWelcome />}
                {plan.links === 'panel' && <LoginLinks place='panel' />}
              </div>
            )}
          </aside>
        )}
      </div>
    </LoginPlanContext.Provider>
  );
}

/**
 * The sign in image under a veil of the page colour (`loginDim`). It fills a layer of its own, so it moves no layout as
 * it loads; the backdrop shows until then.
 */
const LoginImage = ({ src }: { src: string }) => (
  <div className='zoron-auth-image'>
    <img src={src} alt='' decoding='async' />
  </div>
);

/** `loginTitle` and `loginSubtitle`, plain text. */
function LoginWelcome({ narrow = false }: { narrow?: boolean }) {
  const { loginTitle, loginSubtitle } = useZoronTheme();
  return (
    <div className={narrow ? 'zoron-auth-welcome zoron-auth-narrow' : 'zoron-auth-welcome'}>
      {loginTitle && <h2 className='zoron-auth-title'>{loginTitle}</h2>}
      {loginSubtitle && <p className='zoron-auth-subtitle'>{loginSubtitle}</p>}
    </div>
  );
}

/**
 * `loginHeading: 'name'` with the logo in the corner: the panel's name (core's settings, as AppIcon shows it) leads the
 * column; the corner then shows the logo without it.
 */
function LoginName() {
  const name = useGlobalStore((state) => state.settings.app.name);
  return <h1 className='zoron-auth-name'>{name}</h1>;
}

/**
 * Core's AppIcon: on a sign in page (inside `AuthFrame`'s plan), the logo (unless it sits in the corner, where the
 * panel's name may take its place), the links under it and the welcome text, in a `display: contents` marker that also
 * names core's column for app.css; anywhere else core's element as it is.
 */
export function AuthLogo({ element }: ComponentProps<typeof AppIcon> & { element: ReactElement }) {
  const plan = useContext(LoginPlanContext);
  if (!plan) return element;
  return (
    <div className='zoron-auth-logo'>
      {plan.corner ? plan.heading === 'line' && <LoginName /> : element}
      {(plan.links === 'logo' || plan.links === 'panel') && <LoginLinks place='logo' narrow={plan.links === 'panel'} />}
      {plan.welcome && <LoginWelcome narrow={plan.welcome === 'panel'} />}
    </div>
  );
}

/** The page's own content, then the links under the form and `loginFooter`. */
export function AuthBody({ children }: { children: ReactNode }) {
  const plan = useContext(LoginPlanContext);
  const { loginFooter } = useZoronTheme();
  if (!plan) return children;
  return (
    <>
      {children}
      {plan.links === 'form' && <LoginLinks place='form' />}
      {loginFooter && <p className='zoron-auth-footer'>{loginFooter}</p>}
    </>
  );
}
