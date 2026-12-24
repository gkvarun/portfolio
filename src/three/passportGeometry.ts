import * as THREE from 'three';
import {
  CuttingMatMaps,
  PaperTextureMaps,
  PebbledLeatherMaps,
} from './passportTextures';

export const BOOK_DIMS = {
  PAGE_W: 4.1,
  PAGE_H: 5.55,
  COVER_W: 4.26,
  COVER_H: 5.76,
  COVER_THICK: 0.082,
  STACK_MAX_THICK: 0.145,
  CORNER_RADIUS: 0.24,
  INNER_CORNER_RADIUS: 0.05,
};

export interface PageCurlUniforms {
  uProgress: { value: number }; // 0 = resting flat on right (+X), 1 = turned onto left (-X)
  uCurlAmount: { value: number }; // 0..1 bend flex intensity
  uSpineWidth: { value: number };
}

export interface DeskShaderUniforms {
  uTime: { value: number };
  uUvMix: { value: number };
  uPointerWorld: { value: THREE.Vector2 };
}

/**
 * Creates a rounded-rectangle Shape where the spine edge (x = 0) has crisp small radius
 * and the outer edge (x = width) has passport-authentic generous corner radius.
 */
export function createPassportLeafShape(
  width: number,
  height: number,
  spineRadius: number,
  outerRadius: number
): THREE.Shape {
  const hh = height / 2;
  const s = new THREE.Shape();
  s.moveTo(0, -hh + spineRadius);
  s.quadraticCurveTo(0, -hh, spineRadius, -hh);
  s.lineTo(width - outerRadius, -hh);
  s.quadraticCurveTo(width, -hh, width, -hh + outerRadius);
  s.lineTo(width, hh - outerRadius);
  s.quadraticCurveTo(width, hh, width - outerRadius, hh);
  s.lineTo(spineRadius, hh);
  s.quadraticCurveTo(0, hh, 0, hh - spineRadius);
  s.closePath();
  return s;
}

/**
 * Injects a physically-inspired S-curve 3D page-curl deformation & normal recomputation
 * into a MeshStandardMaterial / MeshPhysicalMaterial via Three.js `onBeforeCompile`.
 */
export function applyPageCurlShader(
  material: THREE.MeshStandardMaterial,
  uniforms: PageCurlUniforms,
  isBackFace = false
): void {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uProgress = uniforms.uProgress;
    shader.uniforms.uCurlAmount = uniforms.uCurlAmount;
    shader.uniforms.uSpineWidth = uniforms.uSpineWidth;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uProgress;
        uniform float uCurlAmount;
        uniform float uSpineWidth;

        vec3 curlDeform(vec3 p) {
          float s = clamp(p.x / uSpineWidth, 0.0, 1.0);
          // Bottom-outer corner leads subtly during page flick
          float zNorm = clamp((p.z / ${BOOK_DIMS.PAGE_H.toFixed(2)}) + 0.5, 0.0, 1.0);
          float delay = s * 0.17 * uCurlAmount + (1.0 - zNorm) * 0.08 * uCurlAmount;
          float span = 1.0 - 0.25 * uCurlAmount;
          float localT = smoothstep(0.0, 1.0, clamp((uProgress - delay) / max(span, 0.001), 0.0, 1.0));

          float theta = localT * 3.14159265;
          float r = p.x;
          float midLift = sin(localT * 3.14159265) * sin(s * 2.75) * 0.42 * uCurlAmount;
          // Slight natural spine rise at start & end of turn
          float gutterArch = sin(clamp(s * 3.2, 0.0, 1.0) * 1.5707) * 0.032;

          float nx = cos(theta) * r;
          float ny = p.y + sin(theta) * r * (0.94 - 0.06 * s) + midLift + gutterArch;
          return vec3(nx, ny, p.z);
        }`
      )
      .replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
        {
          float eps = 0.04;
          vec3 p0 = curlDeform(position);
          vec3 px = curlDeform(position + vec3(eps, 0.0, 0.0));
          vec3 pz = curlDeform(position + vec3(0.0, 0.0, eps));
          vec3 tx = normalize(px - p0);
          vec3 tz = normalize(pz - p0);
          vec3 bentN = normalize(cross(tz, tx));
          objectNormal = ${isBackFace ? '-bentN' : 'bentN'};
          #ifdef USE_TANGENT
            tangent = normalize(tx);
          #endif
        }`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        transformed = curlDeform(position);`
      );
  };
  material.customProgramCacheKey = () =>
    `passport_page_curl_${isBackFace ? 'back' : 'front'}`;
}

/**
 * Injects gentle sunlit canopy leaf dapple + warm highlight + UV blacklight ambient response
 * onto the sunlit emerald cutting-mat desk surface.
 */
export function applyCuttingMatDeskShader(
  material: THREE.MeshStandardMaterial,
  uniforms: DeskShaderUniforms
): void {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uUvMix = uniforms.uUvMix;
    shader.uniforms.uPointerWorld = uniforms.uPointerWorld;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vDeskWorldPos;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vDeskWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform float uUvMix;
        uniform vec2 uPointerWorld;
        varying vec3 vDeskWorldPos;`
      )
      .replace(
        '#include <dithering_fragment>',
        `
        // Gentle sunlit studio pool & organic canopy leaf dapple across entire desk
        vec2 uvPos = vDeskWorldPos.xz;
        float sunPool = smoothstep(14.5, 1.5, length(uvPos - vec2(-1.4, -0.8)));
        float leafA = sin(uvPos.x * 0.72 + uTime * 0.16) * cos(uvPos.y * 0.64 - uTime * 0.12);
        float leafB = sin((uvPos.x + uvPos.y) * 0.45 + 1.4 - uTime * 0.09);
        float dapple = smoothstep(-0.25, 0.75, leafA * 0.6 + leafB * 0.4);

        // Subtle cursor fill bounce
        float cursorGlow = smoothstep(5.5, 0.2, length(uvPos - uPointerWorld));

        vec3 warmLift = vec3(1.06, 1.04, 0.96);
        vec3 canopyTint = mix(vec3(0.84, 0.91, 0.87), warmLift, dapple);
        gl_FragColor.rgb *= mix(vec3(0.92, 0.96, 0.94), canopyTint, 0.42 * sunPool);
        gl_FragColor.rgb += vec3(0.055, 0.052, 0.032) * sunPool + vec3(0.025, 0.04, 0.03) * cursorGlow;

        // Smooth UV blacklight transition on desk
        vec3 uvTint = vec3(0.08, 0.12, 0.28) * smoothstep(11.0, 1.0, length(uvPos));
        gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * 0.42 + uvTint, uUvMix);
        #include <dithering_fragment>`
      );
  };
  material.customProgramCacheKey = () => 'cutting_mat_sunlit_desk_v1';
}

