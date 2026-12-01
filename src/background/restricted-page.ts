import type { ThemeMode, UiLanguage } from '../shared/types';

export type RestrictedPageReason =
  | 'newtab'
  | 'browser_internal'
  | 'webstore'
  | 'file_url'
  | 'restricted';

export interface RestrictedPageCopy {
  badgeTitle: string;
  heading: string;
  description: string;
  closeBtn: string;
}

export interface UnsupportedPopupParams {
  tabId?: number;
  reason: RestrictedPageReason;
  lang: UiLanguage;
  theme: ThemeMode;
}

const VALID_REASONS: ReadonlySet<RestrictedPageReason> = new Set([
  'newtab',
  'browser_internal',
  'webstore',
  'file_url',
  'restricted',
]);

const VALID_LANGS: ReadonlySet<UiLanguage> = new Set(['zh', 'en']);
const VALID_THEMES: ReadonlySet<ThemeMode> = new Set(['dark', 'light', 'system']);

const NEWTAB_URL_PATTERNS = [
  /^chrome:\/\/newtab(?:\/|$|\?|#)/i,
  /^edge:\/\/newtab(?:\/|$|\?|#)/i,
  /^chrome-search:\/\/local-ntp(?:\/|$|\?|#)/i,
  /^about:(?:newtab|blank|home)(?:$|\?|#)/i,
];

const INTERNAL_SCHEME_PREFIXES = [
  'chrome://',
  'edge://',
  'about:',
  'devtools://',
  'view-source:',
  'chrome-extension://',
  'extension://',
  'chrome-search://',
  'chrome-untrusted://',
];

const WEBSTORE_URL_PATTERNS = [
  /^https?:\/\/chromewebstore\.google\.com(?:\/|$)/i,
  /^https?:\/\/chrome\.google\.com\/webstore(?:\/|$)/i,
  /^https?:\/\/microsoftedge\.microsoft\.com\/addons(?:\/|$)/i,
];

/**
 * Checks whether a tab URL is unconditionally restricted by the browser.
 * Note: `file://` URLs are intentionally NOT pre-blocked here because the user
 * may have enabled "Allow access to file URLs" in extension settings.
 */
export function isKnownRestrictedUrl(url?: string): RestrictedPageReason | null {
  if (!url) return null;
  const normalized = url.trim();
  if (!normalized) return null;

  if (NEWTAB_URL_PATTERNS.some((pattern) => pattern.test(normalized))) {
    return 'newtab';
  }

  const lower = normalized.toLowerCase();
  if (INTERNAL_SCHEME_PREFIXES.some((prefix) => lower.startsWith(prefix))) {
    return 'browser_internal';
  }

  if (WEBSTORE_URL_PATTERNS.some((pattern) => pattern.test(normalized))) {
    return 'webstore';
  }

  return null;
}

/**
 * Classifies why script injection failed using the tab URL (when available)
 * and the error message thrown by `chrome.scripting.executeScript`.
 */
export function classifyRestrictedPage(
  url?: string,
  errorMessage?: string
): RestrictedPageReason {
  const fromUrl = isKnownRestrictedUrl(url);
  if (fromUrl) return fromUrl;

  const lowerUrl = (url ?? '').trim().toLowerCase();
  if (lowerUrl.startsWith('file://')) {
    return 'file_url';
  }

  const lowerErr = (errorMessage ?? '').toLowerCase();
  if (
    lowerErr.includes('newtab') ||
    lowerErr.includes('about:blank') ||
    lowerErr.includes('local-ntp')
  ) {
    return 'newtab';
  }

  if (
    lowerErr.includes('extensions gallery') ||
    lowerErr.includes('chromewebstore') ||
    lowerErr.includes('webstore') ||
    lowerErr.includes('microsoftedge.microsoft.com/addons')
  ) {
    return 'webstore';
  }

  if (lowerErr.includes('file://') || lowerErr.includes('file url')) {
    return 'file_url';
  }

  if (
    INTERNAL_SCHEME_PREFIXES.some((prefix) => lowerErr.includes(prefix))
  ) {
    return 'browser_internal';
  }

  return 'restricted';
}

const COPY_ZH: Record<RestrictedPageReason, RestrictedPageCopy> = {
  newtab: {
    badgeTitle: 'UIPin 界标：新标签页暂不支持，请打开网页后再试',
    heading: '新标签页暂不支持标注',
    description: '请先打开任意普通网页，再点击图标开启标注。',
    closeBtn: '知道了',
  },
  browser_internal: {
    badgeTitle: 'UIPin 界标：当前页面暂不支持，请切换到普通网页后再试',
    heading: '当前页面暂不支持标注',
    description: '浏览器内置页面无法运行扩展，请切换到普通网页后再试。',
    closeBtn: '知道了',
  },
  webstore: {
    badgeTitle: 'UIPin 界标：扩展商店暂不支持，请切换到普通网页后再试',
    heading: '扩展商店暂不支持标注',
    description: '浏览器禁止在扩展商店运行脚本，请切换到普通网页后再试。',
    closeBtn: '知道了',
  },
  file_url: {
    badgeTitle: 'UIPin 界标：请在扩展设置开启「允许访问文件网址」',
    heading: '本地文件未授权访问',
    description: '请在扩展详情页开启「允许访问文件网址」，或改用 localhost 打开。',
    closeBtn: '知道了',
  },
  restricted: {
    badgeTitle: 'UIPin 界标：当前页面暂不支持，请切换到普通网页后再试',
    heading: '当前页面暂不支持标注',
    description: '该页面受浏览器限制，请切换到普通网页后再试。',
    closeBtn: '知道了',
  },
};

const COPY_EN: Record<RestrictedPageReason, RestrictedPageCopy> = {
  newtab: {
    badgeTitle: 'UIPin: Unavailable on New Tab. Open a webpage to annotate.',
    heading: 'Unavailable on New Tab',
    description: 'Open any webpage and click the icon to start annotating.',
    closeBtn: 'Got it',
  },
  browser_internal: {
    badgeTitle: 'UIPin: Unavailable on this page. Switch to a regular webpage.',
    heading: 'Unavailable on This Page',
    description: 'Extensions cannot run on browser pages. Switch to a regular webpage.',
    closeBtn: 'Got it',
  },
  webstore: {
    badgeTitle: 'UIPin: Unavailable on extension store. Switch to a regular webpage.',
    heading: 'Unavailable on Extension Store',
    description: 'Extensions cannot run on store pages. Switch to a regular webpage.',
    closeBtn: 'Got it',
  },
  file_url: {
    badgeTitle: 'UIPin: Enable "Allow access to file URLs" in extension settings.',
    heading: 'Local File Access Needed',
    description: 'Enable "Allow access to file URLs" in extension settings, or use localhost.',
    closeBtn: 'Got it',
  },
  restricted: {
    badgeTitle: 'UIPin: Unavailable on this page. Switch to a regular webpage.',
    heading: 'Unavailable on This Page',
    description: 'This page is restricted by the browser. Switch to a regular webpage.',
    closeBtn: 'Got it',
  },
};

export function getRestrictedPageCopy(
  reason: RestrictedPageReason,
  lang: UiLanguage
): RestrictedPageCopy {
  return lang === 'en' ? COPY_EN[reason] : COPY_ZH[reason];
}

export function buildUnsupportedPopupUrl(params: UnsupportedPopupParams): string {
  const search = new URLSearchParams({
    reason: params.reason,
    lang: params.lang,
    theme: params.theme,
  });
  if (typeof params.tabId === 'number' && Number.isInteger(params.tabId)) {
    search.set('tabId', String(params.tabId));
  }
  return `unsupported.html?${search.toString()}`;
}

export function parseUnsupportedPopupParams(search: string): UnsupportedPopupParams {
  const params = new URLSearchParams(search);
  const rawReason = params.get('reason') as RestrictedPageReason | null;
  const rawLang = params.get('lang') as UiLanguage | null;
  const rawTheme = params.get('theme') as ThemeMode | null;
  const rawTabId = params.get('tabId');
  const parsedTabId = rawTabId !== null && /^\d+$/.test(rawTabId) ? Number(rawTabId) : undefined;

  return {
    tabId: parsedTabId,
    reason: rawReason && VALID_REASONS.has(rawReason) ? rawReason : 'restricted',
    lang: rawLang && VALID_LANGS.has(rawLang) ? rawLang : 'zh',
    theme: rawTheme && VALID_THEMES.has(rawTheme) ? rawTheme : 'dark',
  };
}
