export const PAGE_BLEED_OUTER = 0.132;
export const PAGE_BLEED_TOP = 0.124;
export const PAGE_BLEED_BOTTOM = 0.098;
export const PAGE_CORNER_R_WORLD = 0.030;

export const HELLO_STICKER_PAGES: [number, number] = [3, 4];
export const WHALE_STICKER_PAGES: [number, number] = [9, 10];
export const GREETINGS_POSTCARD_PAGES: [number, number] = [11, 12];
export const BARCODE_SLIP_PAGES: [number, number] = [13, 14];

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  rLeft: number,
  rRight: number
) {
  const maxR = Math.min(w * 0.48, h * 0.48);
  const rl = Math.max(0, Math.min(rLeft, maxR));
  const rr = Math.max(0, Math.min(rRight, maxR));
  ctx.beginPath();
  ctx.moveTo(x + rl, y);
  ctx.lineTo(x + w - rr, y);
  if (rr > 0) ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  else ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + h - rr);
  if (rr > 0) ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  else ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + rl, y + h);
  if (rl > 0) ctx.quadraticCurveTo(x, y + h, x, y + h - rl);
  else ctx.lineTo(x, y + h);
  ctx.lineTo(x, y + rl);
  if (rl > 0) ctx.quadraticCurveTo(x, y, x + rl, y);
  else ctx.lineTo(x, y);
  ctx.closePath();
}

function drawCurvedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  radius: number,
  centerAngle: number,
  bottomUp: boolean
) {
  ctx.save();
  const charWidths = Array.from(text).map((ch) => ctx.measureText(ch).width);
  const totalWidth = charWidths.reduce((a, b) => a + b, 0);
  const totalArc = totalWidth / Math.max(1, radius);
  let cursor = bottomUp ? centerAngle + totalArc / 2 : centerAngle - totalArc / 2;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const halfStep = charWidths[i] / 2 / Math.max(1, radius);
    cursor += bottomUp ? -halfStep : halfStep;
    ctx.save();
    if (bottomUp) {
      const ang = cursor;
      ctx.translate(Math.cos(ang) * radius, Math.sin(ang) * radius);
      ctx.rotate(ang - Math.PI / 2);
    } else {
      const ang = cursor;
      ctx.translate(Math.cos(ang) * radius, Math.sin(ang) * radius);
      ctx.rotate(ang + Math.PI / 2);
    }
    ctx.fillText(ch, 0, 0);
    ctx.restore();

    cursor += bottomUp ? -halfStep : halfStep;
  }
  ctx.restore();
}

