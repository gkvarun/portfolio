import { PASSPORT_HOLDER, ProjectEntry, getDynamicAge } from '../data/passportData';
import {
  PAGE_TEX_H,
  PAGE_TEX_W,
  getPaperTextureTile,
  paintBlueLeatherBase,
} from '../three/passportPageBaker';

export type PortfolioSurfaceKey =
  | 'cover-front'
  | 'page-1'
  | 'page-2'
  | 'page-3'
  | 'page-4'
  | 'page-5'
  | 'page-6'
  | 'page-7'
  | 'page-8'
  | 'page-9'
  | 'page-10'
  | 'page-11'
  | 'page-12'
  | 'page-13'
  | 'page-14'
  | 'page-15'
  | 'page-16'
  | 'page-17'
  | 'page-18'
  | 'back-cover';

export type JournalImgKey =
  | 'sketchbook'
  | 'chennai'
  | 'coding'
  | 'charcoal'
  | 'papers'
  | 'tools'
  | 'artKoi'
  | 'artUnit02'
  | 'artExhale'
  | 'artPenguin'
  | 'paperfisherHome'
  | 'paperfisherTopical';

export interface PortfolioBakeContext {
  projects: ProjectEntry[];
  githubSyncedCount: number;
  portraitImg: HTMLImageElement | null;
  journalImgs: Record<JournalImgKey, HTMLImageElement | null>;
}

export const PORTFOLIO_SURFACES: Array<{ key: PortfolioSurfaceKey; label: string }> = [
  { key: 'cover-front', label: 'Cover — My Portfolio' },
  { key: 'page-1', label: 'About Me' },
  { key: 'page-2', label: 'Practice & Index' },
  { key: 'page-3', label: 'Major Projects & Achievements' },
  { key: 'page-4', label: 'Selected Milestones' },
  { key: 'page-5', label: 'Dev Portfolio I — Paperfisher' },
  { key: 'page-6', label: 'Dev Portfolio I — FlappyBirdRL' },
  { key: 'page-7', label: 'Dev Portfolio II — 9626_JS & AppHide' },
  { key: 'page-8', label: 'Dev Portfolio II — PaperSelect, Kinetic Art & Kanso' },
  { key: 'page-9', label: 'Art & Design — Brief' },
  { key: 'page-10', label: 'Art & Design — Gallery Portal' },
  { key: 'page-11', label: 'Journey — Ch. 01: Spark' },
  { key: 'page-12', label: 'Journey — Studio Pass' },
  { key: 'page-13', label: 'Journey — Ch. 02: Build' },
  { key: 'page-14', label: 'Journey — Ch. 02: Reflection' },
  { key: 'page-15', label: 'Journey — Ch. 03: Night Studio' },
  { key: 'page-16', label: 'Journey — Principles' },
  { key: 'page-17', label: 'Repository Index' },
  { key: 'page-18', label: '2027 Goals' },
  { key: 'back-cover', label: 'Back Cover — My Portfolio' },
];

// Ivory white interior palette + high-contrast ink and Crimson, Teal, Yellow accents
const IVORY = '#FAF7F0';
const SURFACE = '#F2EDE1';
const INK = '#0E100F';
const MUTED = '#4D514E';
const RULE = 'rgba(14, 16, 15, 0.16)';

const CRIMSON = '#D92642';
const CRIMSON_TXT = '#B81B34';
const CRIMSON_HI = '#FF5C75';
const TEAL = '#0D9488';
const TEAL_TXT = '#0A736A';
const TEAL_HI = '#2DD4BF';
const YELLOW = '#F4C430';
const YELLOW_TXT = '#9A6D00';
const YELLOW_HI = '#FFD84D';

// Minimum readable font size floor: 28px+
const M = 68;
const CONTENT_W = PAGE_TEX_W - M * 2;

/* -------------------------------------------------------------------------- */
/* TYPOGRAPHY & LAYOUT HELPERS (INSPIRED BY REFERENCE VIDEO FRAMES)            */
/* -------------------------------------------------------------------------- */

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
): number {
  const words = text.split(/\s+/);
  let line = '';
  let cy = y;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = words[i];
      cy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, cy);
    cy += lineHeight;
  }
  return cy;
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  x: number,
  y: number,
  w: number,
  h: number,
  r = 18,
  focusY = 0.35
) {
  ctx.save();
  roundRect(ctx, x, y, w, h, r);
  ctx.clip();
  if (!img || !img.complete || img.naturalWidth === 0) {
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, '#1B1F1D');
    g.addColorStop(1, '#2D312F');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
    return;
  }
  const imgAspect = img.naturalWidth / Math.max(1, img.naturalHeight);
  const boxAspect = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;
  if (imgAspect > boxAspect) {
    sw = img.naturalHeight * boxAspect;
    sx = (img.naturalWidth - sw) * 0.5;
  } else {
    sh = img.naturalWidth / boxAspect;
    sy = (img.naturalHeight - sh) * focusY;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  ctx.restore();
}

function drawPaper(
  ctx: CanvasRenderingContext2D,
  color: string,
  side: 'left' | 'right',
  dark = true
) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, PAGE_TEX_W, PAGE_TEX_H);

  const pat = ctx.createPattern(getPaperTextureTile(dark), 'repeat');
  if (pat) {
    ctx.save();
    ctx.globalAlpha = dark ? 0.35 : 0.45;
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, PAGE_TEX_W, PAGE_TEX_H);
    ctx.restore();
  }

  // Spine gutter shadow
  const gW = 128;
  if (side === 'left') {
    const g = ctx.createLinearGradient(PAGE_TEX_W - gW, 0, PAGE_TEX_W, 0);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.75, dark ? 'rgba(0,0,0,0.34)' : 'rgba(0,0,0,0.08)');
    g.addColorStop(1, dark ? 'rgba(0,0,0,0.68)' : 'rgba(0,0,0,0.24)');
    ctx.fillStyle = g;
    ctx.fillRect(PAGE_TEX_W - gW, 0, gW, PAGE_TEX_H);
  } else {
    const g = ctx.createLinearGradient(0, 0, gW, 0);
    g.addColorStop(0, dark ? 'rgba(0,0,0,0.68)' : 'rgba(0,0,0,0.24)');
    g.addColorStop(0.25, dark ? 'rgba(0,0,0,0.34)' : 'rgba(0,0,0,0.08)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, gW, PAGE_TEX_H);
  }
}

