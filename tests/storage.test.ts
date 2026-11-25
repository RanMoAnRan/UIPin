import { describe, it, expect } from 'vitest';
import {
  normalizePageKey,
  loadSettings,
  saveSettings,
  type StorageAreaLike,
} from '../src/shared/storage';
import { STORAGE_KEYS } from '../src/shared/constants';

function createMemoryStorage(initial: Record<string, unknown> = {}): StorageAreaLike {
  const data: Record<string, unknown> = { ...initial };
  return {
    async get(keys) {
      if (typeof keys === 'string') {
        return { [keys]: data[keys] };
      }
      const out: Record<string, unknown> = {};
      for (const k of keys) {
        out[k] = data[k];
      }
      return out;
    },
    async set(items) {
      Object.assign(data, items);
    },
  };
}

describe('storage', () => {
  it('normalizes page keys by stripping hash while keeping origin, path, and search', () => {
    expect(normalizePageKey('https://example.com/app/list?tab=1#section')).toBe(
      'https://example.com/app/list?tab=1'
    );
    expect(normalizePageKey('not-a-valid-url#abc')).toBe('not-a-valid-url');
  });

  it('gracefully falls back when storage contains malformed settings data', async () => {
    const storage = createMemoryStorage({
      [STORAGE_KEYS.settings]: 12345,
    });

    const settings = await loadSettings(storage);
    expect(settings.detailLevel).toBe('standard');
    expect(settings.uiLanguage).toBe('zh');
  });

  it('persists detail level settings', async () => {
    const storage = createMemoryStorage();
    const updated = await saveSettings({ detailLevel: 'forensic' }, storage);
    expect(updated.detailLevel).toBe('forensic');
    expect((await loadSettings(storage)).detailLevel).toBe('forensic');
  });

  it('persists extended settings while preserving unspecified fields', async () => {
    const storage = createMemoryStorage();
    const updated = await saveSettings(
      {
        theme: 'light',
        uiLanguage: 'en',
        autoClearOnCopy: true,
        promptLanguage: 'en',
        promptPrefix: 'Only edit CSS',
      },
      storage
    );
    expect(updated).toMatchObject({
      detailLevel: 'standard',
      theme: 'light',
      uiLanguage: 'en',
      autoClearOnCopy: true,
      promptLanguage: 'en',
      promptPrefix: 'Only edit CSS',
    });
  });
});
