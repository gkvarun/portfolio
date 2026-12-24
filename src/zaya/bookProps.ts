import * as THREE from 'three';
import {
  BARCODE_SLIP_PAGES,
  GREETINGS_POSTCARD_PAGES,
  HELLO_STICKER_PAGES,
  WHALE_STICKER_PAGES,
  drawBarcodeSlip,
  drawGreetingsPostcard,
  drawHelloVarunSticker,
  drawWhaleSticker,
} from './pageBleed';

export const WINDOW_LIGHT_GLSL = [
  'vec2 zayaWindowLight(vec2 worldXY) {',
  '  // Two wide, soft-edged sunlight slits angled from the right (~24 deg), covering ~1/4 of the screen',
  '  vec2 origin = vec2(0.78, 0.08);',
  '  vec2 dAxis = vec2(0.914, 0.407);',
  '  vec2 pAxis = vec2(-0.407, 0.914);',
  '  vec2 rel = worldXY - origin;',
  '  float along = dot(rel, dAxis);',
  '  float across = dot(rel, pAxis);',
  '  float reach = smoothstep(-0.46, 0.06, along);',
  '  float slit1 = 1.0 - smoothstep(0.055, 0.165, abs(across - 0.18));',
  '  float slit2 = 1.0 - smoothstep(0.055, 0.165, abs(across + 0.19));',
  '  float winDirect = reach * clamp(slit1 + slit2, 0.0, 1.0);',
  '  float softReach = smoothstep(-0.54, 0.08, along);',
  '  float slit1Soft = 1.0 - smoothstep(0.04, 0.24, abs(across - 0.18));',
  '  float slit2Soft = 1.0 - smoothstep(0.04, 0.24, abs(across + 0.19));',
  '  float winSoft = softReach * clamp(slit1Soft + slit2Soft, 0.0, 1.0);',
  '  return vec2(clamp(winDirect, 0.0, 1.0), clamp(winSoft, 0.0, 1.0));',
  '}',
].join('\n');

export interface ProtrudingUpdateOptions {
  pageW: number;
  pageH: number;
  coverW: number;
  coverH: number;
  coverThickness: number;
  stackThickness: number;
  openStackThickness: number;
  closedState: 'open' | 'front' | 'back';
  single: boolean;
  progress: number;
  visiblePages?: number[];
}

function createSunlitCutoutMaterial(texture: THREE.Texture): THREE.MeshBasicMaterial {
  const mat = new THREE.MeshBasicMaterial({
    map: texture,
    color: 0xffffff,
    transparent: true,
    depthWrite: true,
    side: THREE.DoubleSide,
  });
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vBookWorldPos;')
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nvBookWorldPos = (modelMatrix * vec4(transformed, 1.0)).xy;'
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        'void main() {',
        [
          'varying vec2 vBookWorldPos;',
          WINDOW_LIGHT_GLSL,
          'void main() {',
        ].join('\n')
      )
      .replace(
        '#include <map_fragment>',
        [
          '#include <map_fragment>',
          '  if (diffuseColor.a < 0.08) discard;',
          '  vec2 winF = zayaWindowLight(vBookWorldPos);',
          '  float winDirect = winF.x;',
          '  float winSoft = winF.y;',
          '  vec3 shadeGrade = vec3(0.835, 0.848, 0.875);',
          '  vec3 sunGrade = vec3(0.96, 0.942, 0.905);',
          '  diffuseColor.rgb *= mix(shadeGrade, sunGrade, winDirect);',
          '  float wrapSSS = max(0.0, winSoft - winDirect * 0.65);',
          '  diffuseColor.rgb += vec3(1.0, 0.86, 0.68) * wrapSSS * 0.04;',
        ].join('\n')
      );
  };
  return mat;
}

