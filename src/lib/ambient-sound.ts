import type { SoundSettings } from "./storage-repository";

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

class AmbientSoundEngine {
  private audioCtx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseSource: AudioBufferSourceNode | null = null;
  private lfoOsc: OscillatorNode | null = null;
  private libraryAudio: HTMLAudioElement | null = null;
  private currentMode: "off" | "rain" | "library" = "off";

  private ensureRainRunning(volume: number) {
    if (typeof window === "undefined") return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.audioCtx) {
      this.audioCtx = new AudioCtx();
    }
    if (this.audioCtx.state === "suspended") {
      this.audioCtx.resume().catch(() => {});
    }

    if (this.currentMode === "rain" && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(Math.max(0.001, volume * 0.28), this.audioCtx.currentTime, 0.08);
      return;
    }

    this.stopAll();
    const ctx = this.audioCtx;
    // Generate 4 seconds of soft pink-ish filtered rain noise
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

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = "lowpass";
    lowpass.frequency.value = 1150;
    lowpass.Q.value = 0.7;

    const highpass = ctx.createBiquadFilter();
    highpass.type = "highpass";
    highpass.frequency.value = 160;

    const gain = ctx.createGain();
    gain.gain.value = Math.max(0.001, volume * 0.28);

    // Subtle slow swell so rain feels natural
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.11;
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain);
    lfoGain.connect(lowpass.frequency);

    source.connect(highpass);
    highpass.connect(lowpass);
    lowpass.connect(gain);
    gain.connect(ctx.destination);

    source.start();
    lfo.start();

    this.noiseSource = source;
    this.lfoOsc = lfo;
    this.masterGain = gain;
    this.currentMode = "rain";
  }

  private async ensureLibraryRunning(volume: number) {
    if (typeof window === "undefined") return;
    const available = await checkLibrarySoundAvailable();
    if (!available) {
      // Gracefully fall back to rain if library audio is missing
      this.ensureRainRunning(volume);
      return;
    }

    if (this.currentMode === "library" && this.libraryAudio) {
      this.libraryAudio.volume = Math.min(1, Math.max(0, volume));
      if (this.libraryAudio.paused) {
        this.libraryAudio.play().catch(() => {});
      }
      return;
    }

    this.stopAll();
    const audio = new Audio("/sounds/library.mp3");
    audio.loop = true;
    audio.volume = Math.min(1, Math.max(0, volume));
    audio.play().catch(() => {});
    this.libraryAudio = audio;
    this.currentMode = "library";
  }

  public sync(settings: SoundSettings) {
    if (!settings.enabled || settings.volume <= 0) {
      this.stopAll();
      return;
    }
    if (settings.choice === "library") {
      void this.ensureLibraryRunning(settings.volume);
    } else {
      this.ensureRainRunning(settings.volume);
    }
  }

  public stopAll() {
    try {
      this.noiseSource?.stop();
      this.noiseSource?.disconnect();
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
      this.masterGain?.disconnect();
    } catch {
      // ignore
    }
    if (this.libraryAudio) {
      this.libraryAudio.pause();
      this.libraryAudio.currentTime = 0;
      this.libraryAudio = null;
    }
    this.noiseSource = null;
    this.lfoOsc = null;
    this.masterGain = null;
    this.currentMode = "off";
  }
}

export const ambientSoundEngine = new AmbientSoundEngine();
