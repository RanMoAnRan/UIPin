import { getUiStrings } from '../shared/i18n';
import type {
  ExtensionSettings,
  PromptLanguage,
  ThemeMode,
  UiLanguage,
} from '../shared/types';

export interface SettingsPopoverCallbacks {
  onUpdateSettings: (patch: Partial<ExtensionSettings>) => void;
  onClose: () => void;
}

export interface SettingsPopoverState {
  open: boolean;
  settings: ExtensionSettings;
}

export class SettingsPopoverUI {
  readonly el: HTMLDivElement;
  private titleEl: HTMLSpanElement;
  private uiLangLabelEl: HTMLSpanElement;
  private uiLangSelect: HTMLSelectElement;
  private themeLabelEl: HTMLSpanElement;
  private themeSelect: HTMLSelectElement;
  private promptLangLabelEl: HTMLSpanElement;
  private promptLangSelect: HTMLSelectElement;
  private autoClearCheckbox: HTMLInputElement;
  private autoClearTextEl: HTMLSpanElement;
  private prefixLabelEl: HTMLSpanElement;
  private prefixInput: HTMLTextAreaElement;

  private openState = false;

  constructor(private callbacks: SettingsPopoverCallbacks) {
    this.el = document.createElement('div');
    this.el.className = 'uicx-settings-popover';

    const head = document.createElement('div');
    head.className = 'uicx-help-head';
    this.titleEl = document.createElement('span');
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'uicx-btn';
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onClose();
    });
    head.append(this.titleEl, closeBtn);

    const form = document.createElement('div');
    form.className = 'uicx-settings-form';

    // UI Language row
    const uiLangRow = document.createElement('div');
    uiLangRow.className = 'uicx-settings-row';
    this.uiLangLabelEl = document.createElement('span');
    this.uiLangSelect = document.createElement('select');
    this.uiLangSelect.className = 'uicx-select';
    (
      [
        ['zh', '中文'],
        ['en', 'English'],
      ] as Array<[UiLanguage, string]>
    ).forEach(([val, text]) => {
      const opt = document.createElement('option');
      opt.value = val;
      opt.textContent = text;
      this.uiLangSelect.appendChild(opt);
    });
    this.uiLangSelect.addEventListener('change', () => {
      this.callbacks.onUpdateSettings({
        uiLanguage: this.uiLangSelect.value as UiLanguage,
      });
    });
    uiLangRow.append(this.uiLangLabelEl, this.uiLangSelect);

    // Theme row
    const themeRow = document.createElement('div');
    themeRow.className = 'uicx-settings-row';
    this.themeLabelEl = document.createElement('span');
    this.themeSelect = document.createElement('select');
    this.themeSelect.className = 'uicx-select';
    (['dark', 'light', 'system'] as ThemeMode[]).forEach((val) => {
      const opt = document.createElement('option');
      opt.value = val;
      this.themeSelect.appendChild(opt);
    });
    this.themeSelect.addEventListener('change', () => {
      this.callbacks.onUpdateSettings({ theme: this.themeSelect.value as ThemeMode });
    });
    themeRow.append(this.themeLabelEl, this.themeSelect);

    // Prompt Language row
    const promptLangRow = document.createElement('div');
    promptLangRow.className = 'uicx-settings-row';
    this.promptLangLabelEl = document.createElement('span');
    this.promptLangSelect = document.createElement('select');
    this.promptLangSelect.className = 'uicx-select';
    (
      [
        ['zh', '中文'],
        ['en', 'English'],
      ] as Array<[PromptLanguage, string]>
    ).forEach(([val, text]) => {
      const opt = document.createElement('option');
      opt.value = val;
      opt.textContent = text;
      this.promptLangSelect.appendChild(opt);
    });
    this.promptLangSelect.addEventListener('change', () => {
      this.callbacks.onUpdateSettings({
        promptLanguage: this.promptLangSelect.value as PromptLanguage,
      });
    });
    promptLangRow.append(this.promptLangLabelEl, this.promptLangSelect);

    // Auto clear on copy
    const autoClearRow = document.createElement('label');
    autoClearRow.className = 'uicx-checkbox-row';
    this.autoClearCheckbox = document.createElement('input');
    this.autoClearCheckbox.type = 'checkbox';
    this.autoClearCheckbox.addEventListener('change', () => {
      this.callbacks.onUpdateSettings({ autoClearOnCopy: this.autoClearCheckbox.checked });
    });
    this.autoClearTextEl = document.createElement('span');
    autoClearRow.append(this.autoClearCheckbox, this.autoClearTextEl);

    // Custom prefix
    const prefixWrap = document.createElement('div');
    prefixWrap.className = 'uicx-settings-block';
    this.prefixLabelEl = document.createElement('span');
    this.prefixLabelEl.className = 'uicx-settings-label';
    this.prefixInput = document.createElement('textarea');
    this.prefixInput.className = 'uicx-textarea';
    this.prefixInput.style.minHeight = '48px';
    this.prefixInput.addEventListener('input', () => {
      this.callbacks.onUpdateSettings({ promptPrefix: this.prefixInput.value });
    });
    prefixWrap.append(this.prefixLabelEl, this.prefixInput);

    form.append(uiLangRow, themeRow, promptLangRow, autoClearRow, prefixWrap);
    this.el.append(head, form);
  }

  isOpen(): boolean {
    return this.openState;
  }

  update(state: SettingsPopoverState): void {
    this.openState = state.open;
    this.el.classList.toggle('visible', state.open);
    if (!state.open) return;

    const t = getUiStrings(state.settings.uiLanguage);

    this.titleEl.textContent = t.settingsHeader;
    this.uiLangLabelEl.textContent = t.uiLanguageLabel;
    this.themeLabelEl.textContent = t.themeLabel;
    this.promptLangLabelEl.textContent = t.promptLanguageLabel;
    this.autoClearTextEl.textContent = t.autoClearLabel;
    this.prefixLabelEl.textContent = t.prefixLabel;
    this.prefixInput.placeholder = t.prefixPlaceholder;

    const themeLabels: Record<ThemeMode, string> = {
      dark: t.themeDark,
      light: t.themeLight,
      system: t.themeSystem,
    };
    Array.from(this.themeSelect.options).forEach((opt) => {
      opt.textContent = themeLabels[opt.value as ThemeMode] ?? opt.value;
    });

    this.uiLangSelect.value = state.settings.uiLanguage;
    this.themeSelect.value = state.settings.theme;
    this.promptLangSelect.value = state.settings.promptLanguage;
    this.autoClearCheckbox.checked = state.settings.autoClearOnCopy;
    if (this.prefixInput.value !== state.settings.promptPrefix) {
      this.prefixInput.value = state.settings.promptPrefix;
    }
  }
}
