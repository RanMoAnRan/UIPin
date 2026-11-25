import type { DetailLevel, Priority, UiLanguage, WorkType } from './types';

export interface UiStrings {
  brand: string;
  dragToolbar: string;
  dragPopoverTitle: string;
  regionBtn: string;
  regionTitle: string;
  moveBtn: string;
  moveTitle: string;
  pauseBtn: string;
  pauseTitle: string;
  hideBtn: string;
  hideTitle: string;
  detailPrefix: string;
  detailTitle: string;
  detailLabels: Record<DetailLevel, string>;
  detailDescriptions: Record<DetailLevel, string>;
  reviewBtn: string;
  reviewTitle: string;
  copyBtn: string;
  copyTitle: string;
  clearBtn: string;
  clearTitle: string;
  settingsTitle: string;
  helpTitle: string;
  collapseTitle: string;
  expandTitle: string;
  closeBtn: string;
  closeTitle: string;
  helpHeader: string;
  shortcutHints: ReadonlyArray<{ key: string; label: string }>;
  workTypeLabels: Record<WorkType, string>;
  priorityLabels: Record<Priority, string>;
  priorityPrefix: string;
  kindLabels: Record<'element' | 'text' | 'multi' | 'region' | 'move', string>;
  settingsHeader: string;
  uiLanguageLabel: string;
  themeLabel: string;
  themeDark: string;
  themeLight: string;
  themeSystem: string;
  promptLanguageLabel: string;
  autoClearLabel: string;
  prefixLabel: string;
  prefixPlaceholder: string;
  deleteBtn: string;
  cancelBtn: string;
  saveBtn: string;
  captureElementBtn: string;
  capturingBtn: string;
  screenshotPreviewAlt: string;
  attachScreenshotLabel: string;
  commentPlaceholder: string;
  commentOptionalPlaceholder: string;
  reviewTitleFn: (count: number) => string;
  drawerClose: string;
  lockBannerText: string;
  discardManualBtn: string;
  drawerEmpty: string;
  missingElementTag: string;
  focusElementTitle: string;
  promptPreviewLabel: string;
  tokenEstimateTitle: string;
  copyTextOnlyBtn: string;
  copyTextOnlyTitle: string;
  downloadAllShotsBtn: string;
  downloadAllShotsTitle: string;
  copyPromptBtn: string;
  promptBoxPlaceholder: string;
  copyImageBtn: string;
  downloadPngBtn: string;
  removeShotBtn: string;
  clearNoteBtn: string;
  commentEditPlaceholder: string;
  multiConfirmBtn: string;
  multiCancelBtn: string;
  multiSelectedText: (count: number) => string;
  confirmClearPageTitle: string;
  confirmClearPageDesc: (count: number) => string;
  confirmClearPageBtn: string;
  // Dynamic labels & toasts
  hoverMovePrefix: string;
  moveBadgeText: (dx: number, dy: number, dist: number) => string;
  moveMetaText: (dx: number, dy: number, dropSelector?: string) => string;
  regionMetaText: (w: number, h: number, x: number, y: number) => string;
  multiMetaText: (count: number) => string;
  regionMetaFallback: string;
  pinEditHint: string;
  addElementTitle: (num: number) => string;
  addTextTitle: (num: number) => string;
  addMultiTitle: (num: number, count: number) => string;
  addRegionTitle: (num: number) => string;
  addMoveTitle: (num: number) => string;
  editNoteTitle: (num: number) => string;
  shotRegionLabel: (num: number) => string;
  shotElementLabel: (num: number) => string;
  toastActivated: string;
  toastDiscardedManual: string;
  toastReachedOuterContainer: string;
  toastPromptLocked: string;
  toastPromptLockedShort: string;
  toastMoveTooShort: string;
  toastElementTooSmall: string;
  toastElementOutOfView: string;
  toastCaptureFailed: (err?: string) => string;
  toastCaptureRestricted: string;
  toastSavedNote: (num: number) => string;
  toastRemovedShot: string;
  toastDeletedNote: string;
  toastClearedPage: string;
  toastRegionModeOn: string;
  toastRegionModeOff: string;
  toastMoveModeOn: string;
  toastMoveModeOff: string;
  toastPaused: string;
  toastResumed: string;
  toastMarkersHidden: string;
  toastMarkersShown: string;
  toastAutoClearedSuffix: string;
  toastNothingToCopy: string;
  toastCopyFailed: (err?: string) => string;
  toastNoShotToCopy: string;
  toastCopyImageFailed: (err?: string) => string;
  toastNoShotToDownload: string;
  toastDownloadedShot: (num: number) => string;
  toastDownloadedStitchedShots: (count: number) => string;
  toastDownloadFailed: (err?: string) => string;
  toastNoRegionShotToDownload: string;
  // Clipboard messages
  clipboardUnsupported: string;
  clipboardImageUnsupported: string;
  clipboardNoShot: string;
  clipboardCopiedText: string;
  clipboardCopiedTextOnly: string;
  clipboardCopiedWithShots: (count: number) => string;
  clipboardFallbackUnsupported: string;
  clipboardFallbackBrowser: string;
  clipboardCopiedImage: (count: number, firstNumber: number) => string;
}

