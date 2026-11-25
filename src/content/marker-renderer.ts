import { WORK_TYPE_COLORS } from '../shared/constants';
import { getUiStrings } from '../shared/i18n';
import type { AnnotationItem, ElementSnapshot, RectBox, UiLanguage } from '../shared/types';
import type { MoveGuideResult } from './move-guides';
import { getElementViewportRect, querySelectorDeep } from './selector';

const SVG_NS = 'http://www.w3.org/2000/svg';

export interface MarkerRenderParams {
  items: AnnotationItem[];
  markersHidden: boolean;
  uiLanguage: UiLanguage;
  totalOffsetsByEl: Map<Element, { dx: number; dy: number }>;
  onClickPin: (item: AnnotationItem, clientX: number, clientY: number) => void;
}

export class MarkerRenderer {
  readonly moveSvg: SVGSVGElement;
  readonly guidesLayer: HTMLDivElement;
  readonly moveGhost: HTMLDivElement;
  readonly moveBadge: HTMLDivElement;
  readonly markersLayer: HTMLDivElement;
  readonly multiLayer: HTMLDivElement;
  readonly pinTooltip: HTMLDivElement;

  private liveLine: SVGLineElement;
  private guidesSvg: SVGSVGElement;
  private guidesLabels: HTMLDivElement;
  readonly missingElementIds = new Set<string>();

  constructor() {
    this.moveSvg = document.createElementNS(SVG_NS, 'svg');
    this.moveSvg.setAttribute('class', 'uicx-move-svg');
    this.liveLine = this.initLiveMoveSvg(this.moveSvg);

    this.guidesLayer = document.createElement('div');
    this.guidesLayer.className = 'uicx-guides-layer';
    this.guidesSvg = document.createElementNS(SVG_NS, 'svg');
    this.guidesSvg.setAttribute('class', 'uicx-guides-svg');
    this.guidesLabels = document.createElement('div');
    this.guidesLabels.className = 'uicx-guides-labels';
    this.guidesLayer.append(this.guidesSvg, this.guidesLabels);

    this.moveGhost = document.createElement('div');
    this.moveGhost.className = 'uicx-move-ghost';

    this.moveBadge = document.createElement('div');
    this.moveBadge.className = 'uicx-move-badge';

    this.multiLayer = document.createElement('div');
    this.multiLayer.className = 'uicx-markers-layer';

    this.markersLayer = document.createElement('div');
    this.markersLayer.className = 'uicx-markers-layer';

    this.pinTooltip = document.createElement('div');
    this.pinTooltip.className = 'uicx-pin-tooltip';
    this.pinTooltip.setAttribute('role', 'tooltip');
  }

  private initLiveMoveSvg(svg: SVGSVGElement): SVGLineElement {
    const defs = document.createElementNS(SVG_NS, 'defs');
    const marker = document.createElementNS(SVG_NS, 'marker');
    marker.setAttribute('id', 'uicx-arrow');
    marker.setAttribute('markerWidth', '10');
    marker.setAttribute('markerHeight', '10');
    marker.setAttribute('refX', '8');
    marker.setAttribute('refY', '3');
    marker.setAttribute('orient', 'auto');
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', 'M0,0 L0,6 L9,3 z');
    path.setAttribute('fill', '#F59E0B');
    marker.appendChild(path);
    defs.appendChild(marker);

    const line = document.createElementNS(SVG_NS, 'line');
    line.setAttribute('stroke', '#F59E0B');
    line.setAttribute('stroke-width', '2.5');
    line.setAttribute('stroke-dasharray', '6,4');
    line.setAttribute('marker-end', 'url(#uicx-arrow)');

    svg.append(defs, line);
    return line;
  }

