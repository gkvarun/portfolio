import type { PDFDocumentProxy } from 'pdfjs-dist';
import { loadDocument, renderPage, PageCache, type DocumentSource } from './document';
import {
  Layout,
  pageModeFor,
  normaliseDirection,
  HARD_MODES,
  type HardMode,
  type Direction,
  type PageMode,
} from './layout';
import { paintOversizedPageCanvas } from './pageBleed';
import {
  WebglRenderer,
  isWebglSupported,
  type TurnSpec,
  type SpreadVisualOptions,
} from './renderer-webgl';
import { CssRenderer } from './renderer-css';
import { PageSound } from './sound';
import { Gestures } from './gestures';
import { TextLayers } from './text-layer';
import { ThumbnailCache, thumbnail, outline, pageLabel, type OutlineNode } from './data';

export interface ZayaBookOptions {
  direction?: Direction;
  openPage?: number;
  hard?: HardMode;
  duration?: number;
  paddingTop?: number;
  paddingBottom?: number;
  backgroundColor?: string;
  soundEnable?: boolean;
  soundUrl?: string;
  singlePageMode?: boolean | null;
  pageMode?: PageMode | null;
  doubleInternal?: 'auto' | boolean;
  renderMode?: 'auto' | 'webgl' | 'css';
  textLayer?: boolean;
  zoomEnable?: boolean;
  readback?: boolean;
  onReady?: (book: ZayaBook) => void;
  onPageChange?: (page: number, pdfPages: number[]) => void;
  onTurnProgress?: (info: { progress: number; turning: boolean; backwards: boolean }) => void;
  zoomChange?: (zoomed: boolean, level: number) => void;
  tiltChange?: (tilt: { degrees: number; tilted: boolean }) => void;
  onFullscreenChange?: (fullscreen: boolean) => void;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;
const ZOOM_STEP = 1.4;
const DOUBLE_TAP_ZOOM = 2;
const RESHARPEN_MS = 180;
const LANDSCAPE_SPREAD_RATIO = 1.3;

function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

function whenIdle(fn: () => void): number {
  if (typeof window.requestIdleCallback === 'function') {
    return window.requestIdleCallback(fn, { timeout: 1200 });
  }
  return window.setTimeout(fn, 120);
}

function cancelIdle(handle: number | null): void {
  if (handle == null) return;
  if (typeof window.cancelIdleCallback === 'function') window.cancelIdleCallback(handle);
  else clearTimeout(handle);
}

export class ZayaBook {
  options: Required<
    Pick<
      ZayaBookOptions,
      | 'direction'
      | 'openPage'
      | 'hard'
      | 'duration'
      | 'paddingTop'
      | 'paddingBottom'
      | 'backgroundColor'
      | 'soundEnable'
      | 'soundUrl'
      | 'doubleInternal'
      | 'renderMode'
      | 'textLayer'
      | 'zoomEnable'
      | 'readback'
    >
  > &
    ZayaBookOptions;

  container: HTMLElement;
  source: DocumentSource;
  direction: Direction;
  renderMode: 'webgl' | 'css' = 'css';
  pageCount = 0;
  activePage = 1;
  pageMode: PageMode = 'double';
  pdfDocument: PDFDocumentProxy | null = null;
  busy = false;
  disposed = false;
  error: unknown = null;

  cache = new PageCache();
  thumbnails = new ThumbnailCache();
  sound: PageSound;
  highlightQuery = '';
  layout: Layout | null = null;
  renderer: WebglRenderer | CssRenderer | null = null;
  gestures: Gestures | null = null;
  text: TextLayers | null = null;
  pageAspect = 0.737;
  scale = 1;
  turnToken = 0;
  interactive = true;
  zoomLevel = 1;
  tiltDegrees = 90;
  panX = 0;
  panY = 0;

  private dragTurn: {
    spec: TurnSpec;
    from: number;
    target: number;
    token: number;
    backwards: boolean;
    progress: number;
  } | null = null;
  private queued: { target: number; opts: { animate?: boolean } } | null = null;
  private idleHandle: number | null = null;
  private resharpenTimer: number | null = null;
  private pageLabels: string[] | null = null;
  private outlineData: Promise<OutlineNode[]> | null = null;
  private stage: HTMLDivElement;
  private resizeObserver: ResizeObserver | null = null;
  ready: Promise<ZayaBook>;

