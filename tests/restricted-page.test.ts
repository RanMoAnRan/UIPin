import { describe, it, expect } from 'vitest';
import {
  buildUnsupportedPopupUrl,
  classifyRestrictedPage,
  getRestrictedPageCopy,
  isKnownRestrictedUrl,
  parseUnsupportedPopupParams,
  type RestrictedPageReason,
} from '../src/background/restricted-page';

describe('restricted-page', () => {
  it('identifies known restricted browser URLs without pre-blocking file:// or normal pages', () => {
    expect(isKnownRestrictedUrl('chrome://newtab/')).toBe('newtab');
    expect(isKnownRestrictedUrl('edge://newtab/')).toBe('newtab');
    expect(isKnownRestrictedUrl('about:blank')).toBe('newtab');
    expect(isKnownRestrictedUrl('about:newtab')).toBe('newtab');

    expect(isKnownRestrictedUrl('chrome://extensions/')).toBe('browser_internal');
    expect(isKnownRestrictedUrl('edge://settings/')).toBe('browser_internal');
    expect(isKnownRestrictedUrl('chrome-extension://abcdef/popup.html')).toBe('browser_internal');
    expect(isKnownRestrictedUrl('devtools://devtools/bundled/inspector.html')).toBe(
      'browser_internal'
    );
    expect(isKnownRestrictedUrl('view-source:https://example.com')).toBe('browser_internal');

    expect(isKnownRestrictedUrl('https://chromewebstore.google.com/detail/test/abc')).toBe(
      'webstore'
    );
    expect(isKnownRestrictedUrl('https://microsoftedge.microsoft.com/addons/detail/abc')).toBe(
      'webstore'
    );

    expect(isKnownRestrictedUrl('https://example.com')).toBeNull();
    expect(isKnownRestrictedUrl('http://localhost:5173')).toBeNull();
    expect(isKnownRestrictedUrl('file:///Users/demo/test.html')).toBeNull();
    expect(isKnownRestrictedUrl(undefined)).toBeNull();
  });

  it('classifies restricted reasons from error messages when tab.url is unavailable', () => {
    expect(classifyRestrictedPage(undefined, 'Cannot access a chrome:// URL')).toBe(
      'browser_internal'
    );
    expect(classifyRestrictedPage(undefined, 'Cannot access a edge:// URL')).toBe(
      'browser_internal'
    );
    expect(
      classifyRestrictedPage(undefined, 'Cannot access contents of url "chrome://newtab/"')
    ).toBe('newtab');
    expect(
      classifyRestrictedPage(undefined, 'Cannot access contents of url "edge://newtab/"')
    ).toBe('newtab');
    expect(classifyRestrictedPage(undefined, 'The extensions gallery cannot be scripted.')).toBe(
      'webstore'
    );
    expect(
      classifyRestrictedPage(undefined, 'Cannot access contents of url "file:///tmp/a.html"')
    ).toBe('file_url');
    expect(
      classifyRestrictedPage('file:///tmp/a.html', 'Cannot access contents of the page')
    ).toBe('file_url');
    expect(classifyRestrictedPage(undefined, 'Cannot access contents of the page')).toBe(
      'restricted'
    );
  });

  it('provides localized copy in both Chinese and English for every reason', () => {
    const reasons: RestrictedPageReason[] = [
      'newtab',
      'browser_internal',
      'webstore',
      'file_url',
      'restricted',
    ];

    for (const reason of reasons) {
      const zh = getRestrictedPageCopy(reason, 'zh');
      const en = getRestrictedPageCopy(reason, 'en');
      expect(zh.heading.length).toBeGreaterThan(0);
      expect(zh.description.length).toBeGreaterThan(0);
      expect(zh.badgeTitle.length).toBeGreaterThan(0);
      expect(zh.closeBtn.length).toBeGreaterThan(0);
      expect(en.heading.length).toBeGreaterThan(0);
      expect(en.description.length).toBeGreaterThan(0);
      expect(en.badgeTitle.length).toBeGreaterThan(0);
      expect(en.closeBtn.length).toBeGreaterThan(0);
    }

    expect(getRestrictedPageCopy('browser_internal', 'zh').description).toContain('普通网页');
    expect(getRestrictedPageCopy('restricted', 'zh').description).toContain('普通网页');
  });

  it('round-trips unsupported popup URL params and falls back safely on invalid input', () => {
    const url = buildUnsupportedPopupUrl({
      tabId: 42,
      reason: 'newtab',
      lang: 'en',
      theme: 'light',
    });
    expect(url.startsWith('unsupported.html?')).toBe(true);

    const parsed = parseUnsupportedPopupParams(url.slice('unsupported.html'.length));
    expect(parsed).toEqual({
      tabId: 42,
      reason: 'newtab',
      lang: 'en',
      theme: 'light',
    });

    expect(parseUnsupportedPopupParams('?reason=bogus&lang=jp&theme=neon&tabId=abc')).toEqual({
      tabId: undefined,
      reason: 'restricted',
      lang: 'zh',
      theme: 'dark',
    });
  });
});
