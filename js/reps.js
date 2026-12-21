// Camera rep counter. Pose tracking runs on the phone (MediaPipe, free); no video leaves the phone.
const MP = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
const MODEL = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

export const EXERCISES = {
  squat: { name: "Squats", tip: "Stand side-on to the phone, whole body in view." },
  pushup: { name: "Push-ups", tip: "Put the phone on the floor, side-on, whole body in view." },
  jack: { name: "Jumping jacks", tip: "Face the phone, whole body in view." },
};

const angle = (a, b, c) => {
  const r = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x);
  let d = Math.abs((r * 180) / Math.PI); return d > 180 ? 360 - d : d;
};
const vis = (...ps) => ps.every((p) => p && (p.visibility ?? 1) > 0.5);
// the side of the body the camera sees best
function side(lm, l, r) {
  const sl = l.reduce((a, i) => a + (lm[i]?.visibility ?? 0), 0), sr = r.reduce((a, i) => a + (lm[i]?.visibility ?? 0), 0);
  return (sl >= sr ? l : r).map((i) => lm[i]);
}

// Each counter gets one pose per frame and returns the rep count. Up/down thresholds have a gap
// between them, so wobbling around one angle doesn't count extra reps.
export function makeCounter(kind) {
  let state = null, reps = 0;
  const step = (pos) => { if (pos && pos !== state) { if (state === "down" && pos === "up") reps++; state = pos; } };
  const jstep = (pos) => { if (pos && pos !== state) { if (state === "closed" && pos === "open") reps++; state = pos; } };
  return {
    get reps() { return reps; },
    // returns true when the body was seen well enough
    feed(lm) {
      if (!lm) return false;
      if (kind === "squat") {
        const [hip, knee, ankle] = side(lm, [23, 25, 27], [24, 26, 28]);
        if (!vis(hip, knee, ankle)) return false;
        const a = angle(hip, knee, ankle);
        step(a < 100 ? "down" : a > 160 ? "up" : null); return true;
      }
      if (kind === "pushup") {
        const [sh, el, wr] = side(lm, [11, 13, 15], [12, 14, 16]);
        if (!vis(sh, el, wr)) return false;
        const a = angle(sh, el, wr);
        step(a < 90 ? "down" : a > 150 ? "up" : null); return true;
      }
      if (kind === "jack") {
        const [ls, rs, lw, rw, la, ra] = [11, 12, 15, 16, 27, 28].map((i) => lm[i]);
        if (!vis(ls, rs, lw, rw, la, ra)) return false;
        const sw = Math.abs(ls.x - rs.x) || 0.01, feet = Math.abs(la.x - ra.x) / sw, shY = (ls.y + rs.y) / 2;
        const handsUp = lw.y < shY && rw.y < shY, handsDown = lw.y > shY && rw.y > shY;
        jstep(handsUp && feet > 1.4 ? "open" : handsDown && feet < 1.1 ? "closed" : null); return true;
      }
      return false;
    },
  };
}

let landmarker = null;
async function loadLandmarker() {
  if (landmarker) return landmarker;
  const { FilesetResolver, PoseLandmarker } = await import(`${MP}/vision_bundle.mjs`);
  const files = await FilesetResolver.forVisionTasks(`${MP}/wasm`);
  const opts = (delegate) => ({ baseOptions: { modelAssetPath: MODEL, delegate }, runningMode: "VIDEO", numPoses: 1 });
  try { landmarker = await PoseLandmarker.createFromOptions(files, opts("GPU")); }
  catch (e) { landmarker = await PoseLandmarker.createFromOptions(files, opts("CPU")); }
  return landmarker;
}

const BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];

// Runs the camera + counting. onUpdate({reps, seen, loading, error}) is called as things change.
export class RepSession {
  constructor(kind, video, canvas, onUpdate) {
    this.kind = kind; this.video = video; this.canvas = canvas; this.onUpdate = onUpdate;
    this.counter = makeCounter(kind); this.running = false; this.lastReps = 0;
  }
  async start() {
    this.onUpdate({ loading: true, reps: 0 });
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
    } catch (e) { this.onUpdate({ error: "Camera not allowed. Allow the camera for Lukaverse and try again." }); return; }
    this.video.srcObject = this.stream; await this.video.play();
    try { await loadLandmarker(); } catch (e) { console.error(e); this.onUpdate({ error: "Couldn't load the pose tracker. Check your internet and try again." }); return; }
    if (this.stopped) return;
    this.t0 = performance.now(); this.running = true;
    try { this.lock = await navigator.wakeLock?.request("screen"); } catch (e) {}
    const AC = window.AudioContext || window.webkitAudioContext; try { this.ac = new AC(); } catch (e) {}
    this.loop();
  }
  loop() {
    if (!this.running) return;
    const v = this.video;
    if (v.readyState >= 2) {
      const res = landmarker.detectForVideo(v, performance.now());
      const lm = res.landmarks?.[0];
      const seen = this.counter.feed(lm);
      this.draw(lm);
      if (this.counter.reps !== this.lastReps) { this.lastReps = this.counter.reps; this.beep(); }
      this.onUpdate({ reps: this.counter.reps, seen, secs: (performance.now() - this.t0) / 1000 });
    }
    this.raf = requestAnimationFrame(() => this.loop());
  }
  draw(lm) {
    const c = this.canvas, v = this.video; c.width = v.videoWidth; c.height = v.videoHeight;
    const g = c.getContext("2d"); g.clearRect(0, 0, c.width, c.height); if (!lm) return;
    g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = 4; g.lineCap = "round";
    BONES.forEach(([a, b]) => { if (vis(lm[a], lm[b])) { g.beginPath(); g.moveTo(lm[a].x * c.width, lm[a].y * c.height); g.lineTo(lm[b].x * c.width, lm[b].y * c.height); g.stroke(); } });
  }
  beep() {
    if (!this.ac) return; const t = this.ac.currentTime, o = this.ac.createOscillator(), g = this.ac.createGain();
    o.frequency.value = 1100; g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
    o.connect(g).connect(this.ac.destination); o.start(t); o.stop(t + 0.16);
  }
  get reps() { return this.counter.reps; }
  get secs() { return this.t0 ? (performance.now() - this.t0) / 1000 : 0; }
  stop() {
    this.stopped = true; this.running = false; cancelAnimationFrame(this.raf);
    this.stream?.getTracks().forEach((t) => t.stop());
    try { this.lock?.release(); } catch (e) {} try { this.ac?.close(); } catch (e) {}
  }
}
