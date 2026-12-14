// Assistant: builds a compact text summary of the profile's own data for the AI, plus voice in/out.
// The AI itself runs on the server (supabase/functions/assistant), the key never reaches the phone.

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const r2 = (n) => Math.round(Number(n) * 100) / 100;

/** Text summary of the app data. h = { catLabel(id), guideOf(car) -> {name, jobs, hood}, cats: [names], incCats: [names],
 *  carParts: {key: [fields]}, presets: [[low, high, rounds]], refs: {} }. Rows the assistant may change or delete get a short
 *  [ref] like [ev3]; h.refs is filled with ref -> { kind, id, label } so the app knows what the AI means. */
export function buildData(S, h) {
  const out = [], now = new Date(), td = iso(now), refs = h.refs || {}, n = {};
  const ref = (p, kind, id, label) => { n[p] = (n[p] || 0) + 1; const r = p + n[p]; refs[r] = { kind, id, label }; return `[${r}] `; };
  const ago = (days) => iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() - days));
  out.push(`Profile: ${S.profile?.display_name || "LL"}. Currency ${S.profile?.currency || "EUR"}.${S.profile?.budget || S.profile?.monthly_budget ? " Monthly budget " + (S.profile.budget ?? S.profile.monthly_budget) + "." : ""}`);

  // calendar: all events (they repeat), to-dos from 60 days back on
  out.push("\n## Calendar events (date | time | title | repeat)");
  for (const e of [...S.evs].sort((a, b) => a.on_date.localeCompare(b.on_date)))
    out.push(ref("ev", "event", e.id, `${e.title} · ${e.on_date}${e.at_time ? " " + e.at_time.slice(0, 5) : ""}`) + `${e.on_date} | ${e.at_time ? e.at_time.slice(0, 5) : "all day"} | ${e.title} | ${e.repeat || "none"}`);
  out.push("\n## To-dos (date | done | title)");
  for (const x of S.todos.filter((x) => x.on_date >= ago(60)).sort((a, b) => a.on_date.localeCompare(b.on_date)))
    out.push(ref("td", "todo", x.id, `${x.title} · ${x.on_date}`) + `${x.on_date} | ${x.done ? "done" : "open"} | ${x.title}`);

  // finance: last 12 months. Per expense: date | total | shop/note | items with category (items only for the last 4 months, else per category)
  const from = ago(366), recent = ago(122);
  out.push("\n## Expenses, last 12 months (date | total | shop/note | items: name amount [category])");
  for (const e of S.exps.filter((e) => e.spent_on >= from)) {
    const items = e.items || [];
    let det;
    if (e.spent_on >= recent || items.length <= 3) det = items.map((i) => `${i.name} ${r2(i.amount)} [${h.catLabel(i.category_id)}]`).join("; ");
    else {
      const by = {}; items.forEach((i) => { const k = h.catLabel(i.category_id); by[k] = (by[k] || 0) + Number(i.amount); });
      det = Object.entries(by).map(([k, v]) => `${k} ${r2(v)}`).join("; ");
    }
    const what = [e.shop, e.note].filter(Boolean).join(" / ") || (items.length === 1 ? h.catLabel(items[0].category_id) : "-");
    out.push((e.jar_receipt_id ? "" : ref("ex", "expense", e.id, `${r2(e.total)} € · ${what} · ${e.spent_on}`)) + `${e.spent_on} | ${r2(e.total)} | ${[e.shop, e.note].filter(Boolean).join(" / ") || "-"} | ${det}`);
  }
  out.push("\n## Income, last 12 months (date | amount | category | note)");
  for (const i of S.incs.filter((i) => i.received_on >= from)) out.push(ref("in", "income", i.id, `${r2(i.amount)} € · ${h.catLabel(i.category_id)} · ${i.received_on}`) + `${i.received_on} | ${r2(i.amount)} | ${h.catLabel(i.category_id)} | ${i.note || "-"}`);
  if (S.recs?.length) {
    out.push("\n## Repeating expenses (amount | repeat | from | category | note)");
    S.recs.forEach((r) => out.push(`${r2(r.amount)} | ${r.repeat} | ${r.start_date} | ${h.catLabel(r.category_id)} | ${r.note || "-"}`));
  }

  // cars: details, built-in guides (bulbs etc.), history
  for (const c of S.cars) {
    const g = h.guideOf(c), parts = { ...(c.parts || {}) }; delete parts.guides; delete parts.guide;
    out.push(`\n## Car: ${c.name}${g?.name ? " (" + g.name + ")" : ""}${S.cars.length > 1 && c === S.cars[0] ? " (first car)" : ""}`);
    if (g?.jobs?.length) out.push("Jobs (for car history, part = job:<id>): " + g.jobs.map((j) => `job:${j.id} = ${j.en}`).join(", "));
    for (const [k, v] of Object.entries(parts)) if (v && typeof v === "object" && Object.keys(v).length) out.push(`${k}: ${Object.entries(v).map(([a, b]) => `${a} = ${b}`).join(", ")}`);
    for (const j of g?.jobs || []) {
      const gd = c.parts?.guides?.[j.id] || j.guide;
      if (gd?.steps?.length) out.push(`Guide "${j.en}": ${gd.tools?.length ? "tools " + gd.tools.join(", ") + ". " : ""}${gd.steps.map((s) => s.text).filter(Boolean).join(" | ")}`);
    }
    const logs = S.carLogs.filter((l) => l.car_id === c.id).slice(0, 40);
    if (logs.length) out.push("History (date | km | what | note): " + logs.map((l) => ref("cl", "car_log", l.id, `${c.name}: ${l.part.replace(/^job:/, "")} · ${l.done_on}${l.note ? " · " + l.note : ""}`) + `${l.done_on} | ${l.km ?? "-"} | ${l.part.replace(/^job:/, "")} | ${l.note || "-"}`).join(" ;; "));
  }

  if (S.wos?.length) {
    out.push("\n## Workouts (latest 60)");
    S.wos.slice(0, 60).forEach((w) => out.push(ref("wo", "workout", w.id, `${(w.done_on || w.created_at || "").slice(0, 10)} ${w.kind === "reps" ? w.exercise + " " + w.reps : w.kind}`) + `${(w.done_on || w.created_at || "").slice(0, 10)} | ${w.kind === "reps" ? `${w.exercise} ${w.reps} reps` : w.kind === "warmup" ? "warmup 10 min" : `HIIT ${w.low_s}/${w.high_s} x ${w.rounds}${w.warmup ? " + warmup" : ""}`}`));
  }
  if (S.wishes?.length) out.push("\n## Wishlist (still to buy)\n" + S.wishes.map((w) => ref("wi", "wish", w.id, w.name + (w.price != null ? " · " + w.price + " €" : "")) + `${w.name}${w.price != null ? " ~" + w.price : ""}`).join("\n"));
  if (S.ideas?.length) out.push("\n## Ideas (newest first)\n" + S.ideas.slice(0, 80).map((x) => ref("id", "idea", x.id, x.text.slice(0, 80)) + `${x.created_at.slice(0, 10)} | ${x.text}`).join("\n"));
  if (h.food) {
    out.push("\n## Food plan today (meal id | eaten?)\n" + h.food.plan.join("\n"));
    out.push("\n## Food logged, last 14 days (date | kcal | protein g | name)");
    h.food.rows.forEach((r) => out.push(ref("fd", r.meal === "creatine" ? "creatine" : "meal", r.id, `${r.name} · ${r.eaten_on}`) + `${r.eaten_on} | ${Math.round(r.kcal)} | ${r.protein} | ${r.name}`));
    out.push("\n## Food LL can log (id | name | amount | kcal | protein)\n" + h.food.list.join("\n"));
  }
  if (h.presets) out.push("\n## HIIT presets (work/rest seconds x rounds)\n" + h.presets.map(([l, hi, r], i) => (i ? ref("pr", "preset", `${l},${hi},${r}`, `${l}/${hi} × ${r}`) : "[built in] ") + `${l}/${hi} x ${r}`).join("\n"));
  if (h.cats) out.push("\n## Expense categories\n" + h.cats.join("; "));
  if (h.incCats) out.push("\n## Income categories\n" + h.incCats.join("; "));
  if (h.carParts) out.push("\n## Car detail fields (part: fields)\n" + Object.entries(h.carParts).map(([k, f]) => `${k}: ${f.join(", ")}`).join("\n"));
  h.refs = refs;
  out.push(`\nToday is ${td}.`);
  return out.join("\n");
}

