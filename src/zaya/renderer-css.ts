import type { TurnSpec, RendererBookRef, SpreadVisualOptions } from './renderer-webgl';

export class CssRenderer {
  book: RendererBookRef;
  stage: HTMLElement;
  mode = 'css' as const;
  disposed = false;
  pageAspect = 0.72;
  spreadEl: HTMLDivElement;
  leftEl: HTMLDivElement;
  rightEl: HTMLDivElement;
  zoom = { level: 1, x: 0, y: 0 };
  fitW = 400;
  fitH = 550;

  constructor(book: RendererBookRef, stage: HTMLElement) {
    this.book = book;
    this.stage = stage;
    this.spreadEl = document.createElement('div');
    this.spreadEl.className = 'zn-spread';
    this.leftEl = document.createElement('div');
    this.leftEl.className = 'zn-page zn-page-left';
    this.rightEl = document.createElement('div');
    this.rightEl.className = 'zn-page zn-page-right';
    this.spreadEl.append(this.leftEl, this.rightEl);
    this.stage.appendChild(this.spreadEl);
  }

  setBackground(color: string): void {
    this.stage.style.backgroundColor = color || '#133a61';
    this.stage.style.backgroundImage = [
      'radial-gradient(ellipse at 42% 38%, rgba(44, 118, 184, 0.34), rgba(14, 43, 75, 0.88) 76%)',
      'linear-gradient(to right, rgba(200, 232, 255, 0.16) 1px, transparent 1px)',
      'linear-gradient(to bottom, rgba(200, 232, 255, 0.16) 1px, transparent 1px)',
      'linear-gradient(to right, rgba(200, 232, 255, 0.06) 1px, transparent 1px)',
      'linear-gradient(to bottom, rgba(200, 232, 255, 0.06) 1px, transparent 1px)',
    ].join(', ');
    this.stage.style.backgroundSize = '100% 100%, 80px 80px, 80px 80px, 16px 16px, 16px 16px';
    this.stage.style.backgroundPosition = 'center center';
  }

  setPageAspect(aspect: number): void {
    this.pageAspect = Math.max(0.2, Math.min(4, aspect || 0.72));
    this.resize();
  }

  private putCanvas(el: HTMLDivElement, canvas: HTMLCanvasElement | null, width: number, height: number): void {
    if (!canvas) {
      el.hidden = true;
      el.replaceChildren();
      return;
    }
    el.hidden = false;
    el.style.width = `${width}px`;
    el.style.height = `${height}px`;
    const clone = document.createElement('canvas');
    clone.width = canvas.width;
    clone.height = canvas.height;
    clone.style.width = '100%';
    clone.style.height = '100%';
    clone.style.display = 'block';
    const ctx = clone.getContext('2d');
    if (ctx) ctx.drawImage(canvas, 0, 0);
    el.replaceChildren(clone);
  }

  private openAmount = 0;

  showSpread(
    leftCanvas: HTMLCanvasElement | null,
    rightCanvas: HTMLCanvasElement | null,
    opts: SpreadVisualOptions
  ): void {
    const targetOpen =
      typeof opts.openAmount === 'number'
        ? Math.max(0, Math.min(1, opts.openAmount))
        : opts.closedState === 'open'
          ? 1
          : 0;
    if (Math.abs(targetOpen - this.openAmount) > 1e-5) {
      this.openAmount = targetOpen;
      this.resize();
    }
    const pageW = opts.single ? this.fitW : this.fitW / 2;
    const outerR = '14px';
    if (opts.single) {
      this.leftEl.style.left = '0px';
      this.leftEl.style.borderRadius = outerR;
      this.putCanvas(this.leftEl, leftCanvas || rightCanvas, pageW, this.fitH);
      this.rightEl.hidden = true;
    } else if (!leftCanvas && rightCanvas) {
      // Closed front cover centered in the viewport
      this.rightEl.style.left = `${pageW / 2}px`;
      this.rightEl.style.borderRadius = `0 ${outerR} ${outerR} 0`;
      this.putCanvas(this.leftEl, null, pageW, this.fitH);
      this.putCanvas(this.rightEl, rightCanvas, pageW, this.fitH);
    } else if (leftCanvas && !rightCanvas) {
      // Closed back cover centered in the viewport
      this.leftEl.style.left = `${pageW / 2}px`;
      this.leftEl.style.borderRadius = `${outerR} 0 0 ${outerR}`;
      this.putCanvas(this.leftEl, leftCanvas, pageW, this.fitH);
      this.putCanvas(this.rightEl, null, pageW, this.fitH);
    } else {
      this.leftEl.style.left = '0px';
      this.rightEl.style.left = `${pageW}px`;
      this.leftEl.style.borderRadius = `${outerR} 0 0 ${outerR}`;
      this.rightEl.style.borderRadius = `0 ${outerR} ${outerR} 0`;
      this.putCanvas(this.leftEl, leftCanvas, pageW, this.fitH);
      this.putCanvas(this.rightEl, rightCanvas, pageW, this.fitH);
    }
  }

