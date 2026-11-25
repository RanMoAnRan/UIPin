import {
  KIND_LABELS,
  KIND_LABELS_EN,
  PRIORITY_LABELS,
  PRIORITY_LABELS_EN,
  WORK_TYPE_LABELS,
  WORK_TYPE_LABELS_EN,
} from './constants';
import type {
  AnnotationItem,
  DetailLevel,
  ElementSnapshot,
  FrameworkInfo,
  PageContextInfo,
  PromptLanguage,
  RectBox,
} from './types';

export interface FormatPromptOptions {
  language?: PromptLanguage;
  prefix?: string;
}

export function estimateTokens(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  let cjkCount = 0;
  let otherCount = 0;
  for (let i = 0; i < trimmed.length; i += 1) {
    const code = trimmed.charCodeAt(i);
    if (
      (code >= 0x4e00 && code <= 0x9fff) ||
      (code >= 0x3400 && code <= 0x4dbf) ||
      (code >= 0x3000 && code <= 0x303f) ||
      (code >= 0xff00 && code <= 0xffef)
    ) {
      cjkCount += 1;
    } else {
      otherCount += 1;
    }
  }
  return Math.max(1, Math.ceil(cjkCount * 1.4 + otherCount / 4));
}

function hasAttachedScreenshot(item: AnnotationItem): boolean {
  if (item.kind === 'region') {
    return Boolean(item.region?.includeScreenshot && item.region.screenshotDataUrl);
  }
  return Boolean(item.includeScreenshot && item.screenshotDataUrl);
}

function formatFrameworkInline(fw?: FrameworkInfo): string {
  if (!fw) return '';
  const loc = fw.sourceFile
    ? ` ${fw.sourceFile}${fw.lineNumber ? `:${fw.lineNumber}` : ''}`
    : '';
  return `<${fw.componentName}>${loc}`;
}

function formatSignedPx(val: number): string {
  const rounded = Math.round(val);
  return `${rounded >= 0 ? '+' : ''}${rounded}px`;
}

function formatRect(rect: RectBox): string {
  return `x=${Math.round(rect.x)}, y=${Math.round(rect.y)}, ${Math.round(rect.width)}×${Math.round(rect.height)}px`;
}

function formatCompactItem(item: AnnotationItem, lang: PromptLanguage): string {
  const isEn = lang === 'en';
  const wt = isEn ? WORK_TYPE_LABELS_EN[item.workType] : WORK_TYPE_LABELS[item.workType];
  const pr = isEn ? PRIORITY_LABELS_EN[item.priority] : PRIORITY_LABELS[item.priority];
  const tag = `[${wt}/${pr}]`;
  const parts: string[] = [`${item.number}. ${tag}`];
  const hasImg = hasAttachedScreenshot(item);
  const imgTag = hasImg ? (isEn ? ` [Screenshot #${item.number}]` : ` [附图 #${item.number}]`) : '';

  if (item.kind === 'element' && item.element) {
    const fw = formatFrameworkInline(item.element.framework);
    parts.push(`${fw ? `${item.element.selector} (${fw})` : item.element.selector}${imgTag}`);
  } else if (item.kind === 'text') {
    const sel = item.element?.selector ?? (isEn ? 'Page text' : '页面文本');
    const quote = item.selectedText ? (isEn ? `"${item.selectedText}"` : `「${item.selectedText}」`) : '';
    parts.push(`${sel} ${quote}`.trim() + imgTag);
  } else if (item.kind === 'multi' && item.elements) {
    const label = isEn ? `Multi(${item.elements.length})` : `多选(${item.elements.length})`;
    parts.push(`${label}: ${item.elements.map((e) => e.selector).join(', ')}${imgTag}`);
  } else if (item.kind === 'region' && item.region) {
    const label = isEn ? 'Region' : '区域';
    parts.push(`${label}(${formatRect(item.region.viewportRect)})${imgTag}`);
  } else if (item.kind === 'move' && item.move) {
    const drop = item.move.dropTarget ? ` -> ${item.move.dropTarget.selector}` : '';
    const moveWord = isEn ? 'Move' : '移动';
    const parentSp = item.move.spacing?.parent;
    const spSummary = parentSp
      ? isEn
        ? `; parent T${parentSp.top}/R${parentSp.right}/B${parentSp.bottom}/L${parentSp.left}px`
        : `；父距 上${parentSp.top}/右${parentSp.right}/下${parentSp.bottom}/左${parentSp.left}px`
      : '';
    parts.push(
      `${moveWord} ${item.move.source.selector} (${formatSignedPx(item.move.deltaX)}, ${formatSignedPx(item.move.deltaY)}${drop}${spSummary})${imgTag}`
    );
  }

  const comment = item.comment.trim();
  if (comment) {
    return `${parts.join(' ')} — ${comment}`;
  }
  return parts.join(' ');
}