  renderMoveDragPreview(
    sourceRect: RectBox,
    dx: number,
    dy: number,
    clientX: number,
    clientY: number,
    lang: UiLanguage,
    guideResult?: MoveGuideResult
  ): void {
    const t = getUiStrings(lang);

    this.moveGhost.style.display = 'block';
    this.moveGhost.style.left = `${sourceRect.x}px`;
    this.moveGhost.style.top = `${sourceRect.y}px`;
    this.moveGhost.style.width = `${sourceRect.width}px`;
    this.moveGhost.style.height = `${sourceRect.height}px`;

    const x1 = sourceRect.x + sourceRect.width / 2;
    const y1 = sourceRect.y + sourceRect.height / 2;
    const x2 = x1 + dx;
    const y2 = y1 + dy;

    this.moveSvg.style.display = 'block';
    this.liveLine.setAttribute('x1', String(x1));
    this.liveLine.setAttribute('y1', String(y1));
    this.liveLine.setAttribute('x2', String(x2));
    this.liveLine.setAttribute('y2', String(y2));

    this.renderMoveGuides(guideResult);

    const dist = Math.round(Math.hypot(dx, dy));
    this.moveBadge.textContent = t.moveBadgeText(dx, dy, dist);
    this.moveBadge.style.display = 'block';
    this.moveBadge.style.left = `${Math.max(8, Math.min(window.innerWidth - 220, clientX + 14))}px`;
    this.moveBadge.style.top = `${Math.max(8, Math.min(window.innerHeight - 30, clientY + 14))}px`;
  }

  private renderMoveGuides(guideResult?: MoveGuideResult): void {
    this.guidesSvg.innerHTML = '';
    this.guidesLabels.innerHTML = '';
    if (!guideResult || (guideResult.guides.length === 0 && guideResult.rulers.length === 0)) {
      this.guidesLayer.style.display = 'none';
      return;
    }

    this.guidesLayer.style.display = 'block';

    for (const g of guideResult.guides) {
      const line = document.createElementNS(SVG_NS, 'line');
      if (g.axis === 'x') {
        line.setAttribute('x1', String(g.pos));
        line.setAttribute('y1', String(g.start));
        line.setAttribute('x2', String(g.pos));
        line.setAttribute('y2', String(g.end));
      } else {
        line.setAttribute('x1', String(g.start));
        line.setAttribute('y1', String(g.pos));
        line.setAttribute('x2', String(g.end));
        line.setAttribute('y2', String(g.pos));
      }
      line.setAttribute('stroke', '#EC4899');
      line.setAttribute('stroke-width', '1');
      if (g.kind === 'center') {
        line.setAttribute('stroke-dasharray', '4,3');
      }
      this.guidesSvg.appendChild(line);
    }

    for (const r of guideResult.rulers) {
      const color = r.kind === 'parent' ? '#F43F5E' : '#FB7185';
      const line = document.createElementNS(SVG_NS, 'line');
      line.setAttribute('x1', String(r.x1));
      line.setAttribute('y1', String(r.y1));
      line.setAttribute('x2', String(r.x2));
      line.setAttribute('y2', String(r.y2));
      line.setAttribute('stroke', color);
      line.setAttribute('stroke-width', '1');
      this.guidesSvg.appendChild(line);

      const capHalf = 3.5;
      const cap1 = document.createElementNS(SVG_NS, 'line');
      const cap2 = document.createElementNS(SVG_NS, 'line');
      if (r.axis === 'x') {
        cap1.setAttribute('x1', String(r.x1));
        cap1.setAttribute('y1', String(r.y1 - capHalf));
        cap1.setAttribute('x2', String(r.x1));
        cap1.setAttribute('y2', String(r.y1 + capHalf));
        cap2.setAttribute('x1', String(r.x2));
        cap2.setAttribute('y1', String(r.y2 - capHalf));
        cap2.setAttribute('x2', String(r.x2));
        cap2.setAttribute('y2', String(r.y2 + capHalf));
      } else {
        cap1.setAttribute('x1', String(r.x1 - capHalf));
        cap1.setAttribute('y1', String(r.y1));
        cap1.setAttribute('x2', String(r.x1 + capHalf));
        cap1.setAttribute('y2', String(r.y1));
        cap2.setAttribute('x1', String(r.x2 - capHalf));
        cap2.setAttribute('y1', String(r.y2));
        cap2.setAttribute('x2', String(r.x2 + capHalf));
        cap2.setAttribute('y2', String(r.y2));
      }
      cap1.setAttribute('stroke', color);
      cap1.setAttribute('stroke-width', '1');
      cap2.setAttribute('stroke', color);
      cap2.setAttribute('stroke-width', '1');
      this.guidesSvg.append(cap1, cap2);

      const pill = document.createElement('div');
      pill.className = 'uicx-ruler-label';
      pill.textContent = `${r.distance}px`;
      pill.style.left = `${Math.round((r.x1 + r.x2) / 2)}px`;
      pill.style.top = `${Math.round((r.y1 + r.y2) / 2)}px`;
      this.guidesLabels.appendChild(pill);
    }
  }

