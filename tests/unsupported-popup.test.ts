import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { initUnsupportedPopup } from '../src/popup/unsupported';

describe('unsupported popup UI', () => {
  const originalChrome = (globalThis as { chrome?: unknown }).chrome;

  beforeEach(() => {
    document.documentElement.className = '';
    document.documentElement.lang = '';
    document.body.innerHTML = `
      <span id="brand-name"></span>
      <span id="status-badge"></span>
      <h1 id="heading"></h1>
      <p id="description"></p>
      <button id="close-btn" type="button"></button>
    `;
  });

  afterEach(() => {
    (globalThis as { chrome?: unknown }).chrome = originalChrome;
    vi.restoreAllMocks();
  });

  it('renders localized copy, applies light theme, clears temporary popup override, and closes on click', () => {
    const setPopup = vi.fn(async () => undefined);
    (globalThis as { chrome?: unknown }).chrome = {
      action: { setPopup },
    };
    const closeSpy = vi.spyOn(window, 'close').mockImplementation(() => undefined);

    initUnsupportedPopup('?reason=newtab&lang=en&theme=light&tabId=99');

    expect(document.documentElement.classList.contains('theme-light')).toBe(true);
    expect(document.documentElement.lang).toBe('en');
    expect(document.getElementById('brand-name')?.textContent).toBe('UIPin');
    expect(document.getElementById('status-badge')?.textContent).toBe('Unavailable');
    expect(document.getElementById('heading')?.textContent).toContain('New Tab');
    expect(setPopup).toHaveBeenCalledWith({ tabId: 99, popup: '' });

    (document.getElementById('close-btn') as HTMLButtonElement).click();
    expect(closeSpy).toHaveBeenCalledTimes(1);
  });

  it('renders Chinese dark theme copy by default', () => {
    initUnsupportedPopup('?reason=browser_internal&lang=zh&theme=dark');

    expect(document.documentElement.classList.contains('theme-light')).toBe(false);
    expect(document.documentElement.lang).toBe('zh-CN');
    expect(document.getElementById('brand-name')?.textContent).toBe('UIPin 界标');
    expect(document.getElementById('status-badge')?.textContent).toBe('暂不支持');
    expect(document.getElementById('description')?.textContent).toContain('普通网页');
  });
});
