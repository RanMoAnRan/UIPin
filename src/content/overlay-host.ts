export interface SyncOverlayHostOptions {
  forceReopen?: boolean;
}

type PopoverElement = HTMLElement & {
  popover?: string | null;
  showPopover?: () => void;
  hidePopover?: () => void;
};

function supportsPopoverApi(el: HTMLElement): el is PopoverElement {
  const candidate = el as PopoverElement;
  return (
    'popover' in candidate &&
    typeof candidate.showPopover === 'function' &&
    typeof candidate.hidePopover === 'function'
  );
}

function isPopoverOpen(el: HTMLElement): boolean {
  try {
    return el.matches(':popover-open');
  } catch {
    return false;
  }
}

export function configureOverlayHost(host: HTMLElement): void {
  if (supportsPopoverApi(host)) {
    try {
      host.setAttribute('popover', 'manual');
    } catch {
      // Ignore if host rejects popover attribute
    }
  }

  host.style.position = 'fixed';
  host.style.inset = '0';
  host.style.width = '100vw';
  host.style.height = '100vh';
  host.style.maxWidth = 'none';
  host.style.maxHeight = 'none';
  host.style.margin = '0';
  host.style.padding = '0';
  host.style.border = '0';
  host.style.background = 'transparent';
  host.style.overflow = 'visible';
  host.style.pointerEvents = 'none';
  host.style.zIndex = '2147483647';
}

export function findActiveModalDialog(
  doc: Document = document,
  ignoreHost?: Element | null
): HTMLDialogElement | null {
  try {
    const modals = Array.from(doc.querySelectorAll('dialog:modal'));
    for (let i = modals.length - 1; i >= 0; i -= 1) {
      const el = modals[i];
      if (!el) continue;
      if (ignoreHost && (el === ignoreHost || ignoreHost.contains(el))) continue;
      return el as HTMLDialogElement;
    }
  } catch {
    // :modal selector may be unsupported in older engines / test DOMs
  }
  return null;
}

export function syncOverlayHostLayer(
  host: HTMLElement,
  doc: Document = document,
  options: SyncOverlayHostOptions = {}
): void {
  const modalDialog = findActiveModalDialog(doc, host);
  const targetParent: Element = modalDialog ?? doc.documentElement;
  if (!targetParent) return;

  const isFocusedInsideHost = doc.activeElement === host;
  const activeShadowEl =
    isFocusedInsideHost && host.shadowRoot?.activeElement instanceof HTMLElement
      ? host.shadowRoot.activeElement
      : null;

  const parentChanged = host.parentElement !== targetParent;
  const needsReorderAtRoot =
    !modalDialog &&
    !isFocusedInsideHost &&
    targetParent === doc.documentElement &&
    doc.documentElement.lastElementChild !== host;

  if (parentChanged || needsReorderAtRoot) {
    targetParent.appendChild(host);
  }

  if (supportsPopoverApi(host)) {
    const open = isPopoverOpen(host);
    try {
      if (open && options.forceReopen && !isFocusedInsideHost) {
        host.hidePopover?.();
        host.showPopover?.();
      } else if (!open) {
        host.showPopover?.();
      }
    } catch {
      // Ignore InvalidStateError if host is temporarily disconnected or unsupported
    }
  }

  if (activeShadowEl && activeShadowEl.isConnected && doc.activeElement !== host) {
    try {
      activeShadowEl.focus({ preventScroll: true });
    } catch {
      // Ignore focus restoration errors
    }
  }
}
