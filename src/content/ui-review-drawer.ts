import { WORK_TYPE_COLORS } from '../shared/constants';
import { getUiStrings } from '../shared/i18n';
import { estimateTokens } from '../shared/prompt-formatter';
import type {
  AnnotationItem,
  DetailLevel,
  Priority,
  UiLanguage,
  WorkType,
} from '../shared/types';

export interface ReviewDrawerCallbacks {
  onClose: () => void;
  onUpdateItem: (id: string, patch: Partial<Pick<AnnotationItem, 'comment' | 'workType' | 'priority'>>) => void;
  onUpdateItemCommentLive: (id: string, comment: string) => void;
  onRemoveScreenshotImage: (id: string) => void;
  onClearScreenshotDescription: (id: string) => void;
  onCopySingleScreenshot: (id: string) => void;
  onDownloadSingleScreenshot: (id: string) => void;
  onDeleteItem: (id: string) => void;
  onFocusItem: (id: string) => void;
  onChangeDetailLevel: (level: DetailLevel) => void;
  onManualPromptEdit: (text: string) => void;
  onDiscardManualEdit: () => void;
  onCopy: () => void;
  onCopyTextOnly: () => void;
  onDownloadAllScreenshots: () => void;
}

export interface ReviewDrawerState {
  open: boolean;
  items: AnnotationItem[];
  detailLevel: DetailLevel;
  uiLanguage: UiLanguage;
  generatedPrompt: string;
  manualPrompt: string | null;
  missingElementIds: Set<string>;
}

export class ReviewDrawerUI {
  readonly el: HTMLDivElement;
  private titleEl: HTMLSpanElement;
  private closeBtn: HTMLButtonElement;
  private lockBanner: HTMLDivElement;
  private lockTextEl: HTMLSpanElement;
  private discardBtn: HTMLButtonElement;
  private listEl: HTMLDivElement;
  private promptLabelEl: HTMLSpanElement;
  private detailSelect: HTMLSelectElement;
  private tokenBadge: HTMLSpanElement;
  private promptBox: HTMLTextAreaElement;
  private copyBtn: HTMLButtonElement;
  private copyTextOnlyBtn: HTMLButtonElement;
  private downloadAllShotsBtn: HTMLButtonElement;

  private lastRenderedGenerated = '';
  private lastListKey = '';
  private commentInputs = new Map<string, HTMLTextAreaElement>();

