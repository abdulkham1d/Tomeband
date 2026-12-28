import type { SoundSettings } from "./storage-repository";

export type AmbientSoundStatus = "off" | "needs-tap" | "playing";

type SoundStatusListener = (status: AmbientSoundStatus) => void;

type AudioSessionNavigator = Navigator & {
  audioSession?: {
    type: string;
  };
};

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

function gainForMode(mode: "rain" | "library", volume: number): number {
  const clamped = Math.min(1, Math.max(0, volume));
  if (clamped <= 0) return 0;
  // Subtle comfortable scaling for procedural rain, full range for recorded library ambience
  return mode === "rain" ? clamped * 0.32 : clamped;
}

class AmbientSoundEngine {
  private audioCtx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeSource: AudioBufferSourceNode | null = null;
  private lfoOsc: OscillatorNode | null = null;
  private lfoGain: GainNode | null = null;
  private highpass: BiquadFilterNode | null = null;
  private lowpass: BiquadFilterNode | null = null;

  private rainBuffer: AudioBuffer | null = null;
  private libraryBuffer: AudioBuffer | null = null;
  private libraryLoadingPromise: Promise<AudioBuffer | null> | null = null;

  private currentMode: "off" | "rain" | "library" = "off";
  private desiredSettings: SoundSettings | null = null;
  private status: AmbientSoundStatus = "off";
  private listeners = new Set<SoundStatusListener>();
  private lifecycleBound = false;
  private gestureRecoveryBound = false;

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
      this.stopNodesOnly();
      this.emitStatus("off");
      return;
    }
    if (this.audioCtx && this.audioCtx.state === "running" && this.currentMode !== "off") {
      this.emitStatus("playing");
    } else {
      this.emitStatus("needs-tap");
    }
  }

  /**
   * Must be invoked synchronously inside a user tap/click/input handler.
   * Creates or resumes AudioContext, sets navigator.audioSession.type = "playback",
   * and routes all audio (Rain and Library) through a Web Audio GainNode so volume works on iPhone.
   */
  public applyFromUserGesture(settings: SoundSettings) {
    this.desiredSettings = { ...settings };
    this.bindLifecycleListeners();

    if (!settings.enabled || settings.volume <= 0) {
      this.stopAll();
      return;
    }

    const ctx = this.ensureContextFromGesture();
    if (!ctx) {
      this.emitStatus("off");
      return;
    }

    this.unbindGestureRecovery();
    this.startModeOnContext(ctx, settings);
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
   * Updates only the GainNode volume smoothly (works on iOS Safari where HTMLAudioElement.volume is read-only).
   */
  public setVolumeFromGesture(settings: SoundSettings) {
    this.desiredSettings = { ...settings };
    if (!settings.enabled || settings.volume <= 0) {
      if (this.masterGain && this.audioCtx) {
        try {
          this.masterGain.gain.cancelScheduledValues(this.audioCtx.currentTime);
          this.masterGain.gain.setValueAtTime(0, this.audioCtx.currentTime);
        } catch {
          this.masterGain.gain.value = 0;
        }
      }
      this.stopAll();
      return;
    }

    // If sound is enabled and already has nodes, update GainNode directly and ensure context is running
    if (this.audioCtx && this.masterGain && this.currentMode !== "off") {
      setPlaybackAudioSession();
      if (this.audioCtx.state !== "running") {
        void this.audioCtx.resume().then(() => {
          if (this.audioCtx?.state === "running") this.emitStatus("playing");
        }).catch(() => {});
      }
      const targetGain = gainForMode(this.currentMode, settings.volume);
      try {
        this.masterGain.gain.cancelScheduledValues(this.audioCtx.currentTime);
        this.masterGain.gain.setTargetAtTime(targetGain, this.audioCtx.currentTime, 0.03);
      } catch {
        this.masterGain.gain.value = targetGain;
      }
      return;
    }

    // Otherwise start cleanly inside this user gesture
    this.applyFromUserGesture(settings);
  }

  private ensureContextFromGesture(): AudioContext | null {
    if (typeof window === "undefined") return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    setPlaybackAudioSession();

    if (!this.audioCtx || this.audioCtx.state === "closed") {
      this.audioCtx = new AudioCtx();
      this.rainBuffer = null;
      this.libraryBuffer = null;
      this.bindContextStateListener(this.audioCtx);
    }

    if (!this.masterGain) {
      this.masterGain = this.audioCtx.createGain();
      this.masterGain.gain.value = 0;
      this.masterGain.connect(this.audioCtx.destination);
    }

    // Resume synchronously inside the user gesture; also unlock older iOS WebKit with a 1-sample silent tick
    if (this.audioCtx.state !== "running") {
      try {
        const silent = this.audioCtx.createBuffer(1, 1, this.audioCtx.sampleRate);
        const tick = this.audioCtx.createBufferSource();
        tick.buffer = silent;
        tick.connect(this.audioCtx.destination);
        tick.start(0);
      } catch {
        // ignore
      }
      void this.audioCtx
        .resume()
        .then(() => {
          if (this.audioCtx?.state === "running" && this.desiredSettings?.enabled) {
            this.emitStatus("playing");
          }
        })
        .catch(() => {
          if (this.desiredSettings?.enabled) {
            this.emitStatus("needs-tap");
          }
        });
    }

    return this.audioCtx;
  }

  private bindContextStateListener(ctx: AudioContext) {
    const onStateChange = () => {
      if (!this.desiredSettings?.enabled || this.desiredSettings.volume <= 0) {
        this.emitStatus("off");
        return;
      }
      const st = ctx.state as string;
      if (st === "running" && this.currentMode !== "off") {
        this.emitStatus("playing");
      } else if (st === "suspended" || st === "interrupted") {
        // iOS Safari transitions to "interrupted" on screen lock / app switch / incoming call
        this.emitStatus("needs-tap");
        this.bindGestureRecovery();
      }
    };
    ctx.addEventListener("statechange", onStateChange);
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
      if (!this.audioCtx) {
        this.emitStatus("needs-tap");
        this.bindGestureRecovery();
        return;
      }

      setPlaybackAudioSession();
      const st = this.audioCtx.state as string;
      if (st === "running") {
        if (this.currentMode === "off") {
          this.startModeOnContext(this.audioCtx, desired);
        } else {
          this.emitStatus("playing");
        }
        return;
      }

      // Attempt automatic resume first; if mobile OS requires a fresh tap, show "Tap to play" and recover on next tap
      void this.audioCtx
        .resume()
        .then(() => {
          if (this.audioCtx && this.audioCtx.state === "running" && this.desiredSettings?.enabled) {
            if (this.currentMode === "off") {
              this.startModeOnContext(this.audioCtx, this.desiredSettings);
            } else {
              this.emitStatus("playing");
            }
          } else if (this.desiredSettings?.enabled) {
            this.emitStatus("needs-tap");
            this.bindGestureRecovery();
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
    if (this.desiredSettings?.enabled && this.desiredSettings.volume > 0 && this.status === "needs-tap") {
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

  private startModeOnContext(ctx: AudioContext, settings: SoundSettings) {
    if (settings.choice === "library") {
      if (this.libraryBuffer) {
        this.startLibraryBuffer(ctx, this.libraryBuffer, settings.volume);
        return;
      }
      // Decode /sounds/library.mp3 into a Web Audio buffer so GainNode controls volume on iOS
      if (!this.libraryLoadingPromise) {
        this.libraryLoadingPromise = this.loadLibraryBuffer(ctx).finally(() => {
          this.libraryLoadingPromise = null;
        });
      }
      void this.libraryLoadingPromise.then((buf) => {
        if (!this.desiredSettings?.enabled || this.desiredSettings.choice !== "library") return;
        if (!this.audioCtx || this.audioCtx.state === "closed") return;
        if (buf) {
          this.startLibraryBuffer(this.audioCtx, buf, this.desiredSettings.volume);
        } else {
          // Gracefully fall back to procedural rain if library file is unavailable
          this.startRain(this.audioCtx, this.desiredSettings.volume);
        }
      });
      return;
    }

    this.startRain(ctx, settings.volume);
  }

  private async loadLibraryBuffer(ctx: AudioContext): Promise<AudioBuffer | null> {
    const available = await checkLibrarySoundAvailable();
    if (!available) return null;
    try {
      const res = await fetch("/sounds/library.mp3");
      if (!res.ok) return null;
      const arr = await res.arrayBuffer();
      const decoded = await ctx.decodeAudioData(arr);
      this.libraryBuffer = decoded;
      return decoded;
    } catch {
      return null;
    }
  }

  private buildRainBuffer(ctx: AudioContext): AudioBuffer {
    if (this.rainBuffer && this.rainBuffer.sampleRate === ctx.sampleRate) {
      return this.rainBuffer;
    }
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * 4;
    const buffer = ctx.createBuffer(2, length, sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04;
        b6 = white * 0.115926;
      }
    }
    this.rainBuffer = buffer;
    return buffer;
  }

  private startRain(ctx: AudioContext, volume: number) {
    if (!this.masterGain) {
      this.masterGain = ctx.createGain();
      this.masterGain.connect(ctx.destination);
    }

    const targetGain = gainForMode("rain", volume);

    if (this.currentMode === "rain" && this.activeSource) {
      try {
        this.masterGain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.04);
      } catch {
        this.masterGain.gain.value = targetGain;
      }
      this.emitStatus(ctx.state === "running" ? "playing" : "needs-tap");
      return;
    }

    this.stopNodesOnly();

    const source = ctx.createBufferSource();
    source.buffer = this.buildRainBuffer(ctx);
    source.loop = true;

    const highpass = ctx.createBiquadFilter();
    highpass.type = "highpass";
    highpass.frequency.value = 160;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = "lowpass";
    lowpass.frequency.value = 1150;
    lowpass.Q.value = 0.7;

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.11;
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain);
    lfoGain.connect(lowpass.frequency);

    source.connect(highpass);
    highpass.connect(lowpass);
    lowpass.connect(this.masterGain);

    this.masterGain.gain.cancelScheduledValues(ctx.currentTime);
    this.masterGain.gain.setValueAtTime(targetGain, ctx.currentTime);

    source.start(0);
    lfo.start(0);

    this.activeSource = source;
    this.highpass = highpass;
    this.lowpass = lowpass;
    this.lfoOsc = lfo;
    this.lfoGain = lfoGain;
    this.currentMode = "rain";
    this.emitStatus(ctx.state === "running" ? "playing" : "needs-tap");
  }

  private startLibraryBuffer(ctx: AudioContext, buffer: AudioBuffer, volume: number) {
    if (!this.masterGain) {
      this.masterGain = ctx.createGain();
      this.masterGain.connect(ctx.destination);
    }

    const targetGain = gainForMode("library", volume);

    if (this.currentMode === "library" && this.activeSource) {
      try {
        this.masterGain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.04);
      } catch {
        this.masterGain.gain.value = targetGain;
      }
      this.emitStatus(ctx.state === "running" ? "playing" : "needs-tap");
      return;
    }

    this.stopNodesOnly();

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(this.masterGain);

    this.masterGain.gain.cancelScheduledValues(ctx.currentTime);
    this.masterGain.gain.setValueAtTime(targetGain, ctx.currentTime);

    source.start(0);

    this.activeSource = source;
    this.currentMode = "library";
    this.emitStatus(ctx.state === "running" ? "playing" : "needs-tap");
  }

  private stopNodesOnly() {
    try {
      this.activeSource?.stop();
      this.activeSource?.disconnect();
    } catch {
      // ignore
    }
    try {
      this.lfoOsc?.stop();
      this.lfoOsc?.disconnect();
    } catch {
      // ignore
    }
    try {
      this.lfoGain?.disconnect();
      this.highpass?.disconnect();
      this.lowpass?.disconnect();
    } catch {
      // ignore
    }
    this.activeSource = null;
    this.lfoOsc = null;
    this.lfoGain = null;
    this.highpass = null;
    this.lowpass = null;
    this.currentMode = "off";
  }

  public stopAll() {
    this.unbindGestureRecovery();
    this.stopNodesOnly();
    if (this.masterGain && this.audioCtx && this.audioCtx.state !== "closed") {
      try {
        this.masterGain.gain.cancelScheduledValues(this.audioCtx.currentTime);
        this.masterGain.gain.setValueAtTime(0, this.audioCtx.currentTime);
      } catch {
        this.masterGain.gain.value = 0;
      }
    }
    this.emitStatus("off");
  }
}

export const ambientSoundEngine = new AmbientSoundEngine();