  clearMovePreview(): void {
    this.moveGhost.style.display = 'none';
    this.moveSvg.style.display = 'none';
    this.moveBadge.style.display = 'none';
    this.guidesLayer.style.display = 'none';
    this.guidesSvg.innerHTML = '';
    this.guidesLabels.innerHTML = '';
  }

  renderMultiOutlines(elements: Element[]): void {
    this.multiLayer.innerHTML = '';
    for (const el of elements) {
      const rect = getElementViewportRect(el);
      const box = document.createElement('div');
      box.className = 'uicx-multi-outline';
      box.style.left = `${rect.x}px`;
      box.style.top = `${rect.y}px`;
      box.style.width = `${rect.width}px`;
      box.style.height = `${rect.height}px`;
      this.multiLayer.appendChild(box);
    }
  }

  renderMarkers(params: MarkerRenderParams): void {
    const { items, markersHidden, uiLanguage, totalOffsetsByEl, onClickPin } = params;
    this.hidePinTooltip();
    this.markersLayer.innerHTML = '';
    this.missingElementIds.clear();
    if (markersHidden) return;

    const t = getUiStrings(uiLanguage);
    let savedMovesSvg: SVGSVGElement | null = null;
    const ensureSavedMovesSvg = (): SVGSVGElement => {
      if (savedMovesSvg) return savedMovesSvg;
      const svg = document.createElementNS(SVG_NS, 'svg');
      svg.setAttribute('class', 'uicx-saved-move-svg');
      const defs = document.createElementNS(SVG_NS, 'defs');
      const marker = document.createElementNS(SVG_NS, 'marker');
      marker.setAttribute('id', 'uicx-saved-arrow');
      marker.setAttribute('markerWidth', '9');
      marker.setAttribute('markerHeight', '9');
      marker.setAttribute('refX', '7');
      marker.setAttribute('refY', '3');
      marker.setAttribute('orient', 'auto');
      const path = document.createElementNS(SVG_NS, 'path');
      path.setAttribute('d', 'M0,0 L0,6 L8,3 z');
      path.setAttribute('fill', '#F59E0B');
      marker.appendChild(path);
      defs.appendChild(marker);
      svg.appendChild(defs);
      this.markersLayer.appendChild(svg);
      savedMovesSvg = svg;
      return svg;
    };

    // Track cumulative offset applied so far per element when rendering multiple moves on the same element
    const cumulativeByEl = new Map<Element, { dx: number; dy: number }>();

    for (const item of items) {
      if (item.kind === 'region' && item.region) {
        const vx = item.region.docRect.x - window.scrollX;
        const vy = item.region.docRect.y - window.scrollY;
        const box = document.createElement('div');
        box.className = 'uicx-marker-region-rect';
        box.style.left = `${vx}px`;
        box.style.top = `${vy}px`;
        box.style.width = `${item.region.docRect.width}px`;
        box.style.height = `${item.region.docRect.height}px`;
        this.markersLayer.appendChild(box);
        this.appendPin(item, vx + item.region.docRect.width, vy, uiLanguage, onClickPin);
        continue;
      }

      if (item.kind === 'multi' && item.elements) {
        for (const snap of item.elements) {
          this.appendElementPin(item, snap, uiLanguage, onClickPin);
        }
        continue;
      }

      if (item.kind === 'move' && item.move) {
        this.appendMoveMarker(
          item,
          ensureSavedMovesSvg,
          totalOffsetsByEl,
          cumulativeByEl,
          uiLanguage,
          onClickPin
        );
        continue;
      }

      if (item.element) {
        this.appendElementPin(item, item.element, uiLanguage, onClickPin);
      }
    }
    void t;
  }

