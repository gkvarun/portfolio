import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, X } from 'lucide-react';

interface BoardArtwork {
  id: string;
  src: string;
  alt: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rotate?: number;
}

const BOARD_W = 2460;
const BOARD_H = 1660;

const ARTWORKS: BoardArtwork[] = [
  {
    id: 'koi-pond',
    src: '/assets/artworks/artwork-07.jpg',
    alt: 'Artwork 1',
    x: 880,
    y: 470,
    w: 440,
    h: 550,
  },
  {
    id: 'unit-02',
    src: '/assets/artworks/artwork-03.jpg',
    alt: 'Artwork 2',
    x: 1380,
    y: 340,
    w: 390,
    h: 488,
  },
  {
    id: 'exhale',
    src: '/assets/artworks/artwork-02.jpg',
    alt: 'Artwork 3',
    x: 420,
    y: 390,
    w: 380,
    h: 475,
  },
  {
    id: 'penguin-splash',
    src: '/assets/artworks/artwork-01.jpg',
    alt: 'Artwork 4',
    x: 1410,
    y: 890,
    w: 370,
    h: 462,
  },
  {
    id: 'emerald-wind',
    src: '/assets/artworks/artwork-04.jpg',
    alt: 'Artwork 5',
    x: 460,
    y: 930,
    w: 365,
    h: 450,
  },
  {
    id: 'kinetic-burst',
    src: '/assets/artworks/artwork-05.jpg',
    alt: 'Artwork 6',
    x: 1840,
    y: 590,
    w: 380,
    h: 475,
  },
  {
    id: 'artichoke-still-life',
    src: '/assets/artworks/artwork-06.jpg',
    alt: 'Artwork 7',
    x: 895,
    y: 1085,
    w: 410,
    h: 410,
  },
];

const INITIAL_SCALE = 0.78;
const MIN_SCALE = 0.45;
const MAX_SCALE = 1.85;
const FADE_MS = 380;
const DRAG_THRESHOLD_PX = 6;
const FRICTION = 0.92;

interface ArtGalleryModalProps {
  open: boolean;
  onClose: () => void;
}

