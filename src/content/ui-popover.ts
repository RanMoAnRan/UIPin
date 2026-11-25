import { getUiStrings } from '../shared/i18n';
import type { Priority, UiLanguage, WorkType } from '../shared/types';

export interface PopoverInput {
  title: string;
  metaText: string;
  anchorX: number;
  anchorY: number;
  uiLanguage?: UiLanguage;
  workType?: WorkType;
  priority?: Priority;
  comment?: string;
  screenshotDataUrl?: string;
  includeScreenshot?: boolean;
  onCaptureScreenshot?: () => Promise<string | undefined>;
  allowEmptyComment?: boolean;
  showDelete?: boolean;
  onSave: (result: {
    workType: WorkType;
    priority: Priority;
    comment: string;
    includeScreenshot: boolean;
    screenshotDataUrl?: string;
  }) => void;
  onDelete?: () => void;
  onCancel: () => void;
}

export class PopoverUI {
  readonly el: HTMLDivElement;
  private headEl: HTMLDivElement;
  private titleEl: HTMLSpanElement;
  private metaEl: HTMLDivElement;
  private workTypeRow: HTMLDivElement;
  private priorityRow: HTMLDivElement;
  private textarea: HTMLTextAreaElement;
  private captureRow: HTMLDivElement;
  private captureBtn: HTMLButtonElement;
  private shotWrap: HTMLDivElement;
  private shotImg: HTMLImageElement;
  private shotCheckbox: HTMLInputElement;
  private shotCbText: HTMLSpanElement;
  private deleteBtn: HTMLButtonElement;
  private cancelBtn: HTMLButtonElement;
  private saveBtn: HTMLButtonElement;

  private currentWorkType: WorkType = 'change';
  private currentPriority: Priority = 'important';
  private currentLang: UiLanguage = 'zh';
  private currentScreenshotDataUrl: string | undefined = undefined;
  private currentInput: PopoverInput | null = null;
  private onWindowMouseMove: ((e: MouseEvent) => void) | null = null;
  private onWindowMouseUp: (() => void) | null = null;

