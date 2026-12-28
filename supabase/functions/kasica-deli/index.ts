// iPhone shortcut "Kasica": SPAR plus > Share > Kasica sends the receipt PDF here; it is read and booked into the shared food jar.
// The key is made in Mozgancek (Kasica tab) by the person herself; only its SHA-256 is stored (receipt_devices). verify_jwt is off: the key is the login.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { getDocumentProxy } from "npm:unpdf@0.12.1";
import { parseSpar, pdfPageText } from "./receipt.js";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const say = (status: number, text: string) => new Response(text, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });

Deno.serve(async (req) => {
  if (req.method !== "POST") return say(405, "Samo za bližnjico Kasica.");
  try {
    const key = (req.headers.get("x-kasica-key") || "").trim();
    if (!/^[0-9a-f]{64}$/.test(key)) return say(401, "Ključ ni pravi. V Možgančku naredi novega.");
    const hash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key)))].map((b) => b.toString(16).padStart(2, "0")).join("");
    const { data: dev } = await sb.from("receipt_devices").select("key_hash").eq("key_hash", hash).maybeSingle();
    if (!dev) return say(401, "Ključ ni pravi. V Možgančku naredi novega.");
    if (Number(req.headers.get("content-length") || 0) > 3e6) return say(413, "Datoteka je prevelika.");
    let buf = new Uint8Array(await req.arrayBuffer());
    if (buf.length > 3e6) return say(413, "Datoteka je prevelika.");
    if (new TextDecoder().decode(buf.slice(0, 5)) !== "%PDF-") return say(400, "To ni PDF račun.");
    const doc = await getDocumentProxy(buf, { isEvalSupported: false });
    let text = "";
    for (let n = 1; n <= Math.min(doc.numPages, 10); n++) text += pdfPageText((await (await doc.getPage(n)).getTextContent()).items) + "\n";
    let r; try { r = parseSpar(text); } catch { return say(400, "Vsota izdelkov se ne ujema z zneskom, zato računa nisem vpisal."); }
    if (!r) return say(400, "To ni Sparov račun.");
    if (r.on < "2026-12-01") return say(400, "V kasico gredo samo računi od 1. 12. 2026.");
    const { data, error } = await sb.rpc("book_shop_receipt", { p_shop: "Spar", p_ext: r.ext, p_on: r.on, p_total: r.total, p_items: r.items });
    if (error || !["booked", "known"].includes(data)) { console.error("kasica-deli", error?.code || data); return say(400, "Računa ni bilo mogoče vpisati."); }
    const eur = r.total.toFixed(2).replace(".", ",") + " €";
    return say(200, data === "known" ? `Račun ${eur} je že v kasici.` : `Spar račun ${eur} je v kasici. Kdo plača, označi v Možgančku.`);
  } catch (e) { console.error("kasica-deli", (e as Error).name); return say(500, "Nekaj je šlo narobe. Poskusi znova."); }
});
