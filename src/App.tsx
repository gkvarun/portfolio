import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArtGalleryModal } from './components/ArtGalleryModal';
import { RippleLoader } from './components/RippleLoader';
import { INITIAL_PROJECTS, PASSPORT_HOLDER, type ProjectEntry } from './data/passportData';
import { buildPassportPdf } from './pdf/buildPassportPdf';
import { ZayaBook } from './zaya/ZayaBook';

const STAGE_BG = '#0e2b4b';
const ABOUT_PDF_PAGE = 2;
const DEV_I_LEFT_PAGE = 6;
const DEV_I_RIGHT_PAGE = 7;
const DEV_II_LEFT_PAGE = 8;
const DEV_II_RIGHT_PAGE = 9;
const PORTAL_PDF_PAGE = 11;
const REPO_INDEX_PDF_PAGE = 18;
const GOALS_PDF_PAGE = 19;
const GITHUB_URL = `https://github.com/${PASSPORT_HOLDER.handle}`;
const INSTAGRAM_URL = 'https://www.instagram.com/varun.girishkrishna/';

interface ScreenRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface LinkHotspot {
  id: string;
  rect: ScreenRect;
  href: string;
  label: string;
  variant?: 'dark' | 'light';
}

function mapPageBox(
  box: { x: number; y: number; width: number; height: number },
  x: number,
  y: number,
  w: number,
  h: number
): ScreenRect {
  return {
    left: box.x + box.width * (x / 1024),
    top: box.y + box.height * (y / 1388),
    width: box.width * (w / 1024),
    height: box.height * (h / 1388),
  };
}