export interface ProtrudingTab3D {
  id: 'hello' | 'mv3' | 'chennai' | 'admit';
  owningSpread: number;
  sideWhenVisible: 'left' | 'right';
  mesh: THREE.Mesh;
}

export interface PassportBook3D {
  root: THREE.Group;
  bookGroup: THREE.Group;
  deskMesh: THREE.Mesh;
  backCoverMesh: THREE.Mesh;
  spineGroup: THREE.Group;
  frontCoverPivot: THREE.Group;
  frontCoverFrontMat: THREE.MeshPhysicalMaterial;
  frontCoverInsideMat: THREE.MeshStandardMaterial;
  leftStackGroup: THREE.Group;
  rightStackGroup: THREE.Group;
  leftPageSurface: THREE.Mesh;
  rightPageSurface: THREE.Mesh;
  leftPageMat: THREE.MeshStandardMaterial;
  rightPageMat: THREE.MeshStandardMaterial;
  leftPageBlockSide: THREE.Mesh;
  rightPageBlockSide: THREE.Mesh;
  staplesGroup: THREE.Group;
  turningLeafMesh: THREE.Mesh;
  turningLeafBackMesh: THREE.Mesh;
  turningLeafFrontMat: THREE.MeshStandardMaterial;
  turningLeafBackMat: THREE.MeshStandardMaterial;
  turningLeafUniforms: PageCurlUniforms;
  wallFlapGroup: THREE.Group;
  wallFlapFrontMesh: THREE.Mesh;
  wallFlapBackMesh: THREE.Mesh;
  wallFlapUniforms: PageCurlUniforms;
  wallFlapFrontMat: THREE.MeshStandardMaterial;
  wallFlapBackMat: THREE.MeshStandardMaterial;
  closingCardGroup: THREE.Group;
  closingCardMesh: THREE.Mesh;
  closingCardMat: THREE.MeshStandardMaterial;
  backCoverArtMesh: THREE.Mesh;
  backCoverArtMat: THREE.MeshStandardMaterial;
  frontCoverFaceMesh: THREE.Mesh;
  tabs: ProtrudingTab3D[];
  // Corner marker groups used to project exact screen-space SVG homographies
  markers: {
    coverFront: [THREE.Object3D, THREE.Object3D, THREE.Object3D, THREE.Object3D];
    backCover: [THREE.Object3D, THREE.Object3D, THREE.Object3D, THREE.Object3D];
    leftPage: [THREE.Object3D, THREE.Object3D, THREE.Object3D, THREE.Object3D];
    rightPage: [THREE.Object3D, THREE.Object3D, THREE.Object3D, THREE.Object3D];
    wallRight: [THREE.Object3D, THREE.Object3D, THREE.Object3D, THREE.Object3D];
    closingCard: [THREE.Object3D, THREE.Object3D, THREE.Object3D, THREE.Object3D];
  };
  dispose: () => void;
}

