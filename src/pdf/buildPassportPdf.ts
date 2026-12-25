import { jsPDF } from 'jspdf';
import {
  PASSPORT_HOLDER,
  ProjectEntry,
} from '../data/passportData';
import {
  PAGE_TEX_H,
  PAGE_TEX_W,
} from '../three/passportPageBaker';
import {
  JournalImgKey,
  PORTFOLIO_SURFACES,
  PortfolioBakeContext,
  bakePortfolioPageCanvas,
} from './portfolioBookBaker';
import journalSketchbookUrl from '../assets/images/journal_sketchbook_desk_1798022821583.jpg';
import journalChennaiUrl from '../assets/images/chennai_temple_gopuram_1798109986359.jpg';
import journalCharcoalUrl from '../assets/images/journal_charcoal_art_1798022821793.jpg';
import journalPapersUrl from '../assets/images/journal_exam_papers_1798022822309.jpg';
import journalToolsUrl from '../assets/images/journal_hardware_craft_1798022821195.jpg';

export const PDF_PAGE_W = 432; // 6 inches at 72pt/in
export const PDF_PAGE_H = Number(((PDF_PAGE_W * PAGE_TEX_H) / PAGE_TEX_W).toFixed(2)); // ~585.56pt

export interface PassportPdfResult {
  bytes: Uint8Array;
  blob: Blob;
  filename: string;
  pageCount: number;
}

const FALLBACK_PORTRAIT_URL = '/src/assets/images/passport_holder_portrait_1797063351211.jpg';

const JOURNAL_IMG_URLS: Record<JournalImgKey, string> = {
  sketchbook: journalSketchbookUrl,
  chennai: journalChennaiUrl,
  coding: '/assets/aistudio/image_a61c91ca.png',
  charcoal: journalCharcoalUrl,
  papers: journalPapersUrl,
  tools: journalToolsUrl,
  artKoi: '/assets/artworks/artwork-07.jpg',
  artUnit02: '/assets/artworks/artwork-03.jpg',
  artExhale: '/assets/artworks/artwork-02.jpg',
  artPenguin: '/assets/artworks/artwork-01.jpg',
  paperfisherHome: '/assets/paperfisher/paperfisher-home.png',
  paperfisherTopical: '/assets/paperfisher/paperfisher-topical.png',
  shotFlappy: '/assets/projects/flappybirdrl.png',
  shot9626: '/assets/projects/9626js.png',
  shotAppHide: '/assets/projects/apphide.png',
  shotPaperSelect: '/assets/projects/paperselect.png',
  shotPortfolio: '/assets/projects/portfolio-site.png',
  pageOnePdfImg: '/assets/pages/page-1.png',
  pageTwoPdfImg: '/assets/pages/page-2.png',
};

function loadImageElement(src: string, timeoutMs = 4500): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    let settled = false;
    const done = (result: HTMLImageElement | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(result);
    };
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = window.setTimeout(() => done(null), timeoutMs);
    img.onload = () => done(img);
    img.onerror = () => done(null);
    img.src = src;
  });
}

function writeSearchableTextLayer(
  doc: jsPDF,
  entries: Array<{ text: string; x: number; y: number; size: number }>
): void {
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(255, 255, 255);
  entries.forEach((entry) => {
    doc.setFontSize(entry.size);
    doc.text(entry.text, entry.x, entry.y, { maxWidth: PDF_PAGE_W - entry.x - 24 });
  });
}