  constructor(container: HTMLElement, source: DocumentSource, options: ZayaBookOptions = {}) {
    if (!container) throw new Error('zaya: no container');
    this.options = {
      direction: 'ltr',
      openPage: 1,
      hard: 'cover',
      duration: 480,
      paddingTop: 12,
      paddingBottom: 78,
      backgroundColor: '#0e2b4b',
      soundEnable: true,
      soundUrl: '/sound/turn.mp3',
      singlePageMode: null,
      pageMode: null,
      doubleInternal: 'auto',
      renderMode: 'auto',
      textLayer: true,
      zoomEnable: false,
      readback: false,
      ...options,
    };
    this.options.direction = normaliseDirection(this.options.direction);
    if (!HARD_MODES.includes(this.options.hard)) this.options.hard = 'cover';

    this.container = container;
    this.source = source;
    this.direction = this.options.direction;
    this.sound = new PageSound({
      enabled: this.options.soundEnable,
      url: this.options.soundUrl,
    });

    this.container.classList.add('zn-book');
    this.container.style.backgroundColor = this.options.backgroundColor;
    this.stage = document.createElement('div');
    this.stage.className = 'zn-stage';
    this.container.appendChild(this.stage);

    this.onResize = this.onResize.bind(this);
    this.onFullscreenChange = this.onFullscreenChange.bind(this);
    document.addEventListener('fullscreenchange', this.onFullscreenChange);

    this.ready = this.boot();
    this.ready.catch(() => {});
  }

  private async boot(): Promise<ZayaBook> {
    try {
      this.pdfDocument = await loadDocument(this.source);
      if (this.disposed) return this;

      this.layout = new Layout({
        pdfPageCount: this.pdfDocument.numPages,
        doubleInternal: await this.resolveDoubleInternal(),
        direction: this.direction,
        hard: this.options.hard,
      });
      this.pageCount = this.layout.pageCount;

      await this.measurePage();
      if (this.disposed) return this;

      this.renderer = this.makeRenderer();
      this.renderMode = this.renderer.mode;
      this.renderer.setPageAspect(this.pageAspect);
      this.pageMode = pageModeFor(this.options, this.stage.clientWidth, this.stage.clientHeight);
      this.layout.pageMode = this.pageMode;
      this.activePage = this.layout.clamp(this.options.openPage || 1);

      this.text = new TextLayers(
        this.stage,
        (bookPage) => ({
          pdfPage: this.pdfPageForBookPage(bookPage),
          half: this.layout!.halfForBookPage(bookPage),
        }),
        (pdfPage) => this.pdfDocument!.getPage(pdfPage)
      );
      this.text.setEnabled(this.options.textLayer !== false);

      this.wireGestures();
      this.observe();
      this.renderer.resize();
      await this.paintSpread();
      if (this.disposed) return this;

      this.announce();
      this.options.onReady?.(this);
      return this;
    } catch (err) {
      this.error = err;
      this.container.classList.add('zn-failed');
      throw err;
    }
  }

  private makeRenderer(): WebglRenderer | CssRenderer {
    const wanted = this.options.renderMode;
    if (wanted !== 'css' && (wanted === 'webgl' || isWebglSupported())) {
      try {
        return new WebglRenderer(this, this.stage);
      } catch {
        // Fall through to CSS renderer
      }
    }
    return new CssRenderer(this, this.stage);
  }

  private async resolveDoubleInternal(): Promise<boolean> {
    if (typeof this.options.doubleInternal === 'boolean') return this.options.doubleInternal;
    if (!this.pdfDocument || this.pdfDocument.numPages < 2) return false;
    const [p1, p2] = await Promise.all([
      this.pdfDocument.getPage(1),
      this.pdfDocument.getPage(2),
    ]);
    const v1 = p1.getViewport({ scale: 1 });
    const v2 = p2.getViewport({ scale: 1 });
    return v2.width / v2.height >= LANDSCAPE_SPREAD_RATIO && v1.width / v1.height < LANDSCAPE_SPREAD_RATIO;
  }

  private async measurePage(): Promise<void> {
    if (!this.pdfDocument || !this.layout) return;
    const sample = Math.min(this.pdfDocument.numPages, this.layout.doubleInternal ? 2 : 1);
    const page = await this.pdfDocument.getPage(sample);
    const vp = page.getViewport({ scale: 1 });
    const fullAspect = vp.width / Math.max(1, vp.height);
    this.pageAspect = this.layout.doubleInternal && sample > 1 ? fullAspect / 2 : fullAspect;
  }

  private observe(): void {
    if (typeof ResizeObserver === 'function') {
      this.resizeObserver = new ResizeObserver(this.onResize);
      this.resizeObserver.observe(this.stage);
    } else {
      window.addEventListener('resize', this.onResize);
    }
  }

  pdfPageForBookPage(bookPage: number): number {
    return this.layout ? this.layout.pdfPageForBookPage(bookPage) : 1;
  }

  toBookPage(pdfPage: number): number {
    return this.layout ? this.layout.bookPageForPdfPage(pdfPage) : pdfPage;
  }