  resize(): void {
    if (this.disposed) return;
    const w = Math.max(1, this.stage.clientWidth);
    const h = Math.max(1, this.stage.clientHeight);
    const goldenRatioInv = 2 / (1 + Math.sqrt(5));
    const heightRatio = goldenRatioInv + (0.8 - goldenRatioInv) * this.openAmount;
    const usableH = Math.max(100, h * heightRatio);
    const usableW = Math.max(100, w - 32);
    const single = this.book.pageMode === 'single';
    const spreadAspect = (single ? 1 : 2) * this.pageAspect;
    if (usableW / usableH > spreadAspect) {
      this.fitH = usableH;
      this.fitW = usableH * spreadAspect;
    } else {
      this.fitW = usableW;
      this.fitH = usableW / spreadAspect;
    }
    this.spreadEl.style.width = `${this.fitW}px`;
    this.spreadEl.style.height = `${this.fitH}px`;
    this.applyTransform();
  }

  private applyTransform(): void {
    const padTop = Math.max(0, this.book.options.paddingTop || 0);
    const padBottom = Math.max(0, this.book.options.paddingBottom || 0);
    const centerY = padTop + (this.stage.clientHeight - padTop - padBottom) / 2;
    const centerX = this.stage.clientWidth / 2;
    this.spreadEl.style.left = `${centerX - this.fitW / 2 + this.zoom.x}px`;
    this.spreadEl.style.top = `${centerY - this.fitH / 2 + this.zoom.y}px`;
    this.spreadEl.style.transform = `scale(${this.zoom.level})`;
  }

  setZoom(level: number, x: number, y: number): void {
    this.zoom = { level: Math.max(1, level || 1), x: x || 0, y: y || 0 };
    this.applyTransform();
  }

  setTilt(degrees: number): number {
    return degrees;
  }

  fitSize(): { width: number; height: number } {
    return { width: this.fitW, height: this.fitH };
  }

  zoomOrigin(): { x: number; y: number } {
    return { x: this.stage.clientWidth / 2, y: this.stage.clientHeight / 2 };
  }

  pageBoxes(): Array<{ side: 'left' | 'right'; x: number; y: number; width: number; height: number }> {
    const rect = this.stage.getBoundingClientRect();
    const out: Array<{ side: 'left' | 'right'; x: number; y: number; width: number; height: number }> = [];
    if (!this.leftEl.hidden) {
      const r = this.leftEl.getBoundingClientRect();
      out.push({ side: 'left', x: r.left - rect.left, y: r.top - rect.top, width: r.width, height: r.height });
    }
    if (!this.rightEl.hidden) {
      const r = this.rightEl.getBoundingClientRect();
      out.push({ side: 'right', x: r.left - rect.left, y: r.top - rect.top, width: r.width, height: r.height });
    }
    return out;
  }

  animateTurn(_spec: TurnSpec): Promise<{ frames: number; ms: number }> {
    return Promise.resolve({ frames: 1, ms: 0 });
  }

  beginTurn(): void {}
  updateTurn(): void {}
  settleTurn(): Promise<{ frames: number; ms: number }> {
    return Promise.resolve({ frames: 1, ms: 0 });
  }

  dispose(): void {
    this.disposed = true;
    this.spreadEl.remove();
  }
}
