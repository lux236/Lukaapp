// Assistant: passes LL's chat to Google Gemini and returns { heard, reply, confirm, actions, deals }.
// The app sends a short summary of the profile's own data (calendar, finance, car, fitness, wishlist) with each question,
// so this function never reads the database itself. Actions are only proposals: the app shows them and saves them
// after LL approves (button, or "yes" -> confirm=true). It never sees or changes the trading bot.
// Deals: when LL asks to find a product, the AI fills "search"; deals.ts reads the shops and a second AI call picks the offers.
// Key: Edge Function secret GEMINI_API_KEY, or else row 'gemini_api_key' in table app_secrets (RLS, no policies:
// only the service role can read it). Free key from aistudio.google.com. Optional GEMINI_MODEL.
// Swapping to another AI later only means changing callModel() below.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { searchShops, type Item } from "./deals.ts";
let KEY = Deno.env.get("GEMINI_API_KEY") || "";
async function key() {
  if (KEY) return KEY;
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data } = await sb.from("app_secrets").select("value").eq("name", "gemini_api_key").maybeSingle();
  return (KEY = data?.value || "");
}
// tried in order: a model that's busy (503), over the free limit (429) or retired (404) falls through to the next
const MODELS = [Deno.env.get("GEMINI_MODEL") || "gemini-3.5-flash", "gemini-3.5-flash-lite", "gemini-flash-latest"];
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });

const KINDS = ["event", "todo", "expense", "income", "workout", "preset", "car_log", "car_detail", "wish", "idea", "meal", "creatine"];
const STR = { type: "STRING" }, NUM = { type: "NUMBER" }, INT = { type: "INTEGER" };
const SCHEMA = {
  type: "OBJECT",
  properties: {
    heard: { type: "STRING", description: "Only when LL's last message is audio: exactly what LL said, written out in the language spoken. Otherwise empty." },
    reply: { type: "STRING" },
    search: {
      type: "OBJECT",
      description: "Only when LL asks to find, buy or compare a product (deals). Otherwise leave out.",
      properties: {
        what: { type: "STRING", description: "what LL wants, precise, using the app data (e.g. the car's bulb type)" },
        de: { type: "STRING", description: "short search words in German for Amazon.de, e.g. 'H7 Birne 12V'" },
        en: { type: "STRING", description: "short search words in English for AliExpress, e.g. 'H7 bulb 12V'" },
        sl: { type: "STRING", description: "one to three search words in Slovenian, e.g. 'žarnica H7'" },
        car: { type: "BOOLEAN", description: "true if it is a car part, car bulb, car accessory or a car tool" },
      },
      required: ["what", "de", "en", "sl", "car"],
    },
    confirm: { type: "BOOLEAN", description: "true only when LL's last message approves the changes you proposed in your previous message (yes, ok, save it, potrdi, ja...)." },
    actions: {
      type: "ARRAY",
      description: "Changes you PROPOSE. Nothing is saved until LL approves them in the app.",
      items: {
        type: "OBJECT",
        properties: {
          op: { type: "STRING", enum: ["add", "update", "delete"] },
          kind: { type: "STRING", enum: KINDS },
          ref: { type: "STRING", description: "For update/delete: the [ref] shown before the row in the app data, e.g. ev3. Empty for add." },
          title: { ...STR, description: "event/todo title, wish name, idea text, workout exercise name for reps; meal: the food id exactly as listed under Food LL can log" },
          date: { ...STR, description: "YYYY-MM-DD" },
          time: { ...STR, description: "HH:MM, or empty" },
          repeat: { ...STR, description: "event only: none, weekly, monthly or yearly; empty if LL didn't say and it's not a birthday/anniversary" },
          done: { type: "BOOLEAN", description: "todo: mark done / not done (update only)" },
          amount: { ...NUM, description: "EUR for expense/income, price for wish" },
          category: { ...STR, description: "expense/income category, exactly as listed" },
          note: STR,
          car: { ...STR, description: "car name; empty = first car" },
          part: { ...STR, description: "car_log: engine, tires, lights or body, or job:<id>. car_detail: engine, tires or body" },
          field: { ...STR, description: "car_detail: field name exactly as listed, or Name" },
          value: { ...STR, description: "car_detail: new value" },
          km: INT,
          low_s: { ...INT, description: "workout/preset HIIT: seconds of the low (easy) part = first number of a split like 40/20" },
          high_s: { ...INT, description: "workout/preset HIIT: seconds of the high (hard) part = second number of a split like 40/20" },
          rounds: { ...INT, description: "workout/preset HIIT: number of rounds" },
          reps: INT,
        },
        // all listed so the model thinks about each one; it gives "" or 0 for what doesn't apply (dropped below)
        required: ["op", "kind", "ref", "title", "date", "time", "repeat", "amount", "category", "note", "car", "part", "field", "value", "km", "low_s", "high_s", "rounds", "reps"],
      },
    },
  },
  required: ["reply", "actions"],
};

