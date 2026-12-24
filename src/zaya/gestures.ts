import type { Direction } from './layout';

const DRAG_SLOP = 10;
const DRAG_SPAN = 0.45;
const DOUBLE_TAP_MS = 300;
const DOUBLE_TAP_PX = 36;
const TEXT_TAP_MS = 220;

export interface GestureHandlers {
  isZoomed: () => boolean;
  canZoom?: () => boolean;
  isInteractive: () => boolean;
  isBusy: () => boolean;
  direction: () => Direction;
  onTap: (forward: boolean) => void;
  onDragStart: (forward: boolean) => Promise<boolean> | boolean;
  onDragMove: (progress: number) => void;
  onDragEnd: (progress: number, velocity: number) => void;
  onPan: (dx: number, dy: number) => void;
  onZoomAt: (factor: number, x: number, y: number) => void;
  onDoubleTap: (x: number, y: number) => void;
  onOrbit?: (dx: number, dy: number) => void;
  onOrbitReset?: () => void;
}

interface DragState {
  id: number;
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  time: number;
  width: number;
  forward: boolean;
  onText: boolean;
  orbit: boolean;
  moved: boolean;
  preview: Promise<boolean> | null;
  previewing?: boolean;
  progress: number;
  velocity: number;
}

export class Gestures {
  stage: HTMLElement;
  on: GestureHandlers;
  pointers: Map<number, { x: number; y: number }>;
  drag: DragState | null;
  pinch: { distance: number; centre: { x: number; y: number } } | null;
  lastTap: { x: number; y: number; time: number } | null;
  pendingTap: number | null;
  disposed: boolean;
  private onContextMenu: (e: MouseEvent) => void;

  constructor(stage: HTMLElement, handlers: GestureHandlers) {
    this.stage = stage;
    this.on = handlers;
    this.pointers = new Map();
    this.drag = null;
    this.pinch = null;
    this.lastTap = null;
    this.pendingTap = null;
    this.disposed = false;

    this.onPointerDown = this.onPointerDown.bind(this);
    this.onPointerMove = this.onPointerMove.bind(this);
    this.onPointerUp = this.onPointerUp.bind(this);
    this.onWheel = this.onWheel.bind(this);
    this.onDoubleClick = this.onDoubleClick.bind(this);
    this.onContextMenu = (e: MouseEvent) => {
      if (this.on.isInteractive()) e.preventDefault();
    };

    stage.addEventListener('pointerdown', this.onPointerDown);
    stage.addEventListener('pointermove', this.onPointerMove);
    stage.addEventListener('pointerup', this.onPointerUp);
    stage.addEventListener('pointercancel', this.onPointerUp);
    stage.addEventListener('wheel', this.onWheel, { passive: false });
    stage.addEventListener('dblclick', this.onDoubleClick);
    stage.addEventListener('contextmenu', this.onContextMenu);
  }

