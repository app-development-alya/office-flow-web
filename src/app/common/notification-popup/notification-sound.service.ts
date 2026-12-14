import { Injectable } from "@angular/core";

/** Plays a short two-note chime when a push notification arrives. */
@Injectable({
  providedIn: "root",
})
export class NotificationSoundService {
  private ctx?: AudioContext;
  private lastNote?: OscillatorNode;

  constructor() {
    // Browsers only allow sound after the user has interacted with the page.
    const options = { once: true, capture: true };
    document.addEventListener("click", this.unlock, options);
    document.addEventListener("keydown", this.unlock, options);
  }

  async play(): Promise<void> {
    if (!this.ctx) return;
    try {
      // Every open tab receives the push; the lock lets only one of them chime.
      await navigator.locks.request(
        "notification-sound",
        { ifAvailable: true },
        async (lock) => {
          if (!lock) return;
          await this.chime(this.ctx!);
          await new Promise((resolve) => setTimeout(resolve, 1000));
        },
      );
    } catch (err) {
      console.warn("Could not play notification sound", err);
    }
  }

  private unlock = () => {
    if (this.ctx || typeof AudioContext === "undefined") return;
    const ctx = (this.ctx = new AudioContext());
    ctx
      .resume()
      .then(() => {
        // Stay suspended between chimes so the audio device is not held open.
        if (!this.lastNote) return ctx.suspend();
        return;
      })
      .catch(() => {});
  };

  private async chime(ctx: AudioContext) {
    await ctx.resume();
    const start = ctx.currentTime + 0.1;
    this.note(ctx, 880, start);
    const last = this.note(ctx, 1174.66, start + 0.2);
    this.lastNote = last;
    last.onended = () => {
      if (this.lastNote !== last) return;
      this.lastNote = undefined;
      ctx.suspend().catch(() => {});
    };
  }

  private note(ctx: AudioContext, frequency: number, at: number) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.5, at + 0.02);
    gain.gain.setValueAtTime(0.5, at + 0.15);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 1);
    osc.connect(gain).connect(ctx.destination);
    osc.start(at);
    osc.stop(at + 1);
    return osc;
  }
}
