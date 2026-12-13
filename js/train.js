// Workout coach (agreed with LL 2026-12-12/13): compound moves only, done as pairs (supersets).
// Week = 2 strength sessions + 1 sprint session, on top of ~8 h volleyball/tennis.
export const WEEK_GOAL = { strength: 2, sprint: 1 };

// pairs: [first, second, rest]; A and B alternate (A = weighted jumps, B = bodyweight jumps for max height)
const PAIRS = (jump) => [
  { a: { n: jump, s: "5 × 3–5" }, b: { n: "Pull-ups", s: "5 × 5–8" }, rest: "2 min" },
  { a: { n: "Bulgarian split squat, weighted", s: "4 × 6–8 / leg" }, b: { n: "Dips", s: "4 × 6–10" }, rest: "60–90 s" },
  { a: { n: "Chin-ups", s: "3 × 6–10" }, b: { n: "Push-ups", s: "3 × 10–15" }, rest: "60–90 s" },
  { a: { n: "Nordic curl", s: "3 × 4–6" }, b: null, rest: "90 s" },
];
export const SESSIONS = {
  A: { name: "Strength A", pairs: PAIRS("Jumps with 10–15 kg") },
  B: { name: "Strength B", pairs: PAIRS("Jumps, bodyweight, max height") },
};
export const RULES = [
  "Every jump = max height. Stop the set when jumps get lower.",
  "Add the backpack to pull-ups, chin-ups, dips and push-ups once you pass the top of the reps.",
  "Not the day before a match. Train after your first meal.",
];
export const SPRINT = { low: 50, high: 10, rounds: 8, warmup: true, text: "8 × 10 s all-out / 50 s easy, after the 10-min warm-up. Run, bike or stairs." };

// workouts this week (Monday start) counted against the goal; any HIIT counts as the sprint session
export function weekCount(wos, monday) {
  const w = wos.filter((x) => x.done_on >= monday);
  return { strength: w.filter((x) => x.kind === "strength").length, sprint: w.filter((x) => x.kind === "hiit").length };
}
export function nextSession(wos) { const last = wos.filter((x) => x.kind === "strength").sort((a, b) => (b.done_on + b.created_at).localeCompare(a.done_on + a.created_at))[0]; return last?.exercise === "A" ? "B" : "A"; }

// due dates (LL 2026-12-13): strength every 3.5 days = A -> B after 3 days, B -> A after 4 days; sprints every 7 days.
// Nothing done yet = due today. Returns ISO dates.
const plusDays = (d, n) => { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const lastOf = (wos, kind) => wos.filter((x) => x.kind === kind).sort((a, b) => (b.done_on + (b.created_at || "")).localeCompare(a.done_on + (a.created_at || "")))[0];
export function dueDates(wos, today) {
  const s = lastOf(wos, "strength"), h = lastOf(wos, "hiit");
  return { strength: s ? plusDays(s.done_on, s.exercise === "A" ? 3 : 4) : today, sprint: h ? plusDays(h.done_on, 7) : today };
}
export const daysBetween = (a, b) => Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 864e5);