function makeCanvasPlaneTexture(
  wPx: number,
  hPx: number,
  maxAnisotropy: number,
  paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = wPx;
  canvas.height = hPx;
  const ctx = canvas.getContext('2d', { alpha: true })!;
  ctx.clearRect(0, 0, wPx, hPx);
  paint(ctx, wPx, hPx);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export class BookProtrudingProps {
  readonly group = new THREE.Group();

  private greetingsMesh: THREE.Mesh;
  private barcodeMesh: THREE.Mesh;
  private whaleMesh: THREE.Mesh;
  private helloMesh: THREE.Mesh;

  private greetingsFrontMat: THREE.MeshBasicMaterial;
  private greetingsBackMat: THREE.MeshBasicMaterial;
  private barcodeFrontMat: THREE.MeshBasicMaterial;
  private barcodeBackMat: THREE.MeshBasicMaterial;
  private whaleFrontMat: THREE.MeshBasicMaterial;
  private whaleBackMat: THREE.MeshBasicMaterial;
  private helloFrontMat: THREE.MeshBasicMaterial;
  private helloBackMat: THREE.MeshBasicMaterial;

  private textures: THREE.Texture[] = [];
  private geometries: THREE.BufferGeometry[] = [];
  private materials: THREE.Material[] = [];

  constructor(maxAnisotropy: number) {
    // World plane sizes slightly padded to hold soft die-cut shadows cleanly
    const pxPerUnit = 1600;

    const makePair = (
      w: number,
      h: number,
      paint: (ctx: CanvasRenderingContext2D, cw: number, ch: number, backingOnly: boolean) => void
    ) => {
      const geo = new THREE.PlaneGeometry(w, h);
      const frontTex = makeCanvasPlaneTexture(
        Math.round(w * pxPerUnit),
        Math.round(h * pxPerUnit),
        maxAnisotropy,
        (ctx, cw, ch) => paint(ctx, cw, ch, false)
      );
      const backTex = makeCanvasPlaneTexture(
        Math.round(w * pxPerUnit),
        Math.round(h * pxPerUnit),
        maxAnisotropy,
        (ctx, cw, ch) => paint(ctx, cw, ch, true)
      );
      const frontMat = createSunlitCutoutMaterial(frontTex);
      const backMat = createSunlitCutoutMaterial(backTex);
      this.geometries.push(geo);
      this.textures.push(frontTex, backTex);
      this.materials.push(frontMat, backMat);
      return { mesh: new THREE.Mesh(geo, frontMat), frontMat, backMat };
    };

    // 1. Top "Greetings from" purple postcard
    const g = makePair(0.26, 0.20, (ctx, w, h, back) =>
      drawGreetingsPostcard(ctx, w / 2, h / 2, pxPerUnit, 0, back)
    );
    this.greetingsMesh = g.mesh;
    this.greetingsFrontMat = g.frontMat;
    this.greetingsBackMat = g.backMat;
    this.group.add(this.greetingsMesh);

    // 2. Bottom cream barcode receipt stub
    const b = makePair(0.21, 0.16, (ctx, w, h, back) =>
      drawBarcodeSlip(ctx, w / 2, h / 2, pxPerUnit, 0, back)
    );
    this.barcodeMesh = b.mesh;
    this.barcodeFrontMat = b.frontMat;
    this.barcodeBackMat = b.backMat;
    this.group.add(this.barcodeMesh);

    // 3. Circular blue whale sticker (1.2M tokens / 3.9 Moby-Dicks)
    const wh = makePair(0.21, 0.21, (ctx, w, h, back) =>
      drawWhaleSticker(ctx, w / 2, h / 2, pxPerUnit, back)
    );
    this.whaleMesh = wh.mesh;
    this.whaleFrontMat = wh.frontMat;
    this.whaleBackMat = wh.backMat;
    this.group.add(this.whaleMesh);

    // 4. Lower-right "HELLO my name is Varun" die-cut sticker
    const hl = makePair(0.28, 0.22, (ctx, w, h, back) =>
      drawHelloVarunSticker(ctx, w / 2, h / 2, pxPerUnit, 0, back)
    );
    this.helloMesh = hl.mesh;
    this.helloFrontMat = hl.frontMat;
    this.helloBackMat = hl.backMat;
    this.group.add(this.helloMesh);

    this.group.traverse((obj) => {
      obj.renderOrder = 1;
    });
  }

  update(opts: ProtrudingUpdateOptions): void {
    const {
      pageW,
      pageH,
      stackThickness,
      openStackThickness,
      closedState,
      single,
      progress,
      visiblePages = [],
    } = opts;

    if (single) {
      this.group.visible = false;
      return;
    }
    this.group.visible = true;

    const isClosedFront = closedState === 'front';
    const isClosedBack = closedState === 'back';
    const isClosed = isClosedFront || isClosedBack;
    const hasLiveSheet = (pages: [number, number]) =>
      !isClosed && (visiblePages.includes(pages[0]) || visiblePages.includes(pages[1]));

    const baseZ = isClosed ? -stackThickness * 0.45 : -openStackThickness * 0.48;

    // 1. Top "Greetings from" purple postcard
    const greetingsLive = hasLiveSheet(GREETINGS_POSTCARD_PAGES);
    const greetingsLeft = isClosedBack || (!isClosedFront && progress >= 0.56);
    const gDir = greetingsLeft ? -1 : 1;
    this.greetingsMesh.material = greetingsLeft ? this.greetingsBackMat : this.greetingsFrontMat;
    this.greetingsMesh.position.set(gDir * (0.26 * pageW), pageH * 0.5 + 0.022, baseZ);
    this.greetingsMesh.rotation.set(0, 0, gDir * 0.045);
    this.greetingsMesh.visible = !greetingsLive;

    // 2. Bottom cream barcode receipt stub
    const barcodeLive = hasLiveSheet(BARCODE_SLIP_PAGES);
    const barcodeLeft = isClosedBack || (!isClosedFront && progress >= 0.68);
    const bDir = barcodeLeft ? -1 : 1;
    this.barcodeMesh.material = barcodeLeft ? this.barcodeBackMat : this.barcodeFrontMat;
    this.barcodeMesh.position.set(bDir * (0.54 * pageW), -pageH * 0.5 - 0.008, baseZ - 0.002);
    this.barcodeMesh.rotation.set(0, 0, bDir * -0.032);
    this.barcodeMesh.visible = !barcodeLive;

    // 3. Circular blue whale die-cut sticker
    const whaleLive = hasLiveSheet(WHALE_STICKER_PAGES);
    const whaleLeft = isClosedBack || (!isClosedFront && progress >= 0.46);
    const wDir = whaleLeft ? -1 : 1;
    this.whaleMesh.material = whaleLeft ? this.whaleBackMat : this.whaleFrontMat;
    this.whaleMesh.position.set(wDir * (pageW + 0.024), -0.06, baseZ - 0.003);
    this.whaleMesh.rotation.set(0, 0, 0);
    this.whaleMesh.visible = !whaleLive;

    // 4. "HELLO my name is Varun" sticker (blank cream back peeks on lower-left stack once turned past Page 4)
    const helloLive = hasLiveSheet(HELLO_STICKER_PAGES);
    const helloLeft = isClosedBack || (!isClosedFront && progress >= 0.18);
    const hDir = helloLeft ? -1 : 1;
    this.helloMesh.material = helloLeft ? this.helloBackMat : this.helloFrontMat;
    this.helloMesh.position.set(hDir * (0.96 * pageW), -0.30, baseZ - 0.004);
    this.helloMesh.rotation.set(0, 0, hDir * 0.24);
    this.helloMesh.visible = !helloLive;
  }

  dispose(): void {
    this.group.clear();
    for (const g of this.geometries) g.dispose();
    for (const t of this.textures) t.dispose();
    for (const m of this.materials) m.dispose();
    this.geometries = [];
    this.textures = [];
    this.materials = [];
  }
}
