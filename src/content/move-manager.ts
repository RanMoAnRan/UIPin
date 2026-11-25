import type { AnnotationItem } from '../shared/types';
import { querySelectorDeep } from './selector';

export interface SavedMoveStyle {
  inlineTransform: string;
  baseTransform: string;
  transition: string;
  display: string;
  position: string;
  zIndex: string;
  pointerEvents: string;
}

export type StyleableElement = HTMLElement | SVGElement;

export function isStyleableElement(el: Element | null): el is StyleableElement {
  return Boolean(el && 'style' in el && (el as StyleableElement).style);
}

export class MovedElementManager {
  private savedStyles = new Map<StyleableElement, SavedMoveStyle>();

  private ensureSavedStyle(el: StyleableElement): SavedMoveStyle {
    const existing = this.savedStyles.get(el);
    if (existing) return existing;

    const win = el.ownerDocument?.defaultView ?? (typeof window !== 'undefined' ? window : null);
    let computedTransform = '';
    if (win && typeof win.getComputedStyle === 'function') {
      const ct = win.getComputedStyle(el).transform;
      if (ct && ct !== 'none') {
        computedTransform = ct;
      }
    }

    const inlineTransform = el.style.transform;
    const saved: SavedMoveStyle = {
      inlineTransform,
      baseTransform: inlineTransform || computedTransform,
      transition: el.style.transition,
      display: el.style.display,
      position: el.style.position,
      zIndex: el.style.zIndex,
      pointerEvents: el.style.pointerEvents,
    };
    this.savedStyles.set(el, saved);
    return saved;
  }

  getSavedOffsetForElement(el: Element, items: AnnotationItem[]): { dx: number; dy: number } {
    let dx = 0;
    let dy = 0;
    for (const item of items) {
      if (item.kind !== 'move' || !item.move) continue;
      if (querySelectorDeep(item.move.source.selector) === el) {
        dx += item.move.deltaX;
        dy += item.move.deltaY;
      }
    }
    return { dx, dy };
  }

  applyVisualOffset(el: Element, dx: number, dy: number, isDragging: boolean): void {
    if (!isStyleableElement(el)) return;
    const orig = this.ensureSavedStyle(el);
    const win = el.ownerDocument?.defaultView ?? (typeof window !== 'undefined' ? window : null);
    const computed = win && typeof win.getComputedStyle === 'function' ? win.getComputedStyle(el) : null;

    // CSS transform has no visual effect on display: inline elements (e.g. <span>, <a>)
    if (computed?.display === 'inline') {
      el.style.setProperty('display', 'inline-block', 'important');
    }

    const translatePart = `translate(${dx}px, ${dy}px)`;
    const nextTransform = orig.baseTransform
      ? `${translatePart} ${orig.baseTransform}`
      : translatePart;

    el.style.setProperty('transition', 'none', 'important');
    el.style.setProperty('transform', nextTransform, 'important');

    if (isDragging) {
      if (computed?.position === 'static') {
        el.style.setProperty('position', 'relative', 'important');
      }
      el.style.setProperty('z-index', '2147483640', 'important');
    } else {
      if (orig.position) el.style.position = orig.position;
      else el.style.removeProperty('position');
      if (orig.zIndex) el.style.zIndex = orig.zIndex;
      else el.style.removeProperty('z-index');
    }
  }

  restoreElement(el: Element): void {
    if (!isStyleableElement(el)) return;
    const orig = this.savedStyles.get(el);
    if (!orig) return;
    const restoreProp = (prop: string, val: string) => {
      if (val) el.style.setProperty(prop, val);
      else el.style.removeProperty(prop);
    };
    restoreProp('transform', orig.inlineTransform);
    restoreProp('transition', orig.transition);
    restoreProp('display', orig.display);
    restoreProp('position', orig.position);
    restoreProp('z-index', orig.zIndex);
    restoreProp('pointer-events', orig.pointerEvents);
    this.savedStyles.delete(el);
  }

  restoreAll(): void {
    for (const el of Array.from(this.savedStyles.keys())) {
      this.restoreElement(el);
    }
    this.savedStyles.clear();
  }

  syncSavedMoveTransforms(
    items: AnnotationItem[],
    active: boolean,
    markersHidden: boolean,
    excluded: ReadonlySet<Element | null>
  ): Map<Element, { dx: number; dy: number }> {
    const desiredOffsets = new Map<StyleableElement, { dx: number; dy: number }>();

    if (!active || markersHidden) {
      for (const el of Array.from(this.savedStyles.keys())) {
        if (excluded.has(el)) continue;
        this.restoreElement(el);
      }
      return desiredOffsets;
    }

    for (const item of items) {
      if (item.kind !== 'move' || !item.move) continue;
      const targetEl = querySelectorDeep(item.move.source.selector);
      if (!isStyleableElement(targetEl)) continue;
      const prev = desiredOffsets.get(targetEl);
      if (prev) {
        prev.dx += item.move.deltaX;
        prev.dy += item.move.deltaY;
      } else {
        desiredOffsets.set(targetEl, { dx: item.move.deltaX, dy: item.move.deltaY });
      }
    }

    for (const el of Array.from(this.savedStyles.keys())) {
      if (excluded.has(el)) continue;
      if (!desiredOffsets.has(el)) {
        this.restoreElement(el);
      }
    }

    for (const [el, offset] of desiredOffsets.entries()) {
      if (excluded.has(el)) continue;
      this.applyVisualOffset(el, offset.dx, offset.dy, false);
    }

    return desiredOffsets;
  }
}