  visiblePdfPages(): number[] {
    if (!this.layout) return [];
    const seen = new Set<number>();
    for (const bp of this.layout.visiblePages(this.activePage)) {
      seen.add(this.layout.pdfPageForBookPage(bp));
    }
    return Array.from(seen);
  }

  private scaleFor(): number {
    if (!this.renderer) return 1.5;
    const fit = this.renderer.fitSize();
    const pagesAcross = this.pageMode === 'single' ? 1 : 2;
    const cssPageW = fit.width / pagesAcross;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetPx = cssPageW * dpr * this.zoomLevel;
    return Math.max(1.2, Math.min(4, targetPx / 432));
  }

  private cacheKey(bookPage: number): string {
    const pdfPage = this.layout!.pdfPageForBookPage(bookPage);
    const half = this.layout!.halfForBookPage(bookPage);
    return `${PageCache.key(pdfPage, this.scale, half, this.cache.generation)}|${this.pageMode}`;
  }

  private async textureFor(bookPage: number): Promise<HTMLCanvasElement | null> {
    if (!bookPage || bookPage < 1 || !this.pdfDocument || !this.layout || this.disposed) return null;
    const key = this.cacheKey(bookPage);
    const cached = this.cache.get(key);
    if (cached) return cached;

    const pdfPageNum = this.layout.pdfPageForBookPage(bookPage);
    const half = this.layout.halfForBookPage(bookPage);
    const pdfPage = await this.pdfDocument.getPage(pdfPageNum);
    if (this.disposed) return null;

    const rawCanvas = await renderPage(pdfPage, this.scale, {
      half,
      paint: this.highlightQuery
        ? (ctx, viewport) => this.paintSearchHighlight(ctx, viewport, pdfPageNum)
        : undefined,
    });
    if (this.disposed) {
      rawCanvas.width = 0;
      rawCanvas.height = 0;
      return null;
    }

    const isHard = this.layout.isHardSheet(Math.ceil(bookPage / 2));
    let canvas = rawCanvas;
    if (!isHard && this.pageMode === 'double') {
      const isEven = bookPage % 2 === 0;
      const side: 'left' | 'right' =
        this.direction === 'rtl' ? (isEven ? 'right' : 'left') : isEven ? 'left' : 'right';
      canvas = paintOversizedPageCanvas(rawCanvas, bookPage, side);
      rawCanvas.width = 0;
      rawCanvas.height = 0;
    }
    return this.cache.set(key, canvas);
  }

  private async paintSearchHighlight(
    ctx: CanvasRenderingContext2D,
    viewport: { width: number; height: number; convertToViewportPoint: (x: number, y: number) => number[] },
    pdfPageNum: number
  ): Promise<void> {
    if (!this.pdfDocument || !this.highlightQuery.trim()) return;
    const query = this.highlightQuery.trim().toLowerCase();
    const page = await this.pdfDocument.getPage(pdfPageNum);
    const content = await page.getTextContent();
    const vp = page.getViewport({ scale: this.scale });
    ctx.fillStyle = 'rgba(224, 178, 96, 0.42)';
    ctx.strokeStyle = 'rgba(224, 178, 96, 0.9)';
    ctx.lineWidth = 2;

    for (const rawItem of content.items as Array<{ str?: string; transform?: number[]; width?: number; height?: number }>) {
      if (!rawItem.str || !rawItem.transform) continue;
      if (!rawItem.str.toLowerCase().includes(query)) continue;
      const [px, py] = vp.convertToViewportPoint(rawItem.transform[4], rawItem.transform[5]);
      const h = Math.max(14, (rawItem.height || 12) * this.scale * 1.4);
      const w = Math.max(36, (rawItem.width || rawItem.str.length * 6) * this.scale);
      ctx.fillRect(px - 4, py - h, w + 8, h + 6);
      ctx.strokeRect(px - 4, py - h, w + 8, h + 6);
    }
    void viewport;
  }

  private shiftXForPair(leftPage: number, rightPage: number): number {
    if (this.pageMode === 'single') return 0;
    const pageW =
      this.renderer && 'pageW' in this.renderer ? this.renderer.pageW : this.pageAspect;
    if (leftPage === 0 && rightPage >= 1) return -pageW / 2;
    if (rightPage === 0 && leftPage >= 1) return pageW / 2;
    return 0;
  }

