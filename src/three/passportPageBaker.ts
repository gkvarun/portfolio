import * as THREE from 'three';
import {
  INK_PIGMENTS,
  InkColorId,
  MONTH_TIMELINE,
  PASSPORT_HOLDER,
  PlacedStamp,
  ProjectEntry,
  STAMP_DEFINITIONS,
  StampDefinition,
} from '../data/passportData';

export const PAGE_TEX_W = 1024;
export const PAGE_TEX_H = 1388;

export type PageHitAction =
  | { type: 'open-cover' }
  | { type: 'reopen-cover' }
  | { type: 'back-to-spread'; spread: number }
  | { type: 'jump-spread'; spread: number; stampId?: string }
  | { type: 'toggle-wall'; open: boolean }
  | { type: 'turn-prev' }
  | { type: 'turn-next' }
  | { type: 'inspect-project'; projectId: string; stampId?: string }
  | { type: 'inspect-stamp'; stampId: string }
  | { type: 'quick-stamp-exit' }
  | { type: 'open-url'; url: string; stampId?: string };

export interface UVHitRegion {
  /** Normalized canvas pixel bounds [0..1] where x: left->right, y: top->bottom */
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  label: string;
  action: PageHitAction;
}

export interface BakeContext {
  projects: ProjectEntry[];
  collectedStampIds: string[];
  customStamps: PlacedStamp[];
  githubSyncedCount: number;
  uvActive: boolean;
  portraitImg: HTMLImageElement | null;
}

export type SurfaceTextureKey =
  | 'cover-front'
  | 'back-cover'
  | 'closing-card'
  | 'wall-front'
  | 'wall-back'
  | `page-${number}`;

function hash2d(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

let cachedLightPaperTile: HTMLCanvasElement | null = null;
let cachedDarkPaperTile: HTMLCanvasElement | null = null;

export function getPaperTextureTile(darkSurface: boolean): HTMLCanvasElement {
  if (darkSurface && cachedDarkPaperTile) return cachedDarkPaperTile;
  if (!darkSurface && cachedLightPaperTile) return cachedLightPaperTile;

  const size = 256;
  const tile = document.createElement('canvas');
  tile.width = size;
  tile.height = size;
  const tctx = tile.getContext('2d')!;

  const img = tctx.createImageData(size, size);
  const d = img.data;
  for (let y = 0; y < size; y++) {
    const laidWave = Math.sin((y / 4.0) * Math.PI * 2) * 0.5;
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const n1 = hash2d(x * 0.35, y * 0.35) - 0.5;
      const n2 = hash2d(x * 1.1 + 31, y * 1.1 + 17) - 0.5;
      const speck = hash2d(x + 97, y + 53);

      if (darkSurface) {
        const isLight = speck > 0.52;
        d[idx] = isLight ? 255 : 10;
        d[idx + 1] = isLight ? 255 : 12;
        d[idx + 2] = isLight ? 255 : 22;
        d[idx + 3] = Math.round(Math.min(34, Math.abs(n1 * 22 + n2 * 18) + (speck > 0.94 ? 14 : 0)));
      } else {
        const grain = n1 * 18 + n2 * 14 + laidWave * 5;
        const warmShift = grain >= 0;
        d[idx] = warmShift ? 255 : 44;
        d[idx + 1] = warmShift ? 250 : 38;
        d[idx + 2] = warmShift ? 236 : 30;
        const baseAlpha = Math.abs(grain) * 0.9 + (speck > 0.965 ? 16 : 0);
        d[idx + 3] = Math.round(Math.min(28, baseAlpha));
      }
    }
  }
  tctx.putImageData(img, 0, 0);

  // Fine archival cellulose fibers wrapped across tile edges
  tctx.lineWidth = 0.7;
  for (let i = 0; i < 95; i++) {
    const fx = hash2d(i, 41) * size;
    const fy = hash2d(i, 73) * size;
    const ang = hash2d(i, 99) * Math.PI * 2;
    const len = 6 + hash2d(i, 13) * 14;
    const curve = (hash2d(i, 29) - 0.5) * 6;
    const alpha = darkSurface
      ? 0.025 + hash2d(i, 61) * 0.04
      : 0.022 + hash2d(i, 61) * 0.036;
    tctx.strokeStyle = darkSurface
      ? `rgba(255,255,255,${alpha.toFixed(3)})`
      : i % 3 === 0
      ? `rgba(182,158,120,${alpha.toFixed(3)})`
      : `rgba(60,55,48,${alpha.toFixed(3)})`;
    tctx.beginPath();
    tctx.moveTo(fx, fy);
    tctx.quadraticCurveTo(
      fx + Math.cos(ang) * len * 0.5 - Math.sin(ang) * curve,
      fy + Math.sin(ang) * len * 0.5 + Math.cos(ang) * curve,
      fx + Math.cos(ang) * len,
      fy + Math.sin(ang) * len
    );
    tctx.stroke();
  }

  if (darkSurface) cachedDarkPaperTile = tile;
  else cachedLightPaperTile = tile;
  return tile;
}

function drawPaperBase(
  ctx: CanvasRenderingContext2D,
  bgColor: string,
  side: 'left' | 'right',
  darkSurface: boolean,
  uvActive: boolean
) {
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, PAGE_TEX_W, PAGE_TEX_H);

  // Tactile cotton pulp & laid paper grain tiled across page
  const tile = getPaperTextureTile(darkSurface);
  const pattern = ctx.createPattern(tile, 'repeat');
  if (pattern) {
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, PAGE_TEX_W, PAGE_TEX_H);
  }

  // Soft organic warm paper mottling so sheet never feels flat-filled
  if (!darkSurface) {
    const sheen = ctx.createRadialGradient(
      side === 'left' ? PAGE_TEX_W * 0.35 : PAGE_TEX_W * 0.65,
      PAGE_TEX_H * 0.3,
      40,
      PAGE_TEX_W * 0.5,
      PAGE_TEX_H * 0.5,
      PAGE_TEX_H * 0.72
    );
    sheen.addColorStop(0, 'rgba(255, 253, 246, 0.16)');
    sheen.addColorStop(0.65, 'rgba(235, 226, 206, 0.05)');
    sheen.addColorStop(1, 'rgba(205, 194, 174, 0.12)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, PAGE_TEX_W, PAGE_TEX_H);
  }

  // Spine V-fold gutter shading & soft outer edge page highlight
  const gutterGrad =
    side === 'left'
      ? ctx.createLinearGradient(PAGE_TEX_W - 150, 0, PAGE_TEX_W, 0)
      : ctx.createLinearGradient(0, 0, 150, 0);

  if (side === 'left') {
    gutterGrad.addColorStop(0, 'rgba(0,0,0,0)');
    gutterGrad.addColorStop(0.55, 'rgba(255,251,238,0.08)');
    gutterGrad.addColorStop(0.84, 'rgba(8,10,14,0.16)');
    gutterGrad.addColorStop(1, 'rgba(4,5,8,0.52)');
  } else {
    gutterGrad.addColorStop(0, 'rgba(4,5,8,0.56)');
    gutterGrad.addColorStop(0.16, 'rgba(8,10,14,0.18)');
    gutterGrad.addColorStop(0.45, 'rgba(255,252,242,0.1)');
    gutterGrad.addColorStop(1, 'rgba(0,0,0,0)');
  }
  ctx.fillStyle = gutterGrad;
  ctx.fillRect(0, 0, PAGE_TEX_W, PAGE_TEX_H);

  // Subtle multi-sheet outer rim shading
  ctx.fillStyle = 'rgba(20,18,16,0.1)';
  if (side === 'left') {
    ctx.fillRect(0, 0, 8, PAGE_TEX_H);
  } else {
    ctx.fillRect(PAGE_TEX_W - 8, 0, 8, PAGE_TEX_H);
  }

  if (uvActive) {
    const uv = ctx.createRadialGradient(
      PAGE_TEX_W * 0.5,
      PAGE_TEX_H * 0.45,
      80,
      PAGE_TEX_W * 0.5,
      PAGE_TEX_H * 0.5,
      720
    );
    uv.addColorStop(0, 'rgba(56, 189, 248, 0.16)');
    uv.addColorStop(1, 'rgba(67, 56, 202, 0.24)');
    ctx.fillStyle = uv;
    ctx.fillRect(0, 0, PAGE_TEX_W, PAGE_TEX_H);
  }
}

function drawPerforatedMargin(ctx: CanvasRenderingContext2D, darkInk: boolean) {
  const letters = ['G', 'K', 'V', 'A', 'R', 'U', 'N'];
  ctx.save();
  ctx.fillStyle = darkInk ? 'rgba(30,32,36,0.34)' : 'rgba(255,255,255,0.32)';
  ctx.font = '600 22px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  letters.forEach((ch, idx) => {
    ctx.fillText(ch, PAGE_TEX_W - 36, 120 + idx * 44);
  });
  ctx.restore();
}

function drawSpreadBadge(
  ctx: CanvasRenderingContext2D,
  num: string,
  label: string,
  light = false
) {
  ctx.save();
  ctx.fillStyle = light ? '#F3F1EC' : '#181A1F';
  drawRoundedRect(ctx, 72, 68, 92, 34, 17);
  ctx.fill();

  ctx.fillStyle = light ? '#181A1F' : '#F3F1EC';
  ctx.font = '600 18px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`Nº ${num}`, 118, 86);

  ctx.fillStyle = light ? 'rgba(243,241,236,0.88)' : '#2C2F36';
  ctx.font = '500 20px "IBM Plex Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(label, 186, 86);
  ctx.restore();
}

function drawTurnCornerButton(
  ctx: CanvasRenderingContext2D,
  side: 'left' | 'right',
  hits: UVHitRegion[],
  action: PageHitAction,
  label: string
) {
  void ctx;
  void side;
  void hits;
  void action;
  void label;
}