function system(lang: string, now: string, data: string) {
  return `You are LL's personal assistant inside LukaAPP, LL's own life-tracking app.
Now (LL's local time): ${now}. Reply in ${lang === "sl" ? "Slovenian" : "English"}, unless LL clearly writes in the other language.
Rules:
- Answer questions only from the app data below. If the data doesn't contain the answer, say so plainly. Never invent numbers, dates or facts.
- Be short and direct: one to four sentences, or a short list. No greetings. The reply may be read aloud, so avoid tables and markdown.
- Money is in EUR. Do the arithmetic carefully; say which period you used.
- You can change the app: calendar events, to-dos, expenses, income, workouts, HIIT presets, car history and car details, wishlist, ideas, food eaten and the daily creatine tick.
  Put each change in "actions". Nothing is saved until LL approves, so in "reply" say exactly what you will save (what, amount, date, category, car...)
  and end by asking whether to save it (e.g. "Shranim?" / "Shall I save it?").
  If LL then corrects something, propose the whole corrected set again. If LL approves (yes, ok, ja, potrdi, shrani...), set confirm=true,
  leave actions empty and reply with a very short confirmation. If LL cancels, actions empty and confirm false.
- Which kind: an appointment or anything at a time -> event. A task or "remind me to do X" -> todo. Money spent -> expense, money received -> income.
  A done workout -> workout (HIIT: low_s, high_s and rounds as numbers, e.g. "40/20, 8 rounds" = 40, 20, 8; or reps: title = exercise, reps).
  A new HIIT split to keep -> preset, with low_s, high_s and rounds filled in the same way (use 8 rounds if LL doesn't say).
  Work done on a car ("changed the bulbs", "oil change at 182000 km") -> car_log with part, date, km, note. A fact about the car (oil type, tire size, plate) -> car_detail.
  car_detail always needs part, field (exactly as listed) and value, e.g. part engine, field Oil type, value 5W-30.
  Events can repeat: weekly, monthly or yearly. Birthdays, name days and anniversaries are yearly. To make an existing event repeat
  (or stop repeating), use update with its ref and repeat filled in.
  To move, rename or tick off an existing event, to-do, wish or idea, use update with its ref (not delete + add).
  Food LL ate ("pojedel sem kosmiče", "I had a meal of cereals", "skyr") -> meal, title = the id from "Food LL can log" (e.g. muesli for cereals/kosmiči
  with milk, skyr for a skyr cup); date = today unless LL says otherwise; one meal action per food eaten. In the reply say the amounts and
  kcal/protein from that list. If the food isn't on the list, don't guess numbers: say it isn't saved yet (LL can add it in Fitness, Other food).
  "I took creatine" / "vzel sem kreatin" -> creatine (date). Undo a logged food or creatine -> delete with its [fd] ref.
  Something LL wants to buy -> wish. A thought, plan or brainstorm note -> idea (title = the idea, keep LL's words).
- Update/delete only rows that have a [ref] in the data, and always give that ref. Expenses and income can be added or deleted, not changed
  (to change one, delete it and add the new one). If it's unclear which row LL means, ask instead of guessing.
- Resolve relative dates ("tomorrow", "next Friday", "jutri") from the current date. Default date is today; for events ask if the day is missing.
- Expense/income category: pick the closest one from the lists below, exactly as written.
- One action per change; never the same change twice.
- Fill in every detail LL gave as its own field: km, date, time, amount, rounds, note. Don't leave a number only in the reply.
- Never propose anything LL didn't ask for. The trading bot is not part of what you can see or change; if asked, say you have no access to it.
- Deals: when LL asks to find, buy or compare a product, fill "search" (make the words precise from the app data, e.g. the car's bulb type)
  and reply with one short line that you're looking. The app then searches Amazon.de, AliExpress and, for car parts and car tools, Bartog.
- You can't send emails yet. If asked, say that this comes in a later version.

LL's app data:
${data}`;
}

