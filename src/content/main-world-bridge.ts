import type { FrameworkInfo } from '../shared/types';

declare global {
  interface Window {
    __UICX_MAIN_BRIDGE_INSTALLED__?: boolean;
    ng?: {
      getComponent?: (el: Element) => { constructor?: { name?: string } } | null;
      getOwningComponent?: (el: Element) => { constructor?: { name?: string } } | null;
    };
  }
}

interface AnyRecord {
  [key: string]: unknown;
}

const IGNORED_STACK_PATTERNS = [
  /node_modules[\\/]/i,
  /react-dom/i,
  /react_jsx/i,
  /jsx-dev-runtime/i,
  /scheduler/i,
  /fakeJSXCallSite/i,
  /^chrome-extension:/i,
];

export function parseDebugStackLocation(
  stack: unknown
): { sourceFile: string; lineNumber?: number; columnNumber?: number } | undefined {
  if (typeof stack !== 'string' || !stack) return undefined;
  const lines = stack.split('\n');

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // Match Chrome/V8: "at Comp (http://host/src/App.tsx:12:5)" or "at http://host/src/App.tsx:12:5"
    // Match Firefox/Safari: "Comp@http://host/src/App.tsx:12:5"
    const match =
      line.match(/\(([^()\s]+):(\d+):(\d+)\)\s*$/) ||
      line.match(/(?:at\s+|@)([^\s()]+):(\d+):(\d+)\s*$/);
    if (!match) continue;

    const rawFile = match[1];
    const lineNum = Number(match[2]);
    const colNum = Number(match[3]);
    if (!rawFile || IGNORED_STACK_PATTERNS.some((re) => re.test(rawFile))) {
      continue;
    }

    let cleaned = rawFile;
    try {
      const parsed = new URL(rawFile);
      cleaned = parsed.pathname.replace(/^\/+/, '');
    } catch {
      cleaned = rawFile.split('?')[0]?.replace(/^\/+/, '') || rawFile;
    }

    if (!cleaned) continue;
    return {
      sourceFile: cleaned,
      lineNumber: Number.isFinite(lineNum) ? lineNum : undefined,
      columnNumber: Number.isFinite(colNum) ? colNum : undefined,
    };
  }

  return undefined;
}

export function inspectReact(el: Element): FrameworkInfo | undefined {
  const keys = Object.keys(el);
  const fiberKey = keys.find(
    (k) => k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$')
  );
  if (!fiberKey) return undefined;

  let fiber = (el as unknown as AnyRecord)[fiberKey] as AnyRecord | null | undefined;
  const names: string[] = [];
  let sourceFile: string | undefined;
  let lineNumber: number | undefined;
  let columnNumber: number | undefined;
  let guard = 0;

  while (fiber && guard < 40) {
    guard += 1;
    const type = fiber.type as AnyRecord | ((...args: unknown[]) => unknown) | string | undefined;
    if (type && typeof type !== 'string') {
      const name =
        (type as AnyRecord).displayName ||
        (type as AnyRecord).name ||
        ((type as AnyRecord).render as AnyRecord | undefined)?.displayName ||
        ((type as AnyRecord).render as AnyRecord | undefined)?.name;
      if (typeof name === 'string' && name && !name.startsWith('_')) {
        if (!names.includes(name)) names.push(name);
      }
    }

    if (!sourceFile) {
      const owner = fiber._debugOwner as AnyRecord | undefined;
      const debugSource = (fiber._debugSource || owner?._debugSource) as
        | { fileName?: string; lineNumber?: number; columnNumber?: number }
        | undefined;
      if (debugSource?.fileName) {
        sourceFile = debugSource.fileName;
        lineNumber = debugSource.lineNumber;
        columnNumber = debugSource.columnNumber;
      } else {
        // React 19+ fallback: _debugStack (Error object with .stack)
        const debugStack =
          (fiber._debugStack as { stack?: string } | undefined)?.stack ||
          (owner?._debugStack as { stack?: string } | undefined)?.stack;
        const parsed = parseDebugStackLocation(debugStack);
        if (parsed) {
          sourceFile = parsed.sourceFile;
          lineNumber = parsed.lineNumber;
          columnNumber = parsed.columnNumber;
        }
      }
    }

    fiber = fiber.return as AnyRecord | null | undefined;
  }

  if (names.length === 0 && !sourceFile) return undefined;
  const chain = names.slice(0, 5).reverse();
  return {
    framework: 'React',
    componentName: names[0] || 'AnonymousComponent',
    componentChain: chain.length > 0 ? chain : undefined,
    sourceFile,
    lineNumber,
    columnNumber,
  };
}

