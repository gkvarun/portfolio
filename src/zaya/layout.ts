export const SINGLE_PAGE_MAX_WIDTH = 700;
export type HardMode = 'none' | 'cover' | 'all';
export type Direction = 'ltr' | 'rtl';
export type PageMode = 'single' | 'double';

export const HARD_MODES: HardMode[] = ['none', 'cover', 'all'];

export interface LayoutOptions {
  pdfPageCount: number;
  doubleInternal?: boolean;
  direction?: Direction;
  hard?: HardMode;
}

export class Layout {
  pdfPageCount: number;
  doubleInternal: boolean;
  direction: Direction;
  hard: HardMode;
  pageMode: PageMode;

  constructor(opts: LayoutOptions) {
    this.pdfPageCount = Math.max(1, opts.pdfPageCount | 0);
    this.doubleInternal = !!opts.doubleInternal;
    this.direction = opts.direction === 'rtl' ? 'rtl' : 'ltr';
    this.hard = HARD_MODES.includes(opts.hard || 'none') ? (opts.hard as HardMode) : 'none';
    this.pageMode = 'double';
  }

  get pageCount(): number {
    return this.doubleInternal ? Math.max(1, this.pdfPageCount * 2 - 1) : this.pdfPageCount;
  }

  get sheetCount(): number {
    return Math.ceil(this.pageCount / 2);
  }

  clamp(bookPage: number): number {
    return Math.max(1, Math.min(this.pageCount, Math.round(bookPage) || 1));
  }

  pdfPageForBookPage(bookPage: number): number {
    const n = this.clamp(bookPage);
    if (!this.doubleInternal) return n;
    return n > 2 ? Math.ceil((n - 1) / 2) + 1 : n;
  }

  bookPageForPdfPage(pdfPage: number): number {
    const p = Math.max(1, Math.min(this.pdfPageCount, Math.round(pdfPage) || 1));
    if (!this.doubleInternal) return p;
    return p <= 2 ? p : p * 2 - 1;
  }

  halfForBookPage(bookPage: number): 'left' | 'right' | null {
    if (!this.doubleInternal) return null;
    const n = this.clamp(bookPage);
    if (n <= 2) return null;
    return n % 2 === 0 ? 'left' : 'right';
  }

  spreadFor(bookPage: number): [number, number] {
    const n = this.clamp(bookPage);
    if (this.pageMode === 'single') return [n, 0];
    const verso = Math.floor(n / 2) * 2;
    const recto = verso + 1;
    return [verso >= 1 ? verso : 0, recto <= this.pageCount ? recto : 0];
  }

  screenPair(bookPage: number): [number, number] {
    const [verso, recto] = this.spreadFor(bookPage);
    if (this.pageMode === 'single') return [verso, 0];
    return this.direction === 'rtl' ? [recto, verso] : [verso, recto];
  }

  rectoOf(bookPage: number): number {
    return Math.floor(this.clamp(bookPage) / 2) * 2 + 1;
  }

  nextPage(bookPage: number): number | null {
    const n = this.clamp(bookPage);
    if (this.pageMode === 'single') return n + 1 > this.pageCount ? null : n + 1;
    const recto = this.rectoOf(n) + 2;
    if (recto <= this.pageCount) return recto;
    const verso = recto - 1;
    return verso <= this.pageCount && verso > n ? verso : null;
  }

  prevPage(bookPage: number): number | null {
    const n = this.clamp(bookPage);
    if (this.pageMode === 'single') return n <= 1 ? null : n - 1;
    const target = this.rectoOf(n) - 2;
    return target < 1 ? null : target;
  }

  sheetBetween(from: number, to: number): number {
    if (to > from) return Math.floor(this.clamp(from) / 2) + 1;
    if (to < from) return Math.floor(this.clamp(to) / 2) + 1;
    return 0;
  }

  isHardSheet(sheetIndex: number): boolean {
    if (this.hard === 'all') return true;
    if (this.hard !== 'cover') return false;
    return sheetIndex === 1 || sheetIndex === this.sheetCount;
  }

  visiblePages(bookPage: number): number[] {
    return this.screenPair(bookPage).filter((p) => p >= 1);
  }
}

export function pageModeFor(
  options: { pageMode?: PageMode | null; singlePageMode?: boolean | null },
  width: number,
  height: number
): PageMode {
  if (options.pageMode === 'single' || options.pageMode === 'double') return options.pageMode;
  if (options.singlePageMode === true) return 'single';
  if (options.singlePageMode === false) return 'double';
  if (!width || !height) return 'double';
  if (width < SINGLE_PAGE_MAX_WIDTH) return 'single';
  return width < height * 0.9 ? 'single' : 'double';
}

export function normaliseDirection(value: unknown): Direction {
  if (value === 2 || value === '2' || value === 'rtl' || value === 'RTL') return 'rtl';
  return 'ltr';
}
