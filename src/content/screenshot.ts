import { getUiStrings } from '../shared/i18n';
import type { RectBox, UiLanguage } from '../shared/types';

export interface LabeledScreenshot {
  number: number;
  dataUrl: string;
  label?: string;
}

export interface StackedLayoutItem {
  number: number;
  label: string;
  headerY: number;
  imageY: number;
  width: number;
  height: number;
}

export interface StackedCanvasLayout {
  totalWidth: number;
  totalHeight: number;
  padding: number;
  headerHeight: number;
  gap: number;
  items: StackedLayoutItem[];
}

export interface ClipboardLike {
  writeText(text: string): Promise<void>;
  write(items: ClipboardItem[]): Promise<void>;
}

export interface CopyResult {
  mode: 'text-only' | 'image-only' | 'text-and-image' | 'text-fallback';
  message: string;
}

export interface CropBounds {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

export function computeCropBounds(
  rect: RectBox,
  imgWidth: number,
  imgHeight: number,
  dpr: number
): CropBounds | null {
  const scale = dpr > 0 ? dpr : 1;
  const rawLeft = Math.round(rect.x * scale);
  const rawTop = Math.round(rect.y * scale);
  const rawRight = Math.round((rect.x + rect.width) * scale);
  const rawBottom = Math.round((rect.y + rect.height) * scale);

  const sx = Math.max(0, rawLeft);
  const sy = Math.max(0, rawTop);
  const ex = Math.min(imgWidth, rawRight);
  const ey = Math.min(imgHeight, rawBottom);

  const sw = ex - sx;
  const sh = ey - sy;
  if (sw < 1 || sh < 1) {
    return null;
  }

  return { sx, sy, sw, sh };
}

export function computeStackedCanvasLayout(
  sizes: Array<{ number: number; width: number; height: number; label?: string }>,
  lang: UiLanguage = 'zh'
): StackedCanvasLayout {
  const t = getUiStrings(lang);
  const padding = 24;
  const headerHeight = 36;
  const gap = 20;

  let maxWidth = 0;
  for (const s of sizes) {
    if (s.width > maxWidth) maxWidth = s.width;
  }

  let cursorY = padding;
  const items: StackedLayoutItem[] = [];
  for (let i = 0; i < sizes.length; i++) {
    const s = sizes[i]!;
    const headerY = cursorY;
    const imageY = headerY + headerHeight;
    items.push({
      number: s.number,
      label: s.label || t.shotRegionLabel(s.number),
      headerY,
      imageY,
      width: s.width,
      height: s.height,
    });
    cursorY = imageY + s.height + (i < sizes.length - 1 ? gap : padding);
  }

  return {
    totalWidth: Math.max(240, maxWidth + padding * 2),
    totalHeight: Math.max(80, cursorY),
    padding,
    headerHeight,
    gap,
    items,
  };
}

function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('无法加载截图图像'));
    img.src = dataUrl;
  });
}

function dataUrlToBlob(dataUrl: string): Blob {
  const parts = dataUrl.split(',');
  const mimeMatch = parts[0]?.match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/png';
  const binary = atob(parts[1] || '');
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export async function cropScreenshotDataUrl(
  fullDataUrl: string,
  rect: RectBox,
  dpr: number = window.devicePixelRatio || 1
): Promise<string> {
  const img = await loadImage(fullDataUrl);
  const bounds = computeCropBounds(rect, img.width, img.height, dpr);
  if (!bounds) {
    throw new Error('OUT_OF_VIEWPORT');
  }

  const { sx, sy, sw, sh } = bounds;

  // Cap output width to keep memory footprint healthy
  const maxWidth = 1400;
  const downscale = sw > maxWidth ? maxWidth / sw : 1;
  const outW = Math.max(1, Math.round(sw * downscale));
  const outH = Math.max(1, Math.round(sh * downscale));

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D 上下文不可用');

  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);

  // Prefer WebP to keep memory footprint small; fallback to PNG
  try {
    const webp = canvas.toDataURL('image/webp', 0.85);
    if (webp.startsWith('data:image/webp')) {
      return webp;
    }
  } catch {
    // Fallback to PNG below
  }
  return canvas.toDataURL('image/png');
}

async function singleDataUrlToPngBlob(dataUrl: string): Promise<Blob> {
  if (dataUrl.startsWith('data:image/png')) {
    return dataUrlToBlob(dataUrl);
  }
  const img = await loadImage(dataUrl);
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D 上下文不可用');
  ctx.drawImage(img, 0, 0);
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('转换为 PNG 失败'));
    }, 'image/png');
  });
}

export async function stitchScreenshotsToBlob(
  screenshots: LabeledScreenshot[],
  lang: UiLanguage = 'zh'
): Promise<Blob> {
  if (screenshots.length === 0) {
    throw new Error(getUiStrings(lang).clipboardNoShot);
  }
  if (screenshots.length === 1) {
    return singleDataUrlToPngBlob(screenshots[0]!.dataUrl);
  }

  const loaded = await Promise.all(
    screenshots.map(async (shot) => {
      const img = await loadImage(shot.dataUrl);
      return { shot, img };
    })
  );

  const layout = computeStackedCanvasLayout(
    loaded.map(({ shot, img }) => ({
      number: shot.number,
      width: img.width,
      height: img.height,
      label: shot.label,
    })),
    lang
  );

  const canvas = document.createElement('canvas');
  canvas.width = layout.totalWidth;
  canvas.height = layout.totalHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D 上下文不可用');

  // Dark canvas backdrop
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, layout.totalWidth, layout.totalHeight);

  loaded.forEach(({ img }, idx) => {
    const item = layout.items[idx]!;
    const x = layout.padding;

    // Header label bar
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(x, item.headerY, item.width, layout.headerHeight);
    ctx.fillStyle = '#93C5FD';
    ctx.font = 'bold 16px -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(item.label, x + 12, item.headerY + layout.headerHeight / 2);

    // Screenshot image
    ctx.drawImage(img, x, item.imageY, item.width, item.height);

    // Subtle border around block
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, item.headerY + 0.5, item.width - 1, layout.headerHeight + item.height - 1);
  });

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('导出合成 PNG 失败'));
    }, 'image/png');
  });
}

