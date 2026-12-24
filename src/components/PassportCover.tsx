import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { PASSPORT_HOLDER } from '../data/passportData';
import { ClosingGiftDotMatrix, DotMatrixEmblem } from './PassportEmblems';

interface PassportCoverProps {
  onOpen: () => void;
  onJumpToSpread: (spread: number) => void;
}

export const PassportCover: React.FC<PassportCoverProps> = ({
  onOpen,
  onJumpToSpread,
}) => {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [hovering, setHovering] = useState(false);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: -py * 5, y: px * 6 });
  };

  return (
    <div className="flex flex-col items-center justify-center py-4">
      <div
        className="book-stage relative"
        onMouseMove={handleMouseMove}
        onMouseEnter={() => setHovering(true)}
        onMouseLeave={() => {
          setHovering(false);
          setTilt({ x: 0, y: 0 });
        }}
      >
        {/* Top tucked "Greetings from" postcard */}
        <button
          type="button"
          onClick={() => onJumpToSpread(5)}
          title="Open Greetings from Chennai (Spread 05)"
          style={{
            transform: `rotate(-3deg) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
          }}
          className="absolute -top-7 left-9 z-0 w-32 rounded-t-[4px] border border-white/30 bg-gradient-to-b from-[#6C4B4E] to-[#C87D64] px-3 py-2 text-left shadow-lg transition-transform duration-200 hover:-translate-y-1.5"
        >
          <span className="font-serif-passport block text-[11px] font-medium text-[#F7EFE8]">
            Greetings from
          </span>
        </button>

        {/* Right top die-cut sticker peeking out */}
        <button
          type="button"
          onClick={() => onJumpToSpread(4)}
          title="Open Tools & Postage Stamps (Spread 04)"
          style={{
            transform: `rotate(4deg) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
          }}
          className="absolute top-36 -right-6 z-0 rounded-[4px] border border-white/35 bg-[#E6DDD0] px-2.5 py-4 text-center shadow-lg transition-transform duration-200 hover:translate-x-1.5"
        >
          <span className="font-mono-passport block text-[9px] font-semibold tracking-widest text-[#1F242D]">
            MV3
          </span>
        </button>

        {/* Right bottom HELLO sticker peeking out */}
        <button
          type="button"
          onClick={() => onJumpToSpread(1)}
          title="Open Identity & Year Stamped (Spread 01)"
          style={{
            transform: `rotate(-7deg) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
          }}
          className="absolute right-[-26px] bottom-20 z-0 w-24 rounded-[6px] border-2 border-[#F5F2EB] bg-[#EA5D5B] p-1.5 text-center shadow-xl transition-transform duration-200 hover:translate-x-1.5"
        >
          <span className="font-display-passport block text-[8px] tracking-widest text-white">
            HELLO
          </span>
          <span className="mt-0.5 block rounded-[2px] bg-[#F7F5EF] py-1.5 font-mono-passport text-[8px] font-semibold text-[#181A1F]">
            VARUN
          </span>
        </button>

        {/* Bottom ADMIT ONE barcode stub */}
        <button
          type="button"
          onClick={() => onJumpToSpread(6)}
          title="Open Out in the World (Spread 06)"
          style={{
            transform: `rotate(1deg) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
          }}
          className="absolute -bottom-8 left-1/2 z-0 w-36 -translate-x-1/2 rounded-b-[4px] border border-[#D4AF37]/45 bg-[#ECEAE4] px-3 py-2 text-center shadow-xl transition-transform duration-200 hover:translate-y-1.5"
        >
          <span className="font-mono-passport block text-[7.5px] tracking-wider text-[#26282E]">
            08 SHIPPED · GKVARUN
          </span>
          <div className="mt-1 flex h-3.5 items-stretch justify-center gap-[2px]">
            {[2, 1, 3, 1, 2, 2, 1, 3, 1, 2, 1, 2, 3, 1, 2].map((w, idx) => (
              <span key={idx} className="bg-[#181A1F]" style={{ width: `${w}px` }} />
            ))}
          </div>
        </button>

        {/* Multi-page paper block edge */}
        <div
          aria-hidden="true"
          className="absolute inset-y-[6px] -right-[6px] left-3 rounded-r-[20px] border-r border-white/15 bg-gradient-to-r from-[#2A2D35] via-[#3A3E48] to-[#26282E] shadow-2xl transition-transform duration-300"
          style={{
            transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg) translateZ(-8px)`,
          }}
        />

        {/* Pure Dark-Mode Pebbled Leather Cover (matching video 00:00–00:13) */}
        <div
          role="button"
          tabIndex={0}
          onClick={onOpen}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onOpen();
            }
          }}
          aria-label="Open 2026 Builder Passport"
          style={{
            transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
          }}
          className="group relative z-10 h-[505px] w-[345px] cursor-pointer overflow-hidden rounded-l-[6px] rounded-r-[22px] border border-white/12 bg-[#14171E] shadow-[0_32px_70px_-14px_rgba(0,0,0,0.92),0_0_0_1px_rgba(255,255,255,0.06)] transition-transform duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8FA8FF] sm:h-[555px] sm:w-[390px]"
        >
          <img
            src="/src/assets/images/passport_leather_cover_1797063350278.jpg"
            alt="Dark pebbled leather passport cover"
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-90 mix-blend-lighten transition-transform duration-500 group-hover:scale-[1.015]"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#1C2438]/32 via-transparent to-black/72"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-300"
            style={{
              opacity: hovering ? 0.25 : 0.1,
              background:
                'radial-gradient(circle at 30% 24%, rgba(215, 226, 255, 0.24) 0%, transparent 56%)',
            }}
          />

          {/* Spine groove */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-black/75 via-black/30 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-6 w-[2px] bg-black/75 shadow-[1px_0_0_rgba(255,255,255,0.07)]"
          />

          <div className="relative z-10 flex h-full flex-col items-center justify-between px-8 py-9 pl-11 text-center">
            <div className="flex w-full items-start justify-between gap-2">
              <span className="font-mono-passport text-[10px] font-medium tracking-[0.16em] text-[#CFD5E2]/85">
                GKVARUN
              </span>
              <h1 className="font-display-passport silver-foil-text text-[2.2rem] leading-[0.94] font-bold tracking-[0.03em] sm:text-[2.45rem]">
                BUILDER
                <br />
                PASSPORT
              </h1>
              <span className="font-mono-passport text-[10px] font-medium tracking-[0.14em] text-[#CFD5E2]/85">
                2026
              </span>
            </div>

            <div className="my-auto flex flex-col items-center">
              <DotMatrixEmblem className="h-44 w-44 drop-shadow-[0_4px_14px_rgba(0,0,0,0.8)] transition-transform duration-300 group-hover:scale-[1.03] sm:h-48 sm:w-48" />
            </div>

            <p className="font-mono-passport text-[11px] font-medium tracking-[0.2em] text-[#E4E8F2]">
              {PASSPORT_HOLDER.fullName.toUpperCase()}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Closing Back-Cover + "What Will You Build Next?" Card (matching video 01:06-01:09)
 */
export const PassportBackEnding: React.FC<{
  onReopen: () => void;
  onBackToLastSpread: () => void;
  onJumpToSpread?: (spread: number) => void;
}> = ({ onReopen, onBackToLastSpread, onJumpToSpread }) => (
  <div className="flex flex-col items-center justify-center py-4">
    <div className="flex flex-col items-center gap-6 md:flex-row md:items-center md:gap-8">
      {/* Left: Closed Dark Pebbled Leather Back Cover (clickable to step back into Spread 07) */}
      <div className="relative">
        {/* Top flipped Page 10 postcard backing peeking out */}
        <button
          type="button"
          onClick={() => (onJumpToSpread ? onJumpToSpread(5) : onBackToLastSpread())}
          title="Flip back to Page 10 · Chennai Postcard (Spread 05)"
          style={{ transform: 'rotate(3deg)' }}
          className="absolute -top-6 left-14 z-0 w-36 rounded-t-[5px] border border-black/15 bg-[#E8E2D5] px-2.5 pt-1.5 pb-4 text-left text-[#4A4E57] shadow-md transition-colors duration-150 hover:bg-[#F3EFE6]"
        >
          <span className="font-mono-passport block text-[7px] tracking-widest uppercase">
            POSTCARD · P.10
          </span>
        </button>

        {/* Bottom flipped Page 12 ticket backing peeking out */}
        <button
          type="button"
          onClick={() => (onJumpToSpread ? onJumpToSpread(6) : onBackToLastSpread())}
          title="Flip back to Page 12 · ADMIT ONE Ticket (Spread 06)"
          style={{ transform: 'rotate(-1deg)' }}
          className="absolute -bottom-6 left-16 z-0 w-40 rounded-b-[4px] border border-[#D4AF37]/45 bg-[#EAE7DF] px-3 pt-4 pb-1.5 text-center text-[#464A52] shadow-md transition-colors duration-150 hover:bg-[#F5F2EB]"
        >
          <span className="font-mono-passport block text-[7px] tracking-widest">
            TICKET REVERSE · P.12
          </span>
        </button>

        <div
          role="button"
          tabIndex={0}
          onClick={onBackToLastSpread}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onBackToLastSpread();
            }
          }}
          title="Flip back to Spread 07"
          className="group relative z-10 h-[495px] w-[340px] cursor-pointer overflow-hidden rounded-l-[22px] rounded-r-[6px] border border-white/12 bg-[#14171E] shadow-[0_32px_70px_-14px_rgba(0,0,0,0.92)] transition-transform duration-200 hover:-translate-x-0.5 sm:h-[530px] sm:w-[372px]"
        >
          <img
            src="/src/assets/images/passport_leather_cover_1797063350278.jpg"
            alt="Closed dark leather back cover"
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-85"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#1C2438]/40 via-[#0E1117]/25 to-black/75"
          />
          {/* Right-side spine crease */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-black/75 via-black/30 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-6 w-[2px] bg-black/75"
          />

          <div className="relative z-10 flex h-full flex-col items-center justify-between px-8 py-9 pr-11 text-center">
            <div />
            <DotMatrixEmblem debossed className="h-24 w-24 opacity-85" />
            <p className="font-mono-passport text-[9.5px] tracking-[0.2em] text-[#CFD5E2]/70">
              GKVARUN BUILDER PASSPORT
            </p>
          </div>
        </div>
      </div>

      {/* Right: "What Will You Build Next?" Cream Card matching video 01:06-01:09 */}
      <div className="relative flex h-[495px] w-[340px] flex-col justify-between rounded-[6px] bg-gradient-to-b from-[#EDEBE5] to-[#DFDDD5] p-6 text-[#181A1F] shadow-[0_30px_65px_-14px_rgba(0,0,0,0.85)] sm:h-[530px] sm:w-[372px]">
        <div className="flex items-start justify-between">
          <h2 className="font-serif-passport text-2xl leading-[1.1] font-medium text-[#181A1F]">
            What Will You
            <br />
            Build Next?
          </h2>
          <div className="text-right font-mono-passport text-xs leading-tight text-[#3E424A]">
            <p>GitHub</p>
            <p>2027</p>
          </div>
        </div>

        <div className="my-auto flex items-center justify-center py-4">
          <ClosingGiftDotMatrix className="h-40 w-52" />
        </div>

        <div className="space-y-3">
          <div className="border-t border-black/15 pt-3">
            <p className="font-mono-passport text-[10px] text-[#555963]">
              Continue building · 8 public repositories
            </p>
            <p className="font-serif-passport mt-1 text-lg font-medium text-[#181A1F]">
              Explore “Kanso” & GitHub
            </p>
          </div>

          <a
            href={PASSPORT_HOLDER.githubUrl}
            target="_blank"
            rel="noreferrer"
            className="flex w-full items-center justify-between rounded-[3px] bg-[#111215] px-4 py-3 text-xs font-medium text-[#F3F1EC] transition-colors hover:bg-[#3848E5]"
          >
            <span>Visit github.com/gkvarun</span>
            <ArrowRight className="h-4 w-4" />
          </a>

          <button
            type="button"
            onClick={onReopen}
            className="w-full text-center font-mono-passport text-[11px] text-[#4A4E57] hover:text-[#181A1F]"
          >
            ← Reopen from Cover
          </button>
        </div>
      </div>
    </div>
  </div>
);