  private spreadVisualOptions(
    leftPage: number,
    rightPage: number,
    forTurning = false,
    overrideShiftX?: number,
    turningPages: number[] = [],
    overrideOpenAmount?: number
  ): SpreadVisualOptions {
    const rtl = this.direction === 'rtl';
    const side: 1 | -1 = rtl ? -1 : 1;
    const single = this.pageMode === 'single';
    const leftHard =
      leftPage >= 1 && !!this.layout?.isHardSheet(Math.ceil(leftPage / 2));
    const rightHard =
      rightPage >= 1 && !!this.layout?.isHardSheet(Math.ceil(rightPage / 2));

    const totalPages = this.layout?.pageCount ?? 0;
    const hasHardCover = (this.layout?.hard ?? 'none') !== 'none';
    const leftCoverFace =
      hasHardCover && leftPage >= 1 && (leftPage === 1 || leftPage === totalPages);
    const rightCoverFace =
      hasHardCover && rightPage >= 1 && (rightPage === 1 || rightPage === totalPages);

    let closedState: 'open' | 'front' | 'back' = 'open';
    if (!single && !forTurning) {
      if (leftPage === 0 && rightPage >= 1) closedState = 'front';
      else if (rightPage === 0 && leftPage >= 1) closedState = 'back';
    }

    const isClosed = single
      ? totalPages > 1 && (leftPage === 1 || leftPage === totalPages)
      : (leftPage === 0 && rightPage >= 1) || (rightPage === 0 && leftPage >= 1);
    const openAmount = overrideOpenAmount ?? (isClosed ? 0 : 1);

    const activeMax = Math.max(leftPage, rightPage);
    const progress =
      totalPages > 1 ? Math.max(0, Math.min(1, (activeMax - 1) / (totalPages - 1))) : 0;

    const visiblePages = [leftPage, rightPage, ...turningPages].filter((p) => p >= 1);

    return {
      single,
      shiftX: overrideShiftX ?? this.shiftXForPair(leftPage, rightPage),
      leftHard,
      rightHard,
      leftCoverFace,
      rightCoverFace,
      leftIsFrontCover: hasHardCover && leftPage === 1,
      rightIsFrontCover: hasHardCover && rightPage === 1,
      closedState,
      side,
      progress,
      openAmount,
      visiblePages,
    };
  }

  async paintSpread(): Promise<void> {
    if (!this.renderer || !this.layout || this.disposed) return;
    this.scale = this.scaleFor();
    const [left, right] = this.layout.screenPair(this.activePage);
    this.cache.pin([left, right].filter((p) => p >= 1).map((p) => this.cacheKey(p)));
    const [leftCanvas, rightCanvas] = await Promise.all([
      this.textureFor(left),
      this.textureFor(right),
    ]);
    if (this.disposed) return;
    this.renderer.showSpread(
      leftCanvas,
      rightCanvas,
      this.spreadVisualOptions(left, right, false)
    );
    await this.refreshTextLayer();
    this.prerenderNeighbours();
  }

  private prerenderNeighbours(): void {
    cancelIdle(this.idleHandle);
    if (this.disposed || !this.layout) return;
    this.idleHandle = whenIdle(() => {
      this.idleHandle = null;
      if (this.disposed || this.busy || !this.layout) return;
      const wanted: number[] = [];
      [this.layout.nextPage(this.activePage), this.layout.prevPage(this.activePage)]
        .filter((p): p is number => !!p)
        .forEach((page) => {
          this.layout!.screenPair(page).forEach((p) => {
            if (p >= 1 && !wanted.includes(p)) wanted.push(p);
          });
        });
      wanted
        .reduce<Promise<unknown>>(
          (chain, page) =>
            chain.then(() => (this.disposed || this.busy ? null : this.textureFor(page))),
          Promise.resolve()
        )
        .catch(() => {});
    });
  }

  async gotoPage(target: number, opts: { animate?: boolean } = {}): Promise<void> {
    if (!this.layout || this.disposed) return;
    const to = this.layout.clamp(target);
    const from = this.activePage;
    const sameSpread = this.layout.spreadFor(from).join() === this.layout.spreadFor(to).join();
    if (sameSpread) {
      if (to !== from) {
        this.activePage = to;
        this.announce();
      }
      return;
    }
    if (this.zoomed) this.resetZoom();
    const token = ++this.turnToken;
    if (this.busy) {
      this.queued = { target: to, opts };
      return;
    }
    this.busy = true;
    try {
      const step = this.pageMode === 'single' ? 1 : 2;
      const adjacent =
        Math.abs(this.layout.spreadFor(to)[0] - this.layout.spreadFor(from)[0]) === step;
      const animate = opts.animate !== false && adjacent && !prefersReducedMotion();
      if (animate) await this.animateTo(from, to, token);
      this.activePage = to;
      await this.paintSpread();
      if (this.turnToken !== token || this.disposed) return;
      this.announce();
    } finally {
      this.busy = false;
      const queued = this.queued;
      this.queued = null;
      if (queued && !this.disposed) await this.gotoPage(queued.target, queued.opts);
    }
  }

