import type { AmbientSoundChoice, SoundSettings } from "./storage-repository";

export type AmbientSoundStatus = "off" | "needs-tap" | "playing";

type SoundStatusListener = (status: AmbientSoundStatus) => void;

type AudioSessionNavigator = Navigator & {
  audioSession?: {
    type: string;
  };
};

export interface AmbientTrackInfo {
  id: AmbientSoundChoice;
  label: string;
  description: string;
  src: string;
}

export const AMBIENT_TRACKS: Record<AmbientSoundChoice, AmbientTrackInfo> = {
  "gentle-rain": {
    id: "gentle-rain",
    label: "Gentle Rain",
    description: "Soft steady rainfall for calm reading and writing",
    src: "/sounds/gentle-rain.mp3",
  },
  "heavy-rain": {
    id: "heavy-rain",
    label: "Heavy Rain",
    description: "Full steady downpour to mask background noise",
    src: "/sounds/heavy-rain.mp3",
  },
  library: {
    id: "library",
    label: "Library",
    description: "Quiet reading room ambience",
    src: "/sounds/library.mp3",
  },
};

export function getAmbientTrackLabel(choice: AmbientSoundChoice): string {
  return AMBIENT_TRACKS[choice]?.label ?? "Gentle Rain";
}

let libraryAvailabilityCache: boolean | null = null;

/**
 * Checks whether /sounds/library.mp3 exists in /public/sounds.
 * Returns false if missing so Settings hides the Library option automatically.
 */
export async function checkLibrarySoundAvailable(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if (libraryAvailabilityCache !== null) return libraryAvailabilityCache;
  try {
    const res = await fetch("/sounds/library.mp3", { method: "HEAD" });
    const ct = res.headers.get("content-type") ?? "";
    const ok = res.ok && (ct.includes("audio") || ct.includes("octet-stream") || ct === "");
    libraryAvailabilityCache = ok;
    return ok;
  } catch {
    libraryAvailabilityCache = false;
    return false;
  }
}

function setPlaybackAudioSession() {
  if (typeof navigator === "undefined") return;
  const nav = navigator as AudioSessionNavigator;
  if (nav.audioSession) {
    try {
      nav.audioSession.type = "playback";
    } catch {
      // ignore unsupported browsers
    }
  }
}

function clampVolume(volume: number): number {
  if (!Number.isFinite(volume)) return 0.45;
  return Math.min(1, Math.max(0, volume));
}

/**
 * Streams real recorded MP3 tracks (/sounds/gentle-rain.mp3, /sounds/heavy-rain.mp3,
 * and optional /sounds/library.mp3) through a persistent HTMLAudioElement connected
 * to a Web Audio GainNode so:
 *  - iPhone Safari volume slider works via GainNode (audio.volume is read-only on iOS)
 *  - iPhone silent mode does not mute playback (navigator.audioSession.type = "playback")
 *  - Low-RAM phones stream smoothly without decoding huge PCM buffers
 *  - No autoplay on reload ("Tap to play" prompt until tapped)
 *  - Automatic recovery after switching apps or locking the phone screen
 */
class AmbientSoundEngine {
  private audioEl: HTMLAudioElement | null = null;
  private audioCtx: AudioContext | null = null;
  private mediaSource: MediaElementAudioSourceNode | null = null;
  private masterGain: GainNode | null = null;
  private useWebAudioGain = false;

  private loadedChoice: AmbientSoundChoice | null = null;
  private desiredSettings: SoundSettings | null = null;
  private status: AmbientSoundStatus = "off";
  private listeners = new Set<SoundStatusListener>();
  private lifecycleBound = false;
  private gestureRecoveryBound = false;
  private intentionalPause = false;

  public getStatus(): AmbientSoundStatus {
    return this.status;
  }

