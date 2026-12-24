import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { BookProtrudingProps, WINDOW_LIGHT_GLSL } from './bookProps';
import type { PageMode } from './layout';
import {
  PAGE_BLEED_BOTTOM,
  PAGE_BLEED_OUTER,
  PAGE_BLEED_TOP,
} from './pageBleed';

const FOV = 32;
const SEGMENTS = 28;
const TILT_UPRIGHT = 90;
const TILT_MAX = 160;
const CURL = 0.16;

const COVER_THICKNESS = 0.032;
const COVER_OVERHANG_X = 0.018;
const COVER_OVERHANG_Y = 0.020;
const STACK_THICKNESS = 0.024;
const OPEN_STACK_THICKNESS = 0.012;
const COVER_CORNER_R = 0.044;
const PAGE_CORNER_R = 0.030;
const CLOSED_HEIGHT_RATIO = 2 / (1 + Math.sqrt(5)); // 0.6180339887498949 (1 / phi)
const OPEN_HEIGHT_RATIO = 0.8;

const _projVec = new THREE.Vector3();

const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

export function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export function isWebglSupported(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

interface CoverHoloUniform {
  value: THREE.Vector3;
}

const WindowShaftShader = {
  uniforms: {
    tDiffuse: { value: null },
  },
  vertexShader: [
    'varying vec2 vUv;',
    'void main() {',
    '  vUv = uv;',
    '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
    '}',
  ].join('\n'),
  fragmentShader: [
    'uniform sampler2D tDiffuse;',
    'varying vec2 vUv;',
    'void main() {',
    '  vec4 base = texture2D(tDiffuse, vUv);',
    '  // Whisper-subtle atmospheric daylight warmth entering from far upper-right edge',
    '  vec2 dUv = vUv - vec2(1.04, 0.76);',
    '  float along = dot(dUv, vec2(-0.906, -0.423));',
    '  float across = dot(dUv, vec2(-0.423, 0.906));',
    '  float entry = exp(-max(0.0, along) * 4.2) * smoothstep(-0.05, 0.10, along + 0.10);',
    '  float band = 1.0 - smoothstep(0.14, 0.72, abs(across));',
    '  base.rgb += vec3(1.0, 0.94, 0.85) * entry * band * 0.018;',
    '  gl_FragColor = base;',
    '}',
  ].join('\n'),
};

const CrtVignetteShader = {
  uniforms: {
    tDiffuse: { value: null },
    uResolution: { value: new THREE.Vector2(1280, 720) },
  },
  vertexShader: [
    'varying vec2 vUv;',
    'void main() {',
    '  vUv = uv;',
    '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
    '}',
  ].join('\n'),
  fragmentShader: [
    'uniform sampler2D tDiffuse;',
    'uniform vec2 uResolution;',
    'varying vec2 vUv;',
    'vec2 crtCurve(vec2 uv) {',
    '  vec2 c = uv * 2.0 - 1.0;',
    '  vec2 offset = abs(c.yx) / vec2(8.5, 7.5);',
    '  c += c * offset * offset * 0.42;',
    '  return c * 0.5 + 0.5;',
    '}',
    'float crtHash(vec2 p) {',
    '  p = fract(p * vec2(234.34, 435.345));',
    '  p += dot(p, p + 34.23);',
    '  return fract(p.x * p.y);',
    '}',
    'void main() {',
    '  vec2 uv = crtCurve(vUv);',
    '  vec2 clampedUv = clamp(uv, 0.001, 0.999);',
    '  // Radial edge factor (0 at center, 1 at corners)',
    '  vec2 centered = (vUv - 0.5) * 2.0;',
    '  float edgeDist = length(centered);',
    '  float edgeFactor = smoothstep(0.32, 1.414, edgeDist);',
    '  // Subtle edge-weighted horizontal chromatic aberration',
    '  float ca = (0.45 + edgeFactor * 1.1) / max(1.0, uResolution.x);',
    '  float r = texture2D(tDiffuse, clamp(vec2(clampedUv.x + ca, clampedUv.y), 0.001, 0.999)).r;',
    '  float g = texture2D(tDiffuse, clampedUv).g;',
    '  float b = texture2D(tDiffuse, clamp(vec2(clampedUv.x - ca, clampedUv.y), 0.001, 0.999)).b;',
    '  vec3 col = vec3(r, g, b);',
    '  // Fine horizontal CRT scanlines (subtle enough to keep book text crisp)',
    '  float scan = 0.5 + 0.5 * sin(uv.y * uResolution.y * 1.5707963);',
    '  col *= 1.0 - (1.0 - scan) * 0.068;',
    '  // Delicate RGB phosphor aperture-grille triad',
    '  float triad = mod(floor(gl_FragCoord.x), 3.0);',
    '  vec3 mask = triad < 1.0',
    '    ? vec3(1.028, 0.986, 0.986)',
    '    : (triad < 2.0 ? vec3(0.986, 1.028, 0.986) : vec3(0.986, 0.986, 1.028));',
    '  col *= mask;',
    '  // Faint phosphor micro-grain',
    '  col += (crtHash(gl_FragCoord.xy) - 0.5) * 0.012;',
    '  // Exact 25% corner vignette',
    '  col *= 1.0 - edgeFactor * 0.25;',
    '  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);',
    '}',
  ].join('\n'),
};

function pageMaterial(
  back: boolean,
  isCover = false,
  holoUniform?: CoverHoloUniform
): THREE.MeshBasicMaterial {
  const material = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    side: back ? THREE.BackSide : THREE.FrontSide,
    transparent: false,
  });
  material.userData.shade = { value: 0 };
  material.userData.isCover = { value: isCover ? 1 : 0 };
  material.userData.isFrontCover = { value: 0 };
  material.userData.holo = holoUniform || { value: new THREE.Vector3(0.5, 0.5, 0.25) };
  material.userData.round = { value: new THREE.Vector4(0, 0, 0.72, 0) };
  material.userData.hasBleed = { value: 0 };
  material.userData.bleedSide = { value: 1 };
  material.userData.paperUvRect = { value: new THREE.Vector4(0, 0, 1, 1) };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uShade = material.userData.shade;
    shader.uniforms.uIsCover = material.userData.isCover;
    shader.uniforms.uIsFrontCover = material.userData.isFrontCover;
    shader.uniforms.uHolo = material.userData.holo;
    shader.uniforms.uRound = material.userData.round;
    shader.uniforms.uHasBleed = material.userData.hasBleed;
    shader.uniforms.uBleedSide = material.userData.bleedSide;
    shader.uniforms.uPaperUvRect = material.userData.paperUvRect;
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
          'uniform float uShade;',
          'uniform float uIsCover;',
          'uniform float uIsFrontCover;',
          'uniform vec3 uHolo;',
          'uniform vec4 uRound;',
          'uniform float uHasBleed;',
          'uniform float uBleedSide;',
          'uniform vec4 uPaperUvRect;',
          'varying vec2 vBookWorldPos;',
          'float zayaHash(vec2 p) {',
          '  p = fract(p * vec2(123.34, 456.21));',
          '  p += dot(p, p + 45.32);',
          '  return fract(p.x * p.y);',
          '}',
          'float zayaNoise(vec2 p) {',
          '  vec2 i = floor(p);',
          '  vec2 f = fract(p);',
          '  vec2 u = f * f * (3.0 - 2.0 * f);',
          '  return mix(',
          '    mix(zayaHash(i), zayaHash(i + vec2(1.0, 0.0)), u.x),',
          '    mix(zayaHash(i + vec2(0.0, 1.0)), zayaHash(i + vec2(1.0, 1.0)), u.x),',
          '    u.y',
          '  );',
          '}',
          WINDOW_LIGHT_GLSL,
          'void main() {',
        ].join('\n')
      )
      .replace(
        '#include <map_fragment>',
        [
          '#include <map_fragment>',
          '#ifdef USE_MAP',
          '  if (uHasBleed > 0.5 && diffuseColor.a < 0.08) discard;',
          '  vec2 pUv = uHasBleed > 0.5',
          '    ? clamp((vMapUv - uPaperUvRect.xy) / max(uPaperUvRect.zw, vec2(0.001)), 0.0, 1.0)',
          '    : vMapUv;',
          '  if (uRound.w > 0.5) {',
          '    float pw = uRound.z;',
          '    vec2 pos = vec2(vMapUv.x * pw, vMapUv.y);',
          '    float rL = uRound.x;',
          '    float rR = uRound.y;',
          '    if (rL > 0.0 && pos.x < rL) {',
          '      if (pos.y < rL && length(pos - vec2(rL, rL)) > rL) discard;',
          '      if (pos.y > 1.0 - rL && length(pos - vec2(rL, 1.0 - rL)) > rL) discard;',
          '    }',
          '    if (rR > 0.0 && pos.x > pw - rR) {',
          '      if (pos.y < rR && length(pos - vec2(pw - rR, rR)) > rR) discard;',
          '      if (pos.y > 1.0 - rR && length(pos - vec2(pw - rR, 1.0 - rR)) > rR) discard;',
          '    }',
          '  }',
          '  float spineDist = (uHasBleed > 0.5 && uBleedSide < 0.0) ? (1.0 - pUv.x) : pUv.x;',
          '  float curlShade = uShade * (1.0 - smoothstep(0.0, 0.85, spineDist));',
          '  vec2 winField = zayaWindowLight(vBookWorldPos);',
          '  float winLight = winField.x;',
          '  float winSoft = winField.y;',
          '  float sssWrap = max(0.0, winSoft - winLight * 0.68);',
          '  if (uIsCover > 0.5) {',
          '    // Interactive studio leather sheen + angled right-window blind light & subtle aniline SSS',
          '    float minC = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b));',
          '    float leatherMask = 1.0 - smoothstep(0.20, 0.42, minC);',
          '    float lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));',
          '    float crown = smoothstep(0.065, 0.18, lum);',
          '    float microGrain = (zayaNoise(vMapUv * vec2(180.0, 240.0)) - 0.5) * 0.025;',
          '    vec2 lightSpot = vec2(0.22 + (uHolo.x - 0.5) * 0.36, 0.80 + (uHolo.y - 0.5) * 0.36);',
          '    float nearLight = 1.0 - smoothstep(0.10, 0.95, length((vMapUv - lightSpot) * vec2(0.95, 0.85)));',
          '    float sheen = pow(nearLight, 1.8) * crown * leatherMask;',
          '    diffuseColor.rgb *= 1.0 + microGrain * leatherMask;',
          '    diffuseColor.rgb += vec3(0.052, 0.078, 0.132) * sheen;',
          '    diffuseColor.rgb += vec3(0.036, 0.046, 0.072) * winLight * (0.30 + 0.70 * crown) * leatherMask;',
          '    diffuseColor.rgb += vec3(0.018, 0.034, 0.082) * sssWrap * (1.0 - crown * 0.5) * leatherMask;',
          '    if (uIsFrontCover > 0.5) {',
          '      // Subtle iridescent holographic foil effect + gentle bloom catch on metallic front logo & title',
          '      float minCh = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b));',
          '      float foilMask = smoothstep(0.24, 0.48, minCh);',
          '      float logoZone = smoothstep(0.22, 0.33, vMapUv.x) * (1.0 - smoothstep(0.71, 0.82, vMapUv.x))',
          '                     * smoothstep(0.26, 0.37, vMapUv.y) * (1.0 - smoothstep(0.64, 0.74, vMapUv.y));',
          '      float holoStrength = mix(0.18, 0.56, logoZone) * foilMask;',
          '      float phase = dot(vMapUv - 0.5, vec2(3.8, -2.6)) + uHolo.z * 2.1 + (uHolo.x - 0.5) * 1.9 + (uHolo.y - 0.5) * 1.4;',
          '      vec3 prism = 0.5 + 0.5 * cos(6.28318 * (phase + vec3(0.0, 0.33, 0.67)));',
          '      vec3 subtleHolo = mix(vec3(0.82, 0.90, 1.0), prism, 0.68);',
          '      float sweep = exp(-pow(((vMapUv.x * 0.75 - vMapUv.y * 0.55) - (uHolo.x - 0.5) * 0.65 - 0.12) * 5.2, 2.0));',
          '      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.68 + subtleHolo * 0.62, holoStrength);',
          '      diffuseColor.rgb += subtleHolo * foilMask * (sweep * (0.20 + 0.24 * logoZone) + winLight * 0.24);',
          '    }',
          '    diffuseColor.rgb *= 1.0 - curlShade;',
          '  } else {',
          '    // High-roughness diffused cotton paper reflection + angled window blinds + warm subsurface scattering (SSS)',
          '    vec2 pp = vMapUv * vec2(320.0, 440.0);',
          '    float h0 = zayaNoise(pp) * 0.55 + zayaNoise(pp * 2.7 + 11.3) * 0.30 + zayaNoise(pp * 6.4 + 3.7) * 0.15;',
          '    float hx = zayaNoise(pp + vec2(0.65, 0.0)) * 0.55 + zayaNoise((pp + vec2(0.65, 0.0)) * 2.7 + 11.3) * 0.30;',
          '    float hy = zayaNoise(pp + vec2(0.0, 0.65)) * 0.55 + zayaNoise((pp + vec2(0.0, 0.65)) * 2.7 + 11.3) * 0.30;',
          '    float relief = (h0 - hx) * 0.35 + (h0 - hy) * 0.35;',
          '    float laidRib = sin(vMapUv.y * 520.0) * 0.005 + sin(vMapUv.x * 68.0) * 0.003;',
          '    float tooth = (h0 - 0.5) * 0.034;',
          '    float lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));',
          '    float paperWeight = mix(0.15, 1.0, smoothstep(0.18, 0.72, lum));',
          '    float paperMod = 1.0 + (tooth + laidRib + relief * 0.03) * paperWeight;',
          '    // High-roughness (0.92) Oren-Nayar diffused bounce evens out glare across the sheet',
          '    float roughDiff = 0.90 + 0.06 * (1.0 - abs(pUv.x - 0.5) * 0.4);',
          '    vec3 shadeTint = vec3(0.835, 0.845, 0.868);',
          '    vec3 sunTint = vec3(0.96, 0.942, 0.905);',
          '    vec3 windowGrade = mix(shadeTint, sunTint, winLight);',
          '    float edgeDist = min(min(pUv.x, 1.0 - pUv.x), min(pUv.y, 1.0 - pUv.y));',
          '    float rimSSS = (1.0 - smoothstep(0.0, 0.045, edgeDist)) * (0.25 + 0.75 * winSoft);',
          '    float sssIntensity = (sssWrap * 0.065 + rimSSS * 0.025 + uShade * 0.048) * paperWeight;',
          '    diffuseColor.rgb *= clamp(paperMod, 0.93, 1.03) * roughDiff * windowGrade * (1.0 - curlShade);',
          '    diffuseColor.rgb += vec3(1.0, 0.87, 0.70) * sssIntensity;',
          '  }',
          '#endif',
        ].join('\n')
      );
  };
  return material;
}

