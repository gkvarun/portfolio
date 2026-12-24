import type { PDFPageProxy } from 'pdfjs-dist';

export interface PageBox {
  side: 'left' | 'right';
  x: number;
  y: number;
  width: number;
  height: number;
  bookPage: number;
}

interface TextItemLike {
  str?: string;
  transform?: number[];
  width?: number;
  height?: number;
}

export class TextLayers {
  stage: HTMLElement;
  resolveBookPage: (bookPage: number) => { pdfPage: number; half: 'left' | 'right' | null };
  getPdfPage: (pdfPage: number) => Promise<PDFPageProxy>;
  root: HTMLDivElement;
  enabled: boolean;
  visible: boolean;
  layers: Map<'left' | 'right', HTMLDivElement>;
  textCache: Map<number, TextItemLike[]>;

  constructor(
    stage: HTMLElement,
    resolveBookPage: (bookPage: number) => { pdfPage: number; half: 'left' | 'right' | null },
    getPdfPage: (pdfPage: number) => Promise<PDFPageProxy>
  ) {
    this.stage = stage;
    this.resolveBookPage = resolveBookPage;
    this.getPdfPage = getPdfPage;
    this.root = document.createElement('div');
    this.root.className = 'zn-textlayers';
    this.stage.appendChild(this.root);
    this.enabled = true;
    this.visible = true;
    this.layers = new Map();
    this.textCache = new Map();
  }

  setEnabled(on: boolean): void {
    this.enabled = !!on;
    this.root.hidden = !this.enabled || !this.visible;
  }

  setVisible(on: boolean): void {
    this.visible = !!on;
    this.root.hidden = !this.enabled || !this.visible;
  }

  async update(boxes: PageBox[]): Promise<void> {
    if (!this.enabled) return;
    const activeSides = new Set(boxes.map((b) => b.side));
    for (const [side, el] of this.layers.entries()) {
      if (!activeSides.has(side)) {
        el.remove();
        this.layers.delete(side);
      }
    }

    for (const box of boxes) {
      let layer = this.layers.get(box.side);
      if (!layer) {
        layer = document.createElement('div');
        layer.className = 'zn-textlayer';
        this.root.appendChild(layer);
        this.layers.set(box.side, layer);
      }
      layer.style.left = `${box.x}px`;
      layer.style.top = `${box.y}px`;
      layer.style.width = `${box.width}px`;
      layer.style.height = `${box.height}px`;

      const { pdfPage, half } = this.resolveBookPage(box.bookPage);
      if (layer.dataset.bookPage === String(box.bookPage) && layer.firstElementChild) {
        const inner = layer.firstElementChild as HTMLElement;
        const page = await this.getPdfPage(pdfPage);
        const vp = page.getViewport({ scale: 1 });
        const targetW = half ? vp.width / 2 : vp.width;
        const scale = box.width / Math.max(1, targetW);
        inner.style.transform = `scale(${scale})`;
        continue;
      }

      layer.dataset.bookPage = String(box.bookPage);
      layer.replaceChildren();

      const page = await this.getPdfPage(pdfPage);
      const vp = page.getViewport({ scale: 1 });
      let items = this.textCache.get(pdfPage);
      if (!items) {
        const content = await page.getTextContent();
        items = content.items as TextItemLike[];
        this.textCache.set(pdfPage, items);
      }

      const targetW = half ? vp.width / 2 : vp.width;
      const offsetX = half === 'right' ? vp.width / 2 : 0;
      const scale = box.width / Math.max(1, targetW);

      const inner = document.createElement('div');
      inner.className = 'zn-textlayer-inner';
      inner.style.width = `${targetW}px`;
      inner.style.height = `${vp.height}px`;
      inner.style.transform = `scale(${scale})`;

      for (const item of items) {
        if (!item.str || !item.transform) continue;
        const tx = item.transform[4] - offsetX;
        const ty = vp.height - item.transform[5];
        const fontSize = Math.max(6, Math.hypot(item.transform[0], item.transform[1]));
        if (tx < -40 || tx > targetW + 40) continue;

        const span = document.createElement('span');
        span.textContent = item.str;
        span.style.left = `${tx}px`;
        span.style.top = `${ty - fontSize}px`;
        span.style.fontSize = `${fontSize}px`;
        if (item.width && item.width > 0) {
          span.style.width = `${item.width}px`;
        }
        inner.appendChild(span);
      }

      layer.appendChild(inner);
    }
  }

  dispose(): void {
    this.layers.clear();
    this.textCache.clear();
    this.root.remove();
  }
}