  hidePinTooltip(): void {
    this.pinTooltip.classList.remove('visible', 'below');
  }

  private getTooltipSummary(item: AnnotationItem, lang: UiLanguage): string {
    const comment = item.comment.trim();
    if (comment) return comment;
    const t = getUiStrings(lang);
    if (item.kind === 'move' && item.move) {
      return t.moveMetaText(item.move.deltaX, item.move.deltaY, item.move.dropTarget?.selector);
    }
    if (item.kind === 'region' && item.region) {
      const r = item.region.viewportRect;
      return t.regionMetaText(Math.round(r.width), Math.round(r.height), Math.round(r.x), Math.round(r.y));
    }
    if (item.kind === 'text' && item.selectedText) {
      return lang === 'en' ? `"${item.selectedText}"` : `「${item.selectedText}」`;
    }
    if (item.kind === 'multi' && item.elements) {
      return t.multiMetaText(item.elements.length);
    }
    if (item.element?.selector) {
      return item.element.selector;
    }
    return t.pinEditHint;
  }

  private showPinTooltip(item: AnnotationItem, vx: number, vy: number, lang: UiLanguage): void {
    const t = getUiStrings(lang);
    this.pinTooltip.innerHTML = '';

    const head = document.createElement('div');
    head.className = 'uicx-pin-tooltip-head';

    const num = document.createElement('span');
    num.className = 'uicx-pin-tooltip-num';
    num.textContent = `#${item.number}`;

    const badge = document.createElement('span');
    badge.className = 'uicx-pin-tooltip-type';
    badge.style.background = WORK_TYPE_COLORS[item.workType];
    badge.textContent = t.workTypeLabels[item.workType];

    const meta = document.createElement('span');
    meta.className = 'uicx-pin-tooltip-meta';
    meta.textContent = `${t.priorityLabels[item.priority]} · ${t.kindLabels[item.kind]}`;

    head.append(num, badge, meta);

    const body = document.createElement('div');
    body.className = 'uicx-pin-tooltip-body';
    body.textContent = this.getTooltipSummary(item, lang);

    this.pinTooltip.append(head, body);
    this.pinTooltip.classList.add('visible');

    const tipWidth = this.pinTooltip.offsetWidth || 240;
    const tipHeight = this.pinTooltip.offsetHeight || 72;
    const vw = window.innerWidth || 1280;
    const placeBelow = vy < tipHeight + 20;

    this.pinTooltip.classList.toggle('below', placeBelow);
    const left = Math.max(8, Math.min(vw - tipWidth - 8, vx - tipWidth / 2));
    const top = placeBelow ? vy + 18 : Math.max(8, vy - tipHeight - 18);
    this.pinTooltip.style.left = `${Math.round(left)}px`;
    this.pinTooltip.style.top = `${Math.round(top)}px`;
  }

