import { DEFAULT_SETTINGS } from '../shared/constants';
import { getUiStrings, type UiStrings } from '../shared/i18n';
import { formatPrompt } from '../shared/prompt-formatter';
import { loadSettings, normalizePageKey, saveSettings } from '../shared/storage';
import type {
  AnnotationItem,
  CaptureVisibleTabResponse,
  DetailLevel,
  ElementSnapshot,
  ExtensionSettings,
  FrameworkInfo,
  MoveSpacingSnapshot,
  PageContextInfo,
  RectBox,
  RuntimeMessage,
  UiLanguage,
} from '../shared/types';
import { probeFrameworkInfo } from './framework-probe';
import { MarkerRenderer } from './marker-renderer';
import { MediaPauser } from './media-pauser';
import {
  collectMoveReferences,
  computeMoveGuides,
  type MoveReferenceRect,
} from './move-guides';
import { isStyleableElement, MovedElementManager } from './move-manager';
import { configureOverlayHost, syncOverlayHostLayer } from './overlay-host';
import { OVERLAY_STYLES } from './overlay-styles';
import {
  copyImageOnlyToClipboard,
  copyPromptToClipboard,
  copyTextOnlyToClipboard,
  cropScreenshotDataUrl,
  downloadScreenshotsAsPng,
  type LabeledScreenshot,
} from './screenshot';
import {
  extractElementSnapshot,
  getDeepTargetElementAt,
  getElementViewportRect,
  isPointOnTextCharacter,
  querySelectorDeep,
} from './selector';
import { resolveShortcutAction } from './shortcuts';
import { ConfirmDialogUI } from './ui-confirm-dialog';
import { PopoverUI } from './ui-popover';
import { ReviewDrawerUI } from './ui-review-drawer';
import { SettingsPopoverUI } from './ui-settings-popover';
import { ToolbarUI } from './ui-toolbar';

declare global {
  interface Window {
    __UICX_CONTENT_CONTROLLER__?: AnnotatorController;
  }
}

interface FrameMouseContext {
  doc: Document;
  win: Window;
  localX: number;
  localY: number;
  offsetX: number;
  offsetY: number;
}

type ProxiedMouseEvent = MouseEvent & { __uicxFrameCtx?: FrameMouseContext };

function getPageContext(): PageContextInfo {
  return {
    url: location.href,
    title: document.title,
    viewportWidth: window.innerWidth,
    viewportHeight: window.innerHeight,
    devicePixelRatio: window.devicePixelRatio || 1,
    scrollX: window.scrollX,
    scrollY: window.scrollY,
    userAgent: navigator.userAgent,
  };
}

class AnnotatorController {
  private active = false;
  private sessionId = 0;
  private host: HTMLDivElement | null = null;

  private hoverBox!: HTMLDivElement;
  private hoverLabel!: HTMLDivElement;
  private regionBox!: HTMLDivElement;
  private multiBar!: HTMLDivElement;
  private multiBarText!: HTMLSpanElement;
  private confirmMultiBtn!: HTMLButtonElement;
  private cancelMultiBtn!: HTMLButtonElement;
  private toastEl!: HTMLDivElement;

  private markerRenderer!: MarkerRenderer;
  private moveManager = new MovedElementManager();
  private toolbar!: ToolbarUI;
  private popover!: PopoverUI;
  private reviewDrawer!: ReviewDrawerUI;
  private settingsPopover!: SettingsPopoverUI;
  private confirmDialog!: ConfirmDialogUI;

  private pauser = new MediaPauser();
  private items: AnnotationItem[] = [];
  private settings: ExtensionSettings = { ...DEFAULT_SETTINGS };
  private manualPrompt: string | null = null;

  private regionMode = false;
  private moveMode = false;
  private markersHidden = false;
  private reviewOpen = false;
  private settingsOpen = false;

  private multiSelected: Element[] = [];
  private hoveredEl: Element | null = null;
  private hoverAncestryStack: Element[] = [];
  private hoverAdjustedByKey = false;
  private fwHoverCache = new WeakMap<Element, FrameworkInfo | null>();
  private hoverProbeSeq = 0;
  private currentPageKey = '';
  private routeCheckTimer: number | null = null;
  private iframeCleanups: Array<() => void> = [];
  private domLayerObserver: MutationObserver | null = null;
  private layerSyncRafId: number | null = null;
  private layerSyncForceReopen = false;
  private iframeRescanPending = false;
  private systemThemeMql: MediaQueryList | null = null;
  private toastTimer: number | null = null;
  private rafId: number | null = null;

  // Pointer gesture state
  private pointerDown = false;
  private pointerDownTarget: Element | null = null;
  private pointerStartX = 0;
  private pointerStartY = 0;
  private pointerStartedOnText = false;
  private pointerAltKey = false;
  private altHeld = false;
  private draggingRegion = false;
  private regionRect: RectBox | null = null;

  private moveDragSource: Element | null = null;
  private moveSourceRect: RectBox | null = null;
  private moveReferences: MoveReferenceRect[] = [];
  private moveBaseOffset = { dx: 0, dy: 0 };
  private moveDragging = false;
  private pendingMoveSource: Element | null = null;
  private suppressNextClick = false;

  private get t(): UiStrings {
    return getUiStrings(this.settings.uiLanguage);
  }

  private isSessionValid(session: number): boolean {
    return this.active && this.sessionId === session;
  }

  async toggle(): Promise<{ active: boolean; count: number; uiLanguage: UiLanguage }> {
    if (this.active) {
      this.deactivate();
      return { active: false, count: 0, uiLanguage: this.settings.uiLanguage };
    }
    await this.activate();
    return {
      active: this.active,
      count: this.items.length,
      uiLanguage: this.settings.uiLanguage,
    };
  }

  private async activate(): Promise<void> {
    const session = ++this.sessionId;
    this.active = true;
    this.regionMode = false;
    this.moveMode = false;
    this.markersHidden = false;
    this.reviewOpen = false;
    this.settingsOpen = false;
    this.manualPrompt = null;
    this.multiSelected = [];
    this.hoverAncestryStack = [];
    this.hoverAdjustedByKey = false;

    const settings = await loadSettings();
    if (!this.isSessionValid(session)) return;

    this.settings = settings;
    this.items = [];
    this.currentPageKey = normalizePageKey(location.href);

    this.mountShadowUI();
    this.applyTheme();
    this.bindEvents();
    this.bindIframeListeners();
    this.startDomLayerObserver();
    this.startRouteWatcher();
    this.refreshAllUI();
    this.syncBadge();
    this.showToast(this.t.toastActivated);
  }

