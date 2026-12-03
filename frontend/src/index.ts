import { faGauge, faPalette } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { createElement, lazy, Suspense } from 'react';
import { Extension, type ExtensionContext } from 'shared';
import { AuthBody, AuthFrame, AuthLogo } from './elements/auth/AuthFrame.tsx';
import { ConsoleSwitch } from './elements/console/Console.tsx';
import TerminalButtons from './elements/console/TerminalButtons.tsx';
import { closeTerminal, initTerminal, openTerminal, prepareTerminal } from './elements/console/xterm.ts';
import Greeting from './elements/Greeting.tsx';
import { HomeSwitch } from './elements/home/Home.tsx';
import { ServerHome } from './elements/server/Overview.tsx';
import { ServerStripSwitch } from './elements/server/ServerStrip.tsx';
import Shell from './elements/shell/Shell.tsx';
import { AccountContentContainer, AppIcon, AuthWrapper, ServerContentContainer, Sidebar } from './lib/core.ts';
import { THEME_UPDATE_PERMISSION } from './lib/permissions.ts';
import { AUTH_PREVIEW_PATHS, corePages } from './lib/routes.ts';
import { watchSideScrollers } from './lib/scrollers.ts';
import { bootTheme, currentTheme, listenForPreview, startTheme } from './lib/store.ts';
import { getExtTranslations } from './translations.ts';

// core awaits its startup requests (settings, and icons from panel 1.2.7) before it initialises extensions and
// mounts, its boot spinner in the stock colours meanwhile: the cached theme paints as this module loads instead
bootTheme();

// the sign in previews are the only place that loads these outside core's own lazy auth router
const Login = lazy(() => import('@/pages/auth/Login.tsx'));
const Register = lazy(() => import('@/pages/auth/Register.tsx'));
const ForgotPassword = lazy(() => import('@/pages/auth/ForgotPassword.tsx'));

// Studio (about a third of Zoron's script) is its own chunk, fetched the first time an admin opens it, so the sign in
// page and every other visitor never load it. Core renders both places it shows (its admin routes, the extension's
// configure page among them) inside a Suspense with its spinner; this one keeps the page around it up, painting
// nothing for the moment the chunk takes
const ThemeEditor = lazy(() => import('./pages/ThemeEditor.tsx'));
function Studio() {
  return createElement(Suspense, { fallback: null }, createElement(ThemeEditor));
}

class DevCaloptreyxZoronExtension extends Extension {
  public cardIcon = createElement(FontAwesomeIcon, { icon: faPalette });
  public cardConfigurationPage: React.FC | null = Studio;
  public cardComponent: React.FC | null = null;

