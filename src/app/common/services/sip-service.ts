import { Injectable, OnDestroy } from "@angular/core";
import { BehaviorSubject, firstValueFrom } from "rxjs";
import JsSIP from "jssip";
import { ApiService } from "../api.service";

export type RegState = "off" | "connecting" | "registered" | "failed";
export type CallState = "idle" | "calling" | "incoming" | "active";
export interface CallInfo {
  state: CallState;
  remote: string;
  muted: boolean;
  held: boolean;
}
export interface ExtensionEntry {
  employeeId: string;
  userId: string | null;
  extension: string;
  name: string;
}
interface SipConfig {
  wssUrl: string;
  domain: string;
  extension: string;
  password: string;
  displayName: string;
  iceServers?: RTCIceServer[];
}

const IDLE: CallInfo = { state: "idle", remote: "", muted: false, held: false };
const MAX_RING_MS = 45000; // never ring longer than this, whatever happens

@Injectable({ providedIn: "root" })
export class SipService implements OnDestroy {
  private endpoint = "sip";

  reg$ = new BehaviorSubject<RegState>("off");
  call$ = new BehaviorSubject<CallInfo>(IDLE);
  error$ = new BehaviorSubject<string>("");
  extensions$ = new BehaviorSubject<ExtensionEntry[]>([]);

  private ua: any;
  private session: any;
  private cfg!: SipConfig;
  private audio = new Audio();
  private actx?: AudioContext;
  private ringTimer?: number;
  private ringStart = 0;
  private ringNodes = new Set<OscillatorNode>();
  private notif?: Notification;
  private runId = 0; // lets a newer start()/stop() cancel an older start() still loading

  constructor(private apiService: ApiService) {
    this.audio.autoplay = true;
  }

  /** Call once after login (app shell), NOT inside the chat dialog, so calls ring on every page. */
  async start() {
    if (this.ua) return;
    const run = ++this.runId;
    this.reg$.next("connecting");
    try {
      this.cfg = await firstValueFrom(
        this.apiService.get<SipConfig>(`${this.endpoint}/config`),
      );
    } catch (e: any) {
      if (run !== this.runId) return;
      this.reg$.next("off");
      // 404 = this user has no extension yet. Not an error for the user.
      if (e?.status !== 404) this.error$.next("Could not load phone settings.");
      return;
    }
    // A newer start() or a stop() (logout) happened while loading: do nothing.
    if (run !== this.runId || this.ua) return;

    this.apiService
      .get<ExtensionEntry[]>(`${this.endpoint}/extensions`)
      .subscribe((d) => this.extensions$.next(d));

    const c = this.cfg;
    this.ua = new JsSIP.UA({
      sockets: [new JsSIP.WebSocketInterface(c.wssUrl)],
      uri: `sip:${c.extension}@${c.domain}`,
      authorization_user: c.extension,
      password: c.password,
      display_name: c.displayName,
      register: true,
      session_timers: false,
    });
    this.ua.on("registered", () => {
      this.reg$.next("registered");
      this.error$.next("");
    });
    this.ua.on("unregistered", () => this.reg$.next("off"));
    this.ua.on("disconnected", () => {
      this.reg$.next("failed");
      this.error$.next(
        "Cannot reach the phone system. Check your network or VPN.",
      );
      // A call still ringing can no longer be answered or cancelled reliably over a dead socket.
      if (this.call$.value.state === "incoming") this.reset();
    });
    this.ua.on("registrationFailed", (e: any) => {
      this.reg$.next("failed");
      this.error$.next("Phone registration failed: " + (e.cause || "unknown"));
    });
    this.ua.on("newRTCSession", ({ session, originator }: any) => {
      if (originator !== "remote") return;
      if (this.session) {
        session.terminate({ status_code: 486 });
        return;
      } // busy
      const ext = session.remote_identity.uri.user;
      this.wire(session);
      this.set({ state: "incoming", remote: this.nameFor(ext) });
      this.startRing();
      this.notifyIncoming(this.call$.value.remote);
    });
    this.ua.start();
  }