function drawStampGraphic(
  ctx: CanvasRenderingContext2D,
  stamp: StampDefinition,
  cx: number,
  cy: number,
  scale: number,
  rotationDeg: number,
  inkId?: InkColorId,
  uvActive = false
) {
  const pigment =
    INK_PIGMENTS.find((p) => p.id === (inkId || stamp.defaultInk)) || INK_PIGMENTS[0];
  const color = pigment.hex;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((rotationDeg * Math.PI) / 180);
  ctx.scale(scale, scale);

  if (uvActive) {
    ctx.shadowColor = pigment.glow;
    ctx.shadowBlur = 18;
  }

  if (stamp.shape === 'seal') {
    const grad = ctx.createRadialGradient(-24, -28, 12, 0, 0, 120);
    grad.addColorStop(0, '#F9E9AD');
    grad.addColorStop(0.48, '#D8B042');
    grad.addColorStop(1, '#94701B');
    ctx.fillStyle = grad;
    ctx.beginPath();
    for (let i = 0; i < 28; i++) {
      const a = (i * Math.PI * 2) / 28;
      const r = i % 2 === 0 ? 112 : 98;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#6E5110';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, 82, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = 'rgba(255,244,194,0.7)';
    ctx.beginPath();
    ctx.arc(0, 0, 70, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#4E3809';
    ctx.textAlign = 'center';
    ctx.font = '600 16px "IBM Plex Mono", monospace';
    ctx.fillText(stamp.title, 0, -16);
    ctx.font = '700 30px "IBM Plex Mono", monospace';
    ctx.fillText(stamp.portCode, 0, 22);
  } else if (stamp.shape === 'postage') {
    const pw = 186;
    const ph = 216;
    ctx.fillStyle = '#ECE8DF';
    ctx.shadowColor = 'rgba(0,0,0,0.24)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 6;
    ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    // Subtle scalloped edge perforations
    ctx.strokeStyle = 'rgba(24,26,31,0.16)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 5]);
    ctx.strokeRect(-pw / 2 + 2, -ph / 2 + 2, pw - 4, ph - 4);
    ctx.setLineDash([]);

    ctx.fillStyle = '#4A4E57';
    ctx.font = '500 13px "IBM Plex Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(stamp.issueDate, -pw / 2 + 14, -ph / 2 + 24);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(pw / 2 - 20, -ph / 2 + 19, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -4, 48, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.font = '700 18px "Satoshi", sans-serif';
    ctx.fillText(stamp.portCode, 0, 4);

    ctx.fillStyle = 'rgba(29,31,36,0.15)';
    ctx.fillRect(-pw / 2 + 12, ph / 2 - 44, pw - 24, 1.5);
    ctx.fillStyle = '#181A1F';
    ctx.font = '700 15px "Satoshi", sans-serif';
    ctx.fillText(stamp.title, 0, ph / 2 - 18);
  } else {
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.92;
    if (stamp.shape === 'circle') {
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, 118, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, 102, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(0, 0, 68, 0, Math.PI * 2);
      ctx.stroke();
    } else if (stamp.shape === 'rect') {
      ctx.lineWidth = 5.5;
      drawRoundedRect(ctx, -130, -80, 260, 160, 8);
      ctx.stroke();
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, -118, -68, 236, 136, 4);
      ctx.stroke();
    } else if (stamp.shape === 'hex') {
      const hex = (r: number) => {
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3 - Math.PI / 2;
          const x = Math.cos(a) * r;
          const y = Math.sin(a) * r;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
      };
      ctx.lineWidth = 5;
      hex(124);
      ctx.stroke();
      ctx.lineWidth = 2;
      hex(108);
      ctx.stroke();
    }

    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.font = '600 15px "IBM Plex Mono", monospace';
    ctx.fillText(stamp.title, 0, -34);
    ctx.font = '700 31px "IBM Plex Mono", monospace';
    ctx.fillText(stamp.portCode, 0, 12);
    ctx.font = '600 14px "IBM Plex Mono", monospace';
    ctx.fillText(stamp.issueDate, 0, 48);
  }

  if (uvActive) {
    ctx.fillStyle = '#38BDF8';
    ctx.font = '600 15px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`UV: ${stamp.uvMessage}`, 0, 136);
  }
  ctx.restore();
}

function drawCustomPlacedStamps(
  ctx: CanvasRenderingContext2D,
  pageIndex: number,
  bakeCtx: BakeContext,
  hits: UVHitRegion[]
) {
  const placedList = bakeCtx.customStamps.filter((s) => s.pageIndex === pageIndex);
  for (const placed of placedList) {
    const def = STAMP_DEFINITIONS.find((d) => d.id === placed.stampId);
    if (!def) continue;
    const cx = (placed.xPercent / 100) * PAGE_TEX_W;
    const cy = (placed.yPercent / 100) * PAGE_TEX_H;
    drawStampGraphic(ctx, def, cx, cy, 0.85, placed.rotation, placed.ink, bakeCtx.uvActive);
    hits.push({
      x0: (cx - 105) / PAGE_TEX_W,
      y0: (cy - 105) / PAGE_TEX_H,
      x1: (cx + 105) / PAGE_TEX_W,
      y1: (cy + 105) / PAGE_TEX_H,
      label: `Inspect ${def.portCode} Seal`,
      action: { type: 'inspect-stamp', stampId: def.id },
    });
  }

  if (bakeCtx.uvActive) {
    ctx.save();
    ctx.fillStyle = '#38BDF8';
    ctx.font = '500 18px "IBM Plex Mono", monospace';
    ctx.fillText(
      `UV-VERIFIED · GKVARUN · P${String(pageIndex).padStart(2, '0')}`,
      72,
      PAGE_TEX_H - 36
    );
    ctx.restore();
  }
}

function tileValueNoise(
  x: number,
  y: number,
  size: number,
  period: number,
  seed: number
): number {
  const fx = (((x / size) * period) % period + period) % period;
  const fy = (((y / size) * period) % period + period) % period;
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const x1 = (x0 + 1) % period;
  const y1 = (y0 + 1) % period;
  const tx = fx - x0;
  const ty = fy - y0;
  const ux = tx * tx * (3 - 2 * tx);
  const uy = ty * ty * (3 - 2 * ty);
  const n00 = hash2d(x0 + seed * 13.7, y0 + seed * 29.3);
  const n10 = hash2d(x1 + seed * 13.7, y0 + seed * 29.3);
  const n01 = hash2d(x0 + seed * 13.7, y1 + seed * 29.3);
  const n11 = hash2d(x1 + seed * 13.7, y1 + seed * 29.3);
  const nx0 = n00 + (n10 - n00) * ux;
  const nx1 = n01 + (n11 - n01) * ux;
  return nx0 + (nx1 - nx0) * uy;
}

function tileFbm(x: number, y: number, size: number, basePeriod: number, seed: number): number {
  const n1 = tileValueNoise(x, y, size, basePeriod, seed);
  const n2 = tileValueNoise(x, y, size, basePeriod * 2, seed + 19);
  const n3 = tileValueNoise(x, y, size, basePeriod * 4, seed + 41);
  return n1 * 0.55 + n2 * 0.30 + n3 * 0.15;
}

function leatherVoronoi(
  x: number,
  y: number,
  size: number,
  cell: number,
  seedOffset: number
): { d1: number; d2: number } {
  // Multi-octave periodic domain warp so grain boundaries curve & wrinkle roughly (never straight)
  const cellsAcross = Math.max(4, Math.round(size / cell));
  const wx =
    x +
    (tileFbm(x, y, size, cellsAcross, 11 + seedOffset) - 0.5) * (cell * 0.64) +
    (tileValueNoise(x, y, size, cellsAcross * 4, 37 + seedOffset) - 0.5) * (cell * 0.24) +
    (tileValueNoise(x, y, size, cellsAcross * 8, 61 + seedOffset) - 0.5) * (cell * 0.12);
  const wy =
    y +
    (tileFbm(x, y, size, cellsAcross, 23 + seedOffset) - 0.5) * (cell * 0.64) +
    (tileValueNoise(x, y, size, cellsAcross * 4, 43 + seedOffset) - 0.5) * (cell * 0.24) +
    (tileValueNoise(x, y, size, cellsAcross * 8, 79 + seedOffset) - 0.5) * (cell * 0.12);

  const px = ((wx % size) + size) % size;
  const py = ((wy % size) + size) % size;
  const grid = Math.round(size / cell);
  const gx = Math.floor(px / cell);
  const gy = Math.floor(py / cell);

  let minD1 = 9999;
  let minD2 = 9999;

  for (let oy = -1; oy <= 1; oy++) {
    const ny = (gy + oy + grid) % grid;
    for (let ox = -1; ox <= 1; ox++) {
      const nx = (gx + ox + grid) % grid;
      const sx = (nx + 0.14 + hash2d(nx * 17 + ny + seedOffset, 11 + seedOffset) * 0.72) * cell;
      const sy = (ny + 0.14 + hash2d(nx + seedOffset, ny * 23 + 31 + seedOffset) * 0.72) * cell;
      let dx = sx - px;
      let dy = sy - py;
      if (dx > size / 2) dx -= size;
      if (dx < -size / 2) dx += size;
      if (dy > size / 2) dy -= size;
      if (dy < -size / 2) dy += size;
      // Diagonal hide pull preserving exact torus tiling
      const u = dx * 0.92 + dy * 0.36;
      const v = -dx * 0.26 + dy * 1.06;
      const dist = Math.hypot(u, v);
      if (dist < minD1) {
        minD2 = minD1;
        minD1 = dist;
      } else if (dist < minD2) {
        minD2 = dist;
      }
    }
  }
  return { d1: minD1, d2: minD2 };
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

let cachedBlueLeatherTiles: { shallow: HTMLCanvasElement; deep: HTMLCanvasElement } | null = null;

function getBlueLeatherTiles(): { shallow: HTMLCanvasElement; deep: HTMLCanvasElement } {
  if (cachedBlueLeatherTiles) return cachedBlueLeatherTiles;
  const size = 384;
  const cell = 32; // 12x12 cells per tile -> ~32 organic grains across 1024px cover width
  const subCell = 12;

  const heightField = new Float32Array(size * size);
  const edgeField = new Float32Array(size * size);
  const ridgeField = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const macro = leatherVoronoi(x, y, size, cell, 0);
      const micro = leatherVoronoi(x, y, size, subCell, 73);

      const roughJitter = (tileFbm(x, y, size, 48, 101) - 0.5) * 0.13;
      const edgeRatio = (macro.d2 - macro.d1) / (cell * 0.45);
      const edgeJagged = Math.max(0, edgeRatio + roughJitter);

      // Raised crinkled ridge shoulder flanking the narrow grain crease
      const ridgeCrest =
        smoothstep(0.0, 0.04, edgeJagged) * (1.0 - smoothstep(0.055, 0.22, edgeJagged));
      const ridgeBreakup =
        0.38 + 0.62 * smoothstep(0.24, 0.78, tileFbm(x, y, size, 64, 151));
      const ridge = ridgeCrest * ridgeBreakup;

      const cup = smoothstep(0.04, 0.24, edgeRatio);
      const interiorBump = tileFbm(x, y, size, 36, 211);
      const dome = Math.pow(Math.max(0, 1 - macro.d1 / (cell * 0.88)), 0.6);

      const subRatio = (micro.d2 - micro.d1) / (subCell * 0.48);
      const subCrinkle = 0.5 + 0.5 * smoothstep(0.0, 0.34, subRatio);

      const poreNoise = (hash2d(x * 1.13, y * 1.37) - 0.5) * 0.045;
      const h =
        0.46 +
        0.14 * cup +
        0.16 * dome +
        0.24 * ridge +
        subCrinkle * 0.11 +
        (interiorBump - 0.5) * 0.14 +
        poreNoise;
      const idx = y * size + x;
      heightField[idx] = Math.max(0, Math.min(1, h));
      edgeField[idx] = smoothstep(0.0, 0.18, edgeRatio);
      ridgeField[idx] = ridge;
    }
  }

  // Top-left studio key light & waxy specular half-vector
  const lx = -0.62;
  const ly = -0.74;
  const lz = 0.26;
  const lLen = Math.hypot(lx, ly, lz);
  const lnx = lx / lLen;
  const lny = ly / lLen;
  const lnz = lz / lLen;

  const hx = -0.34;
  const hy = -0.44;
  const hz = 0.83;
  const hLen = Math.hypot(hx, hy, hz);
  const hnx = hx / hLen;
  const hny = hy / hLen;
  const hnz = hz / hLen;

  const renderTile = (
    normalStrength: number,
    aoFloor: number,
    baseFloor: number,
    diffGain: number,
    hGain: number,
    specGain: number,
    ridgeGain: number
  ): HTMLCanvasElement => {
    const tile = document.createElement('canvas');
    tile.width = size;
    tile.height = size;
    const tctx = tile.getContext('2d')!;
    const img = tctx.createImageData(size, size);
    const d = img.data;

    for (let y = 0; y < size; y++) {
      const yU = (y - 1 + size) % size;
      const yD = (y + 1) % size;
      for (let x = 0; x < size; x++) {
        const xL = (x - 1 + size) % size;
        const xR = (x + 1) % size;
        const i = y * size + x;
        const h = heightField[i];
        const ao = aoFloor + (1 - aoFloor) * edgeField[i];
        const ridge = ridgeField[i];

        const dX = (heightField[y * size + xR] - heightField[y * size + xL]) * normalStrength;
        const dY = (heightField[yD * size + x] - heightField[yU * size + x]) * normalStrength;
        const nLen = Math.hypot(dX, dY, 1);
        const nx = -dX / nLen;
        const ny = -dY / nLen;
        const nz = 1 / nLen;

        const diff = Math.max(0, nx * lnx + ny * lny + nz * lnz);
        const spec =
          Math.pow(Math.max(0, nx * hnx + ny * hny + nz * hnz), 12) * (0.35 + 0.65 * h);

        const shade = ao * (baseFloor + diffGain * diff + hGain * h);
        const ridgeHighlight = ridge * ridgeGain * (0.55 + 0.45 * diff + 0.55 * spec);

        // Keep R below 124 so WebGL leatherMask remains 1.0 and holographic foilMask stays 0.0
        const r = Math.min(
          122,
          Math.round(50 * shade + spec * specGain * 0.55 + ridgeHighlight * 0.72)
        );
        const g = Math.min(
          144,
          Math.round(68 * shade + spec * specGain * 0.72 + ridgeHighlight * 0.88)
        );
        const b = Math.min(
          214,
          Math.round(120 * shade + spec * specGain * 1.08 + ridgeHighlight * 1.24)
        );

        const px = i * 4;
        d[px] = r;
        d[px + 1] = g;
        d[px + 2] = b;
        d[px + 3] = 255;
      }
    }
    tctx.putImageData(img, 0, 0);
    return tile;
  };

  // Very shallow creases toward the light with bright rough ridge highlights; deeper crevices away from light
  const shallow = renderTile(0.85, 0.94, 0.86, 0.14, 0.05, 22, 46);
  const deep = renderTile(1.85, 0.80, 0.76, 0.26, 0.10, 44, 58);

  cachedBlueLeatherTiles = { shallow, deep };
  return cachedBlueLeatherTiles;
}

