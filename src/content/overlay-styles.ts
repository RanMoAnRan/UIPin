export const OVERLAY_STYLES = `
:host {
  all: initial;
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Segoe UI", sans-serif;
  font-size: 13px;
  line-height: 1.45;
  color-scheme: dark;

  /* Unified Dark Theme Tokens */
  --uicx-panel: rgba(15, 23, 42, 0.96);
  --uicx-panel-solid: #0F172A;
  --uicx-surface: #1E293B;
  --uicx-surface-hover: #273449;
  --uicx-recessed: #0B1220;
  --uicx-code-bg: #020617;
  --uicx-border: #334155;
  --uicx-border-subtle: #1E293B;
  --uicx-divider: rgba(148, 163, 184, 0.22);

  --uicx-text: #F8FAFC;
  --uicx-text-secondary: #CBD5E1;
  --uicx-text-muted: #94A3B8;
  --uicx-text-dim: #64748B;

  --uicx-accent: #2563EB;
  --uicx-accent-hover: #1D4ED8;
  --uicx-accent-border: #3B82F6;
  --uicx-accent-soft: rgba(37, 99, 235, 0.24);
  --uicx-accent-text: #93C5FD;

  --uicx-btn-bg: transparent;
  --uicx-btn-border: transparent;
  --uicx-btn-hover: rgba(148, 163, 184, 0.16);

  --uicx-danger: #DC2626;
  --uicx-danger-hover: #B91C1C;
  --uicx-danger-text: #FCA5A5;
  --uicx-danger-soft: rgba(239, 68, 68, 0.18);
  --uicx-danger-border: rgba(239, 68, 68, 0.45);

  --uicx-warn-bg: rgba(245, 158, 11, 0.16);
  --uicx-warn-border: rgba(245, 158, 11, 0.45);
  --uicx-warn-text: #FDE68A;

  --uicx-kbd-bg: rgba(148, 163, 184, 0.2);
  --uicx-kbd-border: transparent;
  --uicx-kbd-text: #CBD5E1;

  --uicx-backdrop: rgba(2, 6, 23, 0.56);
  --uicx-shadow: 0 14px 36px rgba(0, 0, 0, 0.48);
  --uicx-shadow-lg: 0 20px 48px rgba(0, 0, 0, 0.56);
  --uicx-chevron-url: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2394A3B8' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E");

  color: var(--uicx-text);
}

:host(.uicx-light) {
  color-scheme: light;

  /* Unified Light Theme Tokens */
  --uicx-panel: rgba(255, 255, 255, 0.97);
  --uicx-panel-solid: #FFFFFF;
  --uicx-surface: #F1F5F9;
  --uicx-surface-hover: #E2E8F0;
  --uicx-recessed: #F8FAFC;
  --uicx-code-bg: #F8FAFC;
  --uicx-border: #CBD5E1;
  --uicx-border-subtle: #E2E8F0;
  --uicx-divider: rgba(100, 116, 139, 0.24);

  --uicx-text: #0F172A;
  --uicx-text-secondary: #334155;
  --uicx-text-muted: #64748B;
  --uicx-text-dim: #94A3B8;

  --uicx-accent: #2563EB;
  --uicx-accent-hover: #1D4ED8;
  --uicx-accent-border: #3B82F6;
  --uicx-accent-soft: #DBEAFE;
  --uicx-accent-text: #1D4ED8;

  --uicx-btn-bg: #F8FAFC;
  --uicx-btn-border: #E2E8F0;
  --uicx-btn-hover: #E2E8F0;

  --uicx-danger: #DC2626;
  --uicx-danger-hover: #B91C1C;
  --uicx-danger-text: #DC2626;
  --uicx-danger-soft: #FEF2F2;
  --uicx-danger-border: #FECACA;

  --uicx-warn-bg: #FFFBEB;
  --uicx-warn-border: #FCD34D;
  --uicx-warn-text: #92400E;

  --uicx-kbd-bg: #EFF6FF;
  --uicx-kbd-border: #BFDBFE;
  --uicx-kbd-text: #1D4ED8;

  --uicx-backdrop: rgba(15, 23, 42, 0.28);
  --uicx-shadow: 0 12px 32px rgba(15, 23, 42, 0.14);
  --uicx-shadow-lg: 0 20px 48px rgba(15, 23, 42, 0.18);
  --uicx-chevron-url: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23475569' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E");
}

* {
  box-sizing: border-box;
}

@keyframes uicx-fade-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.uicx-icon-btn {
  padding: 4px 5px;
  min-width: 24px;
  justify-content: center;
}

.uicx-icon-btn svg {
  width: 14px;
  height: 14px;
  display: block;
}

.uicx-layer {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 2147483640;
}

/* Hover highlight */
.uicx-hover-box {
  position: fixed;
  pointer-events: none;
  border: 2px solid #3B82F6;
  background: rgba(59, 130, 246, 0.12);
  border-radius: 4px;
  z-index: 2147483641;
  display: none;
  transition: left 40ms linear, top 40ms linear, width 40ms linear, height 40ms linear;
}

.uicx-hover-label {
  position: fixed;
  pointer-events: none;
  background: var(--uicx-panel-solid);
  color: var(--uicx-text);
  border: 1px solid var(--uicx-border);
  padding: 2px 7px;
  border-radius: 5px;
  font-size: 11px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  white-space: nowrap;
  max-width: 360px;
  overflow: hidden;
  text-overflow: ellipsis;
  z-index: 2147483642;
  display: none;
  box-shadow: var(--uicx-shadow);
}

.uicx-hover-label .fw {
  color: var(--uicx-accent-text);
  margin-left: 6px;
}

/* Region drag box */
.uicx-region-box {
  position: fixed;
  pointer-events: none;
  border: 2px dashed #60A5FA;
  background: rgba(59, 130, 246, 0.16);
  border-radius: 4px;
  z-index: 2147483643;
  display: none;
}

/* Move overlay (SVG arrow + source/ghost) */
.uicx-move-svg {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100vh;
  pointer-events: none;
  z-index: 2147483643;
  display: none;
}

.uicx-guides-layer {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 2147483644;
  display: none;
}

.uicx-guides-svg {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100vh;
  pointer-events: none;
}

.uicx-guides-labels {
  position: fixed;
  inset: 0;
  pointer-events: none;
}

.uicx-ruler-label {
  position: fixed;
  transform: translate(-50%, -50%);
  background: #F43F5E;
  color: #FFFFFF;
  font-size: 10px;
  font-weight: 700;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  line-height: 14px;
  padding: 0 4px;
  border-radius: 4px;
  white-space: nowrap;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.3);
}

.uicx-move-ghost {
  position: fixed;
  pointer-events: none;
  border: 2px dashed #F59E0B;
  background: rgba(245, 158, 11, 0.14);
  border-radius: 4px;
  z-index: 2147483643;
  display: none;
}

.uicx-move-badge {
  position: fixed;
  pointer-events: none;
  background: var(--uicx-panel-solid);
  color: #F59E0B;
  border: 1px solid #F59E0B;
  border-radius: 6px;
  padding: 2px 8px;
  font-size: 11px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  white-space: nowrap;
  z-index: 2147483645;
  display: none;
  box-shadow: var(--uicx-shadow);
}

.uicx-saved-move-svg {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100vh;
  pointer-events: none;
}

/* Multi-select outlines */
.uicx-multi-outline {
  position: fixed;
  pointer-events: none;
  border: 2px solid #8B5CF6;
  background: rgba(139, 92, 246, 0.14);
  border-radius: 4px;
  z-index: 2147483641;
}

.uicx-multi-bar {
  position: fixed;
  bottom: 78px;
  left: 50%;
  transform: translateX(-50%);
  pointer-events: auto;
  display: none;
  align-items: center;
  gap: 10px;
  background: var(--uicx-panel);
  color: var(--uicx-text);
  border: 1px solid #6366F1;
  border-radius: 999px;
  padding: 6px 12px 6px 14px;
  box-shadow: var(--uicx-shadow);
  z-index: 2147483646;
}

.uicx-multi-bar.visible {
  display: flex;
}

/* Numbered markers */
.uicx-markers-layer {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 2147483642;
}

.uicx-marker {
  position: fixed;
  pointer-events: auto;
  width: 24px;
  height: 24px;
  border-radius: 999px;
  border: 2px solid #FFFFFF;
  color: #FFFFFF;
  font-size: 12px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transform: translate(-50%, -50%);
  box-shadow: 0 3px 10px rgba(0, 0, 0, 0.35);
  transition: transform 120ms ease;
  user-select: none;
}

.uicx-marker:hover {
  transform: translate(-50%, -50%) scale(1.16);
}

.uicx-marker-region-rect {
  position: fixed;
  pointer-events: none;
  border: 1.5px dashed rgba(96, 165, 250, 0.85);
  background: rgba(59, 130, 246, 0.08);
  border-radius: 4px;
}

/* Marker hover summary tooltip */
.uicx-pin-tooltip {
  position: fixed;
  pointer-events: none;
  display: none;
  flex-direction: column;
  gap: 5px;
  min-width: 168px;
  max-width: 268px;
  padding: 8px 10px;
  border-radius: 9px;
  background: var(--uicx-panel);
  color: var(--uicx-text);
  border: 1px solid var(--uicx-border);
  backdrop-filter: blur(12px);
  box-shadow: var(--uicx-shadow);
  z-index: 2147483647;
  animation: uicx-fade-in 90ms ease;
}

.uicx-pin-tooltip.visible {
  display: flex;
}

.uicx-pin-tooltip-head {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.uicx-pin-tooltip-num {
  font-weight: 700;
  font-size: 11.5px;
  color: var(--uicx-text);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}

.uicx-pin-tooltip-type {
  font-size: 10.5px;
  font-weight: 600;
  color: #FFFFFF;
  padding: 1px 6px;
  border-radius: 999px;
  line-height: 15px;
}

.uicx-pin-tooltip-meta {
  font-size: 11px;
  color: var(--uicx-text-muted);
}

.uicx-pin-tooltip-body {
  font-size: 12px;
  line-height: 1.45;
  color: var(--uicx-text-secondary);
  word-break: break-word;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* Floating toolbar */
.uicx-toolbar {
  position: fixed;
  bottom: 18px;
  left: 50%;
  transform: translateX(-50%);
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: 3px;
  background: var(--uicx-panel);
  color: var(--uicx-text);
  backdrop-filter: blur(12px);
  border: 1px solid var(--uicx-border);
  border-radius: 11px;
  padding: 5px 7px;
  box-shadow: var(--uicx-shadow);
  z-index: 2147483646;
  user-select: none;
}

.uicx-fab-btn {
  display: none;
  position: relative;
  appearance: none;
  border: none;
  background: transparent;
  color: var(--uicx-text);
  width: 44px;
  height: 44px;
  border-radius: 999px;
  padding: 0;
  cursor: pointer;
  align-items: center;
  justify-content: center;
}

.uicx-fab-btn svg {
  width: 19px;
  height: 19px;
  display: block;
}

.uicx-fab-badge {
  position: absolute;
  top: -3px;
  right: -3px;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 999px;
  background: var(--uicx-accent);
  color: #FFFFFF;
  font-size: 10.5px;
  font-weight: 700;
  line-height: 18px;
  text-align: center;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.35);
}

.uicx-fab-badge.empty {
  display: none;
}

.uicx-toolbar.collapsed {
  padding: 0;
  border-radius: 999px;
  width: 44px;
  height: 44px;
  justify-content: center;
}

.uicx-toolbar.collapsed.mode-active {
  border-color: var(--uicx-accent-border);
  box-shadow: 0 0 0 2px var(--uicx-accent-soft), var(--uicx-shadow);
}

.uicx-toolbar.collapsed > :not(.uicx-fab-btn) {
  display: none;
}

.uicx-toolbar.collapsed > .uicx-fab-btn {
  display: inline-flex;
}

.uicx-drag-handle {
  cursor: grab;
  color: var(--uicx-text-dim);
  padding: 0 2px;
  font-size: 13px;
  letter-spacing: -1px;
}

.uicx-drag-handle:active {
  cursor: grabbing;
}

.uicx-brand {
  display: flex;
  align-items: center;
  gap: 5px;
  font-weight: 600;
  font-size: 12px;
  color: var(--uicx-text);
  padding-right: 6px;
  border-right: 1px solid var(--uicx-divider);
  white-space: nowrap;
}

.uicx-count-badge {
  background: var(--uicx-accent);
  color: #FFFFFF;
  font-size: 10.5px;
  font-weight: 700;
  padding: 0 5px;
  line-height: 16px;
  border-radius: 999px;
}

.uicx-btn {
  appearance: none;
  border: 1px solid var(--uicx-btn-border);
  background: var(--uicx-btn-bg);
  color: var(--uicx-text-secondary);
  padding: 4px 6px;
  border-radius: 7px;
  font-size: 12px;
  font-family: inherit;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  white-space: nowrap;
  transition: background 120ms ease, border-color 120ms ease, color 120ms ease;
}

.uicx-btn:hover:not(:disabled) {
  background: var(--uicx-btn-hover);
  color: var(--uicx-text);
}

.uicx-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.uicx-btn.active {
  background: var(--uicx-accent-soft);
  border-color: var(--uicx-accent-border);
  color: var(--uicx-accent-text);
  font-weight: 600;
}

.uicx-btn.primary {
  background: var(--uicx-accent);
  border-color: var(--uicx-accent);
  color: #FFFFFF;
}

.uicx-btn.primary:hover:not(:disabled) {
  background: var(--uicx-accent-hover);
  border-color: var(--uicx-accent-hover);
  color: #FFFFFF;
}

.uicx-btn.danger {
  color: var(--uicx-danger-text);
  border-color: transparent;
}

.uicx-btn.danger:hover:not(:disabled) {
  background: var(--uicx-danger-soft);
  border-color: var(--uicx-danger-border);
  color: var(--uicx-danger-text);
}

.uicx-btn.danger-solid {
  background: var(--uicx-danger);
  border-color: var(--uicx-danger);
  color: #FFFFFF;
}

.uicx-btn.danger-solid:hover:not(:disabled) {
  background: var(--uicx-danger-hover);
  border-color: var(--uicx-danger-hover);
  color: #FFFFFF;
}

.uicx-kbd {
  font-size: 9.5px;
  padding: 0 3px;
  border-radius: 4px;
  background: var(--uicx-kbd-bg);
  border: 1px solid var(--uicx-kbd-border);
  color: var(--uicx-kbd-text);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}

/* Unified select */
.uicx-select {
  appearance: none;
  -webkit-appearance: none;
  background-color: var(--uicx-surface);
  background-image: var(--uicx-chevron-url);
  background-repeat: no-repeat;
  background-position: right 8px center;
  background-size: 12px 12px;
  color: var(--uicx-text);
  border: 1px solid var(--uicx-border);
  border-radius: 7px;
  padding: 4px 26px 4px 9px;
  font-size: 12px;
  font-family: inherit;
  cursor: pointer;
  outline: none;
  transition: border-color 120ms ease, background-color 120ms ease;
}

.uicx-select:hover:not(:disabled) {
  background-color: var(--uicx-surface-hover);
}

.uicx-select:focus-visible {
  border-color: var(--uicx-accent-border);
  box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.25);
}

.uicx-select:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

/* Custom detail-level dropdown menu */
.uicx-detail-trigger {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  background: var(--uicx-surface);
  color: var(--uicx-text);
  border: 1px solid var(--uicx-border);
  border-radius: 7px;
  padding: 4px 7px;
  font-size: 12px;
  font-family: inherit;
  cursor: pointer;
  white-space: nowrap;
  transition: background 120ms ease, border-color 120ms ease, color 120ms ease;
}

.uicx-detail-trigger:hover:not(:disabled) {
  background: var(--uicx-surface-hover);
}

.uicx-detail-trigger.open {
  border-color: var(--uicx-accent-border);
  background: var(--uicx-accent-soft);
  color: var(--uicx-accent-text);
}

.uicx-detail-trigger:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.uicx-detail-chevron {
  font-size: 10px;
  color: var(--uicx-text-muted);
  transition: transform 140ms ease;
  display: inline-block;
}

.uicx-detail-trigger.open .uicx-detail-chevron {
  transform: rotate(180deg);
  color: var(--uicx-accent-text);
}

.uicx-detail-menu {
  position: fixed;
  width: 248px;
  background: var(--uicx-panel);
  border: 1px solid var(--uicx-border);
  border-radius: 11px;
  padding: 6px;
  box-shadow: var(--uicx-shadow-lg);
  z-index: 2147483647;
  pointer-events: auto;
  display: none;
  flex-direction: column;
  gap: 3px;
  animation: uicx-fade-in 110ms ease-out;
}

.uicx-detail-menu.visible {
  display: flex;
}

.uicx-detail-opt {
  appearance: none;
  border: 1px solid transparent;
  background: transparent;
  color: var(--uicx-text);
  border-radius: 8px;
  padding: 7px 9px;
  text-align: left;
  cursor: pointer;
  font-family: inherit;
  display: flex;
  flex-direction: column;
  gap: 2px;
  transition: background 110ms ease, border-color 110ms ease;
}

.uicx-detail-opt:hover {
  background: var(--uicx-btn-hover);
}

.uicx-detail-opt.selected {
  background: var(--uicx-accent-soft);
  border-color: var(--uicx-accent-border);
}

.uicx-detail-opt-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--uicx-text);
}

.uicx-detail-check {
  color: var(--uicx-accent-text);
  font-size: 12px;
}

.uicx-detail-opt-desc {
  font-size: 11px;
  color: var(--uicx-text-muted);
  line-height: 1.35;
}

.uicx-divider {
  width: 1px;
  height: 16px;
  background: var(--uicx-divider);
  margin: 0 1px;
}

/* Popover card */
.uicx-popover {
  position: fixed;
  pointer-events: auto;
  width: 340px;
  max-height: calc(100vh - 24px);
  overflow-y: auto;
  background: var(--uicx-panel-solid);
  color: var(--uicx-text);
  border: 1px solid var(--uicx-border);
  border-radius: 12px;
  padding: 12px;
  box-shadow: var(--uicx-shadow-lg);
  z-index: 2147483647;
  display: none;
}

.uicx-popover.visible {
  display: block;
}

.uicx-popover-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
  cursor: grab;
  user-select: none;
}

.uicx-popover-head:active {
  cursor: grabbing;
}

.uicx-popover-title {
  font-weight: 600;
  color: var(--uicx-text);
  font-size: 13px;
}

.uicx-popover-meta {
  font-size: 11px;
  color: var(--uicx-text-secondary);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  background: var(--uicx-surface);
  border: 1px solid var(--uicx-border-subtle);
  padding: 5px 8px;
  border-radius: 6px;
  margin-bottom: 8px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.uicx-pills-row {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-bottom: 8px;
}

.uicx-pill {
  border: 1px solid var(--uicx-border);
  background: var(--uicx-surface);
  color: var(--uicx-text-secondary);
  border-radius: 6px;
  padding: 3px 8px;
  font-size: 11px;
  cursor: pointer;
  font-family: inherit;
  transition: background 110ms ease, border-color 110ms ease, color 110ms ease;
}

.uicx-pill:hover {
  background: var(--uicx-surface-hover);
}

.uicx-pill.selected {
  border-color: var(--uicx-accent);
  background: var(--uicx-accent);
  color: #FFFFFF;
  font-weight: 600;
}

.uicx-textarea {
  width: 100%;
  min-height: 76px;
  resize: vertical;
  background: var(--uicx-surface);
  color: var(--uicx-text);
  border: 1px solid var(--uicx-border);
  border-radius: 8px;
  padding: 8px 10px;
  font-size: 13px;
  font-family: inherit;
  outline: none;
}

.uicx-textarea:focus {
  border-color: var(--uicx-accent-border);
}

.uicx-shot-preview {
  margin-top: 8px;
  background: var(--uicx-surface);
  border: 1px solid var(--uicx-border);
  border-radius: 8px;
  padding: 6px;
}

.uicx-shot-preview img {
  display: block;
  width: 100%;
  max-height: 120px;
  object-fit: contain;
  border-radius: 4px;
  background: var(--uicx-code-bg);
  margin-bottom: 6px;
}

.uicx-checkbox-row {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--uicx-text-secondary);
  cursor: pointer;
}

.uicx-popover-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 10px;
}

.uicx-foot-right {
  display: flex;
  gap: 6px;
}

/* Review drawer */
.uicx-drawer {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  width: 440px;
  max-width: 92vw;
  background: var(--uicx-panel-solid);
  color: var(--uicx-text);
  border-left: 1px solid var(--uicx-border);
  box-shadow: var(--uicx-shadow-lg);
  pointer-events: auto;
  z-index: 2147483647;
  display: none;
  flex-direction: column;
}

.uicx-drawer.visible {
  display: flex;
}

.uicx-drawer-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 14px;
  border-bottom: 1px solid var(--uicx-border-subtle);
}

.uicx-drawer-title {
  font-weight: 700;
  font-size: 14px;
  color: var(--uicx-text);
}

.uicx-lock-banner {
  display: none;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  background: var(--uicx-warn-bg);
  border-bottom: 1px solid var(--uicx-warn-border);
  padding: 8px 14px;
  font-size: 12px;
  color: var(--uicx-warn-text);
}

.uicx-lock-banner.visible {
  display: flex;
}

.uicx-drawer-list {
  flex: 1;
  overflow-y: auto;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.uicx-drawer-list.locked {
  opacity: 0.5;
  pointer-events: none;
}

.uicx-empty {
  color: var(--uicx-text-muted);
  text-align: center;
  padding: 28px 12px;
  font-size: 13px;
}

.uicx-item-card {
  background: var(--uicx-recessed);
  border: 1px solid var(--uicx-border-subtle);
  border-radius: 10px;
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.uicx-item-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.uicx-item-num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: 999px;
  color: #FFFFFF;
  font-size: 11px;
  font-weight: 700;
  flex-shrink: 0;
}

.uicx-item-sel {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
  color: var(--uicx-accent-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
  cursor: pointer;
}

.uicx-item-thumb {
  width: 100%;
  max-height: 110px;
  object-fit: contain;
  border-radius: 6px;
  background: var(--uicx-code-bg);
  border: 1px solid var(--uicx-border);
}

.uicx-item-controls {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
}

.uicx-drawer-prompt-sec {
  border-top: 1px solid var(--uicx-border-subtle);
  padding: 12px 14px;
  background: var(--uicx-recessed);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.uicx-drawer-prompt-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.uicx-drawer-prompt-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

/* Shortcut help popover */
.uicx-help-popover {
  position: fixed;
  bottom: 72px;
  left: 50%;
  transform: translateX(-50%);
  width: 340px;
  background: var(--uicx-panel);
  color: var(--uicx-text);
  border: 1px solid var(--uicx-border);
  border-radius: 12px;
  padding: 12px 14px;
  box-shadow: var(--uicx-shadow-lg);
  z-index: 2147483647;
  pointer-events: auto;
  display: none;
  flex-direction: column;
  gap: 8px;
  animation: uicx-fade-in 110ms ease-out;
}

.uicx-help-popover.visible {
  display: flex;
}

.uicx-help-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-weight: 600;
  color: var(--uicx-text);
  font-size: 13px;
  padding-bottom: 6px;
  border-bottom: 1px solid var(--uicx-border-subtle);
}

.uicx-help-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.uicx-help-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  color: var(--uicx-text-secondary);
}

.uicx-help-key {
  background: var(--uicx-kbd-bg);
  border: 1px solid var(--uicx-kbd-border);
  border-radius: 4px;
  padding: 1px 6px;
  font-size: 11px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  color: var(--uicx-accent-text);
}

.uicx-prompt-box {
  width: 100%;
  height: 160px;
  resize: vertical;
  background: var(--uicx-code-bg);
  color: var(--uicx-text);
  border: 1px solid var(--uicx-border);
  border-radius: 8px;
  padding: 8px 10px;
  font-size: 12px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  line-height: 1.5;
  outline: none;
}

.uicx-prompt-box:focus {
  border-color: var(--uicx-accent-border);
}

/* Toast */
.uicx-toast {
  position: fixed;
  top: 18px;
  right: 18px;
  background: var(--uicx-panel);
  color: var(--uicx-text);
  border: 1px solid var(--uicx-accent-border);
  border-radius: 10px;
  padding: 9px 14px;
  font-size: 13px;
  box-shadow: var(--uicx-shadow);
  z-index: 2147483647;
  pointer-events: none;
  opacity: 0;
  transform: translateY(-6px);
  transition: opacity 160ms ease, transform 160ms ease;
}

.uicx-toast.visible {
  opacity: 1;
  transform: translateY(0);
}

/* Token count badge */
.uicx-token-badge {
  font-size: 11px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  color: var(--uicx-accent-text);
  background: var(--uicx-kbd-bg);
  border: 1px solid var(--uicx-kbd-border);
  border-radius: 999px;
  padding: 1px 7px;
}

/* Settings popover */
.uicx-settings-popover {
  position: fixed;
  bottom: 72px;
  left: 50%;
  transform: translateX(-50%);
  width: 390px;
  max-width: calc(100vw - 24px);
  max-height: calc(100vh - 120px);
  overflow-y: auto;
  background: var(--uicx-panel);
  color: var(--uicx-text);
  border: 1px solid var(--uicx-border);
  border-radius: 12px;
  padding: 12px 14px;
  box-shadow: var(--uicx-shadow-lg);
  z-index: 2147483647;
  pointer-events: auto;
  display: none;
  flex-direction: column;
  gap: 10px;
  animation: uicx-fade-in 110ms ease-out;
}

.uicx-settings-popover.visible {
  display: flex;
}

.uicx-settings-form {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.uicx-settings-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
  color: var(--uicx-text-secondary);
}

.uicx-settings-block {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.uicx-settings-label {
  font-size: 12px;
  color: var(--uicx-text-muted);
}

/* Custom confirm dialog */
.uicx-confirm-backdrop {
  position: fixed;
  inset: 0;
  background: var(--uicx-backdrop);
  backdrop-filter: blur(4px);
  display: none;
  align-items: center;
  justify-content: center;
  z-index: 2147483647;
  pointer-events: auto;
  padding: 16px;
}

.uicx-confirm-backdrop.visible {
  display: flex;
}

.uicx-confirm-card {
  width: 340px;
  max-width: 100%;
  background: var(--uicx-panel-solid);
  border: 1px solid var(--uicx-border);
  border-radius: 14px;
  padding: 16px 18px;
  box-shadow: var(--uicx-shadow-lg);
  display: flex;
  flex-direction: column;
  gap: 10px;
  animation: uicx-fade-in 120ms ease-out;
}

.uicx-confirm-head {
  display: flex;
  align-items: center;
  gap: 9px;
}

.uicx-confirm-icon {
  width: 22px;
  height: 22px;
  border-radius: 999px;
  background: var(--uicx-danger-soft);
  border: 1px solid var(--uicx-danger-border);
  color: var(--uicx-danger-text);
  font-weight: 700;
  font-size: 13px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.uicx-confirm-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--uicx-text);
}

.uicx-confirm-desc {
  font-size: 12.5px;
  color: var(--uicx-text-muted);
  line-height: 1.55;
  padding-left: 31px;
}

.uicx-confirm-foot {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 4px;
}
`;