function makeCornerMarkers(
  parent: THREE.Object3D,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  y: number
): [THREE.Object3D, THREE.Object3D, THREE.Object3D, THREE.Object3D] {
  const tl = new THREE.Object3D();
  const tr = new THREE.Object3D();
  const bl = new THREE.Object3D();
  const br = new THREE.Object3D();
  tl.position.set(x0, y, z0);
  tr.position.set(x1, y, z0);
  bl.position.set(x0, y, z1);
  br.position.set(x1, y, z1);
  parent.add(tl, tr, bl, br);
  return [tl, tr, bl, br];
}

function createSubdividedCurvedPageGeo(
  width: number,
  height: number,
  flipBackUvX = false
): THREE.BufferGeometry {
  const segX = 44;
  const segZ = 28;
  const geo = new THREE.PlaneGeometry(width, height, segX, segZ);
  geo.rotateX(-Math.PI / 2);
  geo.translate(width / 2, 0, 0);
  if (flipBackUvX) {
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setX(i, 1 - uv.getX(i));
    }
    uv.needsUpdate = true;
  }
  return geo;
}

/**
 * Adds a realistic resting paper gutter curve (dipping into spine stitch x=0 and arching gently over stack).
 */
function createRestingPageGeo(width: number, height: number, side: 'left' | 'right'): THREE.BufferGeometry {
  const segX = 32;
  const segZ = 18;
  const geo = new THREE.PlaneGeometry(width, height, segX, segZ);
  geo.rotateX(-Math.PI / 2);
  geo.translate(side === 'right' ? width / 2 : -width / 2, 0, 0);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = Math.abs(pos.getX(i));
    const s = Math.min(1, x / width);
    // Gentle gutter dip right at x=0 and smooth paper dome crest at ~18% from spine
    const gutterArch = Math.sin(Math.min(1, s * 4.5) * Math.PI) * 0.045 - (1 - Math.min(1, s * 10)) * 0.025;
    pos.setY(i, gutterArch);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function createTabTexture(
  kind: 'hello' | 'mv3' | 'chennai' | 'admit',
  maxAnisotropy: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 192;
  const ctx = c.getContext('2d')!;

  if (kind === 'hello') {
    ctx.fillStyle = '#EA5D5B';
    ctx.fillRect(0, 0, 256, 192);
    ctx.strokeStyle = '#F5F2EB';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 248, 184);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 28px "Satoshi", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HELLO', 128, 46);
    ctx.fillStyle = '#F7F5EF';
    ctx.fillRect(22, 68, 212, 92);
    ctx.fillStyle = '#181A1F';
    ctx.font = '900 36px "Satoshi", sans-serif';
    ctx.fillText('VARUN', 128, 128);
  } else if (kind === 'mv3') {
    ctx.fillStyle = '#F5F2EB';
    ctx.fillRect(0, 0, 256, 192);
    ctx.strokeStyle = '#181A1F';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 248, 184);
    ctx.fillStyle = '#3848E5';
    ctx.font = '600 22px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('CHROME MV3', 128, 56);
    ctx.fillStyle = '#181A1F';
    ctx.font = '900 40px "Satoshi", sans-serif';
    ctx.fillText('CAIE PDF', 128, 118);
  } else if (kind === 'chennai') {
    const grad = ctx.createLinearGradient(0, 0, 0, 192);
    grad.addColorStop(0, '#553D4D');
    grad.addColorStop(0.55, '#A95F5E');
    grad.addColorStop(1, '#E29B59');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 192);
    ctx.fillStyle = '#F8EFE7';
    ctx.font = 'italic 22px "Lora", serif';
    ctx.fillText('Greetings from', 20, 44);
    ctx.fillStyle = '#FFE9B0';
    ctx.font = '900 40px "Satoshi", sans-serif';
    ctx.fillText('CHENNAI', 20, 148);
  } else {
    ctx.fillStyle = '#ECEAE4';
    ctx.fillRect(0, 0, 256, 192);
    ctx.fillStyle = '#181A1F';
    ctx.font = '700 21px "Satoshi", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ADMIT ONE · 08 SHIPPED', 128, 54);
    let x = 28;
    const bars = [6, 3, 9, 4, 7, 3, 8, 4, 6, 4, 8, 3, 7, 5, 8];
    for (const w of bars) {
      ctx.fillRect(x, 82, w, 72);
      x += w + 5;
    }
  }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = maxAnisotropy;
  return t;
}

