import { describe, expect, it } from 'vitest';
import { appShell } from '../../app/lib/appShell';

const store = {
  name: ' متجري ',
  logo: 'https://cdn.example.com/logo.png',
  icon: '',
  url: 'https://example.com/my-store?utm=x#top',
};

const manifestOf = (href?: string) =>
  JSON.parse(decodeURIComponent(href!.replace('data:application/manifest+json,', '')));

describe('appShell', () => {
  it('gives the name and icon even when the app mode is off, and no manifest', () => {
    expect(appShell(store, {})).toEqual({
      name: 'متجري',
      icon: 'https://cdn.example.com/logo.png',
      standalone: false,
    });
  });

  it("prefers the store's own icon to its logo", () => {
    expect(appShell({ ...store, icon: 'https://cdn.example.com/icon.png' }, {}).icon).toBe(
      'https://cdn.example.com/icon.png'
    );
  });

  it('opens full screen from the store address when home_screen_app is on', () => {
    const shell = appShell(store, { home_screen_app: true }, { lang: 'ar', dir: 'rtl' });
    expect(shell.standalone).toBe(true);
    expect(manifestOf(shell.manifest)).toEqual({
      name: 'متجري',
      short_name: 'متجري',
      start_url: 'https://example.com/my-store/',
      scope: 'https://example.com/my-store/',
      id: 'https://example.com/my-store/',
      display: 'standalone',
      lang: 'ar',
      dir: 'rtl',
      icons: [{ src: 'https://cdn.example.com/logo.png', sizes: 'any', purpose: 'any' }],
    });
  });

  it('only takes the setting when it is really on', () => {
    expect(appShell(store, { home_screen_app: 'true' }).standalone).toBe(false);
  });

  it('writes no manifest without a usable store address', () => {
    expect(appShell({ ...store, url: 'not a url' }, { home_screen_app: true }).manifest).toBeUndefined();
    expect(appShell({ ...store, url: 'javascript:alert(1)' }, { home_screen_app: true }).manifest).toBeUndefined();
  });

  it('copes with an empty store', () => {
    expect(appShell(undefined, undefined)).toEqual({ name: undefined, icon: undefined, standalone: false });
  });
});
