import { describe, it, expect, beforeEach } from 'vitest';
import {
  generateCssSelector,
  getFullDomPath,
  extractElementSnapshot,
  truncateOuterHtml,
  querySelectorDeep,
  SHADOW_SEPARATOR,
} from '../src/content/selector';
import { MediaPauser } from '../src/content/media-pauser';

describe('selector and context extraction', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('prefers unique id or data-testid when generating CSS selector', () => {
    document.body.innerHTML = `
      <main>
        <button id="submit-order" class="btn primary">提交</button>
        <div data-testid="price-card" class="card">¥99</div>
      </main>
    `;
    const btn = document.getElementById('submit-order')!;
    const card = document.querySelector('[data-testid="price-card"]')!;

    expect(generateCssSelector(btn)).toBe('#submit-order');
    expect(generateCssSelector(card)).toBe('[data-testid="price-card"]');
  });

  it('uses nth-of-type to uniquely distinguish identical sibling elements', () => {
    document.body.innerHTML = `
      <ul class="nav">
        <li class="item">首页</li>
        <li class="item">订单</li>
        <li class="item">设置</li>
      </ul>
    `;
    const items = document.querySelectorAll('li.item');
    const sel = generateCssSelector(items[1]!);
    expect(document.querySelectorAll(sel)).toHaveLength(1);
    expect(document.querySelector(sel)).toBe(items[1]);
  });

  it('handles SVG elements safely where className is not a plain string', () => {
    document.body.innerHTML = `
      <div class="icon-wrap">
        <svg class="icon-svg" viewBox="0 0 24 24"><path class="icon-path" d="M0 0"></path></svg>
      </div>
    `;
    const path = document.querySelector('path')!;
    const snapshot = extractElementSnapshot(path);
    expect(snapshot.tagName).toBe('path');
    expect(snapshot.classes).toContain('icon-path');
    expect(snapshot.selector).toBeTruthy();
  });

  it('builds full DOM path and truncates long outerHTML', () => {
    document.body.innerHTML = `<section id="hero"><div class="inner"><p>${'测试文本'.repeat(200)}</p></div></section>`;
    const p = document.querySelector('p')!;
    expect(getFullDomPath(p)).toContain('body > section#hero > div.inner > p');
    const html = truncateOuterHtml(p, 80);
    expect(html.length).toBeLessThanOrEqual(81);
    expect(html.endsWith('…')).toBe(true);
  });

  it('generates and resolves selectors across Open Shadow DOM boundaries', () => {
    const host = document.createElement('div');
    host.id = 'widget-host';
    document.body.appendChild(host);

    const shadow = host.attachShadow({ mode: 'open' });
    const inner = document.createElement('button');
    inner.className = 'shadow-cta';
    inner.textContent = 'Shadow CTA';
    shadow.appendChild(inner);

    const sel = generateCssSelector(inner);
    expect(sel).toContain(`#widget-host${SHADOW_SEPARATOR}`);
    expect(querySelectorDeep(sel)).toBe(inner);
    expect(getFullDomPath(inner)).toContain('#shadow-root');
  });

  it('escapes backslashes and quotes in data-testid attribute selectors', () => {
    document.body.innerHTML = `<div id="wrap"><button></button></div>`;
    const btn = document.querySelector('button')!;
    btn.setAttribute('data-testid', 'a\\b"c');
    const sel = generateCssSelector(btn);
    expect(document.querySelector(sel)).toBe(btn);
  });

  it('continues climbing past duplicate ancestor IDs to produce a unique selector', () => {
    document.body.innerHTML = `
      <section class="first"><div id="dup"><span class="label">A</span></div></section>
      <section class="second"><div id="dup"><span class="label">B</span></div></section>
    `;
    const target = document.querySelectorAll('span.label')[1]!;
    const sel = generateCssSelector(target);
    expect(document.querySelectorAll(sel)).toHaveLength(1);
    expect(document.querySelector(sel)).toBe(target);
  });
});

describe('MediaPauser', () => {
  beforeEach(() => {
    document.head.innerHTML = '';
    document.body.innerHTML = '';
  });

  it('injects and removes pause style tag when toggling pause', () => {
    const pauser = new MediaPauser();
    expect(pauser.isPaused()).toBe(false);

    pauser.toggle();
    expect(pauser.isPaused()).toBe(true);
    expect(document.querySelector('style[data-uicx-pause]')).not.toBeNull();

    pauser.toggle();
    expect(pauser.isPaused()).toBe(false);
    expect(document.querySelector('style[data-uicx-pause]')).toBeNull();
  });

  it('handles async media.play() rejection cleanly on resume', async () => {
    const video = document.createElement('video');
    Object.defineProperty(video, 'paused', { value: false, configurable: true });
    Object.defineProperty(video, 'ended', { value: false, configurable: true });
    video.pause = () => {};
    video.play = () => Promise.reject(new Error('NotAllowedError'));
    document.body.appendChild(video);

    const pauser = new MediaPauser();
    pauser.pause();
    pauser.resume();
    await new Promise((r) => setTimeout(r, 0));
    expect(pauser.isPaused()).toBe(false);
  });
});