function createRoundedRectShape(
  w: number,
  h: number,
  rLeft: number,
  rRight: number
): THREE.Shape {
  const hw = w / 2;
  const hh = h / 2;
  const maxR = Math.min(hw * 0.95, hh * 0.95);
  const rl = Math.max(0, Math.min(rLeft, maxR));
  const rr = Math.max(0, Math.min(rRight, maxR));

  const shape = new THREE.Shape();
  shape.moveTo(-hw + rl, -hh);
  shape.lineTo(hw - rr, -hh);
  if (rr > 0) shape.absarc(hw - rr, -hh + rr, rr, -Math.PI / 2, 0, false);
  shape.lineTo(hw, hh - rr);
  if (rr > 0) shape.absarc(hw - rr, hh - rr, rr, 0, Math.PI / 2, false);
  shape.lineTo(-hw + rl, hh);
  if (rl > 0) shape.absarc(-hw + rl, hh - rl, rl, Math.PI / 2, Math.PI, false);
  shape.lineTo(-hw, -hh + rl);
  if (rl > 0) shape.absarc(-hw + rl, -hh + rl, rl, Math.PI, (Math.PI * 3) / 2, false);
  shape.closePath();
  return shape;
}

function createRoundedPageGeometry(
  w: number,
  h: number,
  rLeft: number,
  rRight: number
): THREE.ShapeGeometry {
  const shape = createRoundedRectShape(w, h, rLeft, rRight);
  const geo = new THREE.ShapeGeometry(shape, 12);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const invW = w ? 1 / w : 1;
  const invH = h ? 1 / h : 1;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) + w / 2) * invW, (pos.getY(i) + h / 2) * invH);
  }
  uv.needsUpdate = true;
  return geo;
}

function createRoundedSlabGeometry(
  w: number,
  h: number,
  depth: number,
  rLeft: number,
  rRight: number
): THREE.ExtrudeGeometry {
  const shape = createRoundedRectShape(w, h, rLeft, rRight);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    curveSegments: 12,
  });
  // Normalize side-wall UVs across Z depth so paper-edge lines wrap seamlessly around rounded corners
  const sideGroup = geo.groups[1];
  if (sideGroup && depth > 0) {
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    const end = sideGroup.start + sideGroup.count;
    const invD = 1 / depth;
    for (let i = sideGroup.start; i < end; i++) {
      uv.setY(i, pos.getZ(i) * invD);
    }
    uv.needsUpdate = true;
  }
  geo.translate(0, 0, -depth / 2);
  return geo;
}

function createPageEdgeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ebe5d6';
  ctx.fillRect(0, 0, 16, 64);
  for (let y = 1; y < 64; y += 3) {
    ctx.fillStyle = y % 6 === 1 ? 'rgba(90, 82, 70, 0.28)' : 'rgba(255, 252, 245, 0.5)';
    ctx.fillRect(0, y, 16, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createDraftingMatMesh(): THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
  const geo = new THREE.PlaneGeometry(160, 160, 1, 1);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uBookShadow: { value: new THREE.Vector4(0, 0.37, 0.52, 0.044) },
      uLinearOutput: { value: 1 },
    },
    vertexShader: [
      'varying vec2 vMatPos;',
      'void main() {',
      '  vMatPos = position.xy;',
      '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
      '}',
    ].join('\n'),
    fragmentShader: [
      'uniform vec4 uBookShadow;',
      'uniform float uLinearOutput;',
      'varying vec2 vMatPos;',
      'float matHash(vec2 p) {',
      '  p = fract(p * vec2(127.1, 311.7));',
      '  p += dot(p, p + 34.23);',
      '  return fract(p.x * p.y);',
      '}',
      'float matNoise(vec2 p) {',
      '  vec2 i = floor(p);',
      '  vec2 f = fract(p);',
      '  vec2 u = f * f * (3.0 - 2.0 * f);',
      '  return mix(',
      '    mix(matHash(i), matHash(i + vec2(1.0, 0.0)), u.x),',
      '    mix(matHash(i + vec2(0.0, 1.0)), matHash(i + vec2(1.0, 1.0)), u.x),',
      '    u.y',
      '  );',
      '}',
      'float gridFactor(vec2 coord, float spacing, float pxWidth) {',
      '  vec2 q = coord / spacing;',
      '  vec2 grid = abs(fract(q - 0.5) - 0.5) / max(fwidth(q), vec2(0.0005));',
      '  float d = min(grid.x, grid.y);',
      '  return 1.0 - smoothstep(pxWidth * 0.5, pxWidth * 0.5 + 1.0, d);',
      '}',
      'float sdRoundedBox(vec2 p, vec2 b, float r) {',
      '  vec2 q = abs(p) - b + r;',
      '  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;',
      '}',
      WINDOW_LIGHT_GLSL,
      'void main() {',
      '  vec2 p = vMatPos;',
      '  // Rich studio blue self-healing drafting mat base extending seamlessly across wide intro angles',
      '  float radial = smoothstep(8.2, 0.35, length((p - vec2(-0.28, 0.22)) * vec2(0.72, 1.0)));',
      '  vec3 deepMat = vec3(0.056, 0.172, 0.305);',
      '  vec3 midMat = vec3(0.088, 0.255, 0.425);',
      '  vec3 litMat = vec3(0.115, 0.312, 0.498);',
      '  vec3 col = mix(deepMat, midMat, smoothstep(0.0, 0.55, radial));',
      '  col = mix(col, litMat, smoothstep(0.5, 1.0, radial) * 0.65);',
      '  // Angled window blinds & sunlit panes from the right side across the drafting mat',
      '  float win = zayaWindowLight(p).x;',
      '  col += vec3(0.068, 0.112, 0.155) * win;',
      '  col += vec3(0.036, 0.036, 0.028) * pow(win, 1.4);',
      '  // Rich matte PVC self-healing surface texture: multi-scale pebble grain + mottled wear + faint blade marks',
      '  float nMottle = matNoise(p * 4.5 + 3.1) * 0.6 + matNoise(p * 11.0 - 2.4) * 0.4;',
      '  float nCoarse = matNoise(p * 26.0 + 7.4);',
      '  float nPebbleA = matNoise(p * 95.0 + vec2(1.7, 9.2));',
      '  float nPebbleB = matNoise(p * 210.0 + vec2(5.3, 3.8));',
      '  float nMicro = matHash(floor(p * 420.0));',
      '  // Directional embossed bump highlight reacting to the right-side window light',
      '  float hL = matNoise((p + vec2(-0.0022, 0.0)) * 185.0);',
      '  float hR = matNoise((p + vec2(0.0022, 0.0)) * 185.0);',
      '  float hD = matNoise((p + vec2(0.0, -0.0022)) * 185.0);',
      '  float hU = matNoise((p + vec2(0.0, 0.0022)) * 185.0);',
      '  float pebbleRelief = ((hR - hL) * 0.85 + (hU - hD) * 0.52) * (0.55 + 0.85 * win);',
      '  // Delicate self-healing craft-knife score marks around the working area',
      '  float workMask = smoothstep(6.2, 0.4, length(p * vec2(0.70, 1.0)));',
      '  vec2 s1 = vec2(dot(p, vec2(0.94, 0.34)), dot(p, vec2(-0.34, 0.94)));',
      '  vec2 s2 = vec2(dot(p, vec2(0.56, -0.83)), dot(p, vec2(0.83, 0.56)));',
      '  vec2 s3 = vec2(dot(p, vec2(-0.22, 0.975)), dot(p, vec2(-0.975, -0.22)));',
      '  float sc1 = (1.0 - smoothstep(0.0005, 0.0019, abs(fract(s1.y * 5.2 + 0.31) - 0.5))) * smoothstep(0.62, 0.88, matNoise(vec2(s1.x * 3.8, floor(s1.y * 5.2))));',
      '  float sc2 = (1.0 - smoothstep(0.0005, 0.0017, abs(fract(s2.y * 4.4 + 0.67) - 0.5))) * smoothstep(0.66, 0.90, matNoise(vec2(s2.x * 3.2, floor(s2.y * 4.4) + 12.0)));',
      '  float sc3 = (1.0 - smoothstep(0.0004, 0.0015, abs(fract(s3.y * 6.0 + 0.14) - 0.5))) * smoothstep(0.70, 0.92, matNoise(vec2(s3.x * 4.6, floor(s3.y * 6.0) + 27.0)));',
      '  float scratches = clamp(sc1 + sc2 * 0.8 + sc3 * 0.65, 0.0, 1.0) * workMask;',
      '  float matWear = (nMottle - 0.5) * 0.036 + (nCoarse - 0.5) * 0.024;',
      '  float matGrain = (nPebbleA - 0.5) * 0.032 + (nPebbleB - 0.5) * 0.026 + (nMicro - 0.5) * 0.020;',
      '  col += matWear + matGrain + pebbleRelief * 0.060;',
      '  // Soft scuff sheen near scratches',
      '  col = mix(col, col + vec3(0.042, 0.072, 0.105) * (0.65 + 0.7 * win), scratches * 0.38);',
      '  // Fine 5-subdivision grid (0.05 units) and major grid (0.25 units)',
      '  float subGrid = gridFactor(p, 0.05, 0.85);',
      '  float midGrid = gridFactor(p, 0.125, 0.95);',
      '  float majorGrid = gridFactor(p, 0.25, 1.25);',
      '  float accentGrid = gridFactor(p, 1.0, 1.55);',
      '  vec3 lineTint = mix(vec3(0.78, 0.91, 1.0), vec3(0.95, 0.97, 0.95), win * 0.55);',
      '  // Subtle tick marks along major grid lines every 0.05 units',
      '  vec2 cellMod = abs(fract(p / 0.25 - 0.5) - 0.5) * 0.25;',
      '  vec2 subMod = abs(fract(p / 0.05 - 0.5) - 0.5) * 0.05;',
      '  float tickX = (1.0 - smoothstep(0.001, 0.0035, subMod.x)) * (1.0 - smoothstep(0.008, 0.015, cellMod.y));',
      '  float tickY = (1.0 - smoothstep(0.001, 0.0035, subMod.y)) * (1.0 - smoothstep(0.008, 0.015, cellMod.x));',
      '  float ticks = max(tickX, tickY);',
      '  // Crisp 45-degree dashed drafting angle guides',
      '  vec2 diagCoord = vec2(p.x + p.y, p.x - p.y) * 0.70710678;',
      '  vec2 dq = diagCoord / 0.70710678;',
      '  vec2 dGrid = abs(fract(dq - 0.5) - 0.5) / max(fwidth(dq), vec2(0.0005));',
      '  float diagLine = 1.0 - smoothstep(0.5, 1.45, min(dGrid.x, dGrid.y));',
      '  float dashA = step(0.42, fract(diagCoord.y * 16.0));',
      '  float dashB = step(0.42, fract(diagCoord.x * 16.0));',
      '  float diagDash = diagLine * (dGrid.x < dGrid.y ? dashA : dashB);',
      '  // Subtle crosshairs at 0.5-unit intersections',
      '  vec2 halfMod = abs(fract(p / 0.5 - 0.5) - 0.5) * 0.5;',
      '  float crossH = (1.0 - smoothstep(0.0015, 0.004, halfMod.y)) * (1.0 - smoothstep(0.018, 0.028, halfMod.x));',
      '  float crossV = (1.0 - smoothstep(0.0015, 0.004, halfMod.x)) * (1.0 - smoothstep(0.018, 0.028, halfMod.y));',
      '  float crossHair = max(crossH, crossV);',
      '  float gridFade = smoothstep(11.0, 0.4, length(p * vec2(0.70, 1.0)));',
      '  float lineAlpha = subGrid * 0.075 + midGrid * 0.065 + majorGrid * 0.24 + accentGrid * 0.14 + ticks * 0.16 + diagDash * 0.12 + crossHair * 0.22;',
      '  col = mix(col, lineTint, clamp(lineAlpha * (0.48 + 0.52 * gridFade) * (1.0 + win * 0.22), 0.0, 0.50));',
      '  // Soft studio ambient occlusion & angled lower-left cast shadow from the right-side window light',
      '  vec2 bookCenter = vec2(uBookShadow.x, 0.0);',
      '  vec2 bookHalf = vec2(uBookShadow.y, uBookShadow.z);',
      '  float bookR = uBookShadow.w;',
      '  float dContact = sdRoundedBox(p - bookCenter, bookHalf, bookR);',
      '  float dCast = sdRoundedBox(p - (bookCenter + vec2(-0.044, -0.026)), bookHalf + 0.004, bookR);',
      '  float contactAO = smoothstep(0.036, -0.010, dContact) * 0.54;',
      '  float castShadow = smoothstep(0.125, -0.016, dCast) * 0.46;',
      '  float totalShadow = 1.0 - (1.0 - contactAO) * (1.0 - castShadow);',
      '  col *= mix(1.0, 0.30, totalShadow);',
      '  if (uLinearOutput > 0.5) {',
      '    col = pow(max(col, vec3(0.0)), vec3(2.2));',
      '  }',
      '  gl_FragColor = vec4(col, 1.0);',
      '}',
    ].join('\n'),
  });
  return new THREE.Mesh(geo, mat);
}

