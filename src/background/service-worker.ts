import { loadSettings } from '../shared/storage';
import type { CaptureVisibleTabResponse, RuntimeMessage } from '../shared/types';
import {
  handleActionClick,
  updateTabBadge,
  type ActionHandlerDeps,
} from './action-handler';

const actionDeps: ActionHandlerDeps = {
  loadSettings: () => loadSettings(),
  getDefaultActionTitle: () =>
    chrome.i18n?.getMessage('actionTitle') || 'UIPin 界标',
  sendMessageToTab: (tabId, message) => chrome.tabs.sendMessage(tabId, message),
  executeScript: (details) => chrome.scripting.executeScript(details),
  setBadgeText: (details) => chrome.action.setBadgeText(details),
  setBadgeBackgroundColor: (details) => chrome.action.setBadgeBackgroundColor(details),
  setTitle: (details) => chrome.action.setTitle(details),
  setPopup: (details) => chrome.action.setPopup(details),
  openPopup:
    typeof chrome.action.openPopup === 'function'
      ? (options) => chrome.action.openPopup(options)
      : undefined,
  warn: (message, err) => console.warn(message, err),
};

chrome.action.onClicked.addListener(async (tab) => {
  await handleActionClick(tab, actionDeps);
});

chrome.runtime.onMessage.addListener((message: RuntimeMessage, sender, sendResponse) => {
  if (message.type === 'SET_BADGE') {
    const tabId = sender.tab?.id;
    if (tabId) {
      void updateTabBadge(
        actionDeps,
        tabId,
        message.active,
        message.count,
        message.uiLanguage
      );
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
