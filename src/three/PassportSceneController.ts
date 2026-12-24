import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { PASSPORT_HOLDER, PlacedStamp, ProjectEntry } from '../data/passportData';
import {
  BOOK_DIMS,
  buildPassportBook3D,
  DeskShaderUniforms,
  PassportBook3D,
} from './passportGeometry';
import {
  createCottonPaperMaps,
  createCuttingMatMaps,
  createFrontCoverTexture,
  createPagePreviewTexture,
  createPebbledLeatherMaps,
} from './passportTextures';
import {
  BakeContext,
  BakedSurfaceEntry,
  bakeSurfaceCanvas,
  PageHitAction,
  SurfaceTextureKey,
  UVHitRegion,
} from './passportPageBaker';

export type BookViewMode = 'cover' | 'open' | 'back';

export interface PassportContentState {
  projects: ProjectEntry[];
  collectedStampIds: string[];
  customStamps: PlacedStamp[];
  githubSyncedCount: number;
  uvActive: boolean;
}

export interface PassportSceneParams {
  container: HTMLElement;
  initialView: BookViewMode;
  initialSpread: number;
  initialContent: PassportContentState;
  onSelectCover: () => void;
  onJumpToSpread: (spread: number) => void;
  onPageAction: (action: PageHitAction) => void;
  onPlaceStampUV: (pageIndex: number, xPercent: number, yPercent: number) => void;
  onHoverHint?: (label: string | null) => void;
}

function isSoftwareWebGL(renderer: THREE.WebGLRenderer): boolean {
  try {
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (dbg) {
      const str = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
      return /swiftshader|llvmpipe|software|mesa/i.test(str);
    }
  } catch {
    // Ignore extension read failures
  }
  return false;
}

export class PassportSceneController {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private pmremGenerator: THREE.PMREMGenerator;
  private envRenderTarget: THREE.WebGLRenderTarget;
  private book: PassportBook3D;
  private deskUniforms: DeskShaderUniforms;

  private sunLight: THREE.DirectionalLight;
  private fillLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private uvLight: THREE.PointLight;

  private bakedSurfaces = new Map<SurfaceTextureKey, BakedSurfaceEntry>();
  private portraitImg: HTMLImageElement | null = null;
  private contentState: PassportContentState;
  private stampMode = false;

  private placeholderFrontMap: THREE.CanvasTexture;
  private placeholderBackMap: THREE.CanvasTexture;
  private leatherMaps: ReturnType<typeof createPebbledLeatherMaps>;
  private paperMaps: ReturnType<typeof createCottonPaperMaps>;
  private cuttingMatMaps: ReturnType<typeof createCuttingMatMaps>;

  private onSelectCover: () => void;
  private onJumpToSpread: (spread: number) => void;
  private onPageAction: (action: PageHitAction) => void;
  private onPlaceStampUV: (pageIndex: number, xPercent: number, yPercent: number) => void;
  private onHoverHint?: (label: string | null) => void;

  // Target & dynamic animation state
  private targetView: BookViewMode;
  private displayedView: BookViewMode;
  private targetSpread: number;
  private displayedSpread: number;
  private targetWallOpen = false;
  private wallProgress = 0; // 0 = folded shut, 1 = unfolded open
  private uvTarget = 0;
  private uvCurrent = 0;

  // Continuous state scalars
  private coverProgress = 0; // 0 = closed on right stack, 1 = open flat (PI)
  private backModeMix = 0; // 0 = normal cover/open, 1 = closed back + gift card
  private bookOffsetX = -BOOK_DIMS.COVER_W / 2;

  // Active page-flip sub-animation
  private flipAnim: {
    active: boolean;
    direction: 'next' | 'prev';
    fromSpread: number;
    toSpread: number;
    progress: number;
  } | null = null;

  // Pointer & parallax
  private pointerNdc = new THREE.Vector2(0, 0);
  private parallaxTarget = new THREE.Vector2(0, 0);
  private parallaxCurrent = new THREE.Vector2(0, 0);
  private raycaster = new THREE.Raycaster();
  private deskPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private lastHoverLabel: string | null = null;

  private rafId: number | null = null;
  private lastTime = performance.now();
  private elapsedTime = 0;
  private disposed = false;
  private isSwGl = false;
  private prefersReducedMotion = false;
  private resizeObserver: ResizeObserver;

