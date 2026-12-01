/**
 * Core's server pages that only newer panels have, as the server route interceptor (index.ts) found them, so Zoron
 * links to one only where it exists: `history` is the resource history at `/console/history` (panel 1.2.9).
 */
export const corePages = { history: false };

/**
 * Studio's previews of core's sign in pages (global routes, index.ts): core's auth routes redirect signed in users,
 * and the admin previewing is signed in.
 */
export const AUTH_PREVIEW_PATHS = {
  login: '/zoron-preview/login',
  register: '/zoron-preview/register',
  forgot: '/zoron-preview/forgot-password',
} as const;
