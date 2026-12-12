"use client";

class SwarnaAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = true;

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(nextMuted: boolean): void {
    this.muted = nextMuted;
    if (!nextMuted) {
      this.ensureContext();
    }
  }

  ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  tone(
    freq = 440,
    dur = 0.25,
    type: OscillatorType = "sine",
    vol = 0.045
  ): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      osc.type = type;
      osc.frequency.value = freq;
      filter.type = "lowpass";
      filter.frequency.value = 2500;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(vol, ctx.currentTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      osc.connect(filter).connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur + 0.03);
    } catch {
      // Ignore audio scheduling errors in restricted contexts.
    }
  }

  bellSound(): void {
    this.tone(660, 0.8, "sine", 0.07);
    setTimeout(() => this.tone(990, 0.65, "sine", 0.03), 60);
    setTimeout(() => this.tone(1320, 0.5, "sine", 0.02), 140);
  }
}

export const swarnaAudio = new SwarnaAudioEngine();