  constructor(params: PassportSceneParams) {
    this.container = params.container;
    this.targetView = params.initialView;
    this.displayedView = params.initialView;
    this.targetSpread = params.initialSpread;
    this.displayedSpread = params.initialSpread;
    this.contentState = params.initialContent;
    this.uvTarget = params.initialContent.uvActive ? 1 : 0;
    this.uvCurrent = this.uvTarget;

    this.onSelectCover = params.onSelectCover;
    this.onJumpToSpread = params.onJumpToSpread;
    this.onPageAction = params.onPageAction;
    this.onPlaceStampUV = params.onPlaceStampUV;
    this.onHoverHint = params.onHoverHint;

    this.prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const rect = this.container.getBoundingClientRect();
    const w = Math.max(320, rect.width || window.innerWidth);
    const h = Math.max(320, rect.height || window.innerHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.isSwGl = isSoftwareWebGL(this.renderer);
    this.renderer.setPixelRatio(this.isSwGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    const maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#194B30');
    this.scene.fog = new THREE.Fog('#194B30', 18, 34);

    // Environment reflections for silver foil, steel staples, leather clearcoat
    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envRenderTarget = this.pmremGenerator.fromScene(roomEnv, 0.04);
    this.scene.environment = this.envRenderTarget.texture;
    roomEnv.dispose();

    this.camera = new THREE.PerspectiveCamera(34, w / h, 0.2, 60);
    this.updateCameraFraming(w, h);

    // Full-scene bright studio lighting
    this.hemiLight = new THREE.HemisphereLight(0xf6fbf8, 0x1a4d31, 1.08);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff4dd, 2.08);
    this.sunLight.position.set(-5.2, 11.2, -3.8);
    this.sunLight.castShadow = true;
    const shadowSize = this.isSwGl ? 1024 : 2048;
    this.sunLight.shadow.mapSize.set(shadowSize, shadowSize);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 26;
    this.sunLight.shadow.camera.left = -7.5;
    this.sunLight.shadow.camera.right = 7.5;
    this.sunLight.shadow.camera.top = 6;
    this.sunLight.shadow.camera.bottom = -6;
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.015;
    this.scene.add(this.sunLight);

    this.fillLight = new THREE.DirectionalLight(0xdaf0ff, 0.7);
    this.fillLight.position.set(5.5, 6.8, 4.8);
    this.scene.add(this.fillLight);

    this.uvLight = new THREE.PointLight(0x38bdf8, 0, 18, 1.4);
    this.uvLight.position.set(0, 4.2, 1.5);
    this.scene.add(this.uvLight);

    // Build Procedural PBR Textures & Passport Assembly
    this.leatherMaps = createPebbledLeatherMaps(maxAnisotropy);
    this.paperMaps = createCottonPaperMaps(maxAnisotropy);
    this.cuttingMatMaps = createCuttingMatMaps(maxAnisotropy);
    this.placeholderFrontMap = createFrontCoverTexture(maxAnisotropy);
    this.placeholderBackMap = createPagePreviewTexture('back-cover', maxAnisotropy);

    this.deskUniforms = {
      uTime: { value: 0 },
      uUvMix: { value: this.uvCurrent },
      uPointerWorld: { value: new THREE.Vector2(0, 0) },
    };

    this.book = buildPassportBook3D({
      leatherMaps: this.leatherMaps,
      paperMaps: this.paperMaps,
      cuttingMatMaps: this.cuttingMatMaps,
      frontCoverMap: this.placeholderFrontMap,
      backCoverMap: this.placeholderBackMap,
      deskShaderUniforms: this.deskUniforms,
      maxAnisotropy,
    });
    this.scene.add(this.book.root);

    // Apply initial crisp baked cover + back + card + visible spread
    this.coverProgress = params.initialView === 'open' ? 1 : 0;
    this.backModeMix = params.initialView === 'back' ? 1 : 0;
    this.book.frontCoverFrontMat.map = this.getBakedSurface('cover-front').texture;
    this.book.frontCoverFrontMat.needsUpdate = true;
    this.book.backCoverArtMat.map = this.getBakedSurface('back-cover').texture;
    this.book.backCoverArtMat.needsUpdate = true;

    this.syncStaticBookTextures();
    this.applyKinematics(0.016);

    // Load portrait image & wait for Google Fonts so baked canvas typography is razor sharp
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (this.disposed) return;
      this.portraitImg = img;
      this.rebakeSurface('page-1');
    };
    img.src = PASSPORT_HOLDER.portraitUrl;

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!this.disposed) this.rebakeAll();
      });
    }

    // Listeners
    window.addEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.addEventListener('click', this.handleCanvasClick);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    this.startLoop();
  }

  private getBakeCtx(): BakeContext {
    return {
      projects: this.contentState.projects,
      collectedStampIds: this.contentState.collectedStampIds,
      customStamps: this.contentState.customStamps,
      githubSyncedCount: this.contentState.githubSyncedCount,
      uvActive: this.contentState.uvActive,
      portraitImg: this.portraitImg,
    };
  }

  private getBakedSurface(key: SurfaceTextureKey): BakedSurfaceEntry {
    const existing = this.bakedSurfaces.get(key);
    if (existing) return existing;

    const canvas = document.createElement('canvas');
    const hits = bakeSurfaceCanvas(key, canvas, this.getBakeCtx());
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = this.renderer.capabilities.getMaxAnisotropy();

    const entry: BakedSurfaceEntry = { canvas, texture, hits };
    this.bakedSurfaces.set(key, entry);
    return entry;
  }

  private rebakeSurface(key: SurfaceTextureKey): void {
    const existing = this.bakedSurfaces.get(key);
    if (!existing) return;
    existing.hits = bakeSurfaceCanvas(key, existing.canvas, this.getBakeCtx());
    existing.texture.needsUpdate = true;
  }

  private rebakeAll(): void {
    this.bakedSurfaces.forEach((entry, key) => {
      entry.hits = bakeSurfaceCanvas(key, entry.canvas, this.getBakeCtx());
      entry.texture.needsUpdate = true;
    });
  }

  public updateContentState(nextContent: PassportContentState, stampMode: boolean): void {
    this.contentState = nextContent;
    this.stampMode = stampMode;
    this.uvTarget = nextContent.uvActive ? 1 : 0;
    this.rebakeAll();
  }

  private updateCameraFraming(w: number, h: number): void {
    const aspect = w / Math.max(h, 1);
    this.camera.aspect = aspect;
    const baseDist = aspect < 1.35 ? 16.8 / Math.max(aspect, 0.78) : 12.8;
    this.camera.position.set(
      this.parallaxCurrent.x,
      baseDist,
      baseDist * 0.23 + this.parallaxCurrent.y
    );
    this.camera.lookAt(0, 0.12, 0.44);
    this.camera.updateProjectionMatrix();
  }

  private handleResize(): void {
    if (this.disposed) return;
    const rect = this.container.getBoundingClientRect();
    const w = Math.max(320, rect.width);
    const h = Math.max(320, rect.height);
    this.renderer.setSize(w, h);
    this.updateCameraFraming(w, h);
  }

  private getInteractiveMeshes(): Array<{
    mesh: THREE.Object3D;
    key?: SurfaceTextureKey;
    pageIndex?: number;
  }> {
    const active: Array<{
      mesh: THREE.Object3D;
      key?: SurfaceTextureKey;
      pageIndex?: number;
    }> = [];

    // Active visible tabs always interactive
    for (const tab of this.book.tabs) {
      if (tab.mesh.visible) {
        active.push({ mesh: tab.mesh });
      }
    }

    if (this.displayedView === 'cover' && this.coverProgress < 0.2) {
      active.push({ mesh: this.book.frontCoverFaceMesh, key: 'cover-front' });
      return active;
    }

    if (this.displayedView === 'back' && this.backModeMix > 0.8) {
      active.push({ mesh: this.book.closingCardMesh, key: 'closing-card' });
      active.push({ mesh: this.book.backCoverArtMesh, key: 'back-cover' });
      return active;
    }

    if (this.displayedView === 'open' && !this.flipAnim?.active) {
      const [lIdx, rIdx] = this.getSpreadPages(this.displayedSpread);
      active.push({
        mesh: this.book.leftPageSurface,
        key: `page-${lIdx}`,
        pageIndex: lIdx,
      });

      if (this.displayedSpread === 2 && this.book.wallFlapGroup.visible) {
        if (this.wallProgress > 0.85) {
          active.push({
            mesh: this.book.wallFlapBackMesh,
            key: 'wall-back',
          });
          active.push({
            mesh: this.book.rightPageSurface,
            key: `page-${rIdx}`,
            pageIndex: rIdx,
          });
        } else {
          active.push({
            mesh: this.book.wallFlapFrontMesh,
            key: 'wall-front',
          });
        }
      } else {
        active.push({
          mesh: this.book.rightPageSurface,
          key: `page-${rIdx}`,
          pageIndex: rIdx,
        });
      }
    }

    return active;
  }

  private findHitTarget(
    nx: number,
    ny: number
  ): {
    label: string | null;
    action?: PageHitAction;
    tabSpread?: number;
    stampDrop?: { pageIndex: number; xPercent: number; yPercent: number };
  } {
    this.raycaster.setFromCamera(new THREE.Vector2(nx, ny), this.camera);
    const targets = this.getInteractiveMeshes();
    if (targets.length === 0) return { label: null };

    const intersects = this.raycaster.intersectObjects(
      targets.map((t) => t.mesh),
      false
    );
    if (intersects.length === 0) return { label: null };

    const topHit = intersects[0];
    const obj = topHit.object;

    // 1. Protruding physical 3D tab clicked
    if (typeof obj.userData?.spread === 'number') {
      const labels: Record<string, string> = {
        hello: 'Open Identity & Year Stamped (Spread 01)',
        mv3: 'Open Tools & Postage Stamps (Spread 04)',
        chennai: 'Open Greetings from Chennai (Spread 05)',
        admit: 'Open Out in the World (Spread 06)',
      };
      return {
        label: labels[obj.userData.tabId] || 'Jump to Spread',
        tabSpread: obj.userData.spread,
      };
    }

    const entry = targets.find((t) => t.mesh === obj);
    if (!entry || !entry.key) return { label: null };

    // 2. Stamp Ink Mode: allow stamping anywhere on open page 1..14
    if (this.stampMode && typeof entry.pageIndex === 'number' && topHit.uv) {
      const xPercent = Math.max(14, Math.min(86, topHit.uv.x * 100));
      const yPercent = Math.max(15, Math.min(85, (1 - topHit.uv.y) * 100));
      return {
        label: `Click to stamp Page ${String(entry.pageIndex).padStart(2, '0')}`,
        stampDrop: { pageIndex: entry.pageIndex, xPercent, yPercent },
      };
    }

    // 3. Registered interactive UV hitboxes inside baked page texture
    if (topHit.uv) {
      const u = topHit.uv.x;
      const v = 1 - topHit.uv.y;
      const baked = this.getBakedSurface(entry.key);
      // Search in reverse so last-drawn regions take priority
      for (let i = baked.hits.length - 1; i >= 0; i--) {
        const h: UVHitRegion = baked.hits[i];
        if (u >= h.x0 && u <= h.x1 && v >= h.y0 && v <= h.y1) {
          return { label: h.label, action: h.action };
        }
      }
    }

    return { label: null };
  }

  private handlePointerMove = (e: PointerEvent): void => {
    if (this.disposed) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    this.pointerNdc.set(nx, ny);
    this.parallaxTarget.set(nx * 0.34, -ny * 0.22);

    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hit = new THREE.Vector3();
    if (this.raycaster.ray.intersectPlane(this.deskPlane, hit)) {
      this.deskUniforms.uPointerWorld.value.set(hit.x, hit.z);
    }

    const res = this.findHitTarget(nx, ny);
    if (this.stampMode && res.stampDrop) {
      this.renderer.domElement.style.cursor = 'crosshair';
    } else if (res.action || typeof res.tabSpread === 'number') {
      this.renderer.domElement.style.cursor = 'pointer';
    } else {
      this.renderer.domElement.style.cursor = 'default';
    }

    if (res.label !== this.lastHoverLabel) {
      this.lastHoverLabel = res.label;
      this.onHoverHint?.(res.label);
    }
  };

  private handleCanvasClick = (e: MouseEvent): void => {
    if (this.disposed) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);

    const res = this.findHitTarget(nx, ny);
    if (res.stampDrop) {
      this.onPlaceStampUV(
        res.stampDrop.pageIndex,
        res.stampDrop.xPercent,
        res.stampDrop.yPercent
      );
      return;
    }

    if (typeof res.tabSpread === 'number') {
      this.onJumpToSpread(res.tabSpread);
      return;
    }

    if (res.action) {
      if (res.action.type === 'open-cover') {
        this.onSelectCover();
      } else {
        this.onPageAction(res.action);
      }
    }
  };

  public setState(next: {
    view: BookViewMode;
    spread: number;
    wallOpen: boolean;
    uvActive: boolean;
  }): void {
    const clampedSpread = Math.max(1, Math.min(7, next.spread));
    const prevView = this.targetView;
    const prevSpread = this.targetSpread;

    this.targetView = next.view;
    this.targetSpread = clampedSpread;
    this.targetWallOpen = next.view === 'open' && clampedSpread === 2 && next.wallOpen;
    this.uvTarget = next.uvActive ? 1 : 0;

    if (this.prefersReducedMotion) {
      this.displayedView = next.view;
      this.displayedSpread = clampedSpread;
      this.coverProgress = next.view === 'open' ? 1 : 0;
      this.backModeMix = next.view === 'back' ? 1 : 0;
      this.wallProgress = this.targetWallOpen ? 1 : 0;
      this.flipAnim = null;
      this.syncStaticBookTextures();
      this.applyKinematics(0.016);
      return;
    }

    if (prevView === 'open' && next.view === 'open' && clampedSpread !== prevSpread) {
      this.flipAnim = {
        active: true,
        direction: clampedSpread > prevSpread ? 'next' : 'prev',
        fromSpread: prevSpread,
        toSpread: clampedSpread,
        progress: 0,
      };
    } else if (next.view !== prevView) {
      this.flipAnim = null;
      this.displayedView = next.view;
      this.displayedSpread = clampedSpread;
    }

    this.syncStaticBookTextures();
  }

  private getSpreadPages(spread: number): [number, number] {
    const s = Math.max(1, Math.min(7, spread));
    return [s * 2 - 1, s * 2];
  }

  private syncStaticBookTextures(): void {
    const activeSpread = this.flipAnim?.active
      ? this.flipAnim.fromSpread
      : this.targetSpread;
    const [leftIdx, rightIdx] = this.getSpreadPages(activeSpread);

    if (this.flipAnim?.active) {
      const [fromL, fromR] = this.getSpreadPages(this.flipAnim.fromSpread);
      const [toL, toR] = this.getSpreadPages(this.flipAnim.toSpread);

      if (this.flipAnim.direction === 'next') {
        this.book.leftPageMat.map = this.getBakedSurface(`page-${fromL}`).texture;
        this.book.rightPageMat.map = this.getBakedSurface(`page-${toR}`).texture;
        this.book.turningLeafFrontMat.map = this.getBakedSurface(`page-${fromR}`).texture;
        this.book.turningLeafBackMat.map = this.getBakedSurface(`page-${toL}`).texture;
      } else {
        this.book.leftPageMat.map = this.getBakedSurface(`page-${toL}`).texture;
        this.book.rightPageMat.map = this.getBakedSurface(`page-${fromR}`).texture;
        this.book.turningLeafFrontMat.map = this.getBakedSurface(`page-${toR}`).texture;
        this.book.turningLeafBackMat.map = this.getBakedSurface(`page-${fromL}`).texture;
      }
      this.book.turningLeafFrontMat.needsUpdate = true;
      this.book.turningLeafBackMat.needsUpdate = true;
    } else {
      this.book.leftPageMat.map = this.getBakedSurface(`page-${leftIdx}`).texture;
      this.book.rightPageMat.map = this.getBakedSurface(`page-${rightIdx}`).texture;
      this.book.frontCoverInsideMat.map = this.getBakedSurface(`page-${leftIdx}`).texture;
      this.book.frontCoverInsideMat.needsUpdate = true;
    }

    this.book.leftPageMat.needsUpdate = true;
    this.book.rightPageMat.needsUpdate = true;
    this.book.wallFlapFrontMat.map = this.getBakedSurface('wall-front').texture;
    this.book.wallFlapFrontMat.needsUpdate = true;
    this.book.wallFlapBackMat.map = this.getBakedSurface('wall-back').texture;
    this.book.wallFlapBackMat.needsUpdate = true;
    this.book.closingCardMat.map = this.getBakedSurface('closing-card').texture;
    this.book.closingCardMat.needsUpdate = true;

    // Adaptive page block stack heights per spread 1..7
    const tNorm = (this.targetSpread - 1) / 6;
    const leftThick = 0.045 + tNorm * 0.11;
    const rightThick = 0.155 - tNorm * 0.11;
    this.book.leftPageBlockSide.scale.y = leftThick;
    this.book.leftPageBlockSide.position.y = leftThick * 0.5;
    this.book.leftPageSurface.position.y = leftThick + 0.008;

    this.book.rightPageBlockSide.scale.y = rightThick;
    this.book.rightPageBlockSide.position.y = rightThick * 0.5;
    this.book.rightPageSurface.position.y = rightThick + 0.008;

    this.book.staplesGroup.position.y =
      BOOK_DIMS.COVER_THICK + 0.02 + Math.max(leftThick, rightThick) + 0.005;

    // Show/hide 3D protruding stack tabs dynamically per visible spread
    const visibleSpread = this.flipAnim?.active ? this.targetSpread : activeSpread;
    const showCoverOnly = this.targetView === 'cover' && this.coverProgress < 0.15;
    const showBackOnly = this.targetView === 'back';

    for (const tab of this.book.tabs) {
      if (showBackOnly) {
        tab.mesh.visible = tab.id === 'chennai' || tab.id === 'admit';
        tab.mesh.position.x = -2.95;
        continue;
      }

      if (showCoverOnly) {
        tab.mesh.visible = true;
        tab.mesh.position.x =
          tab.id === 'mv3' || tab.id === 'hello' ? 4.16 : 2.95;
      } else if (visibleSpread < tab.owningSpread) {
        tab.mesh.visible = true;
        tab.mesh.position.x =
          tab.id === 'mv3' || tab.id === 'hello' ? 4.16 : 2.95;
      } else if (visibleSpread > tab.owningSpread) {
        tab.mesh.visible = true;
        tab.mesh.position.x =
          tab.id === 'mv3' || tab.id === 'hello' ? -4.16 : -2.95;
      } else {
        // When currently resting on the owning spread, hide external stack tab if already baked cleanly on the spread, or keep protruding cleanly at page height!
        tab.mesh.visible = tab.id !== 'chennai' && tab.id !== 'admit';
        tab.mesh.position.x =
          tab.id === 'mv3' || tab.id === 'hello' ? 4.16 : 2.95;
      }
    }
  }

  private applyKinematics(dt: number): void {
    const coverTarget = this.targetView === 'open' ? 1 : 0;
    const backTarget = this.targetView === 'back' ? 1 : 0;
    const wallTarget = this.targetWallOpen ? 1 : 0;

    this.coverProgress = THREE.MathUtils.damp(this.coverProgress, coverTarget, 7.2, dt);
    this.backModeMix = THREE.MathUtils.damp(this.backModeMix, backTarget, 7.2, dt);
    this.wallProgress = THREE.MathUtils.damp(this.wallProgress, wallTarget, 8.2, dt);
    this.uvCurrent = THREE.MathUtils.damp(this.uvCurrent, this.uvTarget, 6.5, dt);

    if (Math.abs(this.coverProgress - coverTarget) < 0.002) this.coverProgress = coverTarget;
    if (Math.abs(this.backModeMix - backTarget) < 0.002) this.backModeMix = backTarget;
    if (Math.abs(this.wallProgress - wallTarget) < 0.002) this.wallProgress = wallTarget;

    // Gentle desk camera parallax damping
    this.parallaxCurrent.x = THREE.MathUtils.damp(
      this.parallaxCurrent.x,
      this.parallaxTarget.x,
      6,
      dt
    );
    this.parallaxCurrent.y = THREE.MathUtils.damp(
      this.parallaxCurrent.y,
      this.parallaxTarget.y,
      6,
      dt
    );
    const rect = this.container.getBoundingClientRect();
    this.updateCameraFraming(
      Math.max(320, rect.width || window.innerWidth),
      Math.max(320, rect.height || window.innerHeight)
    );

    // Sunlit Desk & UV blacklight intensity
    this.deskUniforms.uTime.value = this.elapsedTime;
    this.deskUniforms.uUvMix.value = this.uvCurrent;
    this.uvLight.intensity = this.uvCurrent * 2.4;
    this.sunLight.intensity = 2.08 - this.uvCurrent * 0.95;
    this.hemiLight.intensity = 1.08 - this.uvCurrent * 0.55;

    // Front Cover Hinge Rotation (0 -> +PI) + smooth lower onto desk as open cover board
    const coverTheta = this.coverProgress * Math.PI;
    const paperTopY = BOOK_DIMS.COVER_THICK + 0.02;
    const closedCoverY = paperTopY + 0.165;
    const openCoverY = BOOK_DIMS.COVER_THICK + 0.018;
    this.book.frontCoverPivot.rotation.z = coverTheta;
    this.book.frontCoverPivot.position.y =
      THREE.MathUtils.lerp(closedCoverY, openCoverY, this.coverProgress) +
      Math.sin(coverTheta) * 0.24;
    this.book.spineGroup.rotation.z = coverTheta * 0.5;

    // Hide left stack while front cover is resting nearly shut
    this.book.leftStackGroup.visible =
      this.coverProgress > 0.32 && this.backModeMix < 0.5;
    this.book.staplesGroup.visible =
      this.coverProgress > 0.45 && this.backModeMix < 0.5;

    // Book Horizontal Centering across Closed Cover / Open Spread / Unfolded Wall / Back Ending
    const openOffset = -this.wallProgress * 1.65;
    const closedOffset = -BOOK_DIMS.COVER_W * 0.5;
    const backBookOffset = -0.22;
    const targetBookX =
      this.backModeMix > 0.02
        ? THREE.MathUtils.lerp(openOffset, backBookOffset, this.backModeMix)
        : THREE.MathUtils.lerp(closedOffset, openOffset, this.coverProgress);

    this.bookOffsetX = THREE.MathUtils.damp(this.bookOffsetX, targetBookX, 7.5, dt);
    this.book.bookGroup.position.x = this.bookOffsetX;
    this.book.bookGroup.rotation.z = this.backModeMix * Math.PI;
    this.book.bookGroup.position.y = this.backModeMix * 0.36;

    // Closing gift card entrance
    this.book.closingCardGroup.visible = this.backModeMix > 0.05;
    this.book.closingCardGroup.position.x = THREE.MathUtils.lerp(4.5, 2.28, this.backModeMix);

    // Interior S-Curve Page Flip Animation
    let flipActive = false;
    if (this.flipAnim?.active) {
      flipActive = true;
      this.flipAnim.progress = Math.min(1, this.flipAnim.progress + dt * 2.15);
      const ease =
        this.flipAnim.progress < 0.5
          ? 4 * this.flipAnim.progress * this.flipAnim.progress * this.flipAnim.progress
          : 1 - Math.pow(-2 * this.flipAnim.progress + 2, 3) / 2;

      const uProg = this.flipAnim.direction === 'next' ? ease : 1 - ease;
      this.book.turningLeafUniforms.uProgress.value = uProg;
      this.book.turningLeafMesh.visible = true;
      this.book.turningLeafBackMesh.visible = true;

      if (this.flipAnim.progress >= 1) {
        this.flipAnim.active = false;
        this.displayedSpread = this.flipAnim.toSpread;
        this.flipAnim = null;
        this.book.turningLeafMesh.visible = false;
        this.book.turningLeafBackMesh.visible = false;
        this.syncStaticBookTextures();
      }
    } else {
      this.book.turningLeafMesh.visible = false;
      this.book.turningLeafBackMesh.visible = false;
    }

    // Spread 2 "THE WALL" 3D Flap curl state
    const showWall =
      this.targetView === 'open' &&
      this.targetSpread === 2 &&
      this.coverProgress > 0.94 &&
      !flipActive;
    this.book.wallFlapGroup.visible = showWall;
    if (showWall) {
      this.book.wallFlapUniforms.uProgress.value = this.wallProgress;
    }
  }

  private startLoop(): void {
    const tick = (now: number) => {
      if (this.disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.elapsedTime += dt;

      this.applyKinematics(dt);
      this.renderer.render(this.scene, this.camera);

      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  public dispose(): void {
    this.disposed = true;
    if (this.rafId !== null) window.cancelAnimationFrame(this.rafId);
    window.removeEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.removeEventListener('click', this.handleCanvasClick);
    this.resizeObserver.disconnect();

    this.bakedSurfaces.forEach((entry) => entry.texture.dispose());
    this.bakedSurfaces.clear();
    this.placeholderFrontMap.dispose();
    this.placeholderBackMap.dispose();
    this.leatherMaps.dispose();
    this.paperMaps.dispose();
    this.cuttingMatMaps.dispose();
    this.book.dispose();
    this.envRenderTarget.dispose();
    this.pmremGenerator.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
