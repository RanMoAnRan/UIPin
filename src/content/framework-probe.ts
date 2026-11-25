import type { FrameworkInfo } from '../shared/types';

let probeSeq = 0;
const inflightProbes = new WeakMap<Element, Promise<FrameworkInfo | undefined>>();

export interface ProbeOptions {
  /** Whether to allow deep Shadow DOM / iframe traversal if the element is not in top-level light DOM */
  allowDeep?: boolean;
}

export function probeFrameworkInfo(
  el: Element,
  options?: ProbeOptions
): Promise<FrameworkInfo | undefined> {
  const existing = inflightProbes.get(el);
  if (existing) return existing;

  const inTopLightDom =
    typeof document !== 'undefined' &&
    (typeof el.getRootNode === 'function' ? el.getRootNode() === document : el.ownerDocument === document);

  const deep = !inTopLightDom;
  if (deep && options?.allowDeep === false) {
    return Promise.resolve(undefined);
  }

  const promise = new Promise<FrameworkInfo | undefined>((resolve) => {
    const requestId = `uicx_${Date.now()}_${++probeSeq}`;
    let settled = false;

    const finish = (info?: FrameworkInfo) => {
      if (settled) return;
      settled = true;
      window.removeEventListener('uicx:probe-response', onResponse);
      if (el.getAttribute('data-uicx-probe-id') === requestId) {
        el.removeAttribute('data-uicx-probe-id');
      }
      inflightProbes.delete(el);
      resolve(info);
    };

    const onResponse = (event: Event) => {
      const detail = (event as CustomEvent<{ requestId?: string; info?: FrameworkInfo }>).detail;
      if (detail?.requestId === requestId) {
        finish(detail.info);
      }
    };

    window.addEventListener('uicx:probe-response', onResponse);
    el.setAttribute('data-uicx-probe-id', requestId);
    window.dispatchEvent(
      new CustomEvent('uicx:probe-request', { detail: { requestId, deep } })
    );

    // Fallback timeout if MAIN bridge is not available (e.g., unit tests or restricted CSP)
    setTimeout(() => finish(undefined), 30);
  });

  inflightProbes.set(el, promise);
  return promise;
}
