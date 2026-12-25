import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { PASSPORT_HOLDER } from '../data/passportData';
import { DotMatrixEmblem } from './PassportEmblems';
import {
  Page01HolderBio,
  Page02YearStamped,
  Page03CoralCount,
  Page04CoralBreakdown,
  Page05PaperPulse,
  Page06FlappyRL,
  Page07SystemsAmber,
  Page08SkillStamps,
  Page09CobaltStudio,
  Page10ChennaiPostcard,
  Page11MintShipped,
  Page12AdmitOneDark,
  Page13ExitNumbers,
  Page14ShipIt2027,
  PageRenderContext,
} from './PassportPages';

interface PassportBookProps {
  bookView: 'cover' | 'open';
  currentSpread: number; // 1..7
  onOpenFromCover: (targetSpread?: number) => void;
  onSpreadChange: (nextSpread: number) => void;
  onFinishToBack: () => void;
  onCloseToFront: () => void;
  ctx: PageRenderContext;
}

const FOLD_OUT_MONTHS = [
  { m: 'JAN', bars: [] },
  { m: 'FEB', bars: [] },
  { m: 'MAR', bars: [] },
  { m: 'APR', bars: [] },
  { m: 'MAY', bars: [4] },
  { m: 'JUN', bars: [] },
  { m: 'JUL', bars: [] },
  { m: 'AUG', bars: [11] },
  { m: 'SEP', bars: [2, 8, 13] },
  { m: 'OCT', bars: [6] },
  { m: 'NOV', bars: [] },
  { m: 'DEC', bars: [3, 7, 12] },
];

