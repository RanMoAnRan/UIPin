export type ShortcutAction =
  | 'escape'
  | 'confirm-multi'
  | 'select-parent'
  | 'select-child'
  | 'toggle-region'
  | 'toggle-pause'
  | 'toggle-hide'
  | 'toggle-review'
  | 'copy'
  | 'clear-all'
  | 'toggle-move';

export function isTypingTarget(event: Event): boolean {
  const path = typeof event.composedPath === 'function' ? event.composedPath() : [];
  for (const node of path) {
    if (!(node instanceof HTMLElement)) continue;
    const tag = node.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || node.isContentEditable) {
      return true;
    }
  }
  return false;
}

const CODE_TO_ACTION: Record<string, ShortcutAction> = {
  KeyS: 'toggle-region',
  KeyP: 'toggle-pause',
  KeyH: 'toggle-hide',
  KeyR: 'toggle-review',
  KeyC: 'copy',
  KeyX: 'clear-all',
  KeyL: 'toggle-move',
};

const KEY_TO_ACTION: Record<string, ShortcutAction> = {
  s: 'toggle-region',
  p: 'toggle-pause',
  h: 'toggle-hide',
  r: 'toggle-review',
  c: 'copy',
  x: 'clear-all',
  l: 'toggle-move',
};

export function resolveShortcutAction(
  e: KeyboardEvent,
  hasMultiSelection: boolean,
  hasHoveredElement: boolean = false
): ShortcutAction | null {
  if (e.key === 'Escape' || e.code === 'Escape') {
    return 'escape';
  }

  if (e.repeat) return null;
  if (e.isComposing) return null;
  if (isTypingTarget(e)) return null;
  if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return null;

  if ((e.key === 'Enter' || e.code === 'Enter') && hasMultiSelection) {
    return 'confirm-multi';
  }

  if (hasHoveredElement) {
    if (e.key === 'ArrowUp' || e.code === 'ArrowUp') return 'select-parent';
    if (e.key === 'ArrowDown' || e.code === 'ArrowDown') return 'select-child';
  }

  if (e.code && CODE_TO_ACTION[e.code]) {
    return CODE_TO_ACTION[e.code]!;
  }

  const lower = e.key.toLowerCase();
  if (KEY_TO_ACTION[lower]) {
    return KEY_TO_ACTION[lower]!;
  }

  return null;
}
