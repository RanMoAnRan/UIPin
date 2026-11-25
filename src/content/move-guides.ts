import type { MoveSpacingEdge, MoveSpacingSnapshot, RectBox } from '../shared/types';
import { getElementViewportRect } from './selector';

export interface MoveReferenceRect {
  selector: string;
  rect: RectBox;
  isParent: boolean;
}

export interface AlignmentGuide {
  axis: 'x' | 'y';
  pos: number;
  start: number;
  end: number;
  kind: 'edge' | 'center';
}

export interface SpacingRuler {
  axis: 'x' | 'y';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  distance: number;
  kind: 'parent' | 'sibling';
}

export interface MoveGuideResult {
  snappedDx: number;
  snappedDy: number;
  snappedRect: RectBox;
  guides: AlignmentGuide[];
  rulers: SpacingRuler[];
  spacing?: MoveSpacingSnapshot;
}

export interface ComputeMoveGuidesOptions {
  snapThreshold?: number;
  snapEnabled?: boolean;
}

function buildCompactRefLabel(el: Element): string {
  if (el.id) return `#${el.id}`;
  const tag = el.tagName.toLowerCase();
  const clsRaw = el.getAttribute('class') || '';
  const firstClass = clsRaw
    .trim()
    .split(/\s+/)
    .find((c) => Boolean(c) && !c.startsWith('uicx-'));
  return firstClass ? `.${firstClass}` : tag;
}

export function collectMoveReferences(
  source: Element,
  host: Element | null
): MoveReferenceRect[] {
  const refs: MoveReferenceRect[] = [];
  const ownerDoc = source.ownerDocument;
  const parent = source.parentElement;
  if (!parent) return refs;

  const isRootParent =
    parent === document.body ||
    parent === document.documentElement ||
    (ownerDoc && (parent === ownerDoc.body || parent === ownerDoc.documentElement));

  if (!isRootParent && parent !== host && !host?.contains(parent)) {
    const pRect = getElementViewportRect(parent);
    if (pRect.width > 0 && pRect.height > 0) {
      refs.push({
        selector: buildCompactRefLabel(parent),
        rect: pRect,
        isParent: true,
      });
    }
  }

  let siblingCount = 0;
  for (const child of Array.from(parent.children)) {
    if (siblingCount >= 40) break;
    if (child === source || child === host || host?.contains(child)) continue;
    const rect = getElementViewportRect(child);
    if (rect.width < 2 || rect.height < 2) continue;
    refs.push({
      selector: buildCompactRefLabel(child),
      rect,
      isParent: false,
    });
    siblingCount += 1;
  }

  return refs;
}

interface AxisLine {
  pos: number;
  kind: 'edge' | 'center';
  label: string;
}

function getXLines(r: RectBox): AxisLine[] {
  return [
    { pos: r.x, kind: 'edge', label: '左对齐' },
    { pos: r.x + r.width / 2, kind: 'center', label: '水平居中' },
    { pos: r.x + r.width, kind: 'edge', label: '右对齐' },
  ];
}

function getYLines(r: RectBox): AxisLine[] {
  return [
    { pos: r.y, kind: 'edge', label: '顶对齐' },
    { pos: r.y + r.height / 2, kind: 'center', label: '垂直居中' },
    { pos: r.y + r.height, kind: 'edge', label: '底对齐' },
  ];
}