export default function App() {
  const stageHostRef = useRef<HTMLDivElement>(null);
  const bookRef = useRef<ZayaBook | null>(null);

  const [projects, setProjects] = useState<ProjectEntry[]>(INITIAL_PROJECTS);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [buildingPdf, setBuildingPdf] = useState(true);
  const [bookReady, setBookReady] = useState(false);
  const [loaderDone, setLoaderDone] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activePdfPages, setActivePdfPages] = useState<number[]>([]);
  const [portalRect, setPortalRect] = useState<ScreenRect | null>(null);
  const [linkHotspots, setLinkHotspots] = useState<LinkHotspot[]>([]);
  const [galleryOpen, setGalleryOpen] = useState(false);

  const measureHotspots = useCallback(
    (pagesOverride?: number[]) => {
      const book = bookRef.current;
      const pdfPages = pagesOverride ?? book?.visiblePdfPages?.() ?? [];
      const boxes = book?.renderer?.pageBoxes?.() ?? [];
      const leftBox = boxes.find((b) => b.side === 'left') ?? boxes[0] ?? null;
      const rightBox = boxes.find((b) => b.side === 'right') ?? boxes[0] ?? null;
      const validBox = (b: typeof leftBox) => !!b && b.width > 0 && b.height > 0;

      const findProj = (repoName: string) =>
        projects.find((p) => p.repoName.toLowerCase() === repoName.toLowerCase()) ??
        projects[0];

      setPortalRect(
        pdfPages.includes(PORTAL_PDF_PAGE) && validBox(rightBox)
          ? mapPageBox(rightBox, 340, 1136, 616, 104)
          : null
      );

      const links: LinkHotspot[] = [];

      if (pdfPages.includes(ABOUT_PDF_PAGE) && validBox(leftBox)) {
        links.push({
          id: 'about-instagram',
          rect: mapPageBox(leftBox, 422, 1048, 566, 82),
          href: INSTAGRAM_URL,
          label: "Open Varun's Instagram profile",
          variant: 'dark',
        });
        links.push({
          id: 'about-github',
          rect: mapPageBox(leftBox, 692, 1145, 298, 84),
          href: GITHUB_URL,
          label: "Open Varun's GitHub profile",
          variant: 'dark',
        });
      }

      if (pdfPages.includes(DEV_I_LEFT_PAGE) && validBox(leftBox)) {
        const pp = findProj('paperpulse-analysed-questions');
        if (pp.liveUrl) {
          links.push({
            id: 'dev-paperfisher-beta',
            rect: mapPageBox(leftBox, 68, 1168, 452, 76),
            href: pp.liveUrl,
            label: 'Open Paperfisher beta site',
            variant: 'dark',
          });
        }
        links.push({
          id: 'dev-paperfisher-github',
          rect: mapPageBox(leftBox, 544, 1168, 412, 76),
          href: pp.repoUrl,
          label: 'Open Paperfisher dataset on GitHub',
          variant: 'dark',
        });
      }

      if (pdfPages.includes(DEV_I_RIGHT_PAGE) && validBox(rightBox)) {
        const rl = findProj('FlappyBirdRL');
        links.push({
          id: 'dev-flappyrl',
          rect: mapPageBox(rightBox, 360, 1168, 596, 76),
          href: rl.repoUrl,
          label: `Open ${rl.title} on GitHub`,
          variant: 'dark',
        });
      }

      if (pdfPages.includes(DEV_II_LEFT_PAGE) && validBox(leftBox)) {
        const js = findProj('9626_JS');
        const ah = findProj('AppHide');
        if (js.liveUrl) {
          links.push({
            id: 'live-9626js',
            rect: mapPageBox(leftBox, 68, 566, 212, 64),
            href: js.liveUrl,
            label: `Open ${js.title} live site`,
            variant: 'dark',
          });
        }
        links.push({
          id: 'dev-9626js',
          rect: mapPageBox(leftBox, 298, 566, 320, 64),
          href: js.repoUrl,
          label: `Open ${js.title} on GitHub`,
          variant: 'dark',
        });
        links.push({
          id: 'dev-apphide',
          rect: mapPageBox(leftBox, 68, 1124, 460, 64),
          href: ah.repoUrl,
          label: `Open ${ah.title} on GitHub`,
          variant: 'dark',
        });
      }

      if (pdfPages.includes(DEV_II_RIGHT_PAGE) && validBox(rightBox)) {
        const ps = findProj('PaperSelect-V1.0');
        const po = findProj('portfolio');
        links.push({
          id: 'dev-PaperSelect-V1.0',
          rect: mapPageBox(rightBox, 68, 566, 490, 64),
          href: ps.repoUrl,
          label: `Open ${ps.title} on GitHub`,
          variant: 'dark',
        });
        if (po.liveUrl) {
          links.push({
            id: 'live-portfolio',
            rect: mapPageBox(rightBox, 68, 1124, 212, 64),
            href: po.liveUrl,
            label: `Open ${po.title} live site`,
            variant: 'dark',
          });
        }
        links.push({
          id: 'dev-portfolio',
          rect: mapPageBox(rightBox, 298, 1124, 330, 64),
          href: po.repoUrl,
          label: `Open ${po.title} on GitHub`,
          variant: 'dark',
        });
      }

      if (pdfPages.includes(REPO_INDEX_PDF_PAGE) && validBox(leftBox)) {
        links.push({
          id: 'index-github-header',
          rect: mapPageBox(leftBox, 564, 194, 392, 66),
          href: GITHUB_URL,
          label: "Open Varun's GitHub repositories",
          variant: 'dark',
        });
        projects.forEach((proj, idx) => {
          const iy = 322 + idx * 138;
          links.push({
            id: `index-row-${proj.id}`,
            rect: mapPageBox(leftBox, 68, iy, 888, 116),
            href: proj.repoUrl,
            label: `Open ${proj.title} on GitHub`,
            variant: 'dark',
          });
        });
      }

      if (pdfPages.includes(GOALS_PDF_PAGE) && validBox(rightBox)) {
        links.push({
          id: 'goals-github',
          rect: mapPageBox(rightBox, 564, 1150, 392, 80),
          href: GITHUB_URL,
          label: "Open Varun's GitHub profile",
          variant: 'dark',
        });
      }

      setLinkHotspots(links);
    },
    [projects]
  );

  // Build the 20-page My Portfolio PDF on mount (hydrated with live GitHub counts if reachable)
  useEffect(() => {
    let cancelled = false;

    async function initPassportPdf() {
      setBuildingPdf(true);
      setLoadError(null);
      try {
        let nextProjects = INITIAL_PROJECTS;
        let repoCount = INITIAL_PROJECTS.length;
        let avatarUrl: string | undefined;

        try {
          const controller = new AbortController();
          const timer = window.setTimeout(() => controller.abort(), 2200);
          const [userRes, reposRes] = await Promise.all([
            fetch('https://api.github.com/users/gkvarun', { signal: controller.signal }),
            fetch('https://api.github.com/users/gkvarun/repos?sort=updated&per_page=30', {
              signal: controller.signal,
            }),
          ]);
          window.clearTimeout(timer);

          if (userRes.ok && reposRes.ok && !cancelled) {
            const userData = await userRes.json();
            const reposData = await reposRes.json();
            if (typeof userData?.public_repos === 'number') {
              repoCount = userData.public_repos;
            }
            if (typeof userData?.avatar_url === 'string' && userData.avatar_url.startsWith('http')) {
              avatarUrl = `${userData.avatar_url}${userData.avatar_url.includes('?') ? '&' : '?'}s=600`;
            }
            if (Array.isArray(reposData)) {
              nextProjects = nextProjects.map((proj) => {
                const live = reposData.find(
                  (r: { name?: string }) =>
                    r.name?.toLowerCase() === proj.repoName.toLowerCase()
                );
                if (!live) return proj;
                return {
                  ...proj,
                  stars:
                    typeof live.stargazers_count === 'number'
                      ? live.stargazers_count
                      : proj.stars,
                  forks:
                    typeof live.forks_count === 'number' ? live.forks_count : proj.forks,
                  updatedAt: live.pushed_at
                    ? String(live.pushed_at).slice(0, 10)
                    : proj.updatedAt,
                };
              });
            }
          }
        } catch {
          // Offline / rate-limit fallback uses local verified project records
        }

        if (cancelled) return;
        setProjects(nextProjects);
        const pdf = await buildPassportPdf(nextProjects, repoCount, avatarUrl);
        if (cancelled) return;
        setPdfBytes(pdf.bytes);
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Unable to generate booklet PDF.');
        }
      } finally {
        if (!cancelled) setBuildingPdf(false);
      }
    }

    initPassportPdf();
    return () => {
      cancelled = true;
    };
  }, []);

  // Mount full-bleed Zaya 3D WebGL stage with drag, click, and arrow-key navigation
  useEffect(() => {
    const host = stageHostRef.current;
    if (!host || !pdfBytes) return;

    let cancelled = false;
    const book = new ZayaBook(host, pdfBytes, {
      openPage: 1,
      hard: 'cover',
      duration: 520,
      paddingTop: 24,
      paddingBottom: 24,
      backgroundColor: STAGE_BG,
      soundEnable: true,
      soundUrl: '/sound/turn.mp3',
      textLayer: true,
      zoomEnable: false,
      onPageChange: (_page, pdfPages) => {
        setActivePdfPages(pdfPages);
        window.requestAnimationFrame(() => measureHotspots(pdfPages));
        window.setTimeout(() => measureHotspots(pdfPages), 140);
        window.setTimeout(() => measureHotspots(pdfPages), 560);
      },
    });

    bookRef.current = book;
    book.ready
      .then(() => {
        if (!cancelled) {
          book.setIntroPose();
          setBookReady(true);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Unable to open PDF document.');
        }
      });

    return () => {
      cancelled = true;
      bookRef.current = null;
      book.dispose();
    };
  }, [pdfBytes, measureHotspots]);

  useEffect(() => {
    if (activePdfPages.length === 0) return;
    measureHotspots(activePdfPages);
    const onResize = () => measureHotspots(activePdfPages);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [activePdfPages, measureHotspots]);

  // Basic keyboard navigation for page turns and fullscreen
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (galleryOpen) return;
      const target = e.target as HTMLElement | null;
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) return;

      if (e.key === 'ArrowRight') {
        bookRef.current?.next();
      } else if (e.key === 'ArrowLeft') {
        bookRef.current?.prev();
      } else if (e.key.toLowerCase() === 'f') {
        bookRef.current?.toggleFullscreen();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [galleryOpen]);

  return (
    <div
      className="relative h-full w-full overflow-hidden select-none"
      style={{ backgroundColor: STAGE_BG }}
    >
      <div
        ref={stageHostRef}
        className="absolute inset-0"
        style={{ backgroundColor: STAGE_BG }}
      />

      {portalRect && !galleryOpen && (
        <button
          type="button"
          aria-label="Enter Art Gallery"
          onPointerDown={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            setGalleryOpen(true);
          }}
          className="absolute z-20 cursor-pointer rounded-full border-2 border-transparent bg-transparent transition-all duration-200 hover:border-[#d92642] hover:bg-[#d92642]/12 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d92642]"
          style={{
            left: `${portalRect.left}px`,
            top: `${portalRect.top}px`,
            width: `${portalRect.width}px`,
            height: `${portalRect.height}px`,
          }}
        />
      )}

      {!galleryOpen &&
        linkHotspots.map((link) => (
          <a
            key={link.id}
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={link.label}
            title={link.href}
            onPointerDown={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            className={`absolute z-20 cursor-pointer rounded-[14px] border-2 border-transparent bg-transparent transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 ${
              link.variant === 'dark'
                ? 'hover:border-[#0e100f]/70 hover:bg-[#0e100f]/10 focus-visible:outline-[#0e100f]'
                : 'hover:border-[#0d9488]/85 hover:bg-[#0d9488]/10 focus-visible:outline-[#0d9488]'
            }`}
            style={{
              left: `${link.rect.left}px`,
              top: `${link.rect.top}px`,
              width: `${link.rect.width}px`,
              height: `${link.rect.height}px`,
            }}
          />
        ))}

      {!loaderDone && !loadError && (
        <RippleLoader
          ready={!buildingPdf && !!pdfBytes && bookReady}
          onEnter={() => {
            bookRef.current?.playIntroReveal(1450).then(() => {
              measureHotspots();
            });
          }}
          onDone={() => {
            setLoaderDone(true);
            measureHotspots();
          }}
        />
      )}

      {loadError && (
        <div className="absolute inset-x-0 top-6 z-30 flex justify-center px-4">
          <div
            role="alert"
            className="rounded-xl border border-[#0e100f]/16 bg-[#faf7f0] px-4 py-2.5 text-[13px] font-medium text-[#0e100f] shadow-lg"
          >
            {loadError}
          </div>
        </div>
      )}

      <ArtGalleryModal open={galleryOpen} onClose={() => setGalleryOpen(false)} />
    </div>
  );
}
