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
  src: string | null;
  synthesized?: boolean;
}

export const AMBIENT_TRACKS: Record<AmbientSoundChoice, AmbientTrackInfo> = {
  "endless-rain": {
    id: "endless-rain",
    label: "Endless Rain",
    description: "Synthesized Web Audio rain — continuous forever, never stops or repeats",
    src: null,
    synthesized: true,
  },
  "gentle-rain": {
    id: "gentle-rain",
    label: "Gentle Rain",
    description: "Soft steady recorded rainfall with seamless endless playback",
    src: "/sounds/gentle-rain.mp3?v=2",
  },
  "heavy-rain": {
    id: "heavy-rain",
    label: "Heavy Rain",
    description: "Full steady recorded downpour with seamless endless playback",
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

function randomBetween(min: number, max: number): number {
  if (max <= min) return min;
  return min + Math.random() * (max - min);
}

// Equal-power crossfade curves (sin^2 + cos^2 = 1) keep perceived loudness completely flat
const CURVE_STEPS = 64;
const FADE_IN_CURVE = new Float32Array(CURVE_STEPS);
const FADE_OUT_CURVE = new Float32Array(CURVE_STEPS);
for (let i = 0; i < CURVE_STEPS; i++) {
  const t = i / (CURVE_STEPS - 1);
  FADE_IN_CURVE[i] = Math.sin(t * Math.PI * 0.5);
  FADE_OUT_CURVE[i] = Math.cos(t * Math.PI * 0.5);
}

// Crossfade & anti-repetition tuning for decoded AudioBuffer playback
const CROSSFADE_SEC = 6.0;
const TRACK_SWITCH_FADE_SEC = 0.65;
const INITIAL_FADE_IN_SEC = 0.35;
const MIN_RAIN_SEGMENT_SEC = 28;
const MAX_RAIN_SEGMENT_SEC = 44;
const MIN_LIBRARY_SEGMENT_SEC = 45;
const MAX_LIBRARY_SEGMENT_SEC = 70;
const MIN_OFFSET_SEPARATION_SEC = 18;

// Coprime buffer durations (seconds) for Endless Rain synthesis so layers never align into a loop
const SYNTH_BODY_SEC = 17.9;
const SYNTH_PATTER_SEC = 11.3;
const SYNTH_FLOOR_SEC = 13.7;
const SYNTH_DROP_BUF_SEC = 2.0;

interface SynthRainBuffers {
  sampleRate: number;
  body: AudioBuffer;
  patter: AudioBuffer;
  floor: AudioBuffer;
  dropNoise: AudioBuffer;
}

interface ActiveSynthGraph {
  busGain: GainNode;
  sources: AudioBufferSourceNode[];
  lfos: OscillatorNode[];
  nodes: AudioNode[];
}

interface ActiveBufferVoice {
  source: AudioBufferSourceNode;
  gain: GainNode;
  startedAtCtxTime: number;
  startOffsetSec: number;
  playbackRate: number;
  bufferDuration: number;
}

/**
 * Generates a stereo noise AudioBuffer with an equal-power circular wrap so native
 * Web Audio looping (`source.loop = true`) is 100% seamless with zero seam, click, or dip.
 */
function buildCircularNoiseBuffer(
  ctx: AudioContext,
  durationSec: number,
  color: "pink" | "patter" | "brown",
  targetRms: number
): AudioBuffer {
  const sr = ctx.sampleRate;
  const length = Math.max(sr, Math.round(sr * durationSec));
  const overlap = Math.min(Math.round(sr * 1.5), Math.floor(length * 0.25));
  const warmup = Math.round(sr * 0.4);
  const total = warmup + length + overlap;
  const buffer = ctx.createBuffer(2, length, sr);

  for (let ch = 0; ch < 2; ch++) {
    const raw = new Float32Array(length + overlap);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    let brown = 0;

    for (let i = 0; i < total; i++) {
      const white = Math.random() * 2 - 1;
      let sample = 0;

      if (color === "brown") {
        brown = (brown + 0.02 * white) / 1.02;
        sample = brown * 3.2;
      } else {
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
        b6 = white * 0.115926;

        sample = color === "patter" ? pink * 0.72 + white * 0.18 : pink;
      }

      if (i >= warmup) {
        raw[i - warmup] = sample;
      }
    }

    const out = buffer.getChannelData(ch);
    let sumSq = 0;
    for (let i = 0; i < length; i++) {
      let v: number;
      if (i < overlap) {
        const u = i / overlap;
        const fadeOut = Math.cos(u * Math.PI * 0.5);
        const fadeIn = Math.sin(u * Math.PI * 0.5);
        v = raw[length + i] * fadeOut + raw[i] * fadeIn;
      } else {
        v = raw[i];
      }
      out[i] = v;
      sumSq += v * v;
    }

    const rms = Math.sqrt(sumSq / length) || 1;
    const scale = targetRms / rms;
    for (let i = 0; i < length; i++) {
      out[i] = Math.tanh(out[i] * scale);
    }
  }

  return buffer;
}

function buildDropNoiseBuffer(ctx: AudioContext): AudioBuffer {
  const sr = ctx.sampleRate;
  const length = Math.round(sr * SYNTH_DROP_BUF_SEC);
  const buffer = ctx.createBuffer(1, length, sr);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

/**
 * 100% Web Audio continuous ambient sound engine supporting:
 *  1. Real-time synthesized "Endless Rain" (3 coprime seamless stereo rain layers
 *     + live procedural stereo raindrops — literally never stops, fades out, or repeats)
 *  2. Sample-accurate decoded Web Audio playback for recorded MP3 tracks (Gentle Rain,
 *     Heavy Rain, Library) with overlapping equal-power crossfades into randomized offsets,
 *     native hardware loop safety nets, zero HTTP cache lock, and zero restart gaps.
 *
 * All sound routes through one Web Audio master GainNode so:
 *  - iPhone Safari volume slider works cleanly (HTMLAudioElement.volume is read-only on iOS)
 *  - iPhone silent mode does not mute playback (navigator.audioSession.type = "playback")
 *  - No autoplay on reload ("Tap to play" prompt until tapped)
 *  - Automatic recovery after switching apps or locking the phone screen
 */
class AmbientSoundEngine {
  private audioCtx: AudioContext | null = null;
  private masterGain: GainNode | null = null;

  // Endless Rain Web Audio synthesizer state
  private synthBuffers: SynthRainBuffers | null = null;
  private synthGraph: ActiveSynthGraph | null = null;
  private synthDropTimer: number | null = null;

  // Decoded recorded-track AudioBuffer state (single cached buffer at a time to stay light on RAM)
  private decodedChoice: AmbientSoundChoice | null = null;
  private decodedBuffer: AudioBuffer | null = null;
  private activeVoice: ActiveBufferVoice | null = null;
  private fadingVoices = new Set<ActiveBufferVoice>();
  private handoffTimer: number | null = null;
  private cleanupTimers = new Set<number>();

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

  private isCurrentlyAudible(choice: AmbientSoundChoice): boolean {
    if (!this.audioCtx || this.audioCtx.state !== "running") return false;
    if (this.loadedChoice !== choice) return false;
    if (choice === "endless-rain") return this.synthGraph !== null;
    return this.activeVoice !== null;
  }

  /**
   * Called once on hydration after a page reload.
   * Never auto-plays audio on load; marks status as "needs-tap" when sound is enabled.
   */
  public hydrateWithoutAutoplay(settings: SoundSettings) {
    this.desiredSettings = { ...settings };
    this.bindLifecycleListeners();
    if (!settings.enabled || settings.volume <= 0) {
      this.stopAllVoicesImmediately();
      this.emitStatus("off");
      return;
    }
    if (this.isCurrentlyAudible(settings.choice)) {
      this.emitStatus("playing");
    } else {
      this.emitStatus("needs-tap");
    }
  }

  /**
   * Must be invoked synchronously inside a user tap/click/input handler.
   * Unlocks AudioContext immediately inside the gesture, then starts either Endless Rain
   * synthesis or decoded sample-accurate MP3 crossfade playback.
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

    const ctx = this.ensureAudioContextFromGesture();
    if (!ctx || !this.masterGain) {
      this.emitStatus("off");
      return;
    }

    // Always call resume() synchronously inside the user gesture for iOS Safari unlock
    this.applyMasterGainValue(settings.volume);
    const resumePromise = this.resumeContextSynchronously(ctx);

    const track = AMBIENT_TRACKS[settings.choice] ?? AMBIENT_TRACKS["gentle-rain"];

    // Already playing this exact track
    if (this.loadedChoice === track.id && (track.synthesized ? this.synthGraph : this.activeVoice)) {
      this.handleResumePromise(ctx, resumePromise);
      return;
    }

    const gen = ++this.playbackGen;

    if (track.synthesized) {
      this.startEndlessSynth(ctx, gen);
      this.handleResumePromise(ctx, resumePromise);
      return;
    }

    void this.startRecordedTrack(ctx, track, gen, resumePromise);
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
   * Updates only the master GainNode smoothly without restarting playback.
   */
  public setVolumeFromGesture(settings: SoundSettings) {
    this.desiredSettings = { ...settings };
    if (!settings.enabled || settings.volume <= 0) {
      this.applyMasterGainValue(0);
      this.stopAll();
      return;
    }

    if (this.isCurrentlyAudible(settings.choice)) {
      setPlaybackAudioSession();
      if (this.audioCtx && this.audioCtx.state !== "running") {
        void this.resumeContextSynchronously(this.audioCtx);
      }
      this.applyMasterGainValue(settings.volume);
      this.emitStatus("playing");
      return;
    }

    this.applyFromUserGesture(settings);
  }

  // ---------------------------------------------------------------------------
  // AudioContext & Master Gain Management
  // ---------------------------------------------------------------------------

  private ensureAudioContextFromGesture(): AudioContext | null {
    if (typeof window === "undefined") return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    try {
      if (!this.audioCtx || this.audioCtx.state === "closed") {
        this.audioCtx = new AudioCtx();
        this.masterGain = null;
        this.synthBuffers = null;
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

  private scheduleTrackedTimeout(fn: () => void, ms: number): number {
    const id = window.setTimeout(() => {
      this.cleanupTimers.delete(id);
      fn();
    }, ms);
    this.cleanupTimers.add(id);
    return id;
  }

  private clearAllCleanupTimers() {
    this.cleanupTimers.forEach((id) => window.clearTimeout(id));
    this.cleanupTimers.clear();
  }

  // ---------------------------------------------------------------------------
  // Real-Time Web Audio Synthesized "Endless Rain"
  // ---------------------------------------------------------------------------

  private getOrCreateSynthBuffers(ctx: AudioContext): SynthRainBuffers {
    if (this.synthBuffers && this.synthBuffers.sampleRate === ctx.sampleRate) {
      return this.synthBuffers;
    }
    this.synthBuffers = {
      sampleRate: ctx.sampleRate,
      body: buildCircularNoiseBuffer(ctx, SYNTH_BODY_SEC, "pink", 0.14),
      patter: buildCircularNoiseBuffer(ctx, SYNTH_PATTER_SEC, "patter", 0.11),
      floor: buildCircularNoiseBuffer(ctx, SYNTH_FLOOR_SEC, "brown", 0.15),
      dropNoise: buildDropNoiseBuffer(ctx),
    };
    return this.synthBuffers;
  }

  private startEndlessSynth(ctx: AudioContext, gen: number) {
    const hadOtherAudio = this.activeVoice !== null;
    const fadeSec = hadOtherAudio ? TRACK_SWITCH_FADE_SEC : INITIAL_FADE_IN_SEC;

    this.clearHandoffTimer();
    if (hadOtherAudio) {
      this.fadeOutActiveBufferVoice(ctx, fadeSec);
    } else {
      this.stopBufferVoicesImmediately();
    }

    this.stopSynthGraphImmediately();
    this.buildAndStartSynthGraph(ctx, fadeSec);
    this.loadedChoice = "endless-rain";
    this.scheduleNextSynthDroplet(gen);
  }

  private buildAndStartSynthGraph(ctx: AudioContext, fadeInSec: number) {
    if (!this.masterGain) return;
    const buffers = this.getOrCreateSynthBuffers(ctx);
    const now = ctx.currentTime;

    const busGain = ctx.createGain();
    busGain.gain.setValueAtTime(0.0001, now);
    busGain.gain.linearRampToValueAtTime(1, now + fadeInSec);
    busGain.connect(this.masterGain);

    const sources: AudioBufferSourceNode[] = [];
    const lfos: OscillatorNode[] = [];
    const nodes: AudioNode[] = [busGain];

    // Layer 1: Warm Rain Body (17.9s seamless circular stereo pink noise)
    const bodySrc = ctx.createBufferSource();
    bodySrc.buffer = buffers.body;
    bodySrc.loop = true;

    const bodyHp = ctx.createBiquadFilter();
    bodyHp.type = "highpass";
    bodyHp.frequency.value = 135;
    bodyHp.Q.value = 0.5;

    const bodyLp = ctx.createBiquadFilter();
    bodyLp.type = "lowpass";
    bodyLp.frequency.value = 920;
    bodyLp.Q.value = 0.55;

    const bodyLfo = ctx.createOscillator();
    bodyLfo.type = "sine";
    bodyLfo.frequency.value = 0.043;
    const bodyLfoGain = ctx.createGain();
    bodyLfoGain.gain.value = 85;
    bodyLfo.connect(bodyLfoGain);
    bodyLfoGain.connect(bodyLp.frequency);

    const bodyGain = ctx.createGain();
    bodyGain.gain.value = 0.62;

    bodySrc.connect(bodyHp);
    bodyHp.connect(bodyLp);
    bodyLp.connect(bodyGain);
    bodyGain.connect(busGain);

    // Layer 2: Soft Airy Rain Patter / Mist (11.3s seamless circular stereo blend)
    const patterSrc = ctx.createBufferSource();
    patterSrc.buffer = buffers.patter;
    patterSrc.loop = true;

    const patterBp = ctx.createBiquadFilter();
    patterBp.type = "bandpass";
    patterBp.frequency.value = 2150;
    patterBp.Q.value = 0.48;

    const patterShelf = ctx.createBiquadFilter();
    patterShelf.type = "highshelf";
    patterShelf.frequency.value = 4800;
    patterShelf.gain.value = -5.5;

    const patterLfo = ctx.createOscillator();
    patterLfo.type = "sine";
    patterLfo.frequency.value = 0.029;
    const patterLfoGain = ctx.createGain();
    patterLfoGain.gain.value = 220;
    patterLfo.connect(patterLfoGain);
    patterLfoGain.connect(patterBp.frequency);

    const patterGain = ctx.createGain();
    patterGain.gain.value = 0.30;

    patterSrc.connect(patterBp);
    patterBp.connect(patterShelf);
    patterShelf.connect(patterGain);
    patterGain.connect(busGain);

    // Layer 3: Cozy Indoor Window / Room Rain Floor (13.7s seamless circular stereo brown noise)
    const floorSrc = ctx.createBufferSource();
    floorSrc.buffer = buffers.floor;
    floorSrc.loop = true;

    const floorLp = ctx.createBiquadFilter();
    floorLp.type = "lowpass";
    floorLp.frequency.value = 280;
    floorLp.Q.value = 0.5;

    const floorGain = ctx.createGain();
    floorGain.gain.value = 0.25;

    floorSrc.connect(floorLp);
    floorLp.connect(floorGain);
    floorGain.connect(busGain);

    bodySrc.start(now, randomBetween(0, SYNTH_BODY_SEC * 0.8));
    patterSrc.start(now, randomBetween(0, SYNTH_PATTER_SEC * 0.8));
    floorSrc.start(now, randomBetween(0, SYNTH_FLOOR_SEC * 0.8));
    bodyLfo.start(now);
    patterLfo.start(now);

    sources.push(bodySrc, patterSrc, floorSrc);
    lfos.push(bodyLfo, patterLfo);
    nodes.push(
      bodyHp,
      bodyLp,
      bodyLfoGain,
      bodyGain,
      patterBp,
      patterShelf,
      patterLfoGain,
      patterGain,
      floorLp,
      floorGain
    );

    this.synthGraph = { busGain, sources, lfos, nodes };
  }

  private scheduleNextSynthDroplet(gen: number) {
    if (this.synthDropTimer !== null) {
      window.clearTimeout(this.synthDropTimer);
      this.synthDropTimer = null;
    }
    if (
      typeof window === "undefined" ||
      gen !== this.playbackGen ||
      this.loadedChoice !== "endless-rain" ||
      !this.synthGraph ||
      !this.desiredSettings?.enabled
    ) {
      return;
    }

    const delayMs = Math.round(randomBetween(85, 240));
    this.synthDropTimer = window.setTimeout(() => {
      this.synthDropTimer = null;
      if (
        gen !== this.playbackGen ||
        this.loadedChoice !== "endless-rain" ||
        !this.synthGraph ||
        !this.desiredSettings?.enabled
      ) {
        return;
      }

      if (this.audioCtx && this.audioCtx.state === "running") {
        this.triggerSoftDroplet(this.audioCtx, this.synthGraph.busGain, 0);
        if (Math.random() < 0.35) {
          this.triggerSoftDroplet(
            this.audioCtx,
            this.synthGraph.busGain,
            randomBetween(0.02, 0.08)
          );
        }
      }

      this.scheduleNextSynthDroplet(gen);
    }, delayMs);
  }

  private triggerSoftDroplet(ctx: AudioContext, destination: GainNode, timeOffsetSec: number) {
    if (!this.synthBuffers) return;
    const dropBuf = this.synthBuffers.dropNoise;
    const t0 = ctx.currentTime + 0.01 + timeOffsetSec;
    const decaySec = randomBetween(0.022, 0.055);
    const peak = randomBetween(0.022, 0.068);

    try {
      const src = ctx.createBufferSource();
      src.buffer = dropBuf;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = randomBetween(950, 3500);
      filter.Q.value = randomBetween(3.2, 6.8);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t0);
      env.gain.exponentialRampToValueAtTime(peak, t0 + 0.003);
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.003 + decaySec);

      src.connect(filter);
      filter.connect(env);

      let panner: StereoPannerNode | null = null;
      if (typeof ctx.createStereoPanner === "function") {
        panner = ctx.createStereoPanner();
        panner.pan.value = randomBetween(-0.78, 0.78);
        env.connect(panner);
        panner.connect(destination);
      } else {
        env.connect(destination);
      }

      const maxOffset = Math.max(0, dropBuf.duration - (decaySec + 0.03));
      src.start(t0, randomBetween(0, maxOffset), decaySec + 0.02);
      src.onended = () => {
        try {
          src.disconnect();
          filter.disconnect();
          env.disconnect();
          panner?.disconnect();
        } catch {
          // ignore
        }
      };
    } catch {
      // ignore droplet scheduling errors on busy devices
    }
  }

  private tearDownSynthGraph(graph: ActiveSynthGraph) {
    for (const src of graph.sources) {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // ignore
      }
    }
    for (const lfo of graph.lfos) {
      try {
        lfo.stop();
        lfo.disconnect();
      } catch {
        // ignore
      }
    }
    for (const node of graph.nodes) {
      try {
        node.disconnect();
      } catch {
        // ignore
      }
    }
  }

  private stopSynthGraphImmediately() {
    if (this.synthDropTimer !== null) {
      window.clearTimeout(this.synthDropTimer);
      this.synthDropTimer = null;
    }
    if (!this.synthGraph) return;
    const graph = this.synthGraph;
    this.synthGraph = null;
    this.tearDownSynthGraph(graph);
  }

  private fadeOutSynthGraph(ctx: AudioContext, durationSec: number) {
    if (this.synthDropTimer !== null) {
      window.clearTimeout(this.synthDropTimer);
      this.synthDropTimer = null;
    }
    if (!this.synthGraph) return;
    const graph = this.synthGraph;
    this.synthGraph = null;

    if (ctx.state === "running") {
      const now = ctx.currentTime;
      try {
        graph.busGain.gain.cancelScheduledValues(0);
        graph.busGain.gain.setValueAtTime(Math.max(0.0001, graph.busGain.gain.value), now);
        graph.busGain.gain.linearRampToValueAtTime(0, now + durationSec);
      } catch {
        graph.busGain.gain.value = 0;
      }
      this.scheduleTrackedTimeout(() => {
        this.tearDownSynthGraph(graph);
      }, Math.round(durationSec * 1000) + 100);
    } else {
      this.tearDownSynthGraph(graph);
    }
  }

  // ---------------------------------------------------------------------------
  // Sample-Accurate Web Audio Buffer Playback for Recorded MP3 Tracks
  // (Zero stop, zero gap, zero HTTP cache lock, zero iOS second-element lock)
  // ---------------------------------------------------------------------------

  private async fetchAndDecodeTrack(
    ctx: AudioContext,
    track: AmbientTrackInfo
  ): Promise<AudioBuffer | null> {
    if (this.decodedChoice === track.id && this.decodedBuffer) {
      return this.decodedBuffer;
    }
    if (!track.src) return null;

    try {
      const res = await fetch(track.src);
      if (!res.ok) return null;
      const arrayBuf = await res.arrayBuffer();
      const audioBuf = await ctx.decodeAudioData(arrayBuf.slice(0));
      // Keep only the currently selected track's PCM buffer in memory
      this.decodedChoice = track.id;
      this.decodedBuffer = audioBuf;
      return audioBuf;
    } catch {
      return null;
    }
  }

  private async startRecordedTrack(
    ctx: AudioContext,
    track: AmbientTrackInfo,
    gen: number,
    resumePromise: Promise<void> | null
  ) {
    const buffer = await this.fetchAndDecodeTrack(ctx, track);
    if (gen !== this.playbackGen || !this.desiredSettings?.enabled) return;

    if (!buffer) {
      // If optional library.mp3 fails, fall back cleanly to Gentle Rain
      if (track.id === "library") {
        this.applyFromUserGesture({ ...this.desiredSettings, choice: "gentle-rain" });
      } else {
        this.emitStatus("needs-tap");
      }
      return;
    }

    const hadOtherAudio = this.synthGraph !== null || this.activeVoice !== null;
    const fadeSec = hadOtherAudio ? TRACK_SWITCH_FADE_SEC : INITIAL_FADE_IN_SEC;

    this.clearHandoffTimer();
    if (this.synthGraph) {
      this.fadeOutSynthGraph(ctx, fadeSec);
    }
    if (this.activeVoice) {
      this.fadeOutActiveBufferVoice(ctx, fadeSec);
    }

    const voice = this.spawnBufferVoice(ctx, buffer, 0, 1.0, fadeSec);
    this.activeVoice = voice;
    this.loadedChoice = track.id;
    this.scheduleNextBufferCrossfade(track.id, gen);
    this.handleResumePromise(ctx, resumePromise);
  }

  private spawnBufferVoice(
    ctx: AudioContext,
    buffer: AudioBuffer,
    startOffsetSec: number,
    playbackRate: number,
    fadeInSec: number,
    useEqualPowerCurve = false
  ): ActiveBufferVoice {
    if (!this.masterGain) {
      throw new Error("Master gain not initialized");
    }

    const now = ctx.currentTime + 0.015;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    // Native hardware loop on our seamlessly crossfaded buffer ensures playback NEVER stops
    // even if a background tab throttles JS timers!
    source.loop = true;
    source.loopStart = 0;
    source.loopEnd = buffer.duration;
    source.playbackRate.value = playbackRate;

    const gain = ctx.createGain();
    if (useEqualPowerCurve) {
      gain.gain.value = 0;
      try {
        gain.gain.setValueCurveAtTime(FADE_IN_CURVE, now, fadeInSec);
      } catch {
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(1, now + fadeInSec);
      }
    } else {
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(1, now + fadeInSec);
    }

    source.connect(gain);
    gain.connect(this.masterGain);

    const safeOffset = Math.max(0, startOffsetSec % Math.max(0.1, buffer.duration));
    source.start(now, safeOffset);

    return {
      source,
      gain,
      startedAtCtxTime: now,
      startOffsetSec: safeOffset,
      playbackRate,
      bufferDuration: buffer.duration,
    };
  }

  private getEstimatedVoiceOffset(ctx: AudioContext, voice: ActiveBufferVoice): number {
    const elapsed = Math.max(0, ctx.currentTime - voice.startedAtCtxTime) * voice.playbackRate;
    return (voice.startOffsetSec + elapsed) % Math.max(0.1, voice.bufferDuration);
  }

  private pickNextBufferOffset(duration: number, currentOffset: number): number {
    if (duration < 20) return 0;
    const requiredSep = Math.min(MIN_OFFSET_SEPARATION_SEC, duration * 0.35);
    for (let attempt = 0; attempt < 12; attempt++) {
      const candidate = randomBetween(0, duration);
      const circularDist = Math.min(
        Math.abs(candidate - currentOffset),
        duration - Math.abs(candidate - currentOffset)
      );
      if (circularDist >= requiredSep) {
        return candidate;
      }
    }
    return (currentOffset + duration * 0.47) % duration;
  }

  private scheduleNextBufferCrossfade(choice: AmbientSoundChoice, gen: number) {
    this.clearHandoffTimer();
    if (typeof window === "undefined" || gen !== this.playbackGen || !this.activeVoice) return;

    const dur = this.activeVoice.bufferDuration;
    if (dur < 16) return;

    const minSeg = choice === "library" ? MIN_LIBRARY_SEGMENT_SEC : MIN_RAIN_SEGMENT_SEC;
    const maxSeg = choice === "library" ? MAX_LIBRARY_SEGMENT_SEC : MAX_RAIN_SEGMENT_SEC;
    const delaySec = Math.min(randomBetween(minSeg, maxSeg), Math.max(12, dur * 0.65));

    this.handoffTimer = window.setTimeout(() => {
      this.handoffTimer = null;
      this.performBufferCrossfade(choice, gen);
    }, Math.round(delaySec * 1000));
  }

  private performBufferCrossfade(choice: AmbientSoundChoice, gen: number) {
    if (
      gen !== this.playbackGen ||
      !this.audioCtx ||
      !this.masterGain ||
      !this.desiredSettings?.enabled ||
      this.loadedChoice !== choice ||
      !this.activeVoice ||
      !this.decodedBuffer ||
      this.decodedChoice !== choice
    ) {
      return;
    }

    // If AudioContext is paused/suspended, wait for recovery rather than spawning overlapping nodes
    if (this.audioCtx.state !== "running") {
      this.scheduleNextBufferCrossfade(choice, gen);
      return;
    }

    const ctx = this.audioCtx;
    const outgoing = this.activeVoice;
    const currentOffset = this.getEstimatedVoiceOffset(ctx, outgoing);
    const nextOffset = this.pickNextBufferOffset(this.decodedBuffer.duration, currentOffset);
    const nextRate = choice === "library" ? 1.0 : randomBetween(0.985, 1.015);
    const xfadeSec = Math.min(CROSSFADE_SEC, Math.max(2.5, this.decodedBuffer.duration * 0.15));

    // Spawn incoming voice FIRST with equal-power fade-in on the exact same audio clock
    const incoming = this.spawnBufferVoice(ctx, this.decodedBuffer, nextOffset, nextRate, xfadeSec, true);

    // Simultaneously fade outgoing voice out with equal-power curve (cos^2 + sin^2 = 1)
    const now = incoming.startedAtCtxTime;
    try {
      outgoing.gain.gain.cancelScheduledValues(0);
      outgoing.gain.gain.value = 1;
      outgoing.gain.gain.setValueCurveAtTime(FADE_OUT_CURVE, now, xfadeSec);
    } catch {
      outgoing.gain.gain.setValueAtTime(1, now);
      outgoing.gain.gain.linearRampToValueAtTime(0, now + xfadeSec);
    }

    this.activeVoice = incoming;
    this.fadingVoices.add(outgoing);

    // Stop outgoing voice ONLY AFTER incoming voice is at 100% full loudness
    this.scheduleTrackedTimeout(() => {
      this.stopAndDisconnectVoice(outgoing);
    }, Math.round(xfadeSec * 1000) + 150);

    this.scheduleNextBufferCrossfade(choice, gen);
  }

  private fadeOutActiveBufferVoice(ctx: AudioContext, durationSec: number) {
    const voice = this.activeVoice;
    if (!voice) return;
    this.activeVoice = null;

    if (ctx.state === "running") {
      const now = ctx.currentTime;
      try {
        voice.gain.gain.cancelScheduledValues(0);
        voice.gain.gain.setValueAtTime(Math.max(0.0001, voice.gain.gain.value), now);
        voice.gain.gain.linearRampToValueAtTime(0, now + durationSec);
      } catch {
        voice.gain.gain.value = 0;
      }
      this.fadingVoices.add(voice);
      this.scheduleTrackedTimeout(() => {
        this.stopAndDisconnectVoice(voice);
      }, Math.round(durationSec * 1000) + 100);
    } else {
      this.stopAndDisconnectVoice(voice);
    }
  }

  private stopAndDisconnectVoice(voice: ActiveBufferVoice) {
    this.fadingVoices.delete(voice);
    try {
      voice.source.stop();
      voice.source.disconnect();
    } catch {
      // ignore
    }
    try {
      voice.gain.disconnect();
    } catch {
      // ignore
    }
  }

  private clearHandoffTimer() {
    if (this.handoffTimer !== null) {
      window.clearTimeout(this.handoffTimer);
      this.handoffTimer = null;
    }
  }

  private stopBufferVoicesImmediately() {
    this.clearHandoffTimer();
    if (this.activeVoice) {
      this.stopAndDisconnectVoice(this.activeVoice);
      this.activeVoice = null;
    }
    Array.from(this.fadingVoices).forEach((v) => this.stopAndDisconnectVoice(v));
    this.fadingVoices.clear();
  }

  // ---------------------------------------------------------------------------
  // Lifecycle & Screen-Lock Recovery
  // ---------------------------------------------------------------------------

  private bindContextStateListener(ctx: AudioContext) {
    const onStateChange = () => {
      if (!this.desiredSettings?.enabled || this.desiredSettings.volume <= 0) {
        this.emitStatus("off");
        return;
      }
      const st = ctx.state as string;
      const hasRunningAudio =
        this.loadedChoice === "endless-rain" ? this.synthGraph !== null : this.activeVoice !== null;
      if (st === "running" && hasRunningAudio) {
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

      const hasActive =
        this.loadedChoice === "endless-rain" ? this.synthGraph !== null : this.activeVoice !== null;
      if (!this.audioCtx || !hasActive) {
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

  private stopAllVoicesImmediately() {
    this.playbackGen++;
    this.clearAllCleanupTimers();
    this.stopSynthGraphImmediately();
    this.stopBufferVoicesImmediately();
  }

  public stopAll() {
    this.unbindGestureRecovery();
    this.stopAllVoicesImmediately();
    this.emitStatus("off");
  }
}

export const ambientSoundEngine = new AmbientSoundEngine();
