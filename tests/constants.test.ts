import { describe, it, expect } from 'vitest';
import {
  WORK_TYPE_LABELS,
  WORK_TYPE_COLORS,
  PRIORITY_LABELS,
  DETAIL_LEVEL_LABELS,
  STORAGE_KEYS,
  DEFAULT_SETTINGS,
} from '../src/shared/constants';
import { getUiStrings } from '../src/shared/i18n';

describe('constants', () => {
  it('defines Chinese labels and colors for all work types', () => {
    expect(WORK_TYPE_LABELS).toEqual({
      fix: '修复',
      change: '修改',
      question: '疑问',
      approve: '确认',
    });
    expect(Object.keys(WORK_TYPE_COLORS)).toEqual(['fix', 'change', 'question', 'approve']);
  });

  it('defines Chinese labels for all priorities and detail levels', () => {
    expect(PRIORITY_LABELS).toEqual({
      blocking: '阻塞',
      important: '重要',
      suggestion: '建议',
    });
    expect(DETAIL_LEVEL_LABELS).toEqual({
      compact: '精简',
      standard: '标准',
      detailed: '详细',
      forensic: '取证级',
    });
  });

  it('sets sensible defaults and settings storage key', () => {
    expect(DEFAULT_SETTINGS.detailLevel).toBe('standard');
    expect(STORAGE_KEYS.settings).toBeTruthy();
  });

  it('provides complete Chinese and English UI dictionaries via getUiStrings', () => {
    const zh = getUiStrings('zh');
    const en = getUiStrings('en');
    expect(zh.brand).toBe('界标');
    expect(en.brand).toBe('UIPin');
    expect(zh.uiLanguageLabel).toBe('系统语言');
    expect(en.uiLanguageLabel).toBe('Interface Language');
    expect(zh.detailLabels.forensic).toBe('取证级');
    expect(en.detailLabels.forensic).toBe('Forensic');
    expect(zh.shortcutHints.length).toBeGreaterThanOrEqual(7);
    expect(en.shortcutHints.length).toBe(zh.shortcutHints.length);
  });
});