  isReady() {
    return (
      this.reg$.value === "registered" && this.call$.value.state === "idle"
    );
  }

  /** The chat uses employee or user ids, so match on either. */
  extensionFor(id?: string | null): string | null {
    if (!id) return null;
    const m = this.extensions$.value.find(
      (e) => e.employeeId === id || e.userId === id,
    );
    return m && m.extension !== this.cfg?.extension ? m.extension : null;
  }

  call(ext: string) {
    if (!this.isReady() || !ext) return;
    const s = this.ua.call(`sip:${ext}@${this.cfg.domain}`, {
      mediaConstraints: { audio: true, video: false },
      pcConfig: { iceServers: this.cfg.iceServers ?? [] },
    });
    this.wire(s);
    this.set({ state: "calling", remote: this.nameFor(ext) });
  }

  answer() {
    if (!this.session) return;
    this.stopRing();
    try {
      this.session.answer({
        mediaConstraints: { audio: true, video: false },
        pcConfig: { iceServers: this.cfg.iceServers ?? [] },
      });
    } catch (e) {
      // The call was probably cancelled just before the click.
      console.warn("[sip] answer failed:", e);
      this.reset();
    }
  }
  reject() {
    this.session?.terminate({ status_code: 603 });
  }
  hangup() {
    this.session?.terminate();
  }

  toggleMute() {
    if (!this.session) return;
    const m = this.session.isMuted().audio;
    m
      ? this.session.unmute({ audio: true })
      : this.session.mute({ audio: true });
    this.set({ muted: !m });
  }
  toggleHold() {
    if (!this.session) return;
    const h = this.session.isOnHold().local;
    h ? this.session.unhold() : this.session.hold();
    this.set({ held: !h });
  }

  /** Call from your logout handler. */
  stop() {
    this.runId++; // cancels any start() that is still loading
    this.ua?.stop();
    this.ua = null;
    this.reset();
    this.reg$.next("off");
    this.extensions$.next([]);
  }
  ngOnDestroy() {
    this.stop();
  }

  // ---------- internals ----------
  /**
   * The UCM can offer legacy codecs (e.g. G726-32 on payload type 2) that Chrome refuses to parse,
   * which makes answering fail with "488 Not Acceptable Here". Remove every static payload type
   * (below 96) except PCMU, PCMA and G722 before the browser sees the SDP.
   */
  private cleanSdp(sdp: string): string {
    const keep = new Set(["PCMU", "PCMA", "G722"]);
    const lines = sdp.split(/\r?\n/);
    const drop = new Set<string>();
    for (const l of lines) {
      const m = /^a=rtpmap:(\d+) ([^\/\s]+)/.exec(l);
      if (m && +m[1] < 96 && !keep.has(m[2].toUpperCase())) drop.add(m[1]);
    }
    if (!drop.size) return sdp;
    return lines
      .filter((l) => {
        const m = /^a=(?:rtpmap|fmtp|rtcp-fb):(\d+)/.exec(l);
        return !(m && drop.has(m[1]));
      })
      .map((l) =>
        l.startsWith("m=audio")
          ? l
              .split(" ")
              .filter((t, i) => i < 3 || !drop.has(t))
              .join(" ")
          : l,
      )
      .join("\r\n");
  }

  private wire(s: any) {
    this.session = s;
    // Events from an older, already-replaced session must not touch the current call.
    const current = () => this.session === s;
    s.on("sdp", (e: any) => {
      if (e.originator === "remote") e.sdp = this.cleanSdp(e.sdp);
    });
    s.on("peerconnection", () => this.bindAudio(s));
    this.bindAudio(s);
    s.on("accepted", () => {
      if (!current()) return;
      this.stopRing();
      this.set({ state: "active" });
      this.bindAudio(s);
    });
    s.on("confirmed", () => {
      if (!current()) return;
      this.stopRing();
      this.set({ state: "active" });
      this.bindAudio(s);
    });
    s.on("ended", () => {
      if (current()) this.reset();
    });
    s.on("failed", (e: any) => {
      console.warn("[sip] call failed:", e.cause, e.message?.status_code ?? "");
      if (!current()) return;
      if (e.cause !== "Canceled" && e.cause !== "Rejected")
        this.error$.next("Call failed: " + e.cause);
      this.reset();
    });
  }

