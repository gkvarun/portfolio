export class PageSound {
  enabled: boolean;
  url: string;
  volume: number;
  pool: HTMLAudioElement[];
  next: number;
  broken: boolean;

  constructor(opts: { enabled?: boolean; url?: string; volume?: number } = {}) {
    this.enabled = !!opts.enabled && !!opts.url;
    this.url = opts.url || '';
    this.volume = typeof opts.volume === 'number' ? Math.max(0, Math.min(1, opts.volume)) : 0.45;
    this.pool = [];
    this.next = 0;
    this.broken = false;
    if (this.enabled) this.prepare();
  }

  prepare(): void {
    if (this.pool.length || this.broken || !this.url) return;
    for (let i = 0; i < 3; i++) {
      const audio = new Audio(this.url);
      audio.preload = 'auto';
      audio.volume = this.volume;
      audio.addEventListener('error', () => {
        this.broken = true;
      });
      this.pool.push(audio);
    }
  }

  play(): void {
    if (!this.enabled || this.broken) return;
    this.prepare();
    if (!this.pool.length) return;
    const audio = this.pool[this.next % this.pool.length];
    this.next++;
    try {
      audio.currentTime = 0;
      const started = audio.play();
      if (started && typeof started.catch === 'function') started.catch(() => {});
    } catch {
      // Autoplay restriction before interaction is safe to ignore
    }
  }

  setEnabled(on: boolean): void {
    this.enabled = !!on && !!this.url;
    if (this.enabled) this.prepare();
  }

  setUrl(url: string): void {
    if (url === this.url) return;
    this.disposePool();
    this.url = url;
    this.broken = false;
    if (this.enabled) this.prepare();
  }

  private disposePool(): void {
    this.pool.forEach((a) => {
      try {
        a.pause();
        a.src = '';
      } catch {
        // Ignore
      }
    });
    this.pool = [];
  }

  dispose(): void {
    this.disposePool();
    this.enabled = false;
  }
}
