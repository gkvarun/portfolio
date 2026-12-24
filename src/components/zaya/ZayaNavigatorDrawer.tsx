import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Copy,
  FileText,
  LayoutGrid,
  ListTree,
  Search,
  X,
} from 'lucide-react';
import type { ZayaBook } from '../../zaya/ZayaBook';
import type { OutlineNode } from '../../zaya/data';
import type { ZayaTheme } from '../../zaya/themes';

export type NavTabId = 'thumbs' | 'outline' | 'search' | 'text';

interface ZayaNavigatorDrawerProps {
  open: boolean;
  activeTab: NavTabId;
  onSelectTab: (tab: NavTabId) => void;
  onClose: () => void;
  book: ZayaBook | null;
  pageCount: number;
  activePage: number;
  visiblePdfPages: number[];
  outlineItems: OutlineNode[];
  pageTexts: string[];
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  onGotoBookPage: (bookPage: number) => void;
  theme: ZayaTheme;
}

const ThumbnailTile: React.FC<{
  pdfPage: number;
  book: ZayaBook | null;
  active: boolean;
  onSelect: () => void;
  theme: ZayaTheme;
}> = ({ pdfPage, book, active, onSelect, theme }) => {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    const host = hostRef.current;
    if (!book || !host) return;
    book
      .getThumbnail(pdfPage, 168)
      .then((srcCanvas) => {
        if (cancelled || !host) return;
        const copy = document.createElement('canvas');
        copy.width = srcCanvas.width;
        copy.height = srcCanvas.height;
        copy.style.width = '100%';
        copy.style.height = 'auto';
        copy.style.display = 'block';
        const ctx = copy.getContext('2d');
        if (ctx) ctx.drawImage(srcCanvas, 0, 0);
        host.replaceChildren(copy);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [book, pdfPage]);

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={`Page ${pdfPage}`}
      aria-current={active ? 'page' : undefined}
      className="group flex flex-col items-center gap-1.5 rounded-lg p-1.5 text-left transition-colors focus-visible:outline-2"
      style={{
        backgroundColor: active ? theme.bgAccent : 'transparent',
        border: `1px solid ${active ? theme.textAccent : 'transparent'}`,
      }}
    >
      <div
        ref={hostRef}
        className="w-full overflow-hidden rounded-[4px] aspect-[1024/1388]"
        style={{
          backgroundColor: theme.bgSubtle,
          border: `1px solid ${theme.borderSecondary}`,
        }}
      />
      <span
        className="font-mono-passport text-[12px] font-medium tabular-nums"
        style={{ color: active ? theme.textAccent : theme.textSecondary }}
      >
        {String(pdfPage).padStart(2, '0')}
      </span>
    </button>
  );
};

