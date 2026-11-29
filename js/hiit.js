// HIIT / warmup timer. Beeps are scheduled ahead on the Web Audio clock, so they stay on time
// even if the screen code is slowed down; pausing suspends that clock.
export const READY = 5; // seconds of "Get ready" before the first phase

export function buildPlan({ warmup, low, high, rounds }) {
  const p = [{ name: "Get ready", sec: READY, cls: "ready" }];
  if (warmup) p.push({ name: "Warmup", sec: 600, cls: "warm" });
  for (let r = 1; r <= rounds; r++) {
    if (low > 0) p.push({ name: "Low", sec: low, cls: "low", round: r });
    if (high > 0) p.push({ name: "High", sec: high, cls: "high", round: r });
  }
  return p;
}
export const planTotal = (p) => p.reduce((a, x) => a + x.sec, 0);

export class Timer {
  constructor(plan, onTick, onDone) {
    this.plan = plan; this.onTick = onTick; this.onDone = onDone;
    this.total = planTotal(plan);
    this.offset = 0; // seconds into the plan where the current audio clock started
    this.paused = false;
  }
  start(at = 0) {
    this.stopAudio();
    this.offset = at;
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC();
    this.t0 = this.ctx.currentTime + 0.05;
    this.schedule();
    // keeps the timer (and the floating window) updating while you're in another app:
    // audio callbacks keep firing when page timers are slowed down in the background
    try {
      const sp = this.ctx.createScriptProcessor(4096, 1, 1);
      sp.onaudioprocess = () => { const n = performance.now(); if (!this.paused && n - (this.lastTick || 0) > 240) this.tick(); };
      sp.connect(this.ctx.destination);
    } catch (e) {}
    clearInterval(this.iv);
    this.iv = setInterval(() => this.tick(), 200);
    this.wake();
    this.tick();
  }
  // beep(seconds into plan, freq, length)
  schedule() {
    let t = 0;
    const beep = (at, f, len) => {
      if (at < this.offset) return;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain(), when = this.t0 + (at - this.offset);
      o.frequency.value = f; o.type = "square";
      g.gain.setValueAtTime(0.0001, when); g.gain.exponentialRampToValueAtTime(0.35, when + 0.01);
      g.gain.setValueAtTime(0.35, when + len - 0.03); g.gain.exponentialRampToValueAtTime(0.0001, when + len);
      o.connect(g).connect(this.ctx.destination); o.start(when); o.stop(when + len + 0.02);
    };
    this.plan.forEach((ph, i) => {
      const end = t + ph.sec, last = i === this.plan.length - 1;
      [3, 2, 1].forEach((s) => { if (ph.sec > s) beep(end - s, 880, 0.12); }); // 3-2-1 countdown
      if (last) { beep(end, 1320, 0.25); beep(end + 0.35, 1320, 0.25); beep(end + 0.7, 1320, 0.6); } // finished
      else beep(end, this.plan[i + 1].cls === "high" ? 1320 : 990, 0.5); // switch
      t = end;
    });
  }
  elapsed() { return this.ctx ? Math.max(0, this.ctx.currentTime - this.t0) + this.offset : this.offset; }
  state() {
    const e = Math.min(this.elapsed(), this.total);
    let t = 0;
    for (let i = 0; i < this.plan.length; i++) {
      const ph = this.plan[i];
      if (e < t + ph.sec) return { i, ph, left: t + ph.sec - e, totalLeft: this.total - e, next: this.plan[i + 1] };
      t += ph.sec;
    }
    return { done: true, totalLeft: 0 };
  }
  tick() {
    if (this.over) return;
    this.lastTick = performance.now();
    const s = this.state();
    this.onTick(s);
    if (s.done) { this.finish(); this.onDone(); }
  }
  async pause() { if (this.paused || !this.ctx) return; this.paused = true; await this.ctx.suspend(); clearInterval(this.iv); this.release(); this.tick(); }
  async resume() { if (!this.paused) return; this.paused = false; await this.ctx.resume(); this.iv = setInterval(() => this.tick(), 200); this.wake(); }
  skip() {
    const s = this.state(); if (s.done) return;
    let t = 0; for (let k = 0; k <= s.i; k++) t += this.plan[k].sec;
    this.paused = false; this.start(t);
  }
  async wake() { try { this.lock = await navigator.wakeLock?.request("screen"); } catch (e) {} }
  release() { try { this.lock?.release(); } catch (e) {} this.lock = null; }
  stopAudio() { try { this.ctx?.close(); } catch (e) {} this.ctx = null; }
  finish() { this.over = true; clearInterval(this.iv); this.release(); setTimeout(() => this.stopAudio(), 2000); }
  stop() { this.over = true; clearInterval(this.iv); this.release(); this.stopAudio(); }
}

export const mmss = (s) => { s = Math.ceil(s); return s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : String(s); };
