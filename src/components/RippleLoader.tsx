import React, { useEffect, useRef, useState } from 'react';

interface RippleLoaderProps {
  /** True once the booklet PDF and 3D book stage are completely ready */
  ready: boolean;
  /** Called right as the fade-out begins so the 3D scene starts its tilt + zoom reveal */
  onEnter: () => void;
  /** Called after the fade-out completes so the overlay can unmount */
  onDone: () => void;
}

type LoaderPhase = 'loading' | 'done' | 'exiting';

const LOG_LINES = [
  '// BINDING BLUE LEATHER COVER...',
  '// PREPARING IVORY PAGES...',
  '// LOADING ART ARCHIVE...',
  '// INDEXING 7 PUBLIC REPOS...',
  '// CALIBRATING CRT FILTER...',
  '// READY TO OPEN PORTFOLIO...',
];

const RIGHT_MESSAGE =
  '// HANG TIGHT. THE PORTFOLIO IS BINDING ON YOUR DESK. IT MIGHT TAKE A MOMENT, BUT THE PAGES ARE WORTH THE FLIP...';

const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&*+/<>=-';
const REVEAL_DELAY_MS = 950;
const FADE_DURATION_MS = 900;

/** Builds a terminal scramble-decoded string with flickering tail chars before cursor */
function buildScrambled(target: string, revealedCount: number, tick: number): {
  settled: string;
  noise: string;
  complete: boolean;
} {
  const clamped = Math.max(0, Math.min(target.length, Math.floor(revealedCount)));
  if (clamped >= target.length) {
    return { settled: target, noise: '', complete: true };
  }
  const settled = target.slice(0, clamped);
  const tailLen = Math.min(6, target.length - clamped);
  let noise = '';
  for (let i = 0; i < tailLen; i++) {
    const ch = target[clamped + i];
    if (ch === ' ') {
      noise += ' ';
    } else {
      const idx = (tick * 7 + clamped * 3 + i * 13) % SCRAMBLE_CHARS.length;
      noise += SCRAMBLE_CHARS[idx];
    }
  }
  return { settled, noise, complete: false };
}

