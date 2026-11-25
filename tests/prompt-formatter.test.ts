import { describe, it, expect } from 'vitest';
import { estimateTokens, formatPrompt } from '../src/shared/prompt-formatter';
import type { AnnotationItem, ElementSnapshot, PageContextInfo } from '../src/shared/types';

const pageContext: PageContextInfo = {
  url: 'https://app.example.com/checkout',
  title: '结算页 - 示例商城',
  viewportWidth: 1440,
  viewportHeight: 900,
  devicePixelRatio: 2,
  scrollX: 0,
  scrollY: 120,
  userAgent: 'Mozilla/5.0 Chrome/135.0',
};

const btnSnapshot: ElementSnapshot = {
  selector: 'button.pay-btn',
  domPath: 'html > body > main > section.summary > button.pay-btn',
  tagName: 'button',
  id: 'pay-now',
  classes: ['pay-btn', 'primary'],
  text: '提交订单',
  attributes: { id: 'pay-now', type: 'submit', 'data-testid': 'pay-btn' },
  rect: { x: 800, y: 620, width: 160, height: 44 },
  docAnchor: { x: 880, y: 740 },
  nearbyText: '合计 ¥299.00 | 优惠券已减 ¥20',
  outerHtml: '<button id="pay-now" class="pay-btn primary" type="submit">提交订单</button>',
  computedStyles: {
    display: 'inline-flex',
    backgroundColor: 'rgb(37, 99, 235)',
    fontSize: '16px',
  },
  framework: {
    framework: 'React',
    componentName: 'CheckoutFooter',
    componentChain: ['App', 'CheckoutPage', 'CheckoutFooter'],
    sourceFile: 'src/pages/CheckoutFooter.tsx',
    lineNumber: 42,
  },
};

const sampleItems: AnnotationItem[] = [
  {
    id: '1',
    number: 1,
    kind: 'element',
    workType: 'fix',
    priority: 'blocking',
    comment: '按钮文案改成「立即支付」并加大圆角',
    createdAt: 1,
    updatedAt: 1,
    element: btnSnapshot,
  },
  {
    id: '2',
    number: 2,
    kind: 'text',
    workType: 'change',
    priority: 'important',
    comment: '改为「预计 24 小时内发货」',
    selectedText: '预计 48 小时内发货',
    createdAt: 2,
    updatedAt: 2,
    element: {
      ...btnSnapshot,
      selector: 'p.shipping-tip',
      tagName: 'p',
      classes: ['shipping-tip'],
      text: '预计 48 小时内发货',
      framework: undefined,
    },
  },
  {
    id: '3',
    number: 3,
    kind: 'multi',
    workType: 'change',
    priority: 'suggestion',
    comment: '这几个图标统一对齐到基线',
    createdAt: 3,
    updatedAt: 3,
    elements: [
      { ...btnSnapshot, selector: '.icon-a', text: '' },
      { ...btnSnapshot, selector: '.icon-b', text: '' },
    ],
  },
  {
    id: '4',
    number: 4,
    kind: 'region',
    workType: 'question',
    priority: 'suggestion',
    comment: '',
    createdAt: 4,
    updatedAt: 4,
    region: {
      viewportRect: { x: 100, y: 200, width: 320, height: 180 },
      docRect: { x: 100, y: 320, width: 320, height: 180 },
      screenshotDataUrl: 'data:image/png;base64,AAAA',
      includeScreenshot: true,
    },
  },
  {
    id: '5',
    number: 5,
    kind: 'move',
    workType: 'change',
    priority: 'important',
    comment: '移到价格标签右侧',
    createdAt: 5,
    updatedAt: 5,
    move: {
      source: btnSnapshot,
      deltaX: 120,
      deltaY: -24,
      distance: 122,
      targetDocPoint: { x: 1000, y: 716 },
      dropTarget: {
        selector: '.price-row',
        tagName: 'div',
        text: '¥299.00',
      },
    },
  },
];