function appendElementDetails(
  lines: string[],
  el: ElementSnapshot,
  level: DetailLevel,
  lang: PromptLanguage,
  prefix = ''
): void {
  const isEn = lang === 'en';
  lines.push(`${prefix}- ${isEn ? 'Selector: ' : '选择器：'}${el.selector}`);
  if (el.framework) {
    const chain =
      el.framework.componentChain && el.framework.componentChain.length > 1
        ? isEn
          ? ` (chain: ${el.framework.componentChain.join(' > ')})`
          : `（组件链：${el.framework.componentChain.join(' > ')}）`
        : '';
    const src = el.framework.sourceFile
      ? `${isEn ? ', source: ' : '，源码：'}${el.framework.sourceFile}${el.framework.lineNumber ? `:${el.framework.lineNumber}` : ''}`
      : '';
    lines.push(
      `${prefix}- ${isEn ? 'Component: ' : '框架组件：'}${el.framework.framework} <${el.framework.componentName}>${chain}${src}`
    );
  }
  if (el.text.trim()) {
    lines.push(`${prefix}- ${isEn ? 'Text: ' : '文本：'}${el.text.trim()}`);
  }
  if (el.classes.length > 0) {
    lines.push(`${prefix}- ${isEn ? 'Classes: ' : '类名：'}${el.classes.join(' ')}`);
  }

  if (level === 'detailed' || level === 'forensic') {
    const attrEntries = Object.entries(el.attributes);
    if (attrEntries.length > 0) {
      const attrStr = attrEntries.map(([k, v]) => `${k}="${v}"`).join(' ');
      lines.push(`${prefix}- ${isEn ? 'Attributes: ' : '属性：'}${attrStr}`);
    }
    lines.push(`${prefix}- ${isEn ? 'Bounds: ' : '位置与尺寸：'}${formatRect(el.rect)}`);
    if (el.nearbyText && el.nearbyText.trim()) {
      lines.push(`${prefix}- ${isEn ? 'Nearby text: ' : '周边文本：'}${el.nearbyText.trim()}`);
    }
    if (el.outerHtml && el.outerHtml.trim()) {
      lines.push(`${prefix}- ${isEn ? 'HTML: ' : 'HTML：'}${el.outerHtml.trim()}`);
    }
  }

  if (level === 'forensic') {
    lines.push(`${prefix}- ${isEn ? 'Full DOM path: ' : '完整 DOM 路径：'}${el.domPath}`);
    if (el.computedStyles && Object.keys(el.computedStyles).length > 0) {
      const styles = Object.entries(el.computedStyles)
        .map(([k, v]) => `${k}: ${v}`)
        .join('; ');
      lines.push(`${prefix}- ${isEn ? 'Computed styles: ' : '计算样式：'}${styles}`);
    }
  }
}

