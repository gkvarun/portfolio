import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export type DocumentSource = string | Blob | ArrayBuffer | ArrayBufferView | { url?: string; data?: Uint8Array };

function sourceToParameters(source: DocumentSource): Record<string, unknown> {
  if (!source) throw new Error('zaya: no document source');
  if (typeof source === 'string') return { url: source };
  if (source instanceof ArrayBuffer) return { data: new Uint8Array(source.slice(0)) };
  if (ArrayBuffer.isView(source)) {
    const view = new Uint8Array(source.buffer, source.byteOffset, source.byteLength);
    return { data: view.slice() };
  }
  if (typeof Blob !== 'undefined' && source instanceof Blob) return { blob: source };
  if (typeof source === 'object' && ('url' in source || 'data' in source)) {
    return { ...(source as { url?: string; data?: Uint8Array }) };
  }
  throw new Error('zaya: unsupported document source');
}

export async function loadDocument(
  source: DocumentSource,
  opts: { onProgress?: (loaded: number, total: number) => void } = {}
): Promise<PDFDocumentProxy> {
  let params = sourceToParameters(source);
  if (params.blob instanceof Blob) {
    const buffer = await params.blob.arrayBuffer();
    params = { data: new Uint8Array(buffer) };
  }
  const task = pdfjsLib.getDocument(params as Parameters<typeof pdfjsLib.getDocument>[0]);
  if (opts.onProgress) {
    task.onProgress = ({ loaded, total }: { loaded: number; total: number }) =>
      opts.onProgress?.(loaded, total || 0);
  }
  return task.promise;
}

export interface RenderPageOptions {
  half?: 'left' | 'right' | null;
  background?: string;
  paint?: (
    ctx: CanvasRenderingContext2D,
    viewport: ReturnType<PDFPageProxy['getViewport']>,
    pdfPage: number
  ) => void | Promise<void>;
}

export async function renderPage(
  pdfPage: PDFPageProxy,
  scale: number,
  opts: RenderPageOptions = {}
): Promise<HTMLCanvasElement> {
  const viewport = pdfPage.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.ceil(viewport.width));
  canvas.height = Math.max(1, Math.ceil(viewport.height));
  const ctx = canvas.getContext('2d', { alpha: false })!;
  ctx.fillStyle = opts.background || '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  await pdfPage.render({ canvasContext: ctx, viewport, canvas }).promise;

  // Eliminate subpixel #ffffff canvas-fill bleed from Math.ceil(viewport) & PDF edge anti-aliasing
  const bleed = Math.min(3, Math.max(2, Math.ceil(scale * 1.25)));
  const cw = canvas.width;
  const ch = canvas.height;
  if (cw > bleed * 4 && ch > bleed * 4) {
    ctx.drawImage(canvas, bleed, 0, 1, ch, 0, 0, bleed, ch);
    ctx.drawImage(canvas, cw - bleed - 1, 0, 1, ch, cw - bleed, 0, bleed, ch);
    ctx.drawImage(canvas, 0, bleed, cw, 1, 0, 0, cw, bleed);
    ctx.drawImage(canvas, 0, ch - bleed - 1, cw, 1, 0, ch - bleed, cw, bleed);
  }

  if (typeof opts.paint === 'function') {
    ctx.save();
    try {
      await opts.paint(ctx, viewport, pdfPage.pageNumber);
    } catch (err) {
      console.warn('zaya: paintPage failed', err);
    }
    ctx.restore();
  }

  if (opts.half !== 'left' && opts.half !== 'right') return canvas;

  const halfWidth = Math.max(1, Math.round(canvas.width / 2));
  const cut = document.createElement('canvas');
  cut.width = halfWidth;
  cut.height = canvas.height;
  const cutCtx = cut.getContext('2d', { alpha: false })!;
  cutCtx.drawImage(
    canvas,
    opts.half === 'left' ? 0 : canvas.width - halfWidth,
    0,
    halfWidth,
    canvas.height,
    0,
    0,
    halfWidth,
    canvas.height
  );
  canvas.width = 0;
  canvas.height = 0;
  return cut;
}

export class PageCache {
  budget: number;
  pixels: number;
  entries: Map<string, HTMLCanvasElement>;
  generation: number;
  pinned: Set<string>;

  constructor(pixelBudget = 48e6) {
    this.budget = pixelBudget;
    this.pixels = 0;
    this.entries = new Map();
    this.generation = 0;
    this.pinned = new Set();
  }

  static key(pdfPageNumber: number, scale: number, half: 'left' | 'right' | null, generation: number): string {
    return `${pdfPageNumber}|${Math.round(scale * 100)}|${half || '-'}|${generation}`;
  }

  invalidate(): void {
    this.generation++;
    this.pinned.clear();
    this.clear();
  }

  pin(keys: string[]): void {
    this.pinned = new Set(keys || []);
  }

  get(key: string): HTMLCanvasElement | null {
    const hit = this.entries.get(key);
    if (!hit) return null;
    this.entries.delete(key);
    this.entries.set(key, hit);
    return hit;
  }

  set(key: string, canvas: HTMLCanvasElement): HTMLCanvasElement {
    const cost = canvas.width * canvas.height;
    if (cost > this.budget) return canvas;
    this.entries.set(key, canvas);
    this.pixels += cost;
    while (this.pixels > this.budget && this.entries.size > 1) {
      const oldest = this.evictable();
      if (!oldest) break;
      const victim = this.entries.get(oldest)!;
      this.entries.delete(oldest);
      this.pixels -= victim.width * victim.height;
      victim.width = 0;
      victim.height = 0;
    }
    return canvas;
  }

  evictable(): string | null {
    for (const key of this.entries.keys()) {
      if (!this.pinned.has(key)) return key;
    }
    return null;
  }

  clear(): void {
    this.entries.forEach((c) => {
      c.width = 0;
      c.height = 0;
    });
    this.entries.clear();
    this.pixels = 0;
  }
}

export { pdfjsLib };