const PICK = {
  type: "OBJECT",
  properties: {
    reply: { type: "STRING", description: "one to three sentences: the best pick and why, read aloud-friendly" },
    deals: { type: "ARRAY", items: { type: "OBJECT", properties: {
      id: { type: "STRING", description: "the id of the product, e.g. p4" },
      name: { type: "STRING", description: "short clear product name" },
      contains: { type: "STRING", description: "what exactly is in it: pieces, type, power, set contents" },
      why: { type: "STRING", description: "short reason (price per piece, rating, set value...)" },
    }, required: ["id", "name", "contains", "why"] } },
  },
  required: ["reply", "deals"],
};
function pickPrompt(lang: string, what: string, items: Item[]) {
  return `You help LL choose what to buy. LL wants: ${what}
Reply in ${lang === "sl" ? "Slovenian" : "English"}.
LL's buying rules:
- Cheapest option wins, but only from reliable offers (good rating, many reviews or sales). Skip anything that doesn't match what LL wants (wrong type, wrong size).
- Prefer a set when the price per piece is close to buying singles (example: H7 single 4.50 EUR vs a set with 2 x H7 plus extra bulbs and fuses for 9.50 EUR -> the set is better).
- Bartog: store nearby and LL has promo codes there, so it's a good option for car parts and car tools.
- Avoid "sponsored" listings unless they are really the best deal.
Pick up to 20 deals, best first. Use only the products listed below, by their id, and never invent prices or products.
For each, say exactly what's in it (number of pieces, type, power, what else is in the set).

Products (id | shop | price EUR | title | info):
${items.map((x) => `${x.id} | ${x.shop} | ${x.price ?? "?"} | ${x.title} | ${x.info}`).join("\n")}`;
}
async function pick(lang: string, what: string, items: Item[]) {
  let res: { status: number; body: any } = { status: 0, body: null };
  for (const m of MODELS) {
    res = await callModel(m, pickPrompt(lang, what, items), [{ role: "user", text: "Pick the deals." }], PICK);
    if (![404, 429, 503].includes(res.status)) break;
  }
  if (res.status !== 200) return null;
  try { return JSON.parse(res.body?.candidates?.[0]?.content?.parts?.map((x: any) => x.text || "").join("") || ""); } catch { return null; }
}

type Msg = { role: string; text?: string; audio?: { mime: string; data: string } };
async function callModel(model: string, sys: string, msgs: Msg[], schema: unknown = SCHEMA) {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": KEY },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: sys }] },
      contents: msgs.map((m) => ({ role: m.role === "model" ? "model" : "user",
        parts: m.audio ? [{ inlineData: { mimeType: m.audio.mime, data: m.audio.data } }, { text: "(LL said this out loud. Fill in \"heard\" with what was said, then answer it.)" }] : [{ text: m.text }] })),
      generationConfig: { temperature: 0.3, responseMimeType: "application/json", responseSchema: schema },
    }),
  });
  const body = await r.json().catch(() => null);
  return { status: r.status, body };
}

