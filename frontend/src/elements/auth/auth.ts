import type { LoginLayout, ZoronTheme } from '../../lib/theme.ts';

type LoginFields = Pick<
  ZoronTheme,
  | 'loginLayout'
  | 'loginImage'
  | 'loginImageLight'
  | 'loginLogoPlace'
  | 'loginHeading'
  | 'loginTitle'
  | 'loginSubtitle'
  | 'loginLinks'
  | 'loginLinksPlace'
>;

/** The sign in image for the scheme on screen: the light mode one in light mode when set, else the main one. */
export const loginImageOf = (theme: Pick<ZoronTheme, 'loginImage' | 'loginImageLight'>, light: boolean): string =>
  (light && theme.loginImageLight) || theme.loginImage;

/**
 * Where the link chips sit on a wide screen: under the logo, in the bar along the page's top, under the form, or in
 * the split layout's brand panel (at its foot, or its top for 'top'); null without links.
 */
export type LoginLinksSpot = 'logo' | 'top' | 'form' | 'panel' | 'panel-top' | null;

/** How a sign in page is drawn, from the theme and the scheme on screen. */
export interface LoginPlan {
  /** The layout drawn: 'image' without an image is 'card' (the form in a card on the backdrop). */
  layout: LoginLayout;
  /** The image behind the page ('image') or in the brand panel ('split'); '' for none. */
  image: string;
  links: LoginLinksSpot;
  /** Where the welcome text shows on a wide screen: above the form, in the split layout's panel, or nowhere. */
  welcome: 'column' | 'panel' | null;
  /** The logo in the page's top left corner rather than above the form. */
  corner: boolean;
  /**
   * The page's heading: 'core', core's step title leads. With `loginHeading: 'name'` the panel's name leads and the
   * step title is a label: 'logo' enlarges the name core's AppIcon shows beside the logo (a banner leads as it is),
   * 'line' is Zoron's own line atop the column while the logo sits in the corner.
   */
  heading: 'core' | 'logo' | 'line';
}

/**
 * The sign in pages' plan (elements/auth/AuthFrame.tsx). Phones (under 48rem) have no brand panel: what the plan puts
 * there also renders where it would be without the panel (the welcome text above the form, the links under the logo
 * or in the top bar), hidden from 48rem by CSS.
 */
export function loginPlan(theme: LoginFields, light: boolean): LoginPlan {
  const image = loginImageOf(theme, light);
  const layout: LoginLayout = theme.loginLayout === 'image' && !image ? 'card' : theme.loginLayout;
  const split = layout === 'split';
  const links: LoginLinksSpot =
    theme.loginLinks.length === 0
      ? null
      : split && theme.loginLinksPlace === 'logo'
        ? 'panel'
        : split && theme.loginLinksPlace === 'top'
          ? 'panel-top'
          : theme.loginLinksPlace;
  return {
    layout,
    image: layout === 'image' || split ? image : '',
    links,
    welcome: theme.loginTitle || theme.loginSubtitle ? (split ? 'panel' : 'column') : null,
    corner: theme.loginLogoPlace === 'corner',
    heading: theme.loginHeading === 'core' ? 'core' : theme.loginLogoPlace === 'corner' ? 'line' : 'logo',
  };
}
