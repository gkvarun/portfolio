import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eraser,
  Flashlight,
  Stamp,
} from 'lucide-react';
import {
  INK_PIGMENTS,
  InkColorId,
  STAMP_DEFINITIONS,
} from '../data/passportData';

interface DeskToolbarProps {
  bookView: 'cover' | 'open' | 'back';
  currentSpread: number; // 1..7
  onSpreadChange: (spread: number) => void;
  onSetView: (view: 'cover' | 'open' | 'back') => void;
  uvActive: boolean;
  onToggleUv: () => void;
  stampMode: boolean;
  onToggleStampMode: () => void;
  selectedStampId: string;
  onSelectStampId: (id: string) => void;
  selectedInk: InkColorId;
  onSelectInk: (ink: InkColorId) => void;
  collectedCount: number;
  customStampCount: number;
  onClearCustomStamps: () => void;
}

const SPREAD_NUMS = [1, 2, 3, 4, 5, 6, 7];

export const DeskToolbar: React.FC<DeskToolbarProps> = ({
  bookView,
  currentSpread,
  onSpreadChange,
  onSetView,
  uvActive,
  onToggleUv,
  stampMode,
  onToggleStampMode,
  selectedStampId,
  onSelectStampId,
  selectedInk,
  onSelectInk,
  collectedCount,
  customStampCount,
  onClearCustomStamps,
}) => {
  const isOpen = bookView === 'open';

  const handleStepPrev = () => {
    if (bookView === 'back') {
      onSetView('open');
      onSpreadChange(7);
    } else if (bookView === 'open' && currentSpread > 1) {
      onSpreadChange(currentSpread - 1);
    } else if (bookView === 'open' && currentSpread === 1) {
      onSetView('cover');
    }
  };

  const handleStepNext = () => {
    if (bookView === 'cover') {
      onSetView('open');
      onSpreadChange(1);
    } else if (bookView === 'open' && currentSpread < 7) {
      onSpreadChange(currentSpread + 1);
    } else if (bookView === 'open' && currentSpread === 7) {
      onSetView('back');
    }
  };

  return (
    <div className="pointer-events-auto relative z-30 mx-auto mt-auto flex w-full max-w-[860px] flex-col items-center gap-2.5 pb-2">
      {/* Rubber Stamp & Ink Pad Selector when Stamp Mode is Active */}
      {isOpen && stampMode && (
        <div className="flex w-full flex-wrap items-center justify-between gap-3 rounded-[10px] border border-white/25 bg-[#0F2A1C]/96 px-4 py-2.5 shadow-2xl">
          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="stamp-select" className="font-mono-passport text-[11px] text-[#DCE8E0]">
              Seal:
            </label>
            <select
              id="stamp-select"
              value={selectedStampId}
              onChange={(e) => onSelectStampId(e.target.value)}
              className="font-mono-passport rounded-[5px] border border-white/20 bg-[#0A1E13] px-2.5 py-1 text-xs text-[#F3F1EC] focus:border-[#7FE0BE] focus:outline-none"
            >
              {STAMP_DEFINITIONS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.portCode} — {s.title}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1.5 pl-1">
              {INK_PIGMENTS.map((pigment) => {
                const active = selectedInk === pigment.id;
                return (
                  <button
                    key={pigment.id}
                    type="button"
                    onClick={() => onSelectInk(pigment.id)}
                    aria-label={`Select ${pigment.label} ink`}
                    title={pigment.label}
                    className={`h-5 w-5 rounded-full border transition-transform ${
                      active
                        ? 'scale-110 border-white ring-2 ring-[#7FE0BE]/70'
                        : 'border-white/30 opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: pigment.hex }}
                  />
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="font-mono-passport text-[11px] text-[#B7CEC0]">
              Click any page to stamp
            </span>
            {customStampCount > 0 && (
              <button
                type="button"
                onClick={onClearCustomStamps}
                className="inline-flex items-center gap-1 font-mono-passport text-[11px] text-[#FF9B9B] hover:underline"
              >
                <Eraser className="h-3 w-3" />
                <span>Clear ({customStampCount})</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Discreet Floating Desk Dock */}
      <div className="inline-flex flex-wrap items-center justify-center gap-1 rounded-full border border-white/25 bg-[#0E281B]/95 px-3 py-1.5 shadow-2xl">
        <button
          type="button"
          onClick={() => onSetView('cover')}
          className={`rounded-full px-2.5 py-1 font-mono-passport text-[11px] font-medium whitespace-nowrap transition-colors ${
            bookView === 'cover'
              ? 'bg-[#F3F1EC] text-[#141A18]'
              : 'text-[#D6E6DC] hover:bg-white/10 hover:text-white'
          }`}
        >
          Cover
        </button>

        <span aria-hidden="true" className="h-3.5 w-[1px] bg-white/18" />

        <button
          type="button"
          disabled={bookView === 'cover'}
          onClick={handleStepPrev}
          aria-label="Previous spread"
          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#D6E6DC] transition-colors hover:bg-white/10 hover:text-white disabled:opacity-30"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>

        <div className="flex items-center gap-0.5">
          {SPREAD_NUMS.map((num) => {
            const active = isOpen && currentSpread === num;
            return (
              <button
                key={num}
                type="button"
                onClick={() => {
                  onSetView('open');
                  onSpreadChange(num);
                }}
                className={`h-7 min-w-[26px] rounded-full px-1.5 font-mono-passport text-[11px] font-medium transition-colors ${
                  active
                    ? 'bg-[#F3F1EC] text-[#141A18]'
                    : 'text-[#C6DACD] hover:bg-white/10 hover:text-white'
                }`}
              >
                0{num}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={bookView === 'back'}
          onClick={handleStepNext}
          aria-label="Next spread"
          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#D6E6DC] transition-colors hover:bg-white/10 hover:text-white disabled:opacity-30"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={() => onSetView('back')}
          className={`rounded-full px-2.5 py-1 font-mono-passport text-[11px] font-medium whitespace-nowrap transition-colors ${
            bookView === 'back'
              ? 'bg-[#F3F1EC] text-[#141A18]'
              : 'text-[#D6E6DC] hover:bg-white/10 hover:text-white'
          }`}
        >
          End
        </button>

        {isOpen && (
          <>
            <span aria-hidden="true" className="h-3.5 w-[1px] bg-white/18" />

            <button
              type="button"
              onClick={onToggleUv}
              aria-pressed={uvActive}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono-passport text-[11px] whitespace-nowrap transition-colors ${
                uvActive
                  ? 'bg-sky-500/30 text-sky-100'
                  : 'text-[#D6E6DC] hover:bg-white/10 hover:text-white'
              }`}
            >
              <Flashlight className="h-3 w-3" />
              <span>UV</span>
            </button>

            <button
              type="button"
              onClick={onToggleStampMode}
              aria-pressed={stampMode}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono-passport text-[11px] whitespace-nowrap transition-colors ${
                stampMode
                  ? 'bg-[#80E3C0] font-semibold text-[#10201A]'
                  : 'text-[#D6E6DC] hover:bg-white/10 hover:text-white'
              }`}
            >
              <Stamp className="h-3 w-3" />
              <span>Stamp ({collectedCount}/{STAMP_DEFINITIONS.length})</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
};