export function buildPassportBook3D(params: {
  leatherMaps: PebbledLeatherMaps;
  paperMaps: PaperTextureMaps;
  cuttingMatMaps: CuttingMatMaps;
  frontCoverMap: THREE.CanvasTexture;
  backCoverMap: THREE.CanvasTexture;
  deskShaderUniforms: DeskShaderUniforms;
  maxAnisotropy: number;
}): PassportBook3D {
  const {
    leatherMaps,
    paperMaps,
    cuttingMatMaps,
    frontCoverMap,
    backCoverMap,
    deskShaderUniforms,
    maxAnisotropy,
  } = params;

  const disposables: Array<{ dispose: () => void }> = [];
  const root = new THREE.Group();

  // 1. Wide sunlit Emerald Self-Healing Cutting Mat Plane (Desk y = 0)
  const deskGeo = new THREE.PlaneGeometry(24, 15, 1, 1);
  deskGeo.rotateX(-Math.PI / 2);
  const deskMat = new THREE.MeshStandardMaterial({
    map: cuttingMatMaps.map,
    roughnessMap: cuttingMatMaps.roughnessMap,
    roughness: 0.78,
    metalness: 0.04,
  });
  applyCuttingMatDeskShader(deskMat, deskShaderUniforms);
  const deskMesh = new THREE.Mesh(deskGeo, deskMat);
  deskMesh.receiveShadow = true;
  deskMesh.position.y = 0;
  root.add(deskMesh);
  disposables.push(deskGeo, deskMat);

  // Book Assembly Group (allows smooth damping X-offset between closed/open/wall/back views)
  const bookGroup = new THREE.Group();
  root.add(bookGroup);

  // Reusable Extruded Leather Board Shape
  const boardShape = createPassportLeafShape(
    BOOK_DIMS.COVER_W,
    BOOK_DIMS.COVER_H,
    BOOK_DIMS.INNER_CORNER_RADIUS,
    BOOK_DIMS.CORNER_RADIUS
  );
  const boardGeo = new THREE.ExtrudeGeometry(boardShape, {
    depth: BOOK_DIMS.COVER_THICK,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.016,
    bevelSegments: 2,
    curveSegments: 16,
  });
  boardGeo.rotateX(Math.PI / 2);
  disposables.push(boardGeo);

  const leatherRimMat = new THREE.MeshPhysicalMaterial({
    color: 0x1a202c,
    map: leatherMaps.map,
    normalMap: leatherMaps.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: leatherMaps.roughnessMap,
    roughness: 0.56,
    metalness: 0.06,
    clearcoat: 0.22,
    clearcoatRoughness: 0.42,
  });
  disposables.push(leatherRimMat);

  // 2. Back Cover Board (sits on desk right side x in [0, COVER_W])
  const backCoverMesh = new THREE.Mesh(boardGeo, leatherRimMat);
  backCoverMesh.position.set(0, BOOK_DIMS.COVER_THICK + 0.018, 0);
  backCoverMesh.castShadow = true;
  backCoverMesh.receiveShadow = true;
  bookGroup.add(backCoverMesh);

  // 3. Sculpted Cylindrical Pebbled Leather Spine (hinges around x=0)
  const spineGroup = new THREE.Group();
  const spineGeo = new THREE.CylinderGeometry(
    0.155,
    0.155,
    BOOK_DIMS.COVER_H + 0.03,
    24,
    1,
    false,
    Math.PI * 0.5,
    Math.PI
  );
  spineGeo.rotateX(Math.PI / 2);
  const spineMesh = new THREE.Mesh(spineGeo, leatherRimMat);
  spineMesh.castShadow = true;
  spineMesh.receiveShadow = true;
  spineGroup.add(spineMesh);
  spineGroup.position.set(0, BOOK_DIMS.COVER_THICK + 0.12, 0);
  bookGroup.add(spineGroup);
  disposables.push(spineGeo);

  // 4. Left & Right Paper Stacks (resting beneath/on open spreads)
  const paperTopY = BOOK_DIMS.COVER_THICK + 0.02;

  const leftStackGroup = new THREE.Group();
  leftStackGroup.position.set(0, paperTopY, 0);
  bookGroup.add(leftStackGroup);

  const rightStackGroup = new THREE.Group();
  rightStackGroup.position.set(0, paperTopY, 0);
  bookGroup.add(rightStackGroup);

  // Side block bodies (show clean multi-sheet thickness when viewed from front/side tilt!)
  const pageBlockGeo = new THREE.BoxGeometry(BOOK_DIMS.PAGE_W, 1, BOOK_DIMS.PAGE_H);
  const pageEdgeMat = new THREE.MeshStandardMaterial({
    color: 0xe6e1d3,
    normalMap: paperMaps.normalMap,
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughness: 0.84,
    metalness: 0.02,
  });
  disposables.push(pageBlockGeo, pageEdgeMat);

  const leftPageBlockSide = new THREE.Mesh(pageBlockGeo, pageEdgeMat);
  leftPageBlockSide.position.set(-BOOK_DIMS.PAGE_W / 2 - 0.02, 0.05, 0);
  leftPageBlockSide.scale.y = 0.08;
  leftPageBlockSide.castShadow = true;
  leftPageBlockSide.receiveShadow = true;
  leftStackGroup.add(leftPageBlockSide);

  const rightPageBlockSide = new THREE.Mesh(pageBlockGeo, pageEdgeMat);
  rightPageBlockSide.position.set(BOOK_DIMS.PAGE_W / 2 + 0.02, 0.05, 0);
  rightPageBlockSide.scale.y = 0.11;
  rightPageBlockSide.castShadow = true;
  rightPageBlockSide.receiveShadow = true;
  rightStackGroup.add(rightPageBlockSide);

  // Curved resting Top Pages for Left & Right sides
  const leftPageGeo = createRestingPageGeo(BOOK_DIMS.PAGE_W, BOOK_DIMS.PAGE_H, 'left');
  const rightPageGeo = createRestingPageGeo(BOOK_DIMS.PAGE_W, BOOK_DIMS.PAGE_H, 'right');
  const leftPageMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    normalMap: paperMaps.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughnessMap: paperMaps.roughnessMap,
    roughness: 0.82,
    metalness: 0.02,
  });
  const rightPageMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    normalMap: paperMaps.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughnessMap: paperMaps.roughnessMap,
    roughness: 0.82,
    metalness: 0.02,
  });
  disposables.push(leftPageGeo, rightPageGeo, leftPageMat, rightPageMat);

  const leftPageSurface = new THREE.Mesh(leftPageGeo, leftPageMat);
  leftPageSurface.position.set(-0.02, 0.095, 0);
  leftPageSurface.receiveShadow = true;
  leftStackGroup.add(leftPageSurface);

  const rightPageSurface = new THREE.Mesh(rightPageGeo, rightPageMat);
  rightPageSurface.position.set(0.02, 0.125, 0);
  rightPageSurface.receiveShadow = true;
  rightStackGroup.add(rightPageSurface);

  // 5. Real 3D Metallic Saddle-Stitch Wire Staples (4 staples along x = 0 center gutter)
  const staplesGroup = new THREE.Group();
  staplesGroup.position.set(0, paperTopY + 0.11, 0);
  const wireMat = new THREE.MeshStandardMaterial({
    color: 0xd8dee9,
    metalness: 0.92,
    roughness: 0.22,
  });
  disposables.push(wireMat);

  const stapleZs = [-2.05, -0.7, 0.7, 2.05];
  for (const sz of stapleZs) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.04, sz - 0.17),
      new THREE.Vector3(0, 0.018, sz - 0.14),
      new THREE.Vector3(0, 0.022, sz),
      new THREE.Vector3(0, 0.018, sz + 0.14),
      new THREE.Vector3(0, -0.04, sz + 0.17),
    ]);
    const stapleGeo = new THREE.TubeGeometry(curve, 12, 0.014, 8, false);
    const stapleMesh = new THREE.Mesh(stapleGeo, wireMat);
    stapleMesh.castShadow = true;
    staplesGroup.add(stapleMesh);
    disposables.push(stapleGeo);
  }
  bookGroup.add(staplesGroup);

  // 6. Protruding 3D Physical Artifacts (Tabs sticking out from beneath pages)
  const tabDefs: Array<{
    id: 'hello' | 'mv3' | 'chennai' | 'admit';
    owningSpread: number;
    w: number;
    h: number;
    xRight: number;
    z: number;
    rotY: number;
  }> = [
    { id: 'chennai', owningSpread: 5, w: 1.45, h: 1.15, xRight: 2.95, z: -2.65, rotY: 0.05 },
    { id: 'mv3', owningSpread: 4, w: 1.05, h: 0.9, xRight: 4.18, z: -0.95, rotY: -0.09 },
    { id: 'hello', owningSpread: 1, w: 1.25, h: 1.0, xRight: 4.15, z: 1.55, rotY: 0.14 },
    { id: 'admit', owningSpread: 6, w: 1.65, h: 0.85, xRight: 2.95, z: 2.68, rotY: -0.02 },
  ];

  const tabs: ProtrudingTab3D[] = tabDefs.map((td) => {
    const tGeo = new THREE.BoxGeometry(td.w, 0.016, td.h);
    const tTex = createTabTexture(td.id, maxAnisotropy);
    const tMat = new THREE.MeshStandardMaterial({
      map: tTex,
      roughness: 0.65,
      metalness: 0.05,
    });
    const m = new THREE.Mesh(tGeo, tMat);
    m.position.set(td.xRight, paperTopY + 0.06, td.z);
    m.rotation.y = td.rotY;
    m.castShadow = true;
    m.receiveShadow = true;
    m.userData = { tabId: td.id, spread: td.owningSpread };
    bookGroup.add(m);
    disposables.push(tGeo, tTex, tMat);

    return {
      id: td.id,
      owningSpread: td.owningSpread,
      sideWhenVisible: 'right',
      mesh: m,
    };
  });

  // 7. Hinged Front Cover Pivot (Rotates smoothly around x = 0 spine with leather cover + foil art + inside lining)
  const frontCoverPivot = new THREE.Group();
  frontCoverPivot.position.set(0, paperTopY + 0.165, 0);
  bookGroup.add(frontCoverPivot);

  const coverBoardMesh = new THREE.Mesh(boardGeo, leatherRimMat);
  coverBoardMesh.position.set(0, BOOK_DIMS.COVER_THICK, 0);
  coverBoardMesh.castShadow = true;
  coverBoardMesh.receiveShadow = true;
  frontCoverPivot.add(coverBoardMesh);

  // Outer Leather Foil Face (sits flush on top of Front Cover Board)
  const coverFaceGeo = new THREE.PlaneGeometry(BOOK_DIMS.COVER_W - 0.1, BOOK_DIMS.COVER_H - 0.1);
  coverFaceGeo.rotateX(-Math.PI / 2);
  coverFaceGeo.translate((BOOK_DIMS.COVER_W - 0.1) / 2 + 0.05, 0, 0);
  const frontCoverFrontMat = new THREE.MeshPhysicalMaterial({
    map: frontCoverMap,
    normalMap: leatherMaps.normalMap,
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughnessMap: leatherMaps.roughnessMap,
    roughness: 0.48,
    metalness: 0.18,
    clearcoat: 0.28,
    clearcoatRoughness: 0.35,
  });
  const frontCoverFaceMesh = new THREE.Mesh(coverFaceGeo, frontCoverFrontMat);
  frontCoverFaceMesh.position.y = BOOK_DIMS.COVER_THICK + 0.02;
  frontCoverFaceMesh.castShadow = true;
  frontCoverFaceMesh.receiveShadow = true;
  frontCoverPivot.add(frontCoverFaceMesh);

  // Inside Cover Face (visible as Front Cover swings open +PI around Z to reveal Left Page)
  const insideCoverGeo = new THREE.PlaneGeometry(BOOK_DIMS.PAGE_W, BOOK_DIMS.PAGE_H);
  insideCoverGeo.rotateX(-Math.PI / 2);
  insideCoverGeo.rotateZ(Math.PI);
  insideCoverGeo.translate(BOOK_DIMS.PAGE_W / 2 + 0.02, 0, 0);
  const frontCoverInsideMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    normalMap: paperMaps.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughnessMap: paperMaps.roughnessMap,
    roughness: 0.82,
    metalness: 0.02,
  });
  const insideCoverFaceMesh = new THREE.Mesh(insideCoverGeo, frontCoverInsideMat);
  insideCoverFaceMesh.position.y = -0.018;
  insideCoverFaceMesh.receiveShadow = true;
  frontCoverPivot.add(insideCoverFaceMesh);
  disposables.push(coverFaceGeo, insideCoverGeo, frontCoverFrontMat, frontCoverInsideMat);

  // Back Cover underside face (shown when flipped onto closed back cover view)
  const backCoverArtMat = new THREE.MeshStandardMaterial({
    map: backCoverMap,
    normalMap: leatherMaps.normalMap,
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughnessMap: leatherMaps.roughnessMap,
    roughness: 0.56,
  });
  const backCoverArtMesh = new THREE.Mesh(coverFaceGeo, backCoverArtMat);
  backCoverArtMesh.rotation.z = Math.PI;
  backCoverArtMesh.position.set(BOOK_DIMS.COVER_W, -BOOK_DIMS.COVER_THICK - 0.02, 0);
  backCoverMesh.add(backCoverArtMesh);
  disposables.push(backCoverArtMat);

  // 8. 3D Vertex-Shader Curved Interior Page Turn Leaf (front & back face)
  const turningLeafUniforms: PageCurlUniforms = {
    uProgress: { value: 0 },
    uCurlAmount: { value: 1 },
    uSpineWidth: { value: BOOK_DIMS.PAGE_W },
  };
  const turningLeafGeo = createSubdividedCurvedPageGeo(BOOK_DIMS.PAGE_W, BOOK_DIMS.PAGE_H, false);
  const turningLeafBackGeo = createSubdividedCurvedPageGeo(BOOK_DIMS.PAGE_W, BOOK_DIMS.PAGE_H, true);

  const turningLeafFrontMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    normalMap: paperMaps.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughnessMap: paperMaps.roughnessMap,
    roughness: 0.82,
    metalness: 0.02,
    side: THREE.FrontSide,
  });
  applyPageCurlShader(turningLeafFrontMat, turningLeafUniforms, false);

  const turningLeafBackMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    normalMap: paperMaps.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughnessMap: paperMaps.roughnessMap,
    roughness: 0.82,
    metalness: 0.02,
    side: THREE.BackSide,
  });
  applyPageCurlShader(turningLeafBackMat, turningLeafUniforms, true);

  const turningLeafMesh = new THREE.Mesh(turningLeafGeo, turningLeafFrontMat);
  turningLeafMesh.position.set(0, paperTopY + 0.135, 0);
  turningLeafMesh.castShadow = true;
  turningLeafMesh.receiveShadow = true;
  turningLeafMesh.visible = false;
  bookGroup.add(turningLeafMesh);

  const turningLeafBackMesh = new THREE.Mesh(turningLeafBackGeo, turningLeafBackMat);
  turningLeafBackMesh.position.set(0, paperTopY + 0.135, 0);
  turningLeafBackMesh.castShadow = true;
  turningLeafBackMesh.receiveShadow = true;
  turningLeafBackMesh.visible = false;
  bookGroup.add(turningLeafBackMesh);
  disposables.push(turningLeafGeo, turningLeafBackGeo, turningLeafFrontMat, turningLeafBackMat);

  // 9. Spread 2 Unfolding "THE WALL" 3D Curved Cardstock Flap
  const wallFlapGroup = new THREE.Group();
  wallFlapGroup.position.set(BOOK_DIMS.PAGE_W + 0.02, paperTopY + 0.138, 0);
  wallFlapGroup.visible = false;
  bookGroup.add(wallFlapGroup);

  const wallFlapUniforms: PageCurlUniforms = {
    uProgress: { value: 0 },
    uCurlAmount: { value: 0.82 },
    uSpineWidth: { value: BOOK_DIMS.PAGE_W },
  };
  const wallFlapGeo = createSubdividedCurvedPageGeo(BOOK_DIMS.PAGE_W, BOOK_DIMS.PAGE_H, true);
  wallFlapGeo.scale(-1, 1, 1);
  const wallFlapBackGeo = createSubdividedCurvedPageGeo(BOOK_DIMS.PAGE_W, BOOK_DIMS.PAGE_H, false);
  wallFlapBackGeo.scale(-1, 1, 1);

  const wallFlapFrontMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    normalMap: paperMaps.normalMap,
    roughnessMap: paperMaps.roughnessMap,
    roughness: 0.8,
    metalness: 0.02,
    side: THREE.FrontSide,
  });
  wallFlapFrontMat.onBeforeCompile = (shader) => {
    shader.uniforms.uProgress = wallFlapUniforms.uProgress;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uProgress;
        vec3 wallCurl(vec3 p) {
          float s = clamp(abs(p.x) / ${BOOK_DIMS.PAGE_W.toFixed(2)}, 0.0, 1.0);
          float localT = smoothstep(0.0, 1.0, clamp((uProgress - s * 0.15) / 0.85, 0.0, 1.0));
          float theta = localT * 3.14159265;
          float r = abs(p.x);
          float lift = sin(localT * 3.14159265) * sin(s * 2.6) * 0.34;
          return vec3(-cos(theta) * r, p.y + sin(theta) * r * 0.94 + lift, p.z);
        }`
      )
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed = wallCurl(position);');
  };
  wallFlapFrontMat.customProgramCacheKey = () => 'wall_flap_front_curl';

  const wallFlapBackMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    normalMap: paperMaps.normalMap,
    roughnessMap: paperMaps.roughnessMap,
    roughness: 0.82,
    metalness: 0.02,
    side: THREE.BackSide,
  });
  wallFlapBackMat.onBeforeCompile = wallFlapFrontMat.onBeforeCompile;
  wallFlapBackMat.customProgramCacheKey = () => 'wall_flap_back_curl';

  const wallFlapFrontMesh = new THREE.Mesh(wallFlapGeo, wallFlapFrontMat);
  wallFlapFrontMesh.castShadow = true;
  wallFlapFrontMesh.receiveShadow = true;
  const wallFlapBackMesh = new THREE.Mesh(wallFlapBackGeo, wallFlapBackMat);
  wallFlapBackMesh.castShadow = true;
  wallFlapBackMesh.receiveShadow = true;
  wallFlapGroup.add(wallFlapFrontMesh, wallFlapBackMesh);
  disposables.push(wallFlapGeo, wallFlapBackGeo, wallFlapFrontMat, wallFlapBackMat);

  // 10. Separate "What Will You Build Next?" Physical Closing Gift Card beside closed book in 'back' view
  const closingCardGroup = new THREE.Group();
  closingCardGroup.position.set(2.35, 0.08, 0);
  closingCardGroup.visible = false;
  root.add(closingCardGroup);

  const cardBaseGeo = new THREE.BoxGeometry(BOOK_DIMS.PAGE_W * 0.96, 0.036, BOOK_DIMS.PAGE_H * 0.96);
  const cardBaseMat = new THREE.MeshStandardMaterial({
    color: 0xd9d6cc,
    roughness: 0.85,
  });
  const cardBaseMesh = new THREE.Mesh(cardBaseGeo, cardBaseMat);
  cardBaseMesh.castShadow = true;
  cardBaseMesh.receiveShadow = true;
  closingCardGroup.add(cardBaseMesh);

  const cardTopGeo = new THREE.PlaneGeometry(BOOK_DIMS.PAGE_W * 0.96, BOOK_DIMS.PAGE_H * 0.96);
  cardTopGeo.rotateX(-Math.PI / 2);
  const closingCardMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    normalMap: paperMaps.normalMap,
    roughnessMap: paperMaps.roughnessMap,
    roughness: 0.78,
    metalness: 0.02,
  });
  const closingCardMesh = new THREE.Mesh(cardTopGeo, closingCardMat);
  closingCardMesh.position.y = 0.02;
  closingCardMesh.receiveShadow = true;
  closingCardGroup.add(closingCardMesh);
  disposables.push(cardBaseGeo, cardBaseMat, cardTopGeo, closingCardMat);

  // Corner Markers for exact homography CSS matrix3d SVG projection
  const markers = {
    coverFront: makeCornerMarkers(
      frontCoverPivot,
      0.08,
      BOOK_DIMS.COVER_W - 0.04,
      -BOOK_DIMS.COVER_H / 2 + 0.06,
      BOOK_DIMS.COVER_H / 2 - 0.06,
      BOOK_DIMS.COVER_THICK + 0.024
    ),
    // Bottom of backCoverMesh: when bookGroup rotates PI around Z, local +X becomes -X (right->left)!
    // So tl in world space corresponds to local x1 (outer edge -> screen left) and tr to x0 (spine -> screen right).
    backCover: makeCornerMarkers(
      backCoverMesh,
      BOOK_DIMS.COVER_W - 0.06,
      0.06,
      -BOOK_DIMS.COVER_H / 2 + 0.06,
      BOOK_DIMS.COVER_H / 2 - 0.06,
      -BOOK_DIMS.COVER_THICK - 0.024
    ),
    leftPage: makeCornerMarkers(
      leftStackGroup,
      -BOOK_DIMS.PAGE_W - 0.02,
      -0.02,
      -BOOK_DIMS.PAGE_H / 2,
      BOOK_DIMS.PAGE_H / 2,
      0.115
    ),
    rightPage: makeCornerMarkers(
      rightStackGroup,
      0.02,
      BOOK_DIMS.PAGE_W + 0.02,
      -BOOK_DIMS.PAGE_H / 2,
      BOOK_DIMS.PAGE_H / 2,
      0.13
    ),
    wallRight: makeCornerMarkers(
      rightStackGroup,
      BOOK_DIMS.PAGE_W + 0.04,
      BOOK_DIMS.PAGE_W * 2 + 0.04,
      -BOOK_DIMS.PAGE_H / 2,
      BOOK_DIMS.PAGE_H / 2,
      0.132
    ),
    closingCard: makeCornerMarkers(
      closingCardGroup,
      -(BOOK_DIMS.PAGE_W * 0.96) / 2,
      (BOOK_DIMS.PAGE_W * 0.96) / 2,
      -(BOOK_DIMS.PAGE_H * 0.96) / 2,
      (BOOK_DIMS.PAGE_H * 0.96) / 2,
      0.025
    ),
  };

  return {
    root,
    bookGroup,
    deskMesh,
    backCoverMesh,
    spineGroup,
    frontCoverPivot,
    frontCoverFrontMat,
    frontCoverInsideMat,
    leftStackGroup,
    rightStackGroup,
    leftPageSurface,
    rightPageSurface,
    leftPageMat,
    rightPageMat,
    leftPageBlockSide,
    rightPageBlockSide,
    staplesGroup,
    turningLeafMesh,
    turningLeafBackMesh,
    turningLeafFrontMat,
    turningLeafBackMat,
    turningLeafUniforms,
    wallFlapGroup,
    wallFlapFrontMesh,
    wallFlapBackMesh,
    wallFlapUniforms,
    wallFlapFrontMat,
    wallFlapBackMat,
    closingCardGroup,
    closingCardMesh,
    closingCardMat,
    backCoverArtMesh,
    backCoverArtMat,
    frontCoverFaceMesh,
    tabs,
    markers,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