  private async prepareTurn(from: number, to: number, token: number): Promise<TurnSpec | null> {
    if (!this.layout || !this.renderer) return null;
    const backwards = to < from;
    const sheet = this.layout.sheetBetween(from, to);
    const single = this.pageMode === 'single';
    let frontPage: number;
    let backPage: number;
    let staticLeft: number;
    let staticRight: number;

    if (single) {
      frontPage = from;
      backPage = to;
      staticLeft = to;
      staticRight = 0;
    } else {
      frontPage = sheet * 2 - 1;
      backPage = sheet * 2;
      const lower = this.layout.spreadFor(Math.min(from, to));
      const upper = this.layout.spreadFor(Math.max(from, to));
      staticLeft = lower[0];
      staticRight = upper[1];
    }

    const rtl = this.direction === 'rtl';
    const side: 1 | -1 = rtl ? -1 : 1;
    const [screenLeft, screenRight] = rtl ? [staticRight, staticLeft] : [staticLeft, staticRight];

    const [fromL, fromR] = this.layout.screenPair(from);
    const [toL, toR] = this.layout.screenPair(to);
    const fromShiftX = this.shiftXForPair(fromL, fromR);
    const toShiftX = this.shiftXForPair(toL, toR);
    const shiftAt0 = backwards ? toShiftX : fromShiftX;
    const shiftAt1 = backwards ? fromShiftX : toShiftX;
    const totalPages = this.layout.pageCount;
    const fromClosed = single
      ? totalPages > 1 && (fromL === 1 || fromL === totalPages)
      : (fromL === 0 && fromR >= 1) || (fromR === 0 && fromL >= 1);
    const toClosed = single
      ? totalPages > 1 && (toL === 1 || toL === totalPages)
      : (toL === 0 && toR >= 1) || (toR === 0 && toL >= 1);
    const openAt0 = (backwards ? toClosed : fromClosed) ? 0 : 1;
    const openAt1 = (backwards ? fromClosed : toClosed) ? 0 : 1;
    const isCover =
      !single &&
      this.layout.isHardSheet(sheet) &&
      (sheet === 1 || sheet === this.layout.sheetCount);
    const frontIsOuterCover =
      isCover && (frontPage === 1 || frontPage === totalPages);
    const backIsOuterCover =
      isCover && (backPage === 1 || backPage === totalPages);

    this.scale = this.scaleFor();
    const [leftCanvas, rightCanvas, frontCanvas, backCanvas] = await Promise.all([
      this.textureFor(screenLeft),
      this.textureFor(screenRight),
      this.textureFor(frontPage),
      this.textureFor(backPage),
    ]);

    if (this.disposed || this.turnToken !== token) return null;
    this.renderer.showSpread(
      leftCanvas,
      rightCanvas,
      this.spreadVisualOptions(
        screenLeft,
        screenRight,
        true,
        fromShiftX,
        [frontPage, backPage],
        fromClosed ? 0 : 1
      )
    );
    return {
      front: frontCanvas,
      back: backCanvas,
      side,
      hard: this.layout.isHardSheet(sheet),
      isCover,
      frontIsOuterCover,
      backIsOuterCover,
      frontIsFrontCover: frontIsOuterCover && frontPage === 1,
      backIsFrontCover: backIsOuterCover && backPage === 1,
      backwards,
      duration: Math.max(0, this.options.duration || 0),
      shiftAt0,
      shiftAt1,
      openAt0,
      openAt1,
    };
  }

  private async animateTo(from: number, to: number, token: number): Promise<void> {
    const spec = await this.prepareTurn(from, to, token);
    if (!spec || !this.renderer) return;
    this.text?.setVisible(false);
    this.sound.play();
    await this.renderer.animateTurn(spec);
  }

  next(): Promise<void> {
    if (!this.layout) return Promise.resolve();
    const target = this.layout.nextPage(this.activePage);
    return target ? this.gotoPage(target) : Promise.resolve();
  }

  prev(): Promise<void> {
    if (!this.layout) return Promise.resolve();
    const target = this.layout.prevPage(this.activePage);
    return target ? this.gotoPage(target) : Promise.resolve();
  }

  first(): Promise<void> {
    return this.gotoPage(1, { animate: false });
  }

  last(): Promise<void> {
    return this.gotoPage(this.pageCount, { animate: false });
  }

  private announce(): void {
    const pdfPages = this.visiblePdfPages();
    this.options.onPageChange?.(this.activePage, pdfPages);
  }

  emitTurnProgress(progress: number, turning: boolean, backwards: boolean): void {
    this.options.onTurnProgress?.({ progress, turning, backwards });
  }