export function paintBlueLeatherBase(ctx: CanvasRenderingContext2D, spineSide: 'left' | 'right') {
  const { shallow, deep } = getBlueLeatherTiles();

  // 1) Very shallow grain near top-left key light
  const shallowPattern = ctx.createPattern(shallow, 'repeat');
  if (shallowPattern) {
    ctx.fillStyle = shallowPattern;
    ctx.fillRect(0, 0, PAGE_TEX_W, PAGE_TEX_H);
  } else {
    ctx.fillStyle = '#33467A';
    ctx.fillRect(0, 0, PAGE_TEX_W, PAGE_TEX_H);
  }

  // 2) Blend aligned deep-crevice tile progressively away from the light
  const deepPattern = ctx.createPattern(deep, 'repeat');
  if (deepPattern) {
    const deepLayer = document.createElement('canvas');
    deepLayer.width = PAGE_TEX_W;
    deepLayer.height = PAGE_TEX_H;
    const dctx = deepLayer.getContext('2d')!;
    dctx.fillStyle = deepPattern;
    dctx.fillRect(0, 0, PAGE_TEX_W, PAGE_TEX_H);

    dctx.globalCompositeOperation = 'destination-in';
    const depthGrad = dctx.createLinearGradient(
      PAGE_TEX_W * 0.14,
      PAGE_TEX_H * 0.12,
      PAGE_TEX_W * 0.88,
      PAGE_TEX_H * 0.86
    );
    depthGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    depthGrad.addColorStop(0.32, 'rgba(0, 0, 0, 0.16)');
    depthGrad.addColorStop(0.68, 'rgba(0, 0, 0, 0.68)');
    depthGrad.addColorStop(1, 'rgba(0, 0, 0, 1)');
    dctx.fillStyle = depthGrad;
    dctx.fillRect(0, 0, PAGE_TEX_W, PAGE_TEX_H);

    ctx.drawImage(deepLayer, 0, 0);
  }

  // Soft top-left sunlit studio falloff & right-edge shadow dapple
  const studioGrad = ctx.createLinearGradient(0, 0, PAGE_TEX_W, PAGE_TEX_H);
  studioGrad.addColorStop(0, 'rgba(130, 162, 232, 0.22)');
  studioGrad.addColorStop(0.45, 'rgba(58, 82, 148, 0.05)');
  studioGrad.addColorStop(1, 'rgba(14, 22, 50, 0.38)');
  ctx.fillStyle = studioGrad;
  ctx.fillRect(0, 0, PAGE_TEX_W, PAGE_TEX_H);

  // Subtle diagonal organic shade across lower-right corner
  const shadePool = ctx.createRadialGradient(
    PAGE_TEX_W * 0.88,
    PAGE_TEX_H * 0.62,
    40,
    PAGE_TEX_W * 0.85,
    PAGE_TEX_H * 0.62,
    PAGE_TEX_H * 0.52
  );
  shadePool.addColorStop(0, 'rgba(10, 16, 40, 0.28)');
  shadePool.addColorStop(0.65, 'rgba(12, 20, 46, 0.12)');
  shadePool.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = shadePool;
  ctx.fillRect(0, 0, PAGE_TEX_W, PAGE_TEX_H);

  // Spine rib, hinge crease groove, and perimeter saddle stitching
  if (spineSide === 'left') {
    const spineGrad = ctx.createLinearGradient(0, 0, 74, 0);
    spineGrad.addColorStop(0, 'rgba(12, 18, 42, 0.56)');
    spineGrad.addColorStop(0.24, 'rgba(170, 194, 244, 0.22)');
    spineGrad.addColorStop(0.45, 'rgba(20, 30, 66, 0.14)');
    spineGrad.addColorStop(0.62, 'rgba(10, 15, 36, 0.84)');
    spineGrad.addColorStop(0.76, 'rgba(165, 190, 242, 0.2)');
    spineGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = spineGrad;
    ctx.fillRect(0, 0, 74, PAGE_TEX_H);
  } else {
    const spineGrad = ctx.createLinearGradient(PAGE_TEX_W - 74, 0, PAGE_TEX_W, 0);
    spineGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    spineGrad.addColorStop(0.24, 'rgba(165, 190, 242, 0.2)');
    spineGrad.addColorStop(0.38, 'rgba(10, 15, 36, 0.84)');
    spineGrad.addColorStop(0.55, 'rgba(20, 30, 66, 0.14)');
    spineGrad.addColorStop(0.76, 'rgba(170, 194, 244, 0.22)');
    spineGrad.addColorStop(1, 'rgba(12, 18, 42, 0.56)');
    ctx.fillStyle = spineGrad;
    ctx.fillRect(PAGE_TEX_W - 74, 0, 74, PAGE_TEX_H);
  }

  // Saddle-stitched leather perimeter seam (matches rounded outer corners)
  const stitchX = spineSide === 'left' ? 68 : 22;
  const stitchW = PAGE_TEX_W - 90;
  const stitchY = 22;
  const stitchH = PAGE_TEX_H - 44;

  // Faint dark stitch groove shadow
  ctx.strokeStyle = 'rgba(10, 16, 38, 0.42)';
  ctx.lineWidth = 2.6;
  ctx.setLineDash([7, 5]);
  drawRoundedRect(ctx, stitchX, stitchY + 1.5, stitchW, stitchH, 32);
  ctx.stroke();

  // Pale indigo-silver thread dashes
  ctx.strokeStyle = 'rgba(196, 214, 250, 0.46)';
  ctx.lineWidth = 1.8;
  ctx.setLineDash([7, 5]);
  drawRoundedRect(ctx, stitchX, stitchY, stitchW, stitchH, 32);
  ctx.stroke();
  ctx.setLineDash([]);
}

/**
 * Bakes any 3D passport surface into its 1024x1388 canvas & collects interactive UV hitboxes.
 */
