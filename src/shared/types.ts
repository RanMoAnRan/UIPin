export type WorkType = 'fix' | 'change' | 'question' | 'approve';

export type Priority = 'blocking' | 'important' | 'suggestion';

export type DetailLevel = 'compact' | 'standard' | 'detailed' | 'forensic';

export type ThemeMode = 'dark' | 'light' | 'system';

export type UiLanguage = 'zh' | 'en';

export type PromptLanguage = 'zh' | 'en';

export type AnnotationKind = 'element' | 'text' | 'multi' | 'region' | 'move';

export interface FrameworkInfo {
  framework: 'React' | 'Vue' | 'Angular' | 'Svelte';
  componentName: string;
  componentChain?: string[];
  sourceFile?: string;
  lineNumber?: number;
  columnNumber?: number;
}

export interface RectBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ElementSnapshot {
  selector: string;
  domPath: string;
  tagName: string;
  id?: string;
  classes: string[];
  text: string;
  attributes: Record<string, string>;
  rect: RectBox;
  /** Document-relative anchor coordinates used as fallback if selector breaks after reload */
  docAnchor: { x: number; y: number };
  nearbyText?: string;
  outerHtml?: string;
  computedStyles?: Record<string, string>;
  framework?: FrameworkInfo;
}

export interface RegionSnapshot {
  /** Viewport coordinates at capture time */
  viewportRect: RectBox;
  /** Document-relative coordinates for persistent marker positioning */
  docRect: RectBox;
  screenshotDataUrl?: string;
  includeScreenshot: boolean;
}

export interface MoveSpacingEdge {
  target: string;
  distance: number;
}

export interface MoveSpacingSnapshot {
  parent?: {
    selector: string;
    top: number;
    right: number;
    bottom: number;
    left: number;
  };
  nearest?: {
    top?: MoveSpacingEdge;
    right?: MoveSpacingEdge;
    bottom?: MoveSpacingEdge;
    left?: MoveSpacingEdge;
  };
  alignments?: string[];
}

export interface MoveSnapshot {
  source: ElementSnapshot;
  deltaX: number;
  deltaY: number;
  distance: number;
  targetDocPoint: { x: number; y: number };
  dropTarget?: {
    selector: string;
    tagName: string;
    text?: string;
    framework?: FrameworkInfo;
  };
  spacing?: MoveSpacingSnapshot;
}

export interface AnnotationItem {
  id: string;
  number: number;
  kind: AnnotationKind;
  workType: WorkType;
  priority: Priority;
  comment: string;
  createdAt: number;
  updatedAt: number;
  /** Present for 'element' and 'text' */
  element?: ElementSnapshot;
  /** Present for 'text' */
  selectedText?: string;
  /** Present for 'multi' */
  elements?: ElementSnapshot[];
  /** Present for 'region' */
  region?: RegionSnapshot;
  /** Present for 'move' */
  move?: MoveSnapshot;
  /** Optional element screenshot attached to non-region annotations */
  screenshotDataUrl?: string;
  includeScreenshot?: boolean;
}

export interface PageContextInfo {
  url: string;
  title: string;
  viewportWidth: number;
  viewportHeight: number;
  devicePixelRatio: number;
  scrollX: number;
  scrollY: number;
  userAgent: string;
}

export interface ExtensionSettings {
  detailLevel: DetailLevel;
  theme: ThemeMode;
  uiLanguage: UiLanguage;
  autoClearOnCopy: boolean;
  promptLanguage: PromptLanguage;
  promptPrefix: string;
}

export type RuntimeMessage =
  | { type: 'PING_ANNOTATOR' }
  | { type: 'TOGGLE_ANNOTATOR' }
  | { type: 'SET_BADGE'; active: boolean; count?: number; uiLanguage?: UiLanguage }
  | { type: 'CAPTURE_VISIBLE_TAB' };

export interface CaptureVisibleTabResponse {
  ok: boolean;
  dataUrl?: string;
  error?: string;
}
