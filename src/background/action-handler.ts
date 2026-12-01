import type { ExtensionSettings, RuntimeMessage, UiLanguage } from '../shared/types';
import {
  buildUnsupportedPopupUrl,
  classifyRestrictedPage,
  getRestrictedPageCopy,
  isKnownRestrictedUrl,
  type RestrictedPageReason,
} from './restricted-page';

export interface ActionTabLike {
  id?: number;
  url?: string;
  windowId?: number;
}

export interface ActionHandlerDeps {
  loadSettings: () => Promise<Pick<ExtensionSettings, 'uiLanguage' | 'theme'>>;
  getDefaultActionTitle: () => string;
  sendMessageToTab: (tabId: number, message: RuntimeMessage) => Promise<unknown>;
  executeScript: (details: {
    target: { tabId: number };
    files: string[];
    world: 'MAIN' | 'ISOLATED';
  }) => Promise<unknown>;
  setBadgeText: (details: { tabId: number; text: string }) => Promise<void>;
  setBadgeBackgroundColor: (details: { tabId: number; color: string }) => Promise<void>;
  setTitle: (details: { tabId: number; title: string }) => Promise<void>;
  setPopup: (details: { tabId: number; popup: string }) => Promise<void>;
  openPopup?: (options?: { windowId?: number }) => Promise<void>;
  warn?: (message: string, err?: unknown) => void;
}

export async function updateTabBadge(
  deps: Pick<ActionHandlerDeps, 'setBadgeText' | 'setBadgeBackgroundColor'>,
  tabId: number,
  active: boolean,
  count?: number,
  uiLanguage: UiLanguage = 'zh'
): Promise<void> {
  try {
    if (!active) {
      await deps.setBadgeText({ tabId, text: '' });
      return;
    }
    const idleText = uiLanguage === 'en' ? 'ON' : '开';
    const text = typeof count === 'number' && count > 0 ? String(count) : idleText;
    await deps.setBadgeText({ tabId, text });
    await deps.setBadgeBackgroundColor({ tabId, color: '#2563EB' });
  } catch {
    // Tab may have been closed
  }
}

async function isInjected(
  deps: Pick<ActionHandlerDeps, 'sendMessageToTab'>,
  tabId: number
): Promise<boolean> {
  try {
    const res = (await deps.sendMessageToTab(tabId, {
      type: 'PING_ANNOTATOR',
    } satisfies RuntimeMessage)) as { ok?: boolean } | undefined;
    return Boolean(res?.ok);
  } catch {
    return false;
  }
}

async function showUnsupportedFeedback(
  deps: ActionHandlerDeps,
  tabId: number,
  windowId: number | undefined,
  reason: RestrictedPageReason
): Promise<void> {
  let lang: UiLanguage = 'zh';
  let theme: ExtensionSettings['theme'] = 'dark';
  try {
    const settings = await deps.loadSettings();
    lang = settings.uiLanguage;
    theme = settings.theme;
  } catch {
    // Fall back to default zh/dark when storage is unavailable
  }

  const copy = getRestrictedPageCopy(reason, lang);
  const popupUrl = buildUnsupportedPopupUrl({ tabId, reason, lang, theme });

  try {
    await deps.setBadgeText({ tabId, text: '!' });
    await deps.setBadgeBackgroundColor({ tabId, color: '#D97706' });
    await deps.setTitle({ tabId, title: copy.badgeTitle });
    await deps.setPopup({ tabId, popup: popupUrl });
  } catch {
    // Tab may have been closed before feedback could be applied
    return;
  }

  if (typeof deps.openPopup === 'function') {
    try {
      await deps.openPopup(typeof windowId === 'number' ? { windowId } : undefined);
    } catch {
      // Fallback: badge + tooltip are already shown, and the next click opens the popup
    }
  }
}

export async function handleActionClick(
  tab: ActionTabLike,
  deps: ActionHandlerDeps
): Promise<'toggled' | 'restricted' | 'ignored'> {
  if (typeof tab.id !== 'number') return 'ignored';
  const tabId = tab.id;

  const knownReason = isKnownRestrictedUrl(tab.url);
  if (knownReason) {
    await showUnsupportedFeedback(deps, tabId, tab.windowId, knownReason);
    return 'restricted';
  }

  try {
    const alreadyInjected = await isInjected(deps, tabId);

    if (!alreadyInjected) {
      await deps.executeScript({
        target: { tabId },
        files: ['main-world-bridge.js'],
        world: 'MAIN',
      });
      await deps.executeScript({
        target: { tabId },
        files: ['content.js'],
        world: 'ISOLATED',
      });
    }

    const toggleRes = (await deps.sendMessageToTab(tabId, {
      type: 'TOGGLE_ANNOTATOR',
    } satisfies RuntimeMessage)) as
      | { active?: boolean; count?: number; uiLanguage?: UiLanguage }
      | undefined;

    await updateTabBadge(
      deps,
      tabId,
      Boolean(toggleRes?.active),
      toggleRes?.count,
      toggleRes?.uiLanguage
    );
    try {
      await deps.setTitle({ tabId, title: deps.getDefaultActionTitle() });
    } catch {
      // Ignore if tab closed
    }
    return 'toggled';
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err ?? '');
    const reason = classifyRestrictedPage(tab.url, message);
    deps.warn?.('[UIPin 界标] 无法在当前页面注入脚本:', err);
    await showUnsupportedFeedback(deps, tabId, tab.windowId, reason);
    return 'restricted';
  }
}