export function bakeSurfaceCanvas(
  key: SurfaceTextureKey,
  canvas: HTMLCanvasElement,
  bakeCtx: BakeContext
): UVHitRegion[] {
  canvas.width = PAGE_TEX_W;
  canvas.height = PAGE_TEX_H;
  const ctx = canvas.getContext('2d')!;
  const hits: UVHitRegion[] = [];

  if (key === 'cover-front') {
    paintBlueLeatherBase(ctx, 'left');

    ctx.fillStyle = 'rgba(222, 234, 255, 0.9)';
    ctx.font = '500 22px "IBM Plex Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('GKVARUN', 96, 118);
    ctx.textAlign = 'right';
    ctx.fillText('2026', PAGE_TEX_W - 68, 118);

    const foil = ctx.createLinearGradient(PAGE_TEX_W * 0.25, 65, PAGE_TEX_W * 0.78, 250);
    foil.addColorStop(0, '#FFFFFF');
    foil.addColorStop(0.42, '#DCE6FA');
    foil.addColorStop(0.75, '#BAC8E6');
    foil.addColorStop(1, '#F6FAFF');
    ctx.fillStyle = foil;
    ctx.font = '900 72px "Satoshi", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BUILDER', PAGE_TEX_W / 2 + 16, 162);
    ctx.fillText('PASSPORT', PAGE_TEX_W / 2 + 16, 240);

    // Metallic Dot Matrix Crest (catches WebGL holographic foil shimmer)
    const cols = 19;
    const rows = 18;
    const crestSize = 460;
    const startX = PAGE_TEX_W / 2 + 16 - crestSize / 2;
    const startY = PAGE_TEX_H / 2 - crestSize / 2 + 20;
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
    ctx.font = '500 24px "IBM Plex Mono", monospace';
    ctx.fillText(PASSPORT_HOLDER.fullName.toUpperCase(), PAGE_TEX_W / 2 + 16, PAGE_TEX_H - 96);

    hits.push({
      x0: 0,
      y0: 0,
      x1: 1,
      y1: 1,
      label: 'Open 2026 Builder Passport',
      action: { type: 'open-cover' },
    });
    return hits;
  }

  if (key === 'back-cover') {
    paintBlueLeatherBase(ctx, 'right');

    // Debossed dot matrix crest on back leather board
    const cols = 19;
    const rows = 18;
    const crestSize = 230;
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
          ctx.arc(startX + col * 12.6, startY + row * 12.6, 4.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    ctx.fillStyle = 'rgba(216, 229, 255, 0.8)';
    ctx.font = '500 21px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('GKVARUN BUILDER PASSPORT', PAGE_TEX_W / 2 - 16, PAGE_TEX_H - 96);
    ctx.fillStyle = 'rgba(186, 208, 248, 0.52)';
    ctx.font = '500 17px "IBM Plex Mono", monospace';
    ctx.fillText('2026 EDITION · ARCHIVE', PAGE_TEX_W / 2 - 16, PAGE_TEX_H - 56);

    hits.push({
      x0: 0,
      y0: 0,
      x1: 1,
      y1: 1,
      label: 'Flip back to Spread 07',
      action: { type: 'back-to-spread', spread: 7 },
    });
    return hits;
  }

  if (key === 'closing-card') {
    const grad = ctx.createLinearGradient(0, 0, 0, PAGE_TEX_H);
    grad.addColorStop(0, '#EDEBE5');
    grad.addColorStop(1, '#DFDDD5');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, PAGE_TEX_W, PAGE_TEX_H);

    ctx.fillStyle = '#181A1F';
    ctx.font = '500 62px "Lora", serif';
    ctx.textAlign = 'left';
    ctx.fillText('What Will You', 72, 120);
    ctx.fillText('Build Next?', 72, 188);

    ctx.fillStyle = '#3E424A';
    ctx.font = '500 24px "IBM Plex Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText('GitHub', PAGE_TEX_W - 72, 108);
    ctx.fillText('2027', PAGE_TEX_W - 72, 142);

    // Dot-matrix gift emblem
    const cols = 19;
    const rows = 13;
    const gStartX = PAGE_TEX_W / 2 - (cols * 28) / 2;
    const gStartY = 390;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const inBox = r >= 4 && r <= 11 && c >= 4 && c <= 14;
        const inLid = r >= 2 && r <= 3 && c >= 3 && c <= 15;
        const inBow =
          (r === 0 && (c === 7 || c === 8 || c === 10 || c === 11)) ||
          (r === 1 && c >= 6 && c <= 12 && c !== 9);
        const ribbonGap = c === 9 && r >= 2;
        const lidGap = r === 4;
        const dark = (inBox || inLid || inBow) && !ribbonGap && !lidGap;
        ctx.fillStyle = dark ? 'rgba(24,26,31,0.92)' : 'rgba(24,26,31,0.16)';
        const sz = dark ? 15 : 9;
        drawRoundedRect(ctx, gStartX + c * 28, gStartY + r * 28, sz, sz, dark ? 3 : 4.5);
        ctx.fill();
      }
    }

    ctx.strokeStyle = 'rgba(0,0,0,0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(72, 960);
    ctx.lineTo(PAGE_TEX_W - 72, 960);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#555963';
    ctx.font = '500 22px "IBM Plex Mono", monospace';
    ctx.fillText(
      `Continue building · ${bakeCtx.githubSyncedCount} public repositories`,
      72,
      1012
    );

    ctx.fillStyle = '#181A1F';
    ctx.font = '500 42px "Lora", serif';
    ctx.fillText('Explore GitHub Projects', 72, 1070);

    // GitHub CTA button
    ctx.fillStyle = '#111215';
    drawRoundedRect(ctx, 72, 1122, PAGE_TEX_W - 144, 96, 8);
    ctx.fill();
    ctx.fillStyle = '#F3F1EC';
    ctx.font = '500 28px "IBM Plex Mono", monospace';
    ctx.fillText('Visit github.com/gkvarun', 112, 1180);
    ctx.textAlign = 'right';
    ctx.fillText('→', PAGE_TEX_W - 112, 1180);

    hits.push({
      x0: 72 / PAGE_TEX_W,
      y0: 1122 / PAGE_TEX_H,
      x1: (PAGE_TEX_W - 72) / PAGE_TEX_W,
      y1: 1218 / PAGE_TEX_H,
      label: 'Open github.com/gkvarun',
      action: { type: 'open-url', url: PASSPORT_HOLDER.githubUrl },
    });

    ctx.textAlign = 'center';
    ctx.fillStyle = '#4A4E57';
    ctx.font = '500 24px "IBM Plex Mono", monospace';
    ctx.fillText('← Reopen from Cover', PAGE_TEX_W / 2, 1284);
    hits.push({
      x0: 180 / PAGE_TEX_W,
      y0: 1236 / PAGE_TEX_H,
      x1: (PAGE_TEX_W - 180) / PAGE_TEX_W,
      y1: 1330 / PAGE_TEX_H,
      label: 'Reopen from Front Cover',
      action: { type: 'reopen-cover' },
    });

    return hits;
  }

  if (key === 'wall-front') {
    drawPaperBase(ctx, '#212326', 'right', true, bakeCtx.uvActive);
    drawPerforatedMargin(ctx, false);

    ctx.fillStyle = '#EF6565';
    ctx.font = '900 156px "Satoshi", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('THE', 74, 232);
    ctx.fillText('WALL', 74, 380);

    ctx.fillStyle = '#F3F1EC';
    ctx.font = '400 34px "Lora", serif';
    ctx.fillText('Every square is a build milestone', 74, 480);
    ctx.fillText('of your year.', 74, 524);

    ctx.fillStyle = '#EF6565';
    ctx.font = '600 26px "IBM Plex Mono", monospace';
    ctx.fillText('OPEN ME  →', 74, 620);

    ctx.fillStyle = 'rgba(255,255,255,0.48)';
    ctx.font = '500 20px "IBM Plex Mono", monospace';
    ctx.fillText('Click flap to unfold 2026 grid in 3D', 74, PAGE_TEX_H - 72);

    hits.push({
      x0: 0,
      y0: 0,
      x1: 1,
      y1: 1,
      label: 'Unfold THE WALL 2026 Contribution Grid',
      action: { type: 'toggle-wall', open: true },
    });
    return hits;
  }

  if (key === 'wall-back') {
    drawPaperBase(ctx, '#DFDDD6', 'right', false, bakeCtx.uvActive);

    ctx.fillStyle = '#181A1F';
    ctx.font = '600 28px "IBM Plex Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('2026', 68, 92);

    ctx.fillStyle = '#464A52';
    ctx.font = '500 20px "IBM Plex Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText('CLOSE FLAP ←', PAGE_TEX_W - 68, 92);

    const rows = [
      { m: 'JAN', bars: [] as number[] },
      { m: 'FEB', bars: [] as number[] },
      { m: 'MAR', bars: [] as number[] },
      { m: 'APR', bars: [] as number[] },
      { m: 'MAY', bars: [4] },
      { m: 'JUN', bars: [] as number[] },
      { m: 'JUL', bars: [] as number[] },
      { m: 'AUG', bars: [11] },
      { m: 'SEP', bars: [2, 8, 13] },
      { m: 'OCT', bars: [6] },
      { m: 'NOV', bars: [] as number[] },
      { m: 'DEC', bars: [3, 7, 12] },
    ];

    ctx.textAlign = 'left';
    rows.forEach((row, rIdx) => {
      const y = 162 + rIdx * 88;
      ctx.fillStyle = '#464A52';
      ctx.font = '500 20px "IBM Plex Mono", monospace';
      ctx.fillText(row.m, 68, y + 28);

      for (let c = 0; c < 15; c++) {
        const hit = row.bars.includes(c);
        ctx.fillStyle = hit ? '#181A1F' : 'rgba(0,0,0,0.1)';
        drawRoundedRect(ctx, 160 + c * 52, y, 44, 38, 4);
        ctx.fill();
      }
    });

    ctx.fillStyle = '#464A52';
    ctx.font = '500 20px "IBM Plex Mono", monospace';
    ctx.fillText('LESS ■■ MORE', 68, PAGE_TEX_H - 64);
    ctx.textAlign = 'right';
    ctx.fillText(`${bakeCtx.githubSyncedCount} REPOS SHIPPED`, PAGE_TEX_W - 68, PAGE_TEX_H - 64);

    hits.push({
      x0: 0,
      y0: 0,
      x1: 1,
      y1: 1,
      label: 'Close THE WALL Flap',
      action: { type: 'toggle-wall', open: false },
    });
    return hits;
  }

  const pageNumber = Number(key.replace('page-', ''));
  const p = bakeCtx.projects;

  switch (pageNumber) {
    case 1: {
      drawPaperBase(ctx, '#F3F1EC', 'left', false, bakeCtx.uvActive);
      drawSpreadBadge(ctx, '01', 'YOUR YEAR');

      // Clean portfolio portrait frame with coral offset shadow & full-color GitHub avatar
      const px = 72;
      const py = 158;
      const pw = 410;
      const ph = 480;
      ctx.fillStyle = '#EA5D5B';
      ctx.fillRect(px + 14, py + 14, pw, ph);
      ctx.fillStyle = '#181A1F';
      ctx.fillRect(px, py, pw, ph);

      if (bakeCtx.portraitImg && bakeCtx.portraitImg.complete && bakeCtx.portraitImg.naturalWidth > 0) {
        const img = bakeCtx.portraitImg;
        const imgAspect = img.naturalWidth / Math.max(1, img.naturalHeight);
        const boxAspect = pw / ph;
        let sx = 0;
        let sy = 0;
        let sw = img.naturalWidth;
        let sh = img.naturalHeight;
        if (imgAspect > boxAspect) {
          sw = img.naturalHeight * boxAspect;
          sx = (img.naturalWidth - sw) * 0.5;
        } else {
          sh = img.naturalWidth / boxAspect;
          sy = (img.naturalHeight - sh) * 0.35;
        }
        ctx.save();
        ctx.beginPath();
        ctx.rect(px, py, pw, ph);
        ctx.clip();
        ctx.filter = 'contrast(1.04) saturate(1.03)';
        ctx.drawImage(img, sx, sy, sw, sh, px, py, pw, ph);
        ctx.filter = 'none';
        ctx.restore();
      }

      // Crisp inner hairline border + subtle cobalt portfolio accent bar
      ctx.strokeStyle = 'rgba(24,26,31,0.18)';
      ctx.lineWidth = 3;
      ctx.strokeRect(px, py, pw, ph);
      ctx.fillStyle = '#3848E5';
      ctx.fillRect(px, py + ph - 8, pw, 8);

      // Holder Stats column
      const sx = 540;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#5C606B';
      ctx.font = '500 20px "IBM Plex Mono", monospace';
      ctx.fillText('REPOS IN BUILD', sx, 200);
      ctx.fillStyle = '#3848E5';
      ctx.font = '700 54px "Satoshi", sans-serif';
      ctx.fillText(String(bakeCtx.githubSyncedCount), sx, 258);

      ctx.fillStyle = 'rgba(24,26,31,0.16)';
      ctx.fillRect(sx, 294, 400, 2);
      ctx.fillStyle = '#5C606B';
      ctx.font = '500 20px "IBM Plex Mono", monospace';
      ctx.fillText('ACTIVE SINCE', sx, 344);
      ctx.fillStyle = '#181A1F';
      ctx.font = '700 54px "Satoshi", sans-serif';
      ctx.fillText('2020', sx, 402);

      ctx.fillStyle = 'rgba(24,26,31,0.16)';
      ctx.fillRect(sx, 438, 400, 2);
      ctx.fillStyle = '#5C606B';
      ctx.font = '500 20px "IBM Plex Mono", monospace';
      ctx.fillText('HOME PORT', sx, 488);
      ctx.fillStyle = '#181A1F';
      ctx.font = '500 30px "Lora", serif';
      ctx.fillText('Chennai, IN', sx, 534);

      // Bold cobalt display name with coral drop offset
      ctx.font = '900 82px "Satoshi", sans-serif';
      ctx.fillStyle = '#EA5D5B';
      ctx.fillText('VARUN', 78, 796);
      ctx.fillText('GIRISHKRISHNA', 78, 888);
      ctx.fillStyle = '#3848E5';
      ctx.fillText('VARUN', 72, 790);
      ctx.fillText('GIRISHKRISHNA', 72, 882);

      // MRZ zone
      ctx.fillStyle = '#E7E3D8';
      drawRoundedRect(ctx, 72, 1088, PAGE_TEX_W - 144, 130, 8);
      ctx.fill();
      ctx.fillStyle = '#272A30';
      ctx.font = '500 22px "IBM Plex Mono", monospace';
      ctx.fillText(PASSPORT_HOLDER.mrzLine1, 98, 1142);
      ctx.fillText(PASSPORT_HOLDER.mrzLine2, 98, 1188);

      drawTurnCornerButton(ctx, 'left', hits, { type: 'reopen-cover' }, 'Close Passport');
      break;
    }

    case 2: {
      drawPaperBase(ctx, '#F3F1EC', 'right', false, bakeCtx.uvActive);
      drawPerforatedMargin(ctx, true);

      ctx.fillStyle = '#181A1F';
      ctx.textAlign = 'left';
      ctx.font = '900 66px "Satoshi", sans-serif';
      ctx.fillText('YOUR YEAR, STAMPED', 68, 136);

      ctx.fillStyle = '#3A3E46';
      ctx.font = '400 26px "Lora", serif';
      ctx.fillText('You built across 2026 on GitHub. September and', 68, 192);
      ctx.fillText('December were your busiest shipping months.', 68, 228);

      // 4x3 Circular Month Timeline
      MONTH_TIMELINE.forEach((m, idx) => {
        const col = idx % 4;
        const row = Math.floor(idx / 4);
        const cx = 172 + col * 218;
        const cy = 408 + row * 218;
        const r = 88;

        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        if (m.highlight) {
          ctx.fillStyle = '#3848E5';
          ctx.fill();
          ctx.strokeStyle = '#EA5D5B';
          ctx.lineWidth = 6;
          ctx.stroke();
        } else if (m.active) {
          ctx.fillStyle = 'rgba(56,72,229,0.09)';
          ctx.fill();
          ctx.strokeStyle = '#3848E5';
          ctx.lineWidth = 5;
          ctx.stroke();
        } else {
          ctx.strokeStyle = 'rgba(24,26,31,0.22)';
          ctx.setLineDash([7, 6]);
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.setLineDash([]);
        }

        ctx.textAlign = 'center';
        ctx.fillStyle = m.highlight ? '#FFFFFF' : m.active ? '#3848E5' : '#8D8980';
        ctx.font = '700 28px "Satoshi", sans-serif';
        ctx.fillText(m.month, cx, cy - 2);
        ctx.font = '500 15px "IBM Plex Mono", monospace';
        ctx.fillText(m.countLabel, cx, cy + 28);
        ctx.restore();

        if (m.active && m.spreadTarget) {
          hits.push({
            x0: (cx - r) / PAGE_TEX_W,
            y0: (cy - r) / PAGE_TEX_H,
            x1: (cx + r) / PAGE_TEX_W,
            y1: (cy + r) / PAGE_TEX_H,
            label: `Jump to ${m.month} projects`,
            action: { type: 'jump-spread', spread: m.spreadTarget, stampId: m.stampId },
          });
        }
      });

      ctx.fillStyle = '#3848E5';
      ctx.font = '400 28px "Lora", serif';
      ctx.textAlign = 'left';
      ctx.fillText('You shipped eight repositories', 68, 1140);
      ctx.fillText('across AI, systems, and design.', 68, 1178);

      hits.push({
        x0: 650 / PAGE_TEX_W,
        y0: 1000 / PAGE_TEX_H,
        x1: 950 / PAGE_TEX_W,
        y1: 1230 / PAGE_TEX_H,
        label: 'Explore Projects Built (Spread 03)',
        action: { type: 'jump-spread', spread: 3 },
      });

      drawTurnCornerButton(ctx, 'right', hits, { type: 'turn-next' }, 'Next Spread');
      break;
    }

    case 3: {
      drawPaperBase(ctx, '#EF6565', 'left', false, bakeCtx.uvActive);
      drawSpreadBadge(ctx, '02', 'WHAT YOU BUILT');

      ctx.fillStyle = '#1D1B1A';
      ctx.textAlign = 'left';
      ctx.font = '900 440px "Satoshi", sans-serif';
      ctx.fillText(String(bakeCtx.githubSyncedCount), 72, 620);

      ctx.font = '500 68px "Lora", serif';
      ctx.fillText('projects built.', 76, 750);

      ctx.fillStyle = 'rgba(29,27,26,0.82)';
      ctx.font = '500 24px "IBM Plex Mono", monospace';
      ctx.fillText('github.com/gkvarun · open source', 76, PAGE_TEX_H - 94);

      drawTurnCornerButton(ctx, 'left', hits, { type: 'turn-prev' }, 'Previous Spread');
      break;
    }

    case 4: {
      drawPaperBase(ctx, '#EF6565', 'right', false, bakeCtx.uvActive);
      drawPerforatedMargin(ctx, true);

      const rows = [
        { count: '3', label: 'Data & AI systems', spread: 3 },
        { count: '3', label: 'Web & browser tools', spread: 4 },
        { count: '2', label: 'Kinetic art & design', spread: 5 },
      ];

      rows.forEach((r, idx) => {
        const top = 120 + idx * 176;
        ctx.fillStyle = 'rgba(29,27,26,0.35)';
        ctx.fillRect(68, top, PAGE_TEX_W - 156, 2.5);
        if (idx === 2) ctx.fillRect(68, top + 176, PAGE_TEX_W - 156, 2.5);

        ctx.fillStyle = '#1D1B1A';
        ctx.textAlign = 'left';
        ctx.font = '700 96px "Satoshi", sans-serif';
        ctx.fillText(r.count, 72, top + 122);

        ctx.textAlign = 'right';
        ctx.font = '500 30px "Lora", serif';
        ctx.fillText(r.label, PAGE_TEX_W - 92, top + 104);

        hits.push({
          x0: 68 / PAGE_TEX_W,
          y0: top / PAGE_TEX_H,
          x1: (PAGE_TEX_W - 88) / PAGE_TEX_W,
          y1: (top + 172) / PAGE_TEX_H,
          label: `View ${r.label}`,
          action: { type: 'jump-spread', spread: r.spread },
        });
      });

      const steadyStamp =
        STAMP_DEFINITIONS.find((s) => s.id === 'stamp-steady') || STAMP_DEFINITIONS[7];
      ctx.fillStyle = 'rgba(245,235,235,0.88)';
      ctx.beginPath();
      ctx.arc(810, 1140, 126, 0, Math.PI * 2);
      ctx.fill();
      drawStampGraphic(ctx, steadyStamp, 810, 1140, 0.88, -8, 'vermilion', bakeCtx.uvActive);

      hits.push({
        x0: 684 / PAGE_TEX_W,
        y0: 1014 / PAGE_TEX_H,
        x1: 936 / PAGE_TEX_W,
        y1: 1266 / PAGE_TEX_H,
        label: 'Collect & Inspect STEADY BUILDER Stamp',
        action: { type: 'inspect-stamp', stampId: steadyStamp.id },
      });

      drawTurnCornerButton(ctx, 'right', hits, { type: 'turn-next' }, 'Next Spread');
      break;
    }

    case 5: {
      drawPaperBase(ctx, '#F3F1EC', 'left', false, bakeCtx.uvActive);
      drawSpreadBadge(ctx, '03', 'HOW YOU BUILT IT');

      const proj = p[0];
      const stamp = STAMP_DEFINITIONS.find((s) => s.id === proj.stampId) || STAMP_DEFINITIONS[0];

      ctx.fillStyle = '#3848E5';
      ctx.textAlign = 'left';
      ctx.font = '900 124px "Satoshi", sans-serif';
      ctx.fillText('28,723', 72, 304);

      ctx.fillStyle = '#181A1F';
      ctx.font = '500 42px "Lora", serif';
      ctx.fillText('questions analysed.', 72, 368);

      drawStampGraphic(ctx, stamp, 826, 290, 0.92, 4, undefined, bakeCtx.uvActive);
      hits.push({
        x0: 716 / PAGE_TEX_W,
        y0: 170 / PAGE_TEX_H,
        x1: 936 / PAGE_TEX_W,
        y1: 410 / PAGE_TEX_H,
        label: `Inspect ${stamp.portCode} Stamp`,
        action: { type: 'inspect-stamp', stampId: stamp.id },
      });

      ctx.fillStyle = '#3848E5';
      ctx.font = '700 66px "Satoshi", sans-serif';
      ctx.fillText('1,968', 72, 514);
      ctx.fillStyle = '#2C2F36';
      ctx.font = '400 32px "Lora", serif';
      ctx.fillText('Cambridge papers across 197 topics.', 256, 514);

      ctx.fillStyle = '#42464F';
      ctx.font = '400 28px "Lora", serif';
      ctx.fillText('Analysed Cambridge past-paper corpus across 6 subjects', 72, 594);
      ctx.fillText('and 12 syllabuses formatted as streaming JSONL.', 72, 634);

      ctx.fillStyle = '#3848E5';
      ctx.font = '600 28px "Lora", serif';
      ctx.fillText('Open Dossier →', 72, 718);
      hits.push({
        x0: 70 / PAGE_TEX_W,
        y0: 682 / PAGE_TEX_H,
        x1: 310 / PAGE_TEX_W,
        y1: 738 / PAGE_TEX_H,
        label: 'Open PaperPulse Dossier',
        action: { type: 'inspect-project', projectId: proj.id, stampId: stamp.id },
      });

      ctx.fillStyle = '#181A1F';
      ctx.fillText('GitHub Repo ↗', 350, 718);
      hits.push({
        x0: 345 / PAGE_TEX_W,
        y0: 682 / PAGE_TEX_H,
        x1: 580 / PAGE_TEX_W,
        y1: 738 / PAGE_TEX_H,
        label: 'Open PaperPulse on GitHub',
        action: { type: 'open-url', url: proj.repoUrl },
      });

      // Continuous Mint Bridge Track feeding off right spine
      ctx.fillStyle = '#7BE3BF';
      drawRoundedRect(ctx, 72, 1170, PAGE_TEX_W - 60, 78, 39);
      ctx.fill();
      ctx.fillStyle = '#12261F';
      ctx.font = '500 26px "Lora", serif';
      ctx.fillText(`${proj.repoName} · Streaming JSONL corpus...`, 112, 1218);

      ctx.fillStyle = '#6B6F78';
      ctx.font = '500 22px "IBM Plex Mono", monospace';
      ctx.fillText('2020', 88, 1288);
      ctx.textAlign = 'right';
      ctx.fillText('2023', PAGE_TEX_W - 68, 1288);

      drawTurnCornerButton(ctx, 'left', hits, { type: 'turn-prev' }, 'Previous Spread');
      break;
    }

    case 6: {
      drawPaperBase(ctx, '#F3F1EC', 'right', false, bakeCtx.uvActive);
      drawPerforatedMargin(ctx, true);

      const proj = p[1];
      const stamp = STAMP_DEFINITIONS.find((s) => s.id === proj.stampId) || STAMP_DEFINITIONS[1];

      // Tilted Race Bib Card
      ctx.save();
      ctx.translate(490, 290);
      ctx.rotate(-0.035);
      ctx.fillStyle = '#FFFFFF';
      ctx.shadowColor = 'rgba(0,0,0,0.14)';
      ctx.shadowBlur = 32;
      ctx.shadowOffsetY = 14;
      drawRoundedRect(ctx, -380, -190, 760, 380, 20);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;

      ctx.fillStyle = '#7BE3BF';
      ctx.fillRect(-380, -190, 760, 68);
      ctx.fillStyle = '#14261E';
      ctx.textAlign = 'center';
      ctx.font = '600 24px "IBM Plex Mono", monospace';
      ctx.fillText('GKV BUILD MARATHON · 2026', 0, -148);

      ctx.fillStyle = '#181A1F';
      ctx.font = '900 96px "Satoshi", sans-serif';
      ctx.fillText('13-PARAM', 0, 10);

      ctx.fillStyle = '#555963';
      ctx.font = '500 22px "IBM Plex Mono", monospace';
      ctx.fillText('DEEP Q-NETWORK STATE VECTOR', 0, 60);

      ctx.fillStyle = 'rgba(0,0,0,0.1)';
      ctx.fillRect(-320, 102, 640, 2);
      ctx.fillStyle = '#2C2F36';
      ctx.font = '400 28px "Lora", serif';
      ctx.fillText('FlappyBirdRL · PYTHON', 0, 152);
      ctx.restore();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#181A1F';
      ctx.font = '600 38px "Lora", serif';
      ctx.fillText(proj.title, 68, 608);

      ctx.fillStyle = '#42464F';
      ctx.font = '400 27px "Lora", serif';
      ctx.fillText('Autonomous Deep Q-Network agent playing', 68, 656);
      ctx.fillText('Flappy Bird via a 13-param spatial vector.', 68, 694);

      ctx.fillStyle = '#3848E5';
      ctx.font = '600 28px "Lora", serif';
      ctx.fillText('Open Dossier →', 68, 764);
      hits.push({
        x0: 65 / PAGE_TEX_W,
        y0: 726 / PAGE_TEX_H,
        x1: 300 / PAGE_TEX_W,
        y1: 786 / PAGE_TEX_H,
        label: 'Open FlappyBirdRL Dossier',
        action: { type: 'inspect-project', projectId: proj.id, stampId: stamp.id },
      });

      ctx.fillStyle = '#181A1F';
      ctx.fillText('GitHub ↗', 330, 764);
      hits.push({
        x0: 325 / PAGE_TEX_W,
        y0: 726 / PAGE_TEX_H,
        x1: 520 / PAGE_TEX_W,
        y1: 786 / PAGE_TEX_H,
        label: 'Open FlappyBirdRL on GitHub',
        action: { type: 'open-url', url: proj.repoUrl },
      });

      drawStampGraphic(ctx, stamp, 804, 690, 0.92, 7, undefined, bakeCtx.uvActive);
      hits.push({
        x0: 690 / PAGE_TEX_W,
        y0: 570 / PAGE_TEX_H,
        x1: 920 / PAGE_TEX_W,
        y1: 810 / PAGE_TEX_H,
        label: `Inspect ${stamp.portCode} Stamp`,
        action: { type: 'inspect-stamp', stampId: stamp.id },
      });

      // Continuing mint track fade into dashed track
      const gTrack = ctx.createLinearGradient(0, 0, 760, 0);
      gTrack.addColorStop(0, '#7BE3BF');
      gTrack.addColorStop(0.65, 'rgba(123,227,191,0.55)');
      gTrack.addColorStop(1, 'rgba(123,227,191,0)');
      ctx.fillStyle = gTrack;
      drawRoundedRect(ctx, -20, 1170, 780, 78, 39);
      ctx.fill();
      ctx.strokeStyle = 'rgba(24,26,31,0.4)';
      ctx.setLineDash([8, 6]);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#14261E';
      ctx.font = '400 28px "Lora", serif';
      ctx.fillText('12 syllabuses, 197 topics indexed.', 72, 1218);

      ctx.fillStyle = '#6B6F78';
      ctx.font = '500 22px "IBM Plex Mono", monospace';
      ctx.fillText('2024', 72, 1288);
      ctx.textAlign = 'right';
      ctx.fillText('2026 CORPUS', PAGE_TEX_W - 76, 1288);

      drawTurnCornerButton(ctx, 'right', hits, { type: 'turn-next' }, 'Next Spread');
      break;
    }

    case 7: {
      drawPaperBase(ctx, '#F2CA52', 'left', false, bakeCtx.uvActive);
      drawSpreadBadge(ctx, '04', 'WHAT IT TOOK');

      const jsProj = p[2];
      const appProj = p[3];

      ctx.fillStyle = '#1D1B18';
      ctx.textAlign = 'left';
      ctx.font = '900 132px "Satoshi", sans-serif';
      ctx.fillText('9626_JS', 72, 320);

      ctx.font = '400 32px "Lora", serif';
      ctx.fillText('Cambridge A-Level IT Paper 4 JavaScript', 72, 384);
      ctx.fillText('reference & web tutorial.', 72, 424);

      ctx.font = '600 28px "Lora", serif';
      ctx.fillText('Inspect 9626_JS', 72, 488);
      ctx.fillRect(72, 496, 196, 2);
      hits.push({
        x0: 70 / PAGE_TEX_W,
        y0: 452 / PAGE_TEX_H,
        x1: 280 / PAGE_TEX_W,
        y1: 508 / PAGE_TEX_H,
        label: 'Inspect 9626_JS',
        action: { type: 'inspect-project', projectId: jsProj.id, stampId: jsProj.stampId },
      });

      ctx.fillText('GitHub ↗', 320, 488);
      hits.push({
        x0: 315 / PAGE_TEX_W,
        y0: 452 / PAGE_TEX_H,
        x1: 470 / PAGE_TEX_W,
        y1: 508 / PAGE_TEX_H,
        label: 'Open 9626_JS GitHub',
        action: { type: 'open-url', url: jsProj.repoUrl },
      });

      // Stacked books shelf motif
      const widths = [34, 44, 30, 38, 34];
      let bx = 72;
      widths.forEach((bw, idx) => {
        ctx.save();
        if (idx === 4) {
          ctx.translate(bx + 24, 650);
          ctx.rotate(0.24);
          ctx.fillStyle = '#1D1B18';
          ctx.fillRect(-bw / 2, -108, bw, 108);
        } else {
          ctx.fillStyle = '#1D1B18';
          ctx.fillRect(bx, 542, bw, 108);
        }
        ctx.restore();
        bx += bw + 12;
      });
      ctx.fillStyle = '#1D1B18';
      ctx.fillRect(72, 654, PAGE_TEX_W - 144, 5);

      ctx.font = '900 72px "Satoshi", sans-serif';
      ctx.fillText('AppHide', 72, 766);
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(29,27,24,0.78)';
      ctx.font = '500 22px "IBM Plex Mono", monospace';
      ctx.fillText('PyQt6 · WinSDK', PAGE_TEX_W - 72, 756);

      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(29,27,24,0.92)';
      ctx.font = '400 28px "Lora", serif';
      ctx.fillText('Windows desktop utility combining PyQt6 &', 72, 822);
      ctx.fillText('Windows Hello biometrics to lock apps.', 72, 860);

      ctx.font = '600 28px "Lora", serif';
      ctx.fillText('Inspect AppHide', 72, 932);
      ctx.fillRect(72, 940, 196, 2);
      hits.push({
        x0: 70 / PAGE_TEX_W,
        y0: 896 / PAGE_TEX_H,
        x1: 280 / PAGE_TEX_W,
        y1: 952 / PAGE_TEX_H,
        label: 'Inspect AppHide',
        action: { type: 'inspect-project', projectId: appProj.id, stampId: appProj.stampId },
      });

      ctx.fillText('GitHub ↗', 320, 932);
      hits.push({
        x0: 315 / PAGE_TEX_W,
        y0: 896 / PAGE_TEX_H,
        x1: 470 / PAGE_TEX_W,
        y1: 952 / PAGE_TEX_H,
        label: 'Open AppHide GitHub',
        action: { type: 'open-url', url: appProj.repoUrl },
      });

      ctx.fillStyle = 'rgba(29,27,24,0.72)';
      ctx.font = '500 22px "IBM Plex Mono", monospace';
      ctx.fillText('Tap stamps on the right to collect →', 72, PAGE_TEX_H - 96);

      drawTurnCornerButton(ctx, 'left', hits, { type: 'turn-prev' }, 'Previous Spread');
      break;
    }

    case 8: {
      drawPaperBase(ctx, '#F3F1EC', 'right', false, bakeCtx.uvActive);
      drawPerforatedMargin(ctx, true);

      const paperSelectProj = p[4];
      ctx.fillStyle = '#181A1F';
      ctx.textAlign = 'left';
      ctx.font = '600 44px "Lora", serif';
      ctx.fillText('New skills you picked up.', 68, 118);
      ctx.fillStyle = '#5B5F69';
      ctx.font = '500 20px "IBM Plex Mono", monospace';
      ctx.fillText('AND WHEN YOU SHIPPED EACH ONE', 68, 158);

      const months = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
      ctx.fillStyle = '#464A52';
      ctx.font = '500 20px "IBM Plex Mono", monospace';
      months.forEach((m, i) => ctx.fillText(m, 76 + i * 74, 214));
      ctx.fillStyle = 'rgba(24,26,31,0.25)';
      ctx.fillRect(68, 232, PAGE_TEX_W - 150, 2);

      // Protruding CHROME MV3 badge inside right margin
      ctx.save();
      ctx.translate(820, 315);
      ctx.rotate(0.09);
      ctx.fillStyle = '#F5F2EB';
      drawRoundedRect(ctx, -110, -82, 220, 164, 16);
      ctx.fill();
      ctx.strokeStyle = '#181A1F';
      ctx.lineWidth = 4.5;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#3848E5';
      ctx.font = '600 17px "IBM Plex Mono", monospace';
      ctx.fillText('CHROME MV3', 0, -34);
      ctx.fillStyle = '#181A1F';
      ctx.font = '900 28px "Satoshi", sans-serif';
      ctx.fillText('CAIE PDF', 0, 10);
      ctx.fillStyle = '#464A52';
      ctx.font = '500 15px "IBM Plex Mono", monospace';
      ctx.fillText('EXTENSION', 0, 44);
      ctx.restore();

      hits.push({
        x0: 700 / PAGE_TEX_W,
        y0: 225 / PAGE_TEX_H,
        x1: 940 / PAGE_TEX_W,
        y1: 405 / PAGE_TEX_H,
        label: 'Inspect PaperSelect-V1.0 Extension',
        action: { type: 'inspect-project', projectId: paperSelectProj.id, stampId: paperSelectProj.stampId },
      });

      const stackStamps = STAMP_DEFINITIONS.slice(0, 5);
      stackStamps.forEach((st, idx) => {
        const y = 305 + idx * 164;
        const barW = 410 + (idx % 3) * 90;
        ctx.fillStyle = '#F2CA52';
        drawRoundedRect(ctx, PAGE_TEX_W - barW, y - 22, barW, 44, 22);
        ctx.fill();

        const cx = 510 - (idx % 2) * 35;
        ctx.fillStyle = '#E9E4DA';
        ctx.shadowColor = 'rgba(0,0,0,0.18)';
        ctx.shadowBlur = 14;
        drawRoundedRect(ctx, cx - 165, y - 42, 330, 84, 6);
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.textAlign = 'left';
        ctx.fillStyle = '#3848E5';
        ctx.font = '600 20px "IBM Plex Mono", monospace';
        ctx.fillText(st.issueDate, cx - 138, y + 7);
        ctx.fillStyle = '#181A1F';
        ctx.font = '700 26px "Satoshi", sans-serif';
        ctx.fillText(st.portCode, cx - 22, y + 10);

        hits.push({
          x0: (cx - 170) / PAGE_TEX_W,
          y0: (y - 48) / PAGE_TEX_H,
          x1: (cx + 170) / PAGE_TEX_W,
          y1: (y + 48) / PAGE_TEX_H,
          label: `Collect & Inspect ${st.portCode}`,
          action: { type: 'inspect-stamp', stampId: st.id },
        });
      });

      // Bottom PaperSelect Dossier Footer
      ctx.fillStyle = 'rgba(24,26,31,0.14)';
      ctx.fillRect(68, 1140, PAGE_TEX_W - 156, 2);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#181A1F';
      ctx.font = '700 34px "Satoshi", sans-serif';
      ctx.fillText(paperSelectProj.title, 68, 1198);
      ctx.fillStyle = '#4A4E57';
      ctx.font = '400 24px "Lora", serif';
      ctx.fillText('Chrome MV3 extension for instant CAIE PDFs.', 68, 1236);

      ctx.fillStyle = '#181A1F';
      drawRoundedRect(ctx, 730, 1172, 168, 60, 8);
      ctx.fill();
      ctx.fillStyle = '#F3F1EC';
      ctx.textAlign = 'center';
      ctx.font = '600 24px "IBM Plex Mono", monospace';
      ctx.fillText('Dossier', 814, 1210);

      hits.push({
        x0: 724 / PAGE_TEX_W,
        y0: 1166 / PAGE_TEX_H,
        x1: 906 / PAGE_TEX_W,
        y1: 1238 / PAGE_TEX_H,
        label: 'Inspect PaperSelect-V1.0',
        action: { type: 'inspect-project', projectId: paperSelectProj.id, stampId: paperSelectProj.stampId },
      });

      drawTurnCornerButton(ctx, 'right', hits, { type: 'turn-next' }, 'Next Spread');
      break;
    }

    case 9: {
      drawPaperBase(ctx, '#3848E5', 'left', true, bakeCtx.uvActive);
      drawSpreadBadge(ctx, '05', 'YOUR RHYTHM', true);

      const featured = p[5];
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.font = '400 34px "Lora", serif';
      ctx.fillText('You build best in', 72, 198);

      ctx.fillStyle = '#F6D358';
      ctx.font = '600 88px "Lora", serif';
      ctx.fillText('Chennai', 72, 294);
      ctx.fillText('evenings.', 72, 384);

      // Sunburst Clock Dial
      const cx = PAGE_TEX_W / 2;
      const cy = 670;
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 3;
      ctx.setLineDash([9, 8]);
      ctx.beginPath();
      ctx.arc(cx, cy, 175, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      [280, 305, 330, 355].forEach((deg) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate((deg * Math.PI) / 180);
        ctx.fillStyle = '#F6D358';
        drawRoundedRect(ctx, -10, -182, 20, 56, 6);
        ctx.fill();
        ctx.restore();
      });

      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = '500 20px "IBM Plex Mono", monospace';
      ctx.fillText('LIVE EDITION', cx, cy - 22);
      ctx.fillStyle = '#F6D358';
      drawRoundedRect(ctx, cx - 78, cy - 4, 156, 48, 8);
      ctx.fill();
      ctx.fillStyle = '#181A1F';
      ctx.font = '900 28px "Satoshi", sans-serif';
      ctx.fillText('STUDIO', cx, cy + 31);
      ctx.restore();

      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(72, 995, PAGE_TEX_W - 144, 2);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '600 34px "Lora", serif';
      ctx.fillText(featured.title, 72, 1052);
      ctx.fillStyle = 'rgba(255,255,255,0.82)';
      ctx.font = '400 25px "Lora", serif';
      ctx.fillText('Kinetic poster and digital artwork portfolio', 72, 1094);
      ctx.fillText('built in Chennai, India.', 72, 1128);

      ctx.fillStyle = '#F6D358';
      ctx.font = '600 24px "IBM Plex Mono", monospace';
      ctx.fillText('LIVE SITE ↗', 72, 1188);
      if (featured.liveUrl) {
        hits.push({
          x0: 68 / PAGE_TEX_W,
          y0: 1152 / PAGE_TEX_H,
          x1: 260 / PAGE_TEX_W,
          y1: 1205 / PAGE_TEX_H,
          label: 'Open Project Live Site',
          action: { type: 'open-url', url: featured.liveUrl },
        });
      }

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '500 26px "Lora", serif';
      ctx.fillText('Open Dossier →', 310, 1188);
      hits.push({
        x0: 300 / PAGE_TEX_W,
        y0: 1152 / PAGE_TEX_H,
        x1: 540 / PAGE_TEX_W,
        y1: 1205 / PAGE_TEX_H,
        label: 'Open Project Dossier',
        action: { type: 'inspect-project', projectId: featured.id, stampId: featured.stampId },
      });

      drawTurnCornerButton(ctx, 'left', hits, { type: 'turn-prev' }, 'Previous Spread');
      break;
    }

    case 10: {
      drawPaperBase(ctx, '#F3F1EC', 'right', false, bakeCtx.uvActive);
      drawPerforatedMargin(ctx, true);

      const proj = p[5];
      ctx.textAlign = 'left';
      ctx.fillStyle = '#181A1F';
      ctx.font = '500 36px "Lora", serif';
      ctx.fillText('Kinetic poster studio', 68, 128);

      ctx.fillStyle = '#3848E5';
      ctx.font = '900 136px "Satoshi", sans-serif';
      ctx.fillText('4', 68, 276);

      ctx.fillStyle = '#181A1F';
      ctx.font = '500 36px "Lora", serif';
      ctx.fillText('active ship months.', 68, 336);

      // Postcard card in top right
      ctx.save();
      ctx.translate(725, 210);
      ctx.rotate(-0.05);
      const pcGrad = ctx.createLinearGradient(0, -110, 0, 110);
      pcGrad.addColorStop(0, '#553D4D');
      pcGrad.addColorStop(0.55, '#A95F5E');
      pcGrad.addColorStop(1, '#E29B59');
      ctx.fillStyle = pcGrad;
      ctx.shadowColor = 'rgba(0,0,0,0.28)';
      ctx.shadowBlur = 24;
      drawRoundedRect(ctx, -175, -110, 350, 220, 12);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = '#F8EFE7';
      ctx.font = 'italic 26px "Lora", serif';
      ctx.fillText('Greetings from', -145, -56);
      ctx.fillStyle = '#FFE9B0';
      ctx.font = '900 48px "Satoshi", sans-serif';
      ctx.fillText('CHENNAI', -145, 50);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = '500 18px "IBM Plex Mono", monospace';
      ctx.fillText('DIGITAL ARTWORK', -145, 86);
      ctx.restore();

      hits.push({
        x0: 540 / PAGE_TEX_W,
        y0: 80 / PAGE_TEX_H,
        x1: 915 / PAGE_TEX_W,
        y1: 335 / PAGE_TEX_H,
        label: 'Inspect Chennai Kinetic Portfolio',
        action: { type: 'inspect-project', projectId: proj.id, stampId: proj.stampId },
      });

      ctx.fillStyle = '#5B5F69';
      ctx.font = '500 19px "IBM Plex Mono", monospace';
      ctx.fillText('MAY · AUG · SEP · DEC', 68, 434);
      ['MAY', 'AUG', 'SEP', 'DEC'].forEach((_, i) => {
        const bx = 68 + i * 94;
        ctx.fillStyle = '#F2CA52';
        ctx.fillRect(bx, 454, 78, 78);
        ctx.strokeStyle = 'rgba(24,26,31,0.45)';
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, 454, 78, 78);
        ctx.fillStyle = '#3848E5';
        ctx.textAlign = 'center';
        ctx.font = '700 38px "Satoshi", sans-serif';
        ctx.fillText('✕', bx + 39, 507);
      });

      ctx.textAlign = 'left';
      ctx.fillStyle = '#3848E5';
      ctx.font = '600 28px "Lora", serif';
      ctx.fillText('Open Portfolio Dossier →', 68, 616);
      hits.push({
        x0: 65 / PAGE_TEX_W,
        y0: 576 / PAGE_TEX_H,
        x1: 420 / PAGE_TEX_W,
        y1: 636 / PAGE_TEX_H,
        label: 'Open Portfolio Dossier',
        action: { type: 'inspect-project', projectId: proj.id, stampId: proj.stampId },
      });

      ctx.fillStyle = '#181A1F';
      ctx.fillText('GitHub ↗', 445, 616);
      hits.push({
        x0: 440 / PAGE_TEX_W,
        y0: 576 / PAGE_TEX_H,
        x1: 610 / PAGE_TEX_W,
        y1: 636 / PAGE_TEX_H,
        label: 'Open Portfolio GitHub',
        action: { type: 'open-url', url: proj.repoUrl },
      });

      // Weekly Bar Chart
      const heights = [120, 42, 52, 86, 56, 36, 198];
      const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
      heights.forEach((h, i) => {
        const x = 76 + i * 124;
        ctx.fillStyle = i === 6 ? '#3848E5' : 'rgba(56,72,229,0.32)';
        drawRoundedRect(ctx, x, 1140 - h, 96, h, 4);
        ctx.fill();
        ctx.fillStyle = i === 6 ? '#3848E5' : '#5B5F69';
        ctx.textAlign = 'center';
        ctx.font = `${i === 6 ? '700' : '500'} 21px "IBM Plex Mono", monospace`;
        ctx.fillText(days[i], x + 48, 1178);
      });
      ctx.fillStyle = 'rgba(24,26,31,0.35)';
      ctx.fillRect(68, 1140, PAGE_TEX_W - 156, 3);

      drawTurnCornerButton(ctx, 'right', hits, { type: 'turn-next' }, 'Next Spread');
      break;
    }

    case 11: {
      drawPaperBase(ctx, '#80E3C0', 'left', false, bakeCtx.uvActive);
      drawSpreadBadge(ctx, '06', 'OUT IN THE WORLD');

      // Split-flap mechanical counter card
      ctx.fillStyle = '#212326';
      ctx.shadowColor = 'rgba(0,0,0,0.22)';
      ctx.shadowBlur = 24;
      drawRoundedRect(ctx, 72, 165, PAGE_TEX_W - 144, 460, 26);
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.fillStyle = '#80E3C0';
      ctx.textAlign = 'left';
      ctx.font = '700 30px "Satoshi", sans-serif';
      ctx.fillText('REPOS YOU SHIPPED', 112, 232);
      ctx.textAlign = 'right';
      ctx.font = '500 24px "IBM Plex Mono", monospace';
      ctx.fillText('IN 2026', PAGE_TEX_W - 112, 230);

      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(112, 256, PAGE_TEX_W - 224, 2);

      ctx.fillStyle = '#2E3136';
      drawRoundedRect(ctx, PAGE_TEX_W / 2 - 145, 315, 290, 240, 14);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.font = '900 156px "Satoshi", sans-serif';
      ctx.fillText(String(bakeCtx.githubSyncedCount), PAGE_TEX_W / 2, 488);
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(PAGE_TEX_W / 2 - 145, 434, 290, 5);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#141A18';
      ctx.font = '500 44px "Lora", serif';
      ctx.fillText('Built to share', 72, 1138);
      ctx.fillText('with the world. ↷', 72, 1192);

      const repeatStamp =
        STAMP_DEFINITIONS.find((s) => s.id === 'stamp-repeat') || STAMP_DEFINITIONS[8];
      drawStampGraphic(ctx, repeatStamp, 804, 1132, 0.94, -10, 'cobalt', bakeCtx.uvActive);
      hits.push({
        x0: 684 / PAGE_TEX_W,
        y0: 1002 / PAGE_TEX_H,
        x1: 924 / PAGE_TEX_W,
        y1: 1262 / PAGE_TEX_H,
        label: 'Collect & Inspect DISPATCH Stamp',
        action: { type: 'inspect-stamp', stampId: repeatStamp.id },
      });

      drawTurnCornerButton(ctx, 'left', hits, { type: 'turn-prev' }, 'Previous Spread');
      break;
    }

    case 12: {
      drawPaperBase(ctx, '#212326', 'right', true, bakeCtx.uvActive);
      drawPerforatedMargin(ctx, false);

      const shipStamp = STAMP_DEFINITIONS[5];
      // SHIPPED 2026 blue postage stamp top right
      ctx.fillStyle = '#29407A';
      ctx.fillRect(725, 76, 175, 132);
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.font = '700 28px "Satoshi", sans-serif';
      ctx.fillText('SHIPPED', 812, 138);
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.font = '500 20px "IBM Plex Mono", monospace';
      ctx.fillText('2026', 812, 178);
      hits.push({
        x0: 720 / PAGE_TEX_W,
        y0: 72 / PAGE_TEX_H,
        x1: 905 / PAGE_TEX_W,
        y1: 212 / PAGE_TEX_H,
        label: 'Inspect Shipped Stamp',
        action: { type: 'inspect-stamp', stampId: shipStamp.id },
      });

      // Center Angled Holographic ADMIT ONE ticket
      ctx.save();
      ctx.translate(486, 620);
      ctx.rotate(-0.12);
      const tGrad = ctx.createLinearGradient(-180, -240, 180, 240);
      tGrad.addColorStop(0, '#EFEFEF');
      tGrad.addColorStop(0.5, '#D8E5E8');
      tGrad.addColorStop(1, '#C8CED8');
      ctx.fillStyle = tGrad;
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 32;
      drawRoundedRect(ctx, -180, -230, 360, 460, 12);
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.fillStyle = '#181A1F';
      ctx.textAlign = 'center';
      ctx.font = '900 38px "Satoshi", sans-serif';
      ctx.fillText('ADMIT ONE', 0, -145);
      ctx.fillStyle = '#E34B4B';
      ctx.font = '600 23px "IBM Plex Mono", monospace';
      ctx.fillText('GKVARUN', 0, -104);

      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fillRect(-130, -34, 260, 2);
      ctx.fillRect(-130, 56, 260, 2);
      ctx.fillStyle = '#181A1F';
      ctx.font = '600 28px "IBM Plex Mono", monospace';
      ctx.fillText('github.com', 0, 20);

      ctx.fillStyle = '#464A52';
      ctx.font = '500 16px "IBM Plex Mono", monospace';
      ctx.fillText('08 SHIPPED · REPEAT BUILDER', 0, 108);

      let bx = -108;
      const bars = [10, 5, 10, 5, 14, 5, 10, 5, 10, 5, 10, 5, 10];
      bars.forEach((bw) => {
        ctx.fillStyle = '#181A1F';
        ctx.fillRect(bx, 130, bw, 56);
        bx += bw + 7;
      });
      ctx.restore();

      hits.push({
        x0: 290 / PAGE_TEX_W,
        y0: 380 / PAGE_TEX_H,
        x1: 685 / PAGE_TEX_W,
        y1: 860 / PAGE_TEX_H,
        label: 'Open github.com/gkvarun',
        action: { type: 'open-url', url: PASSPORT_HOLDER.githubUrl, stampId: 'stamp-repeat' },
      });

      // Bottom ticket stub
      ctx.fillStyle = '#ECEAE4';
      drawRoundedRect(ctx, 510, 1140, 380, 180, 10);
      ctx.fill();
      ctx.fillStyle = '#181A1F';
      ctx.textAlign = 'center';
      ctx.font = '900 22px "Satoshi", sans-serif';
      ctx.fillText('ADMIT ONE · PREMIERE 2026', 700, 1188);
      ctx.font = '500 18px "IBM Plex Mono", monospace';
      ctx.fillText('08 SHIPPED · GKVARUN', 700, 1228);

      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.font = '500 21px "IBM Plex Mono", monospace';
      ctx.fillText('Tap ADMIT ONE for GitHub →', 68, 1272);

      drawTurnCornerButton(ctx, 'right', hits, { type: 'turn-next' }, 'Next Spread');
      break;
    }

    case 13: {
      drawPaperBase(ctx, '#F3F1EC', 'left', false, bakeCtx.uvActive);
      drawSpreadBadge(ctx, '07', 'EXIT 2026');

      ctx.fillStyle = '#181A1F';
      ctx.textAlign = 'left';
      ctx.font = '500 50px "Lora", serif';
      ctx.fillText('Your year,', 72, 182);
      ctx.fillText('by the numbers.', 72, 238);

      const metrics = [
        { val: String(bakeCtx.githubSyncedCount), tag: 'repos built', bg: '#EF6565' },
        { val: '28.7K', tag: 'questions indexed', bg: '#F2CA52' },
        { val: String(bakeCtx.collectedStampIds.length), tag: 'stamps inked', bg: '#80E3C0' },
      ];
      metrics.forEach((m, idx) => {
        const y = 315 + idx * 212;
        ctx.fillStyle = 'rgba(24,26,31,0.25)';
        ctx.fillRect(72, y, PAGE_TEX_W - 144, 2);

        ctx.fillStyle = '#181A1F';
        ctx.textAlign = 'left';
        ctx.font = '500 96px "Satoshi", sans-serif';
        ctx.fillText(m.val, 72, y + 128);

        ctx.fillStyle = m.bg;
        drawRoundedRect(ctx, PAGE_TEX_W - 350, y + 66, 278, 56, 28);
        ctx.fill();
        ctx.fillStyle = '#181A1F';
        ctx.textAlign = 'center';
        ctx.font = '500 25px "Lora", serif';
        ctx.fillText(m.tag, PAGE_TEX_W - 211, y + 102);
      });

      ctx.fillStyle = '#E8E4D9';
      drawRoundedRect(ctx, 72, 1136, PAGE_TEX_W - 144, 78, 10);
      ctx.fill();
      ctx.textAlign = 'left';
      ctx.fillStyle = '#464A52';
      ctx.font = '500 21px "IBM Plex Mono", monospace';
      ctx.fillText(
        `STAMPS COLLECTED: ${bakeCtx.collectedStampIds.length}/${STAMP_DEFINITIONS.length}`,
        104,
        1184
      );
      ctx.textAlign = 'right';
      ctx.fillStyle = '#3848E5';
      ctx.font = '600 22px "IBM Plex Mono", monospace';
      ctx.fillText('INSPECT →', PAGE_TEX_W - 104, 1184);

      hits.push({
        x0: (PAGE_TEX_W - 260) / PAGE_TEX_W,
        y0: 1132 / PAGE_TEX_H,
        x1: (PAGE_TEX_W - 72) / PAGE_TEX_W,
        y1: 1218 / PAGE_TEX_H,
        label: 'Inspect Stamps Ledger',
        action: { type: 'inspect-stamp', stampId: STAMP_DEFINITIONS[0].id },
      });

      drawTurnCornerButton(ctx, 'left', hits, { type: 'turn-prev' }, 'Previous Spread');
      break;
    }

    case 14:
    default: {
      drawPaperBase(ctx, '#F3F1EC', 'right', false, bakeCtx.uvActive);
      drawPerforatedMargin(ctx, true);

      const featuredProj = p[5] ?? p[0];
      const exitStamp = STAMP_DEFINITIONS.find((s) => s.id === 'stamp-exit')!;
      const renewedSeal = STAMP_DEFINITIONS.find((s) => s.id === 'stamp-renewed')!;

      ctx.textAlign = 'left';
      ctx.fillStyle = '#EA5D5B';
      ctx.font = '900 104px "Satoshi", sans-serif';
      ctx.fillText('SHIP IT', 68, 174);
      ctx.fillText('IN 2027?', 68, 282);

      ctx.fillStyle = '#6B6F78';
      ctx.font = '500 20px "IBM Plex Mono", monospace';
      ctx.fillText('NEXT BUILD CYCLE', 68, 376);

      ctx.fillStyle = '#181A1F';
      ctx.font = '600 44px "Lora", serif';
      ctx.fillText(featuredProj.title, 68, 434);
      ctx.fillStyle = '#4A4E57';
      ctx.font = '400 27px "Lora", serif';
      ctx.fillText('Shipping focused tools and visual studies', 68, 482);
      ctx.fillText('throughout the next year.', 68, 520);

      ctx.fillStyle = 'rgba(24,26,31,0.15)';
      ctx.fillRect(68, 570, PAGE_TEX_W - 156, 2);

      hits.push({
        x0: 65 / PAGE_TEX_W,
        y0: 360 / PAGE_TEX_H,
        x1: 880 / PAGE_TEX_W,
        y1: 560 / PAGE_TEX_H,
        label: `Inspect ${featuredProj.title}`,
        action: { type: 'inspect-project', projectId: featuredProj.id, stampId: renewedSeal.id },
      });

      drawStampGraphic(ctx, exitStamp, 250, 1080, 0.94, -7, 'charcoal', bakeCtx.uvActive);
      hits.push({
        x0: 110 / PAGE_TEX_W,
        y0: 960 / PAGE_TEX_H,
        x1: 390 / PAGE_TEX_W,
        y1: 1200 / PAGE_TEX_H,
        label: 'Stamp EXIT 2026 CLEARED',
        action: { type: 'quick-stamp-exit' },
      });

      drawStampGraphic(ctx, renewedSeal, 760, 1080, 0.96, 5, 'gold', bakeCtx.uvActive);
      hits.push({
        x0: 635 / PAGE_TEX_W,
        y0: 955 / PAGE_TEX_H,
        x1: 885 / PAGE_TEX_W,
        y1: 1205 / PAGE_TEX_H,
        label: 'Collect & Inspect RENEWED 2027 Seal',
        action: { type: 'inspect-stamp', stampId: renewedSeal.id },
      });

      drawTurnCornerButton(ctx, 'right', hits, { type: 'turn-next' }, 'Close Passport');
      break;
    }
  }

  if (pageNumber >= 1 && pageNumber <= 14) {
    drawCustomPlacedStamps(ctx, pageNumber, bakeCtx, hits);
  }

  return hits;
}

export interface BakedSurfaceEntry {
  canvas: HTMLCanvasElement;
  texture: THREE.CanvasTexture;
  hits: UVHitRegion[];
}
