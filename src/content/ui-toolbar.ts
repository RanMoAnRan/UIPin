import { getUiStrings } from '../shared/i18n';
import type { DetailLevel, UiLanguage } from '../shared/types';

export interface ToolbarCallbacks {
  onToggleRegionMode: () => void;
  onToggleMoveMode: () => void;
  onTogglePause: () => void;
  onToggleHideMarkers: () => void;
  onChangeDetailLevel: (level: DetailLevel) => void;
  onToggleReview: () => void;
  onToggleSettings: () => void;
  onCopy: () => void;
  onClearAll: () => void;
  onClose: () => void;
  onToggleCollapse?: (collapsed: boolean) => void;
}

export interface ToolbarState {
  count: number;
  detailLevel: DetailLevel;
  uiLanguage: UiLanguage;
  regionMode: boolean;
  moveMode: boolean;
  paused: boolean;
  markersHidden: boolean;
  reviewOpen: boolean;
  settingsOpen: boolean;
  promptLocked: boolean;
}

export class ToolbarUI {
  readonly el: HTMLDivElement;
  readonly helpPopover: HTMLDivElement;
  readonly detailMenu: HTMLDivElement;
  private handleEl: HTMLSpanElement;
  private brandTextEl: HTMLSpanElement;
  private countEl: HTMLSpanElement;
  private regionBtn: HTMLButtonElement;
  private moveBtn: HTMLButtonElement;
  private pauseBtn: HTMLButtonElement;
  private hideBtn: HTMLButtonElement;
  readonly detailBtn: HTMLButtonElement;
  private detailLabelEl: HTMLSpanElement;
  private detailOptionBtns = new Map<DetailLevel, HTMLButtonElement>();
  readonly reviewBtn: HTMLButtonElement;
  readonly settingsBtn: HTMLButtonElement;
  private copyBtn: HTMLButtonElement;
  private clearBtn: HTMLButtonElement;
  readonly helpBtn: HTMLButtonElement;
  private collapseBtn: HTMLButtonElement;
  private closeBtn: HTMLButtonElement;
  private fabBtn: HTMLButtonElement;
  private fabBadgeEl: HTMLSpanElement;
  private helpTitleEl!: HTMLSpanElement;
  private helpListEl!: HTMLDivElement;
  private helpOpen = false;
  private detailMenuOpen = false;
  private collapsed = false;
  private suppressFabClick = false;
  private currentDetailLevel: DetailLevel = 'standard';
  private renderedLang: UiLanguage | null = null;
  private onWindowMouseMove: ((e: MouseEvent) => void) | null = null;
  private onWindowMouseUp: (() => void) | null = null;
  private onWindowOutsideClick: ((e: MouseEvent) => void) | null = null;

