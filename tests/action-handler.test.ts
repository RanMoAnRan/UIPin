import { describe, it, expect, vi } from 'vitest';
import {
  handleActionClick,
  type ActionHandlerDeps,
} from '../src/background/action-handler';

function createDeps(overrides: Partial<ActionHandlerDeps> = {}): ActionHandlerDeps {
  return {
    loadSettings: vi.fn(async () => ({ uiLanguage: 'zh' as const, theme: 'dark' as const })),
    getDefaultActionTitle: vi.fn(() => '开启 / 关闭 UIPin 界标 (Alt+Shift+A)'),
    sendMessageToTab: vi.fn(async (_tabId, msg) => {
      if (msg.type === 'PING_ANNOTATOR') return undefined;
      if (msg.type === 'TOGGLE_ANNOTATOR') return { active: true, count: 0, uiLanguage: 'zh' };
      return undefined;
    }),
    executeScript: vi.fn(async () => []),
    setBadgeText: vi.fn(async () => undefined),
    setBadgeBackgroundColor: vi.fn(async () => undefined),
    setTitle: vi.fn(async () => undefined),
    setPopup: vi.fn(async () => undefined),
    openPopup: vi.fn(async () => undefined),
    warn: vi.fn(),
    ...overrides,
  };
}

describe('handleActionClick', () => {
  it('injects scripts, toggles annotator, updates badge, and restores title on regular pages', async () => {
    const deps = createDeps();
    const result = await handleActionClick(
      { id: 10, windowId: 1, url: 'https://example.com' },
      deps
    );

    expect(result).toBe('toggled');
    expect(deps.executeScript).toHaveBeenCalledTimes(2);
    expect(deps.setBadgeText).toHaveBeenCalledWith({ tabId: 10, text: '开' });
    expect(deps.setBadgeBackgroundColor).toHaveBeenCalledWith({ tabId: 10, color: '#2563EB' });
    expect(deps.setTitle).toHaveBeenCalledWith({
      tabId: 10,
      title: '开启 / 关闭 UIPin 界标 (Alt+Shift+A)',
    });
    expect(deps.setPopup).not.toHaveBeenCalled();
  });

  it('shows popup and warning badge immediately on known newtab URL without attempting injection', async () => {
    const deps = createDeps();
    const result = await handleActionClick(
      { id: 12, windowId: 2, url: 'edge://newtab/' },
      deps
    );

    expect(result).toBe('restricted');
    expect(deps.executeScript).not.toHaveBeenCalled();
    expect(deps.setBadgeText).toHaveBeenCalledWith({ tabId: 12, text: '!' });
    expect(deps.setBadgeBackgroundColor).toHaveBeenCalledWith({ tabId: 12, color: '#D97706' });
    expect(deps.setTitle).toHaveBeenCalledWith(
      expect.objectContaining({ tabId: 12, title: expect.stringContaining('新标签页') })
    );
    expect(deps.setPopup).toHaveBeenCalledWith({
      tabId: 12,
      popup: 'unsupported.html?reason=newtab&lang=zh&theme=dark&tabId=12',
    });
    expect(deps.openPopup).toHaveBeenCalledWith({ windowId: 2 });
  });

  it('classifies injection failure when tab.url is undefined (e.g. chrome://newtab without tabs permission)', async () => {
    const deps = createDeps({
      loadSettings: vi.fn(async () => ({ uiLanguage: 'en' as const, theme: 'light' as const })),
      executeScript: vi.fn(async () => {
        throw new Error('Cannot access a chrome:// URL');
      }),
    });

    const result = await handleActionClick({ id: 25, windowId: 3 }, deps);

    expect(result).toBe('restricted');
    expect(deps.warn).toHaveBeenCalledTimes(1);
    expect(deps.setBadgeText).toHaveBeenCalledWith({ tabId: 25, text: '!' });
    expect(deps.setPopup).toHaveBeenCalledWith({
      tabId: 25,
      popup: 'unsupported.html?reason=browser_internal&lang=en&theme=light&tabId=25',
    });
    expect(deps.openPopup).toHaveBeenCalledWith({ windowId: 3 });
  });

  it('attempts injection on file:// pages and shows file_url guidance only if blocked', async () => {
    const allowedDeps = createDeps();
    const allowedRes = await handleActionClick(
      { id: 30, windowId: 1, url: 'file:///Users/demo/index.html' },
      allowedDeps
    );
    expect(allowedRes).toBe('toggled');
    expect(allowedDeps.executeScript).toHaveBeenCalledTimes(2);

    const blockedDeps = createDeps({
      executeScript: vi.fn(async () => {
        throw new Error('Cannot access contents of url "file:///Users/demo/index.html"');
      }),
    });
    const blockedRes = await handleActionClick(
      { id: 31, windowId: 1, url: 'file:///Users/demo/index.html' },
      blockedDeps
    );
    expect(blockedRes).toBe('restricted');
    expect(blockedDeps.setPopup).toHaveBeenCalledWith({
      tabId: 31,
      popup: 'unsupported.html?reason=file_url&lang=zh&theme=dark&tabId=31',
    });
  });

  it('gracefully falls back to badge + tooltip + per-tab popup when openPopup throws', async () => {
    const deps = createDeps({
      openPopup: vi.fn(async () => {
        throw new Error('openPopup failed');
      }),
    });

    const result = await handleActionClick(
      { id: 44, windowId: 5, url: 'chrome://newtab/' },
      deps
    );

    expect(result).toBe('restricted');
    expect(deps.setBadgeText).toHaveBeenCalledWith({ tabId: 44, text: '!' });
    expect(deps.setPopup).toHaveBeenCalledWith({
      tabId: 44,
      popup: 'unsupported.html?reason=newtab&lang=zh&theme=dark&tabId=44',
    });
  });
});
