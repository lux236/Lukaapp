// Sends calendar reminders as phone notifications (Web Push: Android, iPhone home-screen app, desktop).
// Called every minute by pg_cron (see supabase/migrations/reminders_cron.sql). Safe to call more often:
// each event day + reminder is logged in reminder_log, so a reminder is never sent twice.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import webpush from "npm:web-push@3.6.7";

const ALL_DAY = "08:00"; // all-day events count as 8 AM
const LATE_OK_MIN = 30; // still send a reminder up to 30 min late (e.g. after a short outage)

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

const iso = (d: Date) => d.toISOString().slice(0, 10);
const dnum = (s: string) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 864e5;
function occursOn(e: any, day: string) {
  if (day < e.on_date) return false;
  if (e.repeat === "weekly") return (dnum(day) - dnum(e.on_date)) % 7 === 0;
  if (e.repeat === "monthly") return day.slice(8) === e.on_date.slice(8);
  if (e.repeat === "yearly") return day.slice(5) === e.on_date.slice(5);
  return day === e.on_date;
}
// wall-clock date+time in a time zone -> UTC ms
function zoned(day: string, time: string, tz: string) {
  const guess = Date.parse(`${day}T${time}:00Z`);
  const off = (t: number) => {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" })
      .formatToParts(new Date(t)).map((x) => [x.type, x.value]));
    return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - t;
  };
  let t = guess - off(guess);
  t = guess - off(t);
  return t;
}
// Keep trying to deliver until the event (at least 1 h, at most 1 day), e.g. when the phone is off or offline.
// Sent with high urgency, otherwise Android holds the notification back while the phone sleeps.
const ttlUntil = (at: number) => Math.round(Math.min(86400, Math.max(3600, (at - Date.now()) / 1000)));
// notification text in the profile's language (profiles.lang: 'en' or 'sl')
function when(day: string, time: string | null, tz: string, lang: string) {
  const sl = lang === "sl";
  const todayTz = new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date());
  const diff = dnum(day) - dnum(todayTz);
  const d = diff === 0 ? (sl ? "Danes" : "Today") : diff === 1 ? (sl ? "Jutri" : "Tomorrow") : new Date(day + "T12:00:00Z").toLocaleDateString(sl ? "sl-SI" : "en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
  if (sl) return time ? `${d} ob ${time}` : `${d}, ves dan`;
  return time ? `${d} at ${time}` : `${d}, all day`;
}

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const { data: keys, error: kErr } = await sb.from("app_secrets").select("name,value").in("name", ["vapid_public", "vapid_private"]);
  if (kErr) return new Response(kErr.message, { status: 500 });
  const k = Object.fromEntries(keys!.map((r) => [r.name, r.value]));
  webpush.setVapidDetails("https://lux236.github.io/Lukaapp/", k.vapid_public, k.vapid_private);

  // {test: true} from the app: send "Reminders are on" to the signed-in user's phones right away
  const body = await req.json().catch(() => ({}));
  if (body.test) {
    const { data: u } = await sb.auth.getUser((req.headers.get("Authorization") || "").replace("Bearer ", ""));
    if (!u?.user) return new Response("sign in first", { status: 401, headers: CORS });
    const { data: subs } = await sb.from("push_subscriptions").select("*").eq("profile_id", u.user.id);
    const { data: prof } = await sb.from("profiles").select("lang").eq("id", u.user.id).maybeSingle();
    const msg = prof?.lang === "sl" ? { title: "Opomniki so vklopljeni", body: "LukaAPP te bo tukaj opomnil na dogodke." } : { title: "Reminders are on", body: "LukaAPP will remind you about your events here." };
    let ok = 0; const errs: string[] = [];
    for (const s of subs || []) {
      try { await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify({ ...msg, tag: "test" }), { TTL: 600, urgency: "high" }); ok++; }
      catch (err: any) {
        if (err?.statusCode === 404 || err?.statusCode === 410) await sb.from("push_subscriptions").delete().eq("id", s.id); // so "Turn on" makes a new one
        errs.push(String(err?.statusCode || err?.message));
      }
    }
    return new Response(JSON.stringify({ sent: ok, errs }), { headers: { ...CORS, "Content-Type": "application/json" } });
  }
  // Security (2026-12-21): the reminder run itself is only for pg_cron (header x-cron-secret = app_secrets 'cron_secret')
  const { data: cs } = await sb.from("app_secrets").select("value").eq("name", "cron_secret").maybeSingle();
  if (!cs?.value || (req.headers.get("x-cron-secret") || "") !== cs.value) return new Response("forbidden", { status: 403, headers: CORS });

  const { data: evs, error } = await sb.from("events").select("id,profile_id,title,on_date,at_time,repeat,remind_mins,profiles(tz,lang)").neq("remind_mins", "{}");
  if (error) return new Response(error.message, { status: 500 });

  const now = Date.now();
  const due: { e: any; day: string; min: number }[] = [];
  for (const e of evs!) {
    const tz = e.profiles?.tz || "Europe/Ljubljana";
    const time = e.at_time ? e.at_time.slice(0, 5) : ALL_DAY;
    // reminders are at most 12 days ahead, so check yesterday .. +14 days
    for (let i = -1; i <= 14; i++) {
      const day = iso(new Date(now + i * 864e5));
      if (!occursOn(e, day)) continue;
      for (const min of e.remind_mins || []) {
        const at = zoned(day, time, tz) - min * 60e3;
        if (at <= now && at > now - LATE_OK_MIN * 60e3) due.push({ e, day, min });
      }
    }
  }

  let sent = 0;
  for (const { e, day, min } of due) {
    // claim it first; if the row already exists, it was sent before
    const { data: claimed } = await sb.from("reminder_log").upsert({ event_id: e.id, occurs_on: day, remind_min: min }, { onConflict: "event_id,occurs_on,remind_min", ignoreDuplicates: true }).select();
    if (!claimed?.length) continue;
    const { data: subs } = await sb.from("push_subscriptions").select("*").eq("profile_id", e.profile_id);
    const payload = JSON.stringify({ title: e.title, body: when(day, e.at_time?.slice(0, 5) || null, e.profiles?.tz || "Europe/Ljubljana", e.profiles?.lang || "en"), tag: `${e.id}-${day}-${min}` });
    for (const s of subs || []) {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: ttlUntil(zoned(day, e.at_time?.slice(0, 5) || "20:00", e.profiles?.tz || "Europe/Ljubljana")), urgency: "high" });
        sent++;
      } catch (err: any) {
        if (err?.statusCode === 404 || err?.statusCode === 410) await sb.from("push_subscriptions").delete().eq("id", s.id); // phone unsubscribed
        else console.error("push failed", err?.statusCode, err?.body || err?.message);
      }
    }
  }
  // Work (Delo): one notification per customer, 2 hours before the call. A call before 9:00 is announced
  // the day before from 14:00 on (after the afternoon check), so LL can set an alarm.
  const tzW = "Europe/Ljubljana";
  const ymd = (t: number) => new Intl.DateTimeFormat("en-CA", { timeZone: tzW }).format(new Date(t));
  const hhmm = (t: number) => new Intl.DateTimeFormat("en-GB", { timeZone: tzW, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(t));
  let work = 0;
  const { data: wl } = await sb.from("work_leads").select("id,profile_id,name,call_at,offer,profiles(lang,work_owner)").is("notified_at", null).not("status", "in", "(sold,declined)").not("call_at", "is", null).gt("call_at", new Date(now).toISOString());
  for (const l of wl || []) {
    const call = Date.parse(l.call_at), day = ymd(call), time = hhmm(call);
    const early = +time.slice(0, 2) < 9;
    const notifyAt = early ? zoned(ymd(call - 864e5), "14:00", tzW) : call - 2 * 3600e3;
    if (now < notifyAt) continue;
    // claim it first so it is sent once
    const { data: claimed } = await sb.from("work_leads").update({ notified_at: new Date().toISOString() }).eq("id", l.id).is("notified_at", null).select("id");
    if (!claimed?.length) continue;
    const sl = (l as any).profiles?.lang === "sl";
    const payload = JSON.stringify({ title: (sl ? "Pokliči: " : "Call: ") + l.name, body: [when(day, time, tzW, sl ? "sl" : "en"), early ? (sl ? "nastavi budilko" : "set an alarm") : "", l.offer || ""].filter(Boolean).join(" · "), tag: `work-${l.id}` });
    // also the owner's phones (LL's main account shares Delo with the work-only account)
    const who = [l.profile_id, (l as any).profiles?.work_owner].filter(Boolean);
    const { data: subs } = await sb.from("push_subscriptions").select("*").in("profile_id", who);
    for (const s of subs || []) {
      try { await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: ttlUntil(call), urgency: "high" }); work++; }
      catch (err: any) {
        if (err?.statusCode === 404 || err?.statusCode === 410) await sb.from("push_subscriptions").delete().eq("id", s.id);
        else console.error("push failed", err?.statusCode, err?.body || err?.message);
      }
    }
  }
  return new Response(JSON.stringify({ checked: evs!.length, due: due.length, sent, work }), { headers: { "Content-Type": "application/json" } });
});
