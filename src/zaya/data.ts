import type { PDFDocumentProxy } from 'pdfjs-dist';
import { renderPage } from './document';

export interface OutlineNode {
  title: string;
  pdfPage: number;
  children: OutlineNode[];
}

export class ThumbnailCache {
  entries: Map<number, HTMLCanvasElement>;
  limit: number;

  constructor(limit = 64) {
    this.entries = new Map();
    this.limit = limit;
  }

  get(pdfPage: number): HTMLCanvasElement | null {
    const hit = this.entries.get(pdfPage);
    if (!hit) return null;
    this.entries.delete(pdfPage);
    this.entries.set(pdfPage, hit);
    return hit;
  }

  set(pdfPage: number, canvas: HTMLCanvasElement): HTMLCanvasElement {
    this.entries.set(pdfPage, canvas);
    while (this.entries.size > this.limit) {
      const oldest = this.entries.keys().next().value;
      if (oldest === undefined) break;
      const victim = this.entries.get(oldest);
      this.entries.delete(oldest);
      if (victim) {
        victim.width = 0;
        victim.height = 0;
      }
    }
    return canvas;
  }

  clear(): void {
    this.entries.forEach((c) => {
      c.width = 0;
      c.height = 0;
    });
    this.entries.clear();
  }
}

export async function thumbnail(
  pdfDocument: PDFDocumentProxy,
  cache: ThumbnailCache | null,
  pdfPageNumber: number,
  maxWidth = 160
): Promise<HTMLCanvasElement> {
  if (cache) {
    const hit = cache.get(pdfPageNumber);
    if (hit) return hit;
  }
  const page = await pdfDocument.getPage(pdfPageNumber);
  const unscaled = page.getViewport({ scale: 1 });
  const scale = maxWidth / Math.max(1, unscaled.width);
  const canvas = await renderPage(page, scale);
  if (cache) cache.set(pdfPageNumber, canvas);
  return canvas;
}

async function resolveDestPage(pdfDocument: PDFDocumentProxy, dest: unknown): Promise<number> {
  if (!dest) return 0;
  try {
    const resolved = typeof dest === 'string' ? await pdfDocument.getDestination(dest) : dest;
    if (!Array.isArray(resolved) || !resolved[0]) return 0;
    const ref = resolved[0];
    if (typeof ref === 'number') return ref + 1;
    const idx = await pdfDocument.getPageIndex(ref);
    return idx + 1;
  } catch {
    return 0;
  }
}

export async function outline(pdfDocument: PDFDocumentProxy): Promise<OutlineNode[]> {
  const raw = await pdfDocument.getOutline().catch(() => null);
  if (!raw || !raw.length) return [];

  const convert = async (items: any[]): Promise<OutlineNode[]> => {
    const out: OutlineNode[] = [];
    for (const item of items) {
      const pdfPage = await resolveDestPage(pdfDocument, item.dest);
      const children = item.items?.length ? await convert(item.items) : [];
      out.push({
        title: item.title || '',
        pdfPage,
        children,
      });
    }
    return out;
  };

  return convert(raw);
}

export function pageLabel(labels: string[] | null, pdfPage: number, count: number): string {
  if (labels && labels[pdfPage - 1]) return String(labels[pdfPage - 1]);
  return count > 0 ? String(Math.min(count, Math.max(1, pdfPage))) : String(pdfPage);
}

export interface SearchMatchItem {
  pdfPage: number;
  snippet: string;
  count: number;
}

export async function extractAllPagesText(
  pdfDocument: PDFDocumentProxy
): Promise<string[]> {
  const texts: string[] = [];
  for (let i = 1; i <= pdfDocument.numPages; i++) {
    const page = await pdfDocument.getPage(i);
    const content = await page.getTextContent();
    const joined = (content.items as Array<{ str?: string }>)
      .map((item) => item.str || '')
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
    texts.push(joined);
  }
  return texts;
}
