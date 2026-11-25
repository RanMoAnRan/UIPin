import { describe, it, expect } from 'vitest';
import { resolveShortcutAction } from '../src/content/shortcuts';

function makeKeyEvent(init: KeyboardEventInit & { target?: EventTarget }): KeyboardEvent {
  const ev = new KeyboardEvent('keydown', init);
  if (init.target) {
    Object.defineProperty(ev, 'composedPath', {
      value: () => [init.target!],
    });
  }
  return ev;
}

describe('resolveShortcutAction', () => {
  it('ignores repeated keydown events so holding L to drag does not flicker move mode', () => {
    const first = makeKeyEvent({ key: 'l', code: 'KeyL', repeat: false });
    const held = makeKeyEvent({ key: 'l', code: 'KeyL', repeat: true });

    expect(resolveShortcutAction(first, false)).toBe('toggle-move');
    expect(resolveShortcutAction(held, false)).toBeNull();
  });

  it('recognizes shortcuts via e.code even when Chinese IME produces Process key', () => {
    const imeL = makeKeyEvent({ key: 'Process', code: 'KeyL', repeat: false });
    const imeP = makeKeyEvent({ key: 'Process', code: 'KeyP', repeat: false });
    const imeR = makeKeyEvent({ key: 'Process', code: 'KeyR', repeat: false });

    expect(resolveShortcutAction(imeL, false)).toBe('toggle-move');
    expect(resolveShortcutAction(imeP, false)).toBe('toggle-pause');
    expect(resolveShortcutAction(imeR, false)).toBe('toggle-review');
  });

  it('blocks single-key shortcuts when typing inside an input or textarea', () => {
    const input = document.createElement('input');
    const ev = makeKeyEvent({ key: 'l', code: 'KeyL', target: input });
    expect(resolveShortcutAction(ev, false)).toBeNull();
  });

  it('allows Escape even when focused inside an input, and Enter when multi-selecting', () => {
    const input = document.createElement('input');
    const esc = makeKeyEvent({ key: 'Escape', code: 'Escape', target: input });
    const enter = makeKeyEvent({ key: 'Enter', code: 'Enter' });

    expect(resolveShortcutAction(esc, false)).toBe('escape');
    expect(resolveShortcutAction(enter, true)).toBe('confirm-multi');
    expect(resolveShortcutAction(enter, false)).toBeNull();
  });

  it('resolves ArrowUp/ArrowDown for parent/child selection only when hovering an element', () => {
    const up = makeKeyEvent({ key: 'ArrowUp', code: 'ArrowUp' });
    const down = makeKeyEvent({ key: 'ArrowDown', code: 'ArrowDown' });

    expect(resolveShortcutAction(up, false, true)).toBe('select-parent');
    expect(resolveShortcutAction(down, false, true)).toBe('select-child');
    expect(resolveShortcutAction(up, false, false)).toBeNull();
    expect(resolveShortcutAction(down, false, false)).toBeNull();
  });

  it('ignores single-key shortcuts when shiftKey or isComposing is active', () => {
    const shiftC = makeKeyEvent({ key: 'C', code: 'KeyC', shiftKey: true });
    const composingP = makeKeyEvent({ key: 'p', code: 'KeyP', isComposing: true });

    expect(resolveShortcutAction(shiftC, false)).toBeNull();
    expect(resolveShortcutAction(composingP, false)).toBeNull();
  });
});
