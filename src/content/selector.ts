import type { ElementSnapshot, FrameworkInfo, RectBox } from '../shared/types';

export const SHADOW_SEPARATOR = ' >>> ';
export const IFRAME_SEPARATOR = ' => ';

const IMPORTANT_ATTRS = [
  'id',
  'name',
  'type',
  'role',
  'href',
  'src',
  'alt',
  'title',
  'placeholder',
  'aria-label',
  'aria-labelledby',
  'aria-expanded',
  'aria-selected',
  'data-testid',
  'data-test-id',
  'data-cy',
  'data-qa',
] as const;

const FORENSIC_STYLE_PROPS = [
  'display',
  'position',
  'width',
  'height',
  'margin',
  'padding',
  'font-size',
  'font-weight',
  'font-family',
  'line-height',
  'color',
  'background-color',
  'border',
  'border-radius',
  'z-index',
  'opacity',
  'flex-direction',
  'justify-content',
  'align-items',
  'gap',
] as const;

function escapeCssIdent(ident: string): string {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
    return CSS.escape(ident);
  }
  return ident.replace(/([!"#$%&'()*+,./:;<=>?@[\\\]^`{|}~])/g, '\\$1');
}

export function getElementClasses(el: Element): string[] {
  const raw = el.getAttribute('class');
  if (!raw) return [];
  return raw
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function isLikelyDynamicClass(cls: string): boolean {
  // Heuristic to skip CSS-in-JS random hash classes when building compact selectors
  if (/^(css|sc|emotion|styled)-[a-z0-9]{5,}$/i.test(cls)) return true;
  if (/^_[a-z0-9]{6,}$/i.test(cls)) return true;
  if (cls.length > 36 && /[0-9]/.test(cls)) return true;
  return false;
}

function isUniqueSelectorInRoot(
  selector: string,
  el: Element,
  root: Document | ShadowRoot
): boolean {
  try {
    const matches = root.querySelectorAll(selector);
    return matches.length === 1 && matches[0] === el;
  } catch {
    return false;
  }
}

function escapeCssAttrValue(val: string): string {
  return val.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\r/g, '\\r');
}

function generateCssSelectorInRoot(el: Element, root: Document | ShadowRoot): string {
  if (el.id && !/^\d/.test(el.id)) {
    const byId = `#${escapeCssIdent(el.id)}`;
    if (isUniqueSelectorInRoot(byId, el, root)) return byId;
  }

  for (const attr of ['data-testid', 'data-test-id', 'data-cy', 'data-qa'] as const) {
    const val = el.getAttribute(attr);
    if (val) {
      const byAttr = `[${attr}="${escapeCssAttrValue(val)}"]`;
      if (isUniqueSelectorInRoot(byAttr, el, root)) return byAttr;
    }
  }

  const parts: string[] = [];
  let current: Element | null = el;
  const docEl = root instanceof Document ? root.documentElement : null;

  while (current && current.nodeType === 1 && current !== docEl) {
    const tag = current.tagName.toLowerCase();
    if (current.id && !/^\d/.test(current.id)) {
      const idSeg = `#${escapeCssIdent(current.id)}`;
      const candidate = [idSeg, ...parts].join(' > ');
      if (isUniqueSelectorInRoot(candidate, el, root)) return candidate;
      // Ancestor ID is duplicated in DOM — do not break; continue climbing with a normal segment
    }

    const stableClasses = getElementClasses(current)
      .filter((c) => !isLikelyDynamicClass(c))
      .slice(0, 2);

    let segment = tag;
    if (stableClasses.length > 0) {
      segment += stableClasses.map((c) => `.${escapeCssIdent(c)}`).join('');
    }

    const parentNode: ParentNode | null = current.parentElement ?? (current.parentNode === root ? root : null);
    if (parentNode && 'children' in parentNode) {
      const sameTagSiblings = Array.from(parentNode.children).filter(
        (child) => child.tagName === current!.tagName
      );
      if (sameTagSiblings.length > 1) {
        const index = sameTagSiblings.indexOf(current) + 1;
        segment += `:nth-of-type(${index})`;
      }
    }

    parts.unshift(segment);
    const candidate = parts.join(' > ');
    if (isUniqueSelectorInRoot(candidate, el, root)) {
      return candidate;
    }

    current = current.parentElement;
  }

  return parts.join(' > ') || el.tagName.toLowerCase();
}

export function generateCssSelector(el: Element): string {
  const rootNode = typeof el.getRootNode === 'function' ? el.getRootNode() : el.ownerDocument;

  if (typeof ShadowRoot !== 'undefined' && rootNode instanceof ShadowRoot) {
    const hostSel = generateCssSelector(rootNode.host);
    const localSel = generateCssSelectorInRoot(el, rootNode);
    return `${hostSel}${SHADOW_SEPARATOR}${localSel}`;
  }

  const ownerDoc = el.ownerDocument || document;
  const localSel = generateCssSelectorInRoot(el, ownerDoc);

  if (ownerDoc !== document) {
    try {
      const frameEl = ownerDoc.defaultView?.frameElement;
      if (frameEl instanceof Element) {
        const frameSel = generateCssSelector(frameEl);
        return `${frameSel}${IFRAME_SEPARATOR}${localSel}`;
      }
    } catch {
      // Cross-origin frame access denied
    }
  }

  return localSel;
}

export function querySelectorDeep(
  selector: string,
  startRoot: Document | ShadowRoot = document
): Element | null {
  if (!selector) return null;

  if (!selector.includes(IFRAME_SEPARATOR) && !selector.includes(SHADOW_SEPARATOR)) {
    try {
      return startRoot.querySelector(selector);
    } catch {
      return null;
    }
  }

  // Tokenize preserving boundary types ('iframe' vs 'shadow')
  const steps: Array<{ boundary: 'start' | 'iframe' | 'shadow'; sel: string }> = [];
  let remaining = selector;
  let nextBoundary: 'start' | 'iframe' | 'shadow' = 'start';

  while (remaining.length > 0) {
    const iframeIdx = remaining.indexOf(IFRAME_SEPARATOR);
    const shadowIdx = remaining.indexOf(SHADOW_SEPARATOR);

    let cutIdx = -1;
    let sepLen = 0;
    let upcoming: 'iframe' | 'shadow' = 'shadow';

    if (iframeIdx >= 0 && (shadowIdx < 0 || iframeIdx < shadowIdx)) {
      cutIdx = iframeIdx;
      sepLen = IFRAME_SEPARATOR.length;
      upcoming = 'iframe';
    } else if (shadowIdx >= 0) {
      cutIdx = shadowIdx;
      sepLen = SHADOW_SEPARATOR.length;
      upcoming = 'shadow';
    }

    if (cutIdx < 0) {
      steps.push({ boundary: nextBoundary, sel: remaining.trim() });
      break;
    }

    steps.push({ boundary: nextBoundary, sel: remaining.slice(0, cutIdx).trim() });
    remaining = remaining.slice(cutIdx + sepLen);
    nextBoundary = upcoming;
  }

  let currentRoot: Document | ShadowRoot | null = startRoot;
  let currentEl: Element | null = null;

  for (const step of steps) {
    if (!step.sel) return null;
    if (step.boundary === 'shadow') {
      const hostEl = currentEl as Element | null;
      currentRoot = hostEl?.shadowRoot ?? null;
    } else if (step.boundary === 'iframe') {
      const frameEl = currentEl as Element | null;
      try {
        currentRoot =
          frameEl && frameEl.tagName.toLowerCase() === 'iframe'
            ? (frameEl as HTMLIFrameElement).contentDocument
            : null;
      } catch {
        currentRoot = null;
      }
    }
    if (!currentRoot) return null;
    try {
      currentEl = currentRoot.querySelector(step.sel);
    } catch {
      return null;
    }
    if (!currentEl) return null;
  }

  return currentEl;
}

export function getElementViewportRect(el: Element): RectBox {
  const rect = el.getBoundingClientRect();
  let offsetX = 0;
  let offsetY = 0;

  let curDoc: Document | null = el.ownerDocument;
  let guard = 0;
  while (curDoc && curDoc !== document && guard < 12) {
    guard += 1;
    try {
      const frameEl: Element | null = curDoc.defaultView?.frameElement ?? null;
      if (!(frameEl instanceof Element)) break;
      const frameRect = frameEl.getBoundingClientRect();
      offsetX += frameRect.left + (frameEl.clientLeft || 0);
      offsetY += frameRect.top + (frameEl.clientTop || 0);
      curDoc = frameEl.ownerDocument;
    } catch {
      break;
    }
  }

  return {
    x: rect.left + offsetX,
    y: rect.top + offsetY,
    width: rect.width,
    height: rect.height,
  };
}

export function getDeepTargetElementAt(
  clientX: number,
  clientY: number,
  ignoreHost?: Element | null
): Element | null {
  let root: Document | ShadowRoot = document;
  let x = clientX;
  let y = clientY;
  let best: Element | null = null;

  for (let depth = 0; depth < 12; depth += 1) {
    const getter: ((px: number, py: number) => Element[]) | undefined = (
      root as Document & { elementsFromPoint?: (px: number, py: number) => Element[] }
    ).elementsFromPoint;
    if (typeof getter !== 'function') break;

    const stack: Element[] = getter.call(root, x, y);
    let hit: Element | null = null;
    for (const el of stack) {
      if (ignoreHost && (el === ignoreHost || ignoreHost.contains(el))) continue;
      if (root instanceof Document && (el === root.documentElement || el === root.body)) continue;
      if (el === best) continue;
      hit = el;
      break;
    }

    if (!hit) break;
    best = hit;

    // Drill into Open Shadow DOM
    if (hit.shadowRoot && typeof hit.shadowRoot.elementsFromPoint === 'function') {
      root = hit.shadowRoot;
      continue;
    }

    // Drill into same-origin iframe
    if (hit.tagName.toLowerCase() === 'iframe') {
      try {
        const iframeDoc: Document | null = (hit as HTMLIFrameElement).contentDocument;
        if (iframeDoc && typeof iframeDoc.elementsFromPoint === 'function') {
          const rect = hit.getBoundingClientRect();
          x -= rect.left + (hit.clientLeft || 0);
          y -= rect.top + (hit.clientTop || 0);
          root = iframeDoc;
          continue;
        }
      } catch {
        // Cross-origin iframe cannot be inspected
      }
    }

    break;
  }

  return best;
}

export function getFullDomPath(el: Element): string {
  const segments: string[] = [];
  let current: Element | null = el;
  let guard = 0;

  while (current && current.nodeType === 1 && guard < 80) {
    guard += 1;
    const tag = current.tagName.toLowerCase();
    let seg = tag;
    if (current.id) {
      seg += `#${current.id}`;
    } else {
      const classes = getElementClasses(current).slice(0, 2);
      if (classes.length > 0) {
        seg += `.${classes.join('.')}`;
      }
    }
    segments.unshift(seg);

    if (current.parentElement) {
      current = current.parentElement;
      continue;
    }

    const rootNode: Node | null =
      typeof current.getRootNode === 'function' ? current.getRootNode() : null;
    if (typeof ShadowRoot !== 'undefined' && rootNode instanceof ShadowRoot) {
      segments.unshift('#shadow-root');
      current = rootNode.host;
      continue;
    }

    const ownerDoc: Document | null = current.ownerDocument;
    if (ownerDoc && ownerDoc !== document) {
      try {
        const frameEl: Element | null = ownerDoc.defaultView?.frameElement ?? null;
        if (frameEl instanceof Element) {
          segments.unshift('#iframe');
          current = frameEl;
          continue;
        }
      } catch {
        // Cross-origin frame
      }
    }

    current = null;
  }

  return segments.join(' > ');
}

export function getNearbyText(el: Element, maxLen = 160): string {
  const chunks: string[] = [];
  const prev = el.previousElementSibling?.textContent?.trim();
  const next = el.nextElementSibling?.textContent?.trim();
  const parentText = el.parentElement?.textContent?.replace(/\s+/g, ' ').trim();

  if (prev) chunks.push(prev.slice(0, 60));
  if (next) chunks.push(next.slice(0, 60));
  if (chunks.length === 0 && parentText) {
    chunks.push(parentText.slice(0, maxLen));
  }

  const joined = chunks.join(' | ').replace(/\s+/g, ' ').trim();
  return joined.length > maxLen ? `${joined.slice(0, maxLen)}…` : joined;
}

export function truncateOuterHtml(el: Element, maxLen = 480): string {
  const html = (el.outerHTML || '').replace(/\s+/g, ' ').trim();
  if (html.length <= maxLen) return html;
  return `${html.slice(0, maxLen)}…`;
}

export function extractComputedStyles(el: Element): Record<string, string> {
  const win = el.ownerDocument?.defaultView ?? (typeof window !== 'undefined' ? window : null);
  if (!win || typeof win.getComputedStyle !== 'function') {
    return {};
  }
  const style = win.getComputedStyle(el);
  const result: Record<string, string> = {};
  for (const prop of FORENSIC_STYLE_PROPS) {
    const val = style.getPropertyValue(prop).trim();
    if (val && val !== 'none' && val !== 'normal' && val !== 'auto' && val !== '0px') {
      result[prop] = val;
    }
  }
  return result;
}

export function extractElementSnapshot(
  el: Element,
  framework?: FrameworkInfo
): ElementSnapshot {
  const rect = getElementViewportRect(el);
  const scrollX = typeof window !== 'undefined' ? window.scrollX : 0;
  const scrollY = typeof window !== 'undefined' ? window.scrollY : 0;

  const attributes: Record<string, string> = {};
  for (const attr of IMPORTANT_ATTRS) {
    const val = el.getAttribute(attr);
    if (val !== null && val !== '') {
      attributes[attr] = val.length > 120 ? `${val.slice(0, 120)}…` : val;
    }
  }

  const rawText = (el.textContent || '').replace(/\s+/g, ' ').trim();
  const text = rawText.length > 140 ? `${rawText.slice(0, 140)}…` : rawText;

  return {
    selector: generateCssSelector(el),
    domPath: getFullDomPath(el),
    tagName: el.tagName.toLowerCase(),
    id: el.id || undefined,
    classes: getElementClasses(el),
    text,
    attributes,
    rect: {
      x: Math.round(rect.x),
      y: Math.round(rect.y),
      width: Math.round(rect.width),
      height: Math.round(rect.height),
    },
    docAnchor: {
      x: Math.round(rect.x + scrollX + rect.width / 2),
      y: Math.round(rect.y + scrollY + rect.height / 2),
    },
    nearbyText: getNearbyText(el),
    outerHtml: truncateOuterHtml(el),
    computedStyles: extractComputedStyles(el),
    framework,
  };
}

export function isPointOnTextCharacter(
  x: number,
  y: number,
  targetDoc: Document = document
): boolean {
  const doc = targetDoc as Document & {
    caretRangeFromPoint?: (x: number, y: number) => Range | null;
    caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null;
  };

  let node: Node | null = null;
  let offset = 0;

  if (typeof doc.caretPositionFromPoint === 'function') {
    const pos = doc.caretPositionFromPoint(x, y);
    if (pos) {
      node = pos.offsetNode;
      offset = pos.offset;
    }
  } else if (typeof doc.caretRangeFromPoint === 'function') {
    const range = doc.caretRangeFromPoint(x, y);
    if (range) {
      node = range.startContainer;
      offset = range.startOffset;
    }
  }

  if (!node || node.nodeType !== Node.TEXT_NODE) return false;
  const text = node.textContent || '';
  if (!text.trim()) return false;

  const range = targetDoc.createRange();
  const safeStart = Math.max(0, Math.min(offset, text.length - 1));
  const safeEnd = Math.min(text.length, safeStart + 1);
  if (safeStart === safeEnd) return false;

  range.setStart(node, safeStart);
  range.setEnd(node, safeEnd);
  const charRect = range.getBoundingClientRect();
  if (charRect.width === 0 && charRect.height === 0) return false;

  const pad = 4;
  return (
    x >= charRect.left - pad &&
    x <= charRect.right + pad &&
    y >= charRect.top - pad &&
    y <= charRect.bottom + pad
  );
}
