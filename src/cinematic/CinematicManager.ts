import { Scene, Camera } from '@babylonjs/core';

export class CinematicManager {
  private scene: Scene;
  private camera: Camera;

  public isPlaying: boolean = false;

  private overlayEl!: HTMLElement;
  private videoEl: HTMLVideoElement | null = null;
  private skipBtnEl!: HTMLElement;
  private onCompleteCallback?: () => void;

  constructor(scene: Scene, camera: Camera) {
    this.scene = scene;
    this.camera = camera;
    this.createCinematicDOM();
  }

  private createCinematicDOM() {
    let el = document.getElementById('cinematic-overlay');
    if (!el) {
      el = document.createElement('div');
      el.id = 'cinematic-overlay';
      el.className = 'cinematic-overlay hidden';
      el.innerHTML = `
        <div id="cinematic-video-wrapper" class="cinematic-video-wrapper"></div>
        <div class="cinematic-hud-controls">
          <button id="btn-skip-cinematic" class="cinematic-skip-btn">SKIP [SPACE / ESC] ❯❯</button>
        </div>
      `;
      document.body.appendChild(el);
    }
    this.overlayEl = el;
    this.skipBtnEl = document.getElementById('btn-skip-cinematic')!;

    this.skipBtnEl.onclick = (e) => {
      e.stopPropagation();
      this.skipCinematic();
    };

    window.addEventListener('keydown', (e) => {
      if (this.isPlaying && (e.code === 'Space' || e.code === 'Escape' || e.code === 'Enter')) {
        this.skipCinematic();
      }
    });
  }

  /**
   * Begins intro cinematic video playback when user clicks START MISSION.
   * On finish or skip, calls onComplete to start Level 1 gameplay.
   */
  public startIntroCinematic(onComplete: () => void) {
    this.isPlaying = true;
    this.onCompleteCallback = onComplete;
    this.overlayEl.classList.remove('hidden');

    const wrapper = document.getElementById('cinematic-video-wrapper');
    if (!wrapper) {
      this.finishCinematic();
      return;
    }

    // Clean any prior video instances
    wrapper.innerHTML = '';

    // Create standard full-screen HTML5 video element
    const video = document.createElement('video');
    video.id = 'cinematic-intro-video';
    video.className = 'cinematic-video';
    video.autoplay = true;
    video.playsInline = true;
    video.controls = false;
    video.muted = false; // Immersive audio
    video.preload = 'auto';

    const videoPaths = [
      '/assets/cinematic/neon_guardian_intro.mp4',
      '/assets/Cinematic/neon_guardian_intro.mp4',
      '/assets/Cinematic/WhatsApp Video 2026-08-22 at 4.53.18 AM.mp4',
      '/neon_guardian_intro.mp4'
    ];

    let currentSourceIdx = 0;
    video.src = videoPaths[currentSourceIdx];

    // Handle end of video -> transition to Level 1
    video.onended = () => {
      console.log('[CinematicManager] Video completed. Starting Level 1.');
      this.finishCinematic();
    };

    // Safe error fallback
    video.onerror = () => {
      currentSourceIdx++;
      if (currentSourceIdx < videoPaths.length) {
        console.warn(`[CinematicManager] Trying alternative path: ${videoPaths[currentSourceIdx]}`);
        video.src = videoPaths[currentSourceIdx];
        video.play().catch(() => {});
      } else {
        console.warn('[CinematicManager] Video failed to load. Falling back to Level 1 gameplay.');
        this.finishCinematic();
      }
    };

    wrapper.appendChild(video);
    this.videoEl = video;

    // Start video playback
    const playPromise = video.play();
    if (playPromise !== undefined) {
      playPromise.catch((err) => {
        console.warn('[CinematicManager] Autoplay with audio was restricted, attempting fallback:', err);
        // If unmuted playback is blocked by browser policy, retry muted or provide click-to-start
        video.muted = true;
        video.play().catch(() => {
          this.finishCinematic();
        });
      });
    }
  }

  /**
   * Skips the cinematic immediately and proceeds to Level 1.
   */
  public skipCinematic() {
    if (!this.isPlaying) return;
    console.log('[CinematicManager] Cinematic Skipped by user.');
    this.finishCinematic();
  }

  /**
   * Cleans up video element, hides overlay, and invokes the Level 1 gameplay start callback.
   */
  private finishCinematic() {
    if (!this.isPlaying) return;
    this.isPlaying = false;

    // Dispose video cleanly to free memory and audio resources
    if (this.videoEl) {
      this.videoEl.pause();
      this.videoEl.removeAttribute('src');
      this.videoEl.load();
      this.videoEl.remove();
      this.videoEl = null;
    }

    const wrapper = document.getElementById('cinematic-video-wrapper');
    if (wrapper) {
      wrapper.innerHTML = '';
    }

    this.overlayEl.classList.add('hidden');

    console.log('[CinematicManager] Handing over control to Level 1 gameplay.');
    if (this.onCompleteCallback) {
      const cb = this.onCompleteCallback;
      this.onCompleteCallback = undefined;
      cb();
    }
  }
}

