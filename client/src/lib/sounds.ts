"use client";

class SoundManager {
  private ctx: AudioContext | null = null;
  private ringInterval: ReturnType<typeof setInterval> | null = null;

  private getContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx?.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    startTime: number,
    duration: number,
    volume = 0.12,
    type: OscillatorType = "sine"
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + duration);
  }

  /** Crisp two-note incoming message chime */
  playMessagePop() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(987.77, now, 0.12, 0.1, "sine"); // B5
    this.playTone(1318.51, now + 0.09, 0.22, 0.12, "sine"); // E6
  }

  /** Looping incoming call ringtone */
  startRingtone() {
    this.stopAllLoops();
    const playSequence = () => {
      const ctx = this.getContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const notes = [659.25, 830.61, 987.77, 1318.51]; // E5, G#5, B5, E6
      notes.forEach((freq, idx) => {
        this.playTone(freq, now + idx * 0.14, 0.28, 0.14, "triangle");
      });
    };

    playSequence();
    this.ringInterval = setInterval(playSequence, 2400);
  }

  /** Outgoing caller ringback tone */
  startDialTone() {
    this.stopAllLoops();
    const playPulse = () => {
      const ctx = this.getContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      this.playTone(440, now, 0.8, 0.06, "sine");
      this.playTone(480, now, 0.8, 0.06, "sine");
    };

    playPulse();
    this.ringInterval = setInterval(playPulse, 3000);
  }

  stopAllLoops() {
    if (this.ringInterval) {
      clearInterval(this.ringInterval);
      this.ringInterval = null;
    }
  }
}

export const soundManager = new SoundManager();