export const PassportBook: React.FC<PassportBookProps> = ({
  bookView,
  currentSpread,
  onOpenFromCover,
  onSpreadChange,
  onFinishToBack,
  onCloseToFront,
  ctx,
}) => {
  const [displayedView, setDisplayedView] = useState<'cover' | 'open'>(bookView);
  const [displayedSpread, setDisplayedSpread] = useState(currentSpread);
  const [wallOpen, setWallOpen] = useState(false);

  // 3D Cover hinge animation state
  const [coverAnim, setCoverAnim] = useState<{
    mode: 'opening' | 'closing';
    phase: 'start' | 'turning';
    spread: number;
  } | null>(null);

  // 3D Interior page-turn animation state
  const [flipState, setFlipState] = useState<{
    direction: 'next' | 'prev';
    fromSpread: number;
    toSpread: number;
    phase: 'start' | 'turning';
  } | null>(null);

  const [mobilePage, setMobilePage] = useState(1);
  const coverTimerRef = useRef<number | null>(null);
  const flipTimerRef = useRef<number | null>(null);
  const prevBookViewRef = useRef<'cover' | 'open'>(bookView);
  const latestCurrentSpreadRef = useRef(currentSpread);
  const latestDisplayedSpreadRef = useRef(displayedSpread);

  latestCurrentSpreadRef.current = currentSpread;
  latestDisplayedSpreadRef.current = displayedSpread;

  useEffect(() => {
    setMobilePage((currentSpread - 1) * 2 + 1);
    if (currentSpread !== 2) {
      setWallOpen(false);
    }
  }, [currentSpread]);

  // Handle Front Cover Hinge Open / Close transitions cleanly without canceling rAF on spread updates
  useEffect(() => {
    if (bookView === prevBookViewRef.current) return;
    prevBookViewRef.current = bookView;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (coverTimerRef.current) {
      window.clearTimeout(coverTimerRef.current);
      coverTimerRef.current = null;
    }
    if (flipTimerRef.current) {
      window.clearTimeout(flipTimerRef.current);
      flipTimerRef.current = null;
    }
    setFlipState(null);

    if (prefersReduced) {
      setDisplayedView(bookView);
      setDisplayedSpread(bookView === 'open' ? latestCurrentSpreadRef.current : 1);
      setCoverAnim(null);
      return;
    }

    if (bookView === 'open') {
      const targetSpread = latestCurrentSpreadRef.current;
      setDisplayedSpread(targetSpread);
      setCoverAnim({ mode: 'opening', phase: 'start', spread: targetSpread });

      let raf2 = 0;
      const raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(() => {
          setCoverAnim((prev) => (prev ? { ...prev, phase: 'turning' } : null));
        });
      });

      coverTimerRef.current = window.setTimeout(() => {
        setDisplayedView('open');
        setCoverAnim(null);
        coverTimerRef.current = null;
      }, 620);

      return () => {
        window.cancelAnimationFrame(raf1);
        window.cancelAnimationFrame(raf2);
      };
    } else {
      const closingFromSpread = latestDisplayedSpreadRef.current;
      setCoverAnim({ mode: 'closing', phase: 'start', spread: closingFromSpread });

      let raf2 = 0;
      const raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(() => {
          setCoverAnim((prev) => (prev ? { ...prev, phase: 'turning' } : null));
        });
      });

      coverTimerRef.current = window.setTimeout(() => {
        setDisplayedView('cover');
        setDisplayedSpread(1);
        setCoverAnim(null);
        coverTimerRef.current = null;
      }, 620);

      return () => {
        window.cancelAnimationFrame(raf1);
        window.cancelAnimationFrame(raf2);
      };
    }
  }, [bookView]);

  // Handle interior Spread 1..7 flips cleanly without interrupting active timers
  useEffect(() => {
    if (bookView !== 'open' || coverAnim) {
      return;
    }
    const from = latestDisplayedSpreadRef.current;
    const to = currentSpread;
    if (to === from) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setDisplayedSpread(to);
      setFlipState(null);
      return;
    }

    const direction = to > from ? 'next' : 'prev';

    if (flipTimerRef.current) {
      window.clearTimeout(flipTimerRef.current);
      flipTimerRef.current = null;
    }

    setFlipState({
      direction,
      fromSpread: from,
      toSpread: to,
      phase: 'start',
    });

    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        setFlipState((prev) => (prev ? { ...prev, phase: 'turning' } : null));
      });
    });

    flipTimerRef.current = window.setTimeout(() => {
      setDisplayedSpread(to);
      setFlipState(null);
      flipTimerRef.current = null;
    }, 500);

    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
    };
  }, [currentSpread, bookView, coverAnim]);

  useEffect(() => {
    return () => {
      if (coverTimerRef.current) window.clearTimeout(coverTimerRef.current);
      if (flipTimerRef.current) window.clearTimeout(flipTimerRef.current);
    };
  }, []);

  const renderPageByIndex = (pageIndex: number): React.ReactNode => {
    const p = ctx.projects;
    switch (pageIndex) {
      case 1:
        return <Page01HolderBio ctx={ctx} />;
      case 2:
        return <Page02YearStamped ctx={ctx} />;
      case 3:
        return <Page03CoralCount ctx={ctx} />;
      case 4:
        return <Page04CoralBreakdown ctx={ctx} />;
      case 5:
        return <Page05PaperPulse project={p[0]} ctx={ctx} />;
      case 6:
        return <Page06FlappyRL project={p[1]} ctx={ctx} />;
      case 7:
        return <Page07SystemsAmber jsProject={p[2]} appHideProject={p[3]} ctx={ctx} />;
      case 8:
        return <Page08SkillStamps paperSelectProject={p[4]} ctx={ctx} />;
      case 9:
        return <Page09CobaltStudio featuredProject={p[5]} ctx={ctx} />;
      case 10:
        return <Page10ChennaiPostcard portfolioProj={p[5]} ctx={ctx} />;
      case 11:
        return <Page11MintShipped ctx={ctx} />;
      case 12:
        return <Page12AdmitOneDark ctx={ctx} />;
      case 13:
        return <Page13ExitNumbers ctx={ctx} />;
      case 14:
      default:
        return <Page14ShipIt2027 featuredProj={p[5] ?? p[0]} ctx={ctx} />;
    }
  };

  const getSpreadPages = (spread: number): [number, number] => {
    const clamped = Math.max(1, Math.min(7, spread));
    return [clamped * 2 - 1, clamped * 2];
  };

  const isClosedResting = displayedView === 'cover' && !coverAnim;
  const isCenteredClosed =
    isClosedResting ||
    (coverAnim?.mode === 'opening' && coverAnim.phase === 'start') ||
    (coverAnim?.mode === 'closing' && coverAnim.phase === 'turning');

  const activeSpreadForRender = coverAnim
    ? coverAnim.spread
    : isClosedResting
      ? 1
      : displayedSpread;

  const [baseLeftIdx, baseRightIdx] = flipState
    ? flipState.direction === 'next'
      ? [getSpreadPages(flipState.fromSpread)[0], getSpreadPages(flipState.toSpread)[1]]
      : [getSpreadPages(flipState.toSpread)[0], getSpreadPages(flipState.fromSpread)[1]]
    : getSpreadPages(activeSpreadForRender);

  const flipFrontIdx = flipState
    ? flipState.direction === 'next'
      ? getSpreadPages(flipState.fromSpread)[1]
      : getSpreadPages(flipState.fromSpread)[0]
    : null;

  const flipBackIdx = flipState
    ? flipState.direction === 'next'
      ? getSpreadPages(flipState.toSpread)[0]
      : getSpreadPages(flipState.toSpread)[1]
    : null;

  const handleTurnForward = () => {
    if (ctx.stampMode || coverAnim) return;
    if (currentSpread < 7) {
      onSpreadChange(currentSpread + 1);
    } else {
      onFinishToBack();
    }
  };

  const handleTurnBackward = () => {
    if (ctx.stampMode || coverAnim) return;
    if (currentSpread > 1) {
      onSpreadChange(currentSpread - 1);
    } else {
      onCloseToFront();
    }
  };

  // Cover Leaf 3D rotation angle
  const coverLeafTransform = (() => {
    if (coverAnim?.mode === 'opening') {
      return coverAnim.phase === 'start' ? 'rotateY(0deg)' : 'rotateY(-180deg)';
    }
    if (coverAnim?.mode === 'closing') {
      return coverAnim.phase === 'start' ? 'rotateY(-180deg)' : 'rotateY(0deg)';
    }
    if (isClosedResting) {
      return 'rotateY(0deg)';
    }
    return 'rotateY(-180deg)';
  })();

  const showCoverLeaf = isClosedResting || Boolean(coverAnim);

  const visibleRightSpread = Math.ceil(baseRightIdx / 2);
  const visibleLeftSpread = Math.ceil(baseLeftIdx / 2);
  const mountedPageSet = new Set<number>([
    ...(showCoverLeaf ? [baseRightIdx] : [baseLeftIdx, baseRightIdx]),
    ...(flipFrontIdx ? [flipFrontIdx] : []),
    ...(flipBackIdx ? [flipBackIdx] : []),
    ...(coverAnim ? [getSpreadPages(activeSpreadForRender)[0]] : []),
  ]);

  const navigateOrOpenSpread = (targetSpread: number) => {
    if (isClosedResting) {
      onOpenFromCover(targetSpread);
    } else if (!coverAnim) {
      onSpreadChange(targetSpread);
    }
  };

  // Reusable Pebbled Leather Front Cover Face
  const renderFrontLeatherFace = (interactive: boolean) => (
    <div
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      onClick={interactive ? () => onOpenFromCover(1) : undefined}
      onKeyDown={
        interactive
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onOpenFromCover(1);
              }
            }
          : undefined
      }
      aria-label={interactive ? 'Open 2026 Builder Passport' : undefined}
      className={`relative h-full w-full overflow-hidden rounded-l-[6px] rounded-r-[22px] border border-white/12 bg-[#14171E] shadow-[0_30px_64px_-14px_rgba(0,0,0,0.88),0_0_0_1px_rgba(255,255,255,0.06)] ${
        interactive ? 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8FA8FF]' : ''
      }`}
    >
      <img
        src="/src/assets/images/passport_leather_cover_1797063350278.jpg"
        alt="Dark pebbled leather passport cover"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-85"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#1C2438]/40 via-[#0E1117]/25 to-black/72"
      />

      {/* Sculpted cylindrical leather spine roll & pressed hinge groove */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-10"
        style={{
          background:
            'linear-gradient(90deg, rgba(8,10,14,0.85) 0px, rgba(255,255,255,0.09) 7px, rgba(16,20,28,0.55) 17px, rgba(255,255,255,0.07) 21px, rgba(0,0,0,0.85) 24px, rgba(0,0,0,0.28) 28px, transparent 38px)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-4 left-[23px] w-[1px] border-l border-dashed border-white/10"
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
          <DotMatrixEmblem className="h-44 w-44 drop-shadow-[0_4px_12px_rgba(0,0,0,0.75)] sm:h-48 sm:w-48" />
        </div>

        <p className="font-mono-passport text-[11px] font-medium tracking-[0.2em] text-[#E4E8F2]">
          {PASSPORT_HOLDER.fullName.toUpperCase()}
        </p>
      </div>
    </div>
  );

  return (
    <div className="w-full">
      {/* DESKTOP & TABLET: Unified 3D Cover-Hinge + Open Two-Page Spread */}
      <div className="hidden md:flex md:justify-center">
        <div
          className={`book-stage relative w-[820px] will-change-transform transition-transform duration-[620ms] ease-[cubic-bezier(0.22,1,0.36,1)] lg:w-[860px] ${
            isCenteredClosed
              ? '-translate-x-1/4'
              : currentSpread === 2 && wallOpen && !coverAnim
                ? '-translate-x-20'
                : 'translate-x-0'
          }`}
        >
          {/* RIGHT-STACK PEEKING TABS: rendered ONLY when owning page is buried beneath the visible right page (Spread > visibleRightSpread) */}
          {!mountedPageSet.has(10) && visibleRightSpread < 5 && (
            <button
              type="button"
              onClick={() => navigateOrOpenSpread(5)}
              title="Page 10 · Greetings from CHENNAI Postcard (Spread 05)"
              style={{ transform: 'rotate(-3deg)' }}
              className="absolute -top-6 right-[66px] z-[4] w-36 overflow-hidden rounded-t-[5px] border border-white/40 bg-gradient-to-b from-[#553D4D] to-[#A95F5E] px-2.5 pt-2 pb-4 text-left text-white shadow-lg transition-all duration-150 hover:brightness-110"
            >
              <span className="font-serif-passport block text-[10.5px] italic text-[#F8EFE7]">
                Greetings from
              </span>
            </button>
          )}

          {!mountedPageSet.has(8) && visibleRightSpread < 4 && (
            <button
              type="button"
              onClick={() => navigateOrOpenSpread(4)}
              title="Page 08 · CHROME MV3 Extension Sticker (Spread 04)"
              style={{ transform: 'rotate(5deg)' }}
              className="absolute top-[122px] -right-8 z-[4] w-20 rounded-r-[8px] border-2 border-[#181A1F] bg-[#F5F2EB] py-2 pr-2 pl-4 text-right shadow-lg transition-colors duration-150 hover:bg-white"
            >
              <span className="font-mono-passport block text-[7px] font-semibold tracking-wider text-[#3848E5]">
                MV3
              </span>
              <span className="font-display-passport block text-xs leading-tight font-extrabold text-[#181A1F]">
                PDF
              </span>
            </button>
          )}

          {!mountedPageSet.has(2) && visibleRightSpread < 1 && (
            <button
              type="button"
              onClick={() => navigateOrOpenSpread(1)}
              title="Page 02 · HELLO VARUN Badge (Spread 01)"
              style={{ transform: 'rotate(-8deg)' }}
              className="absolute -right-8 bottom-[54px] z-[4] w-24 rounded-[8px] border-2 border-[#F5F2EB] bg-[#EA5D5B] p-1.5 text-center shadow-xl transition-all duration-150 hover:brightness-105"
            >
              <span className="font-display-passport block text-[8px] tracking-widest text-white">
                HELLO
              </span>
              <span className="mt-0.5 block rounded-[2px] bg-[#F7F5EF] py-1.5 font-mono-passport text-[8px] font-semibold text-[#181A1F]">
                VARUN
              </span>
            </button>
          )}

          {!mountedPageSet.has(12) && visibleRightSpread < 6 && (
            <button
              type="button"
              onClick={() => navigateOrOpenSpread(6)}
              title="Page 12 · ADMIT ONE Barcode Ticket (Spread 06)"
              style={{ transform: 'rotate(1deg)' }}
              className="absolute right-[74px] -bottom-6 z-[4] w-40 rounded-b-[4px] border border-[#D4AF37]/50 bg-[#ECEAE4] px-3 pt-4 pb-2 text-center text-[#181A1F] shadow-xl transition-colors duration-150 hover:bg-white"
            >
              <span className="font-mono-passport block text-[7.5px] font-medium tracking-wider text-[#26282E]">
                08 SHIPPED · GKVARUN
              </span>
              <div className="mt-1 flex h-3.5 items-stretch justify-center gap-[2px]">
                {[2, 1, 3, 1, 2, 2, 1, 3, 1, 2, 1, 2, 3, 1, 2].map((w, idx) => (
                  <span key={idx} className="bg-[#181A1F]" style={{ width: `${w}px` }} />
                ))}
              </div>
            </button>
          )}

          {/* LEFT-STACK PEEKING TABS: shown when owning right page has flipped onto the left stack (Spread < visibleLeftSpread) */}
          {!showCoverLeaf && !mountedPageSet.has(10) && visibleLeftSpread > 5 && (
            <button
              type="button"
              onClick={() => navigateOrOpenSpread(5)}
              title="Flip back to Page 10 · Chennai Postcard (Spread 05)"
              style={{ transform: 'rotate(3deg)' }}
              className="absolute -top-6 left-[66px] z-[4] w-36 rounded-t-[5px] border border-black/15 bg-[#E8E2D5] px-2.5 pt-1.5 pb-4 text-left text-[#4A4E57] shadow-md transition-colors duration-150 hover:bg-[#F3EFE6]"
            >
              <span className="font-mono-passport block text-[7px] tracking-widest uppercase">
                POSTCARD · P.10
              </span>
            </button>
          )}

          {!showCoverLeaf && !mountedPageSet.has(8) && visibleLeftSpread > 4 && (
            <button
              type="button"
              onClick={() => navigateOrOpenSpread(4)}
              title="Flip back to Page 08 · Chrome MV3 Sticker (Spread 04)"
              style={{ transform: 'rotate(-5deg)' }}
              className="absolute top-[122px] -left-7 z-[4] w-16 rounded-l-[8px] border-2 border-[#181A1F]/70 bg-[#EAE6DC] py-2 pr-4 pl-2 text-left shadow-md transition-colors duration-150 hover:bg-[#F5F2EB]"
            >
              <span className="font-mono-passport block text-[7px] font-semibold tracking-wider text-[#3848E5]">
                MV3
              </span>
              <span className="font-mono-passport block text-[6.5px] text-[#464A52]">
                P.08
              </span>
            </button>
          )}

          {!showCoverLeaf && !mountedPageSet.has(2) && visibleLeftSpread > 1 && (
            <button
              type="button"
              onClick={() => navigateOrOpenSpread(1)}
              title="Flip back to Page 02 · HELLO VARUN Badge (Spread 01)"
              style={{ transform: 'rotate(8deg)' }}
              className="absolute bottom-[54px] -left-7 z-[4] w-20 rounded-l-[8px] border-2 border-[#EA5D5B] bg-[#F7F5EF] py-2 pr-4 pl-2 text-left shadow-md transition-colors duration-150 hover:bg-white"
            >
              <span className="font-mono-passport block text-[7px] font-bold tracking-wider text-[#EA5D5B]">
                HELLO
              </span>
              <span className="font-mono-passport block text-[6.5px] text-[#464A52]">
                P.02
              </span>
            </button>
          )}

          {!showCoverLeaf && !mountedPageSet.has(12) && visibleLeftSpread > 6 && (
            <button
              type="button"
              onClick={() => navigateOrOpenSpread(6)}
              title="Flip back to Page 12 · ADMIT ONE Ticket (Spread 06)"
              style={{ transform: 'rotate(-1deg)' }}
              className="absolute -bottom-6 left-[74px] z-[4] w-40 rounded-b-[4px] border border-[#D4AF37]/45 bg-[#EAE7DF] px-3 pt-4 pb-1.5 text-center text-[#464A52] shadow-md transition-colors duration-150 hover:bg-[#F5F2EB]"
            >
              <span className="font-mono-passport block text-[7px] tracking-widest">
                TICKET REVERSE · P.12
              </span>
            </button>
          )}

          {/* MAIN BOOK BODY (Left half hidden while cover is closed!) */}
          <div className="relative h-[555px] w-full">
            {/* Base Leather Binding + Paper Stack */}
            <div
              className={`absolute inset-y-0 right-0 z-10 ${
                showCoverLeaf ? 'left-1/2' : 'left-0'
              }`}
            >
              {/* Dark pebbled leather backing (CSS gradient, zero extra image blend overdraw) */}
              <div
                className={`leather-rim-bg relative h-full w-full p-2.5 shadow-[0_34px_76px_-16px_rgba(0,0,0,0.9),0_0_0_1px_rgba(255,255,255,0.08)] ${
                  showCoverLeaf ? 'rounded-l-[4px] rounded-r-[20px] pl-0' : 'rounded-[20px]'
                }`}
              >

                {/* Interior Pages Container */}
                <div
                  className={`relative z-10 h-full w-full bg-[#1D1F24] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.45)] ${
                    showCoverLeaf ? 'rounded-r-[12px] rounded-l-[2px]' : 'rounded-[13px]'
                  }`}
                >
                  {showCoverLeaf ? (
                    /* While closed or cover-hinging, only the right page sits beneath the swinging cover leaf */
                    <div className="h-full w-full rounded-r-[12px]">
                      {renderPageByIndex(baseRightIdx)}
                    </div>
                  ) : (
                    /* Open 2-Page Spread */
                    <div className="grid h-full w-full grid-cols-2">
                      <div className="relative h-full rounded-l-[12px]">
                        {renderPageByIndex(baseLeftIdx)}
                      </div>
                      <div className="relative h-full rounded-r-[12px]">
                        {renderPageByIndex(baseRightIdx)}
                      </div>
                    </div>
                  )}

                  {/* SPREAD 2 FOLDING "THE WALL" FLAP */}
                  {!isClosedResting && !coverAnim && currentSpread === 2 && !flipState && (
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => setWallOpen((prev) => !prev)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setWallOpen((prev) => !prev);
                        }
                      }}
                      aria-expanded={wallOpen}
                      aria-label="Toggle THE WALL 2026 contribution card"
                      style={{
                        transform: wallOpen ? 'rotateY(180deg)' : 'rotateY(0deg)',
                      }}
                      className="preserve-3d origin-right absolute top-0 right-0 bottom-0 z-30 w-1/2 cursor-pointer will-change-transform transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                    >
                      <div className="backface-hidden paper-speckled-dark absolute inset-0 flex flex-col justify-between rounded-r-[12px] p-7 shadow-2xl">
                        <div className="pt-2">
                          <h3 className="font-display-passport text-[4.5rem] leading-[0.82] font-extrabold tracking-tight text-[#EF6565]">
                            THE
                            <br />
                            WALL
                          </h3>
                          <p className="font-serif-passport mt-4 text-sm text-[#F3F1EC]">
                            Every square is a build milestone of your year.
                          </p>
                          <p className="font-mono-passport mt-5 inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-[#EF6565]">
                            <span>OPEN ME</span>
                            <span>→</span>
                          </p>
                        </div>
                        <span className="font-mono-passport text-[9px] text-white/45">
                          Click flap to unfold 2026 grid
                        </span>
                      </div>

                      <div
                        className="backface-hidden absolute inset-0 flex flex-col justify-between rounded-r-[12px] bg-[#DFDDD6] p-6 text-[#181A1F] shadow-2xl"
                        style={{ transform: 'rotateY(180deg)' }}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono-passport text-xs font-semibold tracking-wider">
                            2026
                          </span>
                          <span className="font-mono-passport text-[9px] text-[#464A52]">
                            CLOSE FLAP ←
                          </span>
                        </div>
                        <div className="space-y-2.5">
                          {FOLD_OUT_MONTHS.map((row) => (
                            <div key={row.m} className="flex items-center gap-2.5">
                              <span className="font-mono-passport w-7 text-[9px] font-medium text-[#464A52]">
                                {row.m}
                              </span>
                              <div className="grid flex-1 grid-cols-15 gap-[2px]">
                                {Array.from({ length: 15 }).map((_, dayIdx) => {
                                  const hit = row.bars.includes(dayIdx);
                                  return (
                                    <span
                                      key={dayIdx}
                                      className={`h-3.5 rounded-[1px] ${
                                        hit ? 'bg-[#181A1F]' : 'bg-black/10'
                                      }`}
                                    />
                                  );
                                })}
                              </div>
                            </div>
                          ))}
                        </div>
                        <div className="font-mono-passport flex items-center justify-between text-[8.5px] text-[#464A52]">
                          <span>LESS ■■ MORE</span>
                          <span>{ctx.githubSyncedCount} REPOS SHIPPED</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Realistic Center Saddle-Stitched Spine Gutter, Notches & Brushed-Steel Wire Staples */}
                  {!isClosedResting && (
                    <>
                      {/* Deep V-fold gutter trough & paper bend shadow */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 left-1/2 z-30 w-14 -translate-x-1/2"
                        style={{
                          background:
                            'linear-gradient(90deg, transparent 0px, rgba(8,10,14,0.16) 14px, rgba(6,8,12,0.52) 25px, rgba(4,5,8,0.86) 28px, rgba(255,255,255,0.08) 29px, rgba(6,8,12,0.5) 31px, rgba(8,10,14,0.14) 42px, transparent 56px)',
                        }}
                      />

                      {/* Top & bottom booklet fold V-notches exposing dark leather binding spine */}
                      <svg
                        viewBox="0 0 18 10"
                        aria-hidden="true"
                        className="pointer-events-none absolute -top-[1px] left-1/2 z-30 h-2.5 w-4 -translate-x-1/2"
                      >
                        <polygon points="0,0 18,0 9,9" fill="#11141B" />
                      </svg>
                      <svg
                        viewBox="0 0 18 10"
                        aria-hidden="true"
                        className="pointer-events-none absolute -bottom-[1px] left-1/2 z-30 h-2.5 w-4 -translate-x-1/2"
                      >
                        <polygon points="0,10 18,10 9,1" fill="#11141B" />
                      </svg>

                      {/* 4 Metallic brushed-steel wire staples with recessed puncture pits & cast shadow */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-11 left-1/2 z-30 flex -translate-x-1/2 flex-col justify-between"
                      >
                        {[0, 1, 2, 3].map((s) => (
                          <svg
                            key={s}
                            viewBox="0 0 14 26"
                            className="h-6 w-3.5 overflow-visible"
                          >
                            <defs>
                              <linearGradient id={`wireGrad-${s}`} x1="0" y1="0" x2="1" y2="0">
                                <stop offset="0%" stopColor="#58606E" />
                                <stop offset="35%" stopColor="#F5F7FB" />
                                <stop offset="68%" stopColor="#AEB6C4" />
                                <stop offset="100%" stopColor="#3F4654" />
                              </linearGradient>
                            </defs>
                            {/* Top & bottom recessed needle/wire puncture pits in cardstock */}
                            <circle cx="7" cy="4" r="1.55" fill="rgba(4,6,10,0.82)" />
                            <circle cx="7" cy="22" r="1.55" fill="rgba(4,6,10,0.82)" />
                            {/* Subtle cast shadow onto right gutter slope */}
                            <line
                              x1="8.1"
                              y1="4.4"
                              x2="8.1"
                              y2="22.4"
                              stroke="rgba(0,0,0,0.48)"
                              strokeWidth="2.1"
                              strokeLinecap="round"
                            />
                            {/* Cylindrical metallic wire staple */}
                            <line
                              x1="7"
                              y1="4"
                              x2="7"
                              y2="22"
                              stroke={`url(#wireGrad-${s})`}
                              strokeWidth="1.9"
                              strokeLinecap="round"
                            />
                          </svg>
                        ))}
                      </div>
                    </>
                  )}

                  {/* 3D Animated Interior Page Flip Leaf */}
                  {flipState && flipFrontIdx !== null && flipBackIdx !== null && (
                    <div
                      aria-hidden="true"
                      className={`preserve-3d pointer-events-none absolute top-0 bottom-0 z-40 w-1/2 will-change-transform transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        flipState.direction === 'next'
                          ? 'left-1/2 origin-left'
                          : 'left-0 origin-right'
                      }`}
                      style={{
                        transform:
                          flipState.phase === 'turning'
                            ? flipState.direction === 'next'
                              ? 'rotateY(-180deg)'
                              : 'rotateY(180deg)'
                            : 'rotateY(0deg)',
                      }}
                    >
                      <div className="backface-hidden absolute inset-0 rounded-[12px] shadow-2xl">
                        {renderPageByIndex(flipFrontIdx)}
                      </div>
                      <div
                        className="backface-hidden absolute inset-0 rounded-[12px] shadow-2xl"
                        style={{
                          transform:
                            flipState.direction === 'next' ? 'rotateY(180deg)' : 'rotateY(-180deg)',
                        }}
                      >
                        {renderPageByIndex(flipBackIdx)}
                      </div>
                    </div>
                  )}

                  {/* Corner Page-Turn Controls */}
                  {!isClosedResting && !coverAnim && !ctx.stampMode && (
                    <>
                      <button
                        type="button"
                        onClick={handleTurnBackward}
                        aria-label="Turn to previous spread"
                        className="absolute bottom-3 left-3 z-40 inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/15 bg-black/50 text-white opacity-85 transition-opacity hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={handleTurnForward}
                        aria-label={currentSpread < 7 ? 'Turn to next spread' : 'Close passport'}
                        className="absolute right-3 bottom-3 z-40 inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/15 bg-black/50 text-white opacity-85 transition-opacity hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* 3D HINGED FRONT COVER LEAF (Rotates around center spine from 0deg -> -180deg!) */}
            {showCoverLeaf && (
              <div
                style={{
                  transform: coverLeafTransform,
                }}
                className={`preserve-3d origin-left absolute top-0 bottom-0 left-1/2 z-50 w-1/2 will-change-transform ${
                  coverAnim
                    ? 'pointer-events-none transition-transform duration-[620ms] ease-[cubic-bezier(0.22,1,0.36,1)]'
                    : ''
                }`}
              >
                {/* FRONT FACE: Dark Pebbled Leather Cover */}
                <div className="backface-hidden absolute inset-0">
                  {renderFrontLeatherFace(isClosedResting)}
                </div>

                {/* BACK FACE: Inside Left Leather Rim + Left Page (Page 01 or target spread left page) */}
                <div
                  className="backface-hidden leather-rim-bg absolute inset-0 rounded-l-[20px] rounded-r-[6px] p-2.5 pr-0 shadow-2xl"
                  style={{ transform: 'rotateY(180deg)' }}
                >
                  <div className="relative z-10 h-full w-full rounded-l-[12px]">
                    {renderPageByIndex(getSpreadPages(activeSpreadForRender)[0])}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* MOBILE: Closed Leather Cover OR Single-Page Card View */}
      <div className="md:hidden">
        {bookView === 'cover' ? (
          <div className="mx-auto h-[505px] max-w-[355px]">
            {renderFrontLeatherFace(true)}
          </div>
        ) : (
          <>
            <div className="leather-rim-bg relative mx-auto max-w-[430px] rounded-[18px] p-2 shadow-2xl">
              <div className="relative z-10 h-[520px] rounded-[12px]">
                {renderPageByIndex(mobilePage)}
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between px-2">
              <button
                type="button"
                onClick={() => {
                  if (mobilePage <= 1) {
                    onCloseToFront();
                  } else {
                    const next = mobilePage - 1;
                    setMobilePage(next);
                    const nextSpread = Math.ceil(next / 2);
                    if (nextSpread !== currentSpread) onSpreadChange(nextSpread);
                  }
                }}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-[6px] border border-white/15 bg-[#12261C] px-3.5 py-2 text-xs font-medium text-[#F3F1EC]"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Prev</span>
              </button>

              <span className="font-mono-passport text-xs text-[#CBE0D3]">
                Page {String(mobilePage).padStart(2, '0')} / 14
              </span>

              <button
                type="button"
                onClick={() => {
                  if (mobilePage >= 14) {
                    onFinishToBack();
                  } else {
                    const next = mobilePage + 1;
                    setMobilePage(next);
                    const nextSpread = Math.ceil(next / 2);
                    if (nextSpread !== currentSpread) onSpreadChange(nextSpread);
                  }
                }}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-[6px] border border-white/15 bg-[#12261C] px-3.5 py-2 text-xs font-medium text-[#F3F1EC]"
              >
                <span>Next</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