  private bindAudio(s: any) {
    const pc: RTCPeerConnection | undefined = s.connection;
    if (!pc) return;
    if (!(pc as any).__bound) {
      (pc as any).__bound = true;
      pc.addEventListener("track", () => this.bindAudio(s));
    }
    const tracks = pc
      .getReceivers()
      .map((r) => r.track)
      .filter((t) => t && t.kind === "audio");
    if (!tracks.length) return;
    const cur = this.audio.srcObject as MediaStream | null;
    if (cur && cur.getAudioTracks()[0] === tracks[0]) return;
    this.audio.srcObject = new MediaStream(tracks);
    this.audio
      .play()
      .catch(() =>
        this.error$.next(
          "Browser blocked call audio. Click the page and retry.",
        ),
      );
  }

  private reset() {
    this.stopRing();
    this.session = null;
    this.audio.srcObject = null;
    this.call$.next(IDLE);
  }
  private set(p: Partial<CallInfo>) {
    this.call$.next({ ...this.call$.value, ...p });
  }
  private nameFor(ext: string) {
    return this.extensions$.value.find((e) => e.extension === ext)?.name || ext;
  }

  /** Desktop notification when a call arrives while this tab is in the background. */
  private notifyIncoming(who: string) {
    if (
      typeof Notification === "undefined" ||
      Notification.permission !== "granted"
    )
      return;
    if (!document.hidden && document.hasFocus()) return; // popup is already visible
    this.closeNotif();
    try {
      this.notif = new Notification("Incoming call", {
        body: who,
        tag: "incoming-call",
        requireInteraction: true,
      });
      this.notif.onclick = () => {
        window.focus();
        this.closeNotif();
      };
    } catch {
      /* some mobile browsers do not allow this constructor */
    }
  }
  private closeNotif() {
    this.notif?.close();
    this.notif = undefined;
  }
  /** Call from a button click if the user has not granted notification permission yet. */
  async requestNotifications() {
    if (
      typeof Notification !== "undefined" &&
      Notification.permission === "default"
    ) {
      await Notification.requestPermission();
    }
  }

  private startRing() {
    this.stopRing(); // never leave an old timer running
    this.actx ??= new AudioContext();
    this.actx.resume().catch(() => {});
    this.ringStart = Date.now();
    const beep = () => {
      // Safety net: ring only while a call is still waiting to be answered, and never for long.
      if (
        this.call$.value.state !== "incoming" ||
        Date.now() - this.ringStart > MAX_RING_MS
      ) {
        console.warn("[sip] ring stopped by safety check");
        this.stopRing();
        return;
      }
      const a = this.actx!;
      // If the browser has the audio context suspended, skip instead of queueing sounds
      // that would all play at once when the user clicks.
      if (a.state !== "running") return;
      const o = a.createOscillator(),
        g = a.createGain();
      o.frequency.value = 440;
      g.gain.value = 0.15;
      o.connect(g);
      g.connect(a.destination);
      this.ringNodes.add(o);
      o.onended = () => {
        this.ringNodes.delete(o);
        o.disconnect();
        g.disconnect();
      };
      o.start();
      o.stop(a.currentTime + 0.4);
    };
    beep();
    this.ringTimer = window.setInterval(beep, 2000);
  }
  private stopRing() {
    this.closeNotif();
    if (this.ringTimer) {
      clearInterval(this.ringTimer);
      this.ringTimer = undefined;
    }
    this.ringNodes.forEach((o) => {
      try {
        o.stop();
        o.disconnect();
      } catch {
        /* already stopped */
      }
    });
    this.ringNodes.clear();
  }
}