  constructor(private callbacks: ReviewDrawerCallbacks) {
    this.el = document.createElement('div');
    this.el.className = 'uicx-drawer';

    const header = document.createElement('div');
    header.className = 'uicx-drawer-header';
    this.titleEl = document.createElement('span');
    this.titleEl.className = 'uicx-drawer-title';

    this.closeBtn = document.createElement('button');
    this.closeBtn.type = 'button';
    this.closeBtn.className = 'uicx-btn';
    this.closeBtn.addEventListener('click', () => this.callbacks.onClose());
    header.append(this.titleEl, this.closeBtn);

    this.lockBanner = document.createElement('div');
    this.lockBanner.className = 'uicx-lock-banner';
    this.lockTextEl = document.createElement('span');
    this.discardBtn = document.createElement('button');
    this.discardBtn.type = 'button';
    this.discardBtn.className = 'uicx-btn';
    this.discardBtn.addEventListener('click', () => this.callbacks.onDiscardManualEdit());
    this.lockBanner.append(this.lockTextEl, this.discardBtn);

    this.listEl = document.createElement('div');
    this.listEl.className = 'uicx-drawer-list';

    const promptSec = document.createElement('div');
    promptSec.className = 'uicx-drawer-prompt-sec';

    const promptHead = document.createElement('div');
    promptHead.className = 'uicx-drawer-prompt-head';
    const promptTitleGroup = document.createElement('div');
    promptTitleGroup.style.display = 'flex';
    promptTitleGroup.style.alignItems = 'center';
    promptTitleGroup.style.gap = '6px';
    this.promptLabelEl = document.createElement('span');
    this.promptLabelEl.style.fontWeight = '600';
    this.tokenBadge = document.createElement('span');
    this.tokenBadge.className = 'uicx-token-badge';
    this.tokenBadge.textContent = '~0 tokens';
    promptTitleGroup.append(this.promptLabelEl, this.tokenBadge);

    this.detailSelect = document.createElement('select');
    this.detailSelect.className = 'uicx-select';
    (['compact', 'standard', 'detailed', 'forensic'] as DetailLevel[]).forEach((lvl) => {
      const opt = document.createElement('option');
      opt.value = lvl;
      this.detailSelect.appendChild(opt);
    });
    this.detailSelect.addEventListener('change', () => {
      this.callbacks.onChangeDetailLevel(this.detailSelect.value as DetailLevel);
    });

    this.copyBtn = document.createElement('button');
    this.copyBtn.type = 'button';
    this.copyBtn.className = 'uicx-btn primary';
    this.copyBtn.addEventListener('click', () => this.callbacks.onCopy());

    this.copyTextOnlyBtn = document.createElement('button');
    this.copyTextOnlyBtn.type = 'button';
    this.copyTextOnlyBtn.className = 'uicx-btn';
    this.copyTextOnlyBtn.addEventListener('click', () => this.callbacks.onCopyTextOnly());

    this.downloadAllShotsBtn = document.createElement('button');
    this.downloadAllShotsBtn.type = 'button';
    this.downloadAllShotsBtn.className = 'uicx-btn';
    this.downloadAllShotsBtn.addEventListener('click', () =>
      this.callbacks.onDownloadAllScreenshots()
    );

    const promptActions = document.createElement('div');
    promptActions.className = 'uicx-drawer-prompt-actions';
    promptActions.append(
      this.detailSelect,
      this.copyTextOnlyBtn,
      this.downloadAllShotsBtn,
      this.copyBtn
    );

    promptHead.append(promptTitleGroup, promptActions);

    this.promptBox = document.createElement('textarea');
    this.promptBox.className = 'uicx-prompt-box';
    this.promptBox.addEventListener('input', () => {
      if (this.promptBox.value !== this.lastRenderedGenerated) {
        this.callbacks.onManualPromptEdit(this.promptBox.value);
      } else {
        this.callbacks.onDiscardManualEdit();
      }
    });

    promptSec.append(promptHead, this.promptBox);

    this.el.append(header, this.lockBanner, this.listEl, promptSec);
  }

  private getItemHeadline(item: AnnotationItem, lang: UiLanguage): string {
    const t = getUiStrings(lang);
    const isEn = lang === 'en';
    if (item.kind === 'element' && item.element) return item.element.selector;
    if (item.kind === 'text') {
      return isEn ? `Text: "${item.selectedText || ''}"` : `划词：「${item.selectedText || ''}」`;
    }
    if (item.kind === 'multi' && item.elements) {
      return isEn
        ? `Multi (${item.elements.length} elements)`
        : `多选 ${item.elements.length} 个元素`;
    }
    if (item.kind === 'region') return t.kindLabels.region;
    if (item.kind === 'move' && item.move) {
      return `${isEn ? 'Move ' : '移动 '}${item.move.source.selector}`;
    }
    return t.kindLabels[item.kind];
  }