export function drawHelloVarunSticker(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  pxPerUnit: number,
  tiltRad: number,
  backingOnly = false
) {
  const outerW = 0.236 * pxPerUnit;
  const outerH = 0.168 * pxPerUnit;
  const innerW = 0.214 * pxPerUnit;
  const innerH = 0.146 * pxPerUnit;
  const outerR = 0.022 * pxPerUnit;
  const innerR = 0.014 * pxPerUnit;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tiltRad);

  // Outer die-cut cream vinyl border + soft shadow
  ctx.shadowColor = 'rgba(8, 14, 28, 0.34)';
  ctx.shadowBlur = 0.014 * pxPerUnit;
  ctx.shadowOffsetX = 0.002 * pxPerUnit;
  ctx.shadowOffsetY = 0.005 * pxPerUnit;
  roundRectPath(ctx, -outerW / 2, -outerH / 2, outerW, outerH, outerR, outerR);
  ctx.fillStyle = backingOnly ? '#ece7dc' : '#f3efe6';
  ctx.fill();
  ctx.restore();

  if (backingOnly) return;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tiltRad);

  // Coral-red name-tag body
  roundRectPath(ctx, -innerW / 2, -innerH / 2, innerW, innerH, innerR, innerR);
  ctx.fillStyle = '#ec6061';
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 ${Math.round(0.025 * pxPerUnit)}px "Satoshi", "Inter", sans-serif`;
  ctx.fillText('HELLO', 0, -innerH * 0.33);

  ctx.font = `italic 500 ${Math.round(0.0125 * pxPerUnit)}px "Lora", Georgia, serif`;
  ctx.fillText('my name is', 0, -innerH * 0.175);

  // Crisp white middle writing panel
  const padW = innerW * 0.87;
  const padH = innerH * 0.45;
  const padY = -innerH * 0.06;
  roundRectPath(ctx, -padW / 2, padY, padW, padH, 0.004 * pxPerUnit, 0.004 * pxPerUnit);
  ctx.fillStyle = '#fbfaf6';
  ctx.fill();

  ctx.fillStyle = '#191b22';
  ctx.font = `700 ${Math.round(0.036 * pxPerUnit)}px "Satoshi", "Inter", sans-serif`;
  ctx.fillText('Varun', 0, padY + padH * 0.54);

  ctx.fillStyle = '#fff3f0';
  ctx.font = `600 ${Math.round(0.0068 * pxPerUnit)}px "IBM Plex Mono", monospace`;
  ctx.fillText('BUILDER · CLASS OF 2026', 0, innerH * 0.435);
  ctx.restore();
}

export function drawWhaleSticker(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  pxPerUnit: number,
  backingOnly = false
) {
  const outerR = 0.086 * pxPerUnit;
  const innerR = 0.078 * pxPerUnit;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.shadowColor = 'rgba(8, 14, 28, 0.34)';
  ctx.shadowBlur = 0.014 * pxPerUnit;
  ctx.shadowOffsetX = -0.002 * pxPerUnit;
  ctx.shadowOffsetY = 0.005 * pxPerUnit;
  ctx.beginPath();
  ctx.arc(0, 0, outerR, 0, Math.PI * 2);
  ctx.fillStyle = backingOnly ? '#ebe6db' : '#f2eee4';
  ctx.fill();
  ctx.restore();

  if (backingOnly) return;

  ctx.save();
  ctx.translate(cx, cy);

  // Deep periwinkle-cobalt circular sticker face
  ctx.beginPath();
  ctx.arc(0, 0, innerR, 0, Math.PI * 2);
  ctx.fillStyle = '#5370f2';
  ctx.fill();
  ctx.clip();

  // Arched gold top and bottom labels
  ctx.fillStyle = '#f8cb5e';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 ${Math.round(0.0115 * pxPerUnit)}px "Satoshi", "Inter", sans-serif`;
  drawCurvedText(ctx, '≈ 3.9 MOBY-DICKS', innerR * 0.77, -Math.PI / 2, false);
  drawCurvedText(ctx, '1.2M TOKENS', innerR * 0.78, Math.PI / 2, true);

  // Small gold accent stars at 9 o'clock and 3 o'clock
  const drawStar = (sx: number, sy: number, r: number) => {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? r : r * 0.45;
      const ang = (i * Math.PI) / 5 - Math.PI / 2;
      const x = sx + Math.cos(ang) * rad;
      const y = sy + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = '#f8cb5e';
    ctx.fill();
  };
  drawStar(-innerR * 0.77, 0, 0.0045 * pxPerUnit);
  drawStar(innerR * 0.77, 0, 0.0045 * pxPerUnit);

  // Circular inner sea medallion
  const seaR = innerR * 0.56;
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, seaR, 0, Math.PI * 2);
  ctx.clip();

  // Coral waves at bottom of sea medallion
  ctx.fillStyle = '#ee646a';
  ctx.fillRect(-seaR, seaR * 0.14, seaR * 2, seaR);

  ctx.strokeStyle = '#6280ff';
  ctx.lineWidth = Math.max(1.4, 0.0022 * pxPerUnit);
  for (let row = 0; row < 3; row++) {
    const wy = seaR * (0.28 + row * 0.24);
    ctx.beginPath();
    for (let x = -seaR; x <= seaR; x += 2) {
      const y = wy + Math.sin((x / seaR) * Math.PI * 3.5 + row * 1.4) * (0.0025 * pxPerUnit);
      if (x === -seaR) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Stylized cream-white whale silhouette
  ctx.fillStyle = '#faf7f0';
  ctx.beginPath();
  ctx.moveTo(-seaR * 0.58, -seaR * 0.02);
  ctx.bezierCurveTo(-seaR * 0.52, -seaR * 0.36, -seaR * 0.02, -seaR * 0.42, seaR * 0.24, -seaR * 0.04);
  ctx.bezierCurveTo(seaR * 0.38, seaR * 0.05, seaR * 0.50, -seaR * 0.12, seaR * 0.62, -seaR * 0.22);
  ctx.lineTo(seaR * 0.56, -seaR * 0.02);
  ctx.lineTo(seaR * 0.68, seaR * 0.10);
  ctx.bezierCurveTo(seaR * 0.48, seaR * 0.12, seaR * 0.34, seaR * 0.14, seaR * 0.18, seaR * 0.20);
  ctx.bezierCurveTo(-seaR * 0.18, seaR * 0.30, -seaR * 0.56, seaR * 0.22, -seaR * 0.58, -seaR * 0.02);
  ctx.closePath();
  ctx.fill();

  // Whale eye & water spout drops
  ctx.fillStyle = '#5370f2';
  ctx.beginPath();
  ctx.arc(-seaR * 0.36, seaR * 0.02, 0.0024 * pxPerUnit, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#faf7f0';
  ctx.lineWidth = Math.max(1.5, 0.0026 * pxPerUnit);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-seaR * 0.20, -seaR * 0.34);
  ctx.quadraticCurveTo(-seaR * 0.25, -seaR * 0.54, -seaR * 0.36, -seaR * 0.58);
  ctx.moveTo(-seaR * 0.18, -seaR * 0.34);
  ctx.quadraticCurveTo(-seaR * 0.12, -seaR * 0.55, -seaR * 0.02, -seaR * 0.56);
  ctx.stroke();

  ctx.restore();
  ctx.restore();
}

export function drawGreetingsPostcard(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  pxPerUnit: number,
  tiltRad: number,
  backingOnly = false
) {
  const cardW = 0.218 * pxPerUnit;
  const cardH = 0.156 * pxPerUnit;
  const rad = 0.008 * pxPerUnit;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tiltRad);

  ctx.shadowColor = 'rgba(8, 14, 28, 0.30)';
  ctx.shadowBlur = 0.012 * pxPerUnit;
  ctx.shadowOffsetY = 0.004 * pxPerUnit;
  roundRectPath(ctx, -cardW / 2, -cardH / 2, cardW, cardH, rad, rad);
  ctx.fillStyle = backingOnly ? '#eae4d8' : '#f1ede4';
  ctx.fill();
  ctx.restore();

  if (backingOnly) return;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tiltRad);
  const innerW = cardW - 0.012 * pxPerUnit;
  const innerH = cardH - 0.012 * pxPerUnit;
  roundRectPath(ctx, -innerW / 2, -innerH / 2, innerW, innerH, rad * 0.6, rad * 0.6);
  ctx.fillStyle = '#5c3d6e';
  ctx.fill();

  ctx.strokeStyle = 'rgba(241, 237, 228, 0.72)';
  ctx.lineWidth = Math.max(1.4, 0.0022 * pxPerUnit);
  roundRectPath(
    ctx,
    -innerW / 2 + 0.006 * pxPerUnit,
    -innerH / 2 + 0.006 * pxPerUnit,
    innerW - 0.012 * pxPerUnit,
    innerH - 0.012 * pxPerUnit,
    rad * 0.4,
    rad * 0.4
  );
  ctx.stroke();

  ctx.fillStyle = '#faf6ee';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${Math.round(0.021 * pxPerUnit)}px "Lora", Georgia, serif`;
  ctx.fillText('Greetings from', 0, -innerH * 0.24);

  ctx.fillStyle = '#f6d298';
  ctx.font = `800 ${Math.round(0.027 * pxPerUnit)}px "Noto Sans Tamil", "Latha", "Tamil Sangam MN", "Satoshi", "Inter", sans-serif`;
  ctx.fillText('சென்னை', 0, innerH * 0.08);
  ctx.restore();
}

export function drawBarcodeSlip(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  pxPerUnit: number,
  tiltRad: number,
  backingOnly = false
) {
  const slipW = 0.165 * pxPerUnit;
  const slipH = 0.118 * pxPerUnit;
  const rad = 0.005 * pxPerUnit;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tiltRad);

  ctx.shadowColor = 'rgba(8, 14, 28, 0.30)';
  ctx.shadowBlur = 0.010 * pxPerUnit;
  ctx.shadowOffsetY = 0.003 * pxPerUnit;
  roundRectPath(ctx, -slipW / 2, -slipH / 2, slipW, slipH, rad, rad);
  ctx.fillStyle = backingOnly ? '#e8e2d6' : '#efeae0';
  ctx.fill();
  ctx.restore();

  if (backingOnly) return;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tiltRad);
  roundRectPath(ctx, -slipW / 2, -slipH / 2, slipW, slipH, rad, rad);
  ctx.clip();

  // Warm tan/gold accent stripe near right edge (clearly visible in lower-right peek)
  ctx.fillStyle = '#9c7834';
  ctx.fillRect(slipW * 0.34, -slipH * 0.38, 0.008 * pxPerUnit, slipH * 0.76);

  // Crisp vertical barcode bars along bottom exposed section
  const bars = [2, 1, 3, 1, 2, 1, 1, 3, 2, 1, 2, 2, 1, 3, 1, 2, 1, 2, 3, 1, 2, 1];
  let bx = -slipW * 0.42;
  const barY = slipH * 0.04;
  const barH = slipH * 0.25;
  ctx.fillStyle = '#252830';
  for (let i = 0; i < bars.length; i++) {
    const bw = bars[i] * (0.0018 * pxPerUnit);
    if (bx + bw > slipW * 0.30) break;
    ctx.fillRect(bx, barY, bw, barH);
    bx += bw + (i % 2 === 0 ? 0.0018 : 0.0026) * pxPerUnit;
  }

  ctx.fillStyle = '#5a5d66';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `500 ${Math.round(0.0055 * pxPerUnit)}px "IBM Plex Mono", monospace`;
  ctx.fillText('AIS · 2026 · VERIFIED', -slipW * 0.06, slipH * 0.38);
  ctx.restore();
}

export function paintOversizedPageCanvas(
  pdfCanvas: HTMLCanvasElement,
  bookPage: number,
  side: 'left' | 'right'
): HTMLCanvasElement {
  const cw = pdfCanvas.width;
  const ch = pdfCanvas.height;
  const pxPerUnit = ch;

  const bleedOuterPx = Math.round(pxPerUnit * PAGE_BLEED_OUTER);
  const bleedTopPx = Math.round(pxPerUnit * PAGE_BLEED_TOP);
  const bleedBottomPx = Math.round(pxPerUnit * PAGE_BLEED_BOTTOM);

  const out = document.createElement('canvas');
  out.width = cw + bleedOuterPx;
  out.height = ch + bleedTopPx + bleedBottomPx;

  const ctx = out.getContext('2d', { alpha: true })!;
  ctx.clearRect(0, 0, out.width, out.height);

  const paperX = side === 'left' ? bleedOuterPx : 0;
  const paperY = bleedTopPx;
  const cornerPx = PAGE_CORNER_R_WORLD * pxPerUnit;
  const isRight = side === 'right';
  const spineX = isRight ? paperX : paperX + cw;
  const dir = isRight ? 1 : -1;

  const paintStickers = (backingOnly: boolean) => {
    const idx = backingOnly ? 1 : 0;
    if (HELLO_STICKER_PAGES[idx] === bookPage) {
      drawHelloVarunSticker(
        ctx,
        spineX + dir * (0.96 * cw),
        paperY + ch * 0.80,
        pxPerUnit,
        dir * -0.24,
        backingOnly
      );
    }

    if (WHALE_STICKER_PAGES[idx] === bookPage) {
      drawWhaleSticker(
        ctx,
        spineX + dir * (cw + 0.024 * pxPerUnit),
        paperY + ch * 0.56,
        pxPerUnit,
        backingOnly
      );
    }

    if (GREETINGS_POSTCARD_PAGES[idx] === bookPage) {
      drawGreetingsPostcard(
        ctx,
        spineX + dir * (0.26 * cw),
        paperY - 0.022 * pxPerUnit,
        pxPerUnit,
        dir * -0.045,
        backingOnly
      );
    }

    if (BARCODE_SLIP_PAGES[idx] === bookPage) {
      drawBarcodeSlip(
        ctx,
        spineX + dir * (0.54 * cw),
        paperY + ch + 0.008 * pxPerUnit,
        pxPerUnit,
        dir * 0.032,
        backingOnly
      );
    }
  };

  // On the reverse (left) page of a sheet, draw only the blank backing UNDERNEATH the paper
  paintStickers(true);

  // Draw the PDF page clipped cleanly to its rounded outer corners so margin stays 100% transparent
  ctx.save();
  roundRectPath(
    ctx,
    paperX,
    paperY,
    cw,
    ch,
    side === 'left' ? cornerPx : 0,
    side === 'right' ? cornerPx : 0
  );
  ctx.clip();
  ctx.drawImage(pdfCanvas, paperX, paperY);
  ctx.restore();

  // On the front (right) page of a sheet, draw the printed sticker/card ON TOP of the paper
  paintStickers(false);

  return out;
}