const OutlineBranch: React.FC<{
  items: OutlineNode[];
  depth?: number;
  onSelectPdfPage: (pdfPage: number) => void;
  theme: ZayaTheme;
}> = ({ items, depth = 0, onSelectPdfPage, theme }) => {
  const [expanded, setExpanded] = useState<Record<number, boolean>>({});

  return (
    <div className="flex flex-col gap-0.5">
      {items.map((item, idx) => {
        const hasKids = item.children && item.children.length > 0;
        const isOpen = !!expanded[idx];
        return (
          <div key={`${item.title}-${idx}`} className="flex flex-col">
            <div
              className="flex items-center gap-1 rounded-lg transition-colors"
              style={{ paddingLeft: `${depth * 14}px` }}
            >
              {hasKids ? (
                <button
                  type="button"
                  onClick={() => setExpanded((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                  aria-label={isOpen ? 'Collapse section' : 'Expand section'}
                  className="flex h-8 w-7 shrink-0 items-center justify-center rounded-md"
                  style={{ color: theme.textSecondary }}
                >
                  {isOpen ? (
                    <ChevronDown className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5" />
                  )}
                </button>
              ) : (
                <span className="w-2 shrink-0" />
              )}

              <button
                type="button"
                disabled={item.pdfPage <= 0}
                onClick={() => item.pdfPage > 0 && onSelectPdfPage(item.pdfPage)}
                className="flex min-h-[40px] flex-1 items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-[13px] transition-colors hover:opacity-90 disabled:opacity-50"
                style={{ color: theme.textPrimary }}
              >
                <span className="truncate">{item.title}</span>
                {item.pdfPage > 0 && (
                  <span
                    className="font-mono-passport shrink-0 text-[11px] tabular-nums"
                    style={{ color: theme.textSecondary }}
                  >
                    {item.pdfPage}
                  </span>
                )}
              </button>
            </div>
            {hasKids && isOpen && (
              <OutlineBranch
                items={item.children}
                depth={depth + 1}
                onSelectPdfPage={onSelectPdfPage}
                theme={theme}
              />
            )}
          </div>
        );
      })}
    </div>
  );
};

export const ZayaNavigatorDrawer: React.FC<ZayaNavigatorDrawerProps> = ({
  open,
  activeTab,
  onSelectTab,
  onClose,
  book,
  pageCount,
  visiblePdfPages,
  outlineItems,
  pageTexts,
  searchQuery,
  onSearchQueryChange,
  onGotoBookPage,
  theme,
}) => {
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [copiedPage, setCopiedPage] = useState(false);

  useEffect(() => {
    if (open && activeTab === 'search') {
      const id = window.setTimeout(() => searchInputRef.current?.focus(), 60);
      return () => window.clearTimeout(id);
    }
  }, [open, activeTab]);

  const pdfPageCount = book?.pdfDocument?.numPages || pageCount || 0;

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: Array<{ pdfPage: number; snippet: string; matches: number }> = [];
    pageTexts.forEach((raw, idx) => {
      const lower = raw.toLowerCase();
      const firstIdx = lower.indexOf(q);
      if (firstIdx === -1) return;
      let count = 0;
      let pos = 0;
      while (true) {
        const hit = lower.indexOf(q, pos);
        if (hit === -1) break;
        count++;
        pos = hit + q.length;
      }
      const start = Math.max(0, firstIdx - 36);
      const end = Math.min(raw.length, firstIdx + q.length + 72);
      const prefix = start > 0 ? '...' : '';
      const suffix = end < raw.length ? '...' : '';
      results.push({
        pdfPage: idx + 1,
        snippet: `${prefix}${raw.slice(start, end)}${suffix}`,
        matches: count,
      });
    });
    return results;
  }, [pageTexts, searchQuery]);

  const currentSpreadText = useMemo(() => {
    return visiblePdfPages
      .map((p) => ({
        pdfPage: p,
        text: pageTexts[p - 1] || '',
      }))
      .filter((entry) => entry.pdfPage >= 1);
  }, [visiblePdfPages, pageTexts]);

  const tabs: Array<{ id: NavTabId; label: string; icon: React.ReactNode }> = [
    { id: 'thumbs', label: 'Pages', icon: <LayoutGrid className="h-[18px] w-[18px]" /> },
    { id: 'outline', label: 'Outline', icon: <ListTree className="h-[18px] w-[18px]" /> },
    { id: 'search', label: 'Search', icon: <Search className="h-[18px] w-[18px]" /> },
    { id: 'text', label: 'Text', icon: <FileText className="h-[18px] w-[18px]" /> },
  ];

  const tabTitles: Record<NavTabId, string> = {
    thumbs: 'Pages',
    outline: 'Outline',
    search: 'Search',
    text: 'Page text',
  };

  if (!open) return null;

  return (
    <aside
      aria-label="Navigator"
      className="fixed inset-y-0 left-0 z-30 flex w-full max-w-[356px] flex-col md:flex-row"
      style={{
        backgroundColor: theme.bgPrimary,
        borderRight: `1px solid ${theme.borderPrimary}`,
        color: theme.textPrimary,
      }}
    >
      {/* 68px outer rail on tablet/desktop */}
      <div
        role="tablist"
        aria-label="Navigator sections"
        className="order-2 flex h-14 w-full shrink-0 flex-row items-center justify-around md:order-1 md:h-full md:w-[68px] md:flex-col md:justify-start md:gap-1 md:pt-3"
        style={{
          backgroundColor: theme.bgSurface,
          borderTop: `1px solid ${theme.borderSecondary}`,
          borderRight: `1px solid ${theme.borderSecondary}`,
        }}
      >
        {tabs.map((tab) => {
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => onSelectTab(tab.id)}
              className="relative flex h-12 min-w-[60px] flex-col items-center justify-center gap-1 rounded-lg px-2 transition-colors md:h-[54px] md:w-[56px]"
              style={{
                backgroundColor: isSelected ? theme.bgAccent : 'transparent',
                color: isSelected ? theme.textPrimary : theme.textSecondary,
              }}
            >
              {isSelected && (
                <span
                  aria-hidden="true"
                  className="hidden md:block absolute inset-y-2 left-0 w-[3px] rounded-r"
                  style={{ backgroundColor: theme.textAccent }}
                />
              )}
              <span style={{ color: isSelected ? theme.textAccent : theme.textSecondary }}>
                {tab.icon}
              </span>
              <span className="text-[11px] font-medium leading-none">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main pane surface */}
      <div className="order-1 flex min-h-0 flex-1 flex-col md:order-2">
        <header
          className="flex h-13 shrink-0 items-center justify-between px-4"
          style={{ borderBottom: `1px solid ${theme.borderSecondary}` }}
        >
          <h2 className="text-[15px] font-semibold tracking-tight">{tabTitles[activeTab]}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigator"
            className="flex h-10 w-10 items-center justify-center rounded-lg transition-colors"
            style={{ color: theme.textSecondary }}
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto p-3 pb-24 md:pb-6">
          {activeTab === 'thumbs' && (
            <div className="grid grid-cols-2 gap-2.5">
              {Array.from({ length: pdfPageCount }, (_, i) => i + 1).map((pdfPage) => (
                <ThumbnailTile
                  key={pdfPage}
                  pdfPage={pdfPage}
                  book={book}
                  active={visiblePdfPages.includes(pdfPage)}
                  onSelect={() => {
                    if (book) onGotoBookPage(book.toBookPage(pdfPage));
                  }}
                  theme={theme}
                />
              ))}
            </div>
          )}

          {activeTab === 'outline' && (
            <div>
              {outlineItems.length > 0 ? (
                <OutlineBranch
                  items={outlineItems}
                  onSelectPdfPage={(pdfPage) => {
                    if (book) onGotoBookPage(book.toBookPage(pdfPage));
                  }}
                  theme={theme}
                />
              ) : (
                <p className="px-2 py-8 text-center text-[13px]" style={{ color: theme.textSecondary }}>
                  This document has no embedded table of contents.
                </p>
              )}
            </div>
          )}

          {activeTab === 'search' && (
            <div className="flex flex-col gap-3">
              <div className="relative flex items-center">
                <Search
                  className="pointer-events-none absolute left-3 h-4 w-4"
                  style={{ color: theme.textSecondary }}
                />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => onSearchQueryChange(e.target.value)}
                  placeholder="Search inside booklet..."
                  className="h-11 w-full rounded-lg pl-9 pr-8 text-[13px] outline-none"
                  style={{
                    backgroundColor: theme.bgSubtle,
                    border: `1px solid ${theme.borderPrimary}`,
                    color: theme.textPrimary,
                  }}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => onSearchQueryChange('')}
                    aria-label="Clear search"
                    className="absolute right-2 flex h-7 w-7 items-center justify-center rounded"
                    style={{ color: theme.textSecondary }}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {!searchQuery.trim() ? (
                <p className="px-1 py-4 text-[13px]" style={{ color: theme.textSecondary }}>
                  Try searching for Paperfisher, FlappyBirdRL, AppHide, Chennai, or Kanso.
                </p>
              ) : searchResults.length === 0 ? (
                <p className="px-1 py-6 text-center text-[13px]" style={{ color: theme.textSecondary }}>
                  No matches found for &ldquo;{searchQuery}&rdquo;.
                </p>
              ) : (
                <div className="flex flex-col gap-1.5">
                  <div
                    className="font-mono-passport px-1 text-[12px]"
                    style={{ color: theme.textSecondary }}
                  >
                    {searchResults.length} page{searchResults.length === 1 ? '' : 's'} matched
                  </div>
                  {searchResults.map((res) => (
                    <button
                      key={res.pdfPage}
                      type="button"
                      onClick={() => book && onGotoBookPage(book.toBookPage(res.pdfPage))}
                      className="flex flex-col gap-1 rounded-lg p-2.5 text-left transition-colors"
                      style={{
                        backgroundColor: visiblePdfPages.includes(res.pdfPage)
                          ? theme.bgAccent
                          : theme.bgSubtle,
                        border: `1px solid ${
                          visiblePdfPages.includes(res.pdfPage)
                            ? theme.textAccent
                            : theme.borderSecondary
                        }`,
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className="font-mono-passport text-[12px] font-semibold"
                          style={{ color: theme.textAccent }}
                        >
                          Page {res.pdfPage}
                        </span>
                        <span
                          className="font-mono-passport text-[11px]"
                          style={{ color: theme.textSecondary }}
                        >
                          {res.matches} hit{res.matches === 1 ? '' : 's'}
                        </span>
                      </div>
                      <p
                        className="line-clamp-3 text-[12.5px] leading-relaxed"
                        style={{ color: theme.textPrimary }}
                      >
                        {res.snippet}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'text' && (
            <div className="flex flex-col gap-4">
              {currentSpreadText.length === 0 ? (
                <p className="px-1 py-6 text-[13px]" style={{ color: theme.textSecondary }}>
                  No extractable text on the current view.
                </p>
              ) : (
                currentSpreadText.map((entry) => (
                  <div
                    key={entry.pdfPage}
                    className="flex flex-col gap-2 rounded-lg p-3"
                    style={{
                      backgroundColor: theme.bgSubtle,
                      border: `1px solid ${theme.borderSecondary}`,
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className="font-mono-passport text-[12px] font-semibold"
                        style={{ color: theme.textAccent }}
                      >
                        Page {entry.pdfPage}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(entry.text).then(() => {
                            setCopiedPage(true);
                            window.setTimeout(() => setCopiedPage(false), 1600);
                          });
                        }}
                        className="inline-flex h-8 items-center gap-1 rounded px-2 text-[12px]"
                        style={{ color: theme.textSecondary }}
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span>{copiedPage ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                    <p
                      className="text-[13px] leading-relaxed select-text"
                      style={{ color: theme.textPrimary }}
                    >
                      {entry.text || 'Artwork cover surface.'}
                    </p>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};