// Security (2026-12-21): only a signed-in LukaAPP user may use the AI (the public anon key alone is refused).
async function signedIn(req: Request) {
  const t = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!t) return false;
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data } = await sb.auth.getUser(t);
  return !!data?.user;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (!(await signedIn(req))) return json({ error: "sign in first" }, 401);
  if (!(await key())) return json({ error: "nokey" });
  let p: any;
  try { p = await req.json(); } catch { return json({ error: "bad request" }, 400); }
  if (p.tts) return tts(String(p.tts).slice(0, 2000), String(p.voice || "Puck"));
  const msgs: Msg[] = (Array.isArray(p.messages) ? p.messages : []).filter((m: any) => m && ((typeof m.text === "string" && m.text.trim()) || (m.audio?.data && /^audio\/[\w.+-]+$/.test(m.audio.mime || "")))).slice(-12);
  if (!msgs.length || msgs[msgs.length - 1].role === "model") return json({ error: "no question" }, 400);
  const sys = system(p.lang === "sl" ? "sl" : "en", String(p.now || new Date().toISOString()), String(p.data || "").slice(0, 200000));
  let res: { status: number; body: any } = { status: 0, body: null };
  for (const m of MODELS) {
    res = await callModel(m, sys, msgs);
    if (![404, 429, 503].includes(res.status)) break;
  }
  if (res.status === 429) return json({ error: "limit" });
  if (res.status === 503) return json({ error: "busy" });
  if (res.status !== 200) return json({ error: `AI error ${res.status}: ${res.body?.error?.message || ""}`.trim() });
  const text = res.body?.candidates?.[0]?.content?.parts?.map((x: any) => x.text || "").join("") || "";
  let out: any = null;
  try { out = JSON.parse(text); } catch { out = { reply: text, actions: [] }; }
  // light clean-up only; the app checks each action again before it shows it for approval
  const ok = (a: any) => a && ["add", "update", "delete"].includes(a.op) && KINDS.includes(a.kind);
  const last = msgs[msgs.length - 1], said = String(last.text || out?.heard || "");
  const clean = (a: any) => {
    const o: any = { op: a.op, kind: a.kind };
    for (const k of ["ref", "title", "category", "note", "car", "part", "field", "value"]) if (typeof a[k] === "string" && a[k].trim()) o[k] = a[k].trim().slice(0, k === "title" || k === "note" ? 2000 : 200);
    if (/^\d{4}-\d{2}-\d{2}$/.test(a.date || "")) o.date = a.date;
    if (/^\d{1,2}:\d{2}$/.test(a.time || "")) o.time = a.time.padStart(5, "0");
    for (const k of ["amount", "km", "low_s", "high_s", "rounds", "reps"]) if (Number(a[k]) > 0) o[k] = Number(a[k]);
    if (typeof a.done === "boolean") o.done = a.done;
    if (a.kind === "event") {
      const rp = String(a.repeat || "").toLowerCase().trim();
      if (["none", "weekly", "monthly", "yearly"].includes(rp)) o.repeat = rp;
      // fallback when the model forgets: LL's own words or a birthday title
      else if (/vsako leto|vsakoleto|letno|every year|yearly|annual/i.test(said)) o.repeat = "yearly";
      else if (/vsak mesec|mesečno|every month|monthly/i.test(said)) o.repeat = "monthly";
      else if (/vsak teden|tedensko|every week|weekly/i.test(said)) o.repeat = "weekly";
      else if (a.op === "add" && /rojstn|rojstni dan|birthday|god |obletnic|anniversary/i.test(`${a.title || ""} ${said}`)) o.repeat = "yearly";
    }
    // the model sometimes writes numbers into text fields only: "30/30 x 10", "182000 km"
    const txt = [o.value, o.title, o.note].filter(Boolean).join(" ");
    if ((o.kind === "preset" || o.kind === "workout") && !(o.high_s > 0)) {
      const m = /(\d+)\s*\/\s*(\d+)(?:\s*[x×*]\s*(\d+))?/.exec(txt + " " + said);
      if (m) { o.low_s = +m[1]; o.high_s = +m[2]; o.rounds ||= m[3] ? +m[3] : o.kind === "preset" ? 8 : undefined; }
    }
    if (o.kind === "preset" || o.kind === "workout") { const r = /(\d+)\s*(krog|round)/i.exec(txt) || /(\d+)\s*(krog|round)/i.exec(said); if (r) o.rounds = +r[1]; }
    if (o.kind === "car_log") {
      if (!o.km) { const m = /(\d{1,3}(?:[.\s]\d{3})+|\d{3,7})\s*km/i.exec(txt + " " + said); if (m) o.km = Number(m[1].replace(/[.\s]/g, "")); }
      if (!o.note) o.note = o.title || o.value || "";
    }
    return o;
  };
  const seen = new Set();
  const acts = (Array.isArray(out?.actions) ? out.actions : []).filter(ok).slice(0, 15).map(clean)
    .filter((a: any) => { const k = JSON.stringify([a.op, a.kind, a.ref, a.title, a.date, a.km, a.amount, a.field, a.part]); return !seen.has(k) && seen.add(k); }); // drop repeats

  if (p.v !== 2) // app from before 2026-12-03: it saves add_event / add_todo straight away
    return json({ heard: String(out?.heard || "").trim(), reply: String(out?.reply || "").trim() || "…",
      actions: acts.filter((a: any) => a.op === "add" && ["event", "todo"].includes(a.kind) && a.title && a.date).map((a: any) => ({ type: "add_" + a.kind, title: a.title, date: a.date, time: a.time || null })) });
  // deal search: read the shops, then let the AI pick and describe the best offers
  let deals: any = null;
  const sq = out?.search;
  if (sq && (sq.de || sq.en || sq.sl) && !acts.length && out?.confirm !== true) {
    const q = { de: String(sq.de || "").slice(0, 80), en: String(sq.en || "").slice(0, 80), sl: String(sq.sl || "").slice(0, 80) };
    const { items, failed } = await searchShops(q, sq.car === true);
    const mimovrste = `https://www.mimovrste.com/iskanje?s=${encodeURIComponent(q.sl || q.en || q.de)}`;
    const picked = items.length ? await pick(p.lang === "sl" ? "sl" : "en", String(sq.what || q.en), items) : null;
    const byId = new Map(items.map((x) => [x.id, x]));
    const list = (picked?.deals || []).map((d: any) => { const x = byId.get(d.id); return x && { shop: x.shop, title: x.title, name: String(d.name || x.title).slice(0, 120), price: x.price, img: x.img, url: x.url, contains: String(d.contains || "").slice(0, 300), why: String(d.why || "").slice(0, 200) }; })
      .filter(Boolean).filter((d: any, i: number, a: any[]) => a.findIndex((y: any) => y.url === d.url) === i).slice(0, 20);
    deals = { what: String(sq.what || ""), items: list, failed, mimovrste };
    if (list.length && picked?.reply) out.reply = picked.reply;
    else if (!list.length) out.reply = p.lang === "sl" ? (items.length ? "Ne morem izbrati ponudb, ker je Googlov AI zaseden. Poskusi čez minuto." : "V trgovinah nisem našel nič primernega.") : (items.length ? "I couldn't pick the deals because Google's AI is busy. Try again in a minute." : "I couldn't find anything suitable in the shops.");
  }
  return json({
    heard: String(out?.heard || "").trim(),
    reply: String(out?.reply || "").trim() || "…",
    deals,
    confirm: out?.confirm === true,
    actions: out?.confirm === true ? [] : acts, // a "yes" saves what was shown; the model sometimes repeats it
  });
});