  update(state: ReviewDrawerState): void {
    this.el.classList.toggle('visible', state.open);
    if (!state.open) return;

    const t = getUiStrings(state.uiLanguage);
    const locked = state.manualPrompt !== null;

    this.titleEl.textContent = t.reviewTitleFn(state.items.length);
    this.closeBtn.textContent = t.drawerClose;
    this.lockTextEl.textContent = t.lockBannerText;
    this.discardBtn.textContent = t.discardManualBtn;
    this.promptLabelEl.textContent = t.promptPreviewLabel;
    this.tokenBadge.title = t.tokenEstimateTitle;
    this.copyTextOnlyBtn.textContent = t.copyTextOnlyBtn;
    this.copyTextOnlyBtn.title = t.copyTextOnlyTitle;
    this.downloadAllShotsBtn.textContent = t.downloadAllShotsBtn;
    this.downloadAllShotsBtn.title = t.downloadAllShotsTitle;
    this.copyBtn.textContent = t.copyPromptBtn;
    this.promptBox.placeholder = t.promptBoxPlaceholder;

    Array.from(this.detailSelect.options).forEach((opt) => {
      opt.textContent = t.detailLabels[opt.value as DetailLevel] ?? opt.value;
    });

    this.lockBanner.classList.toggle('visible', locked);
    this.listEl.classList.toggle('locked', locked);
    this.detailSelect.value = state.detailLevel;
    this.detailSelect.disabled = locked;
    const hasPrompt = state.items.length > 0 || Boolean(state.manualPrompt);
    const hasScreenshots = state.items.some((it) => Boolean(this.getItemScreenshot(it)));
    this.copyBtn.disabled = !hasPrompt;
    this.copyTextOnlyBtn.disabled = !hasPrompt;
    this.downloadAllShotsBtn.disabled = !hasScreenshots;

    this.lastRenderedGenerated = state.generatedPrompt;
    const expectedText = locked ? state.manualPrompt! : state.generatedPrompt;
    if (this.promptBox.value !== expectedText) {
      this.promptBox.value = expectedText;
    }
    this.tokenBadge.textContent = `~${estimateTokens(expectedText)} tokens`;

    const listKey = this.computeListKey(state.items, state.missingElementIds, state.uiLanguage);
    if (listKey !== this.lastListKey) {
      this.lastListKey = listKey;
      this.renderList(state.items, state.missingElementIds, state.uiLanguage);
    } else {
      for (const item of state.items) {
        const input = this.commentInputs.get(item.id);
        if (input && !input.matches(':focus') && input.value !== item.comment) {
          input.value = item.comment;
        }
      }
    }
  }

  updatePromptPreview(generatedPrompt: string, manualPrompt: string | null, itemCount: number): void {
    const locked = manualPrompt !== null;
    this.lockBanner.classList.toggle('visible', locked);
    this.listEl.classList.toggle('locked', locked);
    this.detailSelect.disabled = locked;
    const hasPrompt = itemCount > 0 || Boolean(manualPrompt);
    this.copyBtn.disabled = !hasPrompt;
    this.copyTextOnlyBtn.disabled = !hasPrompt;

    this.lastRenderedGenerated = generatedPrompt;
    const expectedText = locked ? manualPrompt! : generatedPrompt;
    if (this.promptBox.value !== expectedText) {
      this.promptBox.value = expectedText;
    }
    this.tokenBadge.textContent = `~${estimateTokens(expectedText)} tokens`;
  }

  private computeListKey(
    items: AnnotationItem[],
    missingIds: Set<string>,
    lang: UiLanguage
  ): string {
    const parts = items.map((it) => {
      const shot = this.getItemScreenshot(it) ? '1' : '0';
      const missing = missingIds.has(it.id) ? '1' : '0';
      const hasRegionNote = it.kind === 'region' && it.comment.trim() ? '1' : '0';
      return `${it.id}:${it.number}:${it.workType}:${it.priority}:${shot}:${missing}:${hasRegionNote}`;
    });
    return `${lang}|${parts.join('|')}`;
  }

  private getItemScreenshot(item: AnnotationItem): string | undefined {
    if (item.kind === 'region') {
      return item.region?.includeScreenshot ? item.region.screenshotDataUrl : undefined;
    }
    return item.includeScreenshot ? item.screenshotDataUrl : undefined;
  }