function formatStructuredItem(
  item: AnnotationItem,
  level: DetailLevel,
  lang: PromptLanguage
): string {
  const isEn = lang === 'en';
  const lines: string[] = [];
  const typeLabel = isEn ? WORK_TYPE_LABELS_EN[item.workType] : WORK_TYPE_LABELS[item.workType];
  const prioLabel = isEn ? PRIORITY_LABELS_EN[item.priority] : PRIORITY_LABELS[item.priority];
  const kindLabel = isEn ? KIND_LABELS_EN[item.kind] : KIND_LABELS[item.kind];

  lines.push(
    isEn
      ? `### ${item.number}. [${typeLabel} | Priority: ${prioLabel} | ${kindLabel}]`
      : `### ${item.number}. [${typeLabel} | 优先级：${prioLabel} | ${kindLabel}]`
  );

  if (item.kind === 'element' && item.element) {
    appendElementDetails(lines, item.element, level, lang);
    if (hasAttachedScreenshot(item)) {
      lines.push(
        isEn
          ? `- Screenshot: See clipboard screenshot #${item.number}`
          : `- 附图：见剪贴板截图 #${item.number}`
      );
    }
  } else if (item.kind === 'text') {
    if (item.selectedText) {
      lines.push(
        isEn
          ? `- Selected text: "${item.selectedText}"`
          : `- 选中文本：「${item.selectedText}」`
      );
    }
    if (item.element) {
      appendElementDetails(lines, item.element, level, lang);
    }
  } else if (item.kind === 'multi' && item.elements) {
    lines.push(
      isEn
        ? `- Selected elements: ${item.elements.length}`
        : `- 选中元素数：${item.elements.length} 个`
    );
    item.elements.forEach((el, idx) => {
      lines.push(isEn ? `  ${idx + 1}) Element ${idx + 1}:` : `  ${idx + 1}) 元素 ${idx + 1}：`);
      appendElementDetails(lines, el, level, lang, '  ');
    });
  } else if (item.kind === 'region' && item.region) {
    lines.push(
      `${isEn ? '- Region: ' : '- 框选区域：'}${formatRect(item.region.viewportRect)}`
    );
    if (hasAttachedScreenshot(item)) {
      lines.push(
        isEn
          ? `- Screenshot: See clipboard screenshot #${item.number}`
          : `- 附图：见剪贴板截图 #${item.number}`
      );
    }
  } else if (item.kind === 'move' && item.move) {
    lines.push(
      isEn
        ? `- Move delta: X ${formatSignedPx(item.move.deltaX)}, Y ${formatSignedPx(item.move.deltaY)} (distance ${Math.round(item.move.distance)}px)`
        : `- 移动位移：水平 ${formatSignedPx(item.move.deltaX)}，垂直 ${formatSignedPx(item.move.deltaY)}（直线 ${Math.round(item.move.distance)}px）`
    );
    if (item.move.dropTarget) {
      const textHint = item.move.dropTarget.text
        ? isEn
          ? ` ("${item.move.dropTarget.text}")`
          : `（「${item.move.dropTarget.text}」）`
        : '';
      lines.push(
        `${isEn ? '- Drop target: ' : '- 落点目标：'}${item.move.dropTarget.selector}${textHint}`
      );
      if (item.move.dropTarget.framework) {
        lines.push(
          `${isEn ? '- Drop component: ' : '- 落点组件：'}${formatFrameworkInline(item.move.dropTarget.framework)}`
        );
      }
    }
    if (item.move.spacing) {
      const sp = item.move.spacing;
      if (sp.parent) {
        lines.push(
          isEn
            ? `- Parent spacing (${sp.parent.selector}): top ${sp.parent.top}px, right ${sp.parent.right}px, bottom ${sp.parent.bottom}px, left ${sp.parent.left}px`
            : `- 父容器间距（${sp.parent.selector}）：上 ${sp.parent.top}px，右 ${sp.parent.right}px，下 ${sp.parent.bottom}px，左 ${sp.parent.left}px`
        );
      }
      if (sp.nearest) {
        const edgeParts: string[] = [];
        if (sp.nearest.top) {
          edgeParts.push(
            isEn
              ? `top ${sp.nearest.top.distance}px from ${sp.nearest.top.target}`
              : `上距 ${sp.nearest.top.target} ${sp.nearest.top.distance}px`
          );
        }
        if (sp.nearest.right) {
          edgeParts.push(
            isEn
              ? `right ${sp.nearest.right.distance}px from ${sp.nearest.right.target}`
              : `右距 ${sp.nearest.right.target} ${sp.nearest.right.distance}px`
          );
        }
        if (sp.nearest.bottom) {
          edgeParts.push(
            isEn
              ? `bottom ${sp.nearest.bottom.distance}px from ${sp.nearest.bottom.target}`
              : `下距 ${sp.nearest.bottom.target} ${sp.nearest.bottom.distance}px`
          );
        }
        if (sp.nearest.left) {
          edgeParts.push(
            isEn
              ? `left ${sp.nearest.left.distance}px from ${sp.nearest.left.target}`
              : `左距 ${sp.nearest.left.target} ${sp.nearest.left.distance}px`
          );
        }
        if (edgeParts.length > 0) {
          lines.push(
            `${isEn ? '- Sibling spacing: ' : '- 相邻间距：'}${edgeParts.join(isEn ? ', ' : '，')}`
          );
        }
      }
      if (sp.alignments && sp.alignments.length > 0) {
        lines.push(
          `${isEn ? '- Alignments: ' : '- 对齐参考：'}${sp.alignments.join(isEn ? ', ' : '、')}`
        );
      }
    }
    lines.push(isEn ? '- Source element:' : '- 移动源元素：');
    appendElementDetails(lines, item.move.source, level, lang, '  ');
  }

  const comment = item.comment.trim();
  if (comment) {
    lines.push(`${isEn ? '- Note: ' : '- 修改说明：'}${comment}`);
  } else if (hasAttachedScreenshot(item)) {
    lines.push(
      isEn
        ? '- Note: (No text note; please refer directly to the attached screenshot)'
        : '- 修改说明：（无文字说明，请直接参考对应区域截图）'
    );
  }

  return lines.join('\n');
}