function getSearchableEntriesForPage(
  pageNumber: number,
  projects: ProjectEntry[],
  githubSyncedCount: number
): Array<{ text: string; x: number; y: number; size: number }> {
  switch (pageNumber) {
    case 1:
      return [
        { text: 'GKVARUN 2026', x: 36, y: 50, size: 12 },
        { text: 'MY PORTFOLIO', x: 110, y: 92, size: 28 },
        { text: 'ART DESIGN DEV', x: 120, y: 495, size: 11 },
        { text: 'VARUN GIRISHKRISHNA', x: 110, y: 525, size: 12 },
      ];
    case 2:
      return [
        { text: '01 - About', x: 320, y: 36, size: 12 },
        { text: 'Artist Designer Developer', x: 24, y: 120, size: 28 },
        {
          text: "Hey, I'm Varun—a student driven by curiosity, turning rough ideas into real things.",
          x: 160,
          y: 360,
          size: 12,
        },
        { text: 'instagram.com/varun.girishkrishna github.com/gkvarun', x: 180, y: 470, size: 11 },
      ];
    case 3:
      return [
        { text: '02 - What I do', x: 320, y: 36, size: 12 },
        { text: 'to back-end development and AI', x: 24, y: 80, size: 22 },
        { text: 'varun@arch : ~$', x: 120, y: 120, size: 12 },
        { text: 'from drawing, to front end design', x: 180, y: 420, size: 18 },
        { text: 'TypeScript Java Python Figma Illustrator Photoshop Procreate', x: 40, y: 500, size: 10 },
      ];
    case 4:
      return [
        { text: '02 MAJOR PROJECTS & ACHIEVEMENTS', x: 32, y: 90, size: 20 },
        {
          text: `28.7K analysed exam questions ${githubSyncedCount} public repositories 1,968 Cambridge past papers 13 spatial features in Flappy Bird DQN agent`,
          x: 32,
          y: 260,
          size: 12,
        },
      ];
    case 5:
      return [
        { text: 'Selected Milestones', x: 32, y: 60, size: 20 },
        {
          text: projects.map((p) => `${p.title}: ${p.summary}`).join(' '),
          x: 32,
          y: 130,
          size: 9,
        },
      ];
    case 6:
      return [
        { text: '03 DEV PORTFOLIO PART I Paperfisher Past Papers & Topicals', x: 32, y: 90, size: 18 },
        { text: projects[0]?.summary || '', x: 32, y: 170, size: 11 },
        { text: 'paperfisher.gkvarun2009.workers.dev · github.com/gkvarun/paperpulse-analysed-questions', x: 32, y: 505, size: 10 },
      ];
    case 7:
      return [
        { text: 'Flappy Bird Deep Q-Network 13-parameter spatial state vector', x: 32, y: 90, size: 18 },
        { text: projects[1]?.summary || '', x: 32, y: 155, size: 11 },
        { text: 'github.com/gkvarun/FlappyBirdRL', x: 32, y: 505, size: 10 },
      ];
    case 8:
      return [
        { text: '04 DEV PORTFOLIO PART II', x: 32, y: 42, size: 12 },
        { text: `${projects[2]?.title || ''} ${projects[2]?.summary || ''}`, x: 32, y: 110, size: 10 },
        { text: `${projects[3]?.title || ''} ${projects[3]?.summary || ''}`, x: 32, y: 310, size: 10 },
      ];
    case 9:
      return [
        { text: 'Extensions Web & Studies PaperSelect-V1.0 Portfolio', x: 32, y: 60, size: 16 },
        {
          text: projects.slice(4).map((p) => `${p.title}: ${p.summary}`).join(' '),
          x: 32,
          y: 130,
          size: 9,
        },
      ];
    case 10:
      return [
        { text: '05 ART & DESIGN BRIEF', x: 32, y: 90, size: 22 },
        {
          text: 'Graphite, Micron Ink, Charcoal, Digital Canvas, Illustration, Poster Design, Kinetic Typography, UI',
          x: 32,
          y: 260,
          size: 11,
        },
      ];
    case 11:
      return [
        { text: 'PORTAL TO THE GALLERY', x: 32, y: 60, size: 20 },
        { text: 'ENTER GALLERY Sketches Posters Visual Studies', x: 100, y: 480, size: 14 },
      ];
    case 12:
      return [
        { text: '06 JOURNEY CH 01 Sketchbooks to Scripts', x: 32, y: 90, size: 18 },
        { text: 'Draft chapter — early creative and coding spark in Chennai, India.', x: 32, y: 200, size: 11 },
      ];
    case 13:
      return [
        { text: 'STUDIO PASS 2026 MAA to WWW Chennai India Art Design Code', x: 48, y: 120, size: 14 },
        { text: `Holder: ${PASSPORT_HOLDER.fullName} github.com/${PASSPORT_HOLDER.handle}`, x: 48, y: 220, size: 11 },
      ];
    case 14:
      return [
        { text: '07 JOURNEY CH 02 Solving Real School Friction', x: 32, y: 90, size: 18 },
        { text: 'PaperSelect-V1.0 Paperfisher Cambridge 9626 JS Reference', x: 32, y: 220, size: 11 },
      ];
    case 15:
      return [
        { text: 'Leave room to wonder', x: 32, y: 90, size: 18 },
        { text: 'Design invites people to slow down.', x: 32, y: 390, size: 11 },
      ];
    case 16:
      return [
        { text: '08 JOURNEY CH 03 NIGHT STUDIO', x: 32, y: 110, size: 20 },
        { text: 'Balancing school exams with personal creative and coding projects.', x: 32, y: 210, size: 11 },
      ];
    case 17:
      return [
        { text: 'What Stuck Working Principles', x: 32, y: 80, size: 18 },
        { text: 'Clarity over noise. Draw every week. Finish small things. Learn the fundamentals.', x: 32, y: 160, size: 11 },
      ];
    case 18:
      return [
        { text: '09 REPOSITORY INDEX', x: 32, y: 70, size: 18 },
        ...projects.map((p, idx) => ({
          text: `0${idx + 1} ${p.title} (${p.language}) - ${p.metrics}`,
          x: 32,
          y: 120 + idx * 45,
          size: 9,
        })),
      ];
    case 19:
      return [
        { text: '2027 GOALS', x: 32, y: 70, size: 24 },
        {
          text: 'Engineering & Dev: Ship 3 polished open-source apps. Deepen TypeScript & applied ML. Art & Design: 20-piece sketchbook & poster series. High-res gallery scans. Motion typography & shader art. School & Growth: Academic excellence, honest process docs, collaboration.',
          x: 32,
          y: 160,
          size: 10,
        },
        { text: 'github.com/gkvarun', x: 40, y: 492, size: 12 },
      ];
    default:
      return [
        { text: 'GKVARUN MY PORTFOLIO CHENNAI INDIA 2026-2027', x: 96, y: 530, size: 12 },
      ];
  }
}