export function ArtGalleryModal({ open, onClose }: ArtGalleryModalProps) {
  const [mounted, setMounted] = useState(open);
  const [visible, setVisible] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [lightboxVisible, setLightboxVisible] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const viewportRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const transformRef = useRef({ x: 0, y: 0, scale: INITIAL_SCALE });
  const dragRef = useRef({
    active: false,
    moved: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    lastTime: 0,
    vx: 0,
    vy: 0,
  });
  const inertiaRafRef = useRef(0);

  const applyTransform = useCallback(() => {
    const el = boardRef.current;
    if (!el) return;
    const { x, y, scale } = transformRef.current;
    el.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
  }, []);

  const clampPan = useCallback((x: number, y: number, scale: number) => {
    const vp = viewportRef.current;
    const vw = vp ? vp.clientWidth : window.innerWidth;
    const vh = vp ? vp.clientHeight : window.innerHeight;
    const bw = BOARD_W * scale;
    const bh = BOARD_H * scale;
    const marginX = Math.max(180, vw * 0.25);
    const marginY = Math.max(160, vh * 0.25);
    const minX = Math.min(marginX, vw - bw - marginX);
    const maxX = Math.max(marginX, vw - bw + marginX);
    const minY = Math.min(marginY, vh - bh - marginY);
    const maxY = Math.max(marginY, vh - bh + marginY);
    return {
      x: Math.max(minX, Math.min(maxX, x)),
      y: Math.max(minY, Math.min(maxY, y)),
    };
  }, []);

  const centerBoard = useCallback(() => {
    const vp = viewportRef.current;
    const vw = vp ? vp.clientWidth : window.innerWidth;
    const vh = vp ? vp.clientHeight : window.innerHeight;
    const scale = vw < 640 ? 0.56 : INITIAL_SCALE;
    const focusX = 1120;
    const focusY = 760;
    transformRef.current = {
      scale,
      x: vw / 2 - focusX * scale,
      y: vh / 2 - focusY * scale,
    };
    applyTransform();
  }, [applyTransform]);

  const stopInertia = useCallback(() => {
    if (inertiaRafRef.current) {
      cancelAnimationFrame(inertiaRafRef.current);
      inertiaRafRef.current = 0;
    }
  }, []);

  // Mount & fade-in / fade-out lifecycle
  useEffect(() => {
    if (open) {
      setMounted(true);
      const raf1 = requestAnimationFrame(() => {
        centerBoard();
        requestAnimationFrame(() => setVisible(true));
      });
      return () => cancelAnimationFrame(raf1);
    } else {
      setVisible(false);
      setLightboxVisible(false);
      stopInertia();
      const timer = window.setTimeout(() => {
        setMounted(false);
        setActiveIndex(null);
      }, FADE_MS);
      return () => window.clearTimeout(timer);
    }
  }, [open, centerBoard, stopInertia]);

  // Center again on resize while open
  useEffect(() => {
    if (!mounted) return;
    const onResize = () => {
      const clamped = clampPan(
        transformRef.current.x,
        transformRef.current.y,
        transformRef.current.scale
      );
      transformRef.current.x = clamped.x;
      transformRef.current.y = clamped.y;
      applyTransform();
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [mounted, clampPan, applyTransform]);

  // Lightbox fade lifecycle
  const openLightbox = useCallback((idx: number) => {
    setActiveIndex(idx);
    requestAnimationFrame(() => setLightboxVisible(true));
  }, []);

  const closeLightbox = useCallback(() => {
    setLightboxVisible(false);
    window.setTimeout(() => setActiveIndex(null), 260);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (activeIndex !== null) closeLightbox();
        else onClose();
      } else if (activeIndex !== null && e.key === 'ArrowRight') {
        setActiveIndex((idx) => (idx === null ? null : (idx + 1) % ARTWORKS.length));
      } else if (activeIndex !== null && e.key === 'ArrowLeft') {
        setActiveIndex((idx) =>
          idx === null ? null : (idx - 1 + ARTWORKS.length) % ARTWORKS.length
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, activeIndex, closeLightbox, onClose]);

  useEffect(() => stopInertia, [stopInertia]);

  if (!mounted) return null;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if ((e.target as HTMLElement).closest('a, button[data-ui="true"]')) return;
    stopInertia();
    const now = performance.now();
    dragRef.current = {
      active: true,
      moved: false,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      lastTime: now,
      vx: 0,
      vy: 0,
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag.active || e.pointerId !== drag.pointerId) return;

    const totalDist = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY);
    if (!drag.moved && totalDist >= DRAG_THRESHOLD_PX) {
      drag.moved = true;
      setIsDragging(true);
    }

    const dx = e.clientX - drag.lastX;
    const dy = e.clientY - drag.lastY;
    const now = performance.now();
    const dt = Math.max(8, now - drag.lastTime);

    drag.vx = dx / (dt / 16);
    drag.vy = dy / (dt / 16);
    drag.lastX = e.clientX;
    drag.lastY = e.clientY;
    drag.lastTime = now;

    const clamped = clampPan(
      transformRef.current.x + dx,
      transformRef.current.y + dy,
      transformRef.current.scale
    );
    transformRef.current.x = clamped.x;
    transformRef.current.y = clamped.y;
    applyTransform();
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag.active || e.pointerId !== drag.pointerId) return;
    drag.active = false;
    setIsDragging(false);

    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors
    }

    if (!drag.moved) return;

    // Gentle momentum glide after releasing the board
    let vx = Math.max(-36, Math.min(36, drag.vx));
    let vy = Math.max(-36, Math.min(36, drag.vy));
    const glide = () => {
      if (Math.abs(vx) < 0.15 && Math.abs(vy) < 0.15) {
        inertiaRafRef.current = 0;
        return;
      }
      const clamped = clampPan(
        transformRef.current.x + vx,
        transformRef.current.y + vy,
        transformRef.current.scale
      );
      transformRef.current.x = clamped.x;
      transformRef.current.y = clamped.y;
      applyTransform();
      vx *= FRICTION;
      vy *= FRICTION;
      inertiaRafRef.current = requestAnimationFrame(glide);
    };
    inertiaRafRef.current = requestAnimationFrame(glide);
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    stopInertia();
    const vp = viewportRef.current;
    if (!vp) return;

    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const rect = vp.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const oldScale = transformRef.current.scale;
      const nextScale = Math.max(
        MIN_SCALE,
        Math.min(MAX_SCALE, oldScale * Math.exp(-e.deltaY / 500))
      );
      const ratio = nextScale / oldScale;
      const clamped = clampPan(
        mx - (mx - transformRef.current.x) * ratio,
        my - (my - transformRef.current.y) * ratio,
        nextScale
      );
      transformRef.current = { x: clamped.x, y: clamped.y, scale: nextScale };
      applyTransform();
      return;
    }

    // Trackpad / wheel pans naturally across the board
    const clamped = clampPan(
      transformRef.current.x - e.deltaX,
      transformRef.current.y - e.deltaY,
      transformRef.current.scale
    );
    transformRef.current.x = clamped.x;
    transformRef.current.y = clamped.y;
    applyTransform();
  };

  const activeArtwork = activeIndex !== null ? ARTWORKS[activeIndex] ?? null : null;

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden bg-[#0F1012] select-none transition-opacity duration-[380ms] ease-out"
      style={{
        opacity: visible ? 1 : 0,
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Gallery"
    >
      {/* Draggable expansive artwork workspace */}
      <div
        ref={viewportRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        className={`relative h-full w-full touch-none overflow-hidden ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        style={{
          backgroundImage:
            'radial-gradient(rgba(250, 247, 240, 0.085) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
      >
        <div
          ref={boardRef}
          className="absolute top-0 left-0 origin-top-left will-change-transform"
          style={{
            width: `${BOARD_W}px`,
            height: `${BOARD_H}px`,
            transform: `translate3d(0px, 0px, 0) scale(${INITIAL_SCALE})`,
          }}
        >
          {ARTWORKS.map((art, idx) => (
            <div
              key={art.id}
              onClick={() => {
                if (dragRef.current.moved) return;
                openLightbox(idx);
              }}
              className="group absolute overflow-hidden rounded-[6px] bg-[#16181C] shadow-[0_24px_60px_rgba(0,0,0,0.55)] ring-1 ring-white/10 transition-all duration-300 ease-out hover:ring-white/30"
              style={{
                left: `${art.x}px`,
                top: `${art.y}px`,
                width: `${art.w}px`,
                height: `${art.h}px`,
                opacity: visible ? 1 : 0,
                transform: visible ? 'scale(1)' : 'scale(0.95)',
                transitionDelay: visible ? `${idx * 45}ms` : '0ms',
              }}
            >
              <img
                src={art.src}
                alt={art.alt}
                draggable={false}
                className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Minimal top-right controls: Instagram link (the only text) + icon-only close */}
      <div className="pointer-events-none fixed top-5 right-5 z-20 flex items-center gap-2.5 sm:top-6 sm:right-6">
        <a
          href="https://www.instagram.com/varun.girishkrishna/"
          target="_blank"
          rel="noreferrer"
          data-ui="true"
          className="pointer-events-auto flex items-center gap-1.5 rounded-full bg-[#181A1F]/90 px-4 py-2 font-mono text-xs tracking-[0.06em] text-[#FAF7F0] ring-1 ring-white/15 transition-colors hover:bg-[#FAF7F0] hover:text-[#0F1012]"
        >
          <span>@varun.girishkrishna</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
        <button
          type="button"
          data-ui="true"
          onClick={onClose}
          aria-label="Close"
          className="pointer-events-auto flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#181A1F]/90 text-[#FAF7F0] ring-1 ring-white/15 transition-colors hover:bg-[#FAF7F0] hover:text-[#0F1012]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Minimal text-free fullscreen lightbox */}
      {activeArtwork && (
        <div
          onClick={closeLightbox}
          className="fixed inset-0 z-30 flex items-center justify-center bg-[#0B0C0E]/96 p-6 transition-opacity duration-[260ms] ease-out sm:p-12"
          style={{ opacity: lightboxVisible ? 1 : 0 }}
        >
          <button
            type="button"
            data-ui="true"
            onClick={(e) => {
              e.stopPropagation();
              setActiveIndex((idx) =>
                idx === null ? null : (idx - 1 + ARTWORKS.length) % ARTWORKS.length
              );
            }}
            aria-label="Previous"
            className="absolute left-4 top-1/2 z-40 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-[#181A1F]/90 text-[#FAF7F0] ring-1 ring-white/15 transition-colors hover:bg-[#FAF7F0] hover:text-[#0F1012] sm:left-7"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <img
            src={activeArtwork.src}
            alt={activeArtwork.alt}
            onClick={(e) => e.stopPropagation()}
            draggable={false}
            className="max-h-[86vh] max-w-[88vw] rounded-[6px] object-contain shadow-[0_32px_90px_rgba(0,0,0,0.75)] transition-transform duration-300 ease-out"
            style={{ transform: lightboxVisible ? 'scale(1)' : 'scale(0.96)' }}
          />

          <button
            type="button"
            data-ui="true"
            onClick={(e) => {
              e.stopPropagation();
              setActiveIndex((idx) => (idx === null ? null : (idx + 1) % ARTWORKS.length));
            }}
            aria-label="Next"
            className="absolute right-4 top-1/2 z-40 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-[#181A1F]/90 text-[#FAF7F0] ring-1 ring-white/15 transition-colors hover:bg-[#FAF7F0] hover:text-[#0F1012] sm:right-7"
          >
            <ChevronRight className="h-5 w-5" />
          </button>

          <button
            type="button"
            data-ui="true"
            onClick={(e) => {
              e.stopPropagation();
              closeLightbox();
            }}
            aria-label="Close"
            className="absolute top-5 right-5 z-40 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#181A1F]/90 text-[#FAF7F0] ring-1 ring-white/15 transition-colors hover:bg-[#FAF7F0] hover:text-[#0F1012] sm:top-6 sm:right-6"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
