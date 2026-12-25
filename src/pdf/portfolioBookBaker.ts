import { PASSPORT_HOLDER, ProjectEntry } from '../data/passportData';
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
  | 'paperfisherTopical'
  | 'shotFlappy'
  | 'shot9626'
  | 'shotAppHide'
  | 'shotPaperSelect'
  | 'shotPortfolio'
  | 'pageOnePdfImg'
  | 'pageTwoPdfImg';

export interface PortfolioBakeContext {
  projects: ProjectEntry[];
  githubSyncedCount: number;
  portraitImg: HTMLImageElement | null;
  journalImgs: Record<JournalImgKey, HTMLImageElement | null>;
}

export const PORTFOLIO_SURFACES: Array<{ key: PortfolioSurfaceKey; label: string }> = [
  { key: 'cover-front', label: 'Cover — My Portfolio' },
  { key: 'page-1', label: '01 - About' },
  { key: 'page-2', label: '02 - What I do' },
  { key: 'page-3', label: '03 - Highlights' },
  { key: 'page-4', label: '04 - Milestones' },
  { key: 'page-5', label: '05 - Paperfisher' },
  { key: 'page-6', label: '06 - FlappyDQN' },
  { key: 'page-7', label: '07 - Dev II' },
  { key: 'page-8', label: '08 - More Tools' },
  { key: 'page-9', label: '09 - Art & Design' },
  { key: 'page-10', label: '10 - Gallery' },
  { key: 'page-11', label: '11 - Spark' },
  { key: 'page-12', label: '12 - Studio Pass' },
  { key: 'page-13', label: '13 - Build' },
  { key: 'page-14', label: '14 - Reflection' },
  { key: 'page-15', label: '15 - Night Studio' },
  { key: 'page-16', label: '16 - Principles' },
  { key: 'page-17', label: '17 - Index' },
  { key: 'page-18', label: '18 - 2027 Goals' },
  { key: 'back-cover', label: 'Back Cover — My Portfolio' },
];

// Exact Page 1 PDF visual palette
const CREAM = '#FFF9F5';
const PEACH_RAY = '#FFE6CE';
const INK = '#0D0E12';
const MUTED = '#4C5058';

// Display gradient stops (cool teal -> slate -> deep midnight indigo)
const TITLE_C1 = '#72B3C6';
const TITLE_C2 = '#305A7E';
const TITLE_C3 = '#170F3A';

// Signature Page 1 accents
const CORAL_TOP = '#FFA065';
const CORAL_BOT = '#DF422A';
const CORAL_TXT = '#E3341D';
const CORAL_RING = '#EB5937';

const TEAL_TOP = '#5BD1DC';
const TEAL_BOT = '#147A82';
const TEAL_TXT = '#1E99A1';
const CYAN_PILL = '#88DBE7';

const GOLD_TOP = '#FFE052';
const GOLD_BOT = '#F09A0E';
const GOLD_TXT = '#E3A400';
const YELLOW_PILL = '#FFC208';

// Exact Subtract.svg compound starburst path (viewBox 0 0 76 74)
const SUBTRACT_PATH_D =
  'M33.9244 1.82416C35.9245 -0.608024 39.6479 -0.608023 41.648 1.82416L48.9195 10.666C49.8525 11.8004 51.237 12.4671 52.7056 12.4892L64.1529 12.6611C67.3013 12.7087 69.6228 15.6201 68.9683 18.7001L66.5884 29.8984C66.2832 31.3352 66.6255 32.834 67.524 33.996L74.5259 43.0527C76.4521 45.5439 75.6235 49.1732 72.8072 50.582L62.5689 55.704C61.2553 56.3613 60.2971 57.5632 59.9488 58.9902L57.234 70.1113C56.4872 73.1704 53.1323 74.7863 50.275 73.4628L39.8873 68.6513C38.5543 68.0339 37.0171 68.0339 35.6842 68.6513L25.2965 73.4628C22.4391 74.7862 19.0842 73.1704 18.3375 70.1113L15.6226 58.9902C15.2743 57.5632 14.3162 56.3613 13.0025 55.704L2.76423 50.582C-0.0520277 49.1732 -0.880596 45.5439 1.04548 43.0527L8.04743 33.996C8.9459 32.834 9.28819 31.3352 8.98298 29.8984L6.6031 18.7001C5.94865 15.6199 8.27089 12.7084 11.4195 12.6611L22.8658 12.4892C24.3346 12.4671 25.7198 11.8006 26.6529 10.666L33.9244 1.82416ZM39.7174 18.3007C39.186 16.3274 36.3854 16.3274 35.8541 18.3007L32.2515 31.6826C32.0661 32.3707 31.5285 32.9084 30.8404 33.0937L17.4586 36.6962C15.4852 37.2276 15.4852 40.0272 17.4586 40.5585L30.8404 44.162C31.5286 44.3474 32.0662 44.885 32.2515 45.5732L35.8541 58.955C36.3854 60.9284 39.186 60.9284 39.7174 58.955L43.3199 45.5732C43.5052 44.885 44.0429 44.3474 44.731 44.162L58.1129 40.5585C60.0862 40.0272 60.0862 37.2276 58.1129 36.6962L44.731 33.0937C44.0429 32.9084 43.5053 32.3707 43.3199 31.6826L39.7174 18.3007Z';

const M = 68;
const CONTENT_W = PAGE_TEX_W - M * 2;

let cachedGrainTile: HTMLCanvasElement | null = null;
function getStippleGrainTile(): HTMLCanvasElement {
  if (cachedGrainTile) return cachedGrainTile;
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 160;
  const g = c.getContext('2d');
  if (g) {
    const img = g.createImageData(160, 160);
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < img.data.length; i += 4) {
      const v = rand() > 0.5 ? 255 : 28;
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = Math.floor(rand() * 34);
    }
    g.putImageData(img, 0, 0);
  }
  cachedGrainTile = c;
  return c;
}

/* -------------------------------------------------------------------------- */
/* CORE PRIMITIVES                                                            */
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

function setTracking(ctx: CanvasRenderingContext2D, value: string) {
  if ('letterSpacing' in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = value;
  }
}

function drawSpineShadow(ctx: CanvasRenderingContext2D, side: 'left' | 'right', strength = 1) {
  const gW = 112;
  if (side === 'left') {
    const g = ctx.createLinearGradient(PAGE_TEX_W - gW, 0, PAGE_TEX_W, 0);
    g.addColorStop(0, 'rgba(20, 12, 8, 0)');
    g.addColorStop(0.76, `rgba(20, 12, 8, ${0.06 * strength})`);
    g.addColorStop(1, `rgba(20, 12, 8, ${0.20 * strength})`);
    ctx.fillStyle = g;
    ctx.fillRect(PAGE_TEX_W - gW, 0, gW, PAGE_TEX_H);
  } else {
    const g = ctx.createLinearGradient(0, 0, gW, 0);
    g.addColorStop(0, `rgba(20, 12, 8, ${0.20 * strength})`);
    g.addColorStop(0.24, `rgba(20, 12, 8, ${0.06 * strength})`);
    g.addColorStop(1, 'rgba(20, 12, 8, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, gW, PAGE_TEX_H);
  }
}

/** Sunlit cream background with subtle radiating peach sunburst rays matching Page 1 PDF */
function drawSunburstPaper(
  ctx: CanvasRenderingContext2D,
  side: 'left' | 'right',
  cx: number,
  cy: number,
  rayCount = 16,
  rayColor = PEACH_RAY,
  rayAlpha = 0.68,
  baseColor = CREAM
) {
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, PAGE_TEX_W, PAGE_TEX_H);

  // Soft radial sunburst wedges
  const maxR = Math.hypot(PAGE_TEX_W, PAGE_TEX_H) * 1.15;
  const step = (Math.PI * 2) / rayCount;
  ctx.save();
  ctx.globalAlpha = rayAlpha;
  ctx.fillStyle = rayColor;
  for (let i = 0; i < rayCount; i += 2) {
    const a0 = i * step - 0.14;
    const a1 = a0 + step * 0.92;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a0) * maxR, cy + Math.sin(a0) * maxR);
    ctx.lineTo(cx + Math.cos(a1) * maxR, cy + Math.sin(a1) * maxR);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Subtle warm vignette bloom at the ray origin
  const bloom = ctx.createRadialGradient(cx, cy, 40, cx, cy, 620);
  bloom.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
  bloom.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = bloom;
  ctx.fillRect(0, 0, PAGE_TEX_W, PAGE_TEX_H);

  // Subtle paper tactile texture
  const pat = ctx.createPattern(getPaperTextureTile(false), 'repeat');
  if (pat) {
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, PAGE_TEX_W, PAGE_TEX_H);
    ctx.restore();
  }

  drawSpineShadow(ctx, side, 1);
}