export function formatPrompt(
  items: AnnotationItem[],
  detailLevel: DetailLevel,
  pageContext: PageContextInfo,
  options?: FormatPromptOptions
): string {
  if (items.length === 0) return '';

  const lang: PromptLanguage = options?.language ?? 'zh';
  const isEn = lang === 'en';
  const prefix = options?.prefix?.trim() ?? '';
  const sorted = [...items].sort((a, b) => a.number - b.number);

  let body: string;
  if (detailLevel === 'compact') {
    body = sorted.map((it) => formatCompactItem(it, lang)).join('\n');
  } else {
    const blocks: string[] = [];
    const headerLines = isEn
      ? [
          `# UI Context Feedback (${sorted.length} ${sorted.length === 1 ? 'item' : 'items'})`,
          `- Page: ${pageContext.title || 'Untitled page'}`,
          `- URL: ${pageContext.url}`,
        ]
      : [
          `# 页面 UI 修改上下文（共 ${sorted.length} 项）`,
          `- 页面：${pageContext.title || '未命名页面'}`,
          `- 链接：${pageContext.url}`,
        ];

    if (detailLevel === 'forensic') {
      headerLines.push(
        isEn
          ? `- Environment: viewport ${pageContext.viewportWidth}×${pageContext.viewportHeight}, DPR ${pageContext.devicePixelRatio}, scroll (${Math.round(pageContext.scrollX)}, ${Math.round(pageContext.scrollY)}), UA: ${pageContext.userAgent}`
          : `- 浏览器环境：视口 ${pageContext.viewportWidth}×${pageContext.viewportHeight}，DPR ${pageContext.devicePixelRatio}，滚动 (${Math.round(pageContext.scrollX)}, ${Math.round(pageContext.scrollY)})，UA：${pageContext.userAgent}`
      );
    }

    blocks.push(headerLines.join('\n'));
    for (const item of sorted) {
      blocks.push(formatStructuredItem(item, detailLevel, lang));
    }
    body = blocks.join('\n\n');
  }

  return prefix ? `${prefix}\n\n${body}` : body;
}