export function computeMoveGuides(
  sourceRect: RectBox,
  rawDx: number,
  rawDy: number,
  refs: MoveReferenceRect[],
  options?: ComputeMoveGuidesOptions
): MoveGuideResult {
  const snapThreshold = options?.snapThreshold ?? 5;
  const snapEnabled = options?.snapEnabled ?? true;

  const rawRect: RectBox = {
    x: sourceRect.x + rawDx,
    y: sourceRect.y + rawDy,
    width: sourceRect.width,
    height: sourceRect.height,
  };

  let snapOffsetX = 0;
  let snapOffsetY = 0;

  if (snapEnabled && refs.length > 0) {
    let bestAbsX = snapThreshold + 0.001;
    let bestAbsY = snapThreshold + 0.001;

    const movedX = getXLines(rawRect);
    const movedY = getYLines(rawRect);

    for (const ref of refs) {
      const refX = getXLines(ref.rect);
      for (const ml of movedX) {
        for (const rl of refX) {
          const diff = rl.pos - ml.pos;
          const abs = Math.abs(diff);
          if (abs < bestAbsX) {
            bestAbsX = abs;
            snapOffsetX = diff;
          }
        }
      }

      const refY = getYLines(ref.rect);
      for (const ml of movedY) {
        for (const rl of refY) {
          const diff = rl.pos - ml.pos;
          const abs = Math.abs(diff);
          if (abs < bestAbsY) {
            bestAbsY = abs;
            snapOffsetY = diff;
          }
        }
      }
    }
  }

  const snappedDx = Math.round(rawDx + snapOffsetX);
  const snappedDy = Math.round(rawDy + snapOffsetY);
  const snappedRect: RectBox = {
    x: sourceRect.x + snappedDx,
    y: sourceRect.y + snappedDy,
    width: sourceRect.width,
    height: sourceRect.height,
  };

  // Collect active alignment guides
  const guideMap = new Map<string, AlignmentGuide>();
  const alignmentSet = new Set<string>();
  const alignEps = 0.6;
  const finalX = getXLines(snappedRect);
  const finalY = getYLines(snappedRect);

  for (const ref of refs) {
    const refX = getXLines(ref.rect);
    for (const ml of finalX) {
      for (const rl of refX) {
        if (Math.abs(rl.pos - ml.pos) <= alignEps) {
          const pos = Math.round(rl.pos);
          const start = Math.round(Math.min(snappedRect.y, ref.rect.y));
          const end = Math.round(
            Math.max(snappedRect.y + snappedRect.height, ref.rect.y + ref.rect.height)
          );
          const key = `x:${pos}`;
          const prev = guideMap.get(key);
          if (prev) {
            prev.start = Math.min(prev.start, start);
            prev.end = Math.max(prev.end, end);
          } else {
            guideMap.set(key, { axis: 'x', pos, start, end, kind: ml.kind });
          }
          if (alignmentSet.size < 4 && ml.kind === rl.kind) {
            alignmentSet.add(`${ml.label} ${ref.selector}`);
          }
        }
      }
    }

    const refY = getYLines(ref.rect);
    for (const ml of finalY) {
      for (const rl of refY) {
        if (Math.abs(rl.pos - ml.pos) <= alignEps) {
          const pos = Math.round(rl.pos);
          const start = Math.round(Math.min(snappedRect.x, ref.rect.x));
          const end = Math.round(
            Math.max(snappedRect.x + snappedRect.width, ref.rect.x + ref.rect.width)
          );
          const key = `y:${pos}`;
          const prev = guideMap.get(key);
          if (prev) {
            prev.start = Math.min(prev.start, start);
            prev.end = Math.max(prev.end, end);
          } else {
            guideMap.set(key, { axis: 'y', pos, start, end, kind: ml.kind });
          }
          if (alignmentSet.size < 4 && ml.kind === rl.kind) {
            alignmentSet.add(`${ml.label} ${ref.selector}`);
          }
        }
      }
    }
  }

  const rulers: SpacingRuler[] = [];
  let parentSpacing: MoveSpacingSnapshot['parent'] | undefined;

  const parentRef = refs.find((r) => r.isParent);
  if (parentRef) {
    const p = parentRef.rect;
    const top = Math.round(snappedRect.y - p.y);
    const left = Math.round(snappedRect.x - p.x);
    const right = Math.round(p.x + p.width - (snappedRect.x + snappedRect.width));
    const bottom = Math.round(p.y + p.height - (snappedRect.y + snappedRect.height));

    if (top >= 0 && left >= 0 && right >= 0 && bottom >= 0) {
      parentSpacing = {
        selector: parentRef.selector,
        top,
        right,
        bottom,
        left,
      };
      const midX = Math.round(snappedRect.x + snappedRect.width / 2);
      const midY = Math.round(snappedRect.y + snappedRect.height / 2);
      if (top > 0) {
        rulers.push({ axis: 'y', x1: midX, y1: Math.round(p.y), x2: midX, y2: Math.round(snappedRect.y), distance: top, kind: 'parent' });
      }
      if (bottom > 0) {
        rulers.push({ axis: 'y', x1: midX, y1: Math.round(snappedRect.y + snappedRect.height), x2: midX, y2: Math.round(p.y + p.height), distance: bottom, kind: 'parent' });
      }
      if (left > 0) {
        rulers.push({ axis: 'x', x1: Math.round(p.x), y1: midY, x2: Math.round(snappedRect.x), y2: midY, distance: left, kind: 'parent' });
      }
      if (right > 0) {
        rulers.push({ axis: 'x', x1: Math.round(snappedRect.x + snappedRect.width), y1: midY, x2: Math.round(p.x + p.width), y2: midY, distance: right, kind: 'parent' });
      }
    }
  }

  // Nearest overlapping siblings on each side
  type BestEdge = { edge: MoveSpacingEdge; ruler: SpacingRuler };
  let bestTop: BestEdge | undefined;
  let bestBottom: BestEdge | undefined;
  let bestLeft: BestEdge | undefined;
  let bestRight: BestEdge | undefined;

  for (const ref of refs) {
    if (ref.isParent) continue;
    const r = ref.rect;

    const overlapXStart = Math.max(snappedRect.x, r.x);
    const overlapXEnd = Math.min(snappedRect.x + snappedRect.width, r.x + r.width);
    if (overlapXEnd > overlapXStart) {
      const midX = Math.round((overlapXStart + overlapXEnd) / 2);
      const topGap = Math.round(snappedRect.y - (r.y + r.height));
      if (topGap >= 0 && (!bestTop || topGap < bestTop.edge.distance)) {
        bestTop = {
          edge: { target: ref.selector, distance: topGap },
          ruler: { axis: 'y', x1: midX, y1: Math.round(r.y + r.height), x2: midX, y2: Math.round(snappedRect.y), distance: topGap, kind: 'sibling' },
        };
      }
      const bottomGap = Math.round(r.y - (snappedRect.y + snappedRect.height));
      if (bottomGap >= 0 && (!bestBottom || bottomGap < bestBottom.edge.distance)) {
        bestBottom = {
          edge: { target: ref.selector, distance: bottomGap },
          ruler: { axis: 'y', x1: midX, y1: Math.round(snappedRect.y + snappedRect.height), x2: midX, y2: Math.round(r.y), distance: bottomGap, kind: 'sibling' },
        };
      }
    }

    const overlapYStart = Math.max(snappedRect.y, r.y);
    const overlapYEnd = Math.min(snappedRect.y + snappedRect.height, r.y + r.height);
    if (overlapYEnd > overlapYStart) {
      const midY = Math.round((overlapYStart + overlapYEnd) / 2);
      const leftGap = Math.round(snappedRect.x - (r.x + r.width));
      if (leftGap >= 0 && (!bestLeft || leftGap < bestLeft.edge.distance)) {
        bestLeft = {
          edge: { target: ref.selector, distance: leftGap },
          ruler: { axis: 'x', x1: Math.round(r.x + r.width), y1: midY, x2: Math.round(snappedRect.x), y2: midY, distance: leftGap, kind: 'sibling' },
        };
      }
      const rightGap = Math.round(r.x - (snappedRect.x + snappedRect.width));
      if (rightGap >= 0 && (!bestRight || rightGap < bestRight.edge.distance)) {
        bestRight = {
          edge: { target: ref.selector, distance: rightGap },
          ruler: { axis: 'x', x1: Math.round(snappedRect.x + snappedRect.width), y1: midY, x2: Math.round(r.x), y2: midY, distance: rightGap, kind: 'sibling' },
        };
      }
    }
  }

  const nearest: NonNullable<MoveSpacingSnapshot['nearest']> = {};
  if (bestTop) {
    nearest.top = bestTop.edge;
    if (bestTop.edge.distance > 0) rulers.push(bestTop.ruler);
  }
  if (bestRight) {
    nearest.right = bestRight.edge;
    if (bestRight.edge.distance > 0) rulers.push(bestRight.ruler);
  }
  if (bestBottom) {
    nearest.bottom = bestBottom.edge;
    if (bestBottom.edge.distance > 0) rulers.push(bestBottom.ruler);
  }
  if (bestLeft) {
    nearest.left = bestLeft.edge;
    if (bestLeft.edge.distance > 0) rulers.push(bestLeft.ruler);
  }

  const hasNearest = Object.keys(nearest).length > 0;
  const alignments = Array.from(alignmentSet);
  const spacing: MoveSpacingSnapshot | undefined =
    parentSpacing || hasNearest || alignments.length > 0
      ? {
          ...(parentSpacing ? { parent: parentSpacing } : {}),
          ...(hasNearest ? { nearest } : {}),
          ...(alignments.length > 0 ? { alignments } : {}),
        }
      : undefined;

  return {
    snappedDx,
    snappedDy,
    snappedRect,
    guides: Array.from(guideMap.values()),
    rulers,
    spacing,
  };
}