export async function buildPassportPdf(
  projects: ProjectEntry[],
  githubSyncedCount: number,
  avatarUrl?: string
): Promise<PassportPdfResult> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await Promise.allSettled([
        document.fonts.ready,
        document.fonts.load('700 72px "Satoshi"'),
        document.fonts.load('900 96px "Satoshi"'),
        document.fonts.load('800 36px "Noto Sans Tamil"', 'சென்னை'),
      ]);
    } catch {
      // Ignore font readiness errors
    }
  }

  const candidateUrls = [avatarUrl, PASSPORT_HOLDER.portraitUrl, FALLBACK_PORTRAIT_URL].filter(
    (u, idx, arr): u is string => Boolean(u) && arr.indexOf(u) === idx
  );
  let portraitImg: HTMLImageElement | null = null;
  for (const url of candidateUrls) {
    portraitImg = await loadImageElement(url);
    if (portraitImg && portraitImg.naturalWidth > 0) break;
  }

  const journalEntries = await Promise.all(
    (Object.keys(JOURNAL_IMG_URLS) as JournalImgKey[]).map(async (k) => {
      const img = await loadImageElement(JOURNAL_IMG_URLS[k], 6000);
      return [k, img] as const;
    })
  );
  const journalImgs = Object.fromEntries(journalEntries) as Record<JournalImgKey, HTMLImageElement | null>;

  const bakeCtx: PortfolioBakeContext = {
    projects,
    githubSyncedCount,
    portraitImg,
    journalImgs,
  };

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: [PDF_PAGE_W, PDF_PAGE_H],
    compress: true,
  });

  doc.setProperties({
    title: 'My Portfolio — Varun Girishkrishna',
    subject: 'Art, Design & Software Engineering Portfolio',
    author: 'Varun Girishkrishna (gkvarun)',
    creator: 'Zaya Portfolio Edition',
  });

  const scratch = document.createElement('canvas');

  for (let i = 0; i < PORTFOLIO_SURFACES.length; i++) {
    const pageNumber = i + 1;
    if (i > 0) doc.addPage([PDF_PAGE_W, PDF_PAGE_H], 'portrait');

    bakePortfolioPageCanvas(PORTFOLIO_SURFACES[i].key, scratch, bakeCtx);
    writeSearchableTextLayer(doc, getSearchableEntriesForPage(pageNumber, projects, githubSyncedCount));

    const dataUrl = scratch.toDataURL('image/jpeg', 0.92);
    doc.addImage(dataUrl, 'JPEG', 0, 0, PDF_PAGE_W, PDF_PAGE_H, `p_${pageNumber}`, 'FAST');
  }

  const outline = doc.outline;
  outline.add(null, 'Cover — My Portfolio', { pageNumber: 1 });
  outline.add(null, '01. About Me & Index', { pageNumber: 2 });
  outline.add(null, '02. Major Projects & Achievements', { pageNumber: 4 });
  outline.add(null, '03. Dev Portfolio I (Paperfisher & FlappyBirdRL)', { pageNumber: 6 });
  outline.add(null, '04. Dev Portfolio II (Web, Desktop & Tools)', { pageNumber: 8 });
  outline.add(null, '05. Art & Design — Gallery Portal', { pageNumber: 10 });
  outline.add(null, '06. Journey — Sketchbooks to Scripts', { pageNumber: 12 });
  outline.add(null, '07. Journey — Tools & Reflection', { pageNumber: 14 });
  outline.add(null, '08. Journey — Night Studio & Principles', { pageNumber: 16 });
  outline.add(null, '09. Repository Index & 2027 Goals', { pageNumber: 18 });
  outline.add(null, 'Back Cover', { pageNumber: 20 });

  const arrayBuffer = doc.output('arraybuffer');
  const bytes = new Uint8Array(arrayBuffer);
  const blob = new Blob([bytes], { type: 'application/pdf' });

  scratch.width = 0;
  scratch.height = 0;

  return {
    bytes,
    blob,
    filename: 'varun-girishkrishna-portfolio.pdf',
    pageCount: PORTFOLIO_SURFACES.length,
  };
}