  public subscribe(listener: SoundStatusListener): () => void {
    this.listeners.add(listener);
    listener(this.status);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emitStatus(next: AmbientSoundStatus) {
    if (this.status === next) return;
    this.status = next;
    this.listeners.forEach((fn) => fn(next));
  }

  /**
   * Called once on hydration after a page reload.
   * Never auto-plays audio on load; marks status as "needs-tap" when sound is enabled.
   */
  public hydrateWithoutAutoplay(settings: SoundSettings) {
    this.desiredSettings = { ...settings };
    this.bindLifecycleListeners();
    if (!settings.enabled || settings.volume <= 0) {
      this.pauseElementOnly();
      this.emitStatus("off");
      return;
    }
    if (this.audioEl && !this.audioEl.paused && this.loadedChoice === settings.choice) {
      this.emitStatus("playing");
    } else {
      this.emitStatus("needs-tap");
    }
  }

  /**
   * Must be invoked synchronously inside a user tap/click/input handler.
   * Sets playback audio session, prepares GainNode routing, loads the chosen MP3 track,
   * and starts playback cleanly within the same user gesture.
   */
  public applyFromUserGesture(settings: SoundSettings) {
    this.desiredSettings = { ...settings };
    this.bindLifecycleListeners();

    if (!settings.enabled || settings.volume <= 0) {
      this.stopAll();
      return;
    }

    const audio = this.ensureAudioPipelineFromGesture();
    if (!audio) {
      this.emitStatus("off");
      return;
    }

    this.unbindGestureRecovery();
    this.applyGainValue(settings.volume);

    const track = AMBIENT_TRACKS[settings.choice] ?? AMBIENT_TRACKS["gentle-rain"];
    const needsTrackSwitch = this.loadedChoice !== track.id || !audio.getAttribute("src");

    if (needsTrackSwitch) {
      this.intentionalPause = true;
      try {
        audio.pause();
      } catch {
        // ignore
      }
      audio.src = track.src;
      audio.loop = true;
      this.loadedChoice = track.id;
      try {
        audio.load();
      } catch {
        // ignore
      }
    }

    this.intentionalPause = false;

    if (this.audioCtx && this.audioCtx.state !== "running") {
      try {
        void this.audioCtx.resume().catch(() => {});
      } catch {
        // ignore
      }
    }

    try {
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === "function") {
        playPromise
          .then(() => {
            if (!this.desiredSettings?.enabled) {
              this.pauseElementOnly();
              this.emitStatus("off");
              return;
            }
            this.applyGainValue(this.desiredSettings.volume);
            this.emitStatus("playing");
          })
          .catch(() => {
            if (this.desiredSettings?.enabled) {
              this.emitStatus("needs-tap");
              this.bindGestureRecovery();
            }
          });
      } else {
        this.emitStatus("playing");
      }
    } catch {
      if (this.desiredSettings?.enabled) {
        this.emitStatus("needs-tap");
        this.bindGestureRecovery();
      }
    }
  }

  /**
   * Synchronously resumes playback from a "Tap to play" button or recovery gesture.
   */
  public resumeFromUserGesture(fallbackSettings?: SoundSettings) {
    const target = fallbackSettings ?? this.desiredSettings;
    if (!target || !target.enabled || target.volume <= 0) {
      this.stopAll();
      return;
    }
    this.applyFromUserGesture(target);
  }

  /**
   * Updates only the GainNode (or fallback audio.volume) smoothly without restarting the track.
   */
  public setVolumeFromGesture(settings: SoundSettings) {
    this.desiredSettings = { ...settings };
    if (!settings.enabled || settings.volume <= 0) {
      this.applyGainValue(0);
      this.stopAll();
      return;
    }

    if (this.audioEl && !this.audioEl.paused && this.loadedChoice === settings.choice) {
      setPlaybackAudioSession();
      if (this.audioCtx && this.audioCtx.state !== "running") {
        try {
          void this.audioCtx.resume().catch(() => {});
        } catch {
          // ignore
        }
      }
      this.applyGainValue(settings.volume);
      this.emitStatus("playing");
      return;
    }

    // Start cleanly inside this user gesture if not currently playing
    this.applyFromUserGesture(settings);
  }

  private applyGainValue(volume: number) {
    const clamped = clampVolume(volume);
    if (this.useWebAudioGain && this.masterGain && this.audioCtx) {
      try {
        this.masterGain.gain.cancelScheduledValues(this.audioCtx.currentTime);
        this.masterGain.gain.setTargetAtTime(clamped, this.audioCtx.currentTime, 0.03);
      } catch {
        this.masterGain.gain.value = clamped;
      }
      if (this.audioEl) {
        try {
          this.audioEl.volume = 1;
        } catch {
          // read-only on iOS Safari
        }
      }
      return;
    }

    if (this.audioEl) {
      try {
        this.audioEl.volume = clamped;
      } catch {
        // read-only on iOS Safari
      }
    }
  }

