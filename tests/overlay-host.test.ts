import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  configureOverlayHost,
  findActiveModalDialog,
  syncOverlayHostLayer,
} from '../src/content/overlay-host';

function attachPopoverMock(el: HTMLElement) {
  let open = false;
  const showPopover = vi.fn(() => {
    open = true;
  });
  const hidePopover = vi.fn(() => {
    open = false;
  });
  Object.defineProperty(el, 'popover', {
    configurable: true,
    get: () => el.getAttribute('popover'),
    set: (v: string | null) => {
      if (v === null) el.removeAttribute('popover');
      else el.setAttribute('popover', v);
    },
  });
  (el as unknown as { showPopover: () => void }).showPopover = showPopover;
  (el as unknown as { hidePopover: () => void }).hidePopover = hidePopover;
  const origMatches = el.matches.bind(el);
  el.matches = (selector: string) => {
    if (selector === ':popover-open') return open;
    return origMatches(selector);
  };
  return { showPopover, hidePopover, isOpen: () => open };
}

describe('overlay-host top-layer & modal dialog management', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    document.getElementById('uicx-root')?.remove();
  });

  it('configures manual popover attributes and resets UA popover styles', () => {
    const host = document.createElement('div');
    attachPopoverMock(host);

    configureOverlayHost(host);

    expect(host.getAttribute('popover')).toBe('manual');
    expect(host.style.position).toBe('fixed');
    expect(host.style.pointerEvents).toBe('none');
    expect(host.style.zIndex).toBe('2147483647');
    expect(host.style.margin).toBe('0px');
    expect(host.style.padding).toBe('0px');
    expect(host.style.background).toBe('transparent');
  });

  it('mounts host onto documentElement and promotes via showPopover when no modal dialog is open', () => {
    const host = document.createElement('div');
    host.id = 'uicx-root';
    const pop = attachPopoverMock(host);
    configureOverlayHost(host);

    syncOverlayHostLayer(host, document);

    expect(host.parentElement).toBe(document.documentElement);
    expect(pop.showPopover).toHaveBeenCalledTimes(1);
    expect(pop.isOpen()).toBe(true);
  });

  it('mounts host inside topmost modal dialog so overlay is not inert, then restores to documentElement when closed', () => {
    const dialog1 = document.createElement('dialog');
    const dialog2 = document.createElement('dialog');
    document.body.append(dialog1, dialog2);

    const origQsa = document.querySelectorAll.bind(document);
    let activeModals: Element[] = [dialog1, dialog2];
    const spy = vi.spyOn(document, 'querySelectorAll').mockImplementation((sel: string) => {
      if (sel === 'dialog:modal') {
        return activeModals as unknown as NodeListOf<Element>;
      }
      return origQsa(sel);
    });

    try {
      expect(findActiveModalDialog(document)).toBe(dialog2);

      const host = document.createElement('div');
      host.id = 'uicx-root';
      const pop = attachPopoverMock(host);
      configureOverlayHost(host);

      syncOverlayHostLayer(host, document);
      expect(host.parentElement).toBe(dialog2);
      expect(pop.isOpen()).toBe(true);

      // Modal closes -> host returns to documentElement
      activeModals = [];
      syncOverlayHostLayer(host, document);
      expect(host.parentElement).toBe(document.documentElement);
      expect(pop.isOpen()).toBe(true);
    } finally {
      spy.mockRestore();
    }
  });

  it('re-promotes popover to top of top-layer when forceReopen is true', () => {
    const host = document.createElement('div');
    host.id = 'uicx-root';
    const pop = attachPopoverMock(host);
    configureOverlayHost(host);

    syncOverlayHostLayer(host, document);
    expect(pop.showPopover).toHaveBeenCalledTimes(1);
    expect(pop.hidePopover).toHaveBeenCalledTimes(0);

    syncOverlayHostLayer(host, document, { forceReopen: true });
    expect(pop.hidePopover).toHaveBeenCalledTimes(1);
    expect(pop.showPopover).toHaveBeenCalledTimes(2);
  });

  it('falls back cleanly when Popover API is not supported', () => {
    const host = document.createElement('div');
    host.id = 'uicx-root';
    configureOverlayHost(host);

    expect(() => syncOverlayHostLayer(host, document)).not.toThrow();
    expect(host.parentElement).toBe(document.documentElement);
  });
});