export interface SpreadVisualOptions {
  single: boolean;
  shiftX: number;
  leftHard: boolean;
  rightHard: boolean;
  leftCoverFace: boolean;
  rightCoverFace: boolean;
  leftIsFrontCover: boolean;
  rightIsFrontCover: boolean;
  closedState: 'open' | 'front' | 'back';
  side: 1 | -1;
  progress?: number;
  openAmount?: number;
  visiblePages?: number[];
}

export interface TurnSpec {
  front: HTMLCanvasElement | null;
  back: HTMLCanvasElement | null;
  side: 1 | -1;
  hard: boolean;
  isCover: boolean;
  frontIsOuterCover: boolean;
  backIsOuterCover: boolean;
  frontIsFrontCover: boolean;
  backIsFrontCover: boolean;
  backwards: boolean;
  duration: number;
  shiftAt0: number;
  shiftAt1: number;
  openAt0: number;
  openAt1: number;
}

export interface RendererBookRef {
  pageMode: PageMode;
  options: {
    backgroundColor: string;
    paddingTop?: number;
    paddingBottom?: number;
    readback?: boolean;
  };
  emitTurnProgress?: (progress: number, turning: boolean, backwards: boolean) => void;
}

export class WebglRenderer {
  book: RendererBookRef;
  stage: HTMLElement;
  mode = 'webgl' as const;
  disposed = false;
  isSoftwareGl: boolean;
  renderer: THREE.WebGLRenderer;
  canvas: HTMLCanvasElement;
  scene: THREE.Scene;
  bookGroup: THREE.Group;
  camera: THREE.PerspectiveCamera;
  tiltDegrees: number;
  pageW = 0.72;
  pageH = 1;

  left: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  right: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;

  // Physical 3D hardcover casing & paper stack underneath static pages
  private draftingMatMesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private leftCoverBase: THREE.Mesh;
  private rightCoverBase: THREE.Mesh;
  private leftStackBlock: THREE.Mesh;
  private rightStackBlock: THREE.Mesh;
  private spineBridge: THREE.Mesh;
  private pageEdgeTex: THREE.CanvasTexture;
  private protrudingProps: BookProtrudingProps;

  // Sheet in flight (either curved paper meshes OR solid 3D thick cover board)
  sheetFront: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> | null = null;
  sheetBack: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> | null = null;
  hardBoardMesh: THREE.Mesh<THREE.BufferGeometry, THREE.Material[]> | null = null;
  private hardBoardSide: 1 | -1 = 1;
  private hardBoardZ0 = 0;
  private hardBoardZ1 = 0;

  spec: TurnSpec | null = null;
  frame = 0;
  pending = false;
  rafId = 0;
  zoom = { level: 1, x: 0, y: 0 };
  fit = { distance: 2, offset: 0, worldPerPixel: 1, spreadW: 1.44, spreadH: 1 };
  private openAmount = 0;
  maxAnisotropy: number;
  private holoUniform: CoverHoloUniform = { value: new THREE.Vector3(0.5, 0.5, 0.25) };
  private hasFrontCoverVisible = false;
  private cursorTilt = { x: 0, y: 0, targetX: 0, targetY: 0, rafId: 0 };
  private prefersReducedMotion = false;
  private composer: EffectComposer | null = null;
  private windowShaftPass: ShaderPass | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private outputPass: OutputPass | null = null;
  private crtPass: ShaderPass | null = null;
  private introRafId = 0;
  private introYaw = 0;
  private onContextLost: (e: Event) => void;
  private onContextRestored: () => void;
  private onPointerMoveStage: (e: PointerEvent) => void;
  private onPointerLeaveStage: () => void;

  constructor(book: RendererBookRef, stage: HTMLElement) {
    this.book = book;
    this.stage = stage;
    this.prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.isSoftwareGl = detectSoftwareWebGL();
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: !!book.options.readback,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    this.maxAnisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy() || 1);

    this.canvas = this.renderer.domElement;
    this.canvas.className = 'zn-canvas';
    this.stage.appendChild(this.canvas);

    this.onContextLost = (e: Event) => {
      e.preventDefault();
    };
    this.onContextRestored = () => {
      this.requestRender();
    };
    this.onPointerMoveStage = (e: PointerEvent) => {
      if (this.disposed) return;
      const rect = this.stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const ny = Math.max(0, Math.min(1, 1 - (e.clientY - rect.top) / rect.height));
      if (!this.prefersReducedMotion && e.pointerType !== 'touch') {
        this.cursorTilt.targetX = (nx - 0.5) * 2;
        this.cursorTilt.targetY = (ny - 0.5) * 2;
        this.scheduleCursorTilt();
      }
      if (this.hasFrontCoverVisible) {
        this.holoUniform.value.set(
          nx,
          ny,
          0.25 + (this.tiltDegrees - TILT_UPRIGHT) * 0.015 + (nx - 0.5) * 0.4
        );
        this.requestRender();
      }
    };
    this.onPointerLeaveStage = () => {
      if (this.disposed || this.prefersReducedMotion) return;
      this.cursorTilt.targetX = 0;
      this.cursorTilt.targetY = 0;
      this.scheduleCursorTilt();
    };
    this.canvas.addEventListener('webglcontextlost', this.onContextLost);
    this.canvas.addEventListener('webglcontextrestored', this.onContextRestored);
    this.stage.addEventListener('pointermove', this.onPointerMoveStage);
    this.stage.addEventListener('pointerleave', this.onPointerLeaveStage);

    this.scene = new THREE.Scene();
    this.draftingMatMesh = createDraftingMatMesh();
    this.draftingMatMesh.position.set(0, 0, -0.068);
    this.scene.add(this.draftingMatMesh);

    this.bookGroup = new THREE.Group();
    this.scene.add(this.bookGroup);

