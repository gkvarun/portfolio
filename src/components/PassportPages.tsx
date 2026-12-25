import React from 'react';
import { ArrowUpRight, ExternalLink, FileText, Flag, Sparkles } from 'lucide-react';
import {
  MONTH_TIMELINE,
  PASSPORT_HOLDER,
  PlacedStamp,
  ProjectEntry,
  STAMP_DEFINITIONS,
  StampDefinition,
} from '../data/passportData';
import {
  PassportStampGraphic,
  PerforatedMarginWordmark,
} from './PassportEmblems';

export interface PageRenderContext {
  projects: ProjectEntry[];
  collectedStampIds: string[];
  customStamps: PlacedStamp[];
  uvActive: boolean;
  stampMode: boolean;
  onCollectStamp: (stampId: string) => void;
  onSelectProject: (project: ProjectEntry) => void;
  onInspectStamp: (stamp: StampDefinition) => void;
  onPlaceStampOnPage: (pageIndex: number, e: React.MouseEvent<HTMLDivElement>) => void;
  onQuickStampExit: () => void;
  onJumpToSpread: (spreadIndex: number) => void;
  githubSyncedCount: number;
  isCoverClosed?: boolean;
}

interface PageSurfaceProps {
  pageIndex: number;
  side: 'left' | 'right';
  bgClass: string;
  darkSurface?: boolean;
  uvActive: boolean;
  stampMode: boolean;
  customStamps: PlacedStamp[];
  onPlaceStamp: (pageIndex: number, e: React.MouseEvent<HTMLDivElement>) => void;
  onInspectStamp: (stamp: StampDefinition) => void;
  protrusion?: React.ReactNode;
  children: React.ReactNode;
}