  private deactivate(): void {
    this.sessionId += 1;
    this.active = false;
    this.moveMode = false;
    this.moveDragging = false;
    this.altHeld = false;
    this.pointerAltKey = false;
    this.moveDragSource = null;
    this.moveSourceRect = null;
    this.moveReferences = [];
    this.pendingMoveSource = null;
    this.moveManager.restoreAll();
    this.items = [];
    this.manualPrompt = null;
    this.settingsOpen = false;
    this.stopRouteWatcher();
    this.stopDomLayerObserver();
    this.unbindIframeListeners();
    this.pointerDownTarget = null;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
      this.toastTimer = null;
    }
    if (this.systemThemeMql) {
      this.systemThemeMql.removeEventListener('change', this.onSystemThemeChange);
      this.systemThemeMql = null;
    }
    this.syncBodyDragState();
    this.pauser.resume();
    this.unbindEvents();
    this.toolbar?.destroy();
    this.popover?.destroy();
    this.host?.remove();
    this.host = null;
    this.multiSelected = [];
    this.hoveredEl = null;
    this.hoverAncestryStack = [];
    this.hoverAdjustedByKey = false;
    this.syncBadge();
  }

  private onSystemThemeChange = (): void => {
    if (this.active && this.settings.theme === 'system') {
      this.applyTheme();
    }
  };

  private applyTheme(): void {
    if (!this.host) return;
    if (!this.systemThemeMql && typeof window.matchMedia === 'function') {
      this.systemThemeMql = window.matchMedia('(prefers-color-scheme: light)');
      this.systemThemeMql.addEventListener('change', this.onSystemThemeChange);
    }
    const useLight =
      this.settings.theme === 'light' ||
      (this.settings.theme === 'system' && Boolean(this.systemThemeMql?.matches));
    this.host.classList.toggle('uicx-light', useLight);
  }

  private bindIframeListeners(): void {
    this.unbindIframeListeners();
    const iframes = Array.from(document.querySelectorAll('iframe'));
    for (const frame of iframes) {
      let win: Window | null = null;
      let doc: Document | null = null;
      try {
        win = frame.contentWindow;
        doc = frame.contentDocument;
        if (!win || !doc) continue;
      } catch {
        continue;
      }

      const capturedWin = win;
      const capturedDoc = doc;

      const toTopMouse = (e: MouseEvent): ProxiedMouseEvent => {
        const rect = frame.getBoundingClientRect();
        const offsetX = rect.left + (frame.clientLeft || 0);
        const offsetY = rect.top + (frame.clientTop || 0);
        const topX = offsetX + e.clientX;
        const topY = offsetY + e.clientY;
        const frameCtx: FrameMouseContext = {
          doc: capturedDoc,
          win: capturedWin,
          localX: e.clientX,
          localY: e.clientY,
          offsetX,
          offsetY,
        };
        return new Proxy(e, {
          get(target, prop) {
            if (prop === 'clientX') return topX;
            if (prop === 'clientY') return topY;
            if (prop === '__uicxFrameCtx') return frameCtx;
            const val = Reflect.get(target, prop, target);
            return typeof val === 'function' ? val.bind(target) : val;
          },
        }) as ProxiedMouseEvent;
      };

      const onMove = (e: MouseEvent) => this.onMouseMove(toTopMouse(e));
      const onPDown = (e: PointerEvent) => this.onPointerDown(toTopMouse(e));
      const onPUp = (e: PointerEvent) => this.onPointerUp(toTopMouse(e));
      const onDown = (e: MouseEvent) => this.onMouseDown(toTopMouse(e));
      const onUp = (e: MouseEvent) => this.onMouseUp(toTopMouse(e));
      const onClk = (e: MouseEvent) => this.onClick(toTopMouse(e));
      const onKey = (e: KeyboardEvent) => this.onKeyDown(e);
      const onScr = () => this.onViewportChange();

      capturedWin.addEventListener('mousemove', onMove, true);
      capturedWin.addEventListener('pointerdown', onPDown, true);
      capturedWin.addEventListener('pointerup', onPUp, true);
      capturedWin.addEventListener('mousedown', onDown, true);
      capturedWin.addEventListener('mouseup', onUp, true);
      capturedWin.addEventListener('click', onClk, true);
      capturedWin.addEventListener('keydown', onKey, true);
      capturedWin.addEventListener('scroll', onScr, true);

      this.iframeCleanups.push(() => {
        try {
          capturedWin.removeEventListener('mousemove', onMove, true);
          capturedWin.removeEventListener('pointerdown', onPDown, true);
          capturedWin.removeEventListener('pointerup', onPUp, true);
          capturedWin.removeEventListener('mousedown', onDown, true);
          capturedWin.removeEventListener('mouseup', onUp, true);
          capturedWin.removeEventListener('click', onClk, true);
          capturedWin.removeEventListener('keydown', onKey, true);
          capturedWin.removeEventListener('scroll', onScr, true);
        } catch {
          // Iframe may have been detached or navigated cross-origin
        }
      });
    }
  }

  private unbindIframeListeners(): void {
    for (const cleanup of this.iframeCleanups) {
      cleanup();
    }
    this.iframeCleanups = [];
  }

  private scheduleOverlayLayerSync(forceReopen = false, rescanIframes = false): void {
    if (!this.active || !this.host) return;
    if (forceReopen) this.layerSyncForceReopen = true;
    if (rescanIframes) this.iframeRescanPending = true;
    if (this.layerSyncRafId !== null) return;
    this.layerSyncRafId = requestAnimationFrame(() => {
      this.layerSyncRafId = null;
      const shouldForce = this.layerSyncForceReopen;
      const shouldRescan = this.iframeRescanPending;
      this.layerSyncForceReopen = false;
      this.iframeRescanPending = false;
      if (!this.active || !this.host) return;
      syncOverlayHostLayer(this.host, document, { forceReopen: shouldForce });
      if (shouldRescan) {
        this.bindIframeListeners();
      }
    });
  }

  private startDomLayerObserver(): void {
    this.stopDomLayerObserver();
    if (typeof MutationObserver === 'undefined') return;

    const isRelevantNode = (node: Node): { layer: boolean; iframe: boolean } => {
      if (!(node instanceof Element)) return { layer: false, iframe: false };
      if (this.host && (node === this.host || this.host.contains(node))) {
        return { layer: false, iframe: false };
      }
      const tag = node.tagName.toLowerCase();
      const isDialogOrPopover =
        tag === 'dialog' ||
        node.hasAttribute('popover') ||
        Boolean(node.querySelector?.('dialog, [popover]'));
      const isIframe = tag === 'iframe' || Boolean(node.querySelector?.('iframe'));
      const isRootPortal =
        node.parentElement === document.documentElement || node.parentElement === document.body;
      return {
        layer: isDialogOrPopover || isRootPortal,
        iframe: isIframe,
      };
    };

    this.domLayerObserver = new MutationObserver((records) => {
      if (!this.active || !this.host) return;
      let needsLayerSync = false;
      let forceReopen = false;
      let needsIframeRescan = false;

      for (const rec of records) {
        if (rec.target === this.host || this.host.contains(rec.target)) continue;
        if (rec.type === 'attributes') {
          if (rec.target instanceof Element) {
            const tag = rec.target.tagName.toLowerCase();
            if (tag === 'dialog' || rec.target.hasAttribute('popover')) {
              needsLayerSync = true;
              forceReopen = true;
            }
          }
          continue;
        }
        for (const node of rec.addedNodes) {
          const info = isRelevantNode(node);
          if (info.layer) {
            needsLayerSync = true;
            forceReopen = true;
          }
          if (info.iframe) needsIframeRescan = true;
        }
        for (const node of rec.removedNodes) {
          const info = isRelevantNode(node);
          if (info.layer) needsLayerSync = true;
          if (info.iframe) needsIframeRescan = true;
        }
      }

      if (needsLayerSync || needsIframeRescan) {
        this.scheduleOverlayLayerSync(forceReopen, needsIframeRescan);
      }
    });

    this.domLayerObserver.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['open', 'popover'],
    });
  }

  private stopDomLayerObserver(): void {
    if (this.domLayerObserver) {
      this.domLayerObserver.disconnect();
      this.domLayerObserver = null;
    }
    if (this.layerSyncRafId !== null) {
      cancelAnimationFrame(this.layerSyncRafId);
      this.layerSyncRafId = null;
    }
    this.layerSyncForceReopen = false;
    this.iframeRescanPending = false;
  }

  private startRouteWatcher(): void {
    this.stopRouteWatcher();
    window.addEventListener('popstate', this.onPossibleRouteChange);
    window.addEventListener('hashchange', this.onPossibleRouteChange);
    this.routeCheckTimer = window.setInterval(this.onPossibleRouteChange, 600);
  }

  private stopRouteWatcher(): void {
    window.removeEventListener('popstate', this.onPossibleRouteChange);
    window.removeEventListener('hashchange', this.onPossibleRouteChange);
    if (this.routeCheckTimer !== null) {
      window.clearInterval(this.routeCheckTimer);
      this.routeCheckTimer = null;
    }
  }

  private onPossibleRouteChange = (): void => {
    if (!this.active) return;
    const nextKey = normalizePageKey(location.href);
    if (nextKey === this.currentPageKey) return;
    this.currentPageKey = nextKey;
    this.handleRouteChanged();
  };

  private handleRouteChanged(): void {
    this.popover.hide();
    this.pendingMoveSource = null;
    this.moveManager.restoreAll();
    this.clearMultiSelection();
    this.manualPrompt = null;
    this.hideHover();
    this.bindIframeListeners();
    if (!this.active) return;
    this.items = [];
    this.syncBadge();
    this.refreshAllUI();
  }

  private mountShadowUI(): void {
    const existing = document.getElementById('uicx-root');
    existing?.remove();

    const host = document.createElement('div');
    host.id = 'uicx-root';
    configureOverlayHost(host);

    const shadow = host.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = OVERLAY_STYLES;
    shadow.appendChild(style);

    this.hoverBox = document.createElement('div');
    this.hoverBox.className = 'uicx-hover-box';

    this.hoverLabel = document.createElement('div');
    this.hoverLabel.className = 'uicx-hover-label';

    this.regionBox = document.createElement('div');
    this.regionBox.className = 'uicx-region-box';

    this.markerRenderer = new MarkerRenderer();

    // Multi-select confirmation bar
    this.multiBar = document.createElement('div');
    this.multiBar.className = 'uicx-multi-bar';
    this.multiBarText = document.createElement('span');
    this.confirmMultiBtn = document.createElement('button');
    this.confirmMultiBtn.type = 'button';
    this.confirmMultiBtn.className = 'uicx-btn primary';
    this.confirmMultiBtn.textContent = this.t.multiConfirmBtn;
    this.confirmMultiBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      void this.openMultiSelectPopover();
    });
    this.cancelMultiBtn = document.createElement('button');
    this.cancelMultiBtn.type = 'button';
    this.cancelMultiBtn.className = 'uicx-btn';
    this.cancelMultiBtn.textContent = this.t.multiCancelBtn;
    this.cancelMultiBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.clearMultiSelection();
    });
    this.multiBar.append(this.multiBarText, this.confirmMultiBtn, this.cancelMultiBtn);

    const closeReviewFirst = <T extends unknown[]>(fn: (...args: T) => void) => (...args: T) => {
      if (this.reviewOpen) {
        this.reviewOpen = false;
      }
      fn(...args);
    };

    this.toolbar = new ToolbarUI({
      onToggleRegionMode: closeReviewFirst(() => this.toggleRegionMode()),
      onToggleMoveMode: closeReviewFirst(() => this.toggleMoveMode()),
      onTogglePause: closeReviewFirst(() => this.togglePause()),
      onToggleHideMarkers: closeReviewFirst(() => this.toggleHideMarkers()),
      onChangeDetailLevel: closeReviewFirst((lvl) => void this.changeDetailLevel(lvl)),
      onToggleReview: () => this.toggleReview(),
      onToggleSettings: closeReviewFirst(() => this.toggleSettings()),
      onCopy: closeReviewFirst(() => {
        this.refreshAllUI();
        void this.copyPrompt();
      }),
      onClearAll: closeReviewFirst(() => {
        this.refreshAllUI();
        void this.clearAll();
      }),
      onToggleCollapse: (collapsed) => {
        if (collapsed && this.settingsOpen) {
          this.settingsOpen = false;
          this.refreshAllUI();
        }
      },
      onClose: () => this.deactivate(),
    });

    this.settingsPopover = new SettingsPopoverUI({
      onUpdateSettings: (patch) => void this.updateSettings(patch),
      onClose: () => {
        this.settingsOpen = false;
        this.refreshAllUI();
      },
    });

    this.popover = new PopoverUI();
    this.confirmDialog = new ConfirmDialogUI();

    this.reviewDrawer = new ReviewDrawerUI({
      onClose: () => {
        this.reviewOpen = false;
        this.refreshAllUI();
      },
      onUpdateItem: (id, patch) => this.updateItem(id, patch),
      onUpdateItemCommentLive: (id, comment) => this.updateItemCommentLive(id, comment),
      onRemoveScreenshotImage: (id) => this.removeScreenshotImage(id),
      onClearScreenshotDescription: (id) => this.updateItem(id, { comment: '' }),
      onCopySingleScreenshot: (id) => void this.copySingleScreenshot(id),
      onDownloadSingleScreenshot: (id) => void this.downloadSingleScreenshot(id),
      onDeleteItem: (id) => this.deleteItem(id),
      onFocusItem: (id) => this.focusItem(id),
      onChangeDetailLevel: (lvl) => void this.changeDetailLevel(lvl),
      onManualPromptEdit: (text) => this.handleManualPromptEdit(text),
      onDiscardManualEdit: () => {
        this.manualPrompt = null;
        this.syncPromptOnlyUI();
        this.showToast(this.t.toastDiscardedManual);
      },
      onCopy: () => void this.copyPrompt(),
      onCopyTextOnly: () => void this.copyPromptTextOnly(),
      onDownloadAllScreenshots: () => void this.downloadAllScreenshots(),
    });

    this.toastEl = document.createElement('div');
    this.toastEl.className = 'uicx-toast';

    shadow.append(
      this.hoverBox,
      this.hoverLabel,
      this.regionBox,
      this.markerRenderer.moveSvg,
      this.markerRenderer.guidesLayer,
      this.markerRenderer.moveGhost,
      this.markerRenderer.moveBadge,
      this.markerRenderer.multiLayer,
      this.markerRenderer.markersLayer,
      this.markerRenderer.pinTooltip,
      this.multiBar,
      this.toolbar.el,
      this.toolbar.detailMenu,
      this.toolbar.helpPopover,
      this.settingsPopover.el,
      this.popover.el,
      this.reviewDrawer.el,
      this.confirmDialog.el,
      this.toastEl
    );

    this.host = host;
    syncOverlayHostLayer(host, document);
  }

  private isInsideOverlay(event: Event): boolean {
    if (!this.host) return false;
    return event.composedPath().includes(this.host);
  }

  private bindEvents(): void {
    window.addEventListener('mousemove', this.onMouseMove, true);
    window.addEventListener('pointerdown', this.onPointerDown, true);
    window.addEventListener('pointerup', this.onPointerUp, true);
    window.addEventListener('mousedown', this.onMouseDown, true);
    window.addEventListener('mouseup', this.onMouseUp, true);
    window.addEventListener('click', this.onClick, true);
    window.addEventListener('focusin', this.onFocusIn, true);
    window.addEventListener('focus', this.onFocus, true);
    window.addEventListener('toggle', this.onToggleEvent, true);
    window.addEventListener('dragstart', this.onDragStart, true);
    window.addEventListener('selectstart', this.onSelectStart, true);
    window.addEventListener('keydown', this.onKeyDown, true);
    window.addEventListener('keyup', this.onKeyUp, true);
    window.addEventListener('blur', this.onWindowBlur);
    window.addEventListener('scroll', this.onViewportChange, true);
    window.addEventListener('resize', this.onViewportChange, true);
  }

  private unbindEvents(): void {
    window.removeEventListener('mousemove', this.onMouseMove, true);
    window.removeEventListener('pointerdown', this.onPointerDown, true);
    window.removeEventListener('pointerup', this.onPointerUp, true);
    window.removeEventListener('mousedown', this.onMouseDown, true);
    window.removeEventListener('mouseup', this.onMouseUp, true);
    window.removeEventListener('click', this.onClick, true);
    window.removeEventListener('focusin', this.onFocusIn, true);
    window.removeEventListener('focus', this.onFocus, true);
    window.removeEventListener('toggle', this.onToggleEvent, true);
    window.removeEventListener('dragstart', this.onDragStart, true);
    window.removeEventListener('selectstart', this.onSelectStart, true);
    window.removeEventListener('keydown', this.onKeyDown, true);
    window.removeEventListener('keyup', this.onKeyUp, true);
    window.removeEventListener('blur', this.onWindowBlur);
    window.removeEventListener('scroll', this.onViewportChange, true);
    window.removeEventListener('resize', this.onViewportChange, true);
  }

  private onToggleEvent = (e: Event): void => {
    if (!this.active || !this.host) return;
    if (e.target === this.host || (e.target instanceof Node && this.host.contains(e.target))) {
      return;
    }
    this.scheduleOverlayLayerSync(true);
  };

  private onFocusIn = (e: FocusEvent): void => {
    if (!this.active) return;
    if (this.isInsideOverlay(e)) {
      e.stopPropagation();
      e.stopImmediatePropagation();
    }
  };

  private onFocus = (e: FocusEvent): void => {
    if (!this.active) return;
    if (!this.isInsideOverlay(e)) return;
    const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
    const origin = path[0];
    if (origin instanceof HTMLElement && origin.classList.contains('uicx-marker')) {
      return;
    }
    e.stopPropagation();
    e.stopImmediatePropagation();
  };

  private onPointerDown = (e: ProxiedMouseEvent): void => {
    if (!this.active || e.button !== 0) return;
    if (this.isInsideOverlay(e)) return;

    this.pointerDownTarget =
      this.hoverAdjustedByKey && this.hoveredEl
        ? this.hoveredEl
        : this.getTargetElementAt(e.clientX, e.clientY);

    // Block page pointerdown listeners (e.g. Radix / Headless UI / AntD / Element Plus)
    // so open dropdowns/popovers stay mounted until click completes.
    // Do NOT call preventDefault() so native text selection keeps working.
    e.stopPropagation();
    e.stopImmediatePropagation();
  };

  private onPointerUp = (e: ProxiedMouseEvent): void => {
    if (!this.active) return;
    if (this.isInsideOverlay(e)) return;
    if (this.pointerDown || this.moveDragging || this.pointerDownTarget !== null) {
      e.stopPropagation();
      e.stopImmediatePropagation();
    }
  };

  private onDragStart = (e: DragEvent): void => {
    if (!this.active) return;
    if (
      this.moveMode ||
      this.moveDragging ||
      this.regionMode ||
      this.draggingRegion ||
      this.pointerAltKey
    ) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  private onSelectStart = (e: Event): void => {
    if (!this.active) return;
    if (this.isInsideOverlay(e)) return;
    if (
      this.moveMode ||
      this.moveDragging ||
      this.regionMode ||
      this.draggingRegion ||
      this.pointerAltKey
    ) {
      e.preventDefault();
    }
  };

  private syncBodyDragState(): void {
    if (this.moveDragging) {
      document.documentElement.style.cursor = 'grabbing';
      document.documentElement.style.userSelect = 'none';
    } else if (this.moveMode) {
      document.documentElement.style.cursor = 'grab';
      document.documentElement.style.userSelect = 'none';
    } else if (this.regionMode || this.altHeld) {
      document.documentElement.style.cursor = 'crosshair';
      document.documentElement.style.userSelect = 'none';
    } else {
      document.documentElement.style.cursor = '';
      document.documentElement.style.userSelect = '';
    }
  }

  private armSuppressNextClick(): void {
    this.suppressNextClick = true;
    window.setTimeout(() => {
      this.suppressNextClick = false;
    }, 0);
  }

  private onViewportChange = (): void => {
    if (!this.active || this.rafId !== null) return;
    this.rafId = requestAnimationFrame(() => {
      this.rafId = null;
      if (!this.active) return;
      this.renderMarkers();
      this.renderMultiOutlines();
    });
  };

  private getTargetElementAt(x: number, y: number): Element | null {
    return getDeepTargetElementAt(x, y, this.host);
  }

  private renderHoverLabel(target: Element, rect: RectBox, fw?: FrameworkInfo | null): void {
    const tag = target.tagName.toLowerCase();
    const idPart = target.id ? `#${target.id}` : '';
    const clsRaw = target.getAttribute('class') || '';
    const clsPart = clsRaw
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((c) => `.${c}`)
      .join('');
    const baseText = `${this.moveMode ? this.t.hoverMovePrefix : ''}${tag}${idPart}${clsPart}`;

    this.hoverLabel.textContent = baseText;
    if (fw?.componentName) {
      const fwSpan = document.createElement('span');
      fwSpan.className = 'fw';
      fwSpan.textContent = `<${fw.componentName}>`;
      this.hoverLabel.appendChild(fwSpan);
    }

    this.hoverLabel.style.display = 'block';
    const labelTop = rect.y > 28 ? rect.y - 24 : rect.y + rect.height + 6;
    this.hoverLabel.style.left = `${Math.max(8, Math.min(window.innerWidth - 260, rect.x))}px`;
    this.hoverLabel.style.top = `${Math.max(8, Math.min(window.innerHeight - 28, labelTop))}px`;
  }

  private onMouseMove = (e: MouseEvent): void => {
    if (!this.active) return;

    if (this.moveDragging && this.moveDragSource && this.moveSourceRect) {
      e.preventDefault();
      const rawDx = Math.round(e.clientX - this.pointerStartX);
      const rawDy = Math.round(e.clientY - this.pointerStartY);
      const guideResult = computeMoveGuides(
        this.moveSourceRect,
        rawDx,
        rawDy,
        this.moveReferences,
        { snapThreshold: 5, snapEnabled: !e.altKey }
      );
      this.moveManager.applyVisualOffset(
        this.moveDragSource,
        this.moveBaseOffset.dx + guideResult.snappedDx,
        this.moveBaseOffset.dy + guideResult.snappedDy,
        true
      );
      this.markerRenderer.renderMoveDragPreview(
        this.moveSourceRect,
        guideResult.snappedDx,
        guideResult.snappedDy,
        e.clientX,
        e.clientY,
        this.settings.uiLanguage,
        guideResult
      );
      return;
    }

    if (this.pointerDown) {
      const dx = e.clientX - this.pointerStartX;
      const dy = e.clientY - this.pointerStartY;
      const dist = Math.hypot(dx, dy);

      const dragThreshold = this.regionMode || this.pointerAltKey || e.altKey ? 4 : 12;
      if (
        !this.draggingRegion &&
        !this.moveMode &&
        dist > dragThreshold &&
        (this.regionMode || this.pointerAltKey || e.altKey || !this.pointerStartedOnText)
      ) {
        this.draggingRegion = true;
        window.getSelection()?.removeAllRanges();
      }

      if (this.draggingRegion) {
        e.preventDefault();
        const left = Math.min(this.pointerStartX, e.clientX);
        const top = Math.min(this.pointerStartY, e.clientY);
        const width = Math.abs(e.clientX - this.pointerStartX);
        const height = Math.abs(e.clientY - this.pointerStartY);
        this.regionRect = { x: left, y: top, width, height };
        this.regionBox.style.display = 'block';
        this.regionBox.style.left = `${left}px`;
        this.regionBox.style.top = `${top}px`;
        this.regionBox.style.width = `${width}px`;
        this.regionBox.style.height = `${height}px`;
        this.hideHover();
        return;
      }
    }

    if (this.isInsideOverlay(e) || this.popover.isOpen() || this.reviewOpen || this.settingsOpen) {
      this.hideHover();
      return;
    }

    if (this.regionMode) {
      this.hideHover();
      return;
    }

    const target = this.getTargetElementAt(e.clientX, e.clientY);
    if (!target) {
      this.hideHover();
      return;
    }

    if (target !== this.hoveredEl) {
      this.hoverAncestryStack = [];
      this.hoverAdjustedByKey = false;
    }
    this.highlightHoverTarget(target);
  };

  private highlightHoverTarget(target: Element): void {
    this.hoveredEl = target;
    const rect = getElementViewportRect(target);
    this.hoverBox.style.display = 'block';
    this.hoverBox.style.left = `${rect.x}px`;
    this.hoverBox.style.top = `${rect.y}px`;
    this.hoverBox.style.width = `${rect.width}px`;
    this.hoverBox.style.height = `${rect.height}px`;
    this.hoverBox.style.borderColor = this.moveMode ? '#F59E0B' : '#3B82F6';

    const cachedFw = this.fwHoverCache.get(target);
    this.renderHoverLabel(target, rect, cachedFw);

    if (!this.fwHoverCache.has(target)) {
      const seq = ++this.hoverProbeSeq;
      // Avoid expensive full-tree deep scans during hover; deep scan happens on click/selection
      void probeFrameworkInfo(target, { allowDeep: false }).then((fw) => {
        if (fw !== undefined || target.getRootNode() === document) {
          this.fwHoverCache.set(target, fw ?? null);
        }
        if (this.active && this.hoveredEl === target && this.hoverProbeSeq === seq && fw) {
          this.renderHoverLabel(target, getElementViewportRect(target), fw);
        }
      });
    }
  }

  private getParentForSelection(el: Element): Element | null {
    const parent = el.parentElement;
    if (parent && parent !== document.body && parent !== document.documentElement) {
      const ownerDoc = el.ownerDocument;
      if (!ownerDoc || (parent !== ownerDoc.body && parent !== ownerDoc.documentElement)) {
        return parent;
      }
    }

    const rootNode: Node | null = typeof el.getRootNode === 'function' ? el.getRootNode() : null;
    if (typeof ShadowRoot !== 'undefined' && rootNode instanceof ShadowRoot) {
      return rootNode.host;
    }

    const ownerDoc = el.ownerDocument;
    if (ownerDoc && ownerDoc !== document) {
      try {
        const frameEl = ownerDoc.defaultView?.frameElement;
        if (frameEl instanceof Element) return frameEl;
      } catch {
        // Cross-origin frame
      }
    }
    return null;
  }

  private stepHoverParent(): void {
    if (!this.hoveredEl) return;
    const parent = this.getParentForSelection(this.hoveredEl);
    if (!parent) {
      this.showToast(this.t.toastReachedOuterContainer);
      return;
    }
    this.hoverAncestryStack.push(this.hoveredEl);
    this.hoverAdjustedByKey = true;
    this.highlightHoverTarget(parent);
  }

  private stepHoverChild(): void {
    const child = this.hoverAncestryStack.pop();
    if (!child) return;
    this.hoverAdjustedByKey = this.hoverAncestryStack.length > 0;
    this.highlightHoverTarget(child);
  }

  private onMouseDown = (e: ProxiedMouseEvent): void => {
    if (!this.active || e.button !== 0) return;

    const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
    const insideOverlay = this.isInsideOverlay(e);
    let dismissedFloating = false;

    if (
      this.settingsOpen &&
      !path.includes(this.settingsPopover.el) &&
      !path.includes(this.toolbar.settingsBtn)
    ) {
      this.settingsOpen = false;
      this.refreshAllUI();
      dismissedFloating = true;
    }

    if (
      this.toolbar.isHelpOpen() &&
      !path.includes(this.toolbar.helpPopover) &&
      !path.includes(this.toolbar.helpBtn)
    ) {
      this.toolbar.closeHelp();
      dismissedFloating = true;
    }

    if (
      this.toolbar.isDetailMenuOpen() &&
      !path.includes(this.toolbar.detailMenu) &&
      !path.includes(this.toolbar.detailBtn)
    ) {
      this.toolbar.closeDetailMenu();
      dismissedFloating = true;
    }

    if (
      this.reviewOpen &&
      path.includes(this.toolbar.el) &&
      !path.includes(this.toolbar.reviewBtn) &&
      path.some((n) => n instanceof HTMLButtonElement && this.toolbar.el.contains(n))
    ) {
      this.reviewOpen = false;
      this.refreshAllUI();
    }

    if (dismissedFloating && !insideOverlay) {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      this.armSuppressNextClick();
      return;
    }

    if (insideOverlay) return;

    if (this.popover.isOpen()) {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      return;
    }

    if (this.manualPrompt !== null) {
      e.stopPropagation();
      e.stopImmediatePropagation();
      this.showToast(this.t.toastPromptLocked);
      return;
    }

    if (!this.pointerDownTarget) {
      this.pointerDownTarget =
        this.hoverAdjustedByKey && this.hoveredEl
          ? this.hoveredEl
          : this.getTargetElementAt(e.clientX, e.clientY);
    }

    // Stop page mousedown handlers from closing open dropdowns/popovers before click fires
    e.stopPropagation();
    e.stopImmediatePropagation();

    if (this.moveMode) {
      const target =
        this.hoverAdjustedByKey && this.hoveredEl
          ? this.hoveredEl
          : this.getTargetElementAt(e.clientX, e.clientY);
      if (target) {
        e.preventDefault();
        e.stopPropagation();
        this.hoverAncestryStack = [];
        this.hoverAdjustedByKey = false;
        this.moveDragSource = target;
        this.moveSourceRect = getElementViewportRect(target);
        this.moveReferences = collectMoveReferences(target, this.host);
        this.moveBaseOffset = this.moveManager.getSavedOffsetForElement(target, this.items);
        this.moveDragging = true;
        this.pointerStartX = e.clientX;
        this.pointerStartY = e.clientY;
        this.syncBodyDragState();
        this.hideHover();
      }
      return;
    }

    // Multi-select mode: Cmd+Shift+Click (Mac) or Ctrl+Shift+Click (Win/Linux/Mac)
    if (!this.regionMode && e.shiftKey && (e.metaKey || e.ctrlKey)) {
      const target =
        this.hoverAdjustedByKey && this.hoveredEl
          ? this.hoveredEl
          : this.getTargetElementAt(e.clientX, e.clientY);
      if (target) {
        e.preventDefault();
        e.stopPropagation();
        window.getSelection()?.removeAllRanges();
        this.hoverAncestryStack = [];
        this.hoverAdjustedByKey = false;
        this.armSuppressNextClick();
        this.toggleMultiSelectElement(target);
      }
      return;
    }

    this.pointerDown = true;
    this.pointerStartX = e.clientX;
    this.pointerStartY = e.clientY;
    this.pointerAltKey = e.altKey;
    this.draggingRegion = false;
    this.regionRect = null;

    const frameCtx = e.__uicxFrameCtx;
    this.pointerStartedOnText = frameCtx
      ? isPointOnTextCharacter(frameCtx.localX, frameCtx.localY, frameCtx.doc)
      : isPointOnTextCharacter(e.clientX, e.clientY);

    if (this.regionMode || e.altKey) {
      e.preventDefault();
      e.stopPropagation();
      window.getSelection()?.removeAllRanges();
      if (e.altKey) {
        document.documentElement.style.cursor = 'crosshair';
        document.documentElement.style.userSelect = 'none';
      }
    }
  };

  private onMouseUp = (e: ProxiedMouseEvent): void => {
    if (!this.active) return;

    if (this.moveDragging && this.moveDragSource && this.moveSourceRect) {
      e.stopPropagation();
      e.stopImmediatePropagation();
      const source = this.moveDragSource;
      const sourceRect = this.moveSourceRect;
      const baseOffset = this.moveBaseOffset;
      const refs = this.moveReferences;
      const rawDx = Math.round(e.clientX - this.pointerStartX);
      const rawDy = Math.round(e.clientY - this.pointerStartY);
      const guideResult = computeMoveGuides(sourceRect, rawDx, rawDy, refs, {
        snapThreshold: 5,
        snapEnabled: !e.altKey,
      });
      const dx = guideResult.snappedDx;
      const dy = guideResult.snappedDy;
      this.markerRenderer.clearMovePreview();
      this.moveDragging = false;
      this.moveDragSource = null;
      this.moveSourceRect = null;
      this.moveReferences = [];
      this.syncBodyDragState();
      this.armSuppressNextClick();

      if (Math.hypot(dx, dy) >= 8) {
        this.pendingMoveSource = source;
        this.moveManager.applyVisualOffset(source, baseOffset.dx + dx, baseOffset.dy + dy, false);
        void this.finishMoveAnnotation(
          source,
          sourceRect,
          dx,
          dy,
          e.clientX,
          e.clientY,
          guideResult.spacing
        );
      } else {
        this.moveManager.restoreElement(source);
        this.syncSavedMoveTransforms();
        this.showToast(this.t.toastMoveTooShort);
      }
      return;
    }

    if (!this.pointerDown) return;
    if (!this.isInsideOverlay(e)) {
      e.stopPropagation();
      e.stopImmediatePropagation();
    }
    this.pointerDown = false;
    const wasAltDrag = this.pointerAltKey;
    this.pointerAltKey = false;
    if (wasAltDrag) {
      this.syncBodyDragState();
    }

    if (this.draggingRegion && this.regionRect) {
      const rect = this.regionRect;
      this.draggingRegion = false;
      this.regionRect = null;
      this.regionBox.style.display = 'none';
      this.armSuppressNextClick();
      if (rect.width >= 12 && rect.height >= 12) {
        void this.finishRegionAnnotation(rect);
      }
      return;
    }

    // Check for text selection annotation (supports both top document and same-origin iframes)
    if (!this.isInsideOverlay(e) && !this.popover.isOpen() && !this.regionMode) {
      const frameCtx = e.__uicxFrameCtx;
      const targetWin = frameCtx?.win ?? window;
      const sel = targetWin.getSelection();
      const text = sel?.toString().trim() || '';
      if (text.length > 0 && sel && sel.rangeCount > 0) {
        const range = sel.getRangeAt(0);
        const containerNode = range.commonAncestorContainer;
        const containerEl =
          containerNode.nodeType === Node.ELEMENT_NODE
            ? (containerNode as Element)
            : containerNode.parentElement;
        if (containerEl && !this.host?.contains(containerEl)) {
          this.armSuppressNextClick();
          const rect = range.getBoundingClientRect();
          const anchorX = rect.width || rect.height ? rect.right + (frameCtx?.offsetX ?? 0) : e.clientX;
          const anchorY = rect.width || rect.height ? rect.bottom + (frameCtx?.offsetY ?? 0) : e.clientY;
          void this.openTextAnnotationPopover(containerEl, text, anchorX, anchorY, targetWin);
        }
      }
    }
  };

  private onClick = (e: MouseEvent): void => {
    if (!this.active) return;
    if (this.isInsideOverlay(e)) return;

    if (this.suppressNextClick) {
      this.suppressNextClick = false;
      this.pointerDownTarget = null;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      return;
    }

    if (this.popover.isOpen() || this.regionMode || this.moveMode) {
      this.pointerDownTarget = null;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      return;
    }

    if (this.manualPrompt !== null) {
      this.pointerDownTarget = null;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      this.showToast(this.t.toastPromptLocked);
      return;
    }

    const liveTarget = this.getTargetElementAt(e.clientX, e.clientY);
    const downTarget = this.pointerDownTarget;
    this.pointerDownTarget = null;

    let target: Element | null;
    if (this.hoverAdjustedByKey && this.hoveredEl) {
      target = this.hoveredEl;
    } else if (downTarget && downTarget !== liveTarget && !downTarget.isConnected) {
      target = downTarget;
    } else {
      target = liveTarget ?? downTarget;
    }
    if (!target) return;
    this.hoverAncestryStack = [];
    this.hoverAdjustedByKey = false;

    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();

    // Multi-select mode: Cmd+Shift (Mac) or Ctrl+Shift (Win/Linux)
    if (e.shiftKey && (e.metaKey || e.ctrlKey)) {
      this.toggleMultiSelectElement(target);
      return;
    }

    void this.openElementPopover(target, e.clientX, e.clientY);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    if (!this.active) return;
    if (e.key === 'Alt' && this.altHeld) {
      this.altHeld = false;
      this.syncBodyDragState();
      this.refreshAllUI();
    }
  };

  private onWindowBlur = (): void => {
    if (this.altHeld) {
      this.altHeld = false;
      this.syncBodyDragState();
      this.refreshAllUI();
    }
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (!this.active) return;

    // Instant visual feedback when holding Option/Alt for quick region screenshot
    if (e.key === 'Alt' && !e.repeat && !this.altHeld && !this.popover.isOpen() && !this.moveMode) {
      this.altHeld = true;
      this.hideHover();
      this.syncBodyDragState();
      this.refreshAllUI();
      return;
    }

    // Allow Cmd/Ctrl+Enter to save the open popover regardless of which control inside has focus
    if (
      this.popover.isOpen() &&
      (e.metaKey || e.ctrlKey) &&
      !e.altKey &&
      (e.key === 'Enter' || e.code === 'Enter')
    ) {
      e.preventDefault();
      e.stopPropagation();
      this.popover.submit();
      return;
    }

    const canStepHover =
      Boolean(this.hoveredEl) &&
      !this.popover.isOpen() &&
      !this.reviewOpen &&
      !this.settingsOpen &&
      !this.regionMode;

    const action = resolveShortcutAction(e, this.multiSelected.length > 0, canStepHover);
    if (!action) return;

    if (action === 'escape') {
      if (this.confirmDialog.isOpen()) {
        this.confirmDialog.cancel();
        return;
      }
      if (this.settingsOpen) {
        this.settingsOpen = false;
        this.refreshAllUI();
        return;
      }
      if (this.toolbar.isDetailMenuOpen()) {
        this.toolbar.closeDetailMenu();
        return;
      }
      if (this.toolbar.isHelpOpen()) {
        this.toolbar.closeHelp();
        return;
      }
      if (this.popover.isOpen()) {
        this.popover.hide();
        if (this.pendingMoveSource) {
          const src = this.pendingMoveSource;
          this.pendingMoveSource = null;
          this.moveManager.restoreElement(src);
          this.syncSavedMoveTransforms();
        }
        return;
      }
      if (this.multiSelected.length > 0) {
        this.clearMultiSelection();
        return;
      }
      if (this.moveMode) {
        if (this.moveDragSource) {
          this.moveManager.restoreElement(this.moveDragSource);
          this.moveDragSource = null;
          this.syncSavedMoveTransforms();
        }
        this.moveMode = false;
        this.moveDragging = false;
        this.moveReferences = [];
        this.markerRenderer.clearMovePreview();
        this.syncBodyDragState();
        this.refreshAllUI();
        return;
      }
      if (this.regionMode) {
        this.regionMode = false;
        this.syncBodyDragState();
        this.refreshAllUI();
        return;
      }
      if (this.reviewOpen) {
        this.reviewOpen = false;
        this.refreshAllUI();
        return;
      }
      this.deactivate();
      return;
    }

    e.preventDefault();
    if (action === 'confirm-multi') {
      void this.openMultiSelectPopover();
    } else if (action === 'toggle-region') {
      this.toggleRegionMode();
    } else if (action === 'select-parent') {
      this.stepHoverParent();
    } else if (action === 'select-child') {
      this.stepHoverChild();
    } else if (action === 'toggle-pause') {
      this.togglePause();
    } else if (action === 'toggle-hide') {
      this.toggleHideMarkers();
    } else if (action === 'toggle-review') {
      this.toggleReview();
    } else if (action === 'copy') {
      void this.copyPrompt();
    } else if (action === 'clear-all') {
      void this.clearAll();
    } else if (action === 'toggle-move') {
      this.toggleMoveMode();
    }
  };

  private nextNumber(): number {
    if (this.items.length === 0) return 1;
    return Math.max(...this.items.map((i) => i.number)) + 1;
  }

  private async captureViewportRectScreenshot(rect: RectBox): Promise<string | undefined> {
    const session = this.sessionId;
    if (rect.width < 2 || rect.height < 2) {
      this.showToast(this.t.toastElementTooSmall);
      return undefined;
    }
    try {
      if (this.host) this.host.style.visibility = 'hidden';
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      if (!this.isSessionValid(session)) return undefined;

      const res = (await chrome.runtime.sendMessage({
        type: 'CAPTURE_VISIBLE_TAB',
      } satisfies RuntimeMessage)) as CaptureVisibleTabResponse;

      if (this.host) this.host.style.visibility = 'visible';
      if (!this.isSessionValid(session)) return undefined;

      if (res?.ok && res.dataUrl) {
        return await cropScreenshotDataUrl(res.dataUrl, rect, window.devicePixelRatio || 1);
      }
      this.showToast(this.t.toastCaptureFailed(res?.error));
      return undefined;
    } catch (err) {
      if (this.host) this.host.style.visibility = 'visible';
      if (!this.isSessionValid(session)) return undefined;
      if (err instanceof Error && err.message === 'OUT_OF_VIEWPORT') {
        this.showToast(this.t.toastElementOutOfView);
      } else {
        this.showToast(this.t.toastCaptureRestricted);
      }
      return undefined;
    }
  }

  private async openElementPopover(el: Element, x: number, y: number): Promise<void> {
    const session = this.sessionId;
    // Capture DOM geometry & attributes synchronously before any async probe or blur can dismiss a popup/dropdown
    const baseSnapshot = extractElementSnapshot(el);
    const fw = await probeFrameworkInfo(el);
    if (!this.isSessionValid(session)) return;

    const snapshot: ElementSnapshot = fw ? { ...baseSnapshot, framework: fw } : baseSnapshot;
    const meta = fw
      ? `${snapshot.selector} · ${fw.framework} <${fw.componentName}>`
      : snapshot.selector;

    if (this.host) {
      syncOverlayHostLayer(this.host, document);
    }

    this.popover.open({
      title: this.t.addElementTitle(this.nextNumber()),
      metaText: meta,
      anchorX: x,
      anchorY: y,
      uiLanguage: this.settings.uiLanguage,
      onCaptureScreenshot: () => {
        const liveRect = el.isConnected ? getElementViewportRect(el) : snapshot.rect;
        const rect = liveRect.width >= 2 && liveRect.height >= 2 ? liveRect : snapshot.rect;
        return this.captureViewportRectScreenshot(rect);
      },
      onSave: ({ workType, priority, comment, includeScreenshot, screenshotDataUrl }) => {
        const now = Date.now();
        const item: AnnotationItem = {
          id: crypto.randomUUID(),
          number: this.nextNumber(),
          kind: 'element',
          workType,
          priority,
          comment,
          createdAt: now,
          updatedAt: now,
          element: snapshot,
          includeScreenshot: includeScreenshot || undefined,
          screenshotDataUrl: includeScreenshot ? screenshotDataUrl : undefined,
        };
        this.addItem(item);
      },
      onCancel: () => {},
    });
  }

  private async openTextAnnotationPopover(
    containerEl: Element,
    selectedText: string,
    x: number,
    y: number,
    selectionWin: Window = window
  ): Promise<void> {
    const session = this.sessionId;
    const baseSnapshot = extractElementSnapshot(containerEl);
    const fw = await probeFrameworkInfo(containerEl);
    if (!this.isSessionValid(session)) return;

    const snapshot: ElementSnapshot = fw ? { ...baseSnapshot, framework: fw } : baseSnapshot;
    selectionWin.getSelection()?.removeAllRanges();
    if (this.host) {
      syncOverlayHostLayer(this.host, document);
    }

    this.popover.open({
      title: this.t.addTextTitle(this.nextNumber()),
      metaText:
        this.settings.uiLanguage === 'en'
          ? `"${selectedText.slice(0, 60)}" · ${snapshot.selector}`
          : `「${selectedText.slice(0, 60)}」 · ${snapshot.selector}`,
      anchorX: x,
      anchorY: y,
      uiLanguage: this.settings.uiLanguage,
      onSave: ({ workType, priority, comment }) => {
        const now = Date.now();
        const item: AnnotationItem = {
          id: crypto.randomUUID(),
          number: this.nextNumber(),
          kind: 'text',
          workType,
          priority,
          comment,
          selectedText,
          createdAt: now,
          updatedAt: now,
          element: snapshot,
        };
        this.addItem(item);
      },
      onCancel: () => {},
    });
  }

  private toggleMultiSelectElement(el: Element): void {
    const idx = this.multiSelected.indexOf(el);
    if (idx >= 0) {
      this.multiSelected.splice(idx, 1);
    } else {
      this.multiSelected.push(el);
    }
    this.renderMultiOutlines();
  }

  private clearMultiSelection(): void {
    this.multiSelected = [];
    this.renderMultiOutlines();
  }

  private renderMultiOutlines(): void {
    if (!this.markerRenderer || !this.multiBar) return;
    this.markerRenderer.renderMultiOutlines(this.multiSelected);

    if (this.multiSelected.length > 0) {
      this.multiBarText.textContent = this.t.multiSelectedText(this.multiSelected.length);
      this.confirmMultiBtn.textContent = this.t.multiConfirmBtn;
      this.cancelMultiBtn.textContent = this.t.multiCancelBtn;
      this.multiBar.classList.add('visible');
    } else {
      this.multiBar.classList.remove('visible');
    }
  }

  private async openMultiSelectPopover(): Promise<void> {
    if (this.multiSelected.length === 0) return;
    const session = this.sessionId;
    const targets = [...this.multiSelected];
    const baseSnapshots = targets.map((el) => extractElementSnapshot(el));
    const snapshots: ElementSnapshot[] = await Promise.all(
      targets.map(async (el, idx) => {
        const fw = await probeFrameworkInfo(el);
        const base = baseSnapshots[idx]!;
        return fw ? { ...base, framework: fw } : base;
      })
    );
    if (!this.isSessionValid(session)) return;

    const lastEl = targets[targets.length - 1]!;
    const lastLiveRect = lastEl.isConnected ? getElementViewportRect(lastEl) : baseSnapshots[baseSnapshots.length - 1]!.rect;
    const lastRect = lastLiveRect.width > 0 || lastLiveRect.height > 0 ? lastLiveRect : baseSnapshots[baseSnapshots.length - 1]!.rect;
    if (this.host) {
      syncOverlayHostLayer(this.host, document);
    }

    this.popover.open({
      title: this.t.addMultiTitle(this.nextNumber(), snapshots.length),
      metaText: snapshots.map((s) => s.selector).join(', '),
      anchorX: lastRect.x + lastRect.width,
      anchorY: lastRect.y + lastRect.height,
      uiLanguage: this.settings.uiLanguage,
      onSave: ({ workType, priority, comment }) => {
        const now = Date.now();
        const item: AnnotationItem = {
          id: crypto.randomUUID(),
          number: this.nextNumber(),
          kind: 'multi',
          workType,
          priority,
          comment,
          createdAt: now,
          updatedAt: now,
          elements: snapshots,
        };
        this.clearMultiSelection();
        this.addItem(item);
      },
      onCancel: () => {},
    });
  }

  private async finishRegionAnnotation(rect: RectBox): Promise<void> {
    const session = this.sessionId;
    const croppedDataUrl = await this.captureViewportRectScreenshot(rect);
    if (!this.isSessionValid(session)) return;

    const docRect: RectBox = {
      x: Math.round(rect.x + window.scrollX),
      y: Math.round(rect.y + window.scrollY),
      width: Math.round(rect.width),
      height: Math.round(rect.height),
    };

    this.popover.open({
      title: this.t.addRegionTitle(this.nextNumber()),
      metaText: this.t.regionMetaText(
        Math.round(rect.width),
        Math.round(rect.height),
        Math.round(rect.x),
        Math.round(rect.y)
      ),
      anchorX: rect.x + rect.width,
      anchorY: rect.y + rect.height,
      uiLanguage: this.settings.uiLanguage,
      screenshotDataUrl: croppedDataUrl,
      includeScreenshot: Boolean(croppedDataUrl),
      allowEmptyComment: true,
      onSave: ({ workType, priority, comment, includeScreenshot }) => {
        const now = Date.now();
        const item: AnnotationItem = {
          id: crypto.randomUUID(),
          number: this.nextNumber(),
          kind: 'region',
          workType,
          priority,
          comment,
          createdAt: now,
          updatedAt: now,
          region: {
            viewportRect: {
              x: Math.round(rect.x),
              y: Math.round(rect.y),
              width: Math.round(rect.width),
              height: Math.round(rect.height),
            },
            docRect,
            screenshotDataUrl: includeScreenshot ? croppedDataUrl : undefined,
            includeScreenshot,
          },
        };
        this.regionMode = false;
        this.syncBodyDragState();
        this.addItem(item);
      },
      onCancel: () => {},
    });
  }

  private syncSavedMoveTransforms(): Map<Element, { dx: number; dy: number }> {
    const excluded = new Set<Element | null>([this.moveDragSource, this.pendingMoveSource]);
    return this.moveManager.syncSavedMoveTransforms(
      this.items,
      this.active,
      this.markersHidden,
      excluded
    );
  }

  private async finishMoveAnnotation(
    source: Element,
    sourceRect: RectBox,
    dx: number,
    dy: number,
    dropX: number,
    dropY: number,
    spacing?: MoveSpacingSnapshot
  ): Promise<void> {
    const session = this.sessionId;
    const sourceFw = await probeFrameworkInfo(source);
    if (!this.isSessionValid(session)) return;

    const sourceSnap = extractElementSnapshot(source, sourceFw);
    sourceSnap.rect = {
      x: Math.round(sourceRect.x),
      y: Math.round(sourceRect.y),
      width: Math.round(sourceRect.width),
      height: Math.round(sourceRect.height),
    };
    sourceSnap.docAnchor = {
      x: Math.round(sourceRect.x + window.scrollX + sourceRect.width / 2),
      y: Math.round(sourceRect.y + window.scrollY + sourceRect.height / 2),
    };

    // Temporarily let hit-testing pass through the visually moved source element
    const prevPointerEvents = isStyleableElement(source) ? source.style.pointerEvents : '';
    if (isStyleableElement(source)) {
      source.style.pointerEvents = 'none';
    }
    const deepDrop = getDeepTargetElementAt(dropX, dropY, this.host);
    let dropEl: Element | null =
      deepDrop && deepDrop !== source && !source.contains(deepDrop) ? deepDrop : null;
    if (!dropEl) {
      const stack = document.elementsFromPoint(dropX, dropY);
      for (const el of stack) {
        if (el === this.host || this.host?.contains(el)) continue;
        if (el === source || source.contains(el)) continue;
        if (el === document.documentElement || el === document.body) continue;
        dropEl = el;
        break;
      }
    }
    if (isStyleableElement(source)) {
      source.style.pointerEvents = prevPointerEvents;
    }

    let dropTarget:
      | { selector: string; tagName: string; text?: string; framework?: ElementSnapshot['framework'] }
      | undefined;
    if (dropEl) {
      const dropFw = await probeFrameworkInfo(dropEl);
      if (!this.isSessionValid(session)) return;
      const dropSnap = extractElementSnapshot(dropEl, dropFw);
      dropTarget = {
        selector: dropSnap.selector,
        tagName: dropSnap.tagName,
        text: dropSnap.text.slice(0, 40) || undefined,
        framework: dropFw,
      };
    }

    const distance = Math.round(Math.hypot(dx, dy));
    const meta = this.t.moveMetaText(dx, dy, dropTarget?.selector);

    this.popover.open({
      title: this.t.addMoveTitle(this.nextNumber()),
      metaText: meta,
      anchorX: dropX,
      anchorY: dropY,
      uiLanguage: this.settings.uiLanguage,
      allowEmptyComment: true,
      onSave: ({ workType, priority, comment }) => {
        const now = Date.now();
        const item: AnnotationItem = {
          id: crypto.randomUUID(),
          number: this.nextNumber(),
          kind: 'move',
          workType,
          priority,
          comment,
          createdAt: now,
          updatedAt: now,
          move: {
            source: sourceSnap,
            deltaX: dx,
            deltaY: dy,
            distance,
            targetDocPoint: {
              x: Math.round(sourceRect.x + sourceRect.width / 2 + dx + window.scrollX),
              y: Math.round(sourceRect.y + sourceRect.height / 2 + dy + window.scrollY),
            },
            dropTarget,
            ...(spacing ? { spacing } : {}),
          },
        };
        this.pendingMoveSource = null;
        this.moveMode = false;
        this.syncBodyDragState();
        this.addItem(item);
      },
      onCancel: () => {
        this.pendingMoveSource = null;
        this.moveManager.restoreElement(source);
        this.syncSavedMoveTransforms();
      },
    });
  }

  private openEditPopover(item: AnnotationItem, anchorX: number, anchorY: number): void {
    if (this.manualPrompt !== null) {
      this.showToast(this.t.toastPromptLocked);
      return;
    }

    const meta =
      item.element?.selector ||
      item.move?.source.selector ||
      (item.elements ? this.t.multiMetaText(item.elements.length) : this.t.regionMetaFallback);

    const existingShot = this.getItemScreenshotDataUrl(item);
    const elementCaptureFn =
      item.kind === 'element' && item.element && !existingShot
        ? () => {
            const el = querySelectorDeep(item.element!.selector);
            const rect = el ? getElementViewportRect(el) : item.element!.rect;
            return this.captureViewportRectScreenshot(rect);
          }
        : undefined;

    this.popover.open({
      title: this.t.editNoteTitle(item.number),
      metaText: meta,
      anchorX,
      anchorY,
      uiLanguage: this.settings.uiLanguage,
      workType: item.workType,
      priority: item.priority,
      comment: item.comment,
      screenshotDataUrl: existingShot,
      includeScreenshot: Boolean(existingShot),
      onCaptureScreenshot: elementCaptureFn,
      allowEmptyComment: item.kind === 'region' || item.kind === 'move',
      showDelete: true,
      onSave: ({ workType, priority, comment, includeScreenshot, screenshotDataUrl }) => {
        const nextItems = this.items.map((it) => {
          if (it.id !== item.id) return it;
          if (it.kind === 'region' && it.region) {
            return {
              ...it,
              workType,
              priority,
              comment,
              updatedAt: Date.now(),
              region: {
                ...it.region,
                includeScreenshot,
                screenshotDataUrl: includeScreenshot ? it.region.screenshotDataUrl : undefined,
              },
            };
          }
          return {
            ...it,
            workType,
            priority,
            comment,
            updatedAt: Date.now(),
            includeScreenshot: includeScreenshot || undefined,
            screenshotDataUrl: includeScreenshot
              ? screenshotDataUrl ?? it.screenshotDataUrl
              : undefined,
          };
        });
        this.commitItems(nextItems);
      },
      onDelete: () => this.deleteItem(item.id),
      onCancel: () => {},
    });
  }

  private addItem(item: AnnotationItem): void {
    this.commitItems([...this.items, item]);
    this.showToast(this.t.toastSavedNote(item.number));
  }

  private updateItem(
    id: string,
    patch: Partial<Pick<AnnotationItem, 'comment' | 'workType' | 'priority'>>
  ): void {
    const next = this.items.map((it) =>
      it.id === id ? { ...it, ...patch, updatedAt: Date.now() } : it
    );
    this.commitItems(next);
  }

  private updateItemCommentLive(id: string, comment: string): void {
    this.items = this.items.map((it) =>
      it.id === id ? { ...it, comment, updatedAt: Date.now() } : it
    );
    if (this.reviewOpen) {
      this.reviewDrawer.updatePromptPreview(
        this.formatCurrentPrompt(),
        this.manualPrompt,
        this.items.length
      );
    }
  }

  private handleManualPromptEdit(text: string): void {
    const wasLocked = this.manualPrompt !== null;
    this.manualPrompt = text;
    if (this.reviewOpen) {
      this.reviewDrawer.updatePromptPreview(
        this.formatCurrentPrompt(),
        this.manualPrompt,
        this.items.length
      );
    }
    if (!wasLocked) {
      this.updateToolbarState();
    }
  }

  private syncPromptOnlyUI(): void {
    if (this.reviewOpen) {
      this.reviewDrawer.updatePromptPreview(
        this.formatCurrentPrompt(),
        this.manualPrompt,
        this.items.length
      );
    }
    this.updateToolbarState();
  }

  private removeScreenshotImage(id: string): void {
    const next = this.items.map((it) => {
      if (it.id !== id) return it;
      if (it.region) {
        return {
          ...it,
          updatedAt: Date.now(),
          region: { ...it.region, includeScreenshot: false, screenshotDataUrl: undefined },
        };
      }
      return {
        ...it,
        updatedAt: Date.now(),
        includeScreenshot: false,
        screenshotDataUrl: undefined,
      };
    });
    this.commitItems(next);
    this.showToast(this.t.toastRemovedShot);
  }

  private deleteItem(id: string): void {
    const filtered = this.items.filter((it) => it.id !== id);
    this.commitItems(filtered);
    this.showToast(this.t.toastDeletedNote);
  }

  private async clearAll(): Promise<void> {
    if (this.items.length === 0) return;
    if (this.manualPrompt !== null) {
      this.showToast(this.t.toastPromptLockedShort);
      return;
    }
    const session = this.sessionId;
    const ok = await this.confirmDialog.open({
      title: this.t.confirmClearPageTitle,
      description: this.t.confirmClearPageDesc(this.items.length),
      confirmText: this.t.confirmClearPageBtn,
      cancelText: this.t.cancelBtn,
    });
    if (!ok || !this.isSessionValid(session)) return;
    this.commitItems([]);
    this.showToast(this.t.toastClearedPage);
  }

  private commitItems(next: AnnotationItem[]): void {
    this.items = next;
    this.syncBadge();
    this.refreshAllUI();
  }

  private toggleRegionMode(): void {
    this.regionMode = !this.regionMode;
    if (this.regionMode) {
      this.moveMode = false;
      this.settingsOpen = false;
      this.toolbar.closeHelp();
      this.toolbar.closeDetailMenu();
    }
    this.syncBodyDragState();
    this.refreshAllUI();
    this.showToast(this.regionMode ? this.t.toastRegionModeOn : this.t.toastRegionModeOff);
  }

  private toggleMoveMode(): void {
    this.moveMode = !this.moveMode;
    if (this.moveMode) {
      this.regionMode = false;
      this.settingsOpen = false;
      this.toolbar.closeHelp();
      this.toolbar.closeDetailMenu();
    }
    this.markerRenderer.clearMovePreview();
    this.syncBodyDragState();
    this.refreshAllUI();
    this.showToast(this.moveMode ? this.t.toastMoveModeOn : this.t.toastMoveModeOff);
  }

  private togglePause(): void {
    const paused = this.pauser.toggle();
    this.refreshAllUI();
    this.showToast(paused ? this.t.toastPaused : this.t.toastResumed);
  }

  private toggleHideMarkers(): void {
    this.markersHidden = !this.markersHidden;
    this.refreshAllUI();
    this.showToast(this.markersHidden ? this.t.toastMarkersHidden : this.t.toastMarkersShown);
  }

  private toggleReview(): void {
    this.reviewOpen = !this.reviewOpen;
    this.refreshAllUI();
  }

  private async changeDetailLevel(level: DetailLevel): Promise<void> {
    await this.updateSettings({ detailLevel: level });
  }

  private toggleSettings(): void {
    this.settingsOpen = !this.settingsOpen;
    if (this.settingsOpen) {
      this.toolbar.closeHelp();
      this.toolbar.closeDetailMenu();
    }
    this.refreshAllUI();
  }

  private async updateSettings(patch: Partial<ExtensionSettings>): Promise<void> {
    const session = this.sessionId;
    const prevLang = this.settings.uiLanguage;
    this.settings = await saveSettings(patch);
    if (!this.isSessionValid(session)) return;
    this.applyTheme();
    if (this.settings.uiLanguage !== prevLang) {
      this.syncBadge();
    }
    this.refreshAllUI();
  }

  private focusItem(id: string): void {
    const item = this.items.find((i) => i.id === id);
    if (!item) return;

    const selector =
      item.element?.selector || item.move?.source.selector || item.elements?.[0]?.selector;
    if (selector) {
      try {
        const el = querySelectorDeep(selector);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          return;
        }
      } catch {
        // Fallback to saved anchor
      }
    }

    const docY =
      item.region?.docRect.y ?? item.element?.docAnchor.y ?? item.move?.source.docAnchor.y;
    if (typeof docY === 'number') {
      window.scrollTo({ top: Math.max(0, docY - window.innerHeight / 2), behavior: 'smooth' });
    }
  }

  private getItemScreenshotDataUrl(item: AnnotationItem): string | undefined {
    if (item.kind === 'region') {
      return item.region?.includeScreenshot ? item.region.screenshotDataUrl : undefined;
    }
    return item.includeScreenshot ? item.screenshotDataUrl : undefined;
  }

  private getOrderedScreenshots(): LabeledScreenshot[] {
    const result: LabeledScreenshot[] = [];
    const sorted = [...this.items].sort((a, b) => a.number - b.number);
    for (const it of sorted) {
      const dataUrl = this.getItemScreenshotDataUrl(it);
      if (!dataUrl) continue;
      result.push({
        number: it.number,
        dataUrl,
        label:
          it.kind === 'region'
            ? this.t.shotRegionLabel(it.number)
            : this.t.shotElementLabel(it.number),
      });
    }
    return result;
  }

  private formatCurrentPrompt(): string {
    return formatPrompt(this.items, this.settings.detailLevel, getPageContext(), {
      language: this.settings.promptLanguage,
      prefix: this.settings.promptPrefix,
    });
  }

  private maybeAutoClearAfterCopy(baseMessage: string): void {
    if (!this.settings.autoClearOnCopy || this.items.length === 0) {
      this.showToast(baseMessage);
      return;
    }
    this.manualPrompt = null;
    this.commitItems([]);
    this.showToast(`${baseMessage}${this.t.toastAutoClearedSuffix}`);
  }

  private async copyPrompt(): Promise<void> {
    const generated = this.formatCurrentPrompt();
    const text = this.manualPrompt !== null ? this.manualPrompt : generated;
    if (!text.trim()) {
      this.showToast(this.t.toastNothingToCopy);
      return;
    }

    const screenshots = this.getOrderedScreenshots();
    try {
      const result = await copyPromptToClipboard(text, screenshots, {
        lang: this.settings.uiLanguage,
      });
      this.maybeAutoClearAfterCopy(result.message);
    } catch (err) {
      this.showToast(this.t.toastCopyFailed(err instanceof Error ? err.message : undefined));
    }
  }

  private async copyPromptTextOnly(): Promise<void> {
    const generated = this.formatCurrentPrompt();
    const text = this.manualPrompt !== null ? this.manualPrompt : generated;
    if (!text.trim()) {
      this.showToast(this.t.toastNothingToCopy);
      return;
    }

    try {
      const result = await copyTextOnlyToClipboard(text, { lang: this.settings.uiLanguage });
      this.maybeAutoClearAfterCopy(result.message);
    } catch (err) {
      this.showToast(this.t.toastCopyFailed(err instanceof Error ? err.message : undefined));
    }
  }

  private async copySingleScreenshot(id: string): Promise<void> {
    const item = this.items.find((it) => it.id === id);
    const dataUrl = item ? this.getItemScreenshotDataUrl(item) : undefined;
    if (!item || !dataUrl) {
      this.showToast(this.t.toastNoShotToCopy);
      return;
    }
    try {
      const result = await copyImageOnlyToClipboard(
        [
          {
            number: item.number,
            dataUrl,
            label:
              item.kind === 'region'
                ? this.t.shotRegionLabel(item.number)
                : this.t.shotElementLabel(item.number),
          },
        ],
        { lang: this.settings.uiLanguage }
      );
      this.showToast(result.message);
    } catch (err) {
      this.showToast(
        this.t.toastCopyImageFailed(err instanceof Error ? err.message : undefined)
      );
    }
  }

  private async downloadSingleScreenshot(id: string): Promise<void> {
    const item = this.items.find((it) => it.id === id);
    const dataUrl = item ? this.getItemScreenshotDataUrl(item) : undefined;
    if (!item || !dataUrl) {
      this.showToast(this.t.toastNoShotToDownload);
      return;
    }
    try {
      await downloadScreenshotsAsPng(
        [
          {
            number: item.number,
            dataUrl,
            label:
              item.kind === 'region'
                ? this.t.shotRegionLabel(item.number)
                : this.t.shotElementLabel(item.number),
          },
        ],
        undefined,
        { lang: this.settings.uiLanguage }
      );
      this.showToast(this.t.toastDownloadedShot(item.number));
    } catch (err) {
      this.showToast(
        this.t.toastDownloadFailed(err instanceof Error ? err.message : undefined)
      );
    }
  }

  private async downloadAllScreenshots(): Promise<void> {
    const screenshots = this.getOrderedScreenshots();
    if (screenshots.length === 0) {
      this.showToast(this.t.toastNoRegionShotToDownload);
      return;
    }
    try {
      await downloadScreenshotsAsPng(screenshots, undefined, { lang: this.settings.uiLanguage });
      this.showToast(
        screenshots.length > 1
          ? this.t.toastDownloadedStitchedShots(screenshots.length)
          : this.t.toastDownloadedShot(screenshots[0]!.number)
      );
    } catch (err) {
      this.showToast(
        this.t.toastDownloadFailed(err instanceof Error ? err.message : undefined)
      );
    }
  }

  private renderMarkers(): void {
    if (!this.markerRenderer) return;
    const totalOffsetsByEl = this.syncSavedMoveTransforms();
    this.markerRenderer.renderMarkers({
      items: this.items,
      markersHidden: this.markersHidden,
      uiLanguage: this.settings.uiLanguage,
      totalOffsetsByEl,
      onClickPin: (item, x, y) => this.openEditPopover(item, x, y),
    });
  }

  private updateToolbarState(): void {
    this.toolbar.update({
      count: this.items.length,
      detailLevel: this.settings.detailLevel,
      uiLanguage: this.settings.uiLanguage,
      regionMode: this.regionMode || this.altHeld,
      moveMode: this.moveMode,
      paused: this.pauser.isPaused(),
      markersHidden: this.markersHidden,
      reviewOpen: this.reviewOpen,
      settingsOpen: this.settingsOpen,
      promptLocked: this.manualPrompt !== null,
    });
  }

  private refreshAllUI(): void {
    if (!this.active) return;
    this.renderMarkers();
    this.renderMultiOutlines();
    this.updateToolbarState();

    this.settingsPopover.update({
      open: this.settingsOpen,
      settings: this.settings,
    });

    if (this.reviewOpen) {
      this.reviewDrawer.update({
        open: true,
        items: this.items,
        detailLevel: this.settings.detailLevel,
        uiLanguage: this.settings.uiLanguage,
        generatedPrompt: this.formatCurrentPrompt(),
        manualPrompt: this.manualPrompt,
        missingElementIds: this.markerRenderer.missingElementIds,
      });
    } else {
      this.reviewDrawer.update({
        open: false,
        items: this.items,
        detailLevel: this.settings.detailLevel,
        uiLanguage: this.settings.uiLanguage,
        generatedPrompt: '',
        manualPrompt: this.manualPrompt,
        missingElementIds: this.markerRenderer.missingElementIds,
      });
    }
  }

  private hideHover(): void {
    this.hoveredEl = null;
    if (this.hoverBox) this.hoverBox.style.display = 'none';
    if (this.hoverLabel) this.hoverLabel.style.display = 'none';
  }

  private showToast(message: string): void {
    if (!this.toastEl) return;
    this.toastEl.textContent = message;
    this.toastEl.classList.add('visible');
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.remove('visible');
    }, 2600);
  }

  private syncBadge(): void {
    try {
      void chrome.runtime.sendMessage({
        type: 'SET_BADGE',
        active: this.active,
        count: this.items.length,
        uiLanguage: this.settings.uiLanguage,
      } satisfies RuntimeMessage);
    } catch {
      // Ignore if extension context invalidated
    }
  }
}

if (!window.__UICX_CONTENT_CONTROLLER__) {
  const controller = new AnnotatorController();
  window.__UICX_CONTENT_CONTROLLER__ = controller;

  chrome.runtime.onMessage.addListener((message: RuntimeMessage, _sender, sendResponse) => {
    if (message.type === 'PING_ANNOTATOR') {
      sendResponse({ ok: true });
      return false;
    }

    if (message.type === 'TOGGLE_ANNOTATOR') {
      (async () => {
        const res = await controller.toggle();
        sendResponse(res);
      })();
      return true;
    }

    return false;
  });
}