  constructor(private callbacks: ToolbarCallbacks) {
    this.el = document.createElement('div');
    this.el.className = 'uicx-toolbar';

    this.handleEl = document.createElement('span');
    this.handleEl.className = 'uicx-drag-handle';
    this.handleEl.textContent = '⋮⋮';

    const brand = document.createElement('div');
    brand.className = 'uicx-brand';
    this.brandTextEl = document.createElement('span');
    this.countEl = document.createElement('span');
    this.countEl.className = 'uicx-count-badge';
    this.countEl.textContent = '0';
    brand.append(this.brandTextEl, this.countEl);

    this.regionBtn = this.makeButton('', 'S', '', () => this.callbacks.onToggleRegionMode());
    this.moveBtn = this.makeButton('', 'L', '', () => this.callbacks.onToggleMoveMode());
    this.pauseBtn = this.makeButton('', 'P', '', () => this.callbacks.onTogglePause());
    this.hideBtn = this.makeButton('', 'H', '', () => this.callbacks.onToggleHideMarkers());

    this.detailBtn = document.createElement('button');
    this.detailBtn.type = 'button';
    this.detailBtn.className = 'uicx-detail-trigger';
    this.detailLabelEl = document.createElement('span');
    const chevron = document.createElement('span');
    chevron.className = 'uicx-detail-chevron';
    chevron.textContent = '▾';
    this.detailBtn.append(this.detailLabelEl, chevron);
    this.detailBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggleDetailMenu();
    });

    this.detailMenu = this.buildDetailMenu();
    this.onWindowOutsideClick = (e: MouseEvent) => {
      if (!this.detailMenuOpen) return;
      const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
      if (path.includes(this.detailMenu) || path.includes(this.detailBtn)) return;
      this.closeDetailMenu();
    };
    window.addEventListener('mousedown', this.onWindowOutsideClick, true);

    this.reviewBtn = this.makeButton('', 'R', '', () => this.callbacks.onToggleReview());
    this.copyBtn = this.makeButton('', 'C', '', () => this.callbacks.onCopy());
    this.copyBtn.classList.add('primary');

    this.clearBtn = this.makeButton('', 'X', '', () => this.callbacks.onClearAll());
    this.clearBtn.classList.add('danger');

    this.helpBtn = this.makeIconButton(
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><circle cx="12" cy="17" r="1" fill="currentColor" stroke="none"/></svg>',
      '',
      () => this.toggleHelp()
    );

    this.settingsBtn = this.makeIconButton(
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>',
      '',
      () => this.callbacks.onToggleSettings()
    );

    this.collapseBtn = this.makeIconButton(
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" y1="10" x2="21" y2="3"/><line x1="3" y1="21" x2="10" y2="14"/></svg>',
      '',
      () => this.setCollapsed(true)
    );
    this.collapseBtn.classList.add('uicx-collapse-btn');

    this.closeBtn = this.makeButton('', '', '', () => this.callbacks.onClose());

    this.fabBtn = document.createElement('button');
    this.fabBtn.type = 'button';
    this.fabBtn.className = 'uicx-fab-btn';
    this.fabBtn.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>';
    this.fabBadgeEl = document.createElement('span');
    this.fabBadgeEl.className = 'uicx-fab-badge empty';
    this.fabBadgeEl.textContent = '0';
    this.fabBtn.appendChild(this.fabBadgeEl);
    this.fabBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.suppressFabClick) {
        this.suppressFabClick = false;
        return;
      }
      this.setCollapsed(false);
    });
    this.setupDrag(this.handleEl, this.fabBtn);

    this.helpPopover = this.buildHelpPopover();

    this.el.append(
      this.handleEl,
      brand,
      this.regionBtn,
      this.moveBtn,
      this.pauseBtn,
      this.hideBtn,
      this.makeDivider(),
      this.detailBtn,
      this.makeDivider(),
      this.reviewBtn,
      this.copyBtn,
      this.clearBtn,
      this.settingsBtn,
      this.helpBtn,
      this.collapseBtn,
      this.closeBtn,
      this.fabBtn
    );

    this.applyLanguage('zh');
  }

  private buildHelpPopover(): HTMLDivElement {
    const pop = document.createElement('div');
    pop.className = 'uicx-help-popover';

    const head = document.createElement('div');
    head.className = 'uicx-help-head';
    this.helpTitleEl = document.createElement('span');
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'uicx-btn';
    close.textContent = '✕';
    close.addEventListener('click', (e) => {
      e.stopPropagation();
      this.closeHelp();
    });
    head.append(this.helpTitleEl, close);

    this.helpListEl = document.createElement('div');
    this.helpListEl.className = 'uicx-help-list';

    pop.append(head, this.helpListEl);
    return pop;
  }

  private buildDetailMenu(): HTMLDivElement {
    const menu = document.createElement('div');
    menu.className = 'uicx-detail-menu';
    menu.setAttribute('role', 'listbox');

    (['compact', 'standard', 'detailed', 'forensic'] as DetailLevel[]).forEach((level) => {
      const opt = document.createElement('button');
      opt.type = 'button';
      opt.className = 'uicx-detail-opt';
      opt.setAttribute('role', 'option');

      const head = document.createElement('div');
      head.className = 'uicx-detail-opt-head';
      const title = document.createElement('span');
      title.className = 'uicx-detail-opt-title';
      const check = document.createElement('span');
      check.className = 'uicx-detail-check';
      check.textContent = '✓';
      head.append(title, check);

      const desc = document.createElement('div');
      desc.className = 'uicx-detail-opt-desc';

      opt.append(head, desc);
      opt.addEventListener('click', (e) => {
        e.stopPropagation();
        this.closeDetailMenu();
        this.callbacks.onChangeDetailLevel(level);
      });

      this.detailOptionBtns.set(level, opt);
      menu.appendChild(opt);
    });

    return menu;
  }

  private setBtnText(btn: HTMLButtonElement, label: string, title: string): void {
    const span = btn.querySelector('span');
    if (span) span.textContent = label;
    btn.title = title;
  }

  private applyLanguage(lang: UiLanguage): void {
    if (this.renderedLang === lang) return;
    this.renderedLang = lang;
    const t = getUiStrings(lang);

    this.handleEl.title = t.dragToolbar;
    this.brandTextEl.textContent = t.brand;
    this.setBtnText(this.regionBtn, t.regionBtn, t.regionTitle);
    this.setBtnText(this.moveBtn, t.moveBtn, t.moveTitle);
    this.setBtnText(this.pauseBtn, t.pauseBtn, t.pauseTitle);
    this.setBtnText(this.hideBtn, t.hideBtn, t.hideTitle);
    this.detailBtn.title = t.detailTitle;
    this.setBtnText(this.reviewBtn, t.reviewBtn, t.reviewTitle);
    this.setBtnText(this.copyBtn, t.copyBtn, t.copyTitle);
    this.setBtnText(this.clearBtn, t.clearBtn, t.clearTitle);
    this.settingsBtn.title = t.settingsTitle;
    this.helpBtn.title = t.helpTitle;
    this.collapseBtn.title = t.collapseTitle;
    this.fabBtn.title = t.expandTitle;
    this.setBtnText(this.closeBtn, t.closeBtn, t.closeTitle);

    for (const [lvl, btn] of this.detailOptionBtns.entries()) {
      const title = btn.querySelector<HTMLElement>('.uicx-detail-opt-title');
      const desc = btn.querySelector<HTMLElement>('.uicx-detail-opt-desc');
      if (title) title.textContent = t.detailLabels[lvl];
      if (desc) desc.textContent = t.detailDescriptions[lvl];
    }

    this.helpTitleEl.textContent = t.helpHeader;
    this.helpListEl.innerHTML = '';
    for (const hint of t.shortcutHints) {
      const row = document.createElement('div');
      row.className = 'uicx-help-row';
      const label = document.createElement('span');
      label.textContent = hint.label;
      const key = document.createElement('span');
      key.className = 'uicx-help-key';
      key.textContent = hint.key;
      row.append(label, key);
      this.helpListEl.appendChild(row);
    }
  }

  private positionDetailMenu(): void {
    const rect = this.detailBtn.getBoundingClientRect();
    const menuWidth = 248;
    const menuHeight = 220;
    const left = Math.max(8, Math.min(window.innerWidth - menuWidth - 8, rect.left));
    const spaceAbove = rect.top;
    if (spaceAbove >= menuHeight + 12) {
      this.detailMenu.style.top = 'auto';
      this.detailMenu.style.bottom = `${window.innerHeight - rect.top + 8}px`;
    } else {
      this.detailMenu.style.bottom = 'auto';
      this.detailMenu.style.top = `${Math.min(window.innerHeight - menuHeight - 8, rect.bottom + 8)}px`;
    }
    this.detailMenu.style.left = `${left}px`;
  }

  isDetailMenuOpen(): boolean {
    return this.detailMenuOpen;
  }

  toggleDetailMenu(): void {
    if (this.detailBtn.disabled) return;
    if (this.detailMenuOpen) {
      this.closeDetailMenu();
    } else {
      this.closeHelp();
      this.detailMenuOpen = true;
      this.positionDetailMenu();
      this.detailMenu.classList.add('visible');
      this.detailBtn.classList.add('open');
    }
  }

  closeDetailMenu(): void {
    if (!this.detailMenuOpen) return;
    this.detailMenuOpen = false;
    this.detailMenu.classList.remove('visible');
    this.detailBtn.classList.remove('open');
  }

  isHelpOpen(): boolean {
    return this.helpOpen;
  }

  toggleHelp(): void {
    this.helpOpen = !this.helpOpen;
    this.helpPopover.classList.toggle('visible', this.helpOpen);
    this.helpBtn.classList.toggle('active', this.helpOpen);
  }

  closeHelp(): void {
    if (!this.helpOpen) return;
    this.helpOpen = false;
    this.helpPopover.classList.remove('visible');
    this.helpBtn.classList.remove('active');
  }

  private makeIconButton(
    svgMarkup: string,
    title: string,
    onClick: () => void
  ): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'uicx-btn uicx-icon-btn';
    btn.title = title;
    btn.innerHTML = svgMarkup;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      onClick();
    });
    return btn;
  }

  private makeButton(
    label: string,
    kbd: string,
    title: string,
    onClick: () => void
  ): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'uicx-btn';
    btn.title = title;
    const span = document.createElement('span');
    span.textContent = label;
    btn.appendChild(span);
    if (kbd) {
      const k = document.createElement('span');
      k.className = 'uicx-kbd';
      k.textContent = kbd;
      btn.appendChild(k);
    }
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      onClick();
    });
    return btn;
  }

  private makeDivider(): HTMLSpanElement {
    const div = document.createElement('span');
    div.className = 'uicx-divider';
    return div;
  }

  isCollapsed(): boolean {
    return this.collapsed;
  }

  setCollapsed(collapsed: boolean): void {
    if (this.collapsed === collapsed) return;
    this.collapsed = collapsed;
    if (collapsed) {
      this.closeDetailMenu();
      this.closeHelp();
    }
    this.el.classList.toggle('collapsed', collapsed);
    if (!collapsed) {
      this.clampToViewport();
    }
    this.callbacks.onToggleCollapse?.(collapsed);
  }

  private clampToViewport(): void {
    if (!this.el.style.left && !this.el.style.top) return;
    const rect = this.el.getBoundingClientRect();
    const width = this.el.offsetWidth || rect.width;
    const height = this.el.offsetHeight || rect.height;
    const curLeft = parseFloat(this.el.style.left);
    const curTop = parseFloat(this.el.style.top);
    if (!Number.isNaN(curLeft)) {
      const maxLeft = Math.max(8, window.innerWidth - width - 8);
      this.el.style.left = `${Math.max(8, Math.min(maxLeft, curLeft))}px`;
    }
    if (!Number.isNaN(curTop)) {
      const maxTop = Math.max(8, window.innerHeight - height - 8);
      this.el.style.top = `${Math.max(8, Math.min(maxTop, curTop))}px`;
    }
  }

  private setupDrag(handle: HTMLElement, fab: HTMLElement): void {
    let dragging = false;
    let fromFab = false;
    let moved = false;
    let startX = 0;
    let startY = 0;
    let offsetX = 0;
    let offsetY = 0;

    const onStart = (e: MouseEvent, isFab: boolean) => {
      if (e.button !== 0) return;
      if (!isFab) e.preventDefault();
      e.stopPropagation();
      const rect = this.el.getBoundingClientRect();
      dragging = true;
      fromFab = isFab;
      moved = false;
      startX = e.clientX;
      startY = e.clientY;
      offsetX = e.clientX - rect.left;
      offsetY = e.clientY - rect.top;
      if (!isFab) {
        this.el.style.left = `${rect.left}px`;
        this.el.style.top = `${rect.top}px`;
        this.el.style.bottom = 'auto';
        this.el.style.transform = 'none';
      }
    };

    handle.addEventListener('mousedown', (e) => onStart(e, false));
    fab.addEventListener('mousedown', (e) => onStart(e, true));

    this.onWindowMouseMove = (e: MouseEvent) => {
      if (!dragging) return;
      if (fromFab && !moved) {
        if (Math.hypot(e.clientX - startX, e.clientY - startY) < 5) return;
        moved = true;
        this.el.style.bottom = 'auto';
        this.el.style.transform = 'none';
      }
      const x = Math.max(8, Math.min(window.innerWidth - this.el.offsetWidth - 8, e.clientX - offsetX));
      const y = Math.max(8, Math.min(window.innerHeight - this.el.offsetHeight - 8, e.clientY - offsetY));
      this.el.style.left = `${x}px`;
      this.el.style.top = `${y}px`;
    };

    this.onWindowMouseUp = () => {
      if (dragging && fromFab && moved) {
        this.suppressFabClick = true;
      }
      dragging = false;
      fromFab = false;
      moved = false;
    };

    window.addEventListener('mousemove', this.onWindowMouseMove);
    window.addEventListener('mouseup', this.onWindowMouseUp);
  }

  destroy(): void {
    if (this.onWindowMouseMove) {
      window.removeEventListener('mousemove', this.onWindowMouseMove);
      this.onWindowMouseMove = null;
    }
    if (this.onWindowMouseUp) {
      window.removeEventListener('mouseup', this.onWindowMouseUp);
      this.onWindowMouseUp = null;
    }
    if (this.onWindowOutsideClick) {
      window.removeEventListener('mousedown', this.onWindowOutsideClick, true);
      this.onWindowOutsideClick = null;
    }
  }

  update(state: ToolbarState): void {
    this.applyLanguage(state.uiLanguage);
    const t = getUiStrings(state.uiLanguage);

    this.countEl.textContent = String(state.count);
    this.fabBadgeEl.textContent = String(state.count);
    this.fabBadgeEl.classList.toggle('empty', state.count === 0);
    this.el.classList.toggle('mode-active', state.regionMode || state.moveMode);
    this.regionBtn.classList.toggle('active', state.regionMode);
    this.moveBtn.classList.toggle('active', state.moveMode);
    this.pauseBtn.classList.toggle('active', state.paused);
    this.hideBtn.classList.toggle('active', state.markersHidden);
    this.reviewBtn.classList.toggle('active', state.reviewOpen);
    this.settingsBtn.classList.toggle('active', state.settingsOpen);

    this.currentDetailLevel = state.detailLevel;
    this.detailLabelEl.textContent = t.detailLabels[state.detailLevel];
    this.detailBtn.disabled = state.promptLocked;
    if (state.promptLocked) this.closeDetailMenu();
    for (const [lvl, btn] of this.detailOptionBtns.entries()) {
      const selected = lvl === this.currentDetailLevel;
      btn.classList.toggle('selected', selected);
      const check = btn.querySelector<HTMLElement>('.uicx-detail-check');
      if (check) check.style.visibility = selected ? 'visible' : 'hidden';
    }

    this.copyBtn.disabled = state.count === 0;
    this.clearBtn.disabled = state.count === 0;
  }
}