  constructor() {
    this.el = document.createElement('div');
    this.el.className = 'uicx-popover';

    this.headEl = document.createElement('div');
    this.headEl.className = 'uicx-popover-head';
    this.headEl.title = '按住标题栏可拖动标注框';
    this.titleEl = document.createElement('span');
    this.titleEl.className = 'uicx-popover-title';
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'uicx-btn';
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', () => this.cancel());
    this.headEl.append(this.titleEl, closeBtn);
    this.setupDrag(this.headEl, closeBtn);

    this.metaEl = document.createElement('div');
    this.metaEl.className = 'uicx-popover-meta';

    this.workTypeRow = document.createElement('div');
    this.workTypeRow.className = 'uicx-pills-row';

    this.priorityRow = document.createElement('div');
    this.priorityRow.className = 'uicx-pills-row';

    this.textarea = document.createElement('textarea');
    this.textarea.className = 'uicx-textarea';
    this.textarea.placeholder = '输入需要修改的内容（Cmd/Ctrl + Enter 保存）…';
    this.textarea.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && (e.key === 'Enter' || e.code === 'Enter')) {
        e.preventDefault();
        e.stopPropagation();
        this.submit();
      } else if (e.key === 'Escape' || e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        this.cancel();
      }
    });

    this.captureRow = document.createElement('div');
    this.captureRow.style.display = 'none';
    this.captureBtn = document.createElement('button');
    this.captureBtn.type = 'button';
    this.captureBtn.className = 'uicx-btn';
    this.captureBtn.textContent = '截取该元素附图';
    this.captureBtn.addEventListener('click', () => void this.handleCaptureScreenshot());
    this.captureRow.appendChild(this.captureBtn);

    this.shotWrap = document.createElement('div');
    this.shotWrap.className = 'uicx-shot-preview';
    this.shotImg = document.createElement('img');
    this.shotImg.alt = '元素/区域截图预览';
    this.shotImg.addEventListener('load', () => {
      if (this.isOpen()) this.clampToViewport();
    });
    const label = document.createElement('label');
    label.className = 'uicx-checkbox-row';
    this.shotCheckbox = document.createElement('input');
    this.shotCheckbox.type = 'checkbox';
    this.shotCbText = document.createElement('span');
    this.shotCbText.textContent = '附带截图（复制时随 Prompt 一同写入剪贴板）';
    label.append(this.shotCheckbox, this.shotCbText);
    this.shotWrap.append(this.shotImg, label);

    const foot = document.createElement('div');
    foot.className = 'uicx-popover-foot';

    this.deleteBtn = document.createElement('button');
    this.deleteBtn.type = 'button';
    this.deleteBtn.className = 'uicx-btn danger';
    this.deleteBtn.textContent = '删除';
    this.deleteBtn.addEventListener('click', () => {
      const cb = this.currentInput?.onDelete;
      this.hide();
      cb?.();
    });

    const right = document.createElement('div');
    right.className = 'uicx-foot-right';
    this.cancelBtn = document.createElement('button');
    this.cancelBtn.type = 'button';
    this.cancelBtn.className = 'uicx-btn';
    this.cancelBtn.textContent = '取消';
    this.cancelBtn.addEventListener('click', () => this.cancel());

    this.saveBtn = document.createElement('button');
    this.saveBtn.type = 'button';
    this.saveBtn.className = 'uicx-btn primary';
    this.saveBtn.textContent = '保存批注';
    this.saveBtn.addEventListener('click', () => this.submit());

    right.append(this.cancelBtn, this.saveBtn);
    foot.append(this.deleteBtn, right);

    this.el.append(
      this.headEl,
      this.metaEl,
      this.workTypeRow,
      this.priorityRow,
      this.textarea,
      this.captureRow,
      this.shotWrap,
      foot
    );
  }

  private renderPills(): void {
    const t = getUiStrings(this.currentLang);
    this.workTypeRow.innerHTML = '';
    (['fix', 'change', 'question', 'approve'] as WorkType[]).forEach((wt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `uicx-pill${this.currentWorkType === wt ? ' selected' : ''}`;
      btn.textContent = t.workTypeLabels[wt];
      btn.addEventListener('click', () => {
        this.currentWorkType = wt;
        this.renderPills();
      });
      this.workTypeRow.appendChild(btn);
    });

    this.priorityRow.innerHTML = '';
    (['blocking', 'important', 'suggestion'] as Priority[]).forEach((pr) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `uicx-pill${this.currentPriority === pr ? ' selected' : ''}`;
      btn.textContent = `${t.priorityPrefix}${t.priorityLabels[pr]}`;
      btn.addEventListener('click', () => {
        this.currentPriority = pr;
        this.renderPills();
      });
      this.priorityRow.appendChild(btn);
    });
  }

  open(input: PopoverInput): void {
    this.currentInput = input;
    this.currentLang = input.uiLanguage ?? 'zh';
    this.currentWorkType = input.workType ?? 'change';
    this.currentPriority = input.priority ?? 'important';
    const t = getUiStrings(this.currentLang);

    this.headEl.title = t.dragPopoverTitle;
    this.shotImg.alt = t.screenshotPreviewAlt;
    this.titleEl.textContent = input.title;
    this.metaEl.textContent = input.metaText;
    this.metaEl.title = input.metaText;
    this.textarea.value = input.comment ?? '';
    this.textarea.placeholder = input.allowEmptyComment
      ? t.commentOptionalPlaceholder
      : t.commentPlaceholder;
    this.shotCbText.textContent = t.attachScreenshotLabel;
    this.deleteBtn.textContent = t.deleteBtn;
    this.cancelBtn.textContent = t.cancelBtn;
    this.saveBtn.textContent = t.saveBtn;

    this.currentScreenshotDataUrl = input.screenshotDataUrl;
    if (input.screenshotDataUrl) {
      this.shotWrap.style.display = 'block';
      this.shotImg.src = input.screenshotDataUrl;
      this.shotCheckbox.checked = input.includeScreenshot ?? true;
      this.captureRow.style.display = 'none';
    } else {
      this.shotWrap.style.display = 'none';
      this.shotCheckbox.checked = false;
      this.captureRow.style.display = input.onCaptureScreenshot ? 'block' : 'none';
      this.captureBtn.disabled = false;
      this.captureBtn.textContent = t.captureElementBtn;
    }

    this.deleteBtn.style.visibility = input.showDelete ? 'visible' : 'hidden';
    this.renderPills();

    this.el.classList.add('visible');
    this.el.style.left = `${input.anchorX + 12}px`;
    this.el.style.top = `${input.anchorY + 12}px`;
    this.clampToViewport();

    requestAnimationFrame(() => {
      if (!this.isOpen()) return;
      this.clampToViewport();
      this.textarea.focus();
    });
  }

  private clampToViewport(): void {
    const margin = 12;
    const width = this.el.offsetWidth || 340;
    const height = this.el.offsetHeight || 290;
    const bottomReserve = height + 72 + margin <= window.innerHeight ? 72 : margin;

    const curLeft = Number.parseFloat(this.el.style.left) || margin;
    const curTop = Number.parseFloat(this.el.style.top) || margin;

    const maxLeft = Math.max(margin, window.innerWidth - width - margin);
    const maxTop = Math.max(margin, window.innerHeight - height - bottomReserve);

    this.el.style.left = `${Math.max(margin, Math.min(maxLeft, curLeft))}px`;
    this.el.style.top = `${Math.max(margin, Math.min(maxTop, curTop))}px`;
  }

  isOpen(): boolean {
    return this.el.classList.contains('visible');
  }

  hide(): void {
    this.el.classList.remove('visible');
    this.currentInput = null;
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
  }

  private setupDrag(handle: HTMLElement, ignoreBtn: HTMLElement): void {
    let dragging = false;
    let offsetX = 0;
    let offsetY = 0;

    handle.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      if (e.target === ignoreBtn || ignoreBtn.contains(e.target as Node)) return;
      e.preventDefault();
      e.stopPropagation();
      const rect = this.el.getBoundingClientRect();
      dragging = true;
      offsetX = e.clientX - rect.left;
      offsetY = e.clientY - rect.top;
      this.el.style.left = `${rect.left}px`;
      this.el.style.top = `${rect.top}px`;
    });

    this.onWindowMouseMove = (e: MouseEvent) => {
      if (!dragging) return;
      const maxX = Math.max(8, window.innerWidth - this.el.offsetWidth - 8);
      const maxY = Math.max(8, window.innerHeight - this.el.offsetHeight - 8);
      const x = Math.max(8, Math.min(maxX, e.clientX - offsetX));
      const y = Math.max(8, Math.min(maxY, e.clientY - offsetY));
      this.el.style.left = `${x}px`;
      this.el.style.top = `${y}px`;
    };

    this.onWindowMouseUp = () => {
      dragging = false;
    };

    window.addEventListener('mousemove', this.onWindowMouseMove);
    window.addEventListener('mouseup', this.onWindowMouseUp);
  }

  private cancel(): void {
    const cb = this.currentInput?.onCancel;
    this.hide();
    cb?.();
  }

  private async handleCaptureScreenshot(): Promise<void> {
    const fn = this.currentInput?.onCaptureScreenshot;
    if (!fn) return;
    const t = getUiStrings(this.currentLang);
    this.captureBtn.disabled = true;
    this.captureBtn.textContent = t.capturingBtn;
    try {
      const dataUrl = await fn();
      if (dataUrl && this.currentInput) {
        this.currentScreenshotDataUrl = dataUrl;
        this.shotImg.src = dataUrl;
        this.shotCheckbox.checked = true;
        this.shotWrap.style.display = 'block';
        this.captureRow.style.display = 'none';
        this.clampToViewport();
      } else {
        this.captureBtn.disabled = false;
        this.captureBtn.textContent = t.captureElementBtn;
      }
    } catch {
      this.captureBtn.disabled = false;
      this.captureBtn.textContent = t.captureElementBtn;
    }
  }

  submit(): void {
    if (!this.currentInput) return;
    const comment = this.textarea.value.trim();
    const includeScreenshot = Boolean(this.currentScreenshotDataUrl && this.shotCheckbox.checked);
    if (!comment && !this.currentInput.allowEmptyComment && !includeScreenshot) {
      this.textarea.focus();
      return;
    }
    const cb = this.currentInput.onSave;
    const shotDataUrl = includeScreenshot ? this.currentScreenshotDataUrl : undefined;
    this.hide();
    cb({
      workType: this.currentWorkType,
      priority: this.currentPriority,
      comment,
      includeScreenshot,
      screenshotDataUrl: shotDataUrl,
    });
  }
}
