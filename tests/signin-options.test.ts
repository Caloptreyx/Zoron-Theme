import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { loginImageOf, loginPlan } from '../frontend/src/elements/auth/auth.ts';
import {
  DEFAULT_THEME,
  MAX_LOGIN_FOOTER,
  MAX_LOGIN_SUBTITLE,
  MAX_LOGIN_TITLE,
  normalizeTheme,
  type ZoronTheme,
} from '../frontend/src/lib/theme.ts';

const LINK = { label: 'Docs', url: 'https://docs.example.com', icon: 'docs' } as const;
const theme = (patch: Partial<ZoronTheme>): ZoronTheme => ({ ...DEFAULT_THEME, ...patch });

describe('sign in fields in normalizeTheme', () => {
  test('a theme saved before them gets the look it had', () => {
    const old = normalizeTheme({ accent: '#336699', loginLinks: [LINK] });
    assert.equal(old.loginLayout, 'centred');
    assert.equal(old.loginLogoSize, 'medium');
    assert.equal(old.loginLogoPlace, 'form');
    assert.equal(old.loginLinksPlace, 'logo');
    assert.equal(old.loginButtons, 'theme');
    assert.equal(old.loginImage, '');
    assert.equal(old.loginTitle, '');
    assert.equal(old.loginFooter, '');
  });

  test('choices outside the lists fall back', () => {
    const t = normalizeTheme({ loginLayout: 'grid', loginLogoSize: 'huge', loginLinksPlace: 'left', loginButtons: 1 });
    assert.equal(t.loginLayout, 'centred');
    assert.equal(t.loginLogoSize, 'medium');
    assert.equal(t.loginLinksPlace, 'logo');
    assert.equal(t.loginButtons, 'theme');
  });

  test('images must be safe addresses; empty clears', () => {
    assert.equal(normalizeTheme({ loginImage: '/img/a.jpg' }).loginImage, '/img/a.jpg');
    assert.equal(normalizeTheme({ loginImage: "https://x.test/a.jpg');x" }).loginImage, '');
    assert.equal(normalizeTheme({ loginImageLight: 'javascript:alert(1)' }).loginImageLight, '');
    assert.equal(normalizeTheme({ loginImage: '' }).loginImage, '');
  });

  test('the dim is clamped to 0..95', () => {
    assert.equal(normalizeTheme({ loginDim: -4 }).loginDim, 0);
    assert.equal(normalizeTheme({ loginDim: 400 }).loginDim, 95);
    assert.equal(normalizeTheme({ loginDim: 'dark' }).loginDim, DEFAULT_THEME.loginDim);
  });

  test('texts are plain, one line, trimmed and cut by code points', () => {
    const t = normalizeTheme({
      loginTitle: `  Welcome\nhome\u0007 `,
      loginSubtitle: '🙂'.repeat(MAX_LOGIN_SUBTITLE + 5),
      loginFooter: 'x'.repeat(MAX_LOGIN_FOOTER + 1),
    });
    assert.equal(t.loginTitle, 'Welcomehome');
    assert.equal([...t.loginSubtitle].length, MAX_LOGIN_SUBTITLE);
    assert.ok(t.loginSubtitle.endsWith('🙂'));
    assert.equal(t.loginFooter.length, MAX_LOGIN_FOOTER);
    assert.equal(normalizeTheme({ loginTitle: 'y'.repeat(99) }).loginTitle.length, MAX_LOGIN_TITLE);
    assert.equal(normalizeTheme({ loginTitle: 42 }).loginTitle, '');
  });
});

describe('loginImageOf', () => {
  test('light mode takes the light image when set, else the main one', () => {
    assert.equal(loginImageOf({ loginImage: '/dark.jpg', loginImageLight: '/light.jpg' }, true), '/light.jpg');
    assert.equal(loginImageOf({ loginImage: '/dark.jpg', loginImageLight: '/light.jpg' }, false), '/dark.jpg');
    assert.equal(loginImageOf({ loginImage: '/dark.jpg', loginImageLight: '' }, true), '/dark.jpg');
    assert.equal(loginImageOf({ loginImage: '', loginImageLight: '/light.jpg' }, false), '');
  });
});

describe('loginPlan', () => {
  test("the default look is core's page, centred with no image or extras, led by the panel's name", () => {
    assert.deepEqual(loginPlan(DEFAULT_THEME, false), {
      layout: 'centred',
      image: '',
      links: null,
      welcome: null,
      corner: false,
      heading: 'logo',
    });
    assert.equal(loginPlan(theme({ loginLinks: [LINK] }), false).links, 'logo');
  });

  test('the image layout without an image for the scheme is a card', () => {
    assert.equal(loginPlan(theme({ loginLayout: 'image' }), false).layout, 'card');
    // only a light image: dark mode has none
    const lightOnly = theme({ loginLayout: 'image', loginImageLight: '/light.jpg' });
    assert.equal(loginPlan(lightOnly, false).layout, 'card');
    assert.deepEqual(
      [loginPlan(lightOnly, true).layout, loginPlan(lightOnly, true).image],
      ['image', '/light.jpg'],
    );
  });

  test('only the split and image layouts show the image', () => {
    const t = theme({ loginImage: '/a.jpg' });
    assert.equal(loginPlan({ ...t, loginLayout: 'centred' }, false).image, '');
    assert.equal(loginPlan({ ...t, loginLayout: 'card' }, false).image, '');
    assert.equal(loginPlan({ ...t, loginLayout: 'split' }, false).image, '/a.jpg');
    // split keeps its panel without an image: it shows the backdrop
    assert.equal(loginPlan(theme({ loginLayout: 'split' }), false).layout, 'split');
  });

  test('split moves the links under the logo and the top bar links into its panel', () => {
    const split = theme({ loginLayout: 'split', loginLinks: [LINK] });
    assert.equal(loginPlan({ ...split, loginLinksPlace: 'logo' }, false).links, 'panel');
    assert.equal(loginPlan({ ...split, loginLinksPlace: 'top' }, false).links, 'panel-top');
    assert.equal(loginPlan({ ...split, loginLinksPlace: 'form' }, false).links, 'form');
    assert.equal(loginPlan(theme({ loginLinks: [LINK], loginLinksPlace: 'top' }), false).links, 'top');
  });

  test('welcome text shows above the form, or in the split panel', () => {
    assert.equal(loginPlan(theme({ loginSubtitle: 'Hi' }), false).welcome, 'column');
    assert.equal(loginPlan(theme({ loginTitle: 'Hi', loginLayout: 'split' }), false).welcome, 'panel');
    assert.equal(loginPlan(theme({ loginFooter: 'Help' }), false).welcome, null);
  });

  test('the corner logo', () => {
    assert.equal(loginPlan(theme({ loginLogoPlace: 'corner' }), false).corner, true);
  });

  test("the panel's name leads: beside the logo, or as its own line while the logo sits in the corner", () => {
    assert.equal(loginPlan(theme({ loginLogoPlace: 'corner', loginHeading: 'core' }), false).heading, 'core');
    for (const loginLayout of ['centred', 'card', 'split', 'image'] as const) {
      const name = theme({ loginHeading: 'name', loginLayout, loginImage: '/a.jpg' });
      assert.equal(loginPlan(name, false).heading, 'logo');
      assert.equal(loginPlan({ ...name, loginLogoPlace: 'corner' }, false).heading, 'line');
    }
  });
});
