import type {
  AnnotationKind,
  DetailLevel,
  ExtensionSettings,
  Priority,
  WorkType,
} from './types';

export const WORK_TYPE_LABELS: Record<WorkType, string> = {
  fix: '修复',
  change: '修改',
  question: '疑问',
  approve: '确认',
};

export const WORK_TYPE_COLORS: Record<WorkType, string> = {
  fix: '#EF4444',
  change: '#2563EB',
  question: '#8B5CF6',
  approve: '#10B981',
};

export const PRIORITY_LABELS: Record<Priority, string> = {
  blocking: '阻塞',
  important: '重要',
  suggestion: '建议',
};

export const PRIORITY_COLORS: Record<Priority, string> = {
  blocking: '#DC2626',
  important: '#F59E0B',
  suggestion: '#64748B',
};

export const DETAIL_LEVEL_LABELS: Record<DetailLevel, string> = {
  compact: '精简',
  standard: '标准',
  detailed: '详细',
  forensic: '取证级',
};

export const DETAIL_LEVEL_DESCRIPTIONS: Record<DetailLevel, string> = {
  compact: '每条一行，极省 Token',
  standard: '选择器、组件与批注说明',
  detailed: '增加属性、坐标、周边文本与 HTML',
  forensic: '增加完整 DOM 路径、计算样式与浏览器环境',
};

export const KIND_LABELS: Record<AnnotationKind, string> = {
  element: '元素标注',
  text: '划词标注',
  multi: '多选组合',
  region: '区域截图',
  move: '移动标注',
};

export const STORAGE_KEYS = {
  settings: 'uicx_settings_v1',
} as const;

export const DEFAULT_SETTINGS: ExtensionSettings = {
  detailLevel: 'standard',
  theme: 'dark',
  uiLanguage: 'zh',
  autoClearOnCopy: false,
  promptLanguage: 'zh',
  promptPrefix: '',
};

export const WORK_TYPE_LABELS_EN: Record<WorkType, string> = {
  fix: 'Fix',
  change: 'Change',
  question: 'Question',
  approve: 'Approve',
};

export const PRIORITY_LABELS_EN: Record<Priority, string> = {
  blocking: 'Blocking',
  important: 'Important',
  suggestion: 'Suggestion',
};

export const KIND_LABELS_EN: Record<AnnotationKind, string> = {
  element: 'Element',
  text: 'Text',
  multi: 'Multi-select',
  region: 'Region',
  move: 'Move',
};
