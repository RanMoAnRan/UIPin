import { describe, it, expect, beforeEach } from 'vitest';
import { MovedElementManager } from '../src/content/move-manager';
import type { AnnotationItem } from '../src/shared/types';

function makeMoveItem(id: string, number: number, selector: string, dx: number, dy: number): AnnotationItem {
  return {
    id,
    number,
    kind: 'move',
    workType: 'change',
    priority: 'important',
    comment: '',
    createdAt: 1000,
    updatedAt: 1000,
    move: {
      source: {
        selector,
        domPath: `body > ${selector}`,
        tagName: 'div',
        classes: [],
        text: '',
        attributes: {},
        rect: { x: 10, y: 10, width: 100, height: 40 },
        docAnchor: { x: 60, y: 30 },
      },
      deltaX: dx,
      deltaY: dy,
      distance: Math.round(Math.hypot(dx, dy)),
      targetDocPoint: { x: 60 + dx, y: 30 + dy },
    },
  };
}

describe('MovedElementManager', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('preserves existing inline transform and restores cleanly', () => {
    const el = document.createElement('div');
    el.id = 'box';
    el.style.transform = 'scale(1.1)';
    document.body.appendChild(el);

    const mgr = new MovedElementManager();
    mgr.applyVisualOffset(el, 20, -10, false);
    expect(el.style.transform).toBe('translate(20px, -10px) scale(1.1)');

    mgr.restoreElement(el);
    expect(el.style.transform).toBe('scale(1.1)');
  });

  it('accumulates multiple move annotations on the same element and restores when deleted', () => {
    const el = document.createElement('div');
    el.id = 'card';
    document.body.appendChild(el);

    const mgr = new MovedElementManager();
    const items = [
      makeMoveItem('m1', 1, '#card', 30, 10),
      makeMoveItem('m2', 2, '#card', 20, -5),
    ];

    expect(mgr.getSavedOffsetForElement(el, items)).toEqual({ dx: 50, dy: 5 });

    const offsets = mgr.syncSavedMoveTransforms(items, true, false, new Set());
    expect(offsets.get(el)).toEqual({ dx: 50, dy: 5 });
    expect(el.style.transform).toBe('translate(50px, 5px)');

    mgr.syncSavedMoveTransforms([], true, false, new Set());
    expect(el.style.transform).toBe('');
  });
});
