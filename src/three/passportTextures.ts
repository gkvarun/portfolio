import * as THREE from 'three';

export interface PebbledLeatherMaps {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
}

export interface PaperTextureMaps {
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
}

export interface CuttingMatMaps {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
}

function hash2d(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

/**
 * Procedural pebbled dark-navy/charcoal bookbinder leather PBR maps (albedo + tangent normal + roughness).
 */
export function createPebbledLeatherMaps(maxAnisotropy: number): PebbledLeatherMaps {
  const size = 256;
  const cells = 18;

  const heightField = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const gx = (x / size) * cells;
      const gy = (y / size) * cells;
      const ix = Math.floor(gx);
      const iy = Math.floor(gy);
      const fx = gx - ix;
      const fy = gy - iy;

      let d1 = 9.0;
      let d2 = 9.0;

      for (let oy = -1; oy <= 1; oy++) {
        for (let ox = -1; ox <= 1; ox++) {
          const cx = (ix + ox + cells) % cells;
          const cy = (iy + oy + cells) % cells;
          const jx = ox + hash2d(cx, cy) * 0.78 + 0.11;
          const jy = oy + hash2d(cx + 31, cy + 17) * 0.78 + 0.11;
          const dx = fx - jx;
          const dy = fy - jy;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < d1) {
            d2 = d1;
            d1 = dist;
          } else if (dist < d2) {
            d2 = dist;
          }
        }
      }

      const dome = Math.max(0, 1 - d1 * 1.48);
      const crease = Math.min(1, (d2 - d1) * 4.5);
      const microGrain = hash2d(x * 1.3, y * 1.7) * 0.08;
      heightField[y * size + x] = Math.min(1, Math.max(0, dome * 0.78 * crease + microGrain));
    }
  }

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const albedoCtx = albedoCanvas.getContext('2d')!;
  const albedoImg = albedoCtx.createImageData(size, size);

  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = size;
  normalCanvas.height = size;
  const normalCtx = normalCanvas.getContext('2d')!;
  const normalImg = normalCtx.createImageData(size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const roughCtx = roughCanvas.getContext('2d')!;
  const roughImg = roughCtx.createImageData(size, size);

  const strength = 3.2;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const idx = i * 4;
      const h = heightField[i];

      // Deep charcoal-slate leather tone with brighter pebble ridges
      const base = 18 + h * 24;
      albedoImg.data[idx] = Math.round(base * 0.94);
      albedoImg.data[idx + 1] = Math.round(base * 1.0);
      albedoImg.data[idx + 2] = Math.round(base * 1.18);
      albedoImg.data[idx + 3] = 255;

      // Tangent-space normal from seamless finite differences
      const xL = (x - 1 + size) % size;
      const xR = (x + 1) % size;
      const yU = (y - 1 + size) % size;
      const yD = (y + 1) % size;
      const dX = (heightField[y * size + xR] - heightField[y * size + xL]) * strength;
      const dY = (heightField[yD * size + x] - heightField[yU * size + x]) * strength;
      const len = Math.sqrt(dX * dX + dY * dY + 1);
      const nx = -dX / len;
      const ny = -dY / len;
      const nz = 1 / len;

      normalImg.data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      normalImg.data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      normalImg.data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      normalImg.data[idx + 3] = 255;

      // Pebble domes slightly polished (lower roughness), grooves more matte
      const roughVal = Math.round((0.82 - h * 0.34) * 255);
      roughImg.data[idx] = roughVal;
      roughImg.data[idx + 1] = roughVal;
      roughImg.data[idx + 2] = roughVal;
      roughImg.data[idx + 3] = 255;
    }
  }

  albedoCtx.putImageData(albedoImg, 0, 0);
  normalCtx.putImageData(normalImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3.5, 4.8);
  map.anisotropy = maxAnisotropy;

  const normalMap = new THREE.CanvasTexture(normalCanvas);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(3.5, 4.8);
  normalMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3.5, 4.8);
  roughnessMap.anisotropy = maxAnisotropy;

  return {
    map,
    normalMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      normalMap.dispose();
      roughnessMap.dispose();
    },
  };
}

/**
 * Procedural archival cotton paper micro-fiber normal & roughness maps for realistic page texture.
 */