export function RippleLoader({ ready, onEnter, onDone }: RippleLoaderProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const exitingStartedRef = useRef(false);
  const onDoneRef = useRef(onDone);
  const onEnterRef = useRef(onEnter);
  onDoneRef.current = onDone;
  onEnterRef.current = onEnter;

  const [phase, setPhase] = useState<LoaderPhase>('loading');
  const [percent, setPercent] = useState(0);
  const [logOffset, setLogOffset] = useState(0);
  const [rightChars, setRightChars] = useState(0);
  const [scrambleTick, setScrambleTick] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    try {
      setReducedMotion(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch {
      setReducedMotion(false);
    }
  }, []);

  // Scroll the left terminal log ticker upward with the active white highlight row
  useEffect(() => {
    if (phase !== 'loading' && phase !== 'done') return;
    const id = window.setInterval(() => {
      setLogOffset((prev) => (prev + 1) % LOG_LINES.length);
    }, 520);
    return () => window.clearInterval(id);
  }, [phase]);

  // Smoothly advance percentage counter while waiting, and sprint to 100% once ready
  useEffect(() => {
    if (phase !== 'loading') return;
    const id = window.setInterval(() => {
      setPercent((prev) => {
        if (ready) {
          return Math.min(100, prev + Math.max(5, Math.ceil((100 - prev) * 0.32)));
        }
        if (prev < 62) return prev + 4;
        if (prev < 86) return prev + 2;
        if (prev < 94) return prev + 1;
        return prev;
      });
    }, 65);
    return () => window.clearInterval(id);
  }, [phase, ready]);

  useEffect(() => {
    if (ready && phase === 'loading' && percent >= 100) {
      setPhase('done');
    }
  }, [ready, phase, percent]);

  // Drive right-side scramble decode + flicker ticks while loading/done
  useEffect(() => {
    if (phase !== 'loading' && phase !== 'done') return;
    if (reducedMotion) {
      setRightChars(RIGHT_MESSAGE.length);
      return;
    }
    const id = window.setInterval(() => {
      setScrambleTick((t) => t + 1);
      setRightChars((c) => Math.min(RIGHT_MESSAGE.length, c + 2.6));
    }, 32);
    return () => window.clearInterval(id);
  }, [phase, reducedMotion]);

  // Hold briefly on ( DONE ) before automatically fading out and revealing the 3D scene
  useEffect(() => {
    if (phase !== 'done') return;
    const timer = window.setTimeout(() => {
      if (exitingStartedRef.current) return;
      exitingStartedRef.current = true;
      onEnterRef.current();
      setPhase('exiting');
    }, reducedMotion ? 220 : REVEAL_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [phase, reducedMotion]);

  // Clean fade-out reveal while the 3D book tilts up and zooms smoothly in
  useEffect(() => {
    if (phase !== 'exiting') return;

    const duration = reducedMotion ? 240 : FADE_DURATION_MS;

    if (contentRef.current && !reducedMotion) {
      contentRef.current.style.transition = `opacity ${Math.round(duration * 0.5)}ms ease-out, transform ${Math.round(duration * 0.65)}ms cubic-bezier(0.22, 1, 0.36, 1)`;
      contentRef.current.style.opacity = '0';
      contentRef.current.style.transform = 'scale(1.03)';
    }

    if (rootRef.current) {
      rootRef.current.style.transition = `opacity ${duration}ms cubic-bezier(0.22, 1, 0.36, 1)`;
      void rootRef.current.offsetWidth;
      rootRef.current.style.opacity = '0';
    }

    const timer = window.setTimeout(() => {
      onDoneRef.current();
    }, duration + 40);

    return () => window.clearTimeout(timer);
  }, [phase, reducedMotion]);

  const rightDecoded = buildScrambled(RIGHT_MESSAGE, rightChars, scrambleTick);

  const visibleLogs = Array.from({ length: 6 }, (_, rowIdx) => {
    const lineIdx = (rowIdx + logOffset) % LOG_LINES.length;
    return {
      key: `${rowIdx}-${lineIdx}`,
      text: LOG_LINES[lineIdx],
      active: rowIdx === 2,
    };
  });

  return (
    <div
      ref={rootRef}
      role="status"
      aria-live="polite"
      aria-label="Loading portfolio"
      className="fixed inset-0 z-40 flex items-center justify-center overflow-hidden font-mono select-none"
      style={{
        pointerEvents: phase === 'exiting' ? 'none' : 'auto',
        backgroundColor: '#18369c',
        opacity: 1,
      }}
    >
      {/* Flat uniform blue CRT scanline layer (no vignette) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, rgba(0, 0, 0, 0.14) 0px, rgba(0, 0, 0, 0.14) 1px, transparent 1px, transparent 3px), repeating-linear-gradient(90deg, rgba(255, 0, 0, 0.024) 0px, rgba(0, 255, 0, 0.02) 1px, rgba(0, 120, 255, 0.03) 2px, transparent 3px)',
        }}
      />

      {/* Three-column CRT terminal content */}
      <div
        ref={contentRef}
        className="relative z-10 flex h-full w-full items-center justify-center px-6 sm:px-12 lg:px-16"
      >
        <div className="grid w-full max-w-[1440px] grid-cols-1 items-center gap-10 md:grid-cols-[1fr_auto_1fr] md:gap-8">
          {/* Left column: scrolling terminal ticker with active inverted white highlight row */}
          <div className="hidden flex-col items-start gap-[5px] text-[10px] leading-tight tracking-[0.06em] uppercase md:flex lg:text-[11px]">
            {visibleLogs.map((row) => (
              <div
                key={row.key}
                className={
                  row.active
                    ? 'bg-[#eef4ff] px-1.5 py-[2px] font-semibold text-[#11246b] shadow-[0_0_12px_rgba(238,244,255,0.45)]'
                    : 'px-1.5 py-[2px] text-[#eef4ff]/82'
                }
              >
                {row.text}
              </div>
            ))}
          </div>

          {/* Center column: ( 0% ) -> ( DONE ) */}
          <div
            className="flex items-center justify-center text-center text-[13px] font-medium tracking-[0.1em] text-[#eef4ff] uppercase sm:text-[14px]"
            style={{ textShadow: '0 0 12px rgba(207, 230, 255, 0.5)' }}
          >
            {phase === 'done' || phase === 'exiting' ? '( DONE )' : `( ${percent}% )`}
          </div>

          {/* Right column: scrambled typewriter message with bright block cursor */}
          <div className="flex justify-center md:justify-end">
            <p className="max-w-[300px] text-center text-[10px] leading-[1.6] tracking-[0.06em] text-[#eef4ff]/92 uppercase md:text-left lg:text-[11px]">
              <span>{rightDecoded.settled}</span>
              {!rightDecoded.complete && (
                <>
                  <span className="text-[#a8c6ff]">{rightDecoded.noise}</span>
                  <span className="ml-0.5 inline-block h-[11px] w-[7px] translate-y-[1px] bg-[#eef4ff]/90 align-baseline shadow-[0_0_8px_rgba(238,244,255,0.75)]" />
                </>
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
