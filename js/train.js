// Workout coach (agreed with LL 2026-12-12/13): compound moves only, done as pairs (supersets).
// Week = 2 strength sessions + 1 sprint session, on top of ~8 h volleyball/tennis.
export const WEEK_GOAL = { strength: 2, sprint: 1 };

// LL 2026-12-14: two sessions, LL picks by where he is. Each = 2 supersets x 3 sets, ~25 min.
// load: "+15 kg" = 15 kg backpack/vest; jumps hold one 10 kg plate; dips always bodyweight.
// Fixed reps with progressive overload: start s reps x 3 sets; each time LL ticks "all reps done" one set gets +1 rep
// (5-5-5 -> 5-5-6 -> 5-6-6 -> 6-6-6 ...) up to top; a missed session repeats the same step. Jumps stay 3 x 5 (quality, max height).
export const SESSIONS = {
  A: { name: "Park session", where: "Outside: pull-up + dip bars", pairs: [
    { a: { k: "pull", n: "Pull-ups", load: "+15 kg", start: 4, top: 8 }, b: { k: "jumpA", n: "Explosive jumps", load: "10 kg plate", start: 5, top: 5 }, rest: "2 min" },
    { a: { k: "dips", n: "Dips", load: "bodyweight", start: 8, top: 15 }, b: { k: "bss", n: "Bulgarian split squat", load: "+15 kg", start: 6, top: 10 }, rest: "90 s" },
  ] },
  B: { name: "Home session", where: "Pull-up bar outside, then inside", pairs: [
    { a: { k: "chin", n: "Chin-ups", load: "+15 kg", start: 5, top: 9 }, b: { k: "jumpB", n: "Explosive jumps", load: "10 kg plate", start: 5, top: 5 }, rest: "2 min" },
    { a: { k: "push", n: "Push-ups", load: "+15 kg", start: 8, top: 15 }, b: { k: "nordic", n: "Nordic curl", load: "bodyweight", start: 3, top: 8 }, rest: "90 s" },
  ] },
};
export const SETS = 3;
// sessions of this kind where LL did all reps (reps column: 1 = all done, 0 = missed; old rows without it count as done)
export const stepOf = (wos, key) => wos.filter((w) => w.kind === "strength" && w.exercise === key && w.reps !== 0).length;
export function setsFor(e, step) {
  const max = (e.top - e.start) * SETS, k = Math.min(step, max), base = e.start + Math.floor(k / SETS), extra = k % SETS;
  return Array.from({ length: SETS }, (_, i) => base + (i >= SETS - extra ? 1 : 0));
}
export const atTop = (e, step) => step >= (e.top - e.start) * SETS;
export const RULES = [
  "Do the pair back to back, then rest. 3 rounds.",
  "Every jump = max height. Stop the set when jumps get lower.",
  "Tick only if you did every rep: then the next session gets +1 rep. Missed reps = same reps next time.",
  "Not the day before a match.",
];
export const SPRINT = { low: 50, high: 10, rounds: 8, warmup: true, text: "8 × 10 s all-out / 50 s easy, after the 10-min warm-up. Run, bike or stairs." };

// workouts this week (Monday start) counted against the goal; any HIIT counts as the sprint session
export function weekCount(wos, monday) {
  const w = wos.filter((x) => x.done_on >= monday);
  return { strength: w.filter((x) => x.kind === "strength").length, sprint: w.filter((x) => x.kind === "hiit").length };
}
export function nextSession(wos) { const last = wos.filter((x) => x.kind === "strength").sort((a, b) => (b.done_on + b.created_at).localeCompare(a.done_on + a.created_at))[0]; return last?.exercise === "A" ? "B" : "A"; }

// due dates (LL 2026-12-13): strength every 3.5 days (3 and 4 days alternating); sprints every 7 days.
// Nothing done yet = due today. Returns ISO dates.
const plusDays = (d, n) => { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const lastOf = (wos, kind) => wos.filter((x) => x.kind === kind).sort((a, b) => (b.done_on + (b.created_at || "")).localeCompare(a.done_on + (a.created_at || "")))[0];
export function dueDates(wos, today) {
  const s = lastOf(wos, "strength"), h = lastOf(wos, "hiit");
  const n = wos.filter((x) => x.kind === "strength").length; // alternate 3 and 4 days = every 3.5 days
  return { strength: s ? plusDays(s.done_on, n % 2 ? 3 : 4) : today, sprint: h ? plusDays(h.done_on, 7) : today };
}
export const daysBetween = (a, b) => Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 864e5);
