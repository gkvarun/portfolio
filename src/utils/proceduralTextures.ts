function hash2(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function buildSeamlessPaperFiberDataUrl(): string {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;

  // Fine organic pulp noise
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const n1 = hash2(x, y);
      const n2 = hash2(Math.floor(x / 2), Math.floor(y / 2));
      const v = n1 * 0.65 + n2 * 0.35;

      // Neutral transparent-tinted grain around mid-alpha for clean overlay
      if (v > 0.56) {
        data[idx] = 255;
        data[idx + 1] = 250;
        data[idx + 2] = 240;
        data[idx + 3] = Math.round((v - 0.56) * 62);
      } else if (v < 0.44) {
        data[idx] = 28;
        data[idx + 1] = 24;
        data[idx + 2] = 20;
        data[idx + 3] = Math.round((0.44 - v) * 46);
      } else {
        data[idx + 3] = 0;
      }
    }
  }
  ctx.putImageData(imgData, 0, 0);

  // Seamless wrapped organic cotton fibers
  for (let i = 0; i < 220; i++) {
    const sx = hash2(i, 1.3) * size;
    const sy = hash2(i, 7.9) * size;
    const angle = hash2(i, 13.7) * Math.PI * 2;
    const len = 6 + hash2(i, 21.1) * 14;
    const curve = (hash2(i, 31.4) - 0.5) * 6;
    const isLight = hash2(i, 41.9) > 0.45;

    ctx.strokeStyle = isLight
      ? `rgba(255, 252, 244, ${(0.04 + hash2(i, 51.2) * 0.06).toFixed(3)})`
      : `rgba(34, 30, 24, ${(0.03 + hash2(i, 61.8) * 0.05).toFixed(3)})`;
    ctx.lineWidth = 0.6 + hash2(i, 71.3) * 0.6;

    // Wrap across tile edges for seamless tiling
    for (let ox = -1; ox <= 1; ox++) {
      for (let oy = -1; oy <= 1; oy++) {
        const bx = sx + ox * size;
        const by = sy + oy * size;
        const ex = bx + Math.cos(angle) * len;
        const ey = by + Math.sin(angle) * len;
        const cx = (bx + ex) * 0.5 - Math.sin(angle) * curve;
        const cy = (by + ey) * 0.5 + Math.cos(angle) * curve;

        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.quadraticCurveTo(cx, cy, ex, ey);
        ctx.stroke();
      }
    }
  }

  // Archival paper mineral flecks
  for (let i = 0; i < 95; i++) {
    const fx = hash2(i, 91.5) * size;
    const fy = hash2(i, 97.1) * size;
    const r = 0.4 + hash2(i, 103.3) * 0.65;
    ctx.fillStyle = `rgba(36, 30, 22, ${(0.03 + hash2(i, 111.7) * 0.06).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(fx, fy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  return canvas.toDataURL('image/png');
}

function buildDarkGrainDataUrl(): string {
  const size = 192;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const cell = Math.sin(x * 0.65 + hash2(x, y) * 2.1) * Math.cos(y * 0.65 + hash2(y, x) * 2.1);
      const speckle = hash2(x * 1.7, y * 1.7);
      if (cell > 0.25) {
        data[idx] = 210;
        data[idx + 1] = 220;
        data[idx + 2] = 238;
        data[idx + 3] = Math.round((cell - 0.25) * 18);
      } else if (speckle > 0.992) {
        data[idx] = 240;
        data[idx + 1] = 238;
        data[idx + 2] = 230;
        data[idx + 3] = 28;
      } else {
        data[idx + 3] = 0;
      }
    }
  }
  ctx.putImageData(imgData, 0, 0);
  return canvas.toDataURL('image/png');
}

let initialized = false;

export function initProceduralTextures(): void {
  if (initialized || typeof document === 'undefined') return;
  initialized = true;

  try {
    const paperUrl = buildSeamlessPaperFiberDataUrl();
    const darkUrl = buildDarkGrainDataUrl();
    const root = document.documentElement;
    if (paperUrl) {
      root.style.setProperty('--paper-fiber-url', `url("${paperUrl}")`);
    }
    if (darkUrl) {
      root.style.setProperty('--dark-grain-url', `url("${darkUrl}")`);
    }
  } catch {
    // Graceful no-op fallback if canvas is blocked
  }
}
