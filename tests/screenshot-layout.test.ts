import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  computeCropBounds,
  computeStackedCanvasLayout,
  copyImageOnlyToClipboard,
  copyPromptToClipboard,
  copyTextOnlyToClipboard,
  type LabeledScreenshot,
} from '../src/content/screenshot';

describe('computeCropBounds', () => {
  it('clips negative origin without expanding width/height into unrelated pixels', () => {
    const bounds = computeCropBounds({ x: -20, y: -10, width: 100, height: 60 }, 800, 600, 2);
    expect(bounds).toEqual({ sx: 0, sy: 0, sw: 160, sh: 100 });
  });

  it('returns null when rect is completely outside the captured viewport image', () => {
    expect(computeCropBounds({ x: 900, y: 100, width: 100, height: 100 }, 800, 600, 1)).toBeNull();
    expect(computeCropBounds({ x: -200, y: 100, width: 100, height: 100 }, 800, 600, 1)).toBeNull();
  });
});

describe('computeStackedCanvasLayout', () => {
  it('computes vertical stack with numbered Chinese header bands and padding', () => {
    const layout = computeStackedCanvasLayout([
      { number: 2, width: 400, height: 200 },
      { number: 5, width: 600, height: 300 },
    ]);

    expect(layout.totalWidth).toBe(600 + 24 * 2);
    expect(layout.items).toHaveLength(2);
    expect(layout.items[0]?.label).toBe('#2 区域截图');
    expect(layout.items[1]?.label).toBe('#5 区域截图');
    expect(layout.items[0]!.imageY).toBeGreaterThan(layout.items[0]!.headerY);
    expect(layout.items[1]!.headerY).toBeGreaterThan(
      layout.items[0]!.imageY + layout.items[0]!.height
    );
    expect(layout.totalHeight).toBeGreaterThan(500);
  });
});

describe('copyPromptToClipboard', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('uses writeText when there are no screenshots', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    const clipboard = { writeText, write: vi.fn() };

    const res = await copyPromptToClipboard('测试 Prompt', [], { clipboard });
    expect(res.mode).toBe('text-only');
    expect(writeText).toHaveBeenCalledWith('测试 Prompt');
  });

  it('writes both text and image via ClipboardItem when screenshots exist', async () => {
    const write = vi.fn().mockResolvedValue(undefined);
    const writeText = vi.fn().mockResolvedValue(undefined);
    const fakeBlob = new Blob(['png'], { type: 'image/png' });
    class FakeClipboardItem {
      data: Record<string, Blob>;
      constructor(data: Record<string, Blob>) {
        this.data = data;
      }
    }

    const shots: LabeledScreenshot[] = [
      { number: 1, dataUrl: 'data:image/png;base64,iVBORw0KGgo=' },
    ];
    const res = await copyPromptToClipboard('带图 Prompt', shots, {
      clipboard: { write, writeText },
      ClipboardItemCtor: FakeClipboardItem as unknown as typeof ClipboardItem,
      buildImageBlob: async () => fakeBlob,
    });

    expect(res.mode).toBe('text-and-image');
    expect(write).toHaveBeenCalledTimes(1);
    const itemArg = write.mock.calls[0]![0][0] as unknown as FakeClipboardItem;
    expect(itemArg.data['text/plain']).toBeInstanceOf(Blob);
    expect(itemArg.data['image/png']).toBe(fakeBlob);
  });

  it('falls back to plain text when ClipboardItem write fails', async () => {
    const write = vi.fn().mockRejectedValue(new Error('NotAllowedError'));
    const writeText = vi.fn().mockResolvedValue(undefined);
    const fakeBlob = new Blob(['png'], { type: 'image/png' });
    class FakeClipboardItem {
      constructor(public data: Record<string, Blob>) {}
    }

    const shots: LabeledScreenshot[] = [
      { number: 1, dataUrl: 'data:image/png;base64,iVBORw0KGgo=' },
    ];
    const res = await copyPromptToClipboard('降级 Prompt', shots, {
      clipboard: { write, writeText },
      ClipboardItemCtor: FakeClipboardItem as unknown as typeof ClipboardItem,
      buildImageBlob: async () => fakeBlob,
    });

    expect(res.mode).toBe('text-fallback');
    expect(writeText).toHaveBeenCalledWith('降级 Prompt');
    expect(res.message).toContain('纯文本');
  });

  it('supports copying text-only and image-only independently', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    const write = vi.fn().mockResolvedValue(undefined);
    const fakeBlob = new Blob(['png'], { type: 'image/png' });
    class FakeClipboardItem {
      constructor(public data: Record<string, Blob>) {}
    }

    const textRes = await copyTextOnlyToClipboard('仅文本', {
      clipboard: { write, writeText },
    });
    expect(textRes.mode).toBe('text-only');
    expect(writeText).toHaveBeenCalledWith('仅文本');

    const imgRes = await copyImageOnlyToClipboard(
      [{ number: 3, dataUrl: 'data:image/png;base64,iVBORw0KGgo=' }],
      {
        clipboard: { write, writeText },
        ClipboardItemCtor: FakeClipboardItem as unknown as typeof ClipboardItem,
        buildImageBlob: async () => fakeBlob,
      }
    );
    expect(imgRes.mode).toBe('image-only');
    expect(write).toHaveBeenCalledTimes(1);
    const itemArg = write.mock.calls[0]![0][0] as unknown as FakeClipboardItem;
    expect(itemArg.data['image/png']).toBe(fakeBlob);
    expect(itemArg.data['text/plain']).toBeUndefined();
  });
});