  private renderList(
    items: AnnotationItem[],
    missingIds: Set<string>,
    lang: UiLanguage
  ): void {
    const t = getUiStrings(lang);
    this.listEl.innerHTML = '';
    this.commentInputs.clear();
    if (items.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'uicx-empty';
      empty.textContent = t.drawerEmpty;
      this.listEl.appendChild(empty);
      return;
    }

    const sorted = [...items].sort((a, b) => a.number - b.number);
    for (const item of sorted) {
      const card = document.createElement('div');
      card.className = 'uicx-item-card';

      const head = document.createElement('div');
      head.className = 'uicx-item-head';

      const num = document.createElement('span');
      num.className = 'uicx-item-num';
      num.style.background = WORK_TYPE_COLORS[item.workType];
      num.textContent = String(item.number);

      const sel = document.createElement('span');
      sel.className = 'uicx-item-sel';
      const missingTag = missingIds.has(item.id) ? t.missingElementTag : '';
      sel.textContent = `${this.getItemHeadline(item, lang)}${missingTag}`;
      sel.title = t.focusElementTitle;
      sel.addEventListener('click', () => this.callbacks.onFocusItem(item.id));

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'uicx-btn danger';
      delBtn.textContent = t.deleteBtn;
      delBtn.addEventListener('click', () => this.callbacks.onDeleteItem(item.id));

      head.append(num, sel, delBtn);

      const controls = document.createElement('div');
      controls.className = 'uicx-item-controls';

      const wtSelect = document.createElement('select');
      wtSelect.className = 'uicx-select';
      (['fix', 'change', 'question', 'approve'] as WorkType[]).forEach((wt) => {
        const opt = document.createElement('option');
        opt.value = wt;
        opt.textContent = t.workTypeLabels[wt];
        wtSelect.appendChild(opt);
      });
      wtSelect.value = item.workType;
      wtSelect.addEventListener('change', () => {
        this.callbacks.onUpdateItem(item.id, { workType: wtSelect.value as WorkType });
      });

      const prSelect = document.createElement('select');
      prSelect.className = 'uicx-select';
      (['blocking', 'important', 'suggestion'] as Priority[]).forEach((pr) => {
        const opt = document.createElement('option');
        opt.value = pr;
        opt.textContent = t.priorityLabels[pr];
        prSelect.appendChild(opt);
      });
      prSelect.value = item.priority;
      prSelect.addEventListener('change', () => {
        this.callbacks.onUpdateItem(item.id, { priority: prSelect.value as Priority });
      });

      controls.append(wtSelect, prSelect);

      const shotDataUrl = this.getItemScreenshot(item);
      if (shotDataUrl) {
        const copyImgBtn = document.createElement('button');
        copyImgBtn.type = 'button';
        copyImgBtn.className = 'uicx-btn';
        copyImgBtn.textContent = t.copyImageBtn;
        copyImgBtn.addEventListener('click', () =>
          this.callbacks.onCopySingleScreenshot(item.id)
        );
        controls.appendChild(copyImgBtn);

        const dlImgBtn = document.createElement('button');
        dlImgBtn.type = 'button';
        dlImgBtn.className = 'uicx-btn';
        dlImgBtn.textContent = t.downloadPngBtn;
        dlImgBtn.addEventListener('click', () =>
          this.callbacks.onDownloadSingleScreenshot(item.id)
        );
        controls.appendChild(dlImgBtn);

        const rmImgBtn = document.createElement('button');
        rmImgBtn.type = 'button';
        rmImgBtn.className = 'uicx-btn';
        rmImgBtn.textContent = t.removeShotBtn;
        rmImgBtn.addEventListener('click', () => this.callbacks.onRemoveScreenshotImage(item.id));
        controls.appendChild(rmImgBtn);
      }
      if (item.kind === 'region' && item.comment.trim()) {
        const clrDescBtn = document.createElement('button');
        clrDescBtn.type = 'button';
        clrDescBtn.className = 'uicx-btn';
        clrDescBtn.textContent = t.clearNoteBtn;
        clrDescBtn.addEventListener('click', () =>
          this.callbacks.onClearScreenshotDescription(item.id)
        );
        controls.appendChild(clrDescBtn);
      }

      const commentInput = document.createElement('textarea');
      commentInput.className = 'uicx-textarea';
      commentInput.style.minHeight = '52px';
      commentInput.value = item.comment;
      commentInput.placeholder = t.commentEditPlaceholder;
      commentInput.addEventListener('input', () => {
        this.callbacks.onUpdateItemCommentLive(item.id, commentInput.value.trim());
      });
      this.commentInputs.set(item.id, commentInput);

      card.append(head, controls);

      if (shotDataUrl) {
        const thumb = document.createElement('img');
        thumb.className = 'uicx-item-thumb';
        thumb.src = shotDataUrl;
        thumb.alt = `#${item.number}`;
        card.appendChild(thumb);
      }

      card.appendChild(commentInput);
      this.listEl.appendChild(card);
    }
  }
}
