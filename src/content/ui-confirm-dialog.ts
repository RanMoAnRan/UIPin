export interface ConfirmDialogOptions {
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
}

export class ConfirmDialogUI {
  readonly el: HTMLDivElement;
  private titleEl: HTMLDivElement;
  private descEl: HTMLDivElement;
  private cancelBtn: HTMLButtonElement;
  private confirmBtn: HTMLButtonElement;

  private resolver: ((confirmed: boolean) => void) | null = null;

  constructor() {
    this.el = document.createElement('div');
    this.el.className = 'uicx-confirm-backdrop';
    this.el.addEventListener('click', (e) => {
      if (e.target === this.el) {
        e.stopPropagation();
        this.resolve(false);
      }
    });

    const card = document.createElement('div');
    card.className = 'uicx-confirm-card';
    card.setAttribute('role', 'alertdialog');
    card.setAttribute('aria-modal', 'true');
    card.addEventListener('click', (e) => e.stopPropagation());

    const head = document.createElement('div');
    head.className = 'uicx-confirm-head';
    const icon = document.createElement('span');
    icon.className = 'uicx-confirm-icon';
    icon.textContent = '!';
    this.titleEl = document.createElement('div');
    this.titleEl.className = 'uicx-confirm-title';
    head.append(icon, this.titleEl);

    this.descEl = document.createElement('div');
    this.descEl.className = 'uicx-confirm-desc';

    const foot = document.createElement('div');
    foot.className = 'uicx-confirm-foot';

    this.cancelBtn = document.createElement('button');
    this.cancelBtn.type = 'button';
    this.cancelBtn.className = 'uicx-btn';
    this.cancelBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.resolve(false);
    });

    this.confirmBtn = document.createElement('button');
    this.confirmBtn.type = 'button';
    this.confirmBtn.className = 'uicx-btn danger-solid';
    this.confirmBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.resolve(true);
    });

    foot.append(this.cancelBtn, this.confirmBtn);
    card.append(head, this.descEl, foot);
    this.el.appendChild(card);
  }

  isOpen(): boolean {
    return this.resolver !== null;
  }

  open(options: ConfirmDialogOptions): Promise<boolean> {
    if (this.resolver) {
      this.resolve(false);
    }
    this.titleEl.textContent = options.title;
    this.descEl.textContent = options.description;
    this.cancelBtn.textContent = options.cancelText ?? '取消';
    this.confirmBtn.textContent = options.confirmText ?? '确认清空';
    this.el.classList.add('visible');
    requestAnimationFrame(() => this.confirmBtn.focus());

    return new Promise<boolean>((resolve) => {
      this.resolver = resolve;
    });
  }

  cancel(): void {
    this.resolve(false);
  }

  private resolve(confirmed: boolean): void {
    const fn = this.resolver;
    this.resolver = null;
    this.el.classList.remove('visible');
    fn?.(confirmed);
  }
}
