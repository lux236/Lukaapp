// Gemini video analysis over the Interactions API (background jobs, so long videos survive the 150 s function limit).
// The free key often answers "busy" or "over the limit" only after the job was accepted, so every check can move the
// job on to the next model. Nothing is stored here: the job id is Gemini's own id (kept 1 day on the free tier).
// Order from tests on 2026-12-22: 3.6-flash answered well in ~20 s, 3.8-flash was overloaded or hung.
export const MODELS = ["gemini-3.6-flash", "gemini-3.8-flash", "gemini-4-hydrogen", "gemini-3.5-flash-lite"];
const HUNG_MS = 4 * 60_000; // a job still running after this moves to the next model
const API = "https://generativelanguage.googleapis.com/v1beta/interactions";
const TRANSIENT = ["UNAVAILABLE", "RESOURCE_EXHAUSTED", "INTERNAL", "DEADLINE_EXCEEDED", "NOT_FOUND"];
const TRANSIENT_HTTP = [404, 429, 500, 503, 504];

// Gemini only opens public YouTube links. Returns the plain watch link, or throws with what to tell LL.
export function youtubeUrl(raw) {
  let u; try { u = new URL(String(raw || "").trim()); } catch { throw new Error("That is not a link"); }
  const host = u.hostname.toLowerCase().replace(/^(www|m|music)\./, "");
  let id = "";
  if (host === "youtu.be") id = u.pathname.split("/")[1];
  else if (host === "youtube.com" || host === "youtube-nocookie.com") id = u.pathname === "/watch" ? u.searchParams.get("v") : (u.pathname.match(/^\/(?:shorts|live|embed)\/([^/]+)/) || [])[1];
  else throw new Error(`Gemini can only open public YouTube links, not ${host}. For TikTok or Instagram use another tool (Supadata or Apify).`);
  if (!/^[\w-]{11}$/.test(id || "")) throw new Error("No YouTube video found in that link");
  return "https://www.youtube.com/watch?v=" + id;
}

// "90", 90, "1:30" or "1:02:03" -> seconds; empty -> null
export function seconds(v) {
  if (v === undefined || v === null || v === "") return null;
  const s = String(v).trim();
  if (!/^\d+(:[0-5]?\d){0,2}$/.test(s)) throw new Error(`Bad time "${v}": use mm:ss or h:mm:ss`);
  return s.split(":").reduce((a, x) => a * 60 + Number(x), 0);
}

export function prompt(question) {
  return `Analyse this video using both the sound and the picture. Report only what is really in it; if something can't be heard or read, say so instead of guessing.
${question ? `Answer this first: ${question}\n` : ""}Then give:
1. Summary (3-5 sentences).
2. What is said: the content in order, with mm:ss timestamps; quote key sentences, names and numbers exactly.
3. What is shown on screen: scenes, demonstrations, charts, and all readable on-screen text, with mm:ss timestamps.
4. Anything shown but not said, or said but not matched by the picture.
${question ? "Write the whole answer, headings included, in the language of the question; keep quotes in the original language." : "Write in English."}`;
}

export function buildInput({ url, question, from, to }) {
  const a = seconds(from), b = seconds(to);
  if (a !== null && b !== null && b <= a) throw new Error("The end must be after the start");
  const video = { type: "video", uri: youtubeUrl(url) };
  if (a !== null || b !== null) video.processing = { type: "static", ...(a !== null ? { start_offset: a + "s" } : {}), ...(b !== null ? { end_offset: b + "s" } : {}) };
  return [video, { type: "text", text: prompt(String(question || "").slice(0, 2000)) }];
}

const outputText = (job) => (job.steps || []).filter((s) => s.type === "model_output").flatMap((s) => s.content || []).map((c) => c.text || "").join("").trim();
const inputOf = (job) => (job.steps || []).find((s) => s.type === "user_input")?.content;
const fail = (e) => new Error(e.code === "RESOURCE_EXHAUSTED" ? `Free Gemini limit reached: ${e.message}` : `Gemini: ${e.message || e.code || "unknown error"}`);

export function client(key, { fetch: f = fetch, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), now = Date.now } = {}) {
  const call = async (path, init = {}) => {
    const r = await f(API + path, { ...init, headers: { "Content-Type": "application/json", "Api-Revision": "2026-05-20", "x-goog-api-key": key } });
    const body = await r.json().catch(() => null);
    return { status: r.status, body };
  };
  // starts the job on the first model from index i that accepts it
  async function start(input, i = 0, last = null) {
    for (; i < MODELS.length; i++) {
      const r = await call("", { method: "POST", body: JSON.stringify({ model: MODELS[i], background: true, input }) });
      if (r.status === 200 && r.body?.id) return { id: r.body.id, i };
      last = fail({ code: r.status === 429 ? "RESOURCE_EXHAUSTED" : "", message: r.body?.error?.message || `error ${r.status}` });
      if (!TRANSIENT_HTTP.includes(r.status)) break;
    }
    throw last || new Error("All free Gemini models are busy. Try again in a few minutes.");
  }
  // follows a job until it is done or waitMs is over; a busy model hands over to the next one
  async function follow({ id, i }, waitMs) {
    const end = now() + waitMs;
    for (;;) {
      const r = await call("/" + encodeURIComponent(id));
      const job = r.body || {};
      if (r.status === 404) throw new Error("Job not found (Gemini keeps free jobs for 1 day)");
      if (r.status === 200) {
        if (i === undefined) { i = MODELS.indexOf(job.model); if (i < 0) i = MODELS.length; }
        if (job.status === "completed") {
          const text = outputText(job);
          if (!text) throw new Error("Gemini finished without an answer");
          return { status: "done", model: job.model, analysis: text, ...(job.model === MODELS.at(-1) ? { note: "Better models were busy: this is the weakest one, details may be missing. Try again later for a better analysis." } : {}) };
        }
        const hung = job.status === "in_progress" && i < MODELS.length - 1 && now() - Date.parse(job.created) > HUNG_MS;
        if (hung) await call(`/${encodeURIComponent(id)}/cancel`, { method: "POST" });
        if (hung || job.status !== "in_progress") {
          const e = hung ? { code: "DEADLINE_EXCEEDED", message: "took too long" } : job.errors?.[0] || { message: job.status }, input = inputOf(job);
          if (!TRANSIENT.includes(e.code) || !input) throw fail(e);
          ({ id, i } = await start(input, i + 1, fail(e)));
        }
      } else if (!TRANSIENT_HTTP.includes(r.status)) throw new Error(`Gemini: ${job.error?.message || "error " + r.status}`);
      if (now() >= end) return { status: "working", job_id: id };
      await sleep(4000);
    }
  }
  return {
    analyze: async (a, waitMs) => follow(await start(buildInput(a)), waitMs),
    check: (id, waitMs) => follow({ id: String(id) }, waitMs),
  };
}
