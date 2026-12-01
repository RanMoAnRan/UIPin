import {
  getRestrictedPageCopy,
  parseUnsupportedPopupParams,
} from '../background/restricted-page';
import type { ThemeMode } from '../shared/types';

function applyTheme(theme: ThemeMode): void {
  const prefersLight =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: light)').matches;
  const isLight = theme === 'light' || (theme === 'system' && prefersLight);
  document.documentElement.classList.toggle('theme-light', isLight);
}

async function clearTemporaryPopupOverride(tabId?: number): Promise<void> {
  if (typeof tabId !== 'number') return;
  if (typeof chrome === 'undefined' || !chrome.action?.setPopup) return;
  try {
    await chrome.action.setPopup({ tabId, popup: '' });
  } catch {
    // Tab may have been closed
  }
}

export function initUnsupportedPopup(search: string = window.location.search): void {
  const { tabId, reason, lang, theme } = parseUnsupportedPopupParams(search);
  applyTheme(theme);

  const copy = getRestrictedPageCopy(reason, lang);
  document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
  document.title = lang === 'en' ? 'UIPin' : 'UIPin 界标';

  const brandEl = document.getElementById('brand-name');
  const badgeEl = document.getElementById('status-badge');
  const headingEl = document.getElementById('heading');
  const descEl = document.getElementById('description');
  const closeBtn = document.getElementById('close-btn');

  if (brandEl) brandEl.textContent = lang === 'en' ? 'UIPin' : 'UIPin 界标';
  if (badgeEl) badgeEl.textContent = lang === 'en' ? 'Unavailable' : '暂不支持';
  if (headingEl) headingEl.textContent = copy.heading;
  if (descEl) descEl.textContent = copy.description;
  if (closeBtn) {
    closeBtn.textContent = copy.closeBtn;
    closeBtn.addEventListener('click', () => {
      window.close();
    });
  }

  void clearTemporaryPopupOverride(tabId);
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => initUnsupportedPopup(), { once: true });
  } else {
    initUnsupportedPopup();
  }
}
