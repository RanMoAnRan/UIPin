import { describe, it, expect, afterEach, vi } from 'vitest';
import { probeFrameworkInfo } from '../src/content/framework-probe';
import {
  inspectAngular,
  inspectReact,
  parseDebugStackLocation,
} from '../src/content/main-world-bridge';

describe('parseDebugStackLocation (React 19 _debugStack)', () => {
  it('extracts clean relative file path, line, and column from Chrome/V8 stack while skipping React internals', () => {
    const stack = [
      'Error: react-stack-top-frame',
      '    at fakeJSXCallSite (http://localhost:5173/node_modules/.vite/deps/react_jsx-dev-runtime.js?v=123:45:12)',
      '    at ProductCard (http://localhost:5173/src/components/ProductCard.tsx?t=9988:42:15)',
      '    at App (http://localhost:5173/src/App.tsx:10:5)',
    ].join('\n');

    expect(parseDebugStackLocation(stack)).toEqual({
      sourceFile: 'src/components/ProductCard.tsx',
      lineNumber: 42,
      columnNumber: 15,
    });
  });

  it('parses Firefox/Safari style stack frames', () => {
    const stack = 'Header@http://localhost:3000/src/layout/Header.tsx:18:7\n';
    expect(parseDebugStackLocation(stack)).toEqual({
      sourceFile: 'src/layout/Header.tsx',
      lineNumber: 18,
      columnNumber: 7,
    });
  });

  it('returns undefined when no user source frame exists', () => {
    const stack = 'Error\n    at render (http://localhost:5173/node_modules/react-dom/index.js:1:1)';
    expect(parseDebugStackLocation(stack)).toBeUndefined();
  });
});

describe('inspectReact', () => {
  it('falls back to React 19 _debugStack when _debugSource is absent', () => {
    const el = document.createElement('button');
    function SubmitButton() {}
    function CheckoutForm() {}

    const parentFiber = {
      type: CheckoutForm,
      return: null,
    };
    const childFiber = {
      type: SubmitButton,
      _debugStack: {
        stack:
          'Error\n    at SubmitButton (http://localhost:5173/src/checkout/SubmitButton.tsx:27:9)',
      },
      return: parentFiber,
    };

    (el as unknown as Record<string, unknown>).__reactFiber$test = childFiber;

    const info = inspectReact(el);
    expect(info).toEqual({
      framework: 'React',
      componentName: 'SubmitButton',
      componentChain: ['CheckoutForm', 'SubmitButton'],
      sourceFile: 'src/checkout/SubmitButton.tsx',
      lineNumber: 27,
      columnNumber: 9,
    });
  });
});

describe('inspectAngular', () => {
  afterEach(() => {
    delete window.ng;
    document.body.innerHTML = '';
  });

  it('collects deduplicated componentChain from ancestor DOM elements', () => {
    document.body.innerHTML = `<app-root><app-shell><app-card><button id="cta">Buy</button></app-card></app-shell></app-root>`;
    const root = document.querySelector('app-root')!;
    const shell = document.querySelector('app-shell')!;
    const card = document.querySelector('app-card')!;
    const btn = document.getElementById('cta')!;

    class AppRootComponent {}
    class ShellComponent {}
    class CardComponent {}

    const map = new Map<Element, object>([
      [root, new AppRootComponent()],
      [shell, new ShellComponent()],
      [card, new CardComponent()],
    ]);

    window.ng = {
      getComponent: (node) => map.get(node) ?? null,
      getOwningComponent: (node) => (node === btn ? map.get(card) ?? null : null),
    };

    const info = inspectAngular(btn);
    expect(info).toEqual({
      framework: 'Angular',
      componentName: 'CardComponent',
      componentChain: ['AppRootComponent', 'ShellComponent', 'CardComponent'],
    });
  });
});

describe('probeFrameworkInfo', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  it('deduplicates concurrent probes on the same element so attributes are not clobbered', async () => {
    const el = document.createElement('button');
    document.body.appendChild(el);

    let requestCount = 0;
    const onReq = () => {
      requestCount += 1;
    };
    window.addEventListener('uicx:probe-request', onReq);
    try {
      const p1 = probeFrameworkInfo(el);
      const p2 = probeFrameworkInfo(el);
      expect(p1).toBe(p2);
      await Promise.all([p1, p2]);
      expect(requestCount).toBe(1);
      expect(el.hasAttribute('data-uicx-probe-id')).toBe(false);
    } finally {
      window.removeEventListener('uicx:probe-request', onReq);
    }
  });

  it('skips deep shadow DOM probes when allowDeep is false', async () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const shadow = host.attachShadow({ mode: 'open' });
    const inner = document.createElement('span');
    shadow.appendChild(inner);

    const spy = vi.spyOn(window, 'dispatchEvent');
    const info = await probeFrameworkInfo(inner, { allowDeep: false });
    expect(info).toBeUndefined();
    expect(spy).not.toHaveBeenCalled();
  });
});
