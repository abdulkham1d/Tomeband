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
    src: "/sounds/gentle-rain.mp3?v=2",
  },
  "heavy-rain": {
    id: "heavy-rain",
    label: "Heavy Rain",
    description: "Full steady downpour to mask background noise",
    src: "/sounds/heavy-rain.mp3?v=2",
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
 * Trims ~80ms from both edges of a decoded MP3 AudioBuffer (eliminating any browser-specific
 * MP3 encoder/decoder padding) and wraps the tail into the head with a 2.5s equal-power
 * crossfade so native `source.loop = true` repeats seamlessly forever with zero gap or click.
 */
function buildSeamlessLoopBuffer(ctx: AudioContext, raw: AudioBuffer): AudioBuffer {
  const sr = raw.sampleRate;
  const trim = Math.round(sr * 0.08);
  const usable = raw.length - trim * 2;
  const overlap = Math.round(sr * 2.5);

  if (usable <= overlap * 3) {
    return raw;
  }

  const outLen = usable - overlap;
  const out = ctx.createBuffer(raw.numberOfChannels, outLen, sr);

  for (let ch = 0; ch < raw.numberOfChannels; ch++) {
    const src = raw.getChannelData(ch);
    const dst = out.getChannelData(ch);
    const startIdx = trim;
    const tailIdx = trim + outLen;

    for (let i = 0; i < outLen; i++) {
      if (i < overlap) {
        const u = i / overlap;
        const fadeOut = Math.cos(u * Math.PI * 0.5);
        const fadeIn = Math.sin(u * Math.PI * 0.5);
        dst[i] = src[tailIdx + i] * fadeOut + src[startIdx + i] * fadeIn;
      } else {
        dst[i] = src[startIdx + i];
      }
    }
  }

  return out;
}

/**
 * Plays real recorded rain MP3 tracks (/sounds/gentle-rain.mp3, /sounds/heavy-rain.mp3,
 * and optional /sounds/library.mp3) in a pure gapless hardware loop via Web Audio
 * AudioBufferSourceNode -> master GainNode so:
 *  - Rain repeats endlessly until the user stops it — zero pause, zero fade-out, zero gap
 *  - iPhone Safari volume slider works cleanly via GainNode (audio.volume is read-only on iOS)
 *  - iPhone silent mode does not mute playback (navigator.audioSession.type = "playback")
 *  - Only one track buffer is held in memory at a time
 *  - No autoplay on reload ("Tap to play" prompt until tapped)
 *  - Automatic recovery after switching apps or locking the phone screen
 */
class AmbientSoundEngine {
  private audioCtx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeSource: AudioBufferSourceNode | null = null;

  private decodedChoice: AmbientSoundChoice | null = null;
  private decodedBuffer: AudioBuffer | null = null;
  private loadedChoice: AmbientSoundChoice | null = null;
  private desiredSettings: SoundSettings | null = null;
  private status: AmbientSoundStatus = "off";
  private listeners = new Set<SoundStatusListener>();
  private lifecycleBound = false;
  private gestureRecoveryBound = false;
  private playbackGen = 0;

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

  private isCurrentlyPlaying(choice: AmbientSoundChoice): boolean {
    return (
      this.loadedChoice === choice &&
      this.activeSource !== null &&
      this.audioCtx !== null &&
      this.audioCtx.state === "running"
    );
  }

  /**
   * Called once on hydration after a page reload.
   * Never auto-plays audio on load; marks status as "needs-tap" when sound is enabled.
   */
  public hydrateWithoutAutoplay(settings: SoundSettings) {
    this.desiredSettings = { ...settings };
    this.bindLifecycleListeners();
    if (!settings.enabled || settings.volume <= 0) {
      this.stopSourceOnly();
      this.emitStatus("off");
      return;
    }
    if (this.isCurrentlyPlaying(settings.choice)) {
      this.emitStatus("playing");
    } else {
      this.emitStatus("needs-tap");
    }
  }

  /**
   * Must be invoked synchronously inside a user tap/click/input handler.
   */
  public applyFromUserGesture(settings: SoundSettings) {
    this.desiredSettings = { ...settings };
    this.bindLifecycleListeners();

    if (!settings.enabled || settings.volume <= 0) {
      this.stopAll();
      return;
    }

    setPlaybackAudioSession();
    this.unbindGestureRecovery();

    const ctx = this.ensureContextFromGesture();
    if (!ctx || !this.masterGain) {
      this.emitStatus("off");
      return;
    }

    this.applyMasterGainValue(settings.volume);
    const resumePromise = this.resumeContextSynchronously(ctx);
    const track = AMBIENT_TRACKS[settings.choice] ?? AMBIENT_TRACKS["gentle-rain"];

    // Already playing this exact track — just ensure AudioContext is running
    if (this.loadedChoice === track.id && this.activeSource) {
      this.handleResumePromise(ctx, resumePromise);
      return;
    }

    const gen = ++this.playbackGen;
    void this.loadAndLoopTrack(ctx, track, gen, resumePromise);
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
   * Updates only the GainNode volume smoothly without restarting the loop.
   */
  public setVolumeFromGesture(settings: SoundSettings) {
    this.desiredSettings = { ...settings };
    if (!settings.enabled || settings.volume <= 0) {
      this.applyMasterGainValue(0);
      this.stopAll();
      return;
    }

    if (this.isCurrentlyPlaying(settings.choice)) {
      setPlaybackAudioSession();
      this.applyMasterGainValue(settings.volume);
      this.emitStatus("playing");
      return;
    }

    this.applyFromUserGesture(settings);
  }

  private ensureContextFromGesture(): AudioContext | null {
    if (typeof window === "undefined") return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    try {
      if (!this.audioCtx || this.audioCtx.state === "closed") {
        this.audioCtx = new AudioCtx();
        this.masterGain = null;
        this.decodedBuffer = null;
        this.decodedChoice = null;
        this.bindContextStateListener(this.audioCtx);
      }
      if (!this.masterGain) {
        this.masterGain = this.audioCtx.createGain();
        this.masterGain.gain.value = clampVolume(this.desiredSettings?.volume ?? 0.45);
        this.masterGain.connect(this.audioCtx.destination);
      }
      return this.audioCtx;
    } catch {
      return null;
    }
  }

  private resumeContextSynchronously(ctx: AudioContext): Promise<void> | null {
    if (ctx.state === "running") return null;
    try {
      return ctx.resume();
    } catch {
      return null;
    }
  }

  private handleResumePromise(ctx: AudioContext, resumePromise: Promise<void> | null) {
    if (ctx.state === "running") {
      this.emitStatus("playing");
      return;
    }
    if (resumePromise && typeof resumePromise.then === "function") {
      resumePromise
        .then(() => {
          if (this.desiredSettings?.enabled && ctx.state === "running") {
            this.applyMasterGainValue(this.desiredSettings.volume);
            this.emitStatus("playing");
          }
        })
        .catch(() => {
          if (this.desiredSettings?.enabled) {
            this.emitStatus("needs-tap");
            this.bindGestureRecovery();
          }
        });
    } else if (this.desiredSettings?.enabled) {
      this.emitStatus("needs-tap");
      this.bindGestureRecovery();
    }
  }

  private applyMasterGainValue(volume: number) {
    const clamped = clampVolume(volume);
    if (this.masterGain && this.audioCtx) {
      try {
        this.masterGain.gain.cancelScheduledValues(this.audioCtx.currentTime);
        this.masterGain.gain.setTargetAtTime(clamped, this.audioCtx.currentTime, 0.03);
      } catch {
        this.masterGain.gain.value = clamped;
      }
    }
  }

  private async fetchAndDecodeTrack(
    ctx: AudioContext,
    track: AmbientTrackInfo
  ): Promise<AudioBuffer | null> {
    if (this.decodedChoice === track.id && this.decodedBuffer) {
      return this.decodedBuffer;
    }

    try {
      const res = await fetch(track.src);
      if (!res.ok) return null;
      const arrayBuf = await res.arrayBuffer();
      const raw = await ctx.decodeAudioData(arrayBuf.slice(0));
      const seamless = buildSeamlessLoopBuffer(ctx, raw);
      this.decodedChoice = track.id;
      this.decodedBuffer = seamless;
      return seamless;
    } catch {
      return null;
    }
  }

  private async loadAndLoopTrack(
    ctx: AudioContext,
    track: AmbientTrackInfo,
    gen: number,
    resumePromise: Promise<void> | null
  ) {
    const buffer = await this.fetchAndDecodeTrack(ctx, track);
    if (gen !== this.playbackGen || !this.desiredSettings?.enabled || !this.masterGain) {
      return;
    }

    if (!buffer) {
      if (track.id === "library") {
        this.applyFromUserGesture({ ...this.desiredSettings, choice: "gentle-rain" });
      } else {
        this.emitStatus("needs-tap");
      }
      return;
    }

    this.stopSourceOnly();

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.loopStart = 0;
    source.loopEnd = buffer.duration;
    source.connect(this.masterGain);
    source.start(0);

    this.activeSource = source;
    this.loadedChoice = track.id;
    this.handleResumePromise(ctx, resumePromise);
  }

  private bindContextStateListener(ctx: AudioContext) {
    const onStateChange = () => {
      if (!this.desiredSettings?.enabled || this.desiredSettings.volume <= 0) {
        this.emitStatus("off");
        return;
      }
      const st = ctx.state as string;
      if (st === "running" && this.activeSource) {
        this.emitStatus("playing");
      } else if (st === "suspended" || st === "interrupted") {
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

      if (!this.audioCtx || !this.activeSource) {
        this.emitStatus("needs-tap");
        this.bindGestureRecovery();
        return;
      }

      setPlaybackAudioSession();

      if (this.audioCtx.state === "running") {
        this.emitStatus("playing");
        return;
      }

      void this.audioCtx
        .resume()
        .then(() => {
          if (this.desiredSettings?.enabled && this.audioCtx?.state === "running") {
            this.applyMasterGainValue(this.desiredSettings.volume);
            this.emitStatus("playing");
          }
        })
        .catch(() => {
          if (this.desiredSettings?.enabled) {
            this.emitStatus("needs-tap");
            this.bindGestureRecovery();
          }
        });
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

  private stopSourceOnly() {
    if (!this.activeSource) return;
    try {
      this.activeSource.stop();
      this.activeSource.disconnect();
    } catch {
      // ignore
    }
    this.activeSource = null;
  }

  public stopAll() {
    this.playbackGen++;
    this.unbindGestureRecovery();
    this.stopSourceOnly();
    this.emitStatus("off");
  }
}

export const ambientSoundEngine = new AmbientSoundEngine();