/** Signature curly-brace label from video frames f_01, f_02, f_07, f_10 */
function drawBraceLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  dark = true
) {
  ctx.font = '600 28px "IBM Plex Mono", monospace';
  const tw = ctx.measureText(text).width;
  const fg = dark ? IVORY : INK;
  const h = 64;
  const padX = 28;
  const cy = y + h / 2;

  ctx.save();
  ctx.strokeStyle = fg;
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Left curly brace '{'
  const lx = x + 10;
  ctx.beginPath();
  ctx.moveTo(lx + 10, y + 4);
  ctx.quadraticCurveTo(lx, y + 6, lx, y + 18);
  ctx.lineTo(lx, cy - 8);
  ctx.quadraticCurveTo(lx, cy, lx - 10, cy);
  ctx.quadraticCurveTo(lx, cy, lx, cy + 8);
  ctx.lineTo(lx, y + h - 18);
  ctx.quadraticCurveTo(lx, y + h - 6, lx + 10, y + h - 4);
  ctx.stroke();

  // Right curly brace '}'
  const rx = x + padX * 2 + tw + 10;
  ctx.beginPath();
  ctx.moveTo(rx - 10, y + 4);
  ctx.quadraticCurveTo(rx, y + 6, rx, y + 18);
  ctx.lineTo(rx, cy - 8);
  ctx.quadraticCurveTo(rx, cy, rx + 10, cy);
  ctx.quadraticCurveTo(rx, cy, rx, cy + 8);
  ctx.lineTo(rx, y + h - 18);
  ctx.quadraticCurveTo(rx, y + h - 6, rx - 10, y + h - 4);
  ctx.stroke();

  ctx.fillStyle = fg;
  ctx.textAlign = 'left';
  ctx.fillText(text, x + padX + 10, cy + 10);
  ctx.restore();
}

/** Signature pill-outlined button from video frames f_01, f_07, f_08, f_11 */
function drawOutlinePillButton(
  ctx: CanvasRenderingContext2D,
  label: string,
  x: number,
  y: number,
  w: number,
  h: number,
  strokeColor: string,
  textColor: string,
  fillColor?: string
) {
  ctx.save();
  roundRect(ctx, x, y, w, h, h / 2);
  if (fillColor) {
    ctx.fillStyle = fillColor;
    ctx.fill();
  }
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 3.5;
  ctx.stroke();

  ctx.fillStyle = textColor;
  ctx.font = '700 30px "Satoshi", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 10);
  ctx.textAlign = 'left';
  ctx.restore();
}

/** Overlapping colored ribbon headline banners from frames f_03, f_04, f_06 */
function drawRibbonText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  bg: string,
  fg: string,
  fontSize = 54
) {
  ctx.save();
  ctx.font = `700 ${fontSize}px "Satoshi", sans-serif`;
  const tw = ctx.measureText(text).width;
  const padX = 32;
  const h = fontSize + 36;

  ctx.shadowColor = 'rgba(14, 16, 15, 0.16)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = bg;
  roundRect(ctx, x, y, tw + padX * 2, h, 14);
  ctx.fill();

  ctx.shadowColor = 'transparent';
  ctx.fillStyle = fg;
  ctx.fillText(text, x + padX, y + h - 22);
  ctx.restore();
}

function drawHairlineHeader(
  ctx: CanvasRenderingContext2D,
  left: string,
  right: string,
  dark = true
) {
  const fg = dark ? IVORY : INK;
  ctx.font = '700 28px "Satoshi", sans-serif';
  ctx.fillStyle = fg;
  ctx.textAlign = 'left';
  ctx.fillText(left, M, 76);
  ctx.fillStyle = MUTED;
  ctx.font = '600 28px "IBM Plex Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(right, PAGE_TEX_W - M, 76);
  ctx.textAlign = 'left';
  ctx.fillStyle = RULE;
  ctx.fillRect(M, 98, CONTENT_W, 2);
}

function drawFooter(
  ctx: CanvasRenderingContext2D,
  textLeft: string,
  pageNum: string,
  side: 'left' | 'right',
  dark = false
) {
  const y = PAGE_TEX_H - 42;
  ctx.fillStyle = dark ? 'rgba(255, 252, 225, 0.16)' : RULE;
  ctx.fillRect(M, y - 46, CONTENT_W, 2);

  ctx.font = '600 28px "IBM Plex Mono", monospace';
  ctx.fillStyle = dark ? '#A3A8A4' : MUTED;
  if (side === 'left') {
    ctx.textAlign = 'left';
    ctx.fillText(pageNum, M, y);
    ctx.textAlign = 'right';
    ctx.fillText(textLeft, PAGE_TEX_W - M, y);
  } else {
    ctx.textAlign = 'left';
    ctx.fillText(textLeft, M, y);
    ctx.textAlign = 'right';
    ctx.fillText(pageNum, PAGE_TEX_W - M, y);
  }
  ctx.textAlign = 'left';
}

/* -------------------------------------------------------------------------- */
/* SCULPTED GRADIENT GEOMETRIC ORNAMENTS (REPLICATING FRAMES f_01–f_10)        */
/* -------------------------------------------------------------------------- */

function makeGrad(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  c1: string,
  c2: string
) {
  const g = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
  g.addColorStop(0, c1);
  g.addColorStop(1, c2);
  return g;
}

/** 4-petal sculpted flower/pinwheel from f_01 / f_03 */
function drawPinwheelGlyph(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  c1: string,
  c2: string,
  angle = 0.2
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.fillStyle = makeGrad(ctx, 0, 0, r, c1, c2);
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2);
    ctx.beginPath();
    ctx.ellipse(r * 0.44, 0, r * 0.52, r * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/** Sculpted starburst from f_02 */
function drawStarburstGlyph(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  c1: string,
  c2: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = makeGrad(ctx, 0, 0, r, c1, c2);
  ctx.lineWidth = r * 0.24;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 4);
    ctx.beginPath();
    ctx.moveTo(-r * 0.85, 0);
    ctx.lineTo(r * 0.85, 0);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

/** Sculpted curvy ribbon squiggle overlapping letters (f_01 / f_02) */
function drawRibbonSquiggle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  c1: string,
  c2: string,
  angle = -0.3
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.strokeStyle = makeGrad(ctx, 0, 0, w, c1, c2);
  ctx.lineWidth = w * 0.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-w * 0.55, w * 0.16);
  ctx.bezierCurveTo(-w * 0.25, -w * 0.42, -w * 0.05, w * 0.42, w * 0.15, -w * 0.12);
  ctx.bezierCurveTo(w * 0.32, -w * 0.48, w * 0.48, w * 0.24, w * 0.6, -w * 0.08);
  ctx.stroke();
  ctx.restore();
}

/** Sculpted U-arch emblem from f_08 ("Scroll") */
function drawArchEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  c1: string,
  c2: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = makeGrad(ctx, 0, 0, r, c1, c2);
  ctx.lineWidth = r * 0.66;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-r * 0.62, r * 0.45);
  ctx.lineTo(-r * 0.62, -r * 0.15);
  ctx.arc(0, -r * 0.15, r * 0.62, Math.PI, 0, false);
  ctx.lineTo(r * 0.62, r * 0.45);
  ctx.stroke();
  ctx.restore();
}

/** Rounded square + overlapping circle emblem from f_09 ("SVG") */
function drawSvgNodeEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  c1: string,
  c2: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = makeGrad(ctx, 0, 0, r, c1, c2);
  roundRect(ctx, -r * 0.62, -r * 0.9, r * 1.48, r * 1.48, r * 0.18);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-r * 0.42, r * 0.44, r * 0.56, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** 5-square checkerboard X emblem from f_10 ("UI Interactions") */
function drawCheckerXEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  c1: string,
  c2: string
) {
  const s = size / 3;
  const x0 = cx - size / 2;
  const y0 = cy - size / 2;
  const coords = [
    [0, 0],
    [2, 0],
    [1, 1],
    [0, 2],
    [2, 2],
  ];
  coords.forEach(([col, row]) => {
    const bx = x0 + col * s;
    const by = y0 + row * s;
    ctx.fillStyle = makeGrad(ctx, bx + s / 2, by + s / 2, s * 0.85, c1, c2);
    ctx.fillRect(bx, by, s + 1, s + 1);
  });
}

/** Donut torus ring from f_03 */
function drawRingGlyph(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  c1: string,
  c2: string
) {
  ctx.save();
  ctx.strokeStyle = makeGrad(ctx, cx, cy, r, c1, c2);
  ctx.lineWidth = r * 0.38;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** Hourglass bowtie from f_03 */
function drawBowtieGlyph(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  c1: string,
  c2: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = makeGrad(ctx, 0, 0, r, c1, c2);
  ctx.beginPath();
  ctx.moveTo(-r * 0.7, -r * 0.8);
  ctx.lineTo(r * 0.7, -r * 0.8);
  ctx.lineTo(0, 0);
  ctx.lineTo(r * 0.7, r * 0.8);
  ctx.lineTo(-r * 0.7, r * 0.8);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Single sculpted 2-column tool row matching frames f_08–f_10 */
function drawFeatureRow(
  ctx: CanvasRenderingContext2D,
  y: number,
  accent: string,
  title: string,
  desc: string,
  ctaLabel: string | null,
  drawEmblem: () => void,
  dark = false
) {
  drawEmblem();
  ctx.fillStyle = accent;
  ctx.font = '700 44px "Satoshi", sans-serif';
  ctx.fillText(title, 344, y + 66);

  ctx.fillStyle = dark ? IVORY : INK;
  ctx.font = '500 38px "Satoshi", sans-serif';
  wrapText(ctx, desc, 344, y + 126, PAGE_TEX_W - 344 - M, 48);

  if (ctaLabel) {
    drawOutlinePillButton(ctx, ctaLabel, 344, y + 216, 260, 62, dark ? IVORY : INK, dark ? IVORY : INK);
  }
}

export function bakePortfolioPageCanvas(
  key: PortfolioSurfaceKey,
  canvas: HTMLCanvasElement,
  ctxData: PortfolioBakeContext
): void {
  canvas.width = PAGE_TEX_W;
  canvas.height = PAGE_TEX_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, PAGE_TEX_W, PAGE_TEX_H);

  const age = getDynamicAge();
  const photos = ctxData.journalImgs;
  const findProj = (repoName: string): ProjectEntry =>
    ctxData.projects.find((p) => p.repoName.toLowerCase() === repoName.toLowerCase()) ||
    ctxData.projects[0];

  /* ------------------------------------------------------------------------ */
  /* OUTER COVERS (BLUE VORONOI LEATHER PRESERVED)                             */
  /* ------------------------------------------------------------------------ */
  if (key === 'cover-front') {
    paintBlueLeatherBase(ctx, 'left');

    ctx.fillStyle = 'rgba(245, 248, 255, 0.94)';
    ctx.font = '600 32px "IBM Plex Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText('2026', PAGE_TEX_W - 68, 120);

    const foil = ctx.createLinearGradient(PAGE_TEX_W * 0.25, 65, PAGE_TEX_W * 0.78, 260);
    foil.addColorStop(0, '#FFFFFF');
    foil.addColorStop(0.42, '#DCE6FA');
    foil.addColorStop(0.75, '#BAC8E6');
    foil.addColorStop(1, '#F6FAFF');
    ctx.fillStyle = foil;
    ctx.textAlign = 'center';
    ctx.font = '900 94px "Satoshi", sans-serif';
    ctx.fillText('MY', PAGE_TEX_W / 2 + 16, 176);
    ctx.fillText('PORTFOLIO', PAGE_TEX_W / 2 + 16, 262);

    const cols = 19;
    const rows = 18;
    const crestSize = 456;
    const startX = PAGE_TEX_W / 2 + 16 - crestSize / 2;
    const startY = PAGE_TEX_H / 2 - crestSize / 2 + 28;
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const x = col / (cols - 1);
        const y = row / (rows - 1);
        const inTop =
          y >= 0.06 &&
          y <= 0.47 &&
          x >= 0.06 &&
          x <= 0.94 &&
          !(y < 0.17 && x < 0.18) &&
          !(y > 0.37 && x > 0.72) &&
          y - 0.14 * (1 - x) <= 0.44 &&
          y + 0.35 * x >= 0.12;
        const diagGap = Math.abs(y - (0.64 - 0.38 * x)) < 0.075;
        const inBottom =
          y >= 0.52 &&
          y <= 0.94 &&
          x >= 0.06 &&
          x <= 0.94 &&
          !(y < 0.62 && x < 0.25) &&
          !(y > 0.83 && x > 0.82);

        if ((inTop || inBottom) && !diagGap) {
          const shine = 0.78 + 0.22 * ((x + (1 - y)) / 2);
          ctx.fillStyle = `rgba(244, 248, 255, ${shine.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(startX + col * 25.2, startY + row * 25.2, 8.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    ctx.fillStyle = '#ECF2FF';
    ctx.font = '600 30px "IBM Plex Mono", monospace';
    ctx.fillText('ART · DESIGN · DEV', PAGE_TEX_W / 2 + 16, PAGE_TEX_H - 138);
    ctx.font = '700 32px "IBM Plex Mono", monospace';
    ctx.fillText(PASSPORT_HOLDER.fullName.toUpperCase(), PAGE_TEX_W / 2 + 16, PAGE_TEX_H - 86);
    return;
  }

  if (key === 'back-cover') {
    paintBlueLeatherBase(ctx, 'right');

    const cols = 19;
    const rows = 18;
    const crestSize = 240;
    const startX = PAGE_TEX_W / 2 - 16 - crestSize / 2;
    const startY = PAGE_TEX_H / 2 - crestSize / 2;
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const x = col / (cols - 1);
        const y = row / (rows - 1);
        const inTop =
          y >= 0.06 &&
          y <= 0.47 &&
          x >= 0.06 &&
          x <= 0.94 &&
          !(y < 0.17 && x < 0.18) &&
          !(y > 0.37 && x > 0.72);
        const diagGap = Math.abs(y - (0.64 - 0.38 * x)) < 0.075;
        const inBottom =
          y >= 0.52 && y <= 0.94 && x >= 0.06 && x <= 0.94 && !(y < 0.62 && x < 0.25);
        if ((inTop || inBottom) && !diagGap) {
          ctx.fillStyle = 'rgba(7, 16, 42, 0.72)';
          ctx.beginPath();
          ctx.arc(startX + col * 13.2, startY + row * 13.2, 4.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    ctx.fillStyle = 'rgba(220, 232, 255, 0.90)';
    ctx.font = '700 32px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('GKVARUN · MY PORTFOLIO', PAGE_TEX_W / 2 - 16, PAGE_TEX_H - 110);
    ctx.fillStyle = 'rgba(186, 208, 248, 0.68)';
    ctx.font = '600 28px "IBM Plex Mono", monospace';
    ctx.fillText('CHENNAI · 2026–2027', PAGE_TEX_W / 2 - 16, PAGE_TEX_H - 60);
    return;
  }

  switch (key) {
    /* ---------------------------------------------------------------------- */
    /* SPREAD 01 — HERO & STATEMENT / INDEX (IVORY WHITE)                      */
    /* ---------------------------------------------------------------------- */
    case 'page-1': {
      drawPaper(ctx, IVORY, 'left', false);
      drawHairlineHeader(ctx, 'GKVARUN', '01 / ABOUT', false);

      // Sculpted pinwheel over line 1
      drawPinwheelGlyph(ctx, 294, 212, 86, YELLOW, CRIMSON, 0.24);

      // Asymmetric oversized hero typography in crisp dark ink
      ctx.fillStyle = INK;
      ctx.font = '700 144px "Satoshi", sans-serif';
      ctx.fillText('Design', M, 356);
      ctx.fillText('anything', 228, 496);

      // Sculpted ribbon overlapping the second word
      drawRibbonSquiggle(ctx, 512, 514, 128, TEAL_HI, TEAL, -0.35);

      // Clean portrait frame beside compact specs (dynamic age, NO birthday)
      drawCoverImage(ctx, ctxData.portraitImg, M, 588, 306, 350, 22, 0.24);
      ctx.strokeStyle = RULE;
      ctx.lineWidth = 3;
      roundRect(ctx, M, 588, 306, 350, 22);
      ctx.stroke();

      drawBraceLabel(ctx, `Age ${age} · Chennai`, 420, 616, false);
      ctx.fillStyle = INK;
      ctx.font = '600 42px "Satoshi", sans-serif';
      wrapText(
        ctx,
        'Student, artist & builder crafting clear visuals and sharp software.',
        420,
        742,
        PAGE_TEX_W - 420 - M,
        52
      );

      // Clickable GitHub outline pill button (App.tsx hotspot: 68, 1180, 880, 88)
      const ghY = 1180;
      const ghW = PAGE_TEX_W - 144;
      roundRect(ctx, M, ghY, ghW, 88, 44);
      ctx.fillStyle = SURFACE;
      ctx.fill();
      ctx.strokeStyle = TEAL;
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.font = '600 32px "IBM Plex Mono", monospace';
      ctx.fillText(`github.com/${PASSPORT_HOLDER.handle}`, M + 42, ghY + 55);
      ctx.fillStyle = TEAL_TXT;
      ctx.textAlign = 'right';
      ctx.font = '700 32px "Satoshi", sans-serif';
      ctx.fillText('Open GitHub  ↗', M + ghW - 42, ghY + 55);
      ctx.textAlign = 'left';

      drawBraceLabel(ctx, `Varun Girishkrishna · ${ctxData.githubSyncedCount} repos`, M, 1020, false);

      drawFooter(ctx, 'ABOUT', '02', 'left', false);
      break;
    }

    case 'page-2': {
      drawPaper(ctx, IVORY, 'right', false);

      drawBraceLabel(ctx, 'Practice', M, 76, false);
      drawStarburstGlyph(ctx, 796, 174, 58, YELLOW, CRIMSON);
      drawRingGlyph(ctx, 880, 290, 34, TEAL_HI, TEAL);

      // Large editorial statement with ONE accented word
      ctx.font = '600 58px "Satoshi", sans-serif';
      ctx.fillStyle = INK;
      ctx.fillText('Turning sketches and', M, 276);
      ctx.fillText('ideas into ', M, 352);
      const preW = ctx.measureText('ideas into ').width;
      ctx.fillStyle = TEAL_TXT;
      ctx.fillText('living', M + preW, 352);
      const liveW = ctx.measureText('living').width;
      ctx.fillStyle = INK;
      ctx.fillText(' art', M + preW + liveW, 352);
      ctx.fillText('and working code.', M, 428);

      ctx.fillStyle = RULE;
      ctx.fillRect(M, 496, CONTENT_W, 2);

      // Color-coded multi-column directory index
      const cols: Array<{ title: string; color: string; items: string[] }> = [
        { title: 'Profile', color: TEAL_TXT, items: ['01 · About Me', '02 · Key Wins', '09 · 2027 Goals'] },
        { title: 'Build', color: YELLOW_TXT, items: ['03 · Dev I', '04 · Dev II', '09 · Repo Index'] },
        { title: 'Craft', color: CRIMSON_TXT, items: ['05 · Gallery', '06 · Spark', '08 · Studio'] },
      ];
      cols.forEach((col, i) => {
        const cx = M + i * 304;
        ctx.fillStyle = col.color;
        ctx.font = '700 32px "Satoshi", sans-serif';
        ctx.fillText(col.title, cx, 576);
        col.items.forEach((it, j) => {
          ctx.fillStyle = INK;
          ctx.font = '500 30px "Satoshi", sans-serif';
          ctx.fillText(it, cx, 646 + j * 64);
        });
      });

      drawRibbonText(ctx, 'Art + Design', M, 940, CRIMSON, IVORY, 54);
      drawRibbonText(ctx, 'And Working Code.', M + 96, 1028, YELLOW, INK, 54);

      drawFooter(ctx, 'INDEX', '03', 'right', false);
      break;
    }

    /* ---------------------------------------------------------------------- */
    /* SPREAD 02 — KEY WINS & MILESTONES                                       */
    /* ---------------------------------------------------------------------- */
    case 'page-3': {
      drawPaper(ctx, IVORY, 'left', false);
      drawBraceLabel(ctx, 'Highlights', M, 68, false);

      drawRingGlyph(ctx, 640, 260, 62, TEAL_HI, TEAL);
      drawBowtieGlyph(ctx, 738, 430, 44, CRIMSON_HI, CRIMSON);
      drawPinwheelGlyph(ctx, 846, 300, 74, YELLOW, CRIMSON, 0.45);

      drawRibbonText(ctx, 'Major Work', M, 206, TEAL, IVORY, 56);
      drawRibbonText(ctx, 'Built in 2026', M + 80, 294, YELLOW, INK, 56);

      ctx.fillStyle = INK;
      ctx.font = '500 40px "Satoshi", sans-serif';
      wrapText(
        ctx,
        'From streaming exam corpora to reinforcement learning agents.',
        M,
        466,
        540,
        52
      );

      const stats = [
        { n: '28.7K', l: 'Questions', c: TEAL_TXT },
        { n: String(ctxData.githubSyncedCount), l: 'Public Repos', c: YELLOW_TXT },
        { n: '1,968', l: 'Papers', c: CRIMSON_TXT },
        { n: '13', l: 'DQN Inputs', c: INK },
      ];
      stats.forEach((s, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const sx = M + col * 462;
        const sy = 678 + row * 280;
        ctx.fillStyle = RULE;
        ctx.fillRect(sx, sy, 420, 2);
        ctx.fillStyle = s.c;
        ctx.font = '700 108px "Satoshi", sans-serif';
        ctx.fillText(s.n, sx, sy + 124);
        ctx.fillStyle = MUTED;
        ctx.font = '600 30px "IBM Plex Mono", monospace';
        ctx.fillText(s.l, sx, sy + 184);
      });

      drawFooter(ctx, 'WINS', '04', 'left', false);
      break;
    }

    case 'page-4': {
      drawPaper(ctx, IVORY, 'right', false);
      drawBraceLabel(ctx, 'Milestones', M, 68, false);

      drawFeatureRow(
        ctx,
        196,
        TEAL_TXT,
        'Paperfisher',
        'Past-paper & topical site built on a 28,723-question dataset.',
        null,
        () => drawArchEmblem(ctx, 190, 326, 98, TEAL_HI, TEAL)
      );
      ctx.fillStyle = RULE;
      ctx.fillRect(M, 526, CONTENT_W, 2);

      drawFeatureRow(
        ctx,
        566,
        YELLOW_TXT,
        'FlappyBirdRL',
        'Autonomous DQN agent driven by 13 spatial inputs.',
        null,
        () => drawSvgNodeEmblem(ctx, 190, 696, 96, YELLOW, CRIMSON)
      );
      ctx.fillStyle = RULE;
      ctx.fillRect(M, 896, CONTENT_W, 2);

      drawFeatureRow(
        ctx,
        936,
        CRIMSON_TXT,
        'AppHide & Tools',
        'Biometric Windows locker, JS study guide & MV3 opener.',
        null,
        () => drawCheckerXEmblem(ctx, 190, 1066, 176, CRIMSON, TEAL)
      );

      drawFooter(ctx, 'HIGHLIGHTS', '05', 'right', false);
      break;
    }

    /* ---------------------------------------------------------------------- */
    /* SPREAD 03 — DEV PORTFOLIO I (SHOWCASE ON IVORY)                         */
    /* ---------------------------------------------------------------------- */
    case 'page-5': {
      drawPaper(ctx, IVORY, 'left', false);
      drawHairlineHeader(ctx, 'Dev I', '03 / WEB APP', false);

      ctx.fillStyle = INK;
      ctx.font = '700 108px "Satoshi", sans-serif';
      ctx.fillText('Paperfisher', M, 232);

      // Helper to render crisp uncropped 1280x820 app screenshot cards
      const drawAppShot = (
        img: HTMLImageElement | null,
        sx: number,
        sy: number,
        sw: number,
        sh: number,
        ringIvory: boolean
      ) => {
        ctx.save();
        ctx.shadowColor = 'rgba(14, 16, 15, 0.24)';
        ctx.shadowBlur = ringIvory ? 28 : 18;
        ctx.shadowOffsetY = ringIvory ? 12 : 8;
        if (ringIvory) {
          ctx.fillStyle = IVORY;
          roundRect(ctx, sx - 6, sy - 6, sw + 12, sh + 12, 22);
          ctx.fill();
        }
        ctx.fillStyle = '#0D0E10';
        roundRect(ctx, sx, sy, sw, sh, 16);
        ctx.fill();
        ctx.restore();

        ctx.save();
        roundRect(ctx, sx, sy, sw, sh, 16);
        ctx.clip();
        if (img && img.complete && img.naturalWidth > 0) {
          ctx.drawImage(img, sx, sy, sw, sh);
        }
        ctx.restore();

        ctx.strokeStyle = 'rgba(14, 16, 15, 0.22)';
        ctx.lineWidth = 2.5;
        roundRect(ctx, sx, sy, sw, sh, 16);
        ctx.stroke();
      };

      // Layered screenshots: Paper Finder (top-left) + Topical Bank (bottom-right)
      drawAppShot(photos.paperfisherHome, M, 268, 690, 442, false);
      drawAppShot(photos.paperfisherTopical, M + 198, 418, 690, 442, true);

      ctx.fillStyle = TEAL_TXT;
      ctx.font = '700 40px "Satoshi", sans-serif';
      ctx.fillText('Past Papers & Topical Bank', M, 922);
      drawBraceLabel(ctx, 'Includes 28,723-Q Dataset', M, 956, false);

      ctx.fillStyle = MUTED;
      ctx.font = '500 32px "Satoshi", sans-serif';
      wrapText(
        ctx,
        'Cambridge past-paper finder, topical bank & worksheet builder built on an analysed dataset.',
        M,
        1060,
        CONTENT_W,
        42
      );

      // Dual clickable pill buttons (App.tsx hotspots: beta x=68 w=456, github x=548 w=400, y=1170 h=72)
      drawOutlinePillButton(
        ctx,
        'Beta Site  ↗',
        M,
        1170,
        456,
        72,
        TEAL,
        IVORY,
        TEAL
      );
      drawOutlinePillButton(
        ctx,
        'GitHub  ↗',
        M + 480,
        1170,
        400,
        72,
        TEAL,
        INK,
        SURFACE
      );

      drawFooter(ctx, 'DEV I', '06', 'left', false);
      break;
    }

    case 'page-6': {
      const rl = findProj('FlappyBirdRL');
      drawPaper(ctx, IVORY, 'right', false);
      drawHairlineHeader(ctx, 'Dev I', '03 / RL AGENT', false);

      drawCoverImage(ctx, photos.coding, M, 244, CONTENT_W, 592, 24, 0.4);
      ctx.strokeStyle = RULE;
      ctx.lineWidth = 3;
      roundRect(ctx, M, 244, CONTENT_W, 592, 24);
      ctx.stroke();

      ctx.fillStyle = INK;
      ctx.font = '700 108px "Satoshi", sans-serif';
      ctx.fillText('FlappyDQN', M, 232);

      ctx.fillStyle = YELLOW_TXT;
      ctx.font = '700 40px "Satoshi", sans-serif';
      ctx.fillText('Deep Q-Network Agent', M, 916);
      drawBraceLabel(ctx, 'Python · 13 State Inputs', M, 950, false);

      ctx.fillStyle = MUTED;
      ctx.font = '500 36px "Satoshi", sans-serif';
      wrapText(ctx, 'Autonomous neural flight separating physics and training.', M, 1080, CONTENT_W, 46);

      // Clickable pill button (App.tsx hotspot: 68, 1170, 880, 72)
      drawOutlinePillButton(
        ctx,
        `Explore ${rl.repoName}  ↗`,
        M,
        1170,
        PAGE_TEX_W - 144,
        72,
        YELLOW,
        INK,
        SURFACE
      );

      drawFooter(ctx, 'DEV I', '07', 'right', false);
      break;
    }

    /* ---------------------------------------------------------------------- */
    /* SPREAD 04 — DEV PORTFOLIO II (CLEAN HAIRLINE CARDS ON IVORY)            */
    /* ---------------------------------------------------------------------- */
    case 'page-7': {
      const js = findProj('9626_JS');
      const ah = findProj('AppHide');
      drawPaper(ctx, IVORY, 'left', false);
      drawHairlineHeader(ctx, 'Dev II', '04 / TOOLS', false);

      const drawCard = (
        y: number,
        num: string,
        title: string,
        tag: string,
        repo: string,
        accentText: string,
        drawGlyph: () => void
      ) => {
        const w = PAGE_TEX_W - 144;
        ctx.fillStyle = SURFACE;
        roundRect(ctx, M, y, w, 488, 24);
        ctx.fill();
        ctx.strokeStyle = RULE;
        ctx.lineWidth = 2.5;
        roundRect(ctx, M, y, w, 488, 24);
        ctx.stroke();

        drawGlyph();

        ctx.fillStyle = accentText;
        ctx.font = '600 30px "IBM Plex Mono", monospace';
        ctx.fillText(`{ ${num} }`, 102, y + 86);

        ctx.fillStyle = INK;
        ctx.font = '700 84px "Satoshi", sans-serif';
        ctx.fillText(title, 102, y + 204);

        ctx.fillStyle = MUTED;
        ctx.font = '500 36px "Satoshi", sans-serif';
        ctx.fillText(tag, 102, y + 276);

        // Underlined repo link (aligned with App.tsx hotspots: 92, 558/1080, 640, 50)
        const ghLabel = `github.com/gkvarun/${repo} ↗`;
        ctx.fillStyle = accentText;
        ctx.font = '600 28px "IBM Plex Mono", monospace';
        ctx.fillText(ghLabel, 102, y + 448);
        const lw = ctx.measureText(ghLabel).width;
        ctx.fillRect(102, y + 458, lw, 2.5);
      };

      drawCard(140, '03', '9626 JS', 'Cambridge Paper 4 reference.', js.repoName, TEAL_TXT, () =>
        drawSvgNodeEmblem(ctx, 796, 316, 72, TEAL_HI, TEAL)
      );
      drawCard(662, '04', 'AppHide', 'Biometric Windows locker.', ah.repoName, CRIMSON_TXT, () =>
        drawCheckerXEmblem(ctx, 796, 838, 134, CRIMSON, YELLOW)
      );

      drawFooter(ctx, 'DEV II', '08', 'left', false);
      break;
    }

    case 'page-8': {
      const ps = findProj('PaperSelect-V1.0');
      const po = findProj('portfolio');
      const ka = findProj('Kanso');
      drawPaper(ctx, IVORY, 'right', false);

      ctx.fillStyle = INK;
      ctx.font = '700 72px "Satoshi", sans-serif';
      ctx.fillText('More Tools', M, 132);
      ctx.fillStyle = RULE;
      ctx.fillRect(M, 160, CONTENT_W, 2);

      const compact = [
        { num: '05', title: 'PaperSelect', tag: 'Chrome MV3 PDF opener', p: ps, accentText: YELLOW_TXT, fill: YELLOW, fg: INK },
        { num: '06', title: 'Kinetic Art', tag: 'Poster & motion archive', p: po, accentText: CRIMSON_TXT, fill: CRIMSON, fg: IVORY },
        { num: '07', title: 'Kanso', tag: 'Minimal design study', p: ka, accentText: TEAL_TXT, fill: TEAL, fg: IVORY },
      ];
      let cy = 196;
      compact.forEach(({ num, title, tag, p, accentText, fill, fg }, idx) => {
        const w = PAGE_TEX_W - 144;
        ctx.fillStyle = SURFACE;
        roundRect(ctx, M, cy, w, 304, 22);
        ctx.fill();
        ctx.strokeStyle = RULE;
        ctx.lineWidth = 2.5;
        roundRect(ctx, M, cy, w, 304, 22);
        ctx.stroke();

        if (idx === 0) drawRingGlyph(ctx, M + w - 110, cy + 122, 46, YELLOW, CRIMSON);
        if (idx === 1) drawPinwheelGlyph(ctx, M + w - 110, cy + 122, 54, CRIMSON, YELLOW, 0.2);
        if (idx === 2) drawArchEmblem(ctx, M + w - 110, cy + 128, 48, TEAL_HI, TEAL);

        ctx.fillStyle = accentText;
        ctx.font = '600 28px "IBM Plex Mono", monospace';
        ctx.fillText(`{ ${num} }`, 108, cy + 68);

        ctx.fillStyle = INK;
        ctx.font = '700 62px "Satoshi", sans-serif';
        ctx.fillText(title, 108, cy + 144);

        ctx.fillStyle = MUTED;
        ctx.font = '500 32px "Satoshi", sans-serif';
        ctx.fillText(tag, 108, cy + 196);

        // Clickable repo link (aligned with App.tsx hotspot: 102, cy+236, 680, 48)
        const shortLabel = `/${p.repoName} ↗`;
        ctx.fillStyle = accentText;
        ctx.font = '600 28px "IBM Plex Mono", monospace';
        ctx.fillText(shortLabel, 108, cy + 272);
        const lw = ctx.measureText(shortLabel).width;
        ctx.fillRect(108, cy + 280, lw, 2.5);

        if (p.liveUrl) {
          const pillX = M + w - 200;
          const pillY = cy + 236;
          drawOutlinePillButton(ctx, 'LIVE ↗', pillX, pillY, 174, 48, fill, fg, fill);
        }
        cy += 332;
      });

      drawFooter(ctx, 'DEV II', '09', 'right', false);
      break;
    }

    /* ---------------------------------------------------------------------- */
    /* SPREAD 05 — ART & DESIGN BRIEF & GALLERY PORTAL (IVORY WHITE)           */
    /* ---------------------------------------------------------------------- */
    case 'page-9': {
      drawPaper(ctx, IVORY, 'left', false);
      drawBraceLabel(ctx, 'Art & Design', M, 68, false);

      drawPinwheelGlyph(ctx, 796, 286, 92, CRIMSON, YELLOW, 0.35);

      ctx.fillStyle = INK;
      ctx.font = '700 128px "Satoshi", sans-serif';
      ctx.fillText('Paper', M, 280);
      ctx.fillText('first.', M, 404);

      drawCoverImage(ctx, photos.sketchbook, M, 492, CONTENT_W, 434, 24, 0.42);
      ctx.strokeStyle = RULE;
      ctx.lineWidth = 3;
      roundRect(ctx, M, 492, CONTENT_W, 434, 24);
      ctx.stroke();

      ctx.fillStyle = INK;
      ctx.font = '600 44px "Satoshi", sans-serif';
      wrapText(ctx, 'Drawing shapes contrast, rhythm, and every digital detail.', M, 1018, CONTENT_W, 56);

      drawBraceLabel(ctx, 'Ink · Charcoal · Typography', M, 1146, false);

      drawFooter(ctx, 'ART & DESIGN', '10', 'left', false);
      break;
    }

    case 'page-10': {
      drawPaper(ctx, IVORY, 'right', false);
      drawHairlineHeader(ctx, 'Gallery', '05 / PORTAL', false);

      ctx.fillStyle = INK;
      ctx.font = '700 92px "Satoshi", sans-serif';
      ctx.fillText('Showcase', M, 224);

      // 2x2 framed artwork preview grid
      const gx = M;
      const gy = 270;
      const gap = 22;
      const cw = (CONTENT_W - gap) / 2;
      const ch = 374;
      const tiles: Array<[HTMLImageElement | null, number, number, number]> = [
        [photos.artKoi, gx, gy, 0.45],
        [photos.artUnit02, gx + cw + gap, gy, 0.25],
        [photos.artExhale, gx, gy + ch + gap, 0.35],
        [photos.artPenguin, gx + cw + gap, gy + ch + gap, 0.45],
      ];
      tiles.forEach(([img, tx, ty, fy]) => {
        drawCoverImage(ctx, img, tx, ty, cw, ch, 20, fy);
        ctx.strokeStyle = RULE;
        ctx.lineWidth = 2.5;
        roundRect(ctx, tx, ty, cw, ch, 20);
        ctx.stroke();
      });

      // Clickable gallery portal pill button (App.tsx hotspot: 68, 1096, 880, 110)
      drawOutlinePillButton(
        ctx,
        'Enter Gallery  →',
        M,
        1096,
        PAGE_TEX_W - 144,
        110,
        CRIMSON,
        IVORY,
        CRIMSON
      );

      drawFooter(ctx, 'PORTAL', '11', 'right', false);
      break;
    }

    /* ---------------------------------------------------------------------- */
    /* SPREADS 06–08 — JOURNEY (ALL IVORY WHITE)                               */
    /* ---------------------------------------------------------------------- */
    case 'page-11': {
      drawPaper(ctx, IVORY, 'left', false);
      drawBraceLabel(ctx, 'Journey · Draft', M, 68, false);

      // Subtle kinetic oversized word behind foreground ribbons
      ctx.fillStyle = 'rgba(14, 16, 15, 0.08)';
      ctx.font = '700 220px "Satoshi", sans-serif';
      ctx.fillText('spark', 180, 444);

      drawRibbonText(ctx, 'Margin sketches', M, 286, YELLOW, INK, 54);
      drawRibbonText(ctx, 'into living apps.', M + 74, 376, TEAL, IVORY, 54);

      drawCoverImage(ctx, photos.sketchbook, M, 524, CONTENT_W, 470, 24, 0.42);
      ctx.strokeStyle = RULE;
      ctx.lineWidth = 3;
      roundRect(ctx, M, 524, CONTENT_W, 470, 24);
      ctx.stroke();
      drawStarburstGlyph(ctx, 840, 200, 48, CRIMSON, YELLOW);

      ctx.fillStyle = MUTED;
      ctx.font = '500 38px "Satoshi", sans-serif';
      wrapText(ctx, 'How drawing on paper sparked a love for building.', M, 1084, CONTENT_W, 50);

      drawFooter(ctx, 'JOURNEY', '12', 'left', false);
      break;
    }

    case 'page-12': {
      drawPaper(ctx, IVORY, 'right', false);
      drawBraceLabel(ctx, 'Studio Pass · 2026', M, 68, false);

      drawCoverImage(ctx, photos.chennai, M, 196, CONTENT_W, 480, 24, 0.35);
      ctx.strokeStyle = RULE;
      ctx.lineWidth = 3;
      roundRect(ctx, M, 196, CONTENT_W, 480, 24);
      ctx.stroke();

      ctx.fillStyle = INK;
      ctx.font = '700 116px "Satoshi", sans-serif';
      ctx.fillText('MAA → WWW', M, 816);

      ctx.fillStyle = RULE;
      ctx.fillRect(M, 864, CONTENT_W, 2);

      const fields = [
        ['Name', 'Varun Girish'],
        ['Base', 'Chennai, India'],
        ['Handle', '@gkvarun'],
      ];
      fields.forEach(([k, v], i) => {
        const fx = M + i * 304;
        ctx.fillStyle = MUTED;
        ctx.font = '600 28px "IBM Plex Mono", monospace';
        ctx.fillText(k, fx, 938);
        ctx.fillStyle = INK;
        ctx.font = '700 34px "Satoshi", sans-serif';
        ctx.fillText(v, fx, 994);
      });

      drawRibbonText(ctx, 'Art · Design · Code', M, 1094, CRIMSON, IVORY, 44);

      drawFooter(ctx, 'JOURNEY', '13', 'right', false);
      break;
    }

    case 'page-13': {
      drawPaper(ctx, IVORY, 'left', false);
      drawBraceLabel(ctx, 'Ch. 02 · Draft', M, 68, false);

      drawRibbonText(ctx, 'Real school days.', M, 200, TEAL, IVORY, 54);
      drawRibbonText(ctx, 'Real working tools.', M + 68, 290, CRIMSON, IVORY, 54);

      drawCoverImage(ctx, photos.papers, M, 456, CONTENT_W, 500, 24, 0.4);
      ctx.strokeStyle = RULE;
      ctx.lineWidth = 3;
      roundRect(ctx, M, 456, CONTENT_W, 500, 24);
      ctx.stroke();
      drawBowtieGlyph(ctx, 846, 178, 42, YELLOW, CRIMSON);

      ctx.fillStyle = INK;
      ctx.font = '500 40px "Satoshi", sans-serif';
      wrapText(ctx, 'Building fast utilities to simplify studying and revision.', M, 1054, CONTENT_W, 52);

      drawFooter(ctx, 'JOURNEY', '14', 'left', false);
      break;
    }

    case 'page-14': {
      drawPaper(ctx, IVORY, 'right', false);
      drawBraceLabel(ctx, 'Reflection · Draft', M, 68, false);

      drawStarburstGlyph(ctx, 200, 326, 56, TEAL, YELLOW);

      ctx.font = '600 72px "Satoshi", sans-serif';
      ctx.fillStyle = INK;
      ctx.fillText('Leave room to', M, 514);
      ctx.fillStyle = YELLOW_TXT;
      ctx.fillText('wonder', M, 604);
      const ww = ctx.measureText('wonder').width;
      ctx.fillStyle = INK;
      ctx.fillText('.', M + ww, 604);
      ctx.fillText('Design invites', M, 694);
      ctx.fillText('people to slow', M, 784);
      ctx.fillText('down.', M, 874);

      drawRibbonSquiggle(ctx, 640, 886, 128, CRIMSON, YELLOW, -0.2);

      ctx.fillStyle = MUTED;
      ctx.font = '500 34px "IBM Plex Mono", monospace';
      ctx.fillText('{ Craft note · 2026 }', M, 1094);

      drawFooter(ctx, 'JOURNEY', '15', 'right', false);
      break;
    }

    case 'page-15': {
      drawPaper(ctx, IVORY, 'left', false);
      drawBraceLabel(ctx, 'Ch. 03 · Draft', M, 68, false);

      ctx.fillStyle = INK;
      ctx.font = '700 108px "Satoshi", sans-serif';
      ctx.fillText('Night', M, 276);
      ctx.fillStyle = TEAL_TXT;
      ctx.fillText('Studio.', M, 384);

      drawCoverImage(ctx, photos.coding, M, 456, CONTENT_W, 520, 24, 0.42);
      ctx.strokeStyle = RULE;
      ctx.lineWidth = 3;
      roundRect(ctx, M, 456, CONTENT_W, 520, 24);
      ctx.stroke();
      drawRingGlyph(ctx, 826, 260, 56, YELLOW, TEAL);

      ctx.fillStyle = MUTED;
      ctx.font = '500 38px "Satoshi", sans-serif';
      wrapText(ctx, 'Late quiet hours stacked cleanly into shipped work.', M, 1076, CONTENT_W, 50);

      drawFooter(ctx, 'JOURNEY', '16', 'left', false);
      break;
    }

    case 'page-16': {
      drawPaper(ctx, IVORY, 'right', false);
      drawBraceLabel(ctx, 'Principles · Draft', M, 68, false);

      const rules: Array<[string, string, string]> = [
        ['01', 'Clarity over noise', TEAL_TXT],
        ['02', 'Draw every week', YELLOW_TXT],
        ['03', 'Finish small things', CRIMSON_TXT],
        ['04', 'Learn the basics', INK],
      ];
      let ry = 224;
      rules.forEach(([num, label, color]) => {
        ctx.fillStyle = RULE;
        ctx.fillRect(M, ry, CONTENT_W, 2);
        ctx.fillStyle = color;
        ctx.font = '600 32px "IBM Plex Mono", monospace';
        ctx.fillText(num, M, ry + 114);
        ctx.fillStyle = INK;
        ctx.font = '700 62px "Satoshi", sans-serif';
        ctx.fillText(label, M + 96, ry + 124);
        ry += 236;
      });

      drawFooter(ctx, 'PRINCIPLES', '17', 'right', false);
      break;
    }

    /* ---------------------------------------------------------------------- */
    /* SPREAD 09 — REPOSITORY INDEX & 2027 GOALS (IVORY WHITE)                 */
    /* ---------------------------------------------------------------------- */
    case 'page-17': {
      drawPaper(ctx, IVORY, 'left', false);
      drawHairlineHeader(ctx, 'Archive', '09 / REPOS', false);

      ctx.fillStyle = INK;
      ctx.font = '700 66px "Satoshi", sans-serif';
      ctx.fillText('Repositories', M, 182);

      // Underlined header link (App.tsx hotspot: 68, 198, 430, 48)
      const linkText = 'GITHUB.COM/GKVARUN ↗';
      ctx.fillStyle = TEAL_TXT;
      ctx.font = '600 30px "IBM Plex Mono", monospace';
      ctx.fillText(linkText, M, 232);
      const linkW = ctx.measureText(linkText).width;
      ctx.fillRect(M, 240, linkW, 2.5);

      // Clickable hairline rows aligned with App.tsx (iy = 266 + idx * 116)
      let iy = 266;
      ctxData.projects.forEach((proj, idx) => {
        const w = PAGE_TEX_W - 144;
        const accents = [TEAL_TXT, YELLOW_TXT, CRIMSON_TXT];
        const acc = accents[idx % accents.length];

        ctx.fillStyle = RULE;
        ctx.fillRect(M, iy + 6, w, 2);

        ctx.fillStyle = acc;
        ctx.font = '600 28px "IBM Plex Mono", monospace';
        ctx.fillText(`0${idx + 1}`, M, iy + 68);

        ctx.fillStyle = INK;
        ctx.font = '600 40px "Satoshi", sans-serif';
        const shortName =
          proj.repoName.length > 18 ? `${proj.repoName.slice(0, 17)}…` : proj.repoName;
        ctx.fillText(shortName, M + 84, iy + 70);

        ctx.textAlign = 'right';
        ctx.fillStyle = acc;
        ctx.font = '700 30px "IBM Plex Mono", monospace';
        ctx.fillText(proj.liveUrl ? 'LIVE ↗' : '↗', M + w - 12, iy + 68);
        ctx.textAlign = 'left';
        iy += 116;
      });

      drawFooter(ctx, 'ARCHIVE', '18', 'left', false);
      break;
    }

    case 'page-18': {
      drawPaper(ctx, IVORY, 'right', false);

      ctx.fillStyle = INK;
      ctx.font = '700 84px "Satoshi", sans-serif';
      ctx.fillText('Looking ahead', M, 146);
      ctx.fillText('to 2027.', M, 232);

      const goals: Array<{ num: string; title: string; line: string; accent: string }> = [
        { num: '01', title: 'Ship', line: '3 open-source apps', accent: CRIMSON_TXT },
        { num: '02', title: 'Draw', line: '20-piece art series', accent: TEAL_TXT },
        { num: '03', title: 'Grow', line: 'Math, systems & ML', accent: YELLOW_TXT },
      ];

      let gy = 342;
      goals.forEach((g) => {
        ctx.fillStyle = RULE;
        ctx.fillRect(M, gy, CONTENT_W, 2);
        ctx.fillStyle = g.accent;
        ctx.font = '700 30px "IBM Plex Mono", monospace';
        ctx.fillText(g.num, M, gy + 74);
        ctx.fillStyle = INK;
        ctx.font = '700 66px "Satoshi", sans-serif';
        ctx.fillText(g.title, M + 88, gy + 86);
        ctx.fillStyle = MUTED;
        ctx.font = '500 34px "Satoshi", sans-serif';
        ctx.fillText(g.line, M + 88, gy + 140);
        gy += 224;
      });

      // Signature minimalist arrow rule (App.tsx hotspot: 68, 1114, 880, 92)
      ctx.fillStyle = INK;
      ctx.font = '600 32px "IBM Plex Mono", monospace';
      ctx.fillText('github.com/gkvarun', M, 1166);
      ctx.textAlign = 'right';
      ctx.font = '700 44px "Satoshi", sans-serif';
      ctx.fillText('→', PAGE_TEX_W - M, 1170);
      ctx.textAlign = 'left';
      ctx.fillStyle = INK;
      ctx.fillRect(M, 1196, PAGE_TEX_W - 144, 3);

      drawPinwheelGlyph(ctx, PAGE_TEX_W / 2, 1258, 30, CRIMSON, YELLOW, 0.3);

      drawFooter(ctx, '2027 GOALS', '19', 'right', false);
      break;
    }
  }
}
