export class MediaPauser {
  private paused = false;
  private styleEl: HTMLStyleElement | null = null;
  private pausedMedia: HTMLMediaElement[] = [];
  private pausedAnimations: Animation[] = [];

  isPaused(): boolean {
    return this.paused;
  }

  toggle(): boolean {
    if (this.paused) {
      this.resume();
    } else {
      this.pause();
    }
    return this.paused;
  }

  pause(): void {
    if (this.paused) return;
    this.paused = true;

    const style = document.createElement('style');
    style.setAttribute('data-uicx-pause', 'true');
    style.textContent = `
      *, *::before, *::after {
        animation-play-state: paused !important;
        transition: none !important;
      }
    `;
    (document.head || document.documentElement).appendChild(style);
    this.styleEl = style;

    this.pausedMedia = [];
    document.querySelectorAll<HTMLMediaElement>('video, audio').forEach((media) => {
      if (!media.paused && !media.ended) {
        try {
          media.pause();
          this.pausedMedia.push(media);
        } catch {
          // Ignore playback restrictions
        }
      }
    });

    this.pausedAnimations = [];
    if (typeof document.getAnimations === 'function') {
      try {
        for (const anim of document.getAnimations()) {
          if (anim.playState === 'running') {
            anim.pause();
            this.pausedAnimations.push(anim);
          }
        }
      } catch {
        // Ignore animation API errors
      }
    }
  }

  resume(): void {
    if (!this.paused) return;
    this.paused = false;

    if (this.styleEl) {
      this.styleEl.remove();
      this.styleEl = null;
    }

    for (const media of this.pausedMedia) {
      try {
        const result = media.play();
        if (result && typeof result.catch === 'function') {
          void result.catch(() => {
            // Ignore async autoplay or detached-element errors
          });
        }
      } catch {
        // Ignore synchronous playback errors
      }
    }
    this.pausedMedia = [];

    for (const anim of this.pausedAnimations) {
      try {
        anim.play();
      } catch {
        // Ignore finished animation errors
      }
    }
    this.pausedAnimations = [];
  }
}