export function createCottonPaperMaps(maxAnisotropy: number): PaperTextureMaps {
  const size = 256;
  const heightField = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const weave =
        Math.sin((x / size) * Math.PI * 36) * 0.14 +
        Math.sin((y / size) * Math.PI * 36) * 0.14;
      const tooth = hash2d(x * 1.13, y * 1.79) * 0.45 + hash2d(Math.floor(x / 2), Math.floor(y / 2)) * 0.25;
      heightField[y * size + x] = 0.5 + (weave + tooth - 0.35) * 0.5;
    }
  }

  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = size;
  normalCanvas.height = size;
  const normalCtx = normalCanvas.getContext('2d')!;
  const normalImg = normalCtx.createImageData(size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const roughCtx = roughCanvas.getContext('2d')!;
  const roughImg = roughCtx.createImageData(size, size);

  const strength = 1.65;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const idx = i * 4;
      const xL = (x - 1 + size) % size;
      const xR = (x + 1) % size;
      const yU = (y - 1 + size) % size;
      const yD = (y + 1) % size;

      const dX = (heightField[y * size + xR] - heightField[y * size + xL]) * strength;
      const dY = (heightField[yD * size + x] - heightField[yU * size + x]) * strength;
      const len = Math.sqrt(dX * dX + dY * dY + 1);

      normalImg.data[idx] = Math.round(((-dX / len) * 0.5 + 0.5) * 255);
      normalImg.data[idx + 1] = Math.round(((-dY / len) * 0.5 + 0.5) * 255);
      normalImg.data[idx + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255);
      normalImg.data[idx + 3] = 255;

      const rough = Math.round((0.76 + (heightField[i] - 0.5) * 0.18) * 255);
      roughImg.data[idx] = rough;
      roughImg.data[idx + 1] = rough;
      roughImg.data[idx + 2] = rough;
      roughImg.data[idx + 3] = 255;
    }
  }

  normalCtx.putImageData(normalImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  const normalMap = new THREE.CanvasTexture(normalCanvas);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(3, 4);
  normalMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3, 4);
  roughnessMap.anisotropy = maxAnisotropy;

  return {
    normalMap,
    roughnessMap,
    dispose: () => {
      normalMap.dispose();
      roughnessMap.dispose();
    },
  };
}

/**
 * Procedural emerald self-healing cutting mat with crisp coordinate grid & subtle matte surface.
 */
export function createCuttingMatMaps(maxAnisotropy: number): CuttingMatMaps {
  const width = 1024;
  const height = 640;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Rich emerald base gradient
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, '#286E48');
  grad.addColorStop(0.45, '#1F5D3B');
  grad.addColorStop(1, '#194B30');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Micro self-healing matte surface grain
  ctx.fillStyle = 'rgba(255,255,255,0.025)';
  for (let i = 0; i < 4500; i++) {
    const px = hash2d(i, 3) * width;
    const py = hash2d(i, 9) * height;
    ctx.fillRect(px, py, 1.5, 1.5);
  }

  // Ruler grid frame margins
  const marginX = 48;
  const marginY = 44;
  const cols = 22;
  const rows = 12;
  const cellW = (width - marginX * 2) / cols;
  const cellH = (height - marginY * 2) / rows;

  // Fine sub-grid (quarter divisions)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let c = 0; c <= cols * 4; c++) {
    const x = marginX + (c * cellW) / 4;
    ctx.moveTo(x, marginY);
    ctx.lineTo(x, height - marginY);
  }
  for (let r = 0; r <= rows * 4; r++) {
    const y = marginY + (r * cellH) / 4;
    ctx.moveTo(marginX, y);
    ctx.lineTo(width - marginX, y);
  }
  ctx.stroke();

  // Major 1-unit cutting-mat grid lines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  for (let c = 0; c <= cols; c++) {
    const x = marginX + c * cellW;
    ctx.moveTo(x, marginY);
    ctx.lineTo(x, height - marginY);
  }
  for (let r = 0; r <= rows; r++) {
    const y = marginY + r * cellH;
    ctx.moveTo(marginX, y);
    ctx.lineTo(width - marginX, y);
  }
  ctx.stroke();

  // Outer double border
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(marginX, marginY, width - marginX * 2, height - marginY * 2);

  // Coordinate ruler numbers
  ctx.fillStyle = 'rgba(240, 248, 244, 0.72)';
  ctx.font = '500 11px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let c = 1; c < cols; c++) {
    const x = marginX + c * cellW;
    ctx.fillText(String(c), x, marginY - 14);
    ctx.fillText(String(c), x, height - marginY + 14);
  }
  for (let r = 1; r < rows; r++) {
    const y = marginY + r * cellH;
    ctx.fillText(String(r), marginX - 16, y);
    ctx.fillText(String(r), width - marginX + 16, y);
  }

  // Subtle roughness map for PVC cutting mat
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 256;
  roughCanvas.height = 256;
  const rCtx = roughCanvas.getContext('2d')!;
  rCtx.fillStyle = '#c8c8c8';
  rCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2000; i++) {
    const v = 185 + Math.floor(hash2d(i, 41) * 45);
    rCtx.fillStyle = `rgb(${v},${v},${v})`;
    rCtx.fillRect(hash2d(i, 7) * 256, hash2d(i, 19) * 256, 2, 2);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(8, 5);

  return {
    map,
    roughnessMap,
    dispose: () => {
      map.dispose();
      roughnessMap.dispose();
    },
  };
}