export async function copyPromptToClipboard(
  text: string,
  screenshots: LabeledScreenshot[],
  deps?: {
    clipboard?: ClipboardLike;
    ClipboardItemCtor?: typeof ClipboardItem;
    buildImageBlob?: (shots: LabeledScreenshot[]) => Promise<Blob>;
    lang?: UiLanguage;
  }
): Promise<CopyResult> {
  const lang = deps?.lang ?? 'zh';
  const t = getUiStrings(lang);
  const clipboard: ClipboardLike | undefined = deps?.clipboard ?? navigator.clipboard;
  if (!clipboard) {
    throw new Error(t.clipboardUnsupported);
  }

  if (screenshots.length === 0) {
    await clipboard.writeText(text);
    return { mode: 'text-only', message: t.clipboardCopiedText };
  }

  const ItemCtor = deps?.ClipboardItemCtor ?? globalThis.ClipboardItem;
  const builder = deps?.buildImageBlob ?? ((shots) => stitchScreenshotsToBlob(shots, lang));

  if (ItemCtor && typeof clipboard.write === 'function') {
    try {
      const imageBlob = await builder(screenshots);
      const textBlob = new Blob([text], { type: 'text/plain' });
      const clipItem = new ItemCtor({
        'text/plain': textBlob,
        'image/png': imageBlob,
      });
      await clipboard.write([clipItem]);
      return {
        mode: 'text-and-image',
        message: t.clipboardCopiedWithShots(screenshots.length),
      };
    } catch {
      await clipboard.writeText(text);
      return {
        mode: 'text-fallback',
        message: t.clipboardFallbackUnsupported,
      };
    }
  }

  await clipboard.writeText(text);
  return {
    mode: 'text-fallback',
    message: t.clipboardFallbackBrowser,
  };
}

export async function copyTextOnlyToClipboard(
  text: string,
  deps?: { clipboard?: ClipboardLike; lang?: UiLanguage }
): Promise<CopyResult> {
  const t = getUiStrings(deps?.lang ?? 'zh');
  const clipboard: ClipboardLike | undefined = deps?.clipboard ?? navigator.clipboard;
  if (!clipboard) {
    throw new Error(t.clipboardUnsupported);
  }
  await clipboard.writeText(text);
  return { mode: 'text-only', message: t.clipboardCopiedTextOnly };
}

export async function copyImageOnlyToClipboard(
  screenshots: LabeledScreenshot[],
  deps?: {
    clipboard?: ClipboardLike;
    ClipboardItemCtor?: typeof ClipboardItem;
    buildImageBlob?: (shots: LabeledScreenshot[]) => Promise<Blob>;
    lang?: UiLanguage;
  }
): Promise<CopyResult> {
  const lang = deps?.lang ?? 'zh';
  const t = getUiStrings(lang);
  if (screenshots.length === 0) {
    throw new Error(t.clipboardNoShot);
  }
  const clipboard: ClipboardLike | undefined = deps?.clipboard ?? navigator.clipboard;
  const ItemCtor = deps?.ClipboardItemCtor ?? globalThis.ClipboardItem;
  const builder = deps?.buildImageBlob ?? ((shots) => stitchScreenshotsToBlob(shots, lang));

  if (!clipboard || !ItemCtor || typeof clipboard.write !== 'function') {
    throw new Error(t.clipboardImageUnsupported);
  }

  const imageBlob = await builder(screenshots);
  const clipItem = new ItemCtor({ 'image/png': imageBlob });
  await clipboard.write([clipItem]);
  return {
    mode: 'image-only',
    message: t.clipboardCopiedImage(screenshots.length, screenshots[0]!.number),
  };
}

export async function downloadScreenshotsAsPng(
  screenshots: LabeledScreenshot[],
  filename?: string,
  deps?: {
    buildImageBlob?: (shots: LabeledScreenshot[]) => Promise<Blob>;
    lang?: UiLanguage;
  }
): Promise<void> {
  const lang = deps?.lang ?? 'zh';
  if (screenshots.length === 0) {
    throw new Error(getUiStrings(lang).clipboardNoShot);
  }
  const builder = deps?.buildImageBlob ?? ((shots) => stitchScreenshotsToBlob(shots, lang));
  const blob = await builder(screenshots);
  const url = URL.createObjectURL(blob);
  try {
    const a = document.createElement('a');
    a.href = url;
    a.download =
      filename ||
      (screenshots.length === 1
        ? `uipin-shot-${screenshots[0]!.number}.png`
        : `uipin-shots-${screenshots.length}.png`);
    document.body.appendChild(a);
    a.click();
    a.remove();
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
