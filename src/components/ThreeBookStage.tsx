import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { PASSPORT_HOLDER, STAMP_DEFINITIONS } from '../data/passportData';
import { ClosingGiftDotMatrix, DotMatrixEmblem } from './PassportEmblems';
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
import { PageHitAction } from '../three/passportPageBaker';
import { BookViewMode, PassportSceneController } from '../three/PassportSceneController';

interface ThreeBookStageProps {
  bookView: BookViewMode;
  currentSpread: number;
  onOpenFromCover: (targetSpread?: number) => void;
  onSpreadChange: (nextSpread: number) => void;
  onFinishToBack: () => void;
  onCloseToFront: () => void;
  onSetView: (view: BookViewMode) => void;
  onPlaceStampCoords: (pageIndex: number, xPercent: number, yPercent: number) => void;
  ctx: PageRenderContext;
}

export const ThreeBookStage: React.FC<ThreeBookStageProps> = ({
  bookView,
  currentSpread,
  onOpenFromCover,
  onSpreadChange,
  onFinishToBack,
  onCloseToFront,
  onSetView,
  onPlaceStampCoords,
  ctx,
}) => {
  const [wallOpen, setWallOpen] = useState(false);
  const [mobilePage, setMobilePage] = useState(1);
  const [hoverHint, setHoverHint] = useState<string | null>(null);

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<PassportSceneController | null>(null);
  const hiddenLinkRef = useRef<HTMLAnchorElement | null>(null);

  const latestRef = useRef({
    bookView,
    currentSpread,
    ctx,
    onOpenFromCover,
    onSpreadChange,
    onFinishToBack,
    onCloseToFront,
    onSetView,
    onPlaceStampCoords,
  });
  latestRef.current = {
    bookView,
    currentSpread,
    ctx,
    onOpenFromCover,
    onSpreadChange,
    onFinishToBack,
    onCloseToFront,
    onSetView,
    onPlaceStampCoords,
  };

  useEffect(() => {
    setMobilePage((currentSpread - 1) * 2 + 1);
    if (currentSpread !== 2) {
      setWallOpen(false);
    }
  }, [currentSpread]);

  // Mount fullscreen Three.js WebGL Passport scene once
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const handlePageAction = (action: PageHitAction) => {
      const state = latestRef.current;
      switch (action.type) {
        case 'open-cover':
          state.onOpenFromCover(1);
          break;
        case 'reopen-cover':
          state.onCloseToFront();
          break;
        case 'back-to-spread':
          state.onSetView('open');
          state.onSpreadChange(action.spread);
          break;
        case 'jump-spread':
          if (action.stampId) state.ctx.onCollectStamp(action.stampId);
          state.onSetView('open');
          state.onSpreadChange(action.spread);
          break;
        case 'toggle-wall':
          setWallOpen(action.open);
          break;
        case 'turn-prev':
          if (state.currentSpread > 1) {
            state.onSpreadChange(state.currentSpread - 1);
          } else {
            state.onCloseToFront();
          }
          break;
        case 'turn-next':
          if (state.currentSpread < 7) {
            state.onSpreadChange(state.currentSpread + 1);
          } else {
            state.onFinishToBack();
          }
          break;
        case 'inspect-project': {
          if (action.stampId) state.ctx.onCollectStamp(action.stampId);
          const proj = state.ctx.projects.find((p) => p.id === action.projectId);
          if (proj) state.ctx.onSelectProject(proj);
          break;
        }
        case 'inspect-stamp': {
          state.ctx.onCollectStamp(action.stampId);
          const st = STAMP_DEFINITIONS.find((s) => s.id === action.stampId);
          if (st) state.ctx.onInspectStamp(st);
          break;
        }
        case 'quick-stamp-exit':
          state.ctx.onCollectStamp('stamp-exit');
          state.ctx.onQuickStampExit();
          break;
        case 'open-url':
          if (action.stampId) state.ctx.onCollectStamp(action.stampId);
          if (hiddenLinkRef.current) {
            hiddenLinkRef.current.href = action.url;
            hiddenLinkRef.current.click();
          }
          break;
      }
    };

    const controller = new PassportSceneController({
      container: mount,
      initialView: bookView,
      initialSpread: currentSpread,
      initialContent: {
        projects: ctx.projects,
        collectedStampIds: ctx.collectedStampIds,
        customStamps: ctx.customStamps,
        githubSyncedCount: ctx.githubSyncedCount,
        uvActive: ctx.uvActive,
      },
      onSelectCover: () => latestRef.current.onOpenFromCover(1),
      onJumpToSpread: (spread) => {
        latestRef.current.onSetView('open');
        latestRef.current.onSpreadChange(spread);
      },
      onPageAction: handlePageAction,
      onPlaceStampUV: (pageIndex, xPercent, yPercent) => {
        latestRef.current.onPlaceStampCoords(pageIndex, xPercent, yPercent);
      },
      onHoverHint: (label) => {
        setHoverHint(label);
      },
    });

    controllerRef.current = controller;

    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
    // Mounted once per component lifetime for seamless WebGL performance
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Push navigation & flap state updates into Three.js kinematics
  useEffect(() => {
    controllerRef.current?.setState({
      view: bookView,
      spread: currentSpread,
      wallOpen,
      uvActive: ctx.uvActive,
    });
  }, [bookView, currentSpread, wallOpen, ctx.uvActive]);

  // Re-bake affected 3D page textures when custom stamps, UV state, or live GitHub data updates
  useEffect(() => {
    controllerRef.current?.updateContentState(
      {
        projects: ctx.projects,
        collectedStampIds: ctx.collectedStampIds,
        customStamps: ctx.customStamps,
        githubSyncedCount: ctx.githubSyncedCount,
        uvActive: ctx.uvActive,
      },
      ctx.stampMode
    );
  }, [
    ctx.projects,
    ctx.collectedStampIds,
    ctx.customStamps,
    ctx.githubSyncedCount,
    ctx.uvActive,
    ctx.stampMode,
  ]);

  const renderMobilePage = (pageIndex: number): React.ReactNode => {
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

  return (
    <>
      {/* Hidden anchor for opening external GitHub links from 3D raycast hits */}
      <a
        ref={hiddenLinkRef}
        href={PASSPORT_HOLDER.githubUrl}
        target="_blank"
        rel="noreferrer"
        className="hidden"
        aria-hidden="true"
      />

      {/* Full-Viewport 3D Three.js Stage (Pure baked textures + curved pages + lighting + UV raycasting) */}
      <div
        ref={canvasMountRef}
        className="fixed inset-0 z-[1]"
        aria-label="Interactive 3D Builder Passport"
      />

      {/* Subtle hover hint caption above DeskToolbar on desktop when pointer hovers a 3D region */}
      {hoverHint && (
        <div className="font-mono-passport pointer-events-none relative z-20 mb-2 hidden rounded-full border border-white/20 bg-[#0E281B]/95 px-3 py-1 text-[11px] text-[#CBE0D3] shadow-lg md:block">
          {hoverHint}
        </div>
      )}

      {/* MOBILE FALLBACK (< 768px): Touch-friendly single-page cards over the live 3D desk backdrop */}
      <div className="pointer-events-auto relative z-10 mx-auto w-full max-w-[420px] md:hidden">
        {bookView === 'cover' ? (
          <div
            role="button"
            tabIndex={0}
            onClick={() => onOpenFromCover(1)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onOpenFromCover(1);
              }
            }}
            className="leather-rim-bg mx-auto flex h-[505px] max-w-[355px] cursor-pointer flex-col items-center justify-between rounded-l-[6px] rounded-r-[20px] border border-white/15 px-8 py-9 text-center shadow-2xl"
          >
            <div className="flex w-full items-start justify-between">
              <span className="font-mono-passport text-[10px] text-[#CFD5E2]">GKVARUN</span>
              <h1 className="font-display-passport silver-foil-text text-[2.2rem] leading-[0.94] font-bold">
                BUILDER
                <br />
                PASSPORT
              </h1>
              <span className="font-mono-passport text-[10px] text-[#CFD5E2]">2026</span>
            </div>
            <DotMatrixEmblem className="h-44 w-44" />
            <p className="font-mono-passport text-[11px] tracking-[0.2em] text-[#E4E8F2]">
              {PASSPORT_HOLDER.fullName.toUpperCase()}
            </p>
          </div>
        ) : bookView === 'back' ? (
          <div className="flex flex-col justify-between rounded-[10px] bg-[#EAE8E0] p-6 text-[#181A1F] shadow-2xl">
            <h2 className="font-serif-passport text-2xl font-medium">What Will You Build Next?</h2>
            <div className="my-6 flex justify-center">
              <ClosingGiftDotMatrix className="h-36 w-48" />
            </div>
            <a
              href={PASSPORT_HOLDER.githubUrl}
              target="_blank"
              rel="noreferrer"
              className="flex w-full items-center justify-between rounded-[3px] bg-[#111215] px-4 py-3 text-xs font-medium text-[#F3F1EC]"
            >
              <span>Visit github.com/gkvarun</span>
              <ArrowRight className="h-4 w-4" />
            </a>
            <button
              type="button"
              onClick={() => onSetView('cover')}
              className="mt-3 font-mono-passport text-[11px] text-[#4A4E57]"
            >
              ← Reopen from Cover
            </button>
          </div>
        ) : (
          <>
            <div className="leather-rim-bg relative rounded-[18px] p-2 shadow-2xl">
              <div className="relative z-10 h-[520px] rounded-[12px]">
                {renderMobilePage(mobilePage)}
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
    </>
  );
};