function inspectVue(el: Element): FrameworkInfo | undefined {
  let cur: Element | null = el;
  let guard = 0;

  while (cur && guard < 20) {
    guard += 1;
    const rec = cur as unknown as AnyRecord;

    // Vue 3
    const v3 = rec.__vueParentComponent as AnyRecord | undefined;
    if (v3) {
      const names: string[] = [];
      let sourceFile: string | undefined;
      let inst: AnyRecord | null | undefined = v3;
      let depth = 0;
      while (inst && depth < 15) {
        depth += 1;
        const type = inst.type as AnyRecord | undefined;
        const name = (type?.name || type?.__name) as string | undefined;
        if (name && !names.includes(name)) names.push(name);
        if (!sourceFile && typeof type?.__file === 'string') {
          sourceFile = type.__file;
        }
        inst = inst.parent as AnyRecord | null | undefined;
      }
      if (names.length > 0 || sourceFile) {
        return {
          framework: 'Vue',
          componentName: names[0] || 'VueComponent',
          componentChain: names.slice(0, 5).reverse(),
          sourceFile,
        };
      }
    }

    // Vue 2
    const v2 = rec.__vue__ as AnyRecord | undefined;
    if (v2) {
      const options = v2.$options as AnyRecord | undefined;
      const name = (options?.name || options?._componentTag) as string | undefined;
      const file = options?.__file as string | undefined;
      if (name || file) {
        return {
          framework: 'Vue',
          componentName: name || 'VueComponent',
          sourceFile: file,
        };
      }
    }

    cur = cur.parentElement;
  }

  return undefined;
}

export function inspectAngular(el: Element): FrameworkInfo | undefined {
  const win = (el.ownerDocument?.defaultView ?? window) as Window & {
    ng?: Window['ng'];
  };
  const ng = win.ng || window.ng;
  if (!ng || (!ng.getComponent && !ng.getOwningComponent)) {
    return undefined;
  }

  const names: string[] = [];
  let cur: Element | null = el;
  let guard = 0;

  while (cur && guard < 30) {
    guard += 1;
    try {
      const comp = ng.getComponent?.(cur);
      const owning = ng.getOwningComponent?.(cur);
      for (const candidate of [comp, owning]) {
        const name = candidate?.constructor?.name;
        if (name && !names.includes(name)) {
          names.push(name);
        }
      }
    } catch {
      // Ignore Angular probe errors
    }

    if (cur.parentElement) {
      cur = cur.parentElement;
    } else {
      const rootNode: Node | null =
        typeof cur.getRootNode === 'function' ? cur.getRootNode() : null;
      cur =
        typeof ShadowRoot !== 'undefined' && rootNode instanceof ShadowRoot
          ? rootNode.host
          : null;
    }
  }

  if (names.length === 0) return undefined;
  const chain = names.slice(0, 5).reverse();
  return {
    framework: 'Angular',
    componentName: names[0]!,
    componentChain: chain.length > 0 ? chain : undefined,
  };
}

function inspectSvelte(el: Element): FrameworkInfo | undefined {
  let cur: Element | null = el;
  let guard = 0;
  while (cur && guard < 20) {
    guard += 1;
    const meta = (cur as unknown as AnyRecord).__svelte_meta as
      | { loc?: { file?: string; line?: number; char?: number; column?: number } }
      | undefined;
    if (meta?.loc?.file) {
      const file = meta.loc.file;
      const base = file.split('/').pop()?.replace(/\.svelte$/i, '') || 'SvelteComponent';
      return {
        framework: 'Svelte',
        componentName: base,
        sourceFile: file,
        lineNumber: meta.loc.line,
        columnNumber: meta.loc.column ?? meta.loc.char,
      };
    }
    cur = cur.parentElement;
  }
  return undefined;
}

function findProbeTargetDeep(
  selector: string,
  root: Document | ShadowRoot = document,
  depth = 0
): Element | null {
  if (depth > 8) return null;
  const direct = root.querySelector(selector);
  if (direct) return direct;

  // Search open shadow roots and same-origin iframes
  const all = root.querySelectorAll('*');
  for (let i = 0; i < all.length; i += 1) {
    const node = all[i]!;
    if (node.id === 'uicx-root') continue;
    if (node.shadowRoot) {
      const found = findProbeTargetDeep(selector, node.shadowRoot, depth + 1);
      if (found) return found;
    }
    if (node.tagName.toLowerCase() === 'iframe') {
      try {
        const iframeDoc = (node as HTMLIFrameElement).contentDocument;
        if (iframeDoc) {
          const found = findProbeTargetDeep(selector, iframeDoc, depth + 1);
          if (found) return found;
        }
      } catch {
        // Cross-origin iframe
      }
    }
  }
  return null;
}

export function inspectElement(el: Element): FrameworkInfo | undefined {
  return inspectReact(el) || inspectVue(el) || inspectAngular(el) || inspectSvelte(el);
}

if (typeof window !== 'undefined' && !window.__UICX_MAIN_BRIDGE_INSTALLED__) {
  window.__UICX_MAIN_BRIDGE_INSTALLED__ = true;
  window.addEventListener('uicx:probe-request', (event: Event) => {
    const detail = (event as CustomEvent<{ requestId: string; deep?: boolean }>).detail;
    if (!detail?.requestId) return;

    const selector = `[data-uicx-probe-id="${detail.requestId}"]`;
    const target = detail.deep ? findProbeTargetDeep(selector) : document.querySelector(selector);
    let info: FrameworkInfo | undefined;
    if (target) {
      try {
        info = inspectElement(target);
      } catch {
        info = undefined;
      }
    }

    window.dispatchEvent(
      new CustomEvent('uicx:probe-response', {
        detail: { requestId: detail.requestId, info },
      })
    );
  });
}
