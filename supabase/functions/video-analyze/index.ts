// Video analysis for LL (2026-12-22): public YouTube link -> what is said and what is shown, by Gemini on LL's free key.
// Called by lukaapp-mcp (Claude connector) with header x-key = app_secrets 'mcp_secret'.
// { url, question?, from?, to? } starts a job, { job_id } picks it up again.
// -> { status: "done", analysis, model } | { status: "working", job_id } | { error }
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { client } from "./video.js";

const WAIT_MS = 50_000;
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json" } });
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
let secrets: Record<string, string> | null = null;
async function load() {
  if (secrets) return secrets;
  const { data, error } = await sb.from("app_secrets").select("name,value").in("name", ["mcp_secret", "gemini_api_key"]);
  if (error) throw new Error(error.message);
  return (secrets = Object.fromEntries((data || []).map((r) => [r.name, r.value])));
}

Deno.serve(async (req) => {
  const s = await load();
  if (!s.mcp_secret || req.headers.get("x-key") !== s.mcp_secret) return json({ error: "not found" }, 404);
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  const p = await req.json().catch(() => null);
  if (!p) return json({ error: "bad request" }, 400);
  try {
    const g = client(Deno.env.get("GEMINI_API_KEY") || s.gemini_api_key);
    return json(p.job_id ? await g.check(p.job_id, WAIT_MS) : await g.analyze(p, WAIT_MS));
  } catch (e) { return json({ error: (e as Error).message }); }
});
