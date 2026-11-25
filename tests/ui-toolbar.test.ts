import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ToolbarUI, type ToolbarCallbacks, type ToolbarState } from '../src/content/ui-toolbar';

function makeCallbacks(overrides: Partial<ToolbarCallbacks> = {}): ToolbarCallbacks {
  return {
    onToggleRegionMode: vi.fn(),
    onToggleMoveMode: vi.fn(),
    onTogglePause: vi.fn(),
    onToggleHideMarkers: vi.fn(),
    onChangeDetailLevel: vi.fn(),
    onToggleReview: vi.fn(),
    onToggleSettings: vi.fn(),
    onCopy: vi.fn(),
    onClearAll: vi.fn(),
    onClose: vi.fn(),
    onToggleCollapse: vi.fn(),
    ...overrides,
  };
}

function makeState(overrides: Partial<ToolbarState> = {}): ToolbarState {
  return {
    count: 3,
    detailLevel: 'standard',
    uiLanguage: 'zh',
    regionMode: false,
    moveMode: false,
    paused: false,
    markersHidden: false,
    reviewOpen: false,
    settingsOpen: false,
    promptLocked: false,
    ...overrides,
  };
}

describe('ToolbarUI collapse to floating ball', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('collapses into floating ball, closes open popovers, and updates count/mode indicator', () => {
    const callbacks = makeCallbacks();
    const toolbar = new ToolbarUI(callbacks);
    document.body.append(toolbar.el, toolbar.detailMenu, toolbar.helpPopover);
    toolbar.update(makeState({ count: 4, moveMode: true }));

    toolbar.toggleHelp();
    expect(toolbar.isHelpOpen()).toBe(true);

    const collapseBtn = toolbar.el.querySelector<HTMLButtonElement>('.uicx-collapse-btn');
    expect(collapseBtn).not.toBeNull();

    collapseBtn!.click();
    expect(toolbar.isCollapsed()).toBe(true);
    expect(toolbar.el.classList.contains('collapsed')).toBe(true);
    expect(toolbar.isHelpOpen()).toBe(false);
    expect(callbacks.onToggleCollapse).toHaveBeenCalledWith(true);

    const ball = toolbar.el.querySelector<HTMLButtonElement>('.uicx-fab-btn');
    expect(ball).not.toBeNull();
    expect(ball!.textContent).toContain('4');
    expect(toolbar.el.classList.contains('mode-active')).toBe(true);

    toolbar.destroy();
  });

  it('expands on click (<5px movement) but does not expand after dragging (>=5px)', () => {
    const callbacks = makeCallbacks();
    const toolbar = new ToolbarUI(callbacks);
    document.body.append(toolbar.el);
    toolbar.update(makeState({ count: 2 }));

    toolbar.setCollapsed(true);
    const ball = toolbar.el.querySelector<HTMLButtonElement>('.uicx-fab-btn')!;

    // Drag gesture >= 5px should move without expanding
    ball.dispatchEvent(new MouseEvent('mousedown', { clientX: 200, clientY: 200, bubbles: true }));
    window.dispatchEvent(new MouseEvent('mousemove', { clientX: 260, clientY: 230 }));
    window.dispatchEvent(new MouseEvent('mouseup', { clientX: 260, clientY: 230 }));
    ball.click();

    expect(toolbar.isCollapsed()).toBe(true);
    expect(toolbar.el.style.left).not.toBe('');

    // Simple click (<5px movement) should expand
    ball.dispatchEvent(new MouseEvent('mousedown', { clientX: 260, clientY: 230, bubbles: true }));
    window.dispatchEvent(new MouseEvent('mouseup', { clientX: 261, clientY: 231 }));
    ball.click();

    expect(toolbar.isCollapsed()).toBe(false);
    expect(toolbar.el.classList.contains('collapsed')).toBe(false);
    expect(callbacks.onToggleCollapse).toHaveBeenLastCalledWith(false);

    toolbar.destroy();
  });

  it('displays 退出 in zh and Esc in en without extra kbd badge on close button', () => {
    const toolbar = new ToolbarUI(makeCallbacks());
    document.body.append(toolbar.el);

    const buttons = Array.from(toolbar.el.querySelectorAll<HTMLButtonElement>('button.uicx-btn'));
    const closeBtn = buttons[buttons.length - 1]!;

    toolbar.update(makeState({ uiLanguage: 'zh' }));
    expect(closeBtn.textContent).toBe('退出');
    expect(closeBtn.querySelector('.uicx-kbd')).toBeNull();

    toolbar.update(makeState({ uiLanguage: 'en' }));
    expect(closeBtn.textContent).toBe('Esc');
    expect(closeBtn.querySelector('.uicx-kbd')).toBeNull();

    toolbar.destroy();
  });

  it('uses consistent 24x24 optical grid and stroke-width across toolbar icon buttons', () => {
    const toolbar = new ToolbarUI(makeCallbacks());
    document.body.append(toolbar.el);

    const iconSvgs = Array.from(toolbar.el.querySelectorAll<SVGSVGElement>('.uicx-icon-btn svg'));
    expect(iconSvgs).toHaveLength(3);
    for (const svg of iconSvgs) {
      expect(svg.getAttribute('viewBox')).toBe('0 0 24 24');
      expect(svg.getAttribute('stroke-width')).toBe('2');
    }

    const helpOuterCircle = toolbar.helpBtn.querySelector('circle');
    expect(helpOuterCircle?.getAttribute('r')).toBe('10');

    const settingsPath = toolbar.settingsBtn.querySelector('path')?.getAttribute('d') ?? '';
    expect(settingsPath).toContain('M12.22 2h-.44');
    expect(settingsPath).not.toContain('V21');

    toolbar.destroy();
  });
});
