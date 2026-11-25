import { DEFAULT_SETTINGS, STORAGE_KEYS } from './constants';
import type {
  DetailLevel,
  ExtensionSettings,
  PromptLanguage,
  ThemeMode,
} from './types';

export interface StorageAreaLike {
  get(keys: string | string[]): Promise<Record<string, unknown>>;
  set(items: Record<string, unknown>): Promise<void>;
}

const VALID_DETAIL_LEVELS: ReadonlySet<DetailLevel> = new Set([
  'compact',
  'standard',
  'detailed',
  'forensic',
]);

const VALID_THEMES: ReadonlySet<ThemeMode> = new Set(['dark', 'light', 'system']);
const VALID_LANGUAGES: ReadonlySet<PromptLanguage> = new Set(['zh', 'en']);

function getDefaultStorage(): StorageAreaLike {
  return chrome.storage.local;
}

export function normalizePageKey(url: string): string {
  try {
    const parsed = new URL(url);
    return `${parsed.origin}${parsed.pathname}${parsed.search}`;
  } catch {
    const hashIdx = url.indexOf('#');
    return hashIdx >= 0 ? url.slice(0, hashIdx) : url;
  }
}

export async function loadSettings(
  storage: StorageAreaLike = getDefaultStorage()
): Promise<ExtensionSettings> {
  const res = await storage.get(STORAGE_KEYS.settings);
  const raw = res[STORAGE_KEYS.settings];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ...DEFAULT_SETTINGS };
  }
  const parsed = raw as Partial<ExtensionSettings>;
  return {
    detailLevel:
      parsed.detailLevel && VALID_DETAIL_LEVELS.has(parsed.detailLevel)
        ? parsed.detailLevel
        : DEFAULT_SETTINGS.detailLevel,
    theme:
      parsed.theme && VALID_THEMES.has(parsed.theme) ? parsed.theme : DEFAULT_SETTINGS.theme,
    uiLanguage:
      parsed.uiLanguage && VALID_LANGUAGES.has(parsed.uiLanguage)
        ? parsed.uiLanguage
        : DEFAULT_SETTINGS.uiLanguage,
    autoClearOnCopy:
      typeof parsed.autoClearOnCopy === 'boolean'
        ? parsed.autoClearOnCopy
        : DEFAULT_SETTINGS.autoClearOnCopy,
    promptLanguage:
      parsed.promptLanguage && VALID_LANGUAGES.has(parsed.promptLanguage)
        ? parsed.promptLanguage
        : DEFAULT_SETTINGS.promptLanguage,
    promptPrefix:
      typeof parsed.promptPrefix === 'string'
        ? parsed.promptPrefix
        : DEFAULT_SETTINGS.promptPrefix,
  };
}

export async function saveSettings(
  partial: Partial<ExtensionSettings>,
  storage: StorageAreaLike = getDefaultStorage()
): Promise<ExtensionSettings> {
  const current = await loadSettings(storage);
  const next: ExtensionSettings = {
    detailLevel:
      partial.detailLevel && VALID_DETAIL_LEVELS.has(partial.detailLevel)
        ? partial.detailLevel
        : current.detailLevel,
    theme: partial.theme && VALID_THEMES.has(partial.theme) ? partial.theme : current.theme,
    uiLanguage:
      partial.uiLanguage && VALID_LANGUAGES.has(partial.uiLanguage)
        ? partial.uiLanguage
        : current.uiLanguage,
    autoClearOnCopy:
      typeof partial.autoClearOnCopy === 'boolean'
        ? partial.autoClearOnCopy
        : current.autoClearOnCopy,
    promptLanguage:
      partial.promptLanguage && VALID_LANGUAGES.has(partial.promptLanguage)
        ? partial.promptLanguage
        : current.promptLanguage,
    promptPrefix:
      typeof partial.promptPrefix === 'string' ? partial.promptPrefix : current.promptPrefix,
  };
  await storage.set({ [STORAGE_KEYS.settings]: next });
  return next;
}