describe('formatPrompt', () => {
  it('returns empty string when there are no items', () => {
    expect(formatPrompt([], 'standard', pageContext)).toBe('');
  });

  it('formats compact level as one line per item with Chinese tags and component info', () => {
    const out = formatPrompt(sampleItems, 'compact', pageContext);
    const lines = out.trim().split('\n');
    expect(lines).toHaveLength(5);
    expect(lines[0]).toContain('1. [修复/阻塞]');
    expect(lines[0]).toContain('button.pay-btn');
    expect(lines[0]).toContain('CheckoutFooter');
    expect(lines[0]).toContain('src/pages/CheckoutFooter.tsx:42');
    // Region with empty comment should not have dangling dash
    expect(lines[3]).toContain('4. [疑问/建议]');
    expect(lines[3]).toContain('附图 #4');
    expect(lines[3]).not.toMatch(/—\s*$/);
  });

  it('formats standard level with Chinese headers and all 5 annotation kinds', () => {
    const out = formatPrompt(sampleItems, 'standard', pageContext);
    expect(out).toContain('页面：结算页 - 示例商城');
    expect(out).toContain('链接：https://app.example.com/checkout');
    expect(out).toContain('选中文本：「预计 48 小时内发货」');
    expect(out).toContain('.icon-a');
    expect(out).toContain('.icon-b');
    expect(out).toContain('附图：见剪贴板截图 #4');
    expect(out).toContain('水平 +120px，垂直 -24px（直线 122px）');
    expect(out).toContain('落点目标：.price-row');
  });

  it('adds attributes, rect, nearby text, and HTML in detailed level', () => {
    const out = formatPrompt([sampleItems[0]!], 'detailed', pageContext);
    expect(out).toContain('属性：');
    expect(out).toContain('data-testid="pay-btn"');
    expect(out).toContain('位置与尺寸：x=800, y=620, 160×44px');
    expect(out).toContain('周边文本：合计 ¥299.00');
    expect(out).toContain('HTML：<button id="pay-now"');
  });

  it('adds full DOM path, computed styles, and browser environment in forensic level', () => {
    const out = formatPrompt([sampleItems[0]!], 'forensic', pageContext);
    expect(out).toContain('完整 DOM 路径：html > body > main > section.summary > button.pay-btn');
    expect(out).toContain('计算样式：');
    expect(out).toContain('display: inline-flex');
    expect(out).toContain('浏览器环境：');
    expect(out).toContain('视口 1440×900');
    expect(out).toContain('DPR 2');
  });

  it('supports English output, custom prefix, element screenshots, and token estimation', () => {
    const withShot: AnnotationItem = {
      ...sampleItems[0]!,
      includeScreenshot: true,
      screenshotDataUrl: 'data:image/webp;base64,BBBB',
    };
    const out = formatPrompt([withShot], 'standard', pageContext, {
      language: 'en',
      prefix: 'Only update Tailwind classes.',
    });
    expect(out.startsWith('Only update Tailwind classes.\n\n# UI Context Feedback')).toBe(true);
    expect(out).toContain('[Fix | Priority: Blocking | Element]');
    expect(out).toContain('Selector: button.pay-btn');
    expect(out).toContain('Screenshot: See clipboard screenshot #1');
    expect(estimateTokens('')).toBe(0);
    expect(estimateTokens(out)).toBeGreaterThan(20);
  });

  it('formats relative spacing and alignment details for move annotations in zh and en', () => {
    const moveWithSpacing: AnnotationItem = {
      ...sampleItems[4]!,
      move: {
        ...sampleItems[4]!.move!,
        spacing: {
          parent: {
            selector: '.summary',
            top: 16,
            right: 24,
            bottom: 32,
            left: 48,
          },
          nearest: {
            left: { target: '.price-label', distance: 12 },
            top: { target: '.subtotal-row', distance: 8 },
          },
          alignments: ['左对齐 .price-label', '水平居中 .summary'],
        },
      },
    };

    const zhStandard = formatPrompt([moveWithSpacing], 'standard', pageContext, { language: 'zh' });
    expect(zhStandard).toContain('父容器间距（.summary）');
    expect(zhStandard).toContain('上 16px');
    expect(zhStandard).toContain('相邻间距');
    expect(zhStandard).toContain('左距 .price-label 12px');
    expect(zhStandard).toContain('对齐参考：左对齐 .price-label');

    const enStandard = formatPrompt([moveWithSpacing], 'standard', pageContext, { language: 'en' });
    expect(enStandard).toContain('Parent spacing (.summary)');
    expect(enStandard).toContain('top 16px');
    expect(enStandard).toContain('Sibling spacing');
    expect(enStandard).toContain('left 12px from .price-label');

    const zhCompact = formatPrompt([moveWithSpacing], 'compact', pageContext, { language: 'zh' });
    expect(zhCompact).toContain('父距');
  });
});
