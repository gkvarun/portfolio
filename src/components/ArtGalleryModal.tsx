import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

interface GalleryPiece {
  id: string;
  num: string;
  title: string;
  medium: string;
  year: string;
  description: string;
  imageDataUrl?: string;
  isCustom?: boolean;
}

const STORAGE_KEY = 'gkvarun_art_gallery_v3';

const DEFAULT_PIECES: GalleryPiece[] = [
  {
    id: 'koi-pond',
    num: '01',
    title: 'Koi Pond',
    medium: 'Painting on Canvas',
    year: '2026',
    description: '',
    imageDataUrl: '/assets/artworks/artwork-07.jpg',
  },
  {
    id: 'unit-02',
    num: '02',
    title: 'Unit 02',
    medium: 'Digital Illustration · Ink & Color',
    year: '2026',
    description: '',
    imageDataUrl: '/assets/artworks/artwork-03.jpg',
  },
  {
    id: 'exhale-monochrome',
    num: '03',
    title: 'Exhale',
    medium: 'Digital Painting · Monochrome',
    year: '2026',
    description: '',
    imageDataUrl: '/assets/artworks/artwork-02.jpg',
  },
  {
    id: 'penguin-splash',
    num: '04',
    title: 'Penguin Splash',
    medium: 'Digital Painting · Illustration',
    year: '2026',
    description: '',
    imageDataUrl: '/assets/artworks/artwork-01.jpg',
  },
  {
    id: 'emerald-wind',
    num: '05',
    title: 'Emerald Wind',
    medium: 'Digital Illustration · Ink & Color',
    year: '2026',
    description: '',
    imageDataUrl: '/assets/artworks/artwork-04.jpg',
  },
  {
    id: 'kinetic-burst',
    num: '06',
    title: 'Kinetic Burst',
    medium: 'Digital Illustration · Mixed Media',
    year: '2026',
    description: '',
    imageDataUrl: '/assets/artworks/artwork-05.jpg',
  },
  {
    id: 'artichoke-study',
    num: '07',
    title: 'Artichoke Still Life',
    medium: 'Painting on Canvas',
    year: '2026',
    description: '',
    imageDataUrl: '/assets/artworks/artwork-06.jpg',
  },
];

function isModifiedDefault(piece: GalleryPiece): boolean {
  if (piece.isCustom) return false;
  const original = DEFAULT_PIECES.find((d) => d.id === piece.id);
  return Boolean(original && piece.imageDataUrl !== original.imageDataUrl);
}

function renderFallbackPlaceholder(title: string): React.ReactNode {
  return (
    <div className="flex h-full w-full items-center justify-center bg-[#191b20] p-6 text-center font-mono text-xs tracking-[0.14em] text-[#a7a298] uppercase">
      {title}
    </div>
  );
}

function loadSavedPieces(): GalleryPiece[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PIECES;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_PIECES;
    return parsed as GalleryPiece[];
  } catch {
    return DEFAULT_PIECES;
  }
}

function renumber(items: GalleryPiece[]): GalleryPiece[] {
  return items.map((item, idx) => ({
    ...item,
    num: String(idx + 1).padStart(2, '0'),
  }));
}