const formatSigned = (n: number): string => `${n >= 0 ? '+' : ''}${n}px`;

const ZH: UiStrings = {
  brand: '界标',
  dragToolbar: '拖动工具栏',
  dragPopoverTitle: '按住标题栏可拖动标注框',
  regionBtn: '框选',
  regionTitle: '框选区域并截图 (S，或按住 Option/Alt + 拖拽)',
  moveBtn: '移动',
  moveTitle: '拖拽元素标注移动位置 (L)',
  pauseBtn: '暂停',
  pauseTitle: '暂停页面动画与视频 (P)',
  hideBtn: '隐藏',
  hideTitle: '隐藏或显示编号标记 (H)',
  detailPrefix: '详细度：',
  detailTitle: '选择 Prompt 详细程度',
  detailLabels: {
    compact: '精简',
    standard: '标准',
    detailed: '详细',
    forensic: '取证级',
  },
  detailDescriptions: {
    compact: '每条一行，极省 Token',
    standard: '选择器、组件与批注说明',
    detailed: '增加属性、坐标、周边文本与 HTML',
    forensic: '增加完整 DOM 路径、计算样式与浏览器环境',
  },
  reviewBtn: '审查',
  reviewTitle: '打开审查与编辑面板 (R)',
  copyBtn: '复制',
  copyTitle: '直接复制 Prompt 与截图 (C)',
  clearBtn: '清空',
  clearTitle: '删除当前页全部标注 (X)',
  settingsTitle: '偏好设置',
  helpTitle: '查看快捷键说明',
  collapseTitle: '折叠工具栏为悬浮球',
  expandTitle: '点击展开工具栏（按住可拖动）',
  closeBtn: '退出',
  closeTitle: '关闭标注模式 (Esc / Alt+Shift+A)',
  helpHeader: '快捷键与操作指南',
  shortcutHints: [
    { key: 'Alt+Shift+A', label: '开关标注模式' },
    { key: 'S', label: '框选区域截图模式' },
    { key: 'L', label: '元素移动模式' },
    { key: 'P', label: '暂停动画/视频' },
    { key: 'H', label: '显隐标记点' },
    { key: 'R', label: '打开/关闭审查面板' },
    { key: 'C', label: '直接复制 Prompt' },
    { key: 'X', label: '清空当前页标注' },
    { key: 'Esc', label: '取消/退出标注模式' },
    { key: '↑ / ↓', label: '悬停时切换父/子元素' },
    { key: 'Cmd/Ctrl+Shift+点击', label: '多选合并元素' },
    { key: 'Option/Alt+拖拽', label: '临时区域框选截图' },
    { key: 'Cmd/Ctrl+Enter', label: '保存当前批注' },
  ],
  workTypeLabels: {
    fix: '修复',
    change: '修改',
    question: '疑问',
    approve: '确认',
  },
  priorityLabels: {
    blocking: '阻塞',
    important: '重要',
    suggestion: '建议',
  },
  priorityPrefix: '优先级：',
  kindLabels: {
    element: '元素标注',
    text: '划词标注',
    multi: '多选组合',
    region: '区域截图',
    move: '移动标注',
  },
  settingsHeader: '偏好设置',
  uiLanguageLabel: '系统语言',
  themeLabel: '界面主题',
  themeDark: '深色',
  themeLight: '浅色',
  themeSystem: '跟随系统',
  promptLanguageLabel: 'Prompt 语言',
  autoClearLabel: '复制 Prompt 后自动清空当前页标注',
  prefixLabel: '固定前缀指令（选填，将附在 Prompt 顶部）',
  prefixPlaceholder: '例如：请仅修改样式，不要改动业务逻辑…',
  deleteBtn: '删除',
  cancelBtn: '取消',
  saveBtn: '保存批注',
  captureElementBtn: '截取该元素附图',
  capturingBtn: '截图中…',
  screenshotPreviewAlt: '元素/区域截图预览',
  attachScreenshotLabel: '附带截图（复制时随 Prompt 一同写入剪贴板）',
  commentPlaceholder: '输入需要修改的内容（Cmd/Ctrl + Enter 保存）…',
  commentOptionalPlaceholder: '补充说明（选填，留空亦可保存）…',
  reviewTitleFn: (count) => `标注审查面板（${count} 项）`,
  drawerClose: '关闭 ✕',
  lockBannerText: '已手动编辑 Prompt，标注列表已锁定',
  discardManualBtn: '放弃手动修改',
  drawerEmpty: '当前页面还没有标注。点击页面元素、划选文字或拖拽框选区域即可开始标注。',
  missingElementTag: ' [原元素已变更]',
  focusElementTitle: '点击定位到页面元素',
  promptPreviewLabel: 'Prompt 预览',
  tokenEstimateTitle: '预估 Prompt 消耗的 Token 数量',
  copyTextOnlyBtn: '仅复制文本',
  copyTextOnlyTitle: '只复制纯文本 Prompt（不附带图片）',
  downloadAllShotsBtn: '下载截图',
  downloadAllShotsTitle: '将所有附带的截图导出为 PNG 文件',
  copyPromptBtn: '复制 Prompt',
  promptBoxPlaceholder: '添加标注后，此处将实时生成结构化 Prompt…',
  copyImageBtn: '复制图片',
  downloadPngBtn: '下载 PNG',
  removeShotBtn: '移除截图',
  clearNoteBtn: '清空说明',
  commentEditPlaceholder: '输入或编辑批注说明…',
  multiConfirmBtn: '合并批注 (Enter)',
  multiCancelBtn: '取消 (Esc)',
  multiSelectedText: (count) => `已多选 ${count} 个元素（继续 Cmd/Ctrl+Shift 点击增减）`,
  confirmClearPageTitle: '清空当前页批注',
  confirmClearPageDesc: (count) =>
    `将移除当前页面的全部 ${count} 条标注及附带截图，此操作不可撤销。`,
  confirmClearPageBtn: '确认清空',
  hoverMovePrefix: '[拖动移动] ',
  moveBadgeText: (dx, dy, dist) => `水平 ${formatSigned(dx)}，垂直 ${formatSigned(dy)}（${dist}px）`,
  moveMetaText: (dx, dy, dropSelector) =>
    `位移 (${formatSigned(dx)}, ${formatSigned(dy)})${dropSelector ? ` -> ${dropSelector}` : ''}`,
  regionMetaText: (w, h, x, y) => `区域：${w}×${h}px (${x}, ${y})`,
  multiMetaText: (count) => `多选 ${count} 个元素`,
  regionMetaFallback: '区域框选',
  pinEditHint: '点击编辑标注',
  addElementTitle: (num) => `新增元素批注 #${num}`,
  addTextTitle: (num) => `划词文案批注 #${num}`,
  addMultiTitle: (num, count) => `多选组合批注 #${num}（${count} 个元素）`,
  addRegionTitle: (num) => `区域框选批注 #${num}`,
  addMoveTitle: (num) => `元素移动标注 #${num}`,
  editNoteTitle: (num) => `编辑批注 #${num}`,
  shotRegionLabel: (num) => `#${num} 区域截图`,
  shotElementLabel: (num) => `#${num} 元素截图`,
  toastActivated: '已开启标注模式：点击元素、划词或拖拽框选区域',
  toastDiscardedManual: '已放弃手动修改，标注列表已解锁',
  toastReachedOuterContainer: '已到达最外层容器元素',
  toastPromptLocked: 'Prompt 处于手动编辑锁定状态，请先在审查面板放弃手动修改',
  toastPromptLockedShort: 'Prompt 处于手动编辑锁定状态，请先放弃手动修改',
  toastMoveTooShort: '拖动距离太短：请按住元素拖动到目标位置再松开',
  toastElementTooSmall: '元素尺寸过小，无法截图',
  toastElementOutOfView: '目标区域不在当前可视视口内，请滚动到可见位置后重试',
  toastCaptureFailed: (err) => `截屏失败：${err || '未知错误'}`,
  toastCaptureRestricted: '当前页面截屏受限',
  toastSavedNote: (num) => `已保存批注 #${num}`,
  toastRemovedShot: '已移除该条目的截图',
  toastDeletedNote: '已删除标注',
  toastClearedPage: '已清空当前页所有标注',
  toastRegionModeOn: '已进入框选截图模式：拖拽矩形区域',
  toastRegionModeOff: '已退出框选模式',
  toastMoveModeOn: '已进入元素移动模式：按住任意元素拖拽到目标位置',
  toastMoveModeOff: '已退出移动模式',
  toastPaused: '已暂停页面动画与视频 (P 恢复)',
  toastResumed: '已恢复页面动画与视频',
  toastMarkersHidden: '已隐藏页面标记点 (H 显示)',
  toastMarkersShown: '已显示页面标记点',
  toastAutoClearedSuffix: '（已自动清空本页标注）',
  toastNothingToCopy: '当前没有可复制的标注内容',
  toastCopyFailed: (err) => `复制失败：${err || '剪贴板权限被拒绝'}`,
  toastNoShotToCopy: '该条目没有可复制的截图',
  toastCopyImageFailed: (err) => `复制图片失败：${err || '剪贴板受限'}`,
  toastNoShotToDownload: '该条目没有可下载的截图',
  toastDownloadedShot: (num) => `已下载截图 #${num}`,
  toastDownloadedStitchedShots: (count) => `已下载 ${count} 张拼接截图 PNG`,
  toastDownloadFailed: (err) => `下载失败：${err || '未知错误'}`,
  toastNoRegionShotToDownload: '当前没有可下载的截图',
  clipboardUnsupported: '当前页面不支持剪贴板 API',
  clipboardImageUnsupported: '当前页面不支持写入图片到剪贴板，请使用下载 PNG',
  clipboardNoShot: '没有可复制的截图',
  clipboardCopiedText: '已复制 Prompt 到剪贴板',
  clipboardCopiedTextOnly: '已复制纯文本 Prompt 到剪贴板',
  clipboardCopiedWithShots: (count) =>
    count > 1
      ? `已复制 Prompt 与 ${count} 张拼接截图到剪贴板`
      : '已复制 Prompt 与 1 张截图到剪贴板',
  clipboardFallbackUnsupported: '已复制纯文本 Prompt（当前页面环境不支持同时写入图片）',
  clipboardFallbackBrowser: '已复制纯文本 Prompt（当前浏览器不支持图文混合剪贴板）',
  clipboardCopiedImage: (count, firstNumber) =>
    count > 1
      ? `已复制 ${count} 张拼接截图到剪贴板`
      : `已复制截图 #${firstNumber} 到剪贴板`,
};