/** Tactile stippled Subtract.svg starburst matching Page 1 PDF's coral-orange emblem */
function drawStippledStarburst(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  width: number,
  rotRad: number,
  cTop: string,
  cBot: string,
  alpha = 1
) {
  const path = new Path2D(SUBTRACT_PATH_D);
  const scale = width / 76;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  ctx.rotate(rotRad);
  ctx.scale(scale, scale);
  ctx.translate(-38, -37);

  const grad = ctx.createLinearGradient(0, 0, 14, 74);
  grad.addColorStop(0, cTop);
  grad.addColorStop(1, cBot);
  ctx.fillStyle = grad;
  ctx.fill(path, 'evenodd');

  // Overlay tactile risograph grain strictly inside the starburst
  ctx.clip(path, 'evenodd');
  const grain = ctx.createPattern(getStippleGrainTile(), 'repeat');
  if (grain) {
    ctx.save();
    ctx.scale(1 / scale, 1 / scale);
    ctx.fillStyle = grain;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(-20, -20, width + 60, width + 60);
    ctx.restore();
  }

  ctx.restore();
}

/** Bold tight-tracked gradient display text matching "Artist / Designer / Developer" */
function drawGradientTitle(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  fontSize: number,
  gradW = 860,
  align: CanvasTextAlign = 'left',
  weight: 700 | 800 | 900 = 700,
  c1 = TITLE_C1,
  c2 = TITLE_C2,
  c3 = TITLE_C3
) {
  ctx.save();
  ctx.font = `${weight} ${fontSize}px "Satoshi", sans-serif`;
  ctx.textAlign = align;
  setTracking(ctx, `${Math.round(-fontSize * 0.038)}px`);
  const startX = align === 'right' ? x - gradW : align === 'center' ? x - gradW / 2 : x;
  const grad = ctx.createLinearGradient(startX, y - fontSize * 0.8, startX + gradW, y + fontSize * 0.15);
  grad.addColorStop(0, c1);
  grad.addColorStop(0.52, c2);
  grad.addColorStop(1, c3);
  ctx.fillStyle = grad;
  ctx.fillText(text, x, y);
  setTracking(ctx, '0px');
  ctx.restore();
}

/** Subtle top-corner section marker matching "01 - About" */
function drawCornerTag(ctx: CanvasRenderingContext2D, label: string, side: 'left' | 'right') {
  ctx.save();
  ctx.fillStyle = INK;
  ctx.font = '700 32px "Satoshi", sans-serif';
  setTracking(ctx, '-0.5px');
  if (side === 'right') {
    ctx.textAlign = 'right';
    ctx.fillText(label, PAGE_TEX_W - 44, 62);
  } else {
    ctx.textAlign = 'left';
    ctx.fillText(label, 44, 62);
  }
  setTracking(ctx, '0px');
  ctx.restore();
}

interface TextSeg {
  text: string;
  color?: string;
}

/** Mixed-color bold paragraph supporting left or right alignment (like Page 1 bio) */
function drawRichParagraph(
  ctx: CanvasRenderingContext2D,
  segments: TextSeg[],
  x: number,
  y: number,
  maxW: number,
  lineH: number,
  fontSize: number,
  align: 'left' | 'right' = 'right',
  weight: 600 | 700 = 700
): number {
  ctx.save();
  ctx.font = `${weight} ${fontSize}px "Satoshi", sans-serif`;
  setTracking(ctx, `${(-fontSize * 0.02).toFixed(1)}px`);
  ctx.textAlign = 'left';

  // Flatten segments into word-level tokens preserving punctuation spacing
  const tokens: Array<{ word: string; color: string; spaceAfter: boolean }> = [];
  segments.forEach((seg) => {
    const color = seg.color ?? INK;
    const rawParts = seg.text.split(/(\s+)/);
    for (let i = 0; i < rawParts.length; i++) {
      const part = rawParts[i];
      if (!part) continue;
      if (/^\s+$/.test(part)) {
        if (tokens.length > 0) tokens[tokens.length - 1].spaceAfter = true;
      } else {
        tokens.push({ word: part, color, spaceAfter: false });
      }
    }
  });

  // Pack tokens into wrapped lines
  const lines: Array<Array<{ word: string; color: string; w: number; sp: number }>> = [];
  let current: Array<{ word: string; color: string; w: number; sp: number }> = [];
  let lineW = 0;
  const spW = ctx.measureText(' ').width;

  for (const tok of tokens) {
    const ww = ctx.measureText(tok.word).width;
    const addW = ww + (tok.spaceAfter ? spW : 0);
    if (current.length > 0 && lineW + ww > maxW) {
      // Remove trailing space from previous token
      const last = current[current.length - 1];
      last.sp = 0;
      lines.push(current);
      current = [{ word: tok.word, color: tok.color, w: ww, sp: tok.spaceAfter ? spW : 0 }];
      lineW = addW;
    } else {
      current.push({ word: tok.word, color: tok.color, w: ww, sp: tok.spaceAfter ? spW : 0 });
      lineW += addW;
    }
  }
  if (current.length > 0) {
    current[current.length - 1].sp = 0;
    lines.push(current);
  }

  let cy = y;
  for (const line of lines) {
    const totalW = line.reduce((acc, t) => acc + t.w + t.sp, 0);
    let lx = align === 'right' ? x - totalW : x;
    for (const t of line) {
      ctx.fillStyle = t.color;
      ctx.fillText(t.word, lx, cy);
      lx += t.w + t.sp;
    }
    cy += lineH;
  }

  setTracking(ctx, '0px');
  ctx.restore();
  return cy;
}

function drawCoverImageClip(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  x: number,
  y: number,
  w: number,
  h: number,
  focusY = 0.35,
  focusX = 0.5
) {
  if (!img || !img.complete || img.naturalWidth === 0) {
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, '#FFE6CE');
    g.addColorStop(1, '#F2C9A8');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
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
    sx = (img.naturalWidth - sw) * focusX;
  } else {
    sh = img.naturalWidth / boxAspect;
    sy = (img.naturalHeight - sh) * focusY;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

/** Circular portrait / image with bold solid coral/teal/gold ring matching Page 1 penguin */
function drawRingPhoto(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  cx: number,
  cy: number,
  r: number,
  ringColor: string,
  ringW = 12,
  focusY = 0.35,
  focusX = 0.5
) {
  ctx.save();
  ctx.shadowColor = 'rgba(20, 12, 8, 0.14)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  ctx.beginPath();
  ctx.arc(cx, cy, r + ringW * 0.5, 0, Math.PI * 2);
  ctx.fillStyle = ringColor;
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  drawCoverImageClip(ctx, img, cx - r, cy - r, r * 2, r * 2, focusY, focusX);
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r + ringW * 0.48, 0, Math.PI * 2);
  ctx.strokeStyle = ringColor;
  ctx.lineWidth = ringW;
  ctx.stroke();
  ctx.restore();
}

