import { describe, it, expect, beforeEach } from 'vitest';
import { MarkerRenderer } from '../src/content/marker-renderer';
import type { AnnotationItem } from '../src/shared/types';

function makeElementItem(overrides: Partial<AnnotationItem> = {}): AnnotationItem {
  return {
    id: 'item-1',
    number: 1,
    kind: 'element',
    workType: 'fix',
    priority: 'blocking',
    comment: '按钮圆角改成 8px 并增加左右内边距',
    createdAt: 1000,
    updatedAt: 1000,
    element: {
      selector: '#submit-btn',
      domPath: 'body > #submit-btn',
      tagName: 'button',
      classes: [],
      text: '提交',
      attributes: {},
      rect: { x: 200, y: 200, width: 100, height: 40 },
      docAnchor: { x: 250, y: 220 },
    },
    ...overrides,
  };
}

describe('MarkerRenderer hover summary tooltip', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('shows summary card on pin mouseenter without native title and hides on mouseleave', () => {
    const renderer = new MarkerRenderer();
    document.body.append(renderer.markersLayer, renderer.pinTooltip);

    const item = makeElementItem();
    renderer.renderMarkers({
      items: [item],
      markersHidden: false,
      uiLanguage: 'zh',
      totalOffsetsByEl: new Map(),
      onClickPin: () => {},
    });

    const pin = renderer.markersLayer.querySelector<HTMLButtonElement>('.uicx-marker');
    expect(pin).not.toBeNull();
    expect(pin!.title).toBe('');
    expect(renderer.pinTooltip.classList.contains('visible')).toBe(false);

    pin!.dispatchEvent(new MouseEvent('mouseenter'));
    expect(renderer.pinTooltip.classList.contains('visible')).toBe(true);
    expect(renderer.pinTooltip.textContent).toContain('#1');
    expect(renderer.pinTooltip.textContent).toContain('修复');
    expect(renderer.pinTooltip.textContent).toContain('阻塞');
    expect(renderer.pinTooltip.textContent).toContain('按钮圆角改成 8px');

    pin!.dispatchEvent(new MouseEvent('mouseleave'));
    expect(renderer.pinTooltip.classList.contains('visible')).toBe(false);
  });

  it('shows fallback summary when comment is empty and hides tooltip on re-render', () => {
    const renderer = new MarkerRenderer();
    document.body.append(renderer.markersLayer, renderer.pinTooltip);

    const moveItem: AnnotationItem = {
      id: 'move-2',
      number: 2,
      kind: 'move',
      workType: 'change',
      priority: 'important',
      comment: '',
      createdAt: 1000,
      updatedAt: 1000,
      move: {
        source: {
          selector: '.hero-card',
          domPath: 'body > .hero-card',
          tagName: 'div',
          classes: ['hero-card'],
          text: '',
          attributes: {},
          rect: { x: 100, y: 120, width: 120, height: 60 },
          docAnchor: { x: 160, y: 150 },
        },
        deltaX: 40,
        deltaY: -12,
        distance: 42,
        targetDocPoint: { x: 200, y: 138 },
      },
    };

    renderer.renderMarkers({
      items: [moveItem],
      markersHidden: false,
      uiLanguage: 'en',
      totalOffsetsByEl: new Map(),
      onClickPin: () => {},
    });

    const pin = renderer.markersLayer.querySelector<HTMLButtonElement>('.uicx-marker');
    pin!.dispatchEvent(new MouseEvent('mouseenter'));
    expect(renderer.pinTooltip.classList.contains('visible')).toBe(true);
    expect(renderer.pinTooltip.textContent).toContain('#2');
    expect(renderer.pinTooltip.textContent).toContain('Change');
    expect(renderer.pinTooltip.textContent).toContain('+40px');

    // Re-rendering markers should hide stale tooltip
    renderer.renderMarkers({
      items: [moveItem],
      markersHidden: false,
      uiLanguage: 'en',
      totalOffsetsByEl: new Map(),
      onClickPin: () => {},
    });
    expect(renderer.pinTooltip.classList.contains('visible')).toBe(false);
  });

  it('flips tooltip below pin when pin is near top of viewport', () => {
    const renderer = new MarkerRenderer();
    document.body.append(renderer.markersLayer, renderer.pinTooltip);

    const topItem = makeElementItem({
      element: {
        selector: '#top-btn',
        domPath: 'body > #top-btn',
        tagName: 'button',
        classes: [],
        text: 'Top',
        attributes: {},
        rect: { x: 100, y: 10, width: 80, height: 24 },
        docAnchor: { x: 140, y: 20 },
      },
    });

    renderer.renderMarkers({
      items: [topItem],
      markersHidden: false,
      uiLanguage: 'zh',
      totalOffsetsByEl: new Map(),
      onClickPin: () => {},
    });

    const pin = renderer.markersLayer.querySelector<HTMLButtonElement>('.uicx-marker');
    pin!.dispatchEvent(new MouseEvent('mouseenter'));
    expect(renderer.pinTooltip.classList.contains('below')).toBe(true);
    expect(parseFloat(renderer.pinTooltip.style.top)).toBeGreaterThanOrEqual(20);
  });
});
