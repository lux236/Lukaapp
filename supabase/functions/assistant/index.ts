// Assistant: passes LL's chat to Google Gemini and returns { reply, actions }.
// The app sends a short summary of the profile's own data (calendar, finance, car, fitness, wishlist) with each question,
// so this function never reads the database itself. Actions (add_event / add_todo) are carried out by the app,
// which can then show Undo.
// Key: Edge Function secret GEMINI_API_KEY, or else row 'gemini_api_key' in table app_secrets (RLS, no policies:
// only the service role can read it). Free key from aistudio.google.com. Optional GEMINI_MODEL.
// Swapping to another AI later only means changing callModel() below.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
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

const SCHEMA = {
  type: "OBJECT",
  properties: {
    reply: { type: "STRING" },
    actions: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          type: { type: "STRING", enum: ["add_event", "add_todo"] },
          title: { type: "STRING" },
          date: { type: "STRING", description: "YYYY-MM-DD" },
          time: { type: "STRING", description: "HH:MM, or empty for all day / to-dos" },
        },
        required: ["type", "title", "date"],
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
- When LL asks to add something to the calendar or the to-do list, put it in "actions" and confirm in "reply" what you added and for when.
  An appointment or anything at a time -> add_event. A task or "remind me to do X" without a time -> add_todo.
  Resolve relative dates ("tomorrow", "next Friday", "jutri") from the current date. If the day is missing, use today for to-dos and ask for events.
  Never add anything LL didn't ask for. Otherwise "actions" is an empty list.
- You can't yet search shops, send emails or change other data. If asked, say that this comes in a later version.

LL's app data:
${data}`;
}

async function callModel(model: string, sys: string, msgs: { role: string; text: string }[]) {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": KEY },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: sys }] },
      contents: msgs.map((m) => ({ role: m.role === "model" ? "model" : "user", parts: [{ text: m.text }] })),
      generationConfig: { temperature: 0.3, responseMimeType: "application/json", responseSchema: SCHEMA },
    }),
  });
  const body = await r.json().catch(() => null);
  return { status: r.status, body };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (!(await key())) return json({ error: "nokey" });
  let p: any;
  try { p = await req.json(); } catch { return json({ error: "bad request" }, 400); }
  const msgs = (Array.isArray(p.messages) ? p.messages : []).filter((m: any) => m && typeof m.text === "string" && m.text.trim()).slice(-12);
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
  const ok = (a: any) => a && ["add_event", "add_todo"].includes(a.type) && typeof a.title === "string" && a.title.trim() && /^\d{4}-\d{2}-\d{2}$/.test(a.date || "");
  return json({
    reply: String(out?.reply || "").trim() || "…",
    actions: (Array.isArray(out?.actions) ? out.actions : []).filter(ok).slice(0, 10).map((a: any) => ({
      type: a.type, title: a.title.trim().slice(0, 200), date: a.date, time: /^\d{2}:\d{2}$/.test(a.time || "") ? a.time : null,
    })),
  });
});