const PageSurface: React.FC<PageSurfaceProps> = ({
  pageIndex,
  side,
  bgClass,
  darkSurface = false,
  uvActive,
  stampMode,
  customStamps,
  onPlaceStamp,
  onInspectStamp,
  protrusion,
  children,
}) => {
  const pageStamps = customStamps.filter((s) => s.pageIndex === pageIndex);

  return (
    <div
      onClick={(e) => {
        if (stampMode) onPlaceStamp(pageIndex, e);
      }}
      className={`relative h-full w-full ${stampMode ? 'cursor-crosshair' : ''}`}
    >
      <div
        className={`relative h-full w-full overflow-hidden p-5 sm:p-7 ${bgClass} ${
          side === 'left'
            ? 'rounded-l-[12px] shadow-[inset_3px_0_0_rgba(255,252,242,0.45),inset_5px_0_0_rgba(20,18,16,0.18),inset_7px_0_0_rgba(245,240,230,0.28)]'
            : 'rounded-r-[12px] shadow-[inset_-3px_0_0_rgba(245,240,230,0.48),inset_-5px_0_0_rgba(20,18,16,0.2),inset_-7px_0_0_rgba(240,235,222,0.28)]'
        } ${uvActive ? 'uv-active-glow' : ''}`}
      >
        {/* Seamless pre-baked cotton paper fiber & mineral fleck texture */}
        <div
          aria-hidden="true"
          className="paper-grain-overlay pointer-events-none absolute inset-0 z-[12]"
        />

        {/* Physical 3D page-bend curvature & center gutter shader */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 z-[15] ${
            side === 'left' ? 'page-curve-left' : 'page-curve-right'
          }`}
        />

        {side === 'right' && <PerforatedMarginWordmark darkInk={!darkSurface} />}

        <div className="relative z-10 flex h-full flex-col justify-between">
          {children}
        </div>

        {pageStamps.map((placed) => {
          const def = STAMP_DEFINITIONS.find((d) => d.id === placed.stampId);
          if (!def) return null;
          return (
            <div
              key={placed.uid}
              style={{
                left: `${placed.xPercent}%`,
                top: `${placed.yPercent}%`,
                transform: 'translate(-50%, -50%)',
              }}
              className="pointer-events-auto absolute z-30"
              onClick={(e) => {
                if (!stampMode) {
                  e.stopPropagation();
                  onInspectStamp(def);
                }
              }}
            >
              <PassportStampGraphic
                stamp={def}
                ink={placed.ink}
                rotation={placed.rotation}
                uvActive={uvActive}
                compact
              />
            </div>
          );
        })}

        {uvActive && (
          <span className="font-mono-passport pointer-events-none absolute bottom-2 left-5 z-20 text-[9px] tracking-[0.18em] text-sky-400">
            UV-VERIFIED · GKVARUN · P{String(pageIndex).padStart(2, '0')}
          </span>
        )}
      </div>

      {protrusion}
    </div>
  );
};

const SpreadBadge: React.FC<{ num: string; label: string; light?: boolean }> = ({
  num,
  label,
  light = false,
}) => (
  <div className="flex items-center gap-2.5">
    <span
      className={`font-mono-passport inline-block rounded-full px-2 py-0.5 text-[9px] font-semibold tracking-wider ${
        light ? 'bg-[#F3F1EC] text-[#181A1F]' : 'bg-[#181A1F] text-[#F3F1EC]'
      }`}
    >
      Nº {num}
    </span>
    <span
      className={`font-mono-passport text-[9.5px] font-medium tracking-[0.16em] ${
        light ? 'text-[#F3F1EC]/85' : 'text-[#2C2F36]'
      }`}
    >
      {label}
    </span>
  </div>
);

/* ==========================================================================
   SPREAD 1 (00:15-00:24) — YOUR YEAR & YOUR YEAR, STAMPED
   ========================================================================== */
export const Page01HolderBio: React.FC<{ ctx: PageRenderContext }> = ({ ctx }) => (
  <PageSurface
    pageIndex={1}
    side="left"
    bgClass="bg-[#F3F1EC] text-[#181A1F]"
    uvActive={ctx.uvActive}
    stampMode={ctx.stampMode}
    customStamps={ctx.customStamps}
    onPlaceStamp={ctx.onPlaceStampOnPage}
    onInspectStamp={ctx.onInspectStamp}
  >
    <div className="space-y-4">
      <SpreadBadge num="01" label="YOUR YEAR" />

      <div className="grid grid-cols-[152px_1fr] gap-4 pt-1 sm:grid-cols-[172px_1fr]">
        <div className="relative">
          <div aria-hidden="true" className="absolute -right-1.5 -bottom-1.5 h-full w-full bg-[#EA5D5B]" />
          <div className="relative h-[180px] w-full overflow-hidden bg-[#3848E5] sm:h-[200px]">
            <img
              src={PASSPORT_HOLDER.portraitUrl}
              alt="Varun Girishkrishna halftone passport portrait"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-top mix-blend-screen grayscale contrast-125 brightness-110"
            />
            <div aria-hidden="true" className="halftone-dots pointer-events-none absolute inset-0" />
          </div>
        </div>

        <div className="flex flex-col justify-start space-y-3 pt-1">
          <div>
            <p className="font-mono-passport text-[9px] tracking-[0.16em] text-[#5C606B]">
              REPOS IN BUILD
            </p>
            <p className="font-display-passport text-2xl font-bold text-[#3848E5]">
              {ctx.githubSyncedCount}
            </p>
          </div>
          <div className="border-t border-[#181A1F]/15 pt-2.5">
            <p className="font-mono-passport text-[9px] tracking-[0.16em] text-[#5C606B]">
              ACTIVE SINCE
            </p>
            <p className="font-display-passport text-2xl font-bold text-[#181A1F]">2020</p>
          </div>
          <div className="border-t border-[#181A1F]/15 pt-2.5">
            <p className="font-mono-passport text-[9px] tracking-[0.16em] text-[#5C606B]">
              HOME PORT
            </p>
            <p className="text-xs font-medium text-[#181A1F]">Chennai, IN</p>
          </div>
        </div>
      </div>

      <h2
        className="font-display-passport pt-1 text-[2.15rem] leading-[0.95] font-extrabold tracking-tight text-[#3848E5] sm:text-[2.5rem]"
        style={{ textShadow: '2px 2px 0 #EA5D5B' }}
      >
        VARUN GIRISHKRISHNA
      </h2>
    </div>

    <div className="rounded-[3px] bg-[#E7E3D8] px-3 py-2.5">
      <p className="font-mono-passport overflow-hidden text-ellipsis whitespace-nowrap text-[10px] tracking-[0.1em] text-[#272A30]">
        {PASSPORT_HOLDER.mrzLine1}
      </p>
      <p className="font-mono-passport mt-1 overflow-hidden text-ellipsis whitespace-nowrap text-[10px] tracking-[0.1em] text-[#272A30]">
        {PASSPORT_HOLDER.mrzLine2}
      </p>
    </div>
  </PageSurface>
);

export const Page02YearStamped: React.FC<{ ctx: PageRenderContext }> = ({ ctx }) => (
  <PageSurface
    pageIndex={2}
    side="right"
    bgClass="bg-[#F3F1EC] text-[#181A1F]"
    uvActive={ctx.uvActive}
    stampMode={ctx.stampMode}
    customStamps={ctx.customStamps}
    onPlaceStamp={ctx.onPlaceStampOnPage}
    onInspectStamp={ctx.onInspectStamp}
    protrusion={
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          if (ctx.isCoverClosed) {
            ctx.onJumpToSpread(1);
          } else {
            ctx.onJumpToSpread(3);
          }
        }}
        title={
          ctx.isCoverClosed
            ? 'Open Identity & Year Stamped (Spread 01)'
            : 'Explore Projects Built (Spread 03)'
        }
        style={{ transform: 'rotate(-8deg)' }}
        className="absolute right-[-12px] bottom-11 z-30 w-32 rounded-[8px] border-2 border-[#F5F2EB] bg-[#EA5D5B] p-1.5 text-center shadow-[0_12px_24px_rgba(0,0,0,0.34)] transition-colors duration-150 hover:brightness-105 md:right-[-44px]"
      >
        <span className="font-display-passport block text-xs leading-none font-bold tracking-wider text-white">
          HELLO
        </span>
        <span className="font-mono-passport block text-[7px] text-white/90">my name is</span>
        <span className="mt-1 block rounded-[3px] bg-[#F7F5EF] py-1.5 font-display-passport text-lg leading-none font-bold tracking-wide text-[#181A1F]">
          VARUN
        </span>
        <span className="font-mono-passport mt-1 block text-[6.5px] tracking-wider text-white/90">
          BUILDER · CLASS OF 2026
        </span>
      </button>
    }
  >
    <div className="space-y-3 pr-5">
      <div>
        <h2 className="font-display-passport text-[2.05rem] leading-none font-extrabold tracking-tight text-[#181A1F] sm:text-[2.3rem]">
          YOUR YEAR, STAMPED
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-[#3A3E46]">
          You built across 2026 on GitHub. September and December were your busiest shipping months.
        </p>
      </div>

      <div className="grid grid-cols-4 gap-2.5 pt-2">
        {MONTH_TIMELINE.map((m) => (
          <button
            key={m.month}
            type="button"
            disabled={!m.active}
            onClick={(e) => {
              e.stopPropagation();
              if (m.stampId) ctx.onCollectStamp(m.stampId);
              if (m.spreadTarget) ctx.onJumpToSpread(m.spreadTarget);
            }}
            className={`group flex aspect-square flex-col items-center justify-center rounded-full border text-center transition-colors ${
              m.highlight
                ? 'border-2 border-[#EA5D5B] bg-[#3848E5] text-white shadow-md hover:brightness-110'
                : m.active
                  ? 'border-2 border-[#3848E5] bg-[#3848E5]/8 text-[#3848E5] hover:bg-[#3848E5]/15'
                  : 'cursor-default border-dashed border-[#181A1F]/18 text-[#8D8980]'
            }`}
            title={m.active ? `Jump to ${m.month} projects` : `${m.month}: ${m.countLabel}`}
          >
            <span className="font-display-passport text-sm leading-none font-bold tracking-wide">
              {m.month}
            </span>
            <span className="font-mono-passport mt-0.5 text-[7px] tracking-tight opacity-85">
              {m.countLabel}
            </span>
          </button>
        ))}
      </div>
    </div>

    <div className="relative flex items-end justify-start pr-28 pt-2">
      <p className="max-w-[185px] text-xs leading-snug text-[#3848E5]">
        You shipped eight repositories across AI, systems, and design.
      </p>
    </div>
  </PageSurface>
);

/* ==========================================================================
   SPREAD 2 (00:25-00:31) — CORAL RED: WHAT YOU BUILT (WITH THE WALL FLAP)
   ========================================================================== */
export const Page03CoralCount: React.FC<{ ctx: PageRenderContext }> = ({ ctx }) => (
  <PageSurface
    pageIndex={3}
    side="left"
    bgClass="bg-[#EF6565] text-[#181A1F]"
    uvActive={ctx.uvActive}
    stampMode={ctx.stampMode}
    customStamps={ctx.customStamps}
    onPlaceStamp={ctx.onPlaceStampOnPage}
    onInspectStamp={ctx.onInspectStamp}
  >
    <div className="space-y-4">
      <SpreadBadge num="02" label="WHAT YOU BUILT" />
      <div className="pt-2">
        <p className="font-display-passport text-[11.5rem] leading-[0.82] font-extrabold tracking-tight text-[#1D1B1A] sm:text-[13.5rem]">
          {ctx.githubSyncedCount}
        </p>
        <p className="font-serif-passport mt-4 text-3xl font-medium tracking-tight text-[#1D1B1A]">
          projects built.
        </p>
      </div>
    </div>

    <p className="font-mono-passport text-[10.5px] tracking-wide text-[#1D1B1A]/80">
      github.com/gkvarun · open source
    </p>
  </PageSurface>
);

export const Page04CoralBreakdown: React.FC<{ ctx: PageRenderContext }> = ({ ctx }) => {
  const steadyStamp =
    STAMP_DEFINITIONS.find((s) => s.id === 'stamp-steady') || STAMP_DEFINITIONS[7];

  return (
    <PageSurface
      pageIndex={4}
      side="right"
      bgClass="bg-[#EF6565] text-[#181A1F]"
      uvActive={ctx.uvActive}
      stampMode={ctx.stampMode}
      customStamps={ctx.customStamps}
      onPlaceStamp={ctx.onPlaceStampOnPage}
      onInspectStamp={ctx.onInspectStamp}
    >
      <div className="space-y-3 pr-6 pt-2">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            ctx.onJumpToSpread(3);
          }}
          className="flex w-full items-baseline justify-between border-t border-[#1D1B1A]/35 py-3 text-left transition-opacity hover:opacity-75"
        >
          <span className="font-display-passport text-5xl leading-none font-semibold text-[#1D1B1A]">
            3
          </span>
          <span className="text-xs font-medium text-[#1D1B1A]">Data & AI systems</span>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            ctx.onJumpToSpread(4);
          }}
          className="flex w-full items-baseline justify-between border-t border-[#1D1B1A]/35 py-3 text-left transition-opacity hover:opacity-75"
        >
          <span className="font-display-passport text-5xl leading-none font-semibold text-[#1D1B1A]">
            3
          </span>
          <span className="text-xs font-medium text-[#1D1B1A]">Web & browser tools</span>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            ctx.onJumpToSpread(5);
          }}
          className="flex w-full items-baseline justify-between border-t border-b border-[#1D1B1A]/35 py-3 text-left transition-opacity hover:opacity-75"
        >
          <span className="font-display-passport text-5xl leading-none font-semibold text-[#1D1B1A]">
            2
          </span>
          <span className="text-xs font-medium text-[#1D1B1A]">Kinetic art & design</span>
        </button>
      </div>

      <div className="flex items-end justify-end pr-5">
        <div className="rounded-full bg-[#F5EBEB]/85 p-1 shadow-md">
          <PassportStampGraphic
            stamp={steadyStamp}
            ink="vermilion"
            rotation={-8}
            uvActive={ctx.uvActive}
            compact
            onClick={(e) => {
              e.stopPropagation();
              ctx.onCollectStamp(steadyStamp.id);
              ctx.onInspectStamp(steadyStamp);
            }}
          />
        </div>
      </div>
    </PageSurface>
  );
};

/* ==========================================================================
   SPREAD 3 (00:32-00:40) — HOW YOU BUILT IT (PAPERPULSE & FLAPPYBIRDRL)
   ========================================================================== */
export const Page05PaperPulse: React.FC<{
  project: ProjectEntry;
  ctx: PageRenderContext;
}> = ({ project, ctx }) => {
  const stamp = STAMP_DEFINITIONS.find((s) => s.id === project.stampId) || STAMP_DEFINITIONS[0];

  return (
    <PageSurface
      pageIndex={5}
      side="left"
      bgClass="bg-[#F3F1EC] text-[#181A1F]"
      uvActive={ctx.uvActive}
      stampMode={ctx.stampMode}
      customStamps={ctx.customStamps}
      onPlaceStamp={ctx.onPlaceStampOnPage}
      onInspectStamp={ctx.onInspectStamp}
    >
      <div className="space-y-3">
        <SpreadBadge num="03" label="HOW YOU BUILT IT" />

        <div className="flex items-start justify-between gap-2 pt-1">
          <div>
            <p className="font-display-passport text-6xl leading-[0.88] font-extrabold text-[#3848E5] sm:text-[4.25rem]">
              28,723
            </p>
            <p className="font-serif-passport mt-1.5 text-lg font-medium text-[#181A1F]">
              questions analysed.
            </p>
          </div>
          <PassportStampGraphic
            stamp={stamp}
            rotation={4}
            uvActive={ctx.uvActive}
            compact
            onClick={(e) => {
              e.stopPropagation();
              ctx.onCollectStamp(stamp.id);
              ctx.onInspectStamp(stamp);
            }}
          />
        </div>

        <div className="pt-1">
          <p className="font-display-passport text-4xl leading-none font-bold text-[#3848E5]">
            1,968{' '}
            <span className="font-serif-passport text-sm font-normal text-[#2C2F36]">
              Cambridge papers across 197 topics.
            </span>
          </p>
          <p className="mt-2 text-xs leading-relaxed text-[#42464F]">{project.summary}</p>
        </div>

        <div className="flex items-center gap-4 pt-1 text-xs font-medium">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              ctx.onCollectStamp(stamp.id);
              ctx.onSelectProject(project);
            }}
            className="inline-flex items-center gap-1 text-[#3848E5] hover:underline"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Open Dossier</span>
          </button>
          <a
            href={project.repoUrl}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1 text-[#181A1F] hover:text-[#3848E5]"
          >
            <span>GitHub Repo</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>

      {/* Continuous Mint Bridge Track matching video 00:33-00:39 */}
      <div className="space-y-1.5">
        <div className="-mr-7 rounded-l-full bg-[#7BE3BF] px-4 py-2 text-xs font-medium text-[#12261F]">
          {project.repoName} · Streaming JSONL corpus...
        </div>
        <div className="font-mono-passport flex justify-between px-1 text-[9px] text-[#6B6F78]">
          <span>2020</span>
          <span>2023</span>
        </div>
      </div>
    </PageSurface>
  );
};

export const Page06FlappyRL: React.FC<{
  project: ProjectEntry;
  ctx: PageRenderContext;
}> = ({ project, ctx }) => {
  const stamp = STAMP_DEFINITIONS.find((s) => s.id === project.stampId) || STAMP_DEFINITIONS[1];

  return (
    <PageSurface
      pageIndex={6}
      side="right"
      bgClass="bg-[#F3F1EC] text-[#181A1F]"
      uvActive={ctx.uvActive}
      stampMode={ctx.stampMode}
      customStamps={ctx.customStamps}
      onPlaceStamp={ctx.onPlaceStampOnPage}
      onInspectStamp={ctx.onInspectStamp}
    >
      <div className="space-y-4 pr-5 pt-2">
        {/* Tilted Marathon Race Bib Card matching video 00:33-00:40 */}
        <div
          style={{ transform: 'rotate(-2deg)' }}
          className="overflow-hidden rounded-[8px] border border-[#181A1F]/10 bg-white shadow-[0_14px_28px_rgba(0,0,0,0.12)]"
        >
          <div className="bg-[#7BE3BF] px-4 py-1.5 text-center font-mono-passport text-[10px] font-semibold tracking-[0.18em] text-[#14261E]">
            GKV BUILD MARATHON · 2026
          </div>
          <div className="px-4 py-4 text-center">
            <p className="font-display-passport text-5xl leading-none font-extrabold tracking-tight text-[#181A1F]">
              13-PARAM
            </p>
            <p className="font-mono-passport mt-1 text-[9px] tracking-[0.18em] text-[#555963]">
              DEEP Q-NETWORK STATE VECTOR
            </p>
            <p className="font-serif-passport mt-3 border-t border-black/10 pt-2 text-xs text-[#2C2F36]">
              FlappyBirdRL · <span className="font-mono-passport text-[10px] text-[#3848E5]">PYTHON</span>
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-1">
          <div className="space-y-1.5">
            <h3 className="font-serif-passport text-base font-semibold text-[#181A1F]">
              {project.title}
            </h3>
            <p className="text-xs leading-relaxed text-[#42464F]">{project.summary}</p>
            <div className="flex items-center gap-3 pt-1 text-xs font-medium">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  ctx.onCollectStamp(stamp.id);
                  ctx.onSelectProject(project);
                }}
                className="text-[#3848E5] hover:underline"
              >
                Open Dossier
              </button>
              <a
                href={project.repoUrl}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 text-[#181A1F] hover:text-[#3848E5]"
              >
                <span>GitHub</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          <PassportStampGraphic
            stamp={stamp}
            rotation={7}
            uvActive={ctx.uvActive}
            compact
            onClick={(e) => {
              e.stopPropagation();
              ctx.onCollectStamp(stamp.id);
              ctx.onInspectStamp(stamp);
            }}
          />
        </div>
      </div>

      {/* Continuing Mint Bar + Dashed Finish Track matching video 00:34-00:39 */}
      <div className="space-y-1.5 pr-5">
        <div className="relative -ml-7 flex items-center">
          <div className="rounded-r-full border border-dashed border-[#181A1F]/40 bg-gradient-to-r from-[#7BE3BF] via-[#7BE3BF]/65 to-transparent px-7 py-2 text-xs text-[#14261E]">
            12 syllabuses, 197 topics indexed.
          </div>
          <Flag className="ml-auto h-4 w-4 text-[#181A1F]" />
        </div>
        <div className="font-mono-passport flex justify-between px-1 text-[9px] text-[#6B6F78]">
          <span>2024</span>
          <span>2026 CORPUS</span>
        </div>
      </div>
    </PageSurface>
  );
};

/* ==========================================================================
   SPREAD 4 (00:43-00:53) — GOLDEN YELLOW (9626_JS & APPHIDE) + POSTAGE STAMPS
   ========================================================================== */
export const Page07SystemsAmber: React.FC<{
  jsProject: ProjectEntry;
  appHideProject: ProjectEntry;
  ctx: PageRenderContext;
}> = ({ jsProject, appHideProject, ctx }) => {
  const jsStamp = STAMP_DEFINITIONS.find((s) => s.id === jsProject.stampId) || STAMP_DEFINITIONS[2];
  const appStamp =
    STAMP_DEFINITIONS.find((s) => s.id === appHideProject.stampId) || STAMP_DEFINITIONS[3];

  return (
    <PageSurface
      pageIndex={7}
      side="left"
      bgClass="bg-[#F2CA52] text-[#181A1F]"
      uvActive={ctx.uvActive}
      stampMode={ctx.stampMode}
      customStamps={ctx.customStamps}
      onPlaceStamp={ctx.onPlaceStampOnPage}
      onInspectStamp={ctx.onInspectStamp}
    >
      <div className="space-y-3.5">
        <SpreadBadge num="04" label="WHAT IT TOOK" />

        <div>
          <p className="font-display-passport text-[4.5rem] leading-[0.86] font-extrabold tracking-tight text-[#1D1B18]">
            9626_JS
          </p>
          <p className="font-serif-passport mt-1.5 text-sm leading-snug text-[#1D1B18]">
            Cambridge A-Level IT Paper 4 JavaScript reference & web tutorial.
          </p>
          <div className="mt-2 flex items-center gap-3 text-xs font-semibold">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                ctx.onCollectStamp(jsStamp.id);
                ctx.onSelectProject(jsProject);
              }}
              className="underline underline-offset-2 hover:opacity-75"
            >
              Inspect 9626_JS
            </button>
            <a
              href={jsProject.repoUrl}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 hover:opacity-75"
            >
              <span>GitHub</span>
              <ArrowUpRight className="h-3 w-3" />
            </a>
          </div>
        </div>

        {/* Stacked books graphic motif matching video 00:45-00:52 */}
        <div className="flex items-end gap-1 border-b-2 border-[#1D1B18] pt-1 pb-0.5">
          {[14, 18, 12, 16, 14].map((w, i) => (
            <div
              key={i}
              className="h-11 border border-[#F2CA52] bg-[#1D1B18]"
              style={{
                width: `${w}px`,
                transform: i === 4 ? 'rotate(14deg) translateX(4px)' : undefined,
              }}
            />
          ))}
        </div>

        <div className="pt-1">
          <div className="flex items-baseline justify-between">
            <p className="font-display-passport text-3xl font-extrabold tracking-tight text-[#1D1B18]">
              AppHide
            </p>
            <span className="font-mono-passport text-[10px] font-medium text-[#1D1B18]/80">
              PyQt6 · WinSDK
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#1D1B18]/90">
            {appHideProject.summary}
          </p>
          <div className="mt-2 flex items-center gap-3 text-xs font-semibold">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                ctx.onCollectStamp(appStamp.id);
                ctx.onSelectProject(appHideProject);
              }}
              className="underline underline-offset-2 hover:opacity-75"
            >
              Inspect AppHide
            </button>
            <a
              href={appHideProject.repoUrl}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 hover:opacity-75"
            >
              <span>GitHub</span>
              <ArrowUpRight className="h-3 w-3" />
            </a>
          </div>
        </div>
      </div>

      <span className="font-mono-passport text-[10px] text-[#1D1B18]/75">
        Tap stamps on the right to collect →
      </span>
    </PageSurface>
  );
};

export const Page08SkillStamps: React.FC<{
  paperSelectProject: ProjectEntry;
  ctx: PageRenderContext;
}> = ({ paperSelectProject, ctx }) => {
  const stackStamps = [
    STAMP_DEFINITIONS[0],
    STAMP_DEFINITIONS[1],
    STAMP_DEFINITIONS[2],
    STAMP_DEFINITIONS[3],
    STAMP_DEFINITIONS[4],
  ];

  return (
    <PageSurface
      pageIndex={8}
      side="right"
      bgClass="bg-[#F3F1EC] text-[#181A1F]"
      uvActive={ctx.uvActive}
      stampMode={ctx.stampMode}
      customStamps={ctx.customStamps}
      onPlaceStamp={ctx.onPlaceStampOnPage}
      onInspectStamp={ctx.onInspectStamp}
      protrusion={
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            ctx.onCollectStamp(paperSelectProject.stampId);
            ctx.onSelectProject(paperSelectProject);
          }}
          style={{ transform: 'rotate(5deg)' }}
          className="absolute top-28 right-[-10px] z-30 w-[102px] rounded-[8px] border-2 border-[#181A1F] bg-[#F5F2EB] px-2.5 py-2 text-center shadow-[0_12px_24px_rgba(0,0,0,0.3)] transition-colors duration-150 hover:bg-white md:right-[-42px]"
          title="Inspect PaperSelect-V1.0 Chrome MV3 Extension"
        >
          <span className="font-mono-passport block text-[7px] font-semibold tracking-wider text-[#3848E5]">
            CHROME MV3
          </span>
          <span className="font-display-passport block text-sm leading-tight font-extrabold text-[#181A1F]">
            CAIE PDF
          </span>
          <span className="font-mono-passport mt-0.5 block text-[6.5px] tracking-widest text-[#464A52]">
            EXTENSION
          </span>
        </button>
      }
    >
      <div className="space-y-2.5 pr-5">
        <div>
          <h3 className="font-serif-passport text-xl font-semibold text-[#181A1F]">
            New skills you picked up.
          </h3>
          <p className="font-mono-passport text-[8.5px] tracking-[0.16em] text-[#5B5F69]">
            AND WHEN YOU SHIPPED EACH ONE
          </p>
        </div>

        <div className="font-mono-passport flex justify-between border-b border-[#181A1F]/25 pb-1 text-[8.5px] font-medium text-[#464A52]">
          {['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'].map((l, idx) => (
            <span key={idx}>{l}</span>
          ))}
        </div>

        {/* 5 Postage Stamps riding on yellow bars matching video 00:45-00:52 */}
        <div className="relative space-y-1.5 pt-0.5">
          {stackStamps.map((st, idx) => (
            <div key={st.id} className="relative flex items-center justify-end">
              <div
                aria-hidden="true"
                className="absolute right-0 h-4 rounded-l-full bg-[#F2CA52]"
                style={{ width: `${46 + (idx % 3) * 10}%` }}
              />
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  ctx.onCollectStamp(st.id);
                  ctx.onInspectStamp(st);
                }}
                className="postage-edge relative z-10 mr-16 flex items-center gap-2 bg-[#E9E4DA] px-2.5 py-1.5 shadow transition-transform hover:scale-105"
              >
                <span className="font-mono-passport text-[8px] font-semibold text-[#3848E5]">
                  {st.issueDate}
                </span>
                <span className="font-display-passport text-xs font-bold tracking-wide text-[#181A1F]">
                  {st.portCode}
                </span>
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-[#181A1F]/12 pt-2 pr-5">
        <div className="min-w-0">
          <p className="font-display-passport text-base font-bold text-[#181A1F]">
            {paperSelectProject.title}
          </p>
          <p className="truncate text-[11px] text-[#4A4E57]">
            Chrome MV3 extension for instant CAIE PDFs.
          </p>
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            ctx.onSelectProject(paperSelectProject);
          }}
          className="shrink-0 rounded-[4px] bg-[#181A1F] px-2.5 py-1 text-[11px] font-medium text-[#F3F1EC] hover:bg-[#3848E5]"
        >
          Dossier
        </button>
      </div>
    </PageSurface>
  );
};

/* ==========================================================================
   SPREAD 5 (00:54-00:57) — COBALT (STUDIO) & CHENNAI POSTCARD (PORTFOLIO)
   ========================================================================== */
export const Page09CobaltStudio: React.FC<{
  featuredProject: ProjectEntry;
  ctx: PageRenderContext;
}> = ({ featuredProject, ctx }) => (
  <PageSurface
    pageIndex={9}
    side="left"
    bgClass="bg-[#3848E5] text-white"
    darkSurface
    uvActive={ctx.uvActive}
    stampMode={ctx.stampMode}
    customStamps={ctx.customStamps}
    onPlaceStamp={ctx.onPlaceStampOnPage}
    onInspectStamp={ctx.onInspectStamp}
  >
    <div className="space-y-4">
      <SpreadBadge num="05" label="YOUR RHYTHM" light />

      <div className="pt-1">
        <p className="font-serif-passport text-sm text-white/90">You build best in</p>
        <h2 className="font-serif-passport text-4xl leading-[1.02] font-semibold text-[#F6D358]">
          Chennai
          <br />
          evenings.
        </h2>
      </div>

      {/* Radial Sunburst Clock Dial matching video 00:54-00:57 */}
      <div className="flex items-center justify-center py-2">
        <div className="relative flex h-32 w-32 items-center justify-center rounded-full border border-dashed border-white/40">
          <div className="text-center">
            <span className="font-mono-passport block text-[8.5px] tracking-widest text-white/80">
              LIVE EDITION
            </span>
            <span className="font-display-passport block rounded bg-[#F6D358] px-1.5 py-0.5 text-sm font-bold text-[#181A1F]">
              STUDIO
            </span>
          </div>
          {[280, 305, 330, 355].map((deg, idx) => (
            <span
              key={idx}
              aria-hidden="true"
              className="absolute h-6 w-2 rounded-t bg-[#F6D358]"
              style={{
                transform: `rotate(${deg}deg) translateY(-64px)`,
              }}
            />
          ))}
        </div>
      </div>
    </div>

    <div className="space-y-1.5 border-t border-white/20 pt-2.5 text-xs">
      <p className="font-serif-passport text-sm font-semibold text-white">{featuredProject.title}</p>
      <p className="text-[11px] leading-snug text-white/80">{featuredProject.summary}</p>
      <div className="flex items-center gap-4 pt-1">
        {featuredProject.liveUrl && (
          <a
            href={featuredProject.liveUrl}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="font-mono-passport text-[10px] font-semibold text-[#F6D358] hover:underline"
          >
            LIVE SITE ↗
          </a>
        )}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            ctx.onCollectStamp(featuredProject.stampId);
            ctx.onSelectProject(featuredProject);
          }}
          className="text-[11px] text-white underline"
        >
          Open Dossier
        </button>
      </div>
    </div>
  </PageSurface>
);

export const Page10ChennaiPostcard: React.FC<{
  portfolioProj: ProjectEntry;
  ctx: PageRenderContext;
}> = ({ portfolioProj, ctx }) => {
  const stamp =
    STAMP_DEFINITIONS.find((s) => s.id === portfolioProj.stampId) || STAMP_DEFINITIONS[6];

  return (
    <PageSurface
      pageIndex={10}
      side="right"
      bgClass="bg-[#F3F1EC] text-[#181A1F]"
      uvActive={ctx.uvActive}
      stampMode={ctx.stampMode}
      customStamps={ctx.customStamps}
      onPlaceStamp={ctx.onPlaceStampOnPage}
      onInspectStamp={ctx.onInspectStamp}
      protrusion={
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            ctx.onCollectStamp(stamp.id);
            ctx.onSelectProject(portfolioProj);
          }}
          style={{ transform: 'rotate(-3deg)' }}
          title="Inspect Kinetic Poster Studio & Chennai Postcard"
          className="absolute -top-4 right-12 z-30 w-36 overflow-hidden rounded-[5px] border border-white/45 bg-gradient-to-b from-[#553D4D] via-[#A95F5E] to-[#E29B59] p-2.5 text-left text-white shadow-[0_14px_28px_rgba(0,0,0,0.34)] transition-all duration-150 hover:brightness-110 md:-top-9 md:right-14"
        >
          <p className="font-serif-passport text-[10.5px] italic text-[#F8EFE7]">
            Greetings from
          </p>
          <p className="font-display-passport mt-6 text-2xl leading-none font-extrabold tracking-wide text-[#FFE9B0]">
            CHENNAI
          </p>
          <p className="font-mono-passport mt-1 text-[7px] tracking-widest text-white/85">
            DIGITAL ARTWORK
          </p>
        </button>
      }
    >
      <div className="space-y-3 pr-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-serif-passport text-base text-[#181A1F]">Kinetic poster studio</p>
            <p className="font-display-passport text-6xl leading-[0.86] font-extrabold text-[#3848E5]">
              4
            </p>
            <p className="font-serif-passport mt-1 text-base text-[#181A1F]">
              active ship months.
            </p>
          </div>
          <div className="h-24 w-32 shrink-0" aria-hidden="true" />
        </div>

        {/* 4 Yellow X Boxes matching video 00:54-00:57 */}
        <div>
          <p className="font-mono-passport mb-1 text-[8px] tracking-[0.14em] text-[#5B5F69]">
            MAY · AUG · SEP · DEC
          </p>
          <div className="flex gap-1.5">
            {['MAY', 'AUG', 'SEP', 'DEC'].map((m) => (
              <div
                key={m}
                className="flex h-8 w-8 items-center justify-center border border-[#181A1F]/40 bg-[#F2CA52] font-display-passport text-lg font-bold text-[#3848E5]"
              >
                ✕
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs font-medium">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              ctx.onCollectStamp(stamp.id);
              ctx.onSelectProject(portfolioProj);
            }}
            className="text-[#3848E5] hover:underline"
          >
            Open Portfolio Dossier
          </button>
          <a
            href={portfolioProj.repoUrl}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1 text-[#181A1F] hover:text-[#3848E5]"
          >
            <span>GitHub</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>

      {/* Weekly/Stack Bar Chart matching video 00:54-00:57 */}
      <div className="pr-5">
        <div className="grid grid-cols-7 items-end gap-1.5 border-b border-[#181A1F]/35 pt-1">
          {[36, 12, 14, 24, 16, 10, 56].map((h, i) => (
            <div
              key={i}
              className={`w-full rounded-t-[2px] ${i === 6 ? 'bg-[#3848E5]' : 'bg-[#3848E5]/30'}`}
              style={{ height: `${h}px` }}
            />
          ))}
        </div>
        <div className="font-mono-passport mt-1 grid grid-cols-7 text-center text-[8px] text-[#5B5F69]">
          <span>M</span>
          <span>T</span>
          <span>W</span>
          <span>T</span>
          <span>F</span>
          <span>S</span>
          <span className="font-bold text-[#3848E5]">S</span>
        </div>
      </div>
    </PageSurface>
  );
};

/* ==========================================================================
   SPREAD 6 (00:58-01:01) — MINT FLIP COUNTER & DARK SPECKLED ADMIT ONE TICKETS
   ========================================================================== */
export const Page11MintShipped: React.FC<{ ctx: PageRenderContext }> = ({ ctx }) => {
  const repeatStamp =
    STAMP_DEFINITIONS.find((s) => s.id === 'stamp-repeat') || STAMP_DEFINITIONS[8];

  return (
    <PageSurface
      pageIndex={11}
      side="left"
      bgClass="bg-[#80E3C0] text-[#141A18]"
      uvActive={ctx.uvActive}
      stampMode={ctx.stampMode}
      customStamps={ctx.customStamps}
      onPlaceStamp={ctx.onPlaceStampOnPage}
      onInspectStamp={ctx.onInspectStamp}
    >
      <div className="space-y-4">
        <SpreadBadge num="06" label="OUT IN THE WORLD" />

        {/* Split-Flap Mechanical Counter matching video 00:58-01:00 */}
        <div className="rounded-[12px] bg-[#212326] p-4 text-center shadow-lg">
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <span className="font-display-passport text-sm font-bold tracking-wider text-[#80E3C0]">
              REPOS YOU SHIPPED
            </span>
            <span className="font-mono-passport text-[10px] text-[#80E3C0]">IN 2026</span>
          </div>
          <div className="mt-3 flex items-center justify-center">
            <div className="relative rounded-[6px] bg-[#2E3136] px-8 py-4 shadow-inner">
              <span className="font-display-passport text-6xl leading-none font-extrabold text-white">
                {ctx.githubSyncedCount}
              </span>
              <div aria-hidden="true" className="absolute inset-x-0 top-1/2 h-[2px] bg-black/60" />
            </div>
          </div>
        </div>
      </div>

      <div className="relative flex items-end justify-between pt-2">
        <p className="font-serif-passport text-lg leading-snug text-[#141A18]">
          Built to share
          <br />
          with the world. ↷
        </p>

        <PassportStampGraphic
          stamp={repeatStamp}
          ink="cobalt"
          rotation={-10}
          uvActive={ctx.uvActive}
          compact
          onClick={(e) => {
            e.stopPropagation();
            ctx.onCollectStamp(repeatStamp.id);
            ctx.onInspectStamp(repeatStamp);
          }}
        />
      </div>
    </PageSurface>
  );
};

export const Page12AdmitOneDark: React.FC<{ ctx: PageRenderContext }> = ({ ctx }) => {
  const smallPostage = STAMP_DEFINITIONS[5];

  return (
    <PageSurface
      pageIndex={12}
      side="right"
      bgClass="paper-speckled-dark text-[#F3F1EC]"
      darkSurface
      uvActive={ctx.uvActive}
      stampMode={ctx.stampMode}
      customStamps={ctx.customStamps}
      onPlaceStamp={ctx.onPlaceStampOnPage}
      onInspectStamp={ctx.onInspectStamp}
      protrusion={
        <a
          href={PASSPORT_HOLDER.githubUrl}
          target="_blank"
          rel="noreferrer"
          onClick={(e) => {
            e.stopPropagation();
            ctx.onCollectStamp('stamp-repeat');
          }}
          style={{ transform: 'rotate(1deg)' }}
          title="08 Shipped · Open github.com/gkvarun"
          className="absolute right-12 -bottom-4 z-30 w-40 rounded-[4px] border border-[#D4AF37]/55 bg-[#ECEAE4] px-3 py-2 text-center text-[#181A1F] shadow-[0_14px_26px_rgba(0,0,0,0.42)] transition-colors duration-150 hover:bg-white md:right-16 md:-bottom-9"
        >
          <div className="border-b border-dashed border-black/20 pb-1">
            <span className="font-display-passport block text-[10px] font-extrabold tracking-wider">
              ADMIT ONE
            </span>
            <span className="font-mono-passport block text-[7px] font-semibold tracking-wider text-[#8E6F20]">
              PREMIERE · 2026
            </span>
          </div>
          <div className="pt-1.5">
            <span className="font-mono-passport block text-[7.5px] font-medium tracking-wider text-[#26282E]">
              08 SHIPPED · GKVARUN
            </span>
            <div className="mt-1 flex h-3.5 items-stretch justify-center gap-[2px]">
              {[2, 1, 3, 1, 2, 2, 1, 3, 1, 2, 1, 2, 3, 1, 2].map((w, idx) => (
                <span key={idx} className="bg-[#181A1F]" style={{ width: `${w}px` }} />
              ))}
            </div>
          </div>
        </a>
      }
    >
      <div className="flex justify-end pr-5">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            ctx.onCollectStamp(smallPostage.id);
            ctx.onInspectStamp(smallPostage);
          }}
          className="postage-edge bg-[#29407A] px-2.5 py-2 text-center shadow-lg transition-transform hover:scale-105"
        >
          <span className="font-display-passport block text-xs font-bold tracking-wider text-white">
            SHIPPED
          </span>
          <span className="font-mono-passport block text-[8px] text-white/80">2026</span>
        </button>
      </div>

      {/* Center Angled Holographic ADMIT ONE Ticket matching video 00:58-01:01 */}
      <div className="my-auto flex items-center justify-center pr-4">
        <a
          href={PASSPORT_HOLDER.githubUrl}
          target="_blank"
          rel="noreferrer"
          onClick={(e) => e.stopPropagation()}
          style={{ transform: 'rotate(-7deg)' }}
          className="group block w-36 rounded-[5px] border border-white/30 bg-gradient-to-br from-[#EFEFEF] via-[#D8E5E8] to-[#C8CED8] px-3.5 py-4 text-center text-[#181A1F] shadow-2xl transition-transform hover:scale-105"
        >
          <span className="font-display-passport block text-base font-extrabold tracking-wider">
            ADMIT ONE
          </span>
          <span className="font-mono-passport mt-1 block text-[9px] font-semibold text-[#E34B4B]">
            GKVARUN
          </span>
          <span className="font-mono-passport mt-5 block border-y border-black/15 py-3 text-[10px] font-semibold tracking-wider">
            github.com
          </span>
          <span className="font-mono-passport mt-3 block text-[7px] text-[#464A52]">
            08 SHIPPED · REPEAT BUILDER
          </span>
          <div className="mt-1.5 flex h-4 items-stretch justify-center gap-[1.5px]">
            {[2, 1, 2, 1, 3, 1, 2, 1, 2, 1, 2, 1, 2].map((w, idx) => (
              <span key={idx} className="bg-[#181A1F]" style={{ width: `${w}px` }} />
            ))}
          </div>
        </a>
      </div>

      <p className="max-w-[165px] pb-1 font-mono-passport text-[9.5px] leading-snug text-white/55">
        Tap ADMIT ONE for GitHub · Turn page for Exit 2026 →
      </p>
    </PageSurface>
  );
};

/* ==========================================================================
   SPREAD 7 (01:02-01:05) — EXIT 2026 & SHIP IT IN 2027? + RENEWED SEAL
   ========================================================================== */
export const Page13ExitNumbers: React.FC<{ ctx: PageRenderContext }> = ({ ctx }) => (
  <PageSurface
    pageIndex={13}
    side="left"
    bgClass="bg-[#F3F1EC] text-[#181A1F]"
    uvActive={ctx.uvActive}
    stampMode={ctx.stampMode}
    customStamps={ctx.customStamps}
    onPlaceStamp={ctx.onPlaceStampOnPage}
    onInspectStamp={ctx.onInspectStamp}
  >
    <div className="space-y-3">
      <SpreadBadge num="07" label="EXIT 2026" />
      <h3 className="font-serif-passport text-xl font-medium text-[#181A1F]">
        Your year,
        <br />
        by the numbers.
      </h3>

      <div className="space-y-1 pt-1">
        <div className="flex items-center justify-between border-t border-[#181A1F]/25 py-2.5">
          <span className="font-display-passport text-5xl leading-none font-normal text-[#181A1F]">
            {ctx.githubSyncedCount}
          </span>
          <span className="rounded-full bg-[#EF6565] px-3 py-1 text-[11px] font-medium text-[#181A1F]">
            repos built
          </span>
        </div>
        <div className="flex items-center justify-between border-t border-[#181A1F]/25 py-2.5">
          <span className="font-display-passport text-5xl leading-none font-normal text-[#181A1F]">
            28.7K
          </span>
          <span className="rounded-full bg-[#F2CA52] px-3 py-1 text-[11px] font-medium text-[#181A1F]">
            questions indexed
          </span>
        </div>
        <div className="flex items-center justify-between border-t border-[#181A1F]/25 py-2.5">
          <span className="font-display-passport text-5xl leading-none font-normal text-[#181A1F]">
            {ctx.collectedStampIds.length}
          </span>
          <span className="rounded-full bg-[#80E3C0] px-3 py-1 text-[11px] font-medium text-[#181A1F]">
            stamps inked
          </span>
        </div>
      </div>
    </div>

    {/* Compact postage stamp collector preview at bottom-left matching video 01:02 */}
    <div className="flex items-center justify-between rounded-[4px] bg-[#E8E4D9] px-3 py-2">
      <span className="font-mono-passport text-[8.5px] font-medium tracking-wider text-[#464A52]">
        STAMPS COLLECTED: {ctx.collectedStampIds.length}/{STAMP_DEFINITIONS.length}
      </span>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          ctx.onInspectStamp(STAMP_DEFINITIONS[0]);
        }}
        className="font-mono-passport text-[9px] font-semibold text-[#3848E5] hover:underline"
      >
        INSPECT →
      </button>
    </div>
  </PageSurface>
);

export const Page14ShipIt2027: React.FC<{
  featuredProj: ProjectEntry;
  ctx: PageRenderContext;
}> = ({ featuredProj, ctx }) => {
  const exitStamp = STAMP_DEFINITIONS.find((s) => s.id === 'stamp-exit')!;
  const renewedSeal = STAMP_DEFINITIONS.find((s) => s.id === 'stamp-renewed')!;

  return (
    <PageSurface
      pageIndex={14}
      side="right"
      bgClass="bg-[#F3F1EC] text-[#181A1F]"
      uvActive={ctx.uvActive}
      stampMode={ctx.stampMode}
      customStamps={ctx.customStamps}
      onPlaceStamp={ctx.onPlaceStampOnPage}
      onInspectStamp={ctx.onInspectStamp}
    >
      <div className="space-y-4 pr-5">
        <h2 className="font-display-passport text-[3.1rem] leading-[0.88] font-extrabold tracking-tight text-[#EA5D5B]">
          SHIP IT
          <br />
          IN 2027?
        </h2>

        <div className="space-y-1 border-b border-[#181A1F]/15 pt-2 pb-4">
          <p className="font-mono-passport text-[9px] tracking-[0.16em] text-[#6B6F78]">
            ONE THAT JUST STARTED
          </p>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              ctx.onSelectProject(featuredProj);
            }}
            className="font-serif-passport text-lg font-semibold text-[#181A1F] hover:text-[#3848E5]"
          >
            {featuredProj.title}
          </button>
          <p className="text-xs text-[#4A4E57]">{featuredProj.summary}</p>
        </div>
      </div>

      {/* Bottom EXIT 2026 rectangular stamp + 3D Gold RENEWED 2027 Seal matching video 01:02-01:05 */}
      <div className="relative z-20 flex items-end justify-between pr-5">
        <PassportStampGraphic
          stamp={exitStamp}
          ink="charcoal"
          rotation={-7}
          uvActive={ctx.uvActive}
          compact
          onClick={(e) => {
            e.stopPropagation();
            ctx.onCollectStamp(exitStamp.id);
            ctx.onQuickStampExit();
          }}
        />

        <PassportStampGraphic
          stamp={renewedSeal}
          rotation={5}
          uvActive={ctx.uvActive}
          compact
          onClick={(e) => {
            e.stopPropagation();
            ctx.onCollectStamp(renewedSeal.id);
            ctx.onInspectStamp(renewedSeal);
          }}
        />
      </div>
    </PageSurface>
  );
};