  public initialize(ctx: ExtensionContext): void {
    // the look is runtime CSS (lib/store.ts): the cached theme painted as this module loaded and its fetch is on its
    // way; inside the editor's preview frame the editor's drafts replace both
    startTheme();
    listenForPreview();

    // core's tab bars and Zoron's chip rows scroll sideways with a mouse wheel, and a tab bar shows its current tab
    watchSideScrollers();

    // `greeting`: a welcome above the servers list, whichever of core's two list routes is the start page
    ctx.extensionRegistry.pages.dashboard.home
      .enterContainerAll((container) => container.prependComponent(Greeting))
      .enterContainerGrouped((container) => container.prependComponent(Greeting));

    // the sign in pages (elements/auth): core's wrapper in Zoron's layout (the login and OAuth pages named, for their
    // buttons; the registries are compared at render time), its logo with the links and welcome text under it, and its
    // children followed by the links under the form and the footer text. Every slot of core's stays where it was.
    AuthWrapper.addPropsInterceptor((props) => ({
      ...props,
      children: createElement(AuthBody, { children: props.children }),
    }));
    AuthWrapper.addRenderInterceptor((element, props) => {
      const auth = window.extensionContext.extensionRegistry.pages.auth;
      const page =
        props.registry === auth.login.container
          ? 'login'
          : props.registry === auth.oauth.container
            ? 'oauth'
            : undefined;
      return createElement(AuthFrame, { ...props, element, page });
    });
    AppIcon.addRenderInterceptor((element, props) => createElement(AuthLogo, { ...props, element }));

    // `homePage` (on by default): core's two server lists become Zoron's servers page (elements/home); the registries
    // are compared at render time, where core passes the merged ones
    AccountContentContainer.addRenderInterceptor((element, props) => {
      const home = window.extensionContext.extensionRegistry.pages.dashboard.home;
      if (props.registry !== home.containerAll && props.registry !== home.containerGrouped) return element;
      return createElement(HomeSwitch, { ...props, element });
    });

    // `serverStrip` (off by default): a strip with the server's name, state, address, uptime and power above every
    // server page in core's ServerContentContainer but the overview and the console (elements/server/ServerStrip.tsx)
    ServerContentContainer.addRenderInterceptor((element, props) =>
      createElement(ServerStripSwitch, { ...props, element }),
    );

    // `sidebar: 'rail'` (the default) swaps core's sidebar for Zoron's rail and panel; the other layouts keep core's
    Sidebar.addRenderInterceptor((element, props) => createElement(Shell, { ...props, element }));

    // `serverOverview` (on by default): a server opens on Zoron's overview (elements/server) at `/`, and core's console
    // moves to `/terminal`, the next link. One route keeps `/` whichever is on, its name, icon and active matches read
    // the theme when the sidebar renders and its element when it mounts, so Studio's switch needs no reload. Core's
    // console keeps its own `/console/popout`, which `/terminal` does not own, so an egg's custom sidebar order leaves
    // it reachable. The console's subpages (resource history and crashes, panel 1.2.9) light the console's link only.
    // `consolePage` (on by default): wherever the console shows (`/terminal`, or `/` with the overview off), it is
    // Zoron's console page (elements/console), switched when it mounts as well; the popout stays core's.
    ctx.extensionRegistry.routes.addServerRouteInterceptor((routes) => {
      // core also runs the interceptors over partial lists (quick actions, egg configurations): only a sighting counts
      if (routes.some((route) => route.path === '/console/history')) corePages.history = true;
      const index = routes.findIndex((route) => route.path === '/');
      if (index === -1) return;
      const consoleRoute = routes[index];
      const CoreConsole = consoleRoute.element;
      const Console = function ZoronConsole() {
        return createElement(ConsoleSwitch, { Core: CoreConsole });
      };
      const overview = () => currentTheme().serverOverview;
      const consoleName = consoleRoute.name;
      const consoleIcon = consoleRoute.icon;
      const consoleMatches = consoleRoute.activeMatches;
      routes.splice(
        index,
        1,
        {
          ...consoleRoute,
          name: () =>
            overview()
              ? getExtTranslations().t('overview.title', {})
              : typeof consoleName === 'function'
                ? consoleName()
                : (consoleName ?? ''),
          get icon() {
            return overview() ? faGauge : consoleIcon;
          },
          get activeMatches() {
            return overview() ? undefined : consoleMatches;
          },
          element: function ZoronServerHome() {
            return createElement(ServerHome, { Console });
          },
        },
        {
          ...consoleRoute,
          path: '/terminal',
          element: Console,
          filter: () => overview() && (consoleRoute.filter?.() ?? true),
        },
      );
    });

    // every console (Zoron's page, core's, the popout): the theme's terminal colours, font and line height, live, the
    // highlighting of uncoloured warnings and errors, and clear and download buttons in its header
    ctx.extensionRegistry.pages.server.console
      .enterXTerm((xterm) =>
        xterm
          .addInitHandler(initTerminal)
          .addAfterPluginsHandler(prepareTerminal)
          .addAfterOpenHandler(openTerminal)
          .addOnUnmountHandler(closeTerminal),
      )
      .enterTerminalHeaderRightComponents((header) => header.appendComponent(TerminalButtons));

    // auth routes redirect signed in users, so the editor previews core's real sign in pages here instead
    ctx.extensionRegistry.routes.addGlobalRoute({
      path: AUTH_PREVIEW_PATHS.login,
      element: () => createElement(Login),
    });
    ctx.extensionRegistry.routes.addGlobalRoute({
      path: AUTH_PREVIEW_PATHS.register,
      element: () => createElement(Register),
    });
    ctx.extensionRegistry.routes.addGlobalRoute({
      path: AUTH_PREVIEW_PATHS.forgot,
      element: () => createElement(ForgotPassword),
    });

    // the backend's `zoron-theme` admin permission group (backend/src/permissions.rs) in core's role editor
    ctx.extensionRegistry.enterPermissionIcons((icons) =>
      icons.addAdminPermissionIcon('zoron-theme', createElement(FontAwesomeIcon, { icon: faPalette })),
    );
    ctx.extensionRegistry.routes.addAdminRoute({
      name: () => getExtTranslations().t('nav.editor', {}),
      icon: faPalette,
      path: '/zoron',
      category: 'system',
      // core shows it to roles holding either; saving needs settings.update or zoron-theme.update (lib/permissions.ts)
      permission: ['settings.read', THEME_UPDATE_PERMISSION],
      element: Studio,
      exact: true,
    });
  }
}

export default new DevCaloptreyxZoronExtension();
