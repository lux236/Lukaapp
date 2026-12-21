// Food photo: LL photographs either a plate on the kitchen scale or a nutrition label.
// Gemini (free key, same as the assistant) reads the scale display / the label and estimates kcal + protein per 100 g.
// Returns { kind: "plate"|"label", name, grams|null, kcal100, protein100, sure, note }. The app shows it for LL to confirm or fix.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
let KEY = Deno.env.get("GEMINI_API_KEY") || "";
async function key() {
  if (KEY) return KEY;
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data } = await sb.from("app_secrets").select("value").eq("name", "gemini_api_key").maybeSingle();
  return (KEY = data?.value || "");
}
const MODELS = [Deno.env.get("GEMINI_MODEL") || "gemini-3.5-flash", "gemini-3.5-flash-lite", "gemini-flash-latest"];
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });
const SCHEMA = {
  type: "OBJECT",
  properties: {
    kind: { type: "STRING", enum: ["plate", "label"], description: "label = a nutrition table/packaging is the main thing in the photo; plate = food on a plate or scale" },
    name: { type: "STRING", description: "short food name in the user's language, e.g. 'Sarma' or 'Milka čokolada'" },
    grams: { type: "NUMBER", description: "weight shown on the scale display in grams, or for a label the pack/portion weight if printed; 0 if not visible" },
    kcal100: { type: "NUMBER", description: "kcal per 100 g. From the label if it is a label (exact numbers), otherwise your best estimate for this dish as cooked at home" },
    protein100: { type: "NUMBER", description: "protein g per 100 g, same rules" },
    sure: { type: "STRING", enum: ["high", "medium", "low"], description: "high for a readable label, medium for a clearly visible known dish, low when unsure" },
    note: { type: "STRING", description: "one short sentence: what you assumed (e.g. 'counted 1 tablespoon of oil'), or what was unreadable" },
  },
  required: ["kind", "name", "grams", "kcal100", "protein100", "sure", "note"],
};
const SYS = (lang: string) => `You read food photos for a calorie counter. The user is in Slovenia (food and labels are often Slovenian, Croatian or German).
If the photo shows a nutrition table, copy kcal and protein per 100 g exactly from it (use the kcal number, not kJ). If it shows food on a kitchen scale, read the number on the display as grams (if the display shows a tare/0 or is unreadable, grams = 0), recognise the dish and estimate kcal and protein per 100 g for a typical home-made version, counting visible oil, sauce or cheese. Do not guess the weight from the size of the food.
Write name and note in ${lang === "sl" ? "Slovenian" : "English"}.`;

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
  const img = p?.image;
  if (!img?.data || !/^image\/(jpeg|png|webp)$/.test(img.mime || "") || img.data.length > 6_000_000) return json({ error: "bad image" }, 400);
  let res: { status: number; body: any } = { status: 0, body: null };
  for (const model of MODELS) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": KEY },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYS(p.lang === "sl" ? "sl" : "en") }] },
        contents: [{ role: "user", parts: [{ inlineData: { mimeType: img.mime, data: img.data } }, { text: "Read this food photo." }] }],
        generationConfig: { temperature: 0.2, responseMimeType: "application/json", responseSchema: SCHEMA },
      }),
    });
    res = { status: r.status, body: await r.json().catch(() => null) };
    if (![404, 429, 503].includes(res.status)) break;
  }
  if (res.status === 429) return json({ error: "limit" });
  if (res.status === 503) return json({ error: "busy" });
  if (res.status !== 200) return json({ error: `AI error ${res.status}` });
  try {
    const o = JSON.parse(res.body?.candidates?.[0]?.content?.parts?.map((x: any) => x.text || "").join("") || "");
    const n = (v: unknown, max: number) => Math.max(0, Math.min(max, Number(v) || 0));
    return json({ kind: o.kind === "label" ? "label" : "plate", name: String(o.name || "").slice(0, 80), grams: n(o.grams, 5000) || null,
      kcal100: n(o.kcal100, 950), protein100: n(o.protein100, 100), sure: ["high", "medium", "low"].includes(o.sure) ? o.sure : "low", note: String(o.note || "").slice(0, 300) });
  } catch { return json({ error: "unreadable" }); }
});