// Spoken answer: Gemini's text-to-speech. Returns { audio: base64 WAV } or { error: "limit" | ... } (the app then
// falls back to the phone's own voice). The free plan allows only a few of these per minute.
const TTS_MODELS = ["gemini-3.8-flash-tts", "gemini-2.5-flash-preview-tts"];
async function tts(text: string, voice: string) {
  let last = 0;
  for (const model of TTS_MODELS) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": KEY },
      body: JSON.stringify({
        contents: [{ parts: [{ text: `Read this aloud naturally, in a warm, friendly, conversational tone, at a lively pace: ${text}` }] }],
        generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } },
      }),
    });
    last = r.status;
    const b = await r.json().catch(() => null);
    if (r.status === 200) {
      const d = b?.candidates?.[0]?.content?.parts?.find((x: any) => x.inlineData)?.inlineData;
      if (!d?.data) return json({ error: "no audio" });
      if (/wav/i.test(d.mimeType)) return json({ audio: d.data });
      const rate = Number(/rate=(\d+)/i.exec(d.mimeType)?.[1]) || 24000; // raw 16-bit PCM -> wrap in a WAV header
      return json({ audio: wav(Uint8Array.from(atob(d.data), (c) => c.charCodeAt(0)), rate) });
    }
    if (![404, 429, 503].includes(r.status)) break;
  }
  return json({ error: last === 429 ? "limit" : last === 503 ? "busy" : `tts ${last}` });
}
function wav(pcm: Uint8Array, rate: number) {
  const h = new DataView(new ArrayBuffer(44)), w = (o: number, s: string) => [...s].forEach((c, i) => h.setUint8(o + i, c.charCodeAt(0)));
  w(0, "RIFF"); h.setUint32(4, 36 + pcm.length, true); w(8, "WAVE"); w(12, "fmt "); h.setUint32(16, 16, true); h.setUint16(20, 1, true);
  h.setUint16(22, 1, true); h.setUint32(24, rate, true); h.setUint32(28, rate * 2, true); h.setUint16(32, 2, true); h.setUint16(34, 16, true);
  w(36, "data"); h.setUint32(40, pcm.length, true);
  const all = new Uint8Array(44 + pcm.length); all.set(new Uint8Array(h.buffer)); all.set(pcm, 44);
  let s = ""; for (let i = 0; i < all.length; i += 0x8000) s += String.fromCharCode(...all.subarray(i, i + 0x8000));
  return btoa(s);
}
