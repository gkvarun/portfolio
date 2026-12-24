import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  FileUp,
  LayoutGrid,
  ListTree,
  Maximize2,
  Minimize2,
  MoreHorizontal,
  Printer,
  Search,
  Settings2,
  Square,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { NavTabId } from './ZayaNavigatorDrawer';
import type { ZayaTheme } from '../../zaya/themes';
import type { PageMode } from '../../zaya/layout';

interface ZayaControlBarProps {
  theme: ZayaTheme;
  activePage: number;
  pageCount: number;
  pageMode: PageMode;
  zoomLevel: number;
  fullscreen: boolean;
  navOpen: boolean;
  navTab: NavTabId;
  settingsOpen: boolean;
  canPrev: boolean;
  canNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  onJumpPage: (page: number) => void;
  onToggleNavTab: (tab: NavTabId) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  onToggleSingleDouble: () => void;
  onToggleFullscreen: () => void;
  onToggleSettings: () => void;
  onDownloadPdf: () => void;
  onPrintPdf: () => void;
  onTriggerUpload: () => void;
}

export const ZayaControlBar: React.FC<ZayaControlBarProps> = ({
  theme,
  activePage,
  pageCount,
  pageMode,
  zoomLevel,
  fullscreen,
  navOpen,
  navTab,
  settingsOpen,
  canPrev,
  canNext,
  onPrev,
  onNext,
  onJumpPage,
  onToggleNavTab,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  onToggleSingleDouble,
  onToggleFullscreen,
  onToggleSettings,
  onDownloadPdf,
  onPrintPdf,
  onTriggerUpload,
}) => {
  const [inputVal, setInputVal] = useState(String(activePage));
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    setInputVal(String(activePage));
  }, [activePage]);

  const submitPage = () => {
    const parsed = parseInt(inputVal, 10);
    if (Number.isFinite(parsed)) {
      onJumpPage(parsed);
    } else {
      setInputVal(String(activePage));
    }
  };

  const btnStyle = (active = false): React.CSSProperties => ({
    backgroundColor: active ? theme.bgAccent : 'transparent',
    border: `1px solid ${active ? theme.textAccent : 'transparent'}`,
    color: active ? theme.textAccent : theme.textSecondary,
  });

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex justify-center px-2">
      <div
        className="pointer-events-auto relative flex items-center gap-1 rounded-t-[14px] px-3 py-2"
        style={{
          backgroundColor: theme.bgPrimary,
          border: `1px solid ${theme.borderPrimary}`,
          borderBottom: 'none',
          boxShadow: '0 -8px 28px rgba(0, 0, 0, 0.3)',
        }}
      >
        <button
          type="button"
          onClick={onPrev}
          disabled={!canPrev}
          aria-label="Previous page"
          title="Previous page (Left Arrow)"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] transition-colors disabled:opacity-35"
          style={btnStyle(false)}
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitPage();
          }}
          className="font-mono-passport flex h-11 items-center gap-1.5 rounded-[10px] px-1.5 text-[13px] font-medium tabular-nums"
          style={{
            border: `1px solid ${theme.borderSecondary}`,
            color: theme.textSecondary,
          }}
        >
          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            aria-label="Current page"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            onBlur={submitPage}
            className="h-8 w-10 rounded-[7px] text-center text-[13px] font-semibold outline-none tabular-nums"
            style={{
              backgroundColor: theme.bgSubtle,
              color: theme.textPrimary,
            }}
          />
          <span className="opacity-60">/</span>
          <span className="pr-1.5 tabular-nums" style={{ color: theme.textPrimary }}>
            {pageCount || 1}
          </span>
        </form>

        <button
          type="button"
          onClick={onNext}
          disabled={!canNext}
          aria-label="Next page"
          title="Next page (Right Arrow)"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] transition-colors disabled:opacity-35"
          style={btnStyle(false)}
        >
          <ChevronRight className="h-4 w-4" />
        </button>

        <div
          aria-hidden="true"
          className="mx-1 h-6 w-px shrink-0"
          style={{ backgroundColor: theme.borderSecondary }}
        />

        <button
          type="button"
          onClick={() => onToggleNavTab('thumbs')}
          aria-label="Toggle thumbnails"
          title="Pages"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] transition-colors"
          style={btnStyle(navOpen && navTab === 'thumbs')}
        >
          <LayoutGrid className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => onToggleNavTab('outline')}
          aria-label="Toggle outline"
          title="Outline"
          className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-[10px] transition-colors sm:flex"
          style={btnStyle(navOpen && navTab === 'outline')}
        >
          <ListTree className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => onToggleNavTab('search')}
          aria-label="Search booklet"
          title="Search (Ctrl+F)"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] transition-colors"
          style={btnStyle(navOpen && navTab === 'search')}
        >
          <Search className="h-4 w-4" />
        </button>

        <div
          aria-hidden="true"
          className="mx-1 hidden h-6 w-px shrink-0 sm:block"
          style={{ backgroundColor: theme.borderSecondary }}
        />

        <button
          type="button"
          onClick={onZoomOut}
          disabled={zoomLevel <= 1.01}
          aria-label="Zoom out"
          title="Zoom out"
          className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-[10px] transition-colors disabled:opacity-35 md:flex"
          style={btnStyle(false)}
        >
          <ZoomOut className="h-4 w-4" />
        </button>

        {zoomLevel > 1.05 && (
          <button
            type="button"
            onClick={onResetZoom}
            title="Reset zoom"
            className="font-mono-passport hidden h-10 shrink-0 items-center rounded-lg px-2 text-[12px] font-medium tabular-nums md:flex"
            style={{
              backgroundColor: theme.bgSubtle,
              color: theme.textAccent,
            }}
          >
            {Math.round(zoomLevel * 100)}%
          </button>
        )}

        <button
          type="button"
          onClick={onZoomIn}
          disabled={zoomLevel >= 3.99}
          aria-label="Zoom in"
          title="Zoom in"
          className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-[10px] transition-colors disabled:opacity-35 md:flex"
          style={btnStyle(false)}
        >
          <ZoomIn className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onToggleSingleDouble}
          aria-label={pageMode === 'single' ? 'Switch to double spread' : 'Switch to single page'}
          title={pageMode === 'single' ? 'Double spread' : 'Single page'}
          className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-[10px] transition-colors sm:flex"
          style={btnStyle(pageMode === 'single')}
        >
          {pageMode === 'single' ? (
            <BookOpen className="h-4 w-4" />
          ) : (
            <Square className="h-4 w-4" />
          )}
        </button>

        <button
          type="button"
          onClick={onToggleFullscreen}
          aria-label="Toggle fullscreen"
          title="Fullscreen (F)"
          className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-[10px] transition-colors sm:flex"
          style={btnStyle(fullscreen)}
        >
          {fullscreen ? (
            <Minimize2 className="h-4 w-4" />
          ) : (
            <Maximize2 className="h-4 w-4" />
          )}
        </button>

        <button
          type="button"
          onClick={onToggleSettings}
          aria-label="Reader settings"
          title="Settings (Ctrl+K)"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] transition-colors"
          style={btnStyle(settingsOpen)}
        >
          <Settings2 className="h-4 w-4" />
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            aria-label="More options"
            aria-expanded={moreOpen}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] transition-colors"
            style={btnStyle(moreOpen)}
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>

          {moreOpen && (
            <div
              role="menu"
              className="absolute right-0 bottom-14 w-52 rounded-xl p-1.5"
              style={{
                backgroundColor: theme.bgPrimary,
                border: `1px solid ${theme.borderPrimary}`,
                boxShadow: '0 14px 36px rgba(0,0,0,0.45)',
              }}
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMoreOpen(false);
                  onDownloadPdf();
                }}
                className="flex min-h-[42px] w-full items-center gap-2.5 rounded-lg px-3 text-left text-[13px] font-medium"
                style={{ color: theme.textPrimary }}
              >
                <Download className="h-4 w-4" style={{ color: theme.textAccent }} />
                <span>Download PDF</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMoreOpen(false);
                  onPrintPdf();
                }}
                className="flex min-h-[42px] w-full items-center gap-2.5 rounded-lg px-3 text-left text-[13px] font-medium"
                style={{ color: theme.textPrimary }}
              >
                <Printer className="h-4 w-4" style={{ color: theme.textSecondary }} />
                <span>Print Pages...</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMoreOpen(false);
                  onTriggerUpload();
                }}
                className="flex min-h-[42px] w-full items-center gap-2.5 rounded-lg px-3 text-left text-[13px] font-medium"
                style={{ color: theme.textPrimary }}
              >
                <FileUp className="h-4 w-4" style={{ color: theme.textSecondary }} />
                <span>Open PDF File...</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
