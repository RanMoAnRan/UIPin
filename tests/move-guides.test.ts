import { describe, it, expect } from 'vitest';
import { computeMoveGuides, type MoveReferenceRect } from '../src/content/move-guides';
import type { RectBox } from '../src/shared/types';

describe('computeMoveGuides', () => {
  const parentRef: MoveReferenceRect = {
    selector: '.card-container',
    rect: { x: 100, y: 100, width: 400, height: 300 },
    isParent: true,
  };

  const siblingLeft: MoveReferenceRect = {
    selector: '.sib-left',
    rect: { x: 120, y: 140, width: 80, height: 40 },
    isParent: false,
  };

  const siblingBottom: MoveReferenceRect = {
    selector: '.sib-bottom',
    rect: { x: 240, y: 260, width: 100, height: 40 },
    isParent: false,
  };

  it('snaps within 5px to sibling edges and parent center and emits guides', () => {
    const sourceRect: RectBox = { x: 200, y: 120, width: 100, height: 40 };
    // Raw moved rect: x=243 (3px from siblingBottom left 240), y=142 (2px from siblingLeft top 140)
    const result = computeMoveGuides(sourceRect, 43, 22, [parentRef, siblingLeft, siblingBottom], {
      snapThreshold: 5,
      snapEnabled: true,
    });

    expect(result.snappedDx).toBe(40);
    expect(result.snappedDy).toBe(20);
    expect(result.snappedRect).toEqual({ x: 240, y: 140, width: 100, height: 40 });
    expect(result.guides.some((g) => g.axis === 'x' && g.pos === 240)).toBe(true);
    expect(result.guides.some((g) => g.axis === 'y' && g.pos === 140)).toBe(true);
    expect(result.spacing?.alignments?.length).toBeGreaterThan(0);
  });

  it('disables snapping when snapEnabled is false while still computing spacing rulers', () => {
    const sourceRect: RectBox = { x: 200, y: 120, width: 100, height: 40 };
    const result = computeMoveGuides(sourceRect, 43, 22, [parentRef, siblingLeft, siblingBottom], {
      snapThreshold: 5,
      snapEnabled: false,
    });

    expect(result.snappedDx).toBe(43);
    expect(result.snappedDy).toBe(22);
    expect(result.snappedRect).toEqual({ x: 243, y: 142, width: 100, height: 40 });
    expect(result.spacing?.parent).toEqual({
      selector: '.card-container',
      top: 42,
      right: 157,
      bottom: 218,
      left: 143,
    });
    expect(result.spacing?.nearest?.left).toEqual({ target: '.sib-left', distance: 43 });
    expect(result.spacing?.nearest?.bottom).toEqual({ target: '.sib-bottom', distance: 78 });
    expect(result.rulers.length).toBeGreaterThan(0);
  });

  it('omits parent spacing when moved rect is outside parent or no references exist', () => {
    const sourceRect: RectBox = { x: 20, y: 20, width: 60, height: 30 };
    const emptyRes = computeMoveGuides(sourceRect, 15, 10, []);
    expect(emptyRes.snappedDx).toBe(15);
    expect(emptyRes.snappedDy).toBe(10);
    expect(emptyRes.guides).toEqual([]);
    expect(emptyRes.rulers).toEqual([]);
    expect(emptyRes.spacing).toBeUndefined();

    const outsideRes = computeMoveGuides(sourceRect, 0, 0, [parentRef]);
    expect(outsideRes.spacing?.parent).toBeUndefined();
  });
});
