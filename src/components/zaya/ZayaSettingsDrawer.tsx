import React, { useRef } from 'react';
import {
  BookOpen,
  Download,
  FileUp,
  Palette,
  Printer,
  RotateCcw,
  Sliders,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { HardMode, PageMode } from '../../zaya/layout';
import { ZAYA_THEMES, type ZayaTheme, type ZayaThemeId } from '../../zaya/themes';

export type PanelTabId = 'document' | 'settings';

export const SOUND_OPTIONS = [
  { id: 'turn', label: 'Crisp Paper', url: '/sound/turn.mp3' },
  { id: 'turn2', label: 'Heavy Folio', url: '/sound/turn2.mp3' },
  { id: 'turn3', label: 'Quick Flip', url: '/sound/turn3.mp3' },
];

interface ZayaSettingsDrawerProps {
  open: boolean;
  activeTab: PanelTabId;
  onSelectTab: (tab: PanelTabId) => void;
  onClose: () => void;
  theme: ZayaTheme;
  themeId: ZayaThemeId;
  onSelectTheme: (id: ZayaThemeId) => void;
  docTitle: string;
  pageCount: number;
  isCustomPdf: boolean;
  onDownloadPdf: () => void;
  onPrintPdf: () => void;
  onUploadPdf: (file: File) => void;
  onRestorePassportPdf: () => void;
  pageModePref: PageMode | 'auto';
  onPageModeChange: (mode: PageMode | 'auto') => void;
  hardMode: HardMode;
  onHardModeChange: (hard: HardMode) => void;
  tiltDegrees: number;
  onTiltChange: (deg: number) => void;
  soundEnabled: boolean;
  onToggleSound: (on: boolean) => void;
  soundUrl: string;
  onSoundUrlChange: (url: string) => void;
  textLayerEnabled: boolean;
  onToggleTextLayer: (on: boolean) => void;
}

export const ZayaSettingsDrawer: React.FC<ZayaSettingsDrawerProps> = ({
  open,
  activeTab,
  onSelectTab,
  onClose,
  theme,
  themeId,
  onSelectTheme,
  docTitle,
  pageCount,
  isCustomPdf,
  onDownloadPdf,
  onPrintPdf,
  onUploadPdf,
  onRestorePassportPdf,
  pageModePref,
  onPageModeChange,
  hardMode,
  onHardModeChange,
  tiltDegrees,
  onTiltChange,
  soundEnabled,
  onToggleSound,
  soundUrl,
  onSoundUrlChange,
  textLayerEnabled,
  onToggleTextLayer,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const tabs: Array<{ id: PanelTabId; label: string; icon: React.ReactNode }> = [
    { id: 'document', label: 'Document', icon: <BookOpen className="h-[18px] w-[18px]" /> },
    { id: 'settings', label: 'Settings', icon: <Sliders className="h-[18px] w-[18px]" /> },
  ];

  return (
    <aside
      aria-label="Reader panel"
      className="fixed inset-y-0 right-0 z-30 flex w-full max-w-[368px] flex-col md:flex-row"
      style={{
        backgroundColor: theme.bgPrimary,
        borderLeft: `1px solid ${theme.borderPrimary}`,
        color: theme.textPrimary,
      }}
    >
      <div className="flex min-h-0 flex-1 flex-col">
        <header
          className="flex h-13 shrink-0 items-center justify-between px-4"
          style={{ borderBottom: `1px solid ${theme.borderSecondary}` }}
        >
          <h2 className="text-[15px] font-semibold tracking-tight">
            {activeTab === 'document' ? 'Document' : 'Reader settings'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="flex h-10 w-10 items-center justify-center rounded-lg"
            style={{ color: theme.textSecondary }}
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto p-4 pb-24 md:pb-8">
          {activeTab === 'document' && (
            <div className="flex flex-col gap-6">
              <div>
                <h3
                  className="mb-2 text-[12px] font-semibold tracking-wide"
                  style={{ color: theme.textSecondary }}
                >
                  Open Booklet
                </h3>
                <div
                  className="rounded-xl p-3.5"
                  style={{
                    backgroundColor: theme.bgSubtle,
                    border: `1px solid ${theme.borderSecondary}`,
                  }}
                >
                  <p className="truncate text-[14px] font-semibold">{docTitle}</p>
                  <p
                    className="font-mono-passport mt-1 text-[12px] tabular-nums"
                    style={{ color: theme.textSecondary }}
                  >
                    {pageCount} pages · PDF booklet
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={onDownloadPdf}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg px-4 text-[13px] font-semibold"
                  style={{
                    backgroundColor: theme.textAccent,
                    color: theme.isLight ? '#ffffff' : '#141519',
                  }}
                >
                  <Download className="h-4 w-4" />
                  <span>Download PDF Booklet</span>
                </button>

                <button
                  type="button"
                  onClick={onPrintPdf}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg px-4 text-[13px] font-medium"
                  style={{
                    backgroundColor: theme.bgSubtle,
                    border: `1px solid ${theme.borderPrimary}`,
                    color: theme.textPrimary,
                  }}
                >
                  <Printer className="h-4 w-4" />
                  <span>Print Pages</span>
                </button>
              </div>

              <div style={{ borderTop: `1px solid ${theme.borderSecondary}`, paddingTop: '20px' }}>
                <h3
                  className="mb-2 text-[12px] font-semibold tracking-wide"
                  style={{ color: theme.textSecondary }}
                >
                  Inspect Another PDF
                </h3>
                <p className="mb-3 text-[12.5px] leading-relaxed" style={{ color: theme.textSecondary }}>
                  Open any local PDF file inside Zaya&rsquo;s 3D WebGL page-turner, or switch back to your 2026 Builder Passport PDF.
                </p>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onUploadPdf(file);
                    e.currentTarget.value = '';
                  }}
                />
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg px-4 text-[13px] font-medium"
                    style={{
                      backgroundColor: theme.bgSubtle,
                      border: `1px solid ${theme.borderPrimary}`,
                      color: theme.textPrimary,
                    }}
                  >
                    <FileUp className="h-4 w-4" />
                    <span>Choose PDF File...</span>
                  </button>

                  {isCustomPdf && (
                    <button
                      type="button"
                      onClick={onRestorePassportPdf}
                      className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg px-4 text-[13px] font-medium"
                      style={{
                        backgroundColor: theme.bgAccent,
                        border: `1px solid ${theme.textAccent}`,
                        color: theme.textPrimary,
                      }}
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>Return to 2026 Builder Passport</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="flex flex-col gap-6">
              <div>
                <h3
                  className="mb-2.5 flex items-center gap-1.5 text-[12px] font-semibold tracking-wide"
                  style={{ color: theme.textSecondary }}
                >
                  <Palette className="h-3.5 w-3.5" />
                  <span>Theme</span>
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {ZAYA_THEMES.map((item) => {
                    const selected = item.id === themeId;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onSelectTheme(item.id)}
                        className="flex min-h-[42px] items-center gap-2.5 rounded-lg px-3 text-left text-[12.5px] font-medium transition-colors"
                        style={{
                          backgroundColor: selected ? theme.bgAccent : theme.bgSubtle,
                          border: `1px solid ${selected ? theme.textAccent : theme.borderSecondary}`,
                          color: theme.textPrimary,
                        }}
                      >
                        <span
                          className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/25"
                          style={{ backgroundColor: item.swatch }}
                        />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ borderTop: `1px solid ${theme.borderSecondary}`, paddingTop: '18px' }}>
                <h3
                  className="mb-2 text-[12px] font-semibold tracking-wide"
                  style={{ color: theme.textSecondary }}
                >
                  Spread Layout
                </h3>
                <div
                  className="grid grid-cols-3 gap-1 rounded-lg p-1"
                  style={{ backgroundColor: theme.bgSubtle }}
                >
                  {(['auto', 'double', 'single'] as const).map((mode) => {
                    const active = pageModePref === mode;
                    return (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => onPageModeChange(mode)}
                        className="min-h-[36px] rounded-md text-[12px] font-medium capitalize transition-colors"
                        style={{
                          backgroundColor: active ? theme.bgPrimary : 'transparent',
                          color: active ? theme.textAccent : theme.textSecondary,
                        }}
                      >
                        {mode}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ borderTop: `1px solid ${theme.borderSecondary}`, paddingTop: '18px' }}>
                <h3
                  className="mb-1 text-[12px] font-semibold tracking-wide"
                  style={{ color: theme.textSecondary }}
                >
                  Sheet Stiffness
                </h3>
                <p className="mb-2.5 text-[12px]" style={{ color: theme.textSecondary }}>
                  Hard cover keeps front and back covers stiff while interior pages curl.
                </p>
                <div
                  className="grid grid-cols-3 gap-1 rounded-lg p-1"
                  style={{ backgroundColor: theme.bgSubtle }}
                >
                  {(
                    [
                      { id: 'none', label: 'Soft' },
                      { id: 'cover', label: 'Hard Cover' },
                      { id: 'all', label: 'Board' },
                    ] as const
                  ).map((opt) => {
                    const active = hardMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onHardModeChange(opt.id)}
                        className="min-h-[36px] rounded-md px-1 text-[12px] font-medium transition-colors"
                        style={{
                          backgroundColor: active ? theme.bgPrimary : 'transparent',
                          color: active ? theme.textAccent : theme.textSecondary,
                        }}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ borderTop: `1px solid ${theme.borderSecondary}`, paddingTop: '18px' }}>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="zaya-tilt-slider"
                    className="text-[12px] font-semibold tracking-wide"
                    style={{ color: theme.textSecondary }}
                  >
                    Table Tilt Angle
                  </label>
                  <span
                    className="font-mono-passport text-[12px] tabular-nums"
                    style={{ color: theme.textAccent }}
                  >
                    {Math.round(tiltDegrees)}&deg;
                  </span>
                </div>
                <input
                  id="zaya-tilt-slider"
                  type="range"
                  min={90}
                  max={160}
                  step={1}
                  value={Math.round(tiltDegrees)}
                  onChange={(e) => onTiltChange(Number(e.target.value))}
                  className="w-full accent-current"
                  style={{ color: theme.textAccent }}
                />
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-[11.5px]" style={{ color: theme.textSecondary }}>
                    Hold Shift + drag to tilt
                  </span>
                  {Math.round(tiltDegrees) !== 90 && (
                    <button
                      type="button"
                      onClick={() => onTiltChange(90)}
                      className="text-[12px] font-medium underline"
                      style={{ color: theme.textAccent }}
                    >
                      Stand upright
                    </button>
                  )}
                </div>
              </div>

              <div style={{ borderTop: `1px solid ${theme.borderSecondary}`, paddingTop: '18px' }}>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-[13px] font-medium">
                    {soundEnabled ? (
                      <Volume2 className="h-4 w-4" style={{ color: theme.textAccent }} />
                    ) : (
                      <VolumeX className="h-4 w-4" style={{ color: theme.textSecondary }} />
                    )}
                    <span>Page Turn Audio</span>
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={soundEnabled}
                    onClick={() => onToggleSound(!soundEnabled)}
                    className="relative h-6 w-11 rounded-full transition-colors"
                    style={{
                      backgroundColor: soundEnabled ? theme.textAccent : theme.bgSubtle,
                    }}
                  >
                    <span
                      className="block h-5 w-5 rounded-full bg-white transition-transform"
                      style={{
                        transform: soundEnabled ? 'translateX(22px)' : 'translateX(2px)',
                      }}
                    />
                  </button>
                </div>

                {soundEnabled && (
                  <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                    {SOUND_OPTIONS.map((opt) => {
                      const active = soundUrl === opt.url;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onSoundUrlChange(opt.url)}
                          className="min-h-[36px] rounded-md px-2 text-[11.5px] font-medium"
                          style={{
                            backgroundColor: active ? theme.bgAccent : theme.bgSubtle,
                            border: `1px solid ${active ? theme.textAccent : theme.borderSecondary}`,
                            color: theme.textPrimary,
                          }}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="mt-4 flex items-center justify-between">
                  <span className="text-[13px] font-medium">Selectable Text Layer</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={textLayerEnabled}
                    onClick={() => onToggleTextLayer(!textLayerEnabled)}
                    className="relative h-6 w-11 rounded-full transition-colors"
                    style={{
                      backgroundColor: textLayerEnabled ? theme.textAccent : theme.bgSubtle,
                    }}
                  >
                    <span
                      className="block h-5 w-5 rounded-full bg-white transition-transform"
                      style={{
                        transform: textLayerEnabled ? 'translateX(22px)' : 'translateX(2px)',
                      }}
                    />
                  </button>
                </div>
              </div>

              <div style={{ borderTop: `1px solid ${theme.borderSecondary}`, paddingTop: '18px' }}>
                <h3
                  className="mb-2.5 text-[12px] font-semibold tracking-wide"
                  style={{ color: theme.textSecondary }}
                >
                  Shortcuts
                </h3>
                <dl className="flex flex-col gap-2 text-[12.5px]">
                  {[
                    { label: 'Turn page', keys: '←  →' },
                    { label: 'Search booklet', keys: 'Ctrl + F' },
                    { label: 'Settings drawer', keys: 'Ctrl + K' },
                    { label: 'Fullscreen', keys: 'F' },
                    { label: 'Close drawer', keys: 'Esc' },
                  ].map((item) => (
                    <div key={item.label} className="flex items-center justify-between">
                      <dt style={{ color: theme.textSecondary }}>{item.label}</dt>
                      <dd
                        className="font-mono-passport rounded px-2 py-0.5 text-[11px]"
                        style={{
                          backgroundColor: theme.bgSubtle,
                          border: `1px solid ${theme.borderSecondary}`,
                        }}
                      >
                        {item.keys}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 68px outer rail on tablet/desktop */}
      <div
        role="tablist"
        aria-label="Panel sections"
        className="flex h-14 w-full shrink-0 flex-row items-center justify-around md:h-full md:w-[68px] md:flex-col md:justify-start md:gap-1 md:pt-3"
        style={{
          backgroundColor: theme.bgSurface,
          borderTop: `1px solid ${theme.borderSecondary}`,
          borderLeft: `1px solid ${theme.borderSecondary}`,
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
              className="relative flex h-12 min-w-[68px] flex-col items-center justify-center gap-1 rounded-lg px-2 transition-colors md:h-[54px] md:w-[56px]"
              style={{
                backgroundColor: isSelected ? theme.bgAccent : 'transparent',
                color: isSelected ? theme.textPrimary : theme.textSecondary,
              }}
            >
              {isSelected && (
                <span
                  aria-hidden="true"
                  className="hidden md:block absolute inset-y-2 right-0 w-[3px] rounded-l"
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
    </aside>
  );
};