  private async beginDragTurn(forward: boolean): Promise<boolean> {
    if (this.busy || this.disposed || !this.layout || !this.renderer || this.dragTurn) return false;
    const target = forward
      ? this.layout.nextPage(this.activePage)
      : this.layout.prevPage(this.activePage);
    if (!target || this.zoomed) return false;
    this.busy = true;
    const token = ++this.turnToken;
    const from = this.activePage;
    const spec = await this.prepareTurn(from, target, token);
    if (!spec || this.disposed) {
      this.busy = false;
      return false;
    }
    this.dragTurn = {
      spec,
      from,
      target,
      token,
      backwards: spec.backwards,
      progress: 0,
    };
    this.text?.setVisible(false);
    this.renderer.beginTurn(spec, spec.backwards ? 1 : 0);
    return true;
  }

  private moveDragTurn(progress: number): void {
    const drag = this.dragTurn;
    if (!drag || this.disposed || !this.renderer) return;
    drag.progress = Math.max(0, Math.min(1, progress));
    this.renderer.updateTurn(drag.backwards ? 1 - drag.progress : drag.progress);
  }

  private async endDragTurn(progress: number, velocity: number): Promise<void> {
    const drag = this.dragTurn;
    if (!drag || !this.renderer) return;
    this.dragTurn = null;
    if (this.disposed) {
      this.busy = false;
      return;
    }
    const complete = progress > 0.5 || (progress > 0.25 && velocity > 1.2);
    const held = drag.backwards
      ? 1 - Math.max(0, Math.min(1, progress))
      : Math.max(0, Math.min(1, progress));
    const end = drag.backwards ? (complete ? 0 : 1) : complete ? 1 : 0;
    const distance = Math.abs(end - held);
    const duration = prefersReducedMotion()
      ? 0
      : Math.max(0, this.options.duration || 0) * distance;
    if (complete) this.sound.play();
    try {
      await this.renderer.settleTurn(held, end, duration);
      if (this.disposed || this.turnToken !== drag.token) return;
      if (complete) this.activePage = drag.target;
      await this.paintSpread();
      if (complete) this.announce();
    } finally {
      this.busy = false;
      this.text?.setVisible(true);
    }
  }

  get zoomed(): boolean {
    return this.zoomLevel > 1.001;
  }