  local(event: { clientX: number; clientY: number }) {
    const rect = this.stage.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
      width: Math.max(1, rect.width),
    };
  }

  forwardSide(fraction: number): boolean {
    const rightHalf = fraction >= 0.5;
    return this.on.direction() === 'rtl' ? !rightHalf : rightHalf;
  }

  onPointerDown(event: PointerEvent): void {
    if (this.disposed || !this.on.isInteractive()) return;
    if (event.button && event.button !== 2) return;
    const orbit = !!(event.shiftKey || event.button === 2);
    this.cancelPendingTap();
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (this.pointers.size >= 2) {
      if (this.drag) this.endDrag(null);
      if (this.on.canZoom?.()) {
        this.pinch = { distance: this.spread(), centre: this.centre() };
      }
      return;
    }

    const point = this.local(event);
    const target = event.target as HTMLElement | null;
    const onText = !!target && !!target.closest && !!target.closest('.zn-textlayer span');

    if (!onText) {
      if (event.cancelable) event.preventDefault();
      const selection = typeof window.getSelection === 'function' ? window.getSelection() : null;
      if (selection && !selection.isCollapsed) selection.removeAllRanges();
    }

    this.drag = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastY: event.clientY,
      time: event.timeStamp || performance.now(),
      width: point.width,
      forward: this.forwardSide(point.x / point.width),
      onText,
      orbit,
      moved: false,
      preview: null,
      progress: 0,
      velocity: 0,
    };

    if (!onText) {
      try {
        this.stage.setPointerCapture(event.pointerId);
      } catch {
        // Ignore capture failure
      }
    }
  }

  onPointerMove(event: PointerEvent): void {
    if (this.disposed) return;
    const tracked = this.pointers.get(event.pointerId);
    if (!tracked) return;
    tracked.x = event.clientX;
    tracked.y = event.clientY;

    if (this.pinch && this.pointers.size >= 2) {
      if (!this.on.canZoom?.()) {
        this.pinch = null;
        return;
      }
      const distance = this.spread();
      const centre = this.centre();
      if (this.pinch.distance > 0 && distance > 0) {
        const rect = this.stage.getBoundingClientRect();
        this.on.onZoomAt(distance / this.pinch.distance, centre.x - rect.left, centre.y - rect.top);
      }
      if (this.on.isZoomed()) {
        this.on.onPan(centre.x - this.pinch.centre.x, centre.y - this.pinch.centre.y);
      }
      this.pinch = { distance, centre };
      return;
    }

    const drag = this.drag;
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) < DRAG_SLOP) return;
    drag.moved = true;

    if (drag.orbit && !this.on.isZoomed()) {
      this.on.onOrbit?.(0, event.clientY - drag.lastY);
      drag.lastX = event.clientX;
      drag.lastY = event.clientY;
      return;
    }

    if (this.on.isZoomed()) {
      this.on.onPan(event.clientX - drag.lastX, event.clientY - drag.lastY);
      drag.lastX = event.clientX;
      drag.lastY = event.clientY;
      return;
    }

    if (drag.onText) return;
    if (!drag.preview) {
      drag.startX = event.clientX;
      drag.startY = event.clientY;
      drag.lastX = event.clientX;
      drag.lastY = event.clientY;
      drag.time = event.timeStamp || performance.now();
      drag.preview = Promise.resolve(this.on.onDragStart(drag.forward)).then((ok) => {
        drag.previewing = !!ok;
        return !!ok;
      });
      return;
    }

    const sign = this.on.direction() === 'rtl' ? -1 : 1;
    const travel = (drag.forward ? -dx : dx) * sign;
    const progress = Math.max(0, Math.min(1, travel / (drag.width * DRAG_SPAN)));
    const now = event.timeStamp || performance.now();
    const elapsed = Math.max(1, now - drag.time);
    drag.velocity = ((progress - drag.progress) / elapsed) * 1000;
    drag.progress = progress;
    drag.time = now;
    drag.lastX = event.clientX;
    drag.lastY = event.clientY;
    drag.preview.then((ok) => {
      if (ok && this.drag === drag) this.on.onDragMove(progress);
    });
  }

  onPointerUp(event: PointerEvent): void {
    if (this.disposed) return;
    this.pointers.delete(event.pointerId);
    if (this.pointers.size < 2) this.pinch = null;
    const drag = this.drag;
    if (!drag || event.pointerId !== drag.id) return;
    try {
      this.stage.releasePointerCapture(event.pointerId);
    } catch {
      // Ignore
    }
    this.endDrag(event);
  }

  endDrag(event: PointerEvent | null): void {
    const drag = this.drag;
    if (!drag) return;
    this.drag = null;
    if (drag.preview) {
      drag.preview.then((ok) => {
        if (ok) this.on.onDragEnd(drag.progress, drag.velocity);
      });
      return;
    }
    if (!event || drag.moved) return;
    if (drag.onText) {
      const selection = typeof window.getSelection === 'function' ? window.getSelection() : null;
      if (selection && !selection.isCollapsed) return;
    }
    if (this.isDoubleTap(event)) return;
    if (this.on.isZoomed()) return;
    if (drag.onText) {
      this.deferTap(drag.forward);
      return;
    }
    if (!this.on.isBusy()) this.on.onTap(drag.forward);
  }

  deferTap(forward: boolean): void {
    this.cancelPendingTap();
    this.pendingTap = window.setTimeout(() => {
      this.pendingTap = null;
      if (this.disposed || this.on.isBusy() || this.on.isZoomed()) return;
      const selection = typeof window.getSelection === 'function' ? window.getSelection() : null;
      if (selection && !selection.isCollapsed) return;
      this.on.onTap(forward);
    }, TEXT_TAP_MS);
  }

  cancelPendingTap(): void {
    if (this.pendingTap == null) return;
    window.clearTimeout(this.pendingTap);
    this.pendingTap = null;
  }

  isDoubleTap(event: PointerEvent): boolean {
    if (event.pointerType === 'mouse' || !this.on.canZoom?.()) return false;
    const now = event.timeStamp || performance.now();
    const last = this.lastTap;
    this.lastTap = { x: event.clientX, y: event.clientY, time: now };
    if (!last || now - last.time > DOUBLE_TAP_MS) return false;
    if (Math.hypot(event.clientX - last.x, event.clientY - last.y) > DOUBLE_TAP_PX) return false;
    this.lastTap = null;
    const point = this.local(event);
    this.on.onDoubleTap(point.x, point.y);
    return true;
  }

  spread(): number {
    const [a, b] = Array.from(this.pointers.values());
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  }

  centre(): { x: number; y: number } {
    const [a, b] = Array.from(this.pointers.values());
    if (!a || !b) return { x: 0, y: 0 };
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  }

  onWheel(event: WheelEvent): void {
    if (this.disposed || !this.on.isInteractive()) return;
    if (!this.on.canZoom?.()) {
      if (event.ctrlKey && event.cancelable) event.preventDefault();
      return;
    }
    event.preventDefault();
    const factor = Math.exp(-event.deltaY / 1000);
    const point = this.local(event);
    this.on.onZoomAt(factor, point.x, point.y);
  }

  onDoubleClick(event: MouseEvent): void {
    if (this.disposed || !this.on.isInteractive()) return;
    this.cancelPendingTap();
    const selection = typeof window.getSelection === 'function' ? window.getSelection() : null;
    if (selection && !selection.isCollapsed) return;
    const point = this.local(event);
    if (event.shiftKey && typeof this.on.onOrbitReset === 'function') {
      this.on.onOrbitReset();
      return;
    }
    if (!this.on.canZoom?.()) return;
    this.on.onDoubleTap(point.x, point.y);
  }

  dispose(): void {
    this.disposed = true;
    this.cancelPendingTap();
    this.stage.removeEventListener('pointerdown', this.onPointerDown);
    this.stage.removeEventListener('pointermove', this.onPointerMove);
    this.stage.removeEventListener('pointerup', this.onPointerUp);
    this.stage.removeEventListener('pointercancel', this.onPointerUp);
    this.stage.removeEventListener('wheel', this.onWheel);
    this.stage.removeEventListener('dblclick', this.onDoubleClick);
    this.stage.removeEventListener('contextmenu', this.onContextMenu);
    this.pointers.clear();
  }
}