/* ---------- voice ---------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
export const canListen = !!SR;
const SPEECH = { en: "en-US", sl: "sl-SI" };

/** Starts listening. onText(text, final) is called as words come in; onEnd() when it stops. Returns a stop() function. */
export function listen(lang, onText, onEnd, onError) {
  const r = new SR();
  r.lang = SPEECH[lang] || "en-US"; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
  let text = "";
  r.onresult = (e) => { text = [...e.results].map((x) => x[0].transcript).join(" "); onText(text, e.results[e.results.length - 1].isFinal); };
  r.onerror = (e) => onError?.(e.error);
  r.onend = () => onEnd(text);
  r.start();
  return () => { try { r.stop(); } catch (e) {} };
}

/** Reads text aloud. Resolves true when it has finished speaking, false at once if the phone has no voice for that
 * language (an English voice would mangle Slovenian). Voices can load late, so it waits for them briefly. */
export async function speak(text, lang) {
  const ss = window.speechSynthesis; if (!ss) return false;
  const want = (SPEECH[lang] || "en-US").slice(0, 2);
  let voices = ss.getVoices();
  if (!voices.length) voices = await new Promise((res) => { const done = () => res(ss.getVoices()); ss.addEventListener("voiceschanged", done, { once: true }); setTimeout(done, 1200); });
  const v = voices.find((x) => x.lang?.replace("_", "-").toLowerCase().startsWith(want));
  if (!v) return false;
  ss.cancel();
  return new Promise((res) => {
    const u = new SpeechSynthesisUtterance(text); u.lang = v.lang; try { u.voice = v; } catch (e) {} u.rate = 1.3; // LL: a bit faster than normal
    u.onend = () => res(true); u.onerror = () => res(true);
    ss.speak(u);
  });
}
export const stopSpeaking = () => window.speechSynthesis?.cancel();
/** "stop", "konec", "hvala, to je vse", "that's all"… ends talk mode */
export const isStopWord = (s) => /^(stop+|ustavi|konec|nehaj|dovolj|(hvala,? )?to je (vse|to)|(thanks,? )?that'?s (all|it)|that is all|end)[.!]*$/i.test(String(s).trim());

/* ---------- own microphone recording (no beep) ---------- */
// The phone's speech recognizer beeps every time it starts, and a web page can't turn that off. Instead the app
// listens to the microphone itself, notices when you start and stop talking, and sends the recording (16 kHz WAV)
// to the AI, which writes down what you said and answers in one step.
const AC = window.AudioContext || window.webkitAudioContext;
export const canRecord = !!(navigator.mediaDevices?.getUserMedia && AC);
export class VoiceRec {
  async open() {
    this.ctx = new AC(); // created during the tap, so the phone lets it run
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    const src = this.ctx.createMediaStreamSource(this.stream);
    this.proc = this.ctx.createScriptProcessor(4096, 1, 1);
    this.proc.onaudioprocess = (e) => this.turn?.(e.inputBuffer.getChannelData(0));
    src.connect(this.proc); this.proc.connect(this.ctx.destination); // outputs silence; needed so it keeps running
    this.floor = 0.01;
  }
  /** Waits for you to speak, records until you've been quiet for endSilence ms. Resolves base64 WAV, or null if
   *  nobody spoke within maxWait ms (or stop() was called). */
  listen({ maxWait = 20000, endSilence = 1300, maxLen = 30000 } = {}) {
    if (this.ctx.state === "suspended") this.ctx.resume();
    const rate = this.ctx.sampleRate, t0 = performance.now();
    let pre = [], chunks = null, loud = 0, lastVoice = 0, started = 0;
    return new Promise((resolve) => {
      const done = (v) => { this.turn = null; this.cancel = null; resolve(v); };
      this.cancel = () => done(null);
      this.turn = (buf) => {
        const now = performance.now(), copy = new Float32Array(buf);
        let sum = 0; for (let i = 0; i < copy.length; i++) sum += copy[i] * copy[i];
        const rms = Math.sqrt(sum / copy.length), thr = Math.max(0.012, this.floor * 3);
        if (!chunks) {
          this.floor = this.floor * 0.95 + Math.min(rms, 0.05) * 0.05; // background noise level
          pre.push(copy); if (pre.length > 4) pre.shift(); // keep ~0.3 s before speech starts
          loud = rms > thr ? loud + 1 : 0;
          if (loud >= 2) { chunks = pre; pre = null; lastVoice = started = now; }
          else if (now - t0 > maxWait) done(null);
          return;
        }
        chunks.push(copy);
        if (rms > thr) lastVoice = now;
        if (now - lastVoice > endSilence || now - started > maxLen) done(toWav(chunks, rate));
      };
    });
  }
  stop() { this.cancel?.(); }
  close() { this.stop(); try { this.stream?.getTracks().forEach((t) => t.stop()); this.ctx?.close(); } catch (e) {} }
}
function toWav(chunks, rate) {
  const out = 16000, step = rate / out, total = chunks.reduce((n, c) => n + c.length, 0);
  const all = new Float32Array(total); let o = 0; for (const c of chunks) { all.set(c, o); o += c.length; }
  const n = Math.floor(total / step), dv = new DataView(new ArrayBuffer(44 + n * 2));
  const w = (p, s) => [...s].forEach((ch, i) => dv.setUint8(p + i, ch.charCodeAt(0)));
  w(0, "RIFF"); dv.setUint32(4, 36 + n * 2, true); w(8, "WAVE"); w(12, "fmt "); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true);
  dv.setUint16(22, 1, true); dv.setUint32(24, out, true); dv.setUint32(28, out * 2, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true);
  w(36, "data"); dv.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) { // average the samples that fall into each output sample
    const a = Math.floor(i * step), b = Math.max(a + 1, Math.floor((i + 1) * step)); let s = 0;
    for (let j = a; j < b; j++) s += all[j];
    dv.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s / (b - a))) * 0x7fff, true);
  }
  const bytes = new Uint8Array(dv.buffer); let str = "";
  for (let i = 0; i < bytes.length; i += 0x8000) str += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(str);
}

/** Plays a base64 WAV; resolves when it has finished (or failed). */
export function playWav(b64, rate = 1.1) {
  return new Promise((res) => {
    const a = new Audio("data:audio/wav;base64," + b64); a.playbackRate = rate; playWav.cur = a;
    a.onended = () => res(true); a.onerror = () => res(false);
    a.play().catch(() => res(false));
  });
}
export const stopAudio = () => { try { playWav.cur?.pause(); } catch (e) {} stopSpeaking(); };