  private appendMoveMarker(
    item: AnnotationItem,
    ensureSvg: () => SVGSVGElement,
    totalOffsetsByEl: Map<Element, { dx: number; dy: number }>,
    cumulativeByEl: Map<Element, { dx: number; dy: number }>,
    uiLanguage: UiLanguage,
    onClickPin: (item: AnnotationItem, clientX: number, clientY: number) => void
  ): void {
    if (!item.move) return;
    const snap = item.move.source;
    let x1 = snap.docAnchor.x - window.scrollX;
    let y1 = snap.docAnchor.y - window.scrollY;
    let x2 = x1 + item.move.deltaX;
    let y2 = y1 + item.move.deltaY;
    let pinX = x2;
    let pinY = y2;

    try {
      const targetEl = querySelectorDeep(snap.selector);
      if (targetEl) {
        const rect = getElementViewportRect(targetEl);
        if (rect.width > 0 || rect.height > 0) {
          const total = totalOffsetsByEl.get(targetEl) ?? {
            dx: item.move.deltaX,
            dy: item.move.deltaY,
          };
          const prevCum = cumulativeByEl.get(targetEl) ?? { dx: 0, dy: 0 };
          const origLeft = rect.x - total.dx;
          const origTop = rect.y - total.dy;

          const startLeft = origLeft + prevCum.dx;
          const startTop = origTop + prevCum.dy;
          const endLeft = startLeft + item.move.deltaX;
          const endTop = startTop + item.move.deltaY;

          cumulativeByEl.set(targetEl, {
            dx: prevCum.dx + item.move.deltaX,
            dy: prevCum.dy + item.move.deltaY,
          });

          x1 = startLeft + rect.width / 2;
          y1 = startTop + rect.height / 2;
          x2 = endLeft + rect.width / 2;
          y2 = endTop + rect.height / 2;
          pinX = endLeft + rect.width;
          pinY = endTop;

          if (prevCum.dx === 0 && prevCum.dy === 0) {
            const origBox = document.createElement('div');
            origBox.className = 'uicx-move-ghost';
            origBox.style.display = 'block';
            origBox.style.left = `${origLeft}px`;
            origBox.style.top = `${origTop}px`;
            origBox.style.width = `${rect.width}px`;
            origBox.style.height = `${rect.height}px`;
            origBox.style.opacity = '0.55';
            this.markersLayer.appendChild(origBox);
          }
        }
      } else {
        this.missingElementIds.add(item.id);
      }
    } catch {
      this.missingElementIds.add(item.id);
    }

    const svg = ensureSvg();
    const line = document.createElementNS(SVG_NS, 'line');
    line.setAttribute('x1', String(x1));
    line.setAttribute('y1', String(y1));
    line.setAttribute('x2', String(x2));
    line.setAttribute('y2', String(y2));
    line.setAttribute('stroke', '#F59E0B');
    line.setAttribute('stroke-width', '2');
    line.setAttribute('stroke-dasharray', '5,4');
    line.setAttribute('marker-end', 'url(#uicx-saved-arrow)');

    const dot = document.createElementNS(SVG_NS, 'circle');
    dot.setAttribute('cx', String(x2));
    dot.setAttribute('cy', String(y2));
    dot.setAttribute('r', '4');
    dot.setAttribute('fill', '#F59E0B');

    svg.append(line, dot);
    this.appendPin(item, pinX, pinY, uiLanguage, onClickPin);
  }

  private appendElementPin(
    item: AnnotationItem,
    snap: ElementSnapshot,
    uiLanguage: UiLanguage,
    onClickPin: (item: AnnotationItem, clientX: number, clientY: number) => void
  ): void {
    let targetEl: Element | null = null;
    try {
      targetEl = querySelectorDeep(snap.selector);
    } catch {
      targetEl = null;
    }

    if (targetEl) {
      const rect = getElementViewportRect(targetEl);
      if (rect.width > 0 || rect.height > 0) {
        this.appendPin(item, rect.x + rect.width, rect.y, uiLanguage, onClickPin);
        return;
      }
    }

    this.missingElementIds.add(item.id);
    this.appendPin(
      item,
      snap.docAnchor.x - window.scrollX,
      snap.docAnchor.y - window.scrollY,
      uiLanguage,
      onClickPin
    );
  }

  private appendPin(
    item: AnnotationItem,
    vx: number,
    vy: number,
    uiLanguage: UiLanguage,
    onClickPin: (item: AnnotationItem, clientX: number, clientY: number) => void
  ): void {
    const pin = document.createElement('button');
    pin.type = 'button';
    pin.className = 'uicx-marker';
    pin.style.background = WORK_TYPE_COLORS[item.workType];
    pin.style.left = `${vx}px`;
    pin.style.top = `${vy}px`;
    pin.textContent = String(item.number);
    pin.setAttribute('aria-label', `#${item.number}`);
    pin.addEventListener('mouseenter', () => {
      this.showPinTooltip(item, vx, vy, uiLanguage);
    });
    pin.addEventListener('mouseleave', () => {
      this.hidePinTooltip();
    });
    pin.addEventListener('focus', () => {
      this.showPinTooltip(item, vx, vy, uiLanguage);
    });
    pin.addEventListener('blur', () => {
      this.hidePinTooltip();
    });
    pin.addEventListener('click', (e) => {
      e.stopPropagation();
      this.hidePinTooltip();
      onClickPin(item, e.clientX, e.clientY);
    });
    this.markersLayer.appendChild(pin);
  }
}