  zoom(level: number, opts: { about?: { x: number; y: number } } = {}): number {
    if (!this.options.zoomEnable || !this.renderer || this.disposed) return this.zoomLevel;
    const wanted = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number(level) || MIN_ZOOM));
    const before = this.zoomed;
    const previous = this.zoomLevel;
    if (Math.abs(wanted - previous) < 1e-4) return this.zoomLevel;
    const origin = this.zoomOrigin();
    const about = opts.about || origin;
    const factor = wanted / previous;
    this.panX += (1 - factor) * (about.x - origin.x - this.panX);
    this.panY += (1 - factor) * (about.y - origin.y - this.panY);
    this.zoomLevel = wanted;
    if (wanted === MIN_ZOOM) {
      this.panX = 0;
      this.panY = 0;
    }
    this.clampPan();
    this.renderer.setZoom(this.zoomLevel, this.panX, this.panY);
    this.refreshTextLayer();
    this.scheduleResharpen();
    if (this.zoomed !== before || Math.abs(wanted - previous) > 0.01) {
      this.options.zoomChange?.(this.zoomed, this.zoomLevel);
    }
    return this.zoomLevel;
  }

  zoomIn(): number {
    if (!this.options.zoomEnable) return this.zoomLevel;
    return this.zoom(this.zoomLevel * ZOOM_STEP);
  }

  zoomOut(): number {
    if (!this.options.zoomEnable) return this.zoomLevel;
    return this.zoom(this.zoomLevel / ZOOM_STEP);
  }

  resetZoom(): number {
    if (!this.renderer) return MIN_ZOOM;
    const before = this.zoomed;
    this.zoomLevel = MIN_ZOOM;
    this.panX = 0;
    this.panY = 0;
    this.renderer.setZoom(MIN_ZOOM, 0, 0);
    this.refreshTextLayer();
    this.scheduleResharpen();
    if (before) this.options.zoomChange?.(false, MIN_ZOOM);
    return MIN_ZOOM;
  }

  private pan(dx: number, dy: number): void {
    if (!this.zoomed || !this.renderer || this.disposed) return;
    this.panX += dx || 0;
    this.panY += dy || 0;
    this.clampPan();
    this.renderer.setZoom(this.zoomLevel, this.panX, this.panY);
    this.refreshTextLayer();
  }

  private zoomOrigin(): { x: number; y: number } {
    return this.renderer
      ? this.renderer.zoomOrigin()
      : { x: this.stage.clientWidth / 2, y: this.stage.clientHeight / 2 };
  }

  private clampPan(): void {
    if (!this.renderer) return;
    const fit = this.renderer.fitSize();
    const maxX = Math.max(0, (fit.width * this.zoomLevel - this.stage.clientWidth) / 2);
    const maxY = Math.max(0, (fit.height * this.zoomLevel - this.stage.clientHeight) / 2);
    this.panX = Math.max(-maxX, Math.min(maxX, this.panX));
    this.panY = Math.max(-maxY, Math.min(maxY, this.panY));
  }

  private scheduleResharpen(): void {
    if (this.resharpenTimer) clearTimeout(this.resharpenTimer);
    if (this.disposed) return;
    this.resharpenTimer = window.setTimeout(() => {
      this.resharpenTimer = null;
      if (this.disposed || this.busy) return;
      if (this.scaleFor() === this.scale) return;
      this.paintSpread();
    }, RESHARPEN_MS);
  }

  tiltBy(_dx: number, dy: number): { degrees: number; tilted: boolean } {
    const perPixel = 90 / Math.max(240, this.stage.clientHeight * 0.6);
    return this.setTilt(this.tiltDegrees + dy * perPixel);
  }

  setTilt(degrees: number): { degrees: number; tilted: boolean } {
    if (!this.renderer) return this.tilt;
    this.tiltDegrees = this.renderer.setTilt(degrees) || 90;
    this.options.tiltChange?.(this.tilt);
    return this.tilt;
  }

  resetTilt(): { degrees: number; tilted: boolean } {
    return this.setTilt(90);
  }

  get tilt(): { degrees: number; tilted: boolean } {
    return { degrees: this.tiltDegrees, tilted: this.tiltDegrees !== 90 };
  }

  setTextLayerEnabled(on: boolean): Promise<void> {
    this.options.textLayer = !!on;
    if (!this.text) return Promise.resolve();
    this.text.setEnabled(!!on);
    return this.refreshTextLayer();
  }

  private refreshTextLayer(): Promise<void> {
    if (!this.text || !this.renderer || !this.layout || this.disposed) return Promise.resolve();
    if (!this.text.enabled) return Promise.resolve();
    const pair = this.layout.screenPair(this.activePage);
    const boxes = this.renderer
      .pageBoxes()
      .map((box) => ({ ...box, bookPage: box.side === 'left' ? pair[0] : pair[1] }))
      .filter((box) => box.bookPage >= 1 && box.width > 0 && box.height > 0);
    this.text.setVisible(true);
    return this.text.update(boxes);
  }

  getThumbnail(pdfPage: number, width = 160): Promise<HTMLCanvasElement> {
    if (!this.pdfDocument) return Promise.reject(new Error('zaya: no document'));
    return thumbnail(this.pdfDocument, this.thumbnails, pdfPage, width);
  }

  getOutline(): Promise<OutlineNode[]> {
    if (!this.pdfDocument) return Promise.resolve([]);
    if (!this.outlineData) {
      this.outlineData = outline(this.pdfDocument).catch(() => []);
    }
    return this.outlineData;
  }

  async getPageLabel(pdfPage: number): Promise<string> {
    const count = this.pdfDocument ? this.pdfDocument.numPages : 0;
    if (this.pageLabels === null && this.pdfDocument) {
      try {
        const labels = await this.pdfDocument.getPageLabels();
        this.pageLabels = labels || [];
      } catch {
        this.pageLabels = [];
      }
    }
    return pageLabel(this.pageLabels, pdfPage, count);
  }

  get fullscreen(): boolean {
    return typeof document !== 'undefined' && document.fullscreenElement === this.container;
  }

  toggleFullscreen(): Promise<boolean> {
    if (typeof document === 'undefined') return Promise.resolve(false);
    const done = this.fullscreen
      ? document.exitFullscreen?.()
      : this.container.requestFullscreen?.();
    return Promise.resolve(done)
      .then(() => this.fullscreen)
      .catch(() => this.fullscreen);
  }

  private onFullscreenChange(): void {
    if (this.disposed) return;
    this.container.classList.toggle('zn-fullscreen', this.fullscreen);
    this.resize();
    this.options.onFullscreenChange?.(this.fullscreen);
  }

  setInteractive(on: boolean): void {
    this.interactive = !!on;
    this.stage.classList.toggle('zn-inert', !this.interactive);
  }

  setSoundEnabled(on: boolean): void {
    this.options.soundEnable = !!on;
    this.sound.setEnabled(!!on);
  }

  setSoundUrl(url: string): void {
    this.options.soundUrl = url;
    this.sound.setUrl(url);
  }

  setIntroPose(): void {
    if (this.renderer && 'setIntroPose' in this.renderer) {
      this.renderer.setIntroPose();
    }
  }

  playIntroReveal(durationMs = 1450): Promise<void> {
    if (this.renderer && 'playIntroReveal' in this.renderer) {
      return this.renderer.playIntroReveal(durationMs);
    }
    return Promise.resolve();
  }

  setHardMode(hard: HardMode): void {
    this.options.hard = hard;
    if (this.layout) this.layout.hard = hard;
    if (this.renderer && this.layout && !this.busy && !this.disposed) {
      void this.paintSpread();
    }
  }

  setBackgroundColor(color: string): void {
    this.options.backgroundColor = color;
    this.container.style.backgroundColor = color;
    this.renderer?.setBackground(color);
  }

  setPageMode(mode: PageMode | 'auto'): Promise<void> {
    if (mode === 'auto') {
      this.options.pageMode = null;
      const autoMode = pageModeFor(this.options, this.stage.clientWidth, this.stage.clientHeight);
      if (autoMode === this.pageMode) return Promise.resolve();
      this.pageMode = autoMode;
    } else {
      this.options.pageMode = mode;
      if (mode === this.pageMode) return Promise.resolve();
      this.pageMode = mode;
    }
    if (this.layout) this.layout.pageMode = this.pageMode;
    if (!this.renderer) return Promise.resolve();
    this.resetZoom();
    this.renderer.resize();
    return this.paintSpread().then(() => this.announce());
  }

  onResize(): void {
    if (this.disposed || !this.renderer || !this.layout) return;
    const mode = pageModeFor(this.options, this.stage.clientWidth, this.stage.clientHeight);
    const changed = mode !== this.pageMode;
    this.pageMode = mode;
    this.layout.pageMode = mode;
    this.renderer.resize();
    this.clampPan();
    this.renderer.setZoom(this.zoomLevel, this.panX, this.panY);
    const wanted = this.scaleFor();
    if (changed || wanted !== this.scale) {
      this.paintSpread().then(() => {
        if (changed) this.announce();
      });
    } else {
      this.refreshTextLayer();
    }
  }

  resize(): void {
    this.onResize();
  }

  private wireGestures(): void {
    this.gestures = new Gestures(this.stage, {
      isZoomed: () => this.zoomed,
      canZoom: () => !!this.options.zoomEnable,
      isInteractive: () => this.interactive && !this.disposed,
      isBusy: () => this.busy,
      direction: () => this.direction,
      onTap: (forward) => {
        if (forward) this.next();
        else this.prev();
      },
      onDragStart: (forward) => this.beginDragTurn(forward),
      onDragMove: (progress) => this.moveDragTurn(progress),
      onDragEnd: (progress, velocity) => this.endDragTurn(progress, velocity),
      onPan: (dx, dy) => this.pan(dx, dy),
      onZoomAt: (factor, x, y) => {
        if (this.options.zoomEnable) this.zoom(this.zoomLevel * factor, { about: { x, y } });
      },
      onDoubleTap: (x, y) => {
        if (!this.options.zoomEnable) return;
        if (this.zoomed) this.resetZoom();
        else this.zoom(DOUBLE_TAP_ZOOM, { about: { x, y } });
      },
      onOrbit: (dx, dy) => this.tiltBy(dx, dy),
      onOrbitReset: () => this.resetTilt(),
    });
  }

  setSearchHighlight(query: string): Promise<void> {
    const next = String(query || '');
    if (next === this.highlightQuery) return Promise.resolve();
    this.highlightQuery = next;
    return this.refreshVisiblePages();
  }

  refreshVisiblePages(): Promise<void> {
    this.cache.invalidate();
    return this.paintSpread();
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    cancelIdle(this.idleHandle);
    if (this.resharpenTimer) clearTimeout(this.resharpenTimer);
    document.removeEventListener('fullscreenchange', this.onFullscreenChange);
    if (this.resizeObserver) this.resizeObserver.disconnect();
    else window.removeEventListener('resize', this.onResize);
    this.gestures?.dispose();
    this.gestures = null;
    this.text?.dispose();
    this.text = null;
    this.renderer?.dispose();
    this.renderer = null;
    this.sound.dispose();
    this.cache.clear();
    this.thumbnails.clear();
    if (this.pdfDocument) {
      try {
        (this.pdfDocument as unknown as { destroy?: () => void }).destroy?.();
      } catch {
        // Ignore
      }
      this.pdfDocument = null;
    }
    this.stage.remove();
    this.container.classList.remove('zn-book', 'zn-failed', 'zn-fullscreen');
    this.container.style.backgroundColor = '';
  }
}