  private ensureAudioPipelineFromGesture(): HTMLAudioElement | null {
    if (typeof window === "undefined" || typeof Audio === "undefined") return null;

    setPlaybackAudioSession();

    if (!this.audioEl) {
      const audio = new Audio();
      audio.loop = true;
      audio.preload = "none";
      audio.setAttribute("playsinline", "");
      audio.setAttribute("webkit-playsinline", "");
      audio.addEventListener("playing", () => {
        if (this.desiredSettings?.enabled) {
          this.emitStatus("playing");
        }
      });
      audio.addEventListener("pause", () => {
        if (this.intentionalPause) return;
        if (this.desiredSettings?.enabled && this.desiredSettings.volume > 0) {
          this.emitStatus("needs-tap");
          this.bindGestureRecovery();
        }
      });
      audio.addEventListener("error", () => {
        // If optional library.mp3 fails to load, fall back cleanly to Gentle Rain
        if (this.loadedChoice === "library" && this.desiredSettings?.enabled) {
          this.loadedChoice = null;
          this.applyFromUserGesture({ ...this.desiredSettings, choice: "gentle-rain" });
        } else if (this.desiredSettings?.enabled) {
          this.emitStatus("needs-tap");
        }
      });
      this.audioEl = audio;
    }

    // Attach Web Audio GainNode once so iOS Safari volume slider works cleanly
    if (!this.mediaSource) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        try {
          if (!this.audioCtx || this.audioCtx.state === "closed") {
            this.audioCtx = new AudioCtx();
            this.bindContextStateListener(this.audioCtx);
          }
          if (!this.masterGain) {
            this.masterGain = this.audioCtx.createGain();
            this.masterGain.gain.value = clampVolume(this.desiredSettings?.volume ?? 0.45);
            this.masterGain.connect(this.audioCtx.destination);
          }
          this.mediaSource = this.audioCtx.createMediaElementSource(this.audioEl);
          this.mediaSource.connect(this.masterGain);
          this.useWebAudioGain = true;
        } catch {
          // Graceful fallback to direct HTMLAudioElement playback on quirky WebViews
          this.useWebAudioGain = false;
        }
      }
    }

    return this.audioEl;
  }

  private bindContextStateListener(ctx: AudioContext) {
    const onStateChange = () => {
      if (!this.desiredSettings?.enabled || this.desiredSettings.volume <= 0) {
        this.emitStatus("off");
        return;
      }
      const st = ctx.state as string;
      if (st === "running" && this.audioEl && !this.audioEl.paused) {
        this.emitStatus("playing");
      } else if (st === "suspended" || st === "interrupted") {
        // iOS Safari transitions to "interrupted" on screen lock / app switch / incoming call
        this.emitStatus("needs-tap");
        this.bindGestureRecovery();
      }
    };
    try {
      ctx.addEventListener("statechange", onStateChange);
    } catch {
      // ignore older engines
    }
  }

  private bindLifecycleListeners() {
    if (this.lifecycleBound || typeof window === "undefined" || typeof document === "undefined") {
      return;
    }
    this.lifecycleBound = true;

    const tryRecover = () => {
      if (document.visibilityState === "hidden") return;
      const desired = this.desiredSettings;
      if (!desired || !desired.enabled || desired.volume <= 0) return;
      if (!this.audioEl || !this.loadedChoice) {
        this.emitStatus("needs-tap");
        this.bindGestureRecovery();
        return;
      }

      setPlaybackAudioSession();

      const resumeAudio = () => {
        if (!this.audioEl || !this.desiredSettings?.enabled) return;
        if (!this.audioEl.paused && (!this.audioCtx || this.audioCtx.state === "running")) {
          this.emitStatus("playing");
          return;
        }
        this.intentionalPause = false;
        const p = this.audioEl.play();
        if (p && typeof p.then === "function") {
          p.then(() => {
            if (this.desiredSettings?.enabled) {
              this.applyGainValue(this.desiredSettings.volume);
              this.emitStatus("playing");
            }
          }).catch(() => {
            if (this.desiredSettings?.enabled) {
              this.emitStatus("needs-tap");
              this.bindGestureRecovery();
            }
          });
        }
      };

      if (this.audioCtx && this.audioCtx.state !== "running") {
        void this.audioCtx
          .resume()
          .then(resumeAudio)
          .catch(() => {
            if (this.desiredSettings?.enabled) {
              this.emitStatus("needs-tap");
              this.bindGestureRecovery();
            }
          });
      } else {
        resumeAudio();
      }
    };

    document.addEventListener("visibilitychange", tryRecover);
    window.addEventListener("pageshow", tryRecover);
    window.addEventListener("focus", tryRecover);
  }

  private onRecoveryGesture = () => {
    this.unbindGestureRecovery();
    if (
      this.desiredSettings?.enabled &&
      this.desiredSettings.volume > 0 &&
      this.status === "needs-tap"
    ) {
      this.applyFromUserGesture(this.desiredSettings);
    }
  };

  private bindGestureRecovery() {
    if (this.gestureRecoveryBound || typeof window === "undefined") return;
    this.gestureRecoveryBound = true;
    window.addEventListener("pointerdown", this.onRecoveryGesture, { passive: true, once: true });
    window.addEventListener("touchend", this.onRecoveryGesture, { passive: true, once: true });
  }

  private unbindGestureRecovery() {
    if (!this.gestureRecoveryBound || typeof window === "undefined") return;
    this.gestureRecoveryBound = false;
    window.removeEventListener("pointerdown", this.onRecoveryGesture);
    window.removeEventListener("touchend", this.onRecoveryGesture);
  }

  private pauseElementOnly() {
    this.intentionalPause = true;
    if (this.audioEl) {
      try {
        this.audioEl.pause();
      } catch {
        // ignore
      }
    }
  }

  public stopAll() {
    this.unbindGestureRecovery();
    this.pauseElementOnly();
    this.emitStatus("off");
  }
}

export const ambientSoundEngine = new AmbientSoundEngine();
