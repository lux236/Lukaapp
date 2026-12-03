// Assistant: builds a compact text summary of the profile's own data for the AI, plus voice in/out.
// The AI itself runs on the server (supabase/functions/assistant), the key never reaches the phone.

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const r2 = (n) => Math.round(Number(n) * 100) / 100;

/** Text summary of the app data. h = { catLabel(id), guideOf(car) -> {name, jobs, hood}, lang }. */
export function buildData(S, h) {
  const out = [], now = new Date(), td = iso(now);
  const ago = (days) => iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() - days));
  out.push(`Profile: ${S.profile?.display_name || "LL"}. Currency ${S.profile?.currency || "EUR"}.${S.profile?.budget || S.profile?.monthly_budget ? " Monthly budget " + (S.profile.budget ?? S.profile.monthly_budget) + "." : ""}`);

  // calendar: all events (they repeat), to-dos from 60 days back on
  out.push("\n## Calendar events (date | time | title | repeat)");
  for (const e of [...S.evs].sort((a, b) => a.on_date.localeCompare(b.on_date)))
    out.push(`${e.on_date} | ${e.at_time ? e.at_time.slice(0, 5) : "all day"} | ${e.title} | ${e.repeat || "none"}`);
  out.push("\n## To-dos (date | done | title)");
  for (const x of S.todos.filter((x) => x.on_date >= ago(60)).sort((a, b) => a.on_date.localeCompare(b.on_date)))
    out.push(`${x.on_date} | ${x.done ? "done" : "open"} | ${x.title}`);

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
    out.push(`${e.spent_on} | ${r2(e.total)} | ${[e.shop, e.note].filter(Boolean).join(" / ") || "-"} | ${det}`);
  }
  out.push("\n## Income, last 12 months (date | amount | category | note)");
  for (const i of S.incs.filter((i) => i.received_on >= from)) out.push(`${i.received_on} | ${r2(i.amount)} | ${h.catLabel(i.category_id)} | ${i.note || "-"}`);
  if (S.recs?.length) {
    out.push("\n## Repeating expenses (amount | repeat | from | category | note)");
    S.recs.forEach((r) => out.push(`${r2(r.amount)} | ${r.repeat} | ${r.start_date} | ${h.catLabel(r.category_id)} | ${r.note || "-"}`));
  }

  // cars: details, built-in guides (bulbs etc.), history
  for (const c of S.cars) {
    const g = h.guideOf(c), parts = { ...(c.parts || {}) }; delete parts.guides; delete parts.guide;
    out.push(`\n## Car: ${c.name}${g?.name ? " (" + g.name + ")" : ""}`);
    for (const [k, v] of Object.entries(parts)) if (v && typeof v === "object" && Object.keys(v).length) out.push(`${k}: ${Object.entries(v).map(([a, b]) => `${a} = ${b}`).join(", ")}`);
    for (const j of g?.jobs || []) {
      const gd = c.parts?.guides?.[j.id] || j.guide;
      if (gd?.steps?.length) out.push(`Guide "${j.en}": ${gd.tools?.length ? "tools " + gd.tools.join(", ") + ". " : ""}${gd.steps.map((s) => s.text).filter(Boolean).join(" | ")}`);
    }
    const logs = S.carLogs.filter((l) => l.car_id === c.id).slice(0, 40);
    if (logs.length) out.push("History (date | km | what | note): " + logs.map((l) => `${l.done_on} | ${l.km ?? "-"} | ${l.part.replace(/^job:/, "")} | ${l.note || "-"}`).join(" ;; "));
  }

  if (S.wos?.length) {
    out.push("\n## Workouts (latest 60)");
    S.wos.slice(0, 60).forEach((w) => out.push(`${(w.done_on || w.created_at || "").slice(0, 10)} | ${w.kind === "reps" ? `${w.exercise} ${w.reps} reps` : w.kind === "warmup" ? "warmup 10 min" : `HIIT ${w.low_s}/${w.high_s} x ${w.rounds}${w.warmup ? " + warmup" : ""}`}`));
  }
  if (S.wishes?.length) out.push("\n## Wishlist\n" + S.wishes.map((w) => `${w.name}${w.price != null ? " ~" + w.price : ""}`).join("; "));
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