const EN: UiStrings = {
  brand: 'UIPin',
  dragToolbar: 'Drag toolbar',
  dragPopoverTitle: 'Drag header to move popover',
  regionBtn: 'Region',
  regionTitle: 'Drag region & capture screenshot (S, or hold Option/Alt+Drag)',
  moveBtn: 'Move',
  moveTitle: 'Drag element to annotate layout move (L)',
  pauseBtn: 'Pause',
  pauseTitle: 'Pause animations & videos (P)',
  hideBtn: 'Hide',
  hideTitle: 'Show or hide markers (H)',
  detailPrefix: 'Detail: ',
  detailTitle: 'Select Prompt detail level',
  detailLabels: {
    compact: 'Compact',
    standard: 'Standard',
    detailed: 'Detailed',
    forensic: 'Forensic',
  },
  detailDescriptions: {
    compact: 'One line per item, minimal tokens',
    standard: 'Selector, component & your note',
    detailed: 'Adds attributes, bounds, nearby text & HTML',
    forensic: 'Adds full DOM path, computed styles & browser info',
  },
  reviewBtn: 'Review',
  reviewTitle: 'Open review & edit drawer (R)',
  copyBtn: 'Copy',
  copyTitle: 'Copy Prompt & screenshots (C)',
  clearBtn: 'Clear',
  clearTitle: 'Clear all annotations on this page (X)',
  settingsTitle: 'Preferences',
  helpTitle: 'Keyboard shortcuts',
  collapseTitle: 'Collapse toolbar into floating ball',
  expandTitle: 'Click to expand toolbar (drag to move)',
  closeBtn: 'Esc',
  closeTitle: 'Exit annotation mode (Esc / Alt+Shift+A)',
  helpHeader: 'Shortcuts & Controls',
  shortcutHints: [
    { key: 'Alt+Shift+A', label: 'Toggle annotator' },
    { key: 'S', label: 'Region screenshot mode' },
    { key: 'L', label: 'Element move mode' },
    { key: 'P', label: 'Pause animations / videos' },
    { key: 'H', label: 'Show / hide markers' },
    { key: 'R', label: 'Toggle review drawer' },
    { key: 'C', label: 'Copy Prompt' },
    { key: 'X', label: 'Clear current page' },
    { key: 'Esc', label: 'Cancel / exit annotator' },
    { key: '↑ / ↓', label: 'Select parent / child on hover' },
    { key: 'Cmd/Ctrl+Shift+Click', label: 'Multi-select elements' },
    { key: 'Option/Alt+Drag', label: 'Quick region screenshot' },
    { key: 'Cmd/Ctrl+Enter', label: 'Save note' },
  ],
  workTypeLabels: {
    fix: 'Fix',
    change: 'Change',
    question: 'Question',
    approve: 'Approve',
  },
  priorityLabels: {
    blocking: 'Blocking',
    important: 'Important',
    suggestion: 'Suggestion',
  },
  priorityPrefix: 'Priority: ',
  kindLabels: {
    element: 'Element',
    text: 'Text',
    multi: 'Multi-select',
    region: 'Region',
    move: 'Move',
  },
  settingsHeader: 'Preferences',
  uiLanguageLabel: 'Interface Language',
  themeLabel: 'Theme',
  themeDark: 'Dark',
  themeLight: 'Light',
  themeSystem: 'System',
  promptLanguageLabel: 'Prompt Language',
  autoClearLabel: 'Auto-clear page annotations after copy',
  prefixLabel: 'Custom prompt prefix (optional, prepended to output)',
  prefixPlaceholder: 'e.g. Only update Tailwind classes, keep logic untouched…',
  deleteBtn: 'Delete',
  cancelBtn: 'Cancel',
  saveBtn: 'Save',
  captureElementBtn: 'Capture Element Screenshot',
  capturingBtn: 'Capturing…',
  screenshotPreviewAlt: 'Screenshot preview',
  attachScreenshotLabel: 'Attach screenshot (copied with Prompt)',
  commentPlaceholder: 'Describe what should change (Cmd/Ctrl + Enter to save)…',
  commentOptionalPlaceholder: 'Optional note (can save without text)…',
  reviewTitleFn: (count) => `Review Annotations (${count})`,
  drawerClose: 'Close ✕',
  lockBannerText: 'Prompt manually edited — annotation list locked',
  discardManualBtn: 'Discard Manual Edit',
  drawerEmpty: 'No annotations yet. Click an element, highlight text, or drag a region to start.',
  missingElementTag: ' [Element changed]',
  focusElementTitle: 'Click to scroll to element',
  promptPreviewLabel: 'Prompt Preview',
  tokenEstimateTitle: 'Estimated Prompt token count',
  copyTextOnlyBtn: 'Copy Text',
  copyTextOnlyTitle: 'Copy plain text Prompt only (no image)',
  downloadAllShotsBtn: 'Download PNG',
  downloadAllShotsTitle: 'Download all attached screenshots as PNG',
  copyPromptBtn: 'Copy Prompt',
  promptBoxPlaceholder: 'Add annotations to generate a structured Prompt here…',
  copyImageBtn: 'Copy Image',
  downloadPngBtn: 'Download PNG',
  removeShotBtn: 'Remove Image',
  clearNoteBtn: 'Clear Note',
  commentEditPlaceholder: 'Edit note…',
  multiConfirmBtn: 'Group Note (Enter)',
  multiCancelBtn: 'Cancel (Esc)',
  multiSelectedText: (count) =>
    `${count} elements selected (Cmd/Ctrl+Shift+Click to add/remove)`,
  confirmClearPageTitle: 'Clear Page Annotations',
  confirmClearPageDesc: (count) =>
    `Remove all ${count} annotations and screenshots on this page? This cannot be undone.`,
  confirmClearPageBtn: 'Clear All',
  hoverMovePrefix: '[Drag to move] ',
  moveBadgeText: (dx, dy, dist) => `X ${formatSigned(dx)}, Y ${formatSigned(dy)} (${dist}px)`,
  moveMetaText: (dx, dy, dropSelector) =>
    `Move (${formatSigned(dx)}, ${formatSigned(dy)})${dropSelector ? ` -> ${dropSelector}` : ''}`,
  regionMetaText: (w, h, x, y) => `Region: ${w}×${h}px (${x}, ${y})`,
  multiMetaText: (count) => `Multi (${count} elements)`,
  regionMetaFallback: 'Region screenshot',
  pinEditHint: 'Click to edit annotation',
  addElementTitle: (num) => `Add Element Note #${num}`,
  addTextTitle: (num) => `Add Text Note #${num}`,
  addMultiTitle: (num, count) => `Multi-select Note #${num} (${count} elements)`,
  addRegionTitle: (num) => `Region Screenshot #${num}`,
  addMoveTitle: (num) => `Move Annotation #${num}`,
  editNoteTitle: (num) => `Edit Note #${num}`,
  shotRegionLabel: (num) => `#${num} Region Screenshot`,
  shotElementLabel: (num) => `#${num} Element Screenshot`,
  toastActivated: 'Annotator active: click elements, highlight text, or drag a region',
  toastDiscardedManual: 'Manual edits discarded; annotation list unlocked',
  toastReachedOuterContainer: 'Reached outermost container element',
  toastPromptLocked: 'Prompt is manually edited; discard manual edits in Review drawer first',
  toastPromptLockedShort: 'Prompt is manually edited; discard manual edits first',
  toastMoveTooShort: 'Drag distance too short: hold and drag element to target position',
  toastElementTooSmall: 'Element is too small to capture',
  toastElementOutOfView: 'Target area is outside the visible viewport; scroll into view and retry',
  toastCaptureFailed: (err) => `Capture failed: ${err || 'Unknown error'}`,
  toastCaptureRestricted: 'Screen capture is restricted on this page',
  toastSavedNote: (num) => `Saved annotation #${num}`,
  toastRemovedShot: 'Removed screenshot from annotation',
  toastDeletedNote: 'Deleted annotation',
  toastClearedPage: 'Cleared all annotations on this page',
  toastRegionModeOn: 'Region capture mode: drag a rectangle to capture',
  toastRegionModeOff: 'Exited region capture mode',
  toastMoveModeOn: 'Move mode: drag any element to its target position',
  toastMoveModeOff: 'Exited move mode',
  toastPaused: 'Paused animations & videos (press P to resume)',
  toastResumed: 'Resumed animations & videos',
  toastMarkersHidden: 'Hidden annotation markers (press H to show)',
  toastMarkersShown: 'Showing annotation markers',
  toastAutoClearedSuffix: ' (page annotations auto-cleared)',
  toastNothingToCopy: 'No annotations to copy',
  toastCopyFailed: (err) => `Copy failed: ${err || 'Clipboard permission denied'}`,
  toastNoShotToCopy: 'This item has no screenshot to copy',
  toastCopyImageFailed: (err) => `Copy image failed: ${err || 'Clipboard restricted'}`,
  toastNoShotToDownload: 'This item has no screenshot to download',
  toastDownloadedShot: (num) => `Downloaded screenshot #${num}`,
  toastDownloadedStitchedShots: (count) => `Downloaded ${count} stitched screenshots as PNG`,
  toastDownloadFailed: (err) => `Download failed: ${err || 'Unknown error'}`,
  toastNoRegionShotToDownload: 'No screenshots available to download',
  clipboardUnsupported: 'Clipboard API is unavailable on this page',
  clipboardImageUnsupported: 'Image clipboard is unavailable on this page; please download PNG',
  clipboardNoShot: 'No screenshot to copy',
  clipboardCopiedText: 'Copied Prompt to clipboard',
  clipboardCopiedTextOnly: 'Copied plain-text Prompt to clipboard',
  clipboardCopiedWithShots: (count) =>
    count > 1
      ? `Copied Prompt and ${count} stitched screenshots to clipboard`
      : 'Copied Prompt and 1 screenshot to clipboard',
  clipboardFallbackUnsupported: 'Copied plain-text Prompt (image clipboard unsupported on this page)',
  clipboardFallbackBrowser: 'Copied plain-text Prompt (browser does not support mixed clipboard)',
  clipboardCopiedImage: (count, firstNumber) =>
    count > 1
      ? `Copied ${count} stitched screenshots to clipboard`
      : `Copied screenshot #${firstNumber} to clipboard`,
};

export function getUiStrings(lang: UiLanguage): UiStrings {
  return lang === 'en' ? EN : ZH;
}