async function compressImageFile(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Selected file could not be decoded as an image.'));
    el.src = dataUrl;
  });

  const maxEdge = 1400;
  const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const w = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
  const h = Math.max(1, Math.round((img.naturalHeight || 1) * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return dataUrl;
  ctx.drawImage(img, 0, 0, w, h);
  return canvas.toDataURL('image/jpeg', 0.86);
}

interface ArtGalleryModalProps {
  open: boolean;
  onClose: () => void;
}

export function ArtGalleryModal({ open, onClose }: ArtGalleryModalProps) {
  const [pieces, setPieces] = useState<GalleryPiece[]>(() => loadSavedPieces());
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const [panOrigin, setPanOrigin] = useState({ x: 50, y: 50 });
  const [notice, setNotice] = useState<string | null>(null);
  const [uploadTargetId, setUploadTargetId] = useState<string | null>(null);
  const [addingNew, setAddingNew] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const persistPieces = (next: GalleryPiece[]) => {
    const numbered = renumber(next);
    setPieces(numbered);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(numbered));
      setNotice(null);
    } catch {
      setNotice('Browser storage is full—try a smaller image or remove an unused custom piece.');
    }
  };

  useEffect(() => {
    if (!open) {
      setActiveIndex(null);
      setZoomed(false);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inField =
        target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;

      if (e.key === 'Escape') {
        if (activeIndex !== null) {
          setActiveIndex(null);
          setZoomed(false);
        } else {
          onClose();
        }
        return;
      }
      if (inField || activeIndex === null) return;
      if (e.key === 'ArrowRight') {
        setZoomed(false);
        setActiveIndex((idx) => (idx === null ? null : (idx + 1) % pieces.length));
      } else if (e.key === 'ArrowLeft') {
        setZoomed(false);
        setActiveIndex((idx) =>
          idx === null ? null : (idx - 1 + pieces.length) % pieces.length
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, activeIndex, pieces.length]);

  if (!open) return null;

  const triggerUploadForSlot = (id: string) => {
    setAddingNew(false);
    setUploadTargetId(id);
    fileInputRef.current?.click();
  };

  const triggerAddNewPiece = () => {
    setUploadTargetId(null);
    setAddingNew(true);
    fileInputRef.current?.click();
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const compressed = await compressImageFile(file);
      const baseTitle = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();

      if (addingNew) {
        const created: GalleryPiece = {
          id: `custom-${Date.now()}`,
          num: String(pieces.length + 1).padStart(2, '0'),
          title: baseTitle || 'Untitled Artwork',
          medium: 'Uploaded Artwork',
          year: String(new Date().getFullYear()),
          description: '',
          imageDataUrl: compressed,
          isCustom: true,
        };
        const next = [...pieces, created];
        persistPieces(next);
        setActiveIndex(next.length - 1);
      } else if (uploadTargetId) {
        const next = pieces.map((piece) =>
          piece.id === uploadTargetId ? { ...piece, imageDataUrl: compressed } : piece
        );
        persistPieces(next);
      }
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to upload artwork.');
    } finally {
      setAddingNew(false);
      setUploadTargetId(null);
    }
  };

  const resetStarterSlot = (id: string) => {
    const original = DEFAULT_PIECES.find((d) => d.id === id);
    if (!original) return;
    persistPieces(pieces.map((p) => (p.id === id ? { ...original } : p)));
  };

  const deleteCustomPiece = (id: string) => {
    const idx = pieces.findIndex((p) => p.id === id);
    const next = pieces.filter((p) => p.id !== id);
    persistPieces(next);
    if (activeIndex !== null) {
      if (next.length === 0) setActiveIndex(null);
      else if (idx === activeIndex) setActiveIndex(Math.min(idx, next.length - 1));
    }
  };

  const updatePieceField = (
    id: string,
    field: 'title' | 'medium' | 'year' | 'description',
    value: string
  ) => {
    persistPieces(pieces.map((p) => (p.id === id ? { ...p, [field]: value } : p)));
  };

  const activePiece = activeIndex !== null ? pieces[activeIndex] ?? null : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8"
      style={{ backgroundColor: 'rgba(14, 15, 19, 0.96)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Art and Design Gallery"
      onClick={onClose}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileSelected}
      />

      {!activePiece ? (
        <div
          className="relative flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#f4efe4]/15 bg-[#191b20] text-[#f4efe4] shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#f4efe4]/12 px-6 py-4 sm:px-8">
            <div>
              <p className="font-mono text-xs tracking-[0.2em] text-[#e63946]">
                ART &amp; DESIGN ARCHIVE · GKVARUN
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight">The Gallery</h2>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href="https://www.instagram.com/varun.girishkrishna/"
                target="_blank"
                rel="noreferrer"
                className="flex cursor-pointer items-center gap-1.5 rounded-full border border-[#f4efe4]/20 px-3.5 py-2 font-mono text-xs text-[#f4efe4] transition-colors hover:border-[#e63946] hover:bg-[#e63946]/15"
              >
                @varun.girishkrishna
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <button
                type="button"
                onClick={triggerAddNewPiece}
                className="flex cursor-pointer items-center gap-2 rounded-full bg-[#d62828] px-4 py-2 text-xs font-bold tracking-wider text-[#f4efe4] uppercase transition-colors hover:bg-[#e63946]"
              >
                <Plus className="h-4 w-4" />
                Add Artwork
              </button>
              <button
                type="button"
                onClick={onClose}
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#f4efe4]/20 text-[#f4efe4] transition-colors hover:bg-[#f4efe4]/10"
                aria-label="Close gallery"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="overflow-y-auto p-6 sm:p-8">
            <p className="mb-6 max-w-2xl text-sm text-[#cfc9bc]">
              Click any artwork to inspect it full-size with zoom and editable details. You can also upload additional pieces or replace any slot anytime.
            </p>

            {notice && (
              <div className="mb-5 rounded-xl border border-[#e63946]/50 bg-[#e63946]/12 px-4 py-2.5 text-sm text-[#f4efe4]">
                {notice}
              </div>
            )}

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {pieces.map((piece, idx) => (
                <div
                  key={piece.id}
                  className="group overflow-hidden rounded-xl border border-[#f4efe4]/12 bg-[#21242b] transition-colors hover:border-[#e63946]/60"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setZoomed(false);
                      setActiveIndex(idx);
                    }}
                    className="relative block aspect-[4/5] w-full cursor-zoom-in overflow-hidden bg-[#121318] text-left"
                    aria-label={`Inspect ${piece.title}`}
                  >
                    {piece.imageDataUrl ? (
                      <img
                        src={piece.imageDataUrl}
                        alt={piece.title}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    ) : (
                      renderFallbackPlaceholder(piece.title)
                    )}
                    <span className="pointer-events-none absolute right-3 bottom-3 flex items-center gap-1.5 rounded-full bg-[#191b20]/85 px-3 py-1.5 font-mono text-[11px] font-semibold tracking-wider text-[#f4efe4] uppercase opacity-0 transition-opacity group-hover:opacity-100">
                      <ZoomIn className="h-3.5 w-3.5 text-[#e63946]" />
                      Inspect
                    </span>
                  </button>

                  <div className="p-4">
                    <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.14em] text-[#a7a298]">
                      <span>
                        {piece.num} · {piece.medium}
                      </span>
                      <span>{piece.year}</span>
                    </div>
                    <h3 className="mt-1.5 text-lg font-semibold text-[#f4efe4]">
                      {piece.title}
                    </h3>
                    {piece.description.trim() && (
                      <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-[#c3bdb0]">
                        {piece.description}
                      </p>
                    )}

                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => triggerUploadForSlot(piece.id)}
                        className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#f4efe4]/18 px-3 py-1.5 font-mono text-[11px] font-semibold text-[#f4efe4] uppercase transition-colors hover:border-[#e63946] hover:bg-[#e63946]/15"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        {piece.imageDataUrl ? 'Replace' : 'Upload'}
                      </button>

                      {isModifiedDefault(piece) && (
                        <button
                          type="button"
                          onClick={() => resetStarterSlot(piece.id)}
                          className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#f4efe4]/14 px-3 py-1.5 font-mono text-[11px] text-[#c3bdb0] uppercase transition-colors hover:bg-[#f4efe4]/10 hover:text-[#f4efe4]"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Reset
                        </button>
                      )}

                      {piece.isCustom && (
                        <button
                          type="button"
                          onClick={() => deleteCustomPiece(piece.id)}
                          className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#e63946]/35 px-3 py-1.5 font-mono text-[11px] text-[#e63946] uppercase transition-colors hover:bg-[#e63946]/15"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div
          className="relative flex h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-[#f4efe4]/15 bg-[#191b20] text-[#f4efe4] shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between border-b border-[#f4efe4]/12 px-5 py-3.5">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setZoomed(false);
                  setActiveIndex(null);
                }}
                className="cursor-pointer rounded-full border border-[#f4efe4]/20 px-3.5 py-1.5 font-mono text-xs font-semibold text-[#f4efe4] uppercase transition-colors hover:bg-[#f4efe4]/10"
              >
                ← Grid
              </button>
              <span className="font-mono text-xs tracking-[0.16em] text-[#e63946]">
                {activePiece.num} / {String(pieces.length).padStart(2, '0')}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                className="flex cursor-pointer items-center gap-1.5 rounded-full border border-[#f4efe4]/20 px-3.5 py-1.5 font-mono text-xs font-semibold text-[#f4efe4] uppercase transition-colors hover:border-[#e63946] hover:bg-[#e63946]/15"
              >
                {zoomed ? <ZoomOut className="h-4 w-4" /> : <ZoomIn className="h-4 w-4" />}
                {zoomed ? 'Fit' : 'Zoom'}
              </button>
              <button
                type="button"
                onClick={() => triggerUploadForSlot(activePiece.id)}
                className="flex cursor-pointer items-center gap-1.5 rounded-full bg-[#d62828] px-3.5 py-1.5 font-mono text-xs font-bold text-[#f4efe4] uppercase transition-colors hover:bg-[#e63946]"
              >
                <Upload className="h-3.5 w-3.5" />
                {activePiece.imageDataUrl ? 'Replace' : 'Upload'}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#f4efe4]/20 text-[#f4efe4] transition-colors hover:bg-[#f4efe4]/10"
                aria-label="Close gallery"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[1fr_320px]">
            <div className="relative flex min-h-0 items-center justify-center overflow-hidden bg-[#121318] p-4 sm:p-8">
              <button
                type="button"
                onClick={() => {
                  setZoomed(false);
                  setActiveIndex((idx) =>
                    idx === null ? null : (idx - 1 + pieces.length) % pieces.length
                  );
                }}
                aria-label="Previous artwork"
                className="absolute left-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-[#f4efe4]/22 bg-[#191b20]/85 text-[#f4efe4] transition-colors hover:border-[#e63946] hover:bg-[#e63946]"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>

              <div
                onClick={() => setZoomed((z) => !z)}
                onMouseMove={(e) => {
                  if (!zoomed) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
                  const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
                  setPanOrigin({ x, y });
                }}
                className={`relative h-full max-h-[74vh] w-full max-w-[640px] overflow-hidden rounded-xl border border-[#f4efe4]/12 bg-[#191b20] ${
                  zoomed ? 'cursor-zoom-out' : 'cursor-zoom-in'
                }`}
              >
                <div
                  className="h-full w-full transition-transform duration-200 ease-out"
                  style={{
                    transform: zoomed ? 'scale(1.85)' : 'scale(1)',
                    transformOrigin: `${panOrigin.x}% ${panOrigin.y}%`,
                  }}
                >
                  {activePiece.imageDataUrl ? (
                    <img
                      src={activePiece.imageDataUrl}
                      alt={activePiece.title}
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    renderFallbackPlaceholder(activePiece.title)
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setZoomed(false);
                  setActiveIndex((idx) => (idx === null ? null : (idx + 1) % pieces.length));
                }}
                aria-label="Next artwork"
                className="absolute right-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-[#f4efe4]/22 bg-[#191b20]/85 text-[#f4efe4] transition-colors hover:border-[#e63946] hover:bg-[#e63946]"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-col gap-4 overflow-y-auto border-t border-[#f4efe4]/12 bg-[#1e2026] p-5 lg:border-t-0 lg:border-l">
              <p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-[#e63946] uppercase">
                Slot Details (Auto-Saved)
              </p>

              <label className="block">
                <span className="font-mono text-[10px] tracking-[0.15em] text-[#a7a298] uppercase">
                  Title
                </span>
                <input
                  type="text"
                  value={activePiece.title}
                  onChange={(e) => updatePieceField(activePiece.id, 'title', e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#f4efe4]/15 bg-[#191b20] px-3 py-2 text-sm font-semibold text-[#f4efe4] outline-none focus:border-[#e63946]"
                />
              </label>

              <div className="grid grid-cols-[1fr_92px] gap-2.5">
                <label className="block">
                  <span className="font-mono text-[10px] tracking-[0.15em] text-[#a7a298] uppercase">
                    Medium
                  </span>
                  <input
                    type="text"
                    value={activePiece.medium}
                    onChange={(e) => updatePieceField(activePiece.id, 'medium', e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#f4efe4]/15 bg-[#191b20] px-3 py-2 text-xs text-[#f4efe4] outline-none focus:border-[#e63946]"
                  />
                </label>
                <label className="block">
                  <span className="font-mono text-[10px] tracking-[0.15em] text-[#a7a298] uppercase">
                    Year
                  </span>
                  <input
                    type="text"
                    value={activePiece.year}
                    onChange={(e) => updatePieceField(activePiece.id, 'year', e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#f4efe4]/15 bg-[#191b20] px-3 py-2 font-mono text-xs text-[#f4efe4] outline-none focus:border-[#e63946]"
                  />
                </label>
              </div>

              <label className="block">
                <span className="font-mono text-[10px] tracking-[0.15em] text-[#a7a298] uppercase">
                  Notes
                </span>
                <textarea
                  rows={5}
                  value={activePiece.description}
                  onChange={(e) =>
                    updatePieceField(activePiece.id, 'description', e.target.value)
                  }
                  className="mt-1 w-full resize-none rounded-lg border border-[#f4efe4]/15 bg-[#191b20] px-3 py-2 text-sm leading-relaxed text-[#dfd9cc] outline-none focus:border-[#e63946]"
                />
              </label>

              {notice && (
                <div className="rounded-lg border border-[#e63946]/50 bg-[#e63946]/12 px-3 py-2 text-xs text-[#f4efe4]">
                  {notice}
                </div>
              )}

              <div className="mt-auto flex flex-wrap gap-2 pt-2">
                {isModifiedDefault(activePiece) && (
                  <button
                    type="button"
                    onClick={() => resetStarterSlot(activePiece.id)}
                    className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#f4efe4]/18 px-3 py-2 font-mono text-xs text-[#c3bdb0] uppercase transition-colors hover:bg-[#f4efe4]/10 hover:text-[#f4efe4]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset Slot
                  </button>
                )}
                {activePiece.isCustom && (
                  <button
                    type="button"
                    onClick={() => deleteCustomPiece(activePiece.id)}
                    className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#e63946]/45 px-3 py-2 font-mono text-xs text-[#e63946] uppercase transition-colors hover:bg-[#e63946]/15"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete Piece
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
