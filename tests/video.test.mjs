// node tests/video.test.mjs
import assert from "node:assert/strict";
import { youtubeUrl, seconds, buildInput, client, MODELS } from "../supabase/functions/video-analyze/video.js";

const W = "https://www.youtube.com/watch?v=9hE5-98ZeCg";
for (const u of [W, "https://youtu.be/9hE5-98ZeCg?si=x", "https://m.youtube.com/watch?app=desktop&v=9hE5-98ZeCg&t=3", "https://www.youtube.com/shorts/9hE5-98ZeCg", "https://youtube.com/live/9hE5-98ZeCg"]) assert.equal(youtubeUrl(u), W);
assert.throws(() => youtubeUrl("https://www.tiktok.com/@a/video/1"), /only open public YouTube/);
assert.throws(() => youtubeUrl("https://evil.com/youtube.com/watch?v=9hE5-98ZeCg"), /only open/);
assert.throws(() => youtubeUrl("https://www.youtube.com/@channel"), /No YouTube video/);
assert.throws(() => youtubeUrl("hello"), /not a link/);
assert.equal(seconds("1:02:03"), 3723); assert.equal(seconds("1:30"), 90); assert.equal(seconds(0), 0); assert.equal(seconds(""), null);
assert.throws(() => seconds("abc"));
assert.deepEqual(buildInput({ url: W, from: "0:10", to: "0:40" })[0].processing, { type: "static", start_offset: "10s", end_offset: "40s" });
assert.equal(buildInput({ url: W })[0].processing, undefined);
assert.throws(() => buildInput({ url: W, from: 40, to: 10 }));

// fake Gemini: outcome per model
function fake(outcome) {
  const jobs = {}; let t = 0; const used = [];
  const f = async (url, init) => {
    const R = (status, b) => ({ status, json: async () => b });
    if (url.endsWith("/cancel")) { used.push("cancel"); return R(200, {}); }
    if (init.method === "POST") {
      const b = JSON.parse(init.body), o = outcome[b.model]; used.push(b.model);
      if (o.http) return R(o.http, { error: { message: "http " + o.http } });
      const id = "j" + used.length; jobs[id] = { id, model: b.model, created: new Date(t).toISOString(), ...o, steps: [{ type: "user_input", content: b.input }, ...(o.steps || [])] };
      return R(200, { id });
    }
    const j = jobs[url.split("/").pop()]; return j ? R(200, j) : R(404, {});
  };
  return { used, c: client("k", { fetch: f, sleep: async (ms) => { t += ms; }, now: () => t }) };
}
const done = { status: "completed", steps: [{ type: "thought" }, { type: "model_output", content: [{ type: "text", text: "ok" }] }] };
const busy = { status: "failed", errors: [{ code: "UNAVAILABLE", message: "busy" }] };
const [A, B, C, D] = MODELS;

let x = fake({ [A]: busy, [B]: { http: 503 }, [C]: done });
let r = await x.c.analyze({ url: W }, 50000);
assert.deepEqual([r.status, r.model, r.note, x.used], ["done", C, undefined, [A, B, C]]);

x = fake({ [A]: busy, [B]: busy, [C]: busy, [D]: done });
r = await x.c.analyze({ url: W }, 50000); assert.match(r.note, /weakest/);

x = fake({ [A]: busy, [B]: busy, [C]: busy, [D]: busy });
await assert.rejects(x.c.analyze({ url: W }, 50000), /busy/); assert.equal(x.used.length, 4);

x = fake({ [A]: { status: "failed", errors: [{ code: "INVALID_ARGUMENT", message: "private video" }] } });
await assert.rejects(x.c.analyze({ url: W }, 50000), /private video/); assert.deepEqual(x.used, [A]);

// still working -> job id; a later check carries on, also when that model then fails
const o = { [A]: { status: "in_progress" }, [B]: done };
x = fake(o); r = await x.c.analyze({ url: W }, 8000); assert.deepEqual(r, { status: "working", job_id: "j1" });
r = await x.c.check("j1", 4000); assert.equal(r.status, "working");
r = await x.c.check("j1", 300000); assert.deepEqual([r.status, r.model, x.used], ["done", B, [A, "cancel", B]]); // hung -> next model
await assert.rejects(x.c.check("nope", 4000), /not found/);
console.log("video tests ok");