/** Layered rounded screenshot / photo frame with thick bold accent ring & optional tilt */
function drawFramedMedia(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  borderColor: string,
  borderW = 8,
  rotDeg = 0,
  cover = false,
  focusY = 0.35
) {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  if (rotDeg !== 0) ctx.rotate((rotDeg * Math.PI) / 180);

  ctx.shadowColor = 'rgba(20, 12, 8, 0.22)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = borderColor;
  roundRect(ctx, -w / 2 - borderW, -h / 2 - borderW, w + borderW * 2, h + borderW * 2, r + borderW * 0.6);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  ctx.save();
  roundRect(ctx, -w / 2, -h / 2, w, h, r);
  ctx.clip();
  ctx.fillStyle = '#0D0E12';
  ctx.fillRect(-w / 2, -h / 2, w, h);
  if (cover) {
    drawCoverImageClip(ctx, img, -w / 2, -h / 2, w, h, focusY);
  } else if (img && img.complete && img.naturalWidth > 0) {
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
  }
  ctx.restore();

  ctx.restore();
}

type PillIcon = 'github' | 'instagram' | 'arrow' | 'gallery' | 'globe' | 'none';

function drawMiniIcon(
  ctx: CanvasRenderingContext2D,
  icon: PillIcon,
  cx: number,
  cy: number,
  size: number,
  color: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2.6, size * 0.11);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const r = size * 0.44;

  if (icon === 'instagram') {
    roundRect(ctx, -r, -r, r * 2, r * 2, r * 0.56);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.46, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(r * 0.52, -r * 0.52, r * 0.12, 0, Math.PI * 2);
    ctx.fill();
  } else if (icon === 'github') {
    // Simplified friendly cat mark matching Page 1
    ctx.beginPath();
    ctx.moveTo(-r * 0.72, -r * 0.25);
    ctx.lineTo(-r * 0.62, -r * 0.88);
    ctx.lineTo(-r * 0.22, -r * 0.6);
    ctx.quadraticCurveTo(0, -r * 0.7, r * 0.22, -r * 0.6);
    ctx.lineTo(r * 0.62, -r * 0.88);
    ctx.lineTo(r * 0.72, -r * 0.25);
    ctx.quadraticCurveTo(r * 0.92, r * 0.35, r * 0.3, r * 0.56);
    ctx.lineTo(r * 0.3, r * 0.9);
    ctx.moveTo(-r * 0.3, r * 0.9);
    ctx.lineTo(-r * 0.3, r * 0.56);
    ctx.quadraticCurveTo(-r * 0.92, r * 0.35, -r * 0.72, -r * 0.25);
    ctx.stroke();
  } else if (icon === 'arrow') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.62, r * 0.62);
    ctx.lineTo(r * 0.62, -r * 0.62);
    ctx.moveTo(-r * 0.12, -r * 0.62);
    ctx.lineTo(r * 0.62, -r * 0.62);
    ctx.lineTo(r * 0.62, r * 0.12);
    ctx.stroke();
  } else if (icon === 'globe') {
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.42, r * 0.9, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.88, 0);
    ctx.lineTo(r * 0.88, 0);
    ctx.stroke();
  } else if (icon === 'gallery') {
    const g = r * 0.22;
    const s = r * 0.72;
    roundRect(ctx, -s - g * 0.4, -s - g * 0.4, s, s, 4);
    ctx.stroke();
    roundRect(ctx, g * 0.4, -s - g * 0.4, s, s, 4);
    ctx.stroke();
    roundRect(ctx, -s - g * 0.4, g * 0.4, s, s, 4);
    ctx.stroke();
    roundRect(ctx, g * 0.4, g * 0.4, s, s, 4);
    ctx.stroke();
  }
  ctx.restore();
}

/** Signature pill button matching Page 1's cyan/yellow handle pills */
function drawBadgePill(
  ctx: CanvasRenderingContext2D,
  label: string,
  x: number,
  y: number,
  w: number,
  h: number,
  bg: string,
  fg: string,
  icon: PillIcon = 'none',
  fontSize = 36
) {
  ctx.save();
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = bg;
  ctx.fill();

  ctx.font = `700 ${fontSize}px "Satoshi", sans-serif`;
  setTracking(ctx, '-0.6px');
  const tw = ctx.measureText(label).width;
  const iconSize = icon === 'none' ? 0 : Math.min(h * 0.48, 36);
  const gap = icon === 'none' ? 0 : 14;
  const totalW = iconSize + gap + tw;
  const startX = x + (w - totalW) / 2;
  const cy = y + h / 2;

  if (icon !== 'none') {
    drawMiniIcon(ctx, icon, startX + iconSize / 2, cy, iconSize, fg);
  }
  ctx.fillStyle = fg;
  ctx.textAlign = 'left';
  ctx.fillText(label, startX + iconSize + gap, cy + fontSize * 0.34);
  setTracking(ctx, '0px');
  ctx.restore();
}

function drawPageNum(ctx: CanvasRenderingContext2D, num: string, side: 'left' | 'right') {
  ctx.save();
  ctx.fillStyle = 'rgba(13, 14, 18, 0.42)';
  ctx.font = '700 28px "Satoshi", sans-serif';
  if (side === 'left') {
    ctx.textAlign = 'left';
    ctx.fillText(num, 48, PAGE_TEX_H - 36);
  } else {
    ctx.textAlign = 'right';
    ctx.fillText(num, PAGE_TEX_W - 48, PAGE_TEX_H - 36);
  }
  ctx.restore();
}

function drawSmallBurstDot(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  rot: number,
  c1: string,
  c2: string
) {
  drawStippledStarburst(ctx, cx, cy, size, rot, c1, c2, 0.96);
}

