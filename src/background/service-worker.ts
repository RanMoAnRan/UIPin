import type { CaptureVisibleTabResponse, RuntimeMessage, UiLanguage } from '../shared/types';

async function updateTabBadge(
  tabId: number,
  active: boolean,
  count?: number,
  uiLanguage: UiLanguage = 'zh'
): Promise<void> {
  try {
    if (!active) {
      await chrome.action.setBadgeText({ tabId, text: '' });
      return;
    }
    const idleText = uiLanguage === 'en' ? 'ON' : '开';
    const text = typeof count === 'number' && count > 0 ? String(count) : idleText;
    await chrome.action.setBadgeText({ tabId, text });
    await chrome.action.setBadgeBackgroundColor({ tabId, color: '#2563EB' });
  } catch {
    // Tab may have been closed
  }
}

async function isInjected(tabId: number): Promise<boolean> {
  try {
    const res = (await chrome.tabs.sendMessage(tabId, {
      type: 'PING_ANNOTATOR',
    } satisfies RuntimeMessage)) as { ok?: boolean } | undefined;
    return Boolean(res?.ok);
  } catch {
    return false;
  }
}

chrome.action.onClicked.addListener(async (tab) => {
  if (!tab.id) return;
  const tabId = tab.id;

  try {
    const alreadyInjected = await isInjected(tabId);

    if (!alreadyInjected) {
      await chrome.scripting.executeScript({
        target: { tabId },
        files: ['main-world-bridge.js'],
        world: 'MAIN',
      });
      await chrome.scripting.executeScript({
        target: { tabId },
        files: ['content.js'],
        world: 'ISOLATED',
      });
    }

    const toggleRes = (await chrome.tabs.sendMessage(tabId, {
      type: 'TOGGLE_ANNOTATOR',
    } satisfies RuntimeMessage)) as
      | { active?: boolean; count?: number; uiLanguage?: UiLanguage }
      | undefined;

    await updateTabBadge(tabId, Boolean(toggleRes?.active), toggleRes?.count, toggleRes?.uiLanguage);
  } catch (err) {
    // Restricted pages (chrome://, chromewebstore, etc.) cannot be scripted
    console.warn('[UIPin 界标] 无法在当前页面注入脚本:', err);
  }
});

chrome.runtime.onMessage.addListener((message: RuntimeMessage, sender, sendResponse) => {
  if (message.type === 'SET_BADGE') {
    const tabId = sender.tab?.id;
    if (tabId) {
      void updateTabBadge(tabId, message.active, message.count, message.uiLanguage);
    }
    sendResponse({ ok: true });
    return false;
  }

  if (message.type === 'CAPTURE_VISIBLE_TAB') {
    (async () => {
      try {
        const windowId = sender.tab?.windowId;
        if (typeof windowId !== 'number') {
          sendResponse({ ok: false, error: '无法定位当前窗口' } satisfies CaptureVisibleTabResponse);
          return;
        }
        const dataUrl = await chrome.tabs.captureVisibleTab(windowId, { format: 'png' });
        sendResponse({ ok: true, dataUrl } satisfies CaptureVisibleTabResponse);
      } catch (err) {
        sendResponse({
          ok: false,
          error: err instanceof Error ? err.message : '截屏失败',
        } satisfies CaptureVisibleTabResponse);
      }
    })();
    return true;
  }

  return false;
});