    this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 320);
    this.tiltDegrees = TILT_UPRIGHT;
    this.setBackground(book.options.backgroundColor);

    try {
      const initW = Math.max(1, stage.clientWidth || 800);
      const initH = Math.max(1, stage.clientHeight || 600);
      const composer = new EffectComposer(this.renderer);
      composer.setPixelRatio(this.renderer.getPixelRatio());
      composer.setSize(initW, initH);
      composer.addPass(new RenderPass(this.scene, this.camera));
      this.windowShaftPass = new ShaderPass(WindowShaftShader);
      composer.addPass(this.windowShaftPass);
      this.bloomPass = new UnrealBloomPass(new THREE.Vector2(initW, initH), 0.14, 0.42, 0.94);
      composer.addPass(this.bloomPass);
      this.outputPass = new OutputPass();
      composer.addPass(this.outputPass);
      this.crtPass = new ShaderPass(CrtVignetteShader);
      this.crtPass.uniforms.uResolution.value.set(initW, initH);
      composer.addPass(this.crtPass);
      this.composer = composer;
      this.draftingMatMesh.material.uniforms.uLinearOutput.value = 1;
    } catch {
      this.composer = null;
      this.draftingMatMesh.material.uniforms.uLinearOutput.value = 0;
    }

    this.pageEdgeTex = createPageEdgeTexture();

    this.left = this.makePage();
    this.right = this.makePage();

    const boardRimMats = () => [
      new THREE.MeshBasicMaterial({ color: 0x071026 }),
      new THREE.MeshBasicMaterial({ color: 0x364a82 }),
    ];

    this.leftCoverBase = new THREE.Mesh(new THREE.BoxGeometry(1, 1, COVER_THICKNESS), boardRimMats());
    this.rightCoverBase = new THREE.Mesh(new THREE.BoxGeometry(1, 1, COVER_THICKNESS), boardRimMats());

    const stackMats = () => [
      new THREE.MeshBasicMaterial({ color: 0xebe5d6 }),
      new THREE.MeshBasicMaterial({ map: this.pageEdgeTex, color: 0xf4eee0 }),
    ];
    this.leftStackBlock = new THREE.Mesh(new THREE.BoxGeometry(1, 1, STACK_THICKNESS), stackMats());
    this.rightStackBlock = new THREE.Mesh(new THREE.BoxGeometry(1, 1, STACK_THICKNESS), stackMats());

    this.spineBridge = new THREE.Mesh(
      new THREE.BoxGeometry(0.026, 1, COVER_THICKNESS),
      new THREE.MeshBasicMaterial({ color: 0x283868 })
    );

    this.leftCoverBase.visible = false;
    this.rightCoverBase.visible = false;
    this.leftStackBlock.visible = false;
    this.rightStackBlock.visible = false;
    this.spineBridge.visible = false;

    this.protrudingProps = new BookProtrudingProps(this.maxAnisotropy);

    this.bookGroup.add(
      this.leftCoverBase,
      this.rightCoverBase,
      this.leftStackBlock,
      this.rightStackBlock,
      this.spineBridge,
      this.protrudingProps.group
    );
  }

  private updateMatShadow(minX: number, maxX: number, halfH: number, radius: number): void {
    const cx = (minX + maxX) * 0.5;
    const hw = Math.max(0.08, (maxX - minX) * 0.5);
    this.draftingMatMesh.material.uniforms.uBookShadow.value.set(cx, hw, halfH, radius);
  }

  private makePage(): THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> {
    const geometry = new THREE.PlaneGeometry(1, 1, 1, 1);
    const mesh = new THREE.Mesh(geometry, pageMaterial(false, false, this.holoUniform));
    mesh.visible = false;
    this.bookGroup.add(mesh);
    return mesh;
  }

  setBackground(color: string): void {
    this.scene.background = new THREE.Color(color || '#0e2b4b');
    this.requestRender();
  }

  setPageAspect(aspect: number): void {
    this.pageH = 1;
    this.pageW = Math.max(0.2, Math.min(4, aspect || 0.72));
  }

  private makeTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.generateMipmaps = false;
    texture.minFilter = THREE.LinearFilter;
    texture.anisotropy = this.maxAnisotropy;
    return texture;
  }

  private place(
    mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>,
    canvas: HTMLCanvasElement | null,
    side: -1 | 0 | 1,
    zPos: number,
    isCoverFace: boolean,
    isFrontCover = false,
    isOversized = false
  ): void {
    if (!canvas) {
      mesh.visible = false;
      return;
    }
    const previous = mesh.material.map;
    mesh.material.map = this.makeTexture(canvas);
    mesh.material.userData.isCover.value = isCoverFace ? 1 : 0;
    mesh.material.userData.isFrontCover.value = isFrontCover ? 1 : 0;
    mesh.material.transparent = isOversized;
    mesh.material.depthWrite = true;
    mesh.material.needsUpdate = true;
    if (previous) previous.dispose();

    mesh.geometry.dispose();
    if (isOversized && side !== 0) {
      const fullW = this.pageW + PAGE_BLEED_OUTER;
      const fullH = this.pageH + PAGE_BLEED_TOP + PAGE_BLEED_BOTTOM;
      const bleedCenterY = (PAGE_BLEED_TOP - PAGE_BLEED_BOTTOM) * 0.5;
      mesh.geometry = new THREE.PlaneGeometry(fullW, fullH, 1, 1);
      mesh.position.set(side * (fullW / 2), bleedCenterY, zPos);
      mesh.renderOrder = 2;
      mesh.material.userData.hasBleed.value = 1;
      mesh.material.userData.bleedSide.value = side;
      mesh.material.userData.round.value.w = 0;
      mesh.material.userData.paperUvRect.value.set(
        side === -1 ? PAGE_BLEED_OUTER / fullW : 0,
        PAGE_BLEED_BOTTOM / fullH,
        this.pageW / fullW,
        this.pageH / fullH
      );
      mesh.userData.w = this.pageW;
      mesh.userData.h = this.pageH;
      mesh.userData.boxCenterX = side * (this.pageW / 2);
      mesh.userData.boxCenterY = 0;
    } else {
      const w = isCoverFace ? this.pageW + COVER_OVERHANG_X : this.pageW;
      const h = isCoverFace ? this.pageH + COVER_OVERHANG_Y * 2 : this.pageH;
      const cornerR = isCoverFace ? COVER_CORNER_R : PAGE_CORNER_R;
      const rLeft = side === 0 || side === -1 ? cornerR : 0;
      const rRight = side === 0 || side === 1 ? cornerR : 0;

      mesh.geometry = createRoundedPageGeometry(w, h, rLeft, rRight);
      const cx = side === 0 ? 0 : side * (w / 2);
      mesh.position.set(cx, 0, zPos);
      mesh.renderOrder = isCoverFace ? 2 : 1;
      mesh.material.userData.hasBleed.value = 0;
      mesh.material.userData.bleedSide.value = 1;
      mesh.material.userData.paperUvRect.value.set(0, 0, 1, 1);
      mesh.userData.w = w;
      mesh.userData.h = h;
      mesh.userData.boxCenterX = cx;
      mesh.userData.boxCenterY = 0;
    }
    mesh.visible = true;
  }

  private updateCasingProps(
    leftCanvas: HTMLCanvasElement | null,
    rightCanvas: HTMLCanvasElement | null,
    opts: SpreadVisualOptions
  ): void {
    const coverW = this.pageW + COVER_OVERHANG_X;
    const coverH = this.pageH + COVER_OVERHANG_Y * 2;
    const stackH = this.pageH * 0.992;

    this.protrudingProps.update({
      pageW: this.pageW,
      pageH: this.pageH,
      coverW,
      coverH,
      coverThickness: COVER_THICKNESS,
      stackThickness: STACK_THICKNESS,
      openStackThickness: OPEN_STACK_THICKNESS,
      closedState: opts.closedState,
      single: opts.single,
      progress: opts.progress ?? 0,
      visiblePages: opts.visiblePages,
    });

    if (opts.single) {
      this.leftCoverBase.visible = !!opts.leftHard && !!(leftCanvas || rightCanvas);
      this.rightCoverBase.visible = false;
      this.leftStackBlock.visible = false;
      this.rightStackBlock.visible = false;
      this.spineBridge.visible = false;

      if (this.leftCoverBase.visible) {
        this.leftCoverBase.geometry.dispose();
        this.leftCoverBase.geometry = createRoundedSlabGeometry(
          coverW,
          coverH,
          COVER_THICKNESS,
          COVER_CORNER_R,
          COVER_CORNER_R
        );
        this.leftCoverBase.position.set(0, 0, -COVER_THICKNESS / 2);
      }
      return;
    }

    if (opts.closedState === 'front') {
      // Closed on front cover: back board + paper block + thick front board stacked on right side (+X)
      this.leftCoverBase.geometry.dispose();
      this.leftCoverBase.geometry = createRoundedSlabGeometry(
        coverW,
        coverH,
        COVER_THICKNESS,
        0,
        COVER_CORNER_R
      );
      this.leftCoverBase.position.set(coverW / 2, 0, -(STACK_THICKNESS + COVER_THICKNESS / 2));
      this.leftCoverBase.visible = true;

      this.leftStackBlock.visible = false;

      this.rightStackBlock.geometry.dispose();
      this.rightStackBlock.geometry = createRoundedSlabGeometry(
        this.pageW,
        stackH,
        STACK_THICKNESS,
        0,
        PAGE_CORNER_R
      );
      this.rightStackBlock.position.set(this.pageW / 2, 0, -STACK_THICKNESS / 2);
      this.rightStackBlock.visible = true;

      this.rightCoverBase.geometry.dispose();
      this.rightCoverBase.geometry = createRoundedSlabGeometry(
        coverW,
        coverH,
        COVER_THICKNESS,
        0,
        COVER_CORNER_R
      );
      this.rightCoverBase.position.set(coverW / 2, 0, COVER_THICKNESS / 2);
      this.rightCoverBase.visible = true;

      const spineDepth = STACK_THICKNESS + COVER_THICKNESS * 2;
      this.spineBridge.geometry.dispose();
      this.spineBridge.geometry = new THREE.BoxGeometry(0.026, coverH, spineDepth);
      (this.spineBridge.material as THREE.MeshBasicMaterial).color.setHex(0x283868);
      this.spineBridge.position.set(0, 0, -STACK_THICKNESS / 2);
      this.spineBridge.visible = true;
      return;
    }

    if (opts.closedState === 'back') {
      // Closed on back cover: front board + paper block + thick back board stacked on left side (-X)
      this.leftCoverBase.geometry.dispose();
      this.leftCoverBase.geometry = createRoundedSlabGeometry(
        coverW,
        coverH,
        COVER_THICKNESS,
        COVER_CORNER_R,
        0
      );
      this.leftCoverBase.position.set(-coverW / 2, 0, -(STACK_THICKNESS + COVER_THICKNESS / 2));
      this.leftCoverBase.visible = true;

      this.leftStackBlock.geometry.dispose();
      this.leftStackBlock.geometry = createRoundedSlabGeometry(
        this.pageW,
        stackH,
        STACK_THICKNESS,
        PAGE_CORNER_R,
        0
      );
      this.leftStackBlock.position.set(-this.pageW / 2, 0, -STACK_THICKNESS / 2);
      this.leftStackBlock.visible = true;

      this.rightStackBlock.visible = false;

      this.rightCoverBase.geometry.dispose();
      this.rightCoverBase.geometry = createRoundedSlabGeometry(
        coverW,
        coverH,
        COVER_THICKNESS,
        COVER_CORNER_R,
        0
      );
      this.rightCoverBase.position.set(-coverW / 2, 0, COVER_THICKNESS / 2);
      this.rightCoverBase.visible = true;

      const spineDepth = STACK_THICKNESS + COVER_THICKNESS * 2;
      this.spineBridge.geometry.dispose();
      this.spineBridge.geometry = new THREE.BoxGeometry(0.026, coverH, spineDepth);
      (this.spineBridge.material as THREE.MeshBasicMaterial).color.setHex(0x283868);
      this.spineBridge.position.set(0, 0, -STACK_THICKNESS / 2);
      this.spineBridge.visible = true;
      return;
    }

    // Open spread (or cover turning while static side stays open)
    const showLeftCasing = !!leftCanvas;
    const showRightCasing = !!rightCanvas;
    const openBoardZ = -(OPEN_STACK_THICKNESS + COVER_THICKNESS / 2 + 0.0005);
    const openStackZ = -(OPEN_STACK_THICKNESS / 2 + 0.0005);

    if (showLeftCasing) {
      this.leftCoverBase.geometry.dispose();
      this.leftCoverBase.geometry = createRoundedSlabGeometry(
        coverW,
        coverH,
        COVER_THICKNESS,
        COVER_CORNER_R,
        0
      );
      this.leftCoverBase.position.set(-coverW / 2, 0, openBoardZ);
      this.leftCoverBase.visible = true;

      this.leftStackBlock.geometry.dispose();
      this.leftStackBlock.geometry = createRoundedSlabGeometry(
        this.pageW,
        stackH,
        OPEN_STACK_THICKNESS,
        PAGE_CORNER_R,
        0
      );
      this.leftStackBlock.position.set(-this.pageW / 2, 0, openStackZ);
      this.leftStackBlock.visible = !opts.leftHard;
    } else {
      this.leftCoverBase.visible = false;
      this.leftStackBlock.visible = false;
    }

    if (showRightCasing) {
      this.rightCoverBase.geometry.dispose();
      this.rightCoverBase.geometry = createRoundedSlabGeometry(
        coverW,
        coverH,
        COVER_THICKNESS,
        0,
        COVER_CORNER_R
      );
      this.rightCoverBase.position.set(coverW / 2, 0, openBoardZ);
      this.rightCoverBase.visible = true;

      this.rightStackBlock.geometry.dispose();
      this.rightStackBlock.geometry = createRoundedSlabGeometry(
        this.pageW,
        stackH,
        OPEN_STACK_THICKNESS,
        0,
        PAGE_CORNER_R
      );
      this.rightStackBlock.position.set(this.pageW / 2, 0, openStackZ);
      this.rightStackBlock.visible = !opts.rightHard;
    } else {
      this.rightCoverBase.visible = false;
      this.rightStackBlock.visible = false;
    }

    const openSpineDepth = OPEN_STACK_THICKNESS + COVER_THICKNESS;
    this.spineBridge.geometry.dispose();
    this.spineBridge.geometry = new THREE.BoxGeometry(0.026, coverH, openSpineDepth);
    (this.spineBridge.material as THREE.MeshBasicMaterial).color.setHex(0x071026);
    this.spineBridge.position.set(0, 0, -(OPEN_STACK_THICKNESS + COVER_THICKNESS) / 2 - 0.0008);
    this.spineBridge.visible = showLeftCasing || showRightCasing;
  }

  showSpread(
    leftCanvas: HTMLCanvasElement | null,
    rightCanvas: HTMLCanvasElement | null,
    opts: SpreadVisualOptions
  ): void {
    this.bookGroup.position.x = opts.shiftX;
    const targetOpen =
      typeof opts.openAmount === 'number'
        ? Math.max(0, Math.min(1, opts.openAmount))
        : opts.closedState === 'open'
          ? 1
          : 0;
    if (Math.abs(targetOpen - this.openAmount) > 1e-5) {
      this.openAmount = targetOpen;
      this.updateFitForOpenAmount();
      this.placeCamera();
    }
    this.updateCasingProps(leftCanvas, rightCanvas, opts);
    this.hasFrontCoverVisible = opts.leftIsFrontCover || opts.rightIsFrontCover;

    const coverW = this.pageW + COVER_OVERHANG_X;
    const coverH = this.pageH + COVER_OVERHANG_Y * 2;
    const halfH = coverH / 2;

    if (opts.single) {
      const w = opts.leftHard ? coverW : this.pageW;
      const h = opts.leftHard ? coverH : this.pageH;
      this.updateMatShadow(
        opts.shiftX - w / 2,
        opts.shiftX + w / 2,
        h / 2,
        opts.leftHard ? COVER_CORNER_R : PAGE_CORNER_R
      );
      this.place(
        this.left,
        leftCanvas || rightCanvas,
        0,
        0.001,
        opts.leftCoverFace,
        opts.leftIsFrontCover
      );
      this.right.visible = false;
    } else {
      if (opts.closedState === 'front') {
        this.updateMatShadow(opts.shiftX, opts.shiftX + coverW, halfH, COVER_CORNER_R);
      } else if (opts.closedState === 'back') {
        this.updateMatShadow(opts.shiftX - coverW, opts.shiftX, halfH, COVER_CORNER_R);
      } else {
        this.updateMatShadow(opts.shiftX - coverW, opts.shiftX + coverW, halfH, COVER_CORNER_R);
      }

      const closedTopZ = COVER_THICKNESS + 0.001;
      const leftZ = opts.closedState === 'back' ? closedTopZ : 0.001;
      const rightZ = opts.closedState === 'front' ? closedTopZ : 0.001;

      this.place(
        this.left,
        leftCanvas,
        -1,
        leftZ,
        opts.leftCoverFace,
        opts.leftIsFrontCover,
        !opts.leftHard && !opts.leftCoverFace
      );
      this.place(
        this.right,
        rightCanvas,
        1,
        rightZ,
        opts.rightCoverFace,
        opts.rightIsFrontCover,
        !opts.rightHard && !opts.rightCoverFace
      );
    }
    this.requestRender();
  }

  private makeSheet(spec: TurnSpec): void {
    this.destroySheet();

    if (spec.isCover) {
      // Build a rounded-corner solid 3D thick blue-leather hardcover slab hinged along x = 0
      const coverW = this.pageW + COVER_OVERHANG_X;
      const coverH = this.pageH + COVER_OVERHANG_Y * 2;
      const coreRLeft = spec.side === -1 ? COVER_CORNER_R : 0;
      const coreRRight = spec.side === 1 ? COVER_CORNER_R : 0;
      const geometry = createRoundedSlabGeometry(
        coverW,
        coverH,
        COVER_THICKNESS,
        coreRLeft,
        coreRRight
      );
      this.hardBoardSide = spec.side;
      geometry.translate(spec.side * (coverW / 2), 0, 0);

      const materials: THREE.Material[] = [
        new THREE.MeshBasicMaterial({ color: 0x071026 }),
        new THREE.MeshBasicMaterial({ color: 0x364a82 }),
      ];

      const faceOffset = COVER_THICKNESS / 2 + 0.0006;
      const outerCenterZ = COVER_THICKNESS + 0.001 - faceOffset;
      const innerCenterZ = 0.001 - faceOffset;
      this.hardBoardZ0 = spec.frontIsOuterCover ? outerCenterZ : innerCenterZ;
      this.hardBoardZ1 = spec.backIsOuterCover ? outerCenterZ : innerCenterZ;

      const mesh = new THREE.Mesh(geometry, materials);
      mesh.position.set(0, 0, spec.backwards ? this.hardBoardZ1 : this.hardBoardZ0);

      // Front face (+Z)
      if (spec.front) {
        const w = spec.frontIsOuterCover ? coverW : this.pageW;
        const h = spec.frontIsOuterCover ? coverH : this.pageH;
        const r = spec.frontIsOuterCover ? COVER_CORNER_R : PAGE_CORNER_R;
        const rL = spec.side === -1 ? r : 0;
        const rR = spec.side === 1 ? r : 0;
        const mat = pageMaterial(false, spec.frontIsOuterCover, this.holoUniform);
        mat.userData.isFrontCover.value = spec.frontIsFrontCover ? 1 : 0;
        mat.map = this.makeTexture(spec.front);
        const plane = new THREE.Mesh(createRoundedPageGeometry(w, h, rL, rR), mat);
        plane.position.set(spec.side * (w / 2), 0, COVER_THICKNESS / 2 + 0.0006);
        mesh.add(plane);
      }

      // Back face (-Z rotated 180 deg around Y -> local left/right swap)
      if (spec.back) {
        const w = spec.backIsOuterCover ? coverW : this.pageW;
        const h = spec.backIsOuterCover ? coverH : this.pageH;
        const r = spec.backIsOuterCover ? COVER_CORNER_R : PAGE_CORNER_R;
        const rL = spec.side === 1 ? r : 0;
        const rR = spec.side === -1 ? r : 0;
        const mat = pageMaterial(false, spec.backIsOuterCover, this.holoUniform);
        mat.userData.isFrontCover.value = spec.backIsFrontCover ? 1 : 0;
        mat.map = this.makeTexture(spec.back);
        const plane = new THREE.Mesh(createRoundedPageGeometry(w, h, rL, rR), mat);
        plane.position.set(spec.side * (w / 2), 0, -(COVER_THICKNESS / 2 + 0.0006));
        plane.rotation.y = Math.PI;
        mesh.add(plane);
      }

      this.bookGroup.add(mesh);
      this.hardBoardMesh = mesh;
      return;
    }

    const useBleed = !spec.isCover && !spec.hard && this.book.pageMode === 'double';
    const fullW = useBleed ? this.pageW + PAGE_BLEED_OUTER : this.pageW;
    const fullH = useBleed ? this.pageH + PAGE_BLEED_TOP + PAGE_BLEED_BOTTOM : this.pageH;
    const bleedCenterY = useBleed ? (PAGE_BLEED_TOP - PAGE_BLEED_BOTTOM) * 0.5 : 0;

    const build = (canvas: HTMLCanvasElement | null, back: boolean) => {
      const geometry = new THREE.PlaneGeometry(fullW, fullH, SEGMENTS, 1);
      geometry.translate(fullW / 2, bleedCenterY, 0);
      const uv = geometry.attributes.uv;
      if (back) {
        for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
        uv.needsUpdate = true;
      }
      const material = pageMaterial(back, false, this.holoUniform);
      if (useBleed) {
        material.transparent = true;
        material.depthWrite = true;
        material.userData.hasBleed.value = 1;
        material.userData.bleedSide.value = back ? -1 : 1;
        material.userData.round.value.set(0, 0, this.pageW / Math.max(0.01, this.pageH), 0);
        material.userData.paperUvRect.value.set(
          back ? PAGE_BLEED_OUTER / fullW : 0,
          PAGE_BLEED_BOTTOM / fullH,
          this.pageW / fullW,
          this.pageH / fullH
        );
      } else {
        const rL = back ? PAGE_CORNER_R : 0;
        const rR = back ? 0 : PAGE_CORNER_R;
        material.userData.round.value.set(rL, rR, this.pageW / Math.max(0.01, this.pageH), 1);
      }
      if (canvas) {
        material.map = this.makeTexture(canvas);
      }
      const mesh = new THREE.Mesh(geometry, material);
      mesh.renderOrder = 3;
      mesh.userData.base = Float32Array.from(geometry.attributes.position.array);
      this.bookGroup.add(mesh);
      return mesh;
    };

    this.sheetFront = build(spec.front, false);
    this.sheetBack = build(spec.back, true);
  }

  destroySheet(): void {
    [this.sheetFront, this.sheetBack].forEach((mesh) => {
      if (!mesh) return;
      this.bookGroup.remove(mesh);
      mesh.geometry.dispose();
      if (mesh.material.map) mesh.material.map.dispose();
      mesh.material.dispose();
    });
    this.sheetFront = null;
    this.sheetBack = null;

    if (this.hardBoardMesh) {
      while (this.hardBoardMesh.children.length > 0) {
        const child = this.hardBoardMesh.children[0] as THREE.Mesh;
        this.hardBoardMesh.remove(child);
        child.geometry.dispose();
        const cm = child.material as THREE.MeshBasicMaterial;
        if (cm.map) cm.map.dispose();
        cm.dispose();
      }
      this.bookGroup.remove(this.hardBoardMesh);
      this.hardBoardMesh.geometry.dispose();
      this.hardBoardMesh.material.forEach((m) => {
        const bm = m as THREE.MeshBasicMaterial;
        if (bm.map) bm.map.dispose();
        bm.dispose();
      });
      this.hardBoardMesh = null;
    }
  }

  deform(progress: number, side: 1 | -1, hard: boolean): void {
    // Interpolate book centering & drafting-mat contact shadow smoothly as cover opens/closes
    if (this.spec) {
      this.bookGroup.position.x =
        this.spec.shiftAt0 + (this.spec.shiftAt1 - this.spec.shiftAt0) * progress;

      const coverW = this.pageW + COVER_OVERHANG_X;
      const coverH = this.pageH + COVER_OVERHANG_Y * 2;
      const min0 =
        Math.abs(this.spec.shiftAt0) > 0.01 ? this.spec.shiftAt0 : -coverW;
      const max0 =
        Math.abs(this.spec.shiftAt0) > 0.01 ? this.spec.shiftAt0 + coverW : coverW;
      const min1 =
        Math.abs(this.spec.shiftAt1) > 0.01 ? this.spec.shiftAt1 - coverW : -coverW;
      const max1 =
        Math.abs(this.spec.shiftAt1) > 0.01 ? this.spec.shiftAt1 : coverW;
      this.updateMatShadow(
        min0 + (min1 - min0) * progress,
        max0 + (max1 - max0) * progress,
        coverH / 2,
        COVER_CORNER_R
      );

      const nextOpen =
        this.spec.openAt0 + (this.spec.openAt1 - this.spec.openAt0) * progress;
      if (Math.abs(nextOpen - this.openAmount) > 1e-5) {
        this.openAmount = nextOpen;
        this.updateFitForOpenAmount();
        this.placeCamera();
      }
    }

    if (this.hardBoardMesh) {
      this.hardBoardMesh.rotation.y = -this.hardBoardSide * Math.PI * progress;
      const baseZ = this.hardBoardZ0 + (this.hardBoardZ1 - this.hardBoardZ0) * progress;
      const arc = Math.sin(Math.PI * progress);
      const arcLift = arc * arc * (COVER_THICKNESS * 0.45);
      this.hardBoardMesh.position.z = baseZ + arcLift;
      this.holoUniform.value.z =
        0.25 + (this.tiltDegrees - TILT_UPRIGHT) * 0.015 + progress * 1.9;
      this.hardBoardMesh.visible = true;
      return;
    }

    const angle = Math.PI * progress;
    const bulge = hard ? 0 : Math.sin(Math.PI * progress) * CURL * this.pageW;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    [this.sheetFront, this.sheetBack].forEach((mesh) => {
      if (!mesh) return;
      const base = mesh.userData.base as Float32Array;
      const position = mesh.geometry.attributes.position;
      const out = position.array as Float32Array;
      const invW = this.pageW ? 1 / this.pageW : 0;
      for (let i = 0; i < position.count; i++) {
        const o = i * 3;
        const r = base[o];
        const t = r * invW;
        const dz =
          t <= 1
            ? bulge * Math.sin(Math.PI * t)
            : -bulge * Math.PI * (t - 1);
        out[o] = side * (r * cos + dz * sin);
        out[o + 1] = base[o + 1];
        out[o + 2] = r * sin + dz * cos + 0.0025;
      }
      position.needsUpdate = true;
      mesh.material.userData.shade.value = hard ? 0 : Math.sin(Math.PI * progress) * 0.35;
      mesh.visible = true;
    });
  }

  resize(): void {
    if (this.disposed) return;
    const width = Math.max(1, this.stage.clientWidth);
    const height = Math.max(1, this.stage.clientHeight);
    const dpr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height, false);
    if (this.composer) {
      this.composer.setPixelRatio(dpr);
      this.composer.setSize(width, height);
    }
    if (this.crtPass) {
      this.crtPass.uniforms.uResolution.value.set(width * dpr, height * dpr);
    }
    this.camera.aspect = width / height;
    this.updateFitForOpenAmount();
    this.placeCamera();
  }

  private updateFitForOpenAmount(): void {
    const width = Math.max(1, this.stage.clientWidth);
    const height = Math.max(1, this.stage.clientHeight);
    const options = this.book.options;
    const padTop = Math.max(0, options.paddingTop || 0);
    const padBottom = Math.max(0, options.paddingBottom || 0);
    const usable = Math.max(1, height - padTop - padBottom);
    const single = this.book.pageMode === 'single';
    const coverW = this.pageW + COVER_OVERHANG_X;
    const spreadW = (single ? 1 : 2) * coverW;
    const spreadH = this.pageH + COVER_OVERHANG_Y * 2;
    const t = Math.max(0, Math.min(1, this.openAmount));
    const heightRatio = CLOSED_HEIGHT_RATIO + (OPEN_HEIGHT_RATIO - CLOSED_HEIGHT_RATIO) * t;
    const halfFov = (FOV * Math.PI) / 180 / 2;
    const distByHeight = spreadH / 2 / (heightRatio * Math.tan(halfFov));
    const effectiveSpreadW = single ? coverW : coverW * (1 + t);
    const distByWidth =
      ((effectiveSpreadW / 2) * 1.08) / (Math.tan(halfFov) * Math.max(0.1, this.camera.aspect));
    const dist = Math.max(distByHeight, distByWidth, 0.5);
    const worldPerPixel = (2 * dist * Math.tan(halfFov)) / height;
    const offset = (padTop + usable / 2 - height / 2) * worldPerPixel;

    this.fit = { distance: dist, offset, worldPerPixel, spreadW, spreadH };
  }

  setZoom(level: number, x: number, y: number): void {
    this.zoom = { level: Math.max(0.05, level || 1), x: x || 0, y: y || 0 };
    this.placeCamera();
  }

  setTilt(degrees: number): number {
    const wanted = Number.isFinite(degrees) ? degrees : TILT_UPRIGHT;
    this.tiltDegrees = Math.max(TILT_UPRIGHT, Math.min(TILT_MAX, wanted));
    this.scene.rotation.x = -((this.tiltDegrees - TILT_UPRIGHT) * Math.PI) / 180;
    this.holoUniform.value.z = 0.25 + (this.tiltDegrees - TILT_UPRIGHT) * 0.02;
    this.placeCamera();
    return this.tiltDegrees;
  }

  setIntroPose(): void {
    if (this.disposed || this.prefersReducedMotion) return;
    if (this.introRafId) {
      cancelAnimationFrame(this.introRafId);
      this.introRafId = 0;
    }
    this.tiltDegrees = 128;
    this.zoom = { level: 0.68, x: 0, y: 0 };
    this.introYaw = 0.1;
    this.scene.rotation.x = -((this.tiltDegrees - TILT_UPRIGHT) * Math.PI) / 180;
    this.holoUniform.value.z = 0.25 + (this.tiltDegrees - TILT_UPRIGHT) * 0.02;
    this.placeCamera();
  }

  playIntroReveal(durationMs = 1450): Promise<void> {
    if (this.disposed) return Promise.resolve();
    if (this.prefersReducedMotion) {
      this.introYaw = 0;
      this.tiltDegrees = TILT_UPRIGHT;
      this.zoom = { level: 1, x: 0, y: 0 };
      this.scene.rotation.x = 0;
      this.holoUniform.value.z = 0.25;
      this.placeCamera();
      return Promise.resolve();
    }

    if (this.introRafId) {
      cancelAnimationFrame(this.introRafId);
      this.introRafId = 0;
    }

    const startTilt = this.tiltDegrees > TILT_UPRIGHT + 1 ? this.tiltDegrees : 128;
    const startZoom = this.zoom.level < 0.99 ? this.zoom.level : 0.68;
    const startYaw = Math.abs(this.introYaw) > 0.005 ? this.introYaw : 0.1;
    const started = performance.now();

    return new Promise((resolve) => {
      const step = (now: number) => {
        if (this.disposed) {
          this.introRafId = 0;
          resolve();
          return;
        }
        const t = Math.min(1, (now - started) / Math.max(1, durationMs));
        const eased = 1 - Math.pow(1 - t, 4);
        this.tiltDegrees = startTilt + (TILT_UPRIGHT - startTilt) * eased;
        this.zoom.level = startZoom + (1 - startZoom) * eased;
        this.introYaw = startYaw * (1 - eased);
        this.scene.rotation.x = -((this.tiltDegrees - TILT_UPRIGHT) * Math.PI) / 180;
        this.holoUniform.value.z = 0.25 + (this.tiltDegrees - TILT_UPRIGHT) * 0.02;
        this.placeCamera();
        if (t < 1) {
          this.introRafId = requestAnimationFrame(step);
        } else {
          this.introRafId = 0;
          this.tiltDegrees = TILT_UPRIGHT;
          this.zoom.level = 1;
          this.introYaw = 0;
          this.scene.rotation.x = 0;
          this.placeCamera();
          resolve();
        }
      };
      this.introRafId = requestAnimationFrame(step);
    });
  }

  private scheduleCursorTilt(): void {
    if (this.disposed || this.cursorTilt.rafId) return;
    const step = () => {
      this.cursorTilt.rafId = 0;
      if (this.disposed) return;
      const dx = this.cursorTilt.targetX - this.cursorTilt.x;
      const dy = this.cursorTilt.targetY - this.cursorTilt.y;
      if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) {
        this.cursorTilt.x = this.cursorTilt.targetX;
        this.cursorTilt.y = this.cursorTilt.targetY;
        this.placeCamera();
        return;
      }
      this.cursorTilt.x += dx * 0.12;
      this.cursorTilt.y += dy * 0.12;
      this.placeCamera();
      this.cursorTilt.rafId = requestAnimationFrame(step);
    };
    this.cursorTilt.rafId = requestAnimationFrame(step);
  }

  placeCamera(): void {
    if (this.disposed) return;
    const { distance, offset, worldPerPixel, spreadH } = this.fit;
    const level = this.zoom.level || 1;
    const perPixel = worldPerPixel / level;
    const cx = -this.zoom.x * perPixel;
    const cy = offset + this.zoom.y * perPixel;
    const laid = ((this.tiltDegrees - TILT_UPRIGHT) * Math.PI) / 180;
    const radius = (distance + (spreadH / 2) * Math.sin(laid)) / level;
    const maxTiltRad = (2.0 * Math.PI) / 180;
    const yaw = this.cursorTilt.x * maxTiltRad + this.introYaw;
    const pitch = this.cursorTilt.y * maxTiltRad;
    const cosPitch = Math.cos(pitch);
    this.camera.position.set(
      cx + Math.sin(yaw) * cosPitch * radius,
      cy + Math.sin(pitch) * radius,
      Math.cos(yaw) * cosPitch * radius
    );
    this.camera.lookAt(cx, cy, 0);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
    this.requestRender();
  }

  zoomOrigin(): { x: number; y: number } {
    return {
      x: Math.max(1, this.stage.clientWidth) / 2,
      y: Math.max(1, this.stage.clientHeight) / 2,
    };
  }

  fitSize(): { width: number; height: number } {
    const perPixel = this.fit.worldPerPixel || 1;
    const across = this.book.pageMode === 'single' ? 1 : 2;
    return { width: (across * this.pageW) / perPixel, height: this.pageH / perPixel };
  }

  pageBoxes(): Array<{ side: 'left' | 'right'; x: number; y: number; width: number; height: number }> {
    const width = Math.max(1, this.stage.clientWidth);
    const height = Math.max(1, this.stage.clientHeight);
    const single = this.book.pageMode === 'single';
    const shiftX = this.bookGroup.position.x;
    const sides: Array<'left' | 'right'> = single ? ['left'] : ['left', 'right'];
    const out: Array<{ side: 'left' | 'right'; x: number; y: number; width: number; height: number }> = [];
    for (const side of sides) {
      const mesh = side === 'left' ? this.left : this.right;
      if (!mesh || !mesh.visible) continue;
      const w = (mesh.userData.w as number) || this.pageW;
      const h = (mesh.userData.h as number) || this.pageH;
      const cx =
        (typeof mesh.userData.boxCenterX === 'number'
          ? (mesh.userData.boxCenterX as number)
          : mesh.position.x) + shiftX;
      const cy =
        typeof mesh.userData.boxCenterY === 'number'
          ? (mesh.userData.boxCenterY as number)
          : mesh.position.y;
      const halfW = w / 2;
      const halfH = h / 2;
      const z = mesh.position.z;
      const topLeft = this.project(cx - halfW, cy + halfH, z, width, height);
      const bottomRight = this.project(cx + halfW, cy - halfH, z, width, height);
      out.push({
        side,
        x: topLeft.x,
        y: topLeft.y,
        width: bottomRight.x - topLeft.x,
        height: bottomRight.y - topLeft.y,
      });
    }
    return out;
  }

  private project(x: number, y: number, z: number, width: number, height: number) {
    _projVec.set(x, y, z).project(this.camera);
    return { x: ((_projVec.x + 1) / 2) * width, y: ((1 - _projVec.y) / 2) * height };
  }

  requestRender(): void {
    if (this.disposed || this.pending) return;
    this.pending = true;
    this.rafId = requestAnimationFrame(() => {
      this.pending = false;
      this.paint();
    });
  }

  paint(): void {
    if (this.disposed) return;
    this.frame++;
    if (this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  animateTurn(spec: TurnSpec): Promise<{ frames: number; ms: number }> {
    this.spec = spec;
    this.makeSheet(spec);
    const from = spec.backwards ? 1 : 0;
    const to = spec.backwards ? 0 : 1;
    return this.runTurn(spec, from, to, spec.duration);
  }

  beginTurn(spec: TurnSpec, progress: number): void {
    this.spec = spec;
    this.makeSheet(spec);
    this.updateTurn(progress || 0);
  }

  updateTurn(progress: number): void {
    if (!this.spec) return;
    const p = Math.max(0, Math.min(1, progress));
    this.deform(p, this.spec.side, this.spec.hard);
    this.book.emitTurnProgress?.(p, true, this.spec.backwards);
    this.paint();
  }

  settleTurn(from: number, to: number, duration: number): Promise<{ frames: number; ms: number }> {
    const spec = this.spec;
    if (!spec) return Promise.resolve({ frames: 0, ms: 0 });
    return this.runTurn(spec, from, to, duration);
  }

  private runTurn(
    spec: TurnSpec,
    from: number,
    to: number,
    duration: number
  ): Promise<{ frames: number; ms: number }> {
    const started = performance.now();
    let frames = 0;
    return new Promise((resolve) => {
      const step = () => {
        if (this.disposed) {
          this.book.emitTurnProgress?.(0, false, spec.backwards);
          resolve({ frames, ms: 0 });
          return;
        }
        const elapsed = performance.now() - started;
        const t = duration <= 0 ? 1 : Math.min(1, elapsed / duration);
        const cur = from + (to - from) * easeInOutCubic(t);
        this.deform(cur, spec.side, spec.hard);
        this.book.emitTurnProgress?.(cur, t < 1, spec.backwards);
        this.paint();
        frames++;
        if (t < 1) {
          requestAnimationFrame(step);
        } else {
          this.destroySheet();
          this.spec = null;
          this.book.emitTurnProgress?.(0, false, spec.backwards);
          resolve({ frames, ms: performance.now() - started });
        }
      };
      requestAnimationFrame(step);
    });
  }

  dispose(): void {
    this.disposed = true;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    if (this.cursorTilt.rafId) cancelAnimationFrame(this.cursorTilt.rafId);
    if (this.introRafId) cancelAnimationFrame(this.introRafId);
    this.canvas.removeEventListener('webglcontextlost', this.onContextLost);
    this.canvas.removeEventListener('webglcontextrestored', this.onContextRestored);
    this.stage.removeEventListener('pointermove', this.onPointerMoveStage);
    this.stage.removeEventListener('pointerleave', this.onPointerLeaveStage);
    this.destroySheet();
    this.pageEdgeTex.dispose();

    const disposeGroupMesh = (m: THREE.Mesh) => {
      this.bookGroup.remove(m);
      m.geometry.dispose();
      if (Array.isArray(m.material)) {
        m.material.forEach((mat) => {
          const bm = mat as THREE.MeshBasicMaterial;
          if (bm.map) bm.map.dispose();
          bm.dispose();
        });
      } else {
        const bm = m.material as THREE.MeshBasicMaterial;
        if (bm.map) bm.map.dispose();
        bm.dispose();
      }
    };

    [
      this.left,
      this.right,
      this.leftCoverBase,
      this.rightCoverBase,
      this.leftStackBlock,
      this.rightStackBlock,
      this.spineBridge,
    ].forEach(disposeGroupMesh);

    this.bookGroup.remove(this.protrudingProps.group);
    this.protrudingProps.dispose();

    this.scene.remove(this.draftingMatMesh);
    this.draftingMatMesh.geometry.dispose();
    this.draftingMatMesh.material.dispose();

    this.windowShaftPass?.dispose();
    this.bloomPass?.dispose();
    this.outputPass?.dispose();
    this.crtPass?.dispose();
    this.composer?.dispose();
    this.windowShaftPass = null;
    this.bloomPass = null;
    this.outputPass = null;
    this.crtPass = null;
    this.composer = null;

    this.renderer.dispose();
    if (this.canvas.parentNode) this.canvas.parentNode.removeChild(this.canvas);
  }
}