/** Clean stippled circular badge for crisp readable index numbers (01, 02, 03...) */
function drawNumberBadge(
  ctx: CanvasRenderingContext2D,
  num: string,
  cx: number,
  cy: number,
  r: number,
  c1: string,
  c2: string,
  fg = CREAM
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  const grad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  grad.addColorStop(0, c1);
  grad.addColorStop(1, c2);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.clip();
  const grain = ctx.createPattern(getStippleGrainTile(), 'repeat');
  if (grain) {
    ctx.fillStyle = grain;
    ctx.globalAlpha = 0.75;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
  ctx.restore();

  ctx.save();
  ctx.fillStyle = fg;
  ctx.font = `800 ${Math.round(r * 0.78)}px "Satoshi", sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(num, cx, cy + Math.round(r * 0.27));
  ctx.restore();
}

/* -------------------------------------------------------------------------- */
/* PAGE BAKER                                                                 */
/* -------------------------------------------------------------------------- */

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

  const photos = ctxData.journalImgs;

  const drawEmbeddedPdfPage = (
    pdfImg: HTMLImageElement | null,
    mode: 'extend' | 'cover' = 'extend'
  ): boolean => {
    if (!pdfImg || !pdfImg.complete || pdfImg.naturalWidth === 0) return false;
    const iw = pdfImg.naturalWidth;
    const ih = pdfImg.naturalHeight;
    if (mode === 'cover') {
      drawCoverImageClip(ctx, pdfImg, 0, 0, PAGE_TEX_W, PAGE_TEX_H, 0.5, 0.5);
      return true;
    }
    // Fit full width so zero horizontal cropping occurs; extend top/bottom edge strips seamlessly
    const drawW = PAGE_TEX_W;
    const drawH = Math.round((drawW * ih) / iw);
    const drawY = Math.round((PAGE_TEX_H - drawH) / 2);

    ctx.fillStyle = CREAM;
    ctx.fillRect(0, 0, PAGE_TEX_W, PAGE_TEX_H);
    if (drawY > 0) {
      ctx.drawImage(pdfImg, 0, 0, iw, 2, 0, 0, PAGE_TEX_W, drawY + 1);
      ctx.drawImage(
        pdfImg,
        0,
        ih - 2,
        iw,
        2,
        0,
        drawY + drawH - 1,
        PAGE_TEX_W,
        PAGE_TEX_H - (drawY + drawH) + 1
      );
    }
    ctx.drawImage(pdfImg, 0, 0, iw, ih, 0, drawY, drawW, drawH);
    return true;
  };

  /* ------------------------------------------------------------------------ */
  /* OUTER COVERS (BLUE VORONOI LEATHER + SUBTRACT.SVG PRESERVED)              */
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

    const logoPath = new Path2D(SUBTRACT_PATH_D);
    const logoW = 468;
    const logoScale = logoW / 76;
    const logoH = 74 * logoScale;
    const logoX = PAGE_TEX_W / 2 + 16 - logoW / 2;
    const logoY = PAGE_TEX_H / 2 - logoH / 2 + 28;
    ctx.save();
    ctx.translate(logoX, logoY);
    ctx.scale(logoScale, logoScale);
    ctx.shadowColor = 'rgba(220, 236, 255, 0.35)';
    ctx.shadowBlur = 24;
    const logoFoil = ctx.createLinearGradient(0, 0, 76, 74);
    logoFoil.addColorStop(0, '#FFFFFF');
    logoFoil.addColorStop(0.45, '#DCE6FA');
    logoFoil.addColorStop(0.75, '#C4D2EE');
    logoFoil.addColorStop(1, '#F8FBFF');
    ctx.fillStyle = logoFoil;
    ctx.fill(logoPath, 'evenodd');
    ctx.restore();

    ctx.fillStyle = '#ECF2FF';
    ctx.font = '600 30px "IBM Plex Mono", monospace';
    ctx.fillText('ART · DESIGN · DEV', PAGE_TEX_W / 2 + 16, PAGE_TEX_H - 138);
    ctx.font = '700 32px "IBM Plex Mono", monospace';
    ctx.fillText(PASSPORT_HOLDER.fullName.toUpperCase(), PAGE_TEX_W / 2 + 16, PAGE_TEX_H - 86);
    return;
  }

  if (key === 'back-cover') {
    paintBlueLeatherBase(ctx, 'right');

    const backLogoPath = new Path2D(SUBTRACT_PATH_D);
    const backW = 240;
    const backScale = backW / 76;
    const backH = 74 * backScale;
    const backX = PAGE_TEX_W / 2 - 16 - backW / 2;
    const backY = PAGE_TEX_H / 2 - backH / 2;
    ctx.save();
    ctx.translate(backX, backY);
    ctx.scale(backScale, backScale);
    ctx.fillStyle = 'rgba(7, 16, 42, 0.72)';
    ctx.fill(backLogoPath, 'evenodd');
    ctx.restore();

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
    /* PAGE 1 — EXACT EMBEDDED USER PDF (Page_1_f4ed3c7c.pdf)                  */
    /* ---------------------------------------------------------------------- */
    case 'page-1': {
      if (drawEmbeddedPdfPage(photos.pageOnePdfImg)) {
        // Mask the PDF's slightly lower baked-in label so it aligns with pages 3-18
        ctx.fillStyle = CREAM;
        ctx.fillRect(838, 46, 166, 39);
        drawCornerTag(ctx, '01 - About', 'right');
      } else {
        // Fallback recreates the exact Page 1 layout cleanly if image fails
        drawSunburstPaper(ctx, 'left', 220, 840, 18);
        drawCornerTag(ctx, '01 - About', 'right');
        drawStippledStarburst(ctx, 840, 440, 620, 0.25, CORAL_TOP, CORAL_BOT);
        drawGradientTitle(ctx, 'Artist', 32, 224, 210, 740, 'left', 700);
        drawGradientTitle(ctx, 'Designer', 32, 412, 210, 920, 'left', 700);
        drawGradientTitle(ctx, 'Developer', 32, 600, 210, 980, 'left', 700);
        drawRingPhoto(ctx, ctxData.portraitImg, 220, 860, 178, CORAL_RING, 12, 0.28);
        drawRichParagraph(
          ctx,
          [
            { text: "Hey, I'm " },
            { text: 'Varun', color: CORAL_TXT },
            { text: '—a student ' },
            { text: 'driven by curiosity', color: TEAL_TXT },
            { text: ', turning rough ideas ' },
            { text: 'into real things', color: GOLD_TXT },
            { text: '.' },
          ],
          PAGE_TEX_W - 44,
          810,
          560,
          62,
          48,
          'right'
        );
        drawBadgePill(ctx, 'varun.girishkrishna', 426, 1052, 559, 75, CYAN_PILL, INK, 'instagram', 38);
        drawBadgePill(ctx, 'gkvarun', 696, 1149, 290, 76, YELLOW_PILL, INK, 'github', 38);
      }
      drawSpineShadow(ctx, 'left', 0.85);
      break;
    }

    /* ---------------------------------------------------------------------- */
    /* PAGE 2 — EXACT EMBEDDED USER PDF (Page_2_b6129220.pdf)                  */
    /* ---------------------------------------------------------------------- */
    case 'page-2': {
      if (drawEmbeddedPdfPage(photos.pageTwoPdfImg, 'cover')) {
        // Seamlessly mask the PDF's baked-in "01 - About" with the clean peach strip just above it
        const pdf2 = photos.pageTwoPdfImg!;
        ctx.drawImage(pdf2, 1392, 16, 276, 14, 854, 16, 170, 40);
        drawCornerTag(ctx, '02 - What I do', 'right');
      } else {
        drawSunburstPaper(ctx, 'right', 780, 900, 18);
        drawCornerTag(ctx, '02 - What I do', 'right');
        drawGradientTitle(ctx, 'to back-end', 56, 160, 104, 720, 'left', 700);
        drawGradientTitle(ctx, 'and AI', 56, 260, 104, 520, 'left', 700);
        drawRichParagraph(
          ctx,
          [
            { text: 'from ' },
            { text: 'drawing', color: GOLD_TXT },
            { text: ', to front end ' },
            { text: 'design', color: CORAL_TXT },
          ],
          PAGE_TEX_W - 56,
          1040,
          540,
          64,
          54,
          'right'
        );
      }
      drawSpineShadow(ctx, 'right', 0.85);
      break;
    }

    /* ---------------------------------------------------------------------- */
    /* PAGE 3 — HIGHLIGHTS / 2026 BY NUMBERS                                   */
    /* ---------------------------------------------------------------------- */
    case 'page-3': {
      drawSunburstPaper(ctx, 'left', 260, 420, 16);

      // Overlapping gold starburst top-right & coral starburst tucked cleanly bottom-left
      drawStippledStarburst(ctx, 880, 340, 490, 0.22, GOLD_TOP, GOLD_BOT, 0.94);
      drawStippledStarburst(ctx, 130, 1230, 390, -0.45, CORAL_TOP, CORAL_BOT, 0.9);

      drawGradientTitle(ctx, '2026', 48, 224, 210, 720, 'left', 700);
      drawGradientTitle(ctx, 'In Full', 48, 408, 200, 820, 'left', 700);

      // Staggered oversized stat blocks with clear cream breathing room
      const stats = [
        { n: '28.7K', l: 'tagged exam questions', c: CORAL_TXT, x: M, y: 632, ring: CORAL_RING, align: 'left' as const },
        { n: '1,968', l: 'Cambridge past papers', c: TEAL_TXT, x: PAGE_TEX_W - M, y: 800, ring: TEAL_BOT, align: 'right' as const },
        { n: String(ctxData.githubSyncedCount), l: 'public GitHub repos', c: GOLD_TXT, x: M, y: 958, ring: YELLOW_PILL, align: 'left' as const },
        { n: '13', l: 'DQN spatial inputs', c: TITLE_C3, x: PAGE_TEX_W - M, y: 1148, ring: TITLE_C2, align: 'right' as const },
      ];

      stats.forEach((s) => {
        ctx.save();
        ctx.textAlign = s.align;
        ctx.fillStyle = s.c;
        ctx.font = '800 148px "Satoshi", sans-serif';
        setTracking(ctx, '-5px');
        ctx.fillText(s.n, s.x, s.y);
        setTracking(ctx, '-0.5px');
        ctx.fillStyle = INK;
        ctx.font = '700 36px "Satoshi", sans-serif';
        ctx.fillText(s.l, s.x, s.y + 48);
        ctx.fillStyle = s.ring;
        const barW = 148;
        const bx = s.align === 'right' ? s.x - barW : s.x;
        roundRect(ctx, bx, s.y + 68, barW, 10, 5);
        ctx.fill();
        ctx.restore();
      });

      drawCornerTag(ctx, '03 - Highlights', 'right');
      drawPageNum(ctx, '04', 'left');
      break;
    }

    /* ---------------------------------------------------------------------- */
    /* PAGE 4 — MILESTONES (right page opposite Highlights)                    */
    /* ---------------------------------------------------------------------- */
    case 'page-4': {
      drawSunburstPaper(ctx, 'right', 760, 320, 16);

      // Decorative coral starburst positioned behind the right top corner, clear of body copy
      drawStippledStarburst(ctx, 880, 280, 440, 0.16, CORAL_TOP, CORAL_BOT, 0.9);

      drawGradientTitle(ctx, 'Big', 48, 220, 196, 520, 'left', 700);
      drawGradientTitle(ctx, 'Ships', 48, 392, 196, 760, 'left', 700);

      // Row 1: left circular screenshot -> right-aligned text
      drawRingPhoto(ctx, photos.paperfisherHome, 206, 610, 128, TEAL_BOT, 12, 0.2, 0.2);
      drawRichParagraph(
        ctx,
        [
          { text: 'Paperfisher', color: TEAL_TXT },
          { text: ' — past papers, topical bank & worksheet builder on a ' },
          { text: '28,723-question', color: GOLD_TXT },
          { text: ' dataset.' },
        ],
        PAGE_TEX_W - 56,
        558,
        572,
        54,
        41,
        'right'
      );

      // Row 2: left-aligned text -> right circular screenshot (zero overlap!)
      drawRingPhoto(ctx, photos.shotFlappy, PAGE_TEX_W - 206, 892, 128, YELLOW_PILL, 12, 0.3, 0.2);
      drawRichParagraph(
        ctx,
        [
          { text: 'FlappyDQN', color: GOLD_TXT },
          { text: ' — autonomous reinforcement agent driven by ' },
          { text: '13 spatial inputs', color: CORAL_TXT },
          { text: ' in Python.' },
        ],
        56,
        840,
        572,
        54,
        41,
        'left'
      );

      // Row 3: left circular screenshot -> right-aligned text
      drawRingPhoto(ctx, photos.shotAppHide, 206, 1170, 126, CORAL_RING, 12, 0.25, 0.25);
      drawRichParagraph(
        ctx,
        [
          { text: 'AppHide & Tools', color: CORAL_TXT },
          { text: ' — biometric Windows locker, ' },
          { text: '9626 JS', color: TEAL_TXT },
          { text: ' guide & Chrome MV3 opener.' },
        ],
        PAGE_TEX_W - 56,
        1120,
        572,
        54,
        41,
        'right'
      );

      drawCornerTag(ctx, '04 - Milestones', 'right');
      drawPageNum(ctx, '05', 'right');
      break;
    }

    /* ---------------------------------------------------------------------- */
    /* PAGE 5 — PAPERFISHER (real layered screenshots + dual pills)            */
    /* ---------------------------------------------------------------------- */
    case 'page-5': {
      drawSunburstPaper(ctx, 'left', 260, 620, 18);

      // Giant teal starburst shifted slightly lower so "05 - Web App" stays on clean cream
      drawStippledStarburst(ctx, 840, 355, 520, 0.18, TEAL_TOP, TEAL_BOT, 0.96);

      drawGradientTitle(ctx, 'Paper', 48, 212, 192, 620, 'left', 700);
      drawGradientTitle(ctx, 'fisher', 48, 376, 192, 740, 'left', 700);

      // Dynamically layered real app screenshots with bold ring borders
      drawFramedMedia(ctx, photos.paperfisherHome, 68, 430, 636, 408, 18, TEAL_BOT, 9, -2.2, false);
      drawFramedMedia(ctx, photos.paperfisherTopical, 326, 524, 624, 400, 18, CORAL_RING, 9, 1.8, false);

      drawRichParagraph(
        ctx,
        [
          { text: 'Cambridge ' },
          { text: 'past-paper site', color: TEAL_TXT },
          { text: ' with topical bank & worksheet builder — built on a ' },
          { text: '28,723-question', color: GOLD_TXT },
          { text: ' analysed dataset.' },
        ],
        PAGE_TEX_W - 56,
        1014,
        860,
        52,
        40,
        'right'
      );

      drawBadgePill(ctx, 'Beta Site', 68, 1168, 452, 76, CYAN_PILL, INK, 'globe', 36);
      drawBadgePill(ctx, 'GitHub', 544, 1168, 412, 76, YELLOW_PILL, INK, 'github', 36);

      drawCornerTag(ctx, '05 - Web App', 'right');
      drawPageNum(ctx, '06', 'left');
      break;
    }

    /* ---------------------------------------------------------------------- */
    /* PAGE 6 — FLAPPYBIRD RL                                                  */
    /* ---------------------------------------------------------------------- */
    case 'page-6': {
      drawSunburstPaper(ctx, 'right', 780, 680, 18);
      drawCornerTag(ctx, '06 - RL Agent', 'right');

      // Warm golden starburst behind right-side headline
      drawStippledStarburst(ctx, 180, 320, 520, -0.25, GOLD_TOP, GOLD_BOT, 0.94);

      drawGradientTitle(ctx, 'Flappy', 48, 214, 196, 680, 'left', 700);
      drawGradientTitle(ctx, 'DQN', 48, 382, 196, 560, 'left', 700);

      // Slight tilted crisp repo screenshot framed in yellow + coral accent dot overlapping corner
      drawFramedMedia(ctx, photos.shotFlappy, 82, 434, 856, 482, 20, YELLOW_PILL, 10, -1.2, false);
      drawSmallBurstDot(ctx, 908, 452, 152, 0.4, CORAL_TOP, CORAL_BOT);

      drawRichParagraph(
        ctx,
        [
          { text: 'Autonomous ' },
          { text: 'Deep Q-Network', color: CORAL_TXT },
          { text: ' learning neural flight from ' },
          { text: '13 spatial inputs', color: TEAL_TXT },
          { text: ' — clean Python physics & training.' },
        ],
        PAGE_TEX_W - 56,
        1014,
        840,
        52,
        40,
        'right'
      );

      // Clickable GitHub pill (synced with App.tsx!)
      drawBadgePill(ctx, 'Explore FlappyBirdRL', 360, 1168, 596, 76, YELLOW_PILL, INK, 'github', 35);

      drawPageNum(ctx, '07', 'right');
      break;
    }

    /* ---------------------------------------------------------------------- */
    /* PAGE 7 — DEV II: 9626 JS & APPHIDE (airy alternating layout, NO boxes!) */
    /* ---------------------------------------------------------------------- */
    case 'page-7': {
      drawSunburstPaper(ctx, 'left', 512, 694, 16);

      // Top project: 9626 JS
      drawStippledStarburst(ctx, 910, 260, 380, 0.3, TEAL_TOP, TEAL_BOT, 0.9);
      drawGradientTitle(ctx, '9626 JS', 56, 196, 128, 560, 'left', 700);
      drawFramedMedia(ctx, photos.shot9626, 502, 232, 454, 292, 16, TEAL_BOT, 8, 1.8, false);
      drawRichParagraph(
        ctx,
        [
          { text: 'Cambridge ' },
          { text: 'Paper 4', color: TEAL_TXT },
          { text: ' JavaScript reference & live DOM examples.' },
        ],
        68,
        292,
        400,
        48,
        38,
        'left'
      );
      drawBadgePill(ctx, 'Live', 68, 566, 212, 64, CYAN_PILL, INK, 'globe', 34);
      drawBadgePill(ctx, '9626_JS', 298, 566, 320, 64, YELLOW_PILL, INK, 'github', 32);

      // Clean divider bar
      ctx.fillStyle = 'rgba(13, 14, 18, 0.10)';
      roundRect(ctx, M, 686, CONTENT_W, 4, 2);
      ctx.fill();

      // Bottom project: AppHide (clean right-aligned heading clearing left screenshot!)
      drawStippledStarburst(ctx, 110, 960, 380, -0.35, CORAL_TOP, CORAL_BOT, 0.9);
      drawGradientTitle(ctx, 'AppHide', PAGE_TEX_W - 56, 804, 114, 480, 'right', 700);
      drawFramedMedia(ctx, photos.shotAppHide, 68, 804, 434, 278, 16, CORAL_RING, 8, -1.5, false);
      drawRichParagraph(
        ctx,
        [
          { text: 'Biometric ' },
          { text: 'Windows Hello', color: CORAL_TXT },
          { text: ' app locker built with PyQt6 & win32com.' },
        ],
        PAGE_TEX_W - 56,
        884,
        408,
        48,
        37,
        'right'
      );
      drawBadgePill(ctx, 'AppHide on GitHub', 68, 1124, 460, 64, YELLOW_PILL, INK, 'github', 32);

      drawCornerTag(ctx, '07 - Dev II', 'right');
      drawPageNum(ctx, '08', 'left');
      break;
    }

    /* ---------------------------------------------------------------------- */
    /* PAGE 8 — MORE TOOLS: PAPERSELECT & KINETIC ART                          */
    /* ---------------------------------------------------------------------- */
    case 'page-8': {
      drawSunburstPaper(ctx, 'right', 480, 680, 16);

      // Top project: PaperSelect (portrait Chrome popup screenshot!)
      drawStippledStarburst(ctx, 880, 320, 400, -0.18, GOLD_TOP, GOLD_BOT, 0.9);
      drawGradientTitle(ctx, 'PaperSelect', 56, 196, 118, 560, 'left', 700);
      drawFramedMedia(ctx, photos.shotPaperSelect, 636, 212, 294, 336, 16, YELLOW_PILL, 8, 2.2, false);
      drawRichParagraph(
        ctx,
        [
          { text: 'Chrome ' },
          { text: 'MV3 popup', color: GOLD_TXT },
          { text: ' opening CAIE past-paper PDFs in one click.' },
        ],
        68,
        292,
        510,
        48,
        38,
        'left'
      );
      drawBadgePill(ctx, 'PaperSelect-V1.0', 68, 566, 490, 64, YELLOW_PILL, INK, 'github', 32);

      ctx.fillStyle = 'rgba(13, 14, 18, 0.10)';
      roundRect(ctx, M, 686, CONTENT_W, 4, 2);
      ctx.fill();

      // Bottom project: Kinetic Art (right-aligned heading clearing left screenshot!)
      drawStippledStarburst(ctx, 130, 1080, 390, 0.28, CORAL_TOP, CORAL_BOT, 0.9);
      drawGradientTitle(ctx, 'Kinetic Art', PAGE_TEX_W - 56, 804, 100, 460, 'right', 700);
      drawFramedMedia(ctx, photos.shotPortfolio, 68, 804, 424, 272, 16, CORAL_RING, 8, -1.5, false);
      drawRichParagraph(
        ctx,
        [
          { text: 'Poster & ' },
          { text: 'motion archive', color: CORAL_TXT },
          { text: ' crafted in Chennai with Garamond type.' },
        ],
        PAGE_TEX_W - 56,
        884,
        412,
        48,
        37,
        'right'
      );
      drawBadgePill(ctx, 'Live', 68, 1124, 212, 64, CYAN_PILL, INK, 'globe', 34);
      drawBadgePill(ctx, 'portfolio', 298, 1124, 330, 64, YELLOW_PILL, INK, 'github', 32);

      drawCornerTag(ctx, '08 - More Tools', 'right');
      drawPageNum(ctx, '09', 'right');
      break;
    }

    /* ---------------------------------------------------------------------- */
    /* PAGE 9 — ART & DESIGN BRIEF                                             */
    /* ---------------------------------------------------------------------- */
    case 'page-9': {
      drawSunburstPaper(ctx, 'left', 320, 820, 18);
      drawCornerTag(ctx, '09 - Art & Design', 'right');

      drawStippledStarburst(ctx, 840, 380, 600, 0.14, CORAL_TOP, CORAL_BOT, 0.96);

      drawGradientTitle(ctx, 'Paper', 48, 240, 212, 680, 'left', 700);
      drawGradientTitle(ctx, 'First.', 48, 424, 212, 680, 'left', 700);

      // Large ringed sketchbook photo + overlapping circular charcoal badge
      drawRingPhoto(ctx, photos.sketchbook, 338, 796, 250, CORAL_RING, 14, 0.42);
      drawRingPhoto(ctx, photos.artKoi, 710, 668, 126, YELLOW_PILL, 10, 0.45);

      drawRichParagraph(
        ctx,
        [
          { text: 'Drawing on paper shapes ' },
          { text: 'contrast', color: CORAL_TXT },
          { text: ', ' },
          { text: 'rhythm', color: TEAL_TXT },
          { text: ', and every ' },
          { text: 'digital detail', color: GOLD_TXT },
          { text: '.' },
        ],
        PAGE_TEX_W - 56,
        1120,
        780,
        56,
        44,
        'right'
      );

      drawPageNum(ctx, '10', 'left');
      break;
    }

    /* ---------------------------------------------------------------------- */
    /* PAGE 10 — GALLERY PORTAL (overlapping real artwork collage!)            */
    /* ---------------------------------------------------------------------- */
    case 'page-10': {
      drawSunburstPaper(ctx, 'right', 640, 680, 18);

      drawStippledStarburst(ctx, 880, 310, 430, 0.25, TEAL_TOP, TEAL_BOT, 0.92);
      drawStippledStarburst(ctx, 120, 1150, 400, -0.35, GOLD_TOP, GOLD_BOT, 0.88);

      drawGradientTitle(ctx, 'Art', 48, 206, 186, 480, 'left', 700);
      drawGradientTitle(ctx, 'Gallery', 48, 366, 186, 760, 'left', 700);

      // Dynamic overlapping collage of 4 real artworks from Artworks.zip
      drawFramedMedia(ctx, photos.artKoi, 64, 412, 434, 344, 18, CORAL_RING, 9, -3.2, true, 0.45);
      drawFramedMedia(ctx, photos.artUnit02, 502, 386, 436, 350, 18, TEAL_BOT, 9, 2.6, true, 0.25);
      drawFramedMedia(ctx, photos.artExhale, 82, 728, 438, 348, 18, YELLOW_PILL, 9, 2.1, true, 0.35);
      drawFramedMedia(ctx, photos.artPenguin, 492, 708, 444, 364, 18, TITLE_C3, 9, -2.4, true, 0.45);

      drawBadgePill(
        ctx,
        'Enter Gallery',
        340,
        1136,
        616,
        104,
        CORAL_RING,
        CREAM,
        'gallery',
        44
      );

      drawCornerTag(ctx, '10 - Gallery', 'right');
      drawPageNum(ctx, '11', 'right');
      break;
    }

    /* ---------------------------------------------------------------------- */
    /* PAGE 11 — JOURNEY CH. 01: SPARK                                         */
    /* ---------------------------------------------------------------------- */
    case 'page-11': {
      drawSunburstPaper(ctx, 'left', 260, 740, 16);
      drawCornerTag(ctx, '11 - Spark', 'right');

      drawStippledStarburst(ctx, 130, 1080, 500, 0.2, GOLD_TOP, GOLD_BOT, 0.92);

      drawGradientTitle(ctx, 'Margin', 48, 224, 188, 720, 'left', 700);
      drawGradientTitle(ctx, 'Sketches', 48, 392, 188, 860, 'left', 700);

      drawFramedMedia(ctx, photos.sketchbook, 68, 476, 868, 494, 22, TEAL_BOT, 10, -1.3, true, 0.42);
      drawSmallBurstDot(ctx, 900, 494, 156, -0.3, CORAL_TOP, CORAL_BOT);

      drawRichParagraph(
        ctx,
        [
          { text: 'How ' },
          { text: 'drawing on paper', color: CORAL_TXT },
          { text: ' sparked a love for building ' },
          { text: 'living apps', color: TEAL_TXT },
          { text: '.' },
        ],
        PAGE_TEX_W - 56,
        1088,
        820,
        54,
        44,
        'right'
      );

      drawPageNum(ctx, '12', 'left');
      break;
    }

    /* ---------------------------------------------------------------------- */
    /* PAGE 12 — STUDIO PASS: CHENNAI (with generated Chennai temple photo!)   */
    /* ---------------------------------------------------------------------- */
    case 'page-12': {
      drawSunburstPaper(ctx, 'right', 512, 460, 18);
      drawCornerTag(ctx, '12 - Studio Pass', 'right');

      // Coral starburst peeking out behind top-left of Chennai temple frame
      drawStippledStarburst(ctx, 160, 260, 460, -0.25, CORAL_TOP, CORAL_BOT, 0.92);

      drawFramedMedia(ctx, photos.chennai, 68, 150, 888, 520, 26, CORAL_RING, 10, 0, true, 0.22);

      // Headline sits cleanly below the temple frame with balanced tension
      drawGradientTitle(ctx, 'MAA →', 48, 804, 174, 680, 'left', 700);
      drawGradientTitle(ctx, 'WWW', 48, 956, 174, 640, 'left', 700);

      drawSmallBurstDot(ctx, 848, 874, 178, 0.25, GOLD_TOP, GOLD_BOT);

      // Clean unboxed metadata row
      const fields: Array<[string, string, string]> = [
        ['Name', 'Varun Girish', CORAL_TXT],
        ['Base', 'Chennai, IN', TEAL_TXT],
        ['Handle', '@gkvarun', GOLD_TXT],
      ];
      fields.forEach(([k, v, c], i) => {
        const fx = M + i * 304;
        ctx.fillStyle = c;
        ctx.font = '700 28px "Satoshi", sans-serif';
        ctx.fillText(k, fx, 1072);
        ctx.fillStyle = INK;
        ctx.font = '700 38px "Satoshi", sans-serif';
        ctx.fillText(v, fx, 1122);
      });

      drawRichParagraph(
        ctx,
        [
          { text: 'Art', color: CORAL_TXT },
          { text: '  ·  ' },
          { text: 'Design', color: TEAL_TXT },
          { text: '  ·  ' },
          { text: 'Code', color: GOLD_TXT },
        ],
        PAGE_TEX_W - 56,
        1232,
        620,
        48,
        44,
        'right'
      );

      drawPageNum(ctx, '13', 'right');
      break;
    }

    /* ---------------------------------------------------------------------- */
    /* PAGE 13 — JOURNEY CH. 02: BUILD                                         */
    /* ---------------------------------------------------------------------- */
    case 'page-13': {
      drawSunburstPaper(ctx, 'left', 740, 320, 16);

      drawStippledStarburst(ctx, 870, 325, 440, 0.35, TEAL_TOP, TEAL_BOT, 0.9);

      drawGradientTitle(ctx, 'Real', 48, 214, 192, 560, 'left', 700);
      drawGradientTitle(ctx, 'Tools.', 48, 382, 192, 680, 'left', 700);

      drawFramedMedia(ctx, photos.papers, 68, 466, 868, 504, 22, GOLD_TOP, 10, 1.4, true, 0.4);

      drawRichParagraph(
        ctx,
        [
          { text: 'Turning everyday ' },
          { text: 'school friction', color: CORAL_TXT },
          { text: ' into fast, practical ' },
          { text: 'study utilities', color: TEAL_TXT },
          { text: '.' },
        ],
        PAGE_TEX_W - 56,
        1094,
        820,
        54,
        44,
        'right'
      );

      drawCornerTag(ctx, '13 - Build', 'right');
      drawPageNum(ctx, '14', 'left');
      break;
    }

    /* ---------------------------------------------------------------------- */
    /* PAGE 14 — REFLECTION (expressive poster quote spread)                   */
    /* ---------------------------------------------------------------------- */
    case 'page-14': {
      drawSunburstPaper(ctx, 'right', 420, 660, 20);
      drawCornerTag(ctx, '14 - Note', 'right');

      // Massive sculpted coral starburst right behind the hero quote lines
      drawStippledStarburst(ctx, 640, 610, 680, 0.16, CORAL_TOP, CORAL_BOT, 0.96);

      drawGradientTitle(ctx, 'Leave', 48, 356, 204, 680, 'left', 700);
      drawGradientTitle(ctx, 'room to', 48, 540, 204, 860, 'left', 700);
      drawGradientTitle(ctx, 'wonder.', 48, 724, 204, 880, 'left', 700);

      drawRichParagraph(
        ctx,
        [
          { text: 'Good design invites people to ' },
          { text: 'slow down', color: TEAL_TXT },
          { text: ' and look a little ' },
          { text: 'closer', color: GOLD_TXT },
          { text: '.' },
        ],
        PAGE_TEX_W - 56,
        1014,
        740,
        60,
        48,
        'right'
      );

      drawSmallBurstDot(ctx, 130, 1140, 128, -0.35, TEAL_TOP, TEAL_BOT);
      drawPageNum(ctx, '15', 'right');
      break;
    }

    /* ---------------------------------------------------------------------- */
    /* PAGE 15 — NIGHT STUDIO (user's exact desk photo!)                       */
    /* ---------------------------------------------------------------------- */
    case 'page-15': {
      drawSunburstPaper(ctx, 'left', 740, 740, 16);
      drawCornerTag(ctx, '15 - Studio', 'right');

      drawStippledStarburst(ctx, 860, 320, 500, -0.22, TEAL_TOP, TEAL_BOT, 0.92);

      drawGradientTitle(ctx, 'Night', 48, 224, 196, 620, 'left', 700);
      drawGradientTitle(ctx, 'Studio.', 48, 396, 196, 760, 'left', 700);

      drawFramedMedia(ctx, photos.coding, 68, 476, 880, 514, 22, CORAL_RING, 10, -1.0, true, 0.28);

      drawRichParagraph(
        ctx,
        [
          { text: 'Late quiet hours stacked cleanly into ' },
          { text: 'shipped work', color: CORAL_TXT },
          { text: ' and ' },
          { text: 'sketches', color: GOLD_TXT },
          { text: '.' },
        ],
        PAGE_TEX_W - 56,
        1104,
        820,
        54,
        44,
        'right'
      );

      drawPageNum(ctx, '16', 'left');
      break;
    }

    /* ---------------------------------------------------------------------- */
    /* PAGE 16 — WORKING PRINCIPLES                                            */
    /* ---------------------------------------------------------------------- */
    case 'page-16': {
      drawSunburstPaper(ctx, 'right', 260, 960, 16);

      drawStippledStarburst(ctx, 900, 1140, 420, 0.2, GOLD_TOP, GOLD_BOT, 0.9);

      const rules: Array<[string, string, string, string, string]> = [
        ['01', 'Clarity over noise', TEAL_TXT, TEAL_TOP, TEAL_BOT],
        ['02', 'Draw every week', CORAL_TXT, CORAL_TOP, CORAL_BOT],
        ['03', 'Finish small things', GOLD_TXT, GOLD_TOP, GOLD_BOT],
        ['04', 'Learn the basics', TITLE_C3, TITLE_C1, TITLE_C3],
      ];

      let ry = 250;
      rules.forEach(([num, label, color, c1, c2], idx) => {
        drawNumberBadge(ctx, num, M + 42, ry, 42, c1, c2, CREAM);

        ctx.save();
        ctx.fillStyle = color;
        ctx.font = '800 72px "Satoshi", sans-serif';
        setTracking(ctx, '-2.2px');
        ctx.fillText(label, M + 114, ry + 24);
        setTracking(ctx, '0px');
        ctx.restore();

        if (idx < rules.length - 1) {
          ctx.fillStyle = 'rgba(13, 14, 18, 0.08)';
          ctx.fillRect(M + 114, ry + 98, CONTENT_W - 114, 3);
        }
        ry += 256;
      });

      drawCornerTag(ctx, '16 - Principles', 'right');
      drawPageNum(ctx, '17', 'right');
      break;
    }

    /* ---------------------------------------------------------------------- */
    /* PAGE 17 — REPOSITORY INDEX (all clickable!)                             */
    /* ---------------------------------------------------------------------- */
    case 'page-17': {
      drawSunburstPaper(ctx, 'left', 820, 260, 18);

      // Teal starburst tucked softly off the bottom-right corner clear of row 06
      drawStippledStarburst(ctx, 955, 1300, 310, 0.25, TEAL_TOP, TEAL_BOT, 0.88);

      drawGradientTitle(ctx, 'Index', 48, 224, 168, 520, 'left', 700);
      drawBadgePill(ctx, 'gkvarun', 564, 194, 392, 66, YELLOW_PILL, INK, 'github', 34);

      const accents: Array<[string, string, string]> = [
        [TEAL_TXT, TEAL_TOP, TEAL_BOT],
        [GOLD_TXT, GOLD_TOP, GOLD_BOT],
        [CORAL_TXT, CORAL_TOP, CORAL_BOT],
      ];

      const shortLabels: Record<string, string> = {
        'paperpulse-analysed-questions': 'Paperfisher',
        FlappyBirdRL: 'Flappy Bird DQN',
        '9626_JS': '9626 JS Reference',
        AppHide: 'AppHide Locker',
        'PaperSelect-V1.0': 'PaperSelect MV3',
        portfolio: 'Kinetic Art Archive',
      };

      // Clickable rows (App.tsx hotspot: x=68, y=322 + idx * 138, w=888, h=116)
      let iy = 322;
      ctxData.projects.forEach((proj, idx) => {
        const [acc, c1, c2] = accents[idx % accents.length];

        if (idx > 0) {
          ctx.fillStyle = 'rgba(13, 14, 18, 0.10)';
          ctx.fillRect(M, iy - 12, CONTENT_W, 3);
        }

        drawNumberBadge(ctx, `0${idx + 1}`, M + 38, iy + 54, 34, c1, c2, CREAM);

        ctx.fillStyle = INK;
        ctx.font = '700 44px "Satoshi", sans-serif';
        setTracking(ctx, '-1.2px');
        ctx.fillText(shortLabels[proj.repoName] ?? proj.title, M + 100, iy + 54);
        setTracking(ctx, '0px');

        ctx.fillStyle = MUTED;
        ctx.font = '600 28px "Satoshi", sans-serif';
        ctx.fillText(proj.language, M + 100, iy + 94);

        ctx.textAlign = 'right';
        ctx.fillStyle = acc;
        ctx.font = '800 32px "Satoshi", sans-serif';
        ctx.fillText(proj.liveUrl ? 'LIVE ↗' : '↗', PAGE_TEX_W - M, iy + 68);
        ctx.textAlign = 'left';

        iy += 138;
      });

      drawCornerTag(ctx, '17 - Archive', 'right');
      drawPageNum(ctx, '18', 'left');
      break;
    }

    /* ---------------------------------------------------------------------- */
    /* PAGE 18 — 2027 GOALS (grand closing spread)                             */
    /* ---------------------------------------------------------------------- */
    case 'page-18': {
      drawSunburstPaper(ctx, 'right', 260, 1080, 18);

      // Coral starburst shifted low into bottom-left corner so "03 Grow" reads crisply
      drawStippledStarburst(ctx, 140, 1235, 420, -0.22, CORAL_TOP, CORAL_BOT, 0.96);

      drawGradientTitle(ctx, 'Next In', 48, 224, 192, 740, 'left', 700);
      drawGradientTitle(ctx, '2027.', 48, 404, 210, 620, 'left', 700);

      const goals: Array<{ num: string; title: string; line: string; accent: string; c1: string; c2: string }> = [
        { num: '01', title: 'Ship', line: '3 polished open-source apps', accent: CORAL_TXT, c1: CORAL_TOP, c2: CORAL_BOT },
        { num: '02', title: 'Draw', line: '20-piece sketchbook & poster series', accent: TEAL_TXT, c1: TEAL_TOP, c2: TEAL_BOT },
        { num: '03', title: 'Grow', line: 'Math, systems & applied ML', accent: GOLD_TXT, c1: GOLD_TOP, c2: GOLD_BOT },
      ];

      let gy = 508;
      goals.forEach((g) => {
        drawNumberBadge(ctx, g.num, M + 42, gy + 44, 40, g.c1, g.c2, CREAM);

        ctx.fillStyle = g.accent;
        ctx.font = '800 72px "Satoshi", sans-serif';
        setTracking(ctx, '-2px');
        ctx.fillText(g.title, M + 114, gy + 52);
        setTracking(ctx, '0px');

        ctx.fillStyle = INK;
        ctx.font = '600 36px "Satoshi", sans-serif';
        ctx.fillText(g.line, M + 116, gy + 98);
        gy += 186;
      });

      drawBadgePill(ctx, 'gkvarun', 564, 1150, 392, 80, YELLOW_PILL, INK, 'github', 38);

      drawCornerTag(ctx, '18 - Next', 'right');
      drawPageNum(ctx, '19', 'right');
      break;
    }
  }
}