/**
 * Draws a crisp high-DPI pebbled leather Front Cover face so during 3D cover opening/closing
 * the metallic silver foil typography and dot-matrix crest bend seamlessly with the leather mesh.
 */
export function createFrontCoverTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const width = 768;
  const height = 1092;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Dark leather base with subtle gradient
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#1B212D');
  bg.addColorStop(0.5, '#131720');
  bg.addColorStop(1, '#0D1016');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle leather pebble overlay
  for (let i = 0; i < 4800; i++) {
    const px = hash2d(i, 11) * width;
    const py = hash2d(i, 23) * height;
    const alpha = 0.02 + hash2d(i, 37) * 0.04;
    ctx.fillStyle = `rgba(215, 224, 245, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(px, py, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hinge crease groove along left binding edge
  const spineGrad = ctx.createLinearGradient(0, 0, 56, 0);
  spineGrad.addColorStop(0, 'rgba(6,8,12,0.85)');
  spineGrad.addColorStop(0.35, 'rgba(255,255,255,0.06)');
  spineGrad.addColorStop(0.55, 'rgba(0,0,0,0.82)');
  spineGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = spineGrad;
  ctx.fillRect(0, 0, 56, height);

  // Dashed blind stitching along hinge groove
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.setLineDash([7, 6]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(34, 26);
  ctx.lineTo(34, height - 26);
  ctx.stroke();
  ctx.setLineDash([]);

  // Header metadata
  ctx.fillStyle = 'rgba(207, 213, 226, 0.85)';
  ctx.font = '500 18px "IBM Plex Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('GKVARUN', 72, 92);
  ctx.textAlign = 'right';
  ctx.fillText('2026', width - 54, 92);

  // Silver foil BUILDER PASSPORT title
  const foil = ctx.createLinearGradient(width * 0.25, 45, width * 0.78, 190);
  foil.addColorStop(0, '#F8F9FC');
  foil.addColorStop(0.42, '#D2D8E4');
  foil.addColorStop(0.75, '#9CA5B6');
  foil.addColorStop(1, '#F0F3F8');
  ctx.fillStyle = foil;
  ctx.font = '900 56px "Satoshi", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BUILDER', width / 2 + 12, 126);
  ctx.fillText('PASSPORT', width / 2 + 12, 188);

  // Halftone Dot Matrix Crest
  const cols = 19;
  const rows = 18;
  const crestSize = 360;
  const startX = width / 2 + 12 - crestSize / 2;
  const startY = height / 2 - crestSize / 2 + 16;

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
        const shine = 0.58 + 0.42 * ((x + (1 - y)) / 2);
        ctx.fillStyle = `rgba(225, 232, 245, ${shine.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(startX + col * 19.6, startY + row * 19.6, 6.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Footer Holder Name
  ctx.fillStyle = '#E4E8F2';
  ctx.font = '500 20px "IBM Plex Mono", monospace';
  ctx.fillText('VARUN GIRISHKRISHNA', width / 2 + 12, height - 74);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Generates clean cached CanvasTextures for each passport page 1..14 so 3D curled page turns
 * carry the authentic paper hue, bold display artwork, charts, and speckled stock while flipping.
 */
export function createPagePreviewTexture(
  key: number | 'wall-front' | 'wall-back' | 'closing-card' | 'back-cover',
  maxAnisotropy: number
): THREE.CanvasTexture {
  const width = 512;
  const height = 700;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const palette: Record<number, { bg: string; dark?: boolean; title: string; big: string; accent: string }> = {
    1: { bg: '#F3F1EC', title: 'Nº 01 · YOUR YEAR', big: 'VARUN', accent: '#3848E5' },
    2: { bg: '#F3F1EC', title: 'YOUR YEAR, STAMPED', big: '2026', accent: '#3848E5' },
    3: { bg: '#EF6565', title: 'Nº 02 · WHAT YOU BUILT', big: '8', accent: '#1D1B1A' },
    4: { bg: '#EF6565', title: 'BREAKDOWN', big: '3 · 3 · 2', accent: '#1D1B1A' },
    5: { bg: '#F3F1EC', title: 'Nº 03 · PAPERPULSE', big: '28,723', accent: '#3848E5' },
    6: { bg: '#F3F1EC', title: 'FLAPPYBIRDRL', big: '13-PARAM', accent: '#181A1F' },
    7: { bg: '#F2CA52', title: 'Nº 04 · 9626_JS', big: '9626_JS', accent: '#1D1B18' },
    8: { bg: '#F3F1EC', title: 'NEW SKILLS · MV3', big: 'STAMPS', accent: '#181A1F' },
    9: { bg: '#3848E5', dark: true, title: 'Nº 05 · STUDIO', big: 'Chennai', accent: '#F6D358' },
    10: { bg: '#F3F1EC', title: 'KINETIC POSTER STUDIO', big: '4', accent: '#3848E5' },
    11: { bg: '#80E3C0', title: 'Nº 06 · REPOS SHIPPED', big: '8', accent: '#141A18' },
    12: { bg: '#212326', dark: true, title: 'GKVARUN ARCHIVE', big: 'ADMIT ONE', accent: '#F3F1EC' },
    13: { bg: '#F3F1EC', title: 'Nº 07 · EXIT 2026', big: '8 / 28.7K', accent: '#181A1F' },
    14: { bg: '#F3F1EC', title: 'KANSO · NEXT UP', big: '2027?', accent: '#EA5D5B' },
  };

  if (key === 'back-cover') {
    ctx.fillStyle = '#14171E';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = 'rgba(207, 213, 226, 0.6)';
    ctx.font = '500 15px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('GKVARUN BUILDER PASSPORT', width / 2, height - 56);
  } else if (key === 'wall-front') {
    ctx.fillStyle = '#212326';
    ctx.fillRect(0, 0, width, height);
    for (let i = 0; i < 650; i++) {
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(hash2d(i, 5) * width, hash2d(i, 9) * height, 1.5, 1.5);
    }
    ctx.fillStyle = '#EF6565';
    ctx.font = '900 80px "Satoshi", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('THE', 44, 140);
    ctx.fillText('WALL', 44, 222);
    ctx.fillStyle = '#F3F1EC';
    ctx.font = '400 18px "Lora", serif';
    ctx.fillText('Every square is a build milestone.', 44, 272);
  } else if (key === 'wall-back') {
    ctx.fillStyle = '#DFDDD6';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#181A1F';
    ctx.font = '600 18px "IBM Plex Mono", monospace';
    ctx.fillText('2026', 36, 54);
    for (let r = 0; r < 12; r++) {
      const y = 92 + r * 44;
      ctx.fillStyle = '#464A52';
      ctx.font = '500 12px "IBM Plex Mono", monospace';
      ctx.fillText(['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'][r], 36, y + 14);
      for (let c = 0; c < 15; c++) {
        ctx.fillStyle = (r === 8 || r === 11) && c % 4 === 2 ? '#181A1F' : 'rgba(0,0,0,0.1)';
        ctx.fillRect(84 + c * 25, y, 21, 18);
      }
    }
  } else if (key === 'closing-card') {
    ctx.fillStyle = '#EAE8E0';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#181A1F';
    ctx.font = '500 34px "Lora", serif';
    ctx.fillText('What Will You', 36, 72);
    ctx.fillText('Build Next?', 36, 112);
    ctx.fillStyle = '#111215';
    ctx.fillRect(36, height - 96, width - 72, 54);
    ctx.fillStyle = '#F3F1EC';
    ctx.font = '500 16px "IBM Plex Mono", monospace';
    ctx.fillText('Visit github.com/gkvarun →', 58, height - 63);
  } else {
    const info = palette[key] || palette[1];
    ctx.fillStyle = info.bg;
    ctx.fillRect(0, 0, width, height);

    // Subtle paper grain specks
    for (let i = 0; i < 420; i++) {
      ctx.fillStyle = info.dark ? 'rgba(255,255,255,0.12)' : 'rgba(24,26,31,0.04)';
      ctx.fillRect(hash2d(i, key) * width, hash2d(i, key + 99) * height, 1.5, 1.5);
    }

    ctx.fillStyle = info.dark ? '#F3F1EC' : '#181A1F';
    ctx.font = '600 14px "IBM Plex Mono", monospace';
    ctx.fillText(info.title, 40, 56);

    ctx.fillStyle = info.accent;
    ctx.font = '900 76px "Satoshi", sans-serif';
    ctx.fillText(info.big, 40, 178);

    // Graphic structure blocks
    if (key === 1) {
      ctx.fillStyle = '#3848E5';
      ctx.fillRect(40, 210, 180, 215);
    } else if (key === 2) {
      ctx.strokeStyle = '#3848E5';
      ctx.lineWidth = 3;
      for (let i = 0; i < 8; i++) {
        ctx.beginPath();
        ctx.arc(92 + (i % 4) * 100, 270 + Math.floor(i / 4) * 100, 36, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (key === 5 || key === 6) {
      ctx.fillStyle = '#7BE3BF';
      ctx.fillRect(key === 5 ? 40 : 0, height - 110, width - 40, 38);
    } else if (key === 11) {
      ctx.fillStyle = '#212326';
      ctx.fillRect(40, 120, width - 80, 240);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 96px "Satoshi", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('8', width / 2, 290);
      ctx.textAlign = 'left';
    } else if (key === 14) {
      ctx.fillStyle = '#D8B042';
      ctx.beginPath();
      ctx.arc(width - 96, height - 96, 48, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}
