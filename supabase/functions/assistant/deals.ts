// Deal search: reads shop search pages on the server and turns them into a short list of products
// (title, price, picture, link). Shops LL uses: Amazon.de, AliExpress, Bartog (car parts and car tools only).
// Mimovrste blocks servers (robot check), so the app only shows a button that opens the search there.
// Each shop has its own small reader below; if a shop changes its page, only that reader needs fixing.

export type Item = { id: string; shop: string; title: string; price: number | null; img: string; url: string; info: string };

const UA = { "User-Agent": "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36",
  "Accept": "text/html,application/xhtml+xml,*/*;q=0.8", "Accept-Language": "sl-SI,sl;q=0.9,de;q=0.8,en;q=0.7" };
const NAMED: Record<string, string> = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " ", auml: "ä", ouml: "ö", uuml: "ü", Auml: "Ä", Ouml: "Ö", Uuml: "Ü", szlig: "ß", eacute: "é", ndash: "–", mdash: "—", times: "×", deg: "°", euro: "€" };
const ent = (s: string) => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, c) => c[0] === "#" ? String.fromCodePoint(c[1].toLowerCase() === "x" ? parseInt(c.slice(2), 16) : parseInt(c.slice(1), 10)) : NAMED[c] ?? m);
const text = (s: string) => ent(s.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
const euro = (s: string | undefined) => { if (!s) return null; const m = /(\d{1,3}(?:[.\s]\d{3})*|\d+)(?:[.,](\d{2}))?/.exec(s.replace(/ /g, " ")); return m ? Number(m[1].replace(/[.\s]/g, "") + "." + (m[2] || "00")) : null; };

async function get(url: string) {
  const r = await fetch(url, { headers: UA, redirect: "follow", signal: AbortSignal.timeout(15000) });
  if (r.status !== 200) throw new Error(`${r.status}`);
  return await r.text();
}

export async function amazon(q: string): Promise<Item[]> {
  const html = await get(`https://www.amazon.de/s?k=${encodeURIComponent(q)}`);
  const out: Item[] = [];
  for (const b of html.split('data-component-type="s-search-result"').slice(1, 25)) {
    const asin = /data-asin="([A-Z0-9]{10})"/.exec(b)?.[1] || /\/dp\/([A-Z0-9]{10})/.exec(b)?.[1];
    if (!asin || out.some((x) => x.url.endsWith(asin))) continue;
    const pay = /data-payload="([^"]*)"/.exec(b)?.[1];
    let title = "", price: number | null = null, img = "", rating = "", reviews = "";
    if (pay) try { const p = JSON.parse(ent(pay)); title = p.title || ""; price = euro(p.price); img = p.image_urls?.[0] || ""; rating = p.star_rating || ""; reviews = p.num_reviews || ""; } catch { /* ignore */ }
    if (!title) title = text(/<h2[^>]*>([\s\S]*?)<\/h2>/.exec(b)?.[1] || "") || ent(/<img[^>]*class="s-image"[^>]*alt="([^"]+)"/.exec(b)?.[1] || "");
    if (price == null) price = euro(/class="a-offscreen">([^<]+)</.exec(b)?.[1]);
    if (!img) img = /src="(https:\/\/m\.media-amazon\.com\/images\/I\/[^"]+\.(?:jpg|png|webp))"/.exec(b)?.[1] || "";
    if (!rating) rating = /(\d[.,]\d) (?:out of|von) 5/.exec(b)?.[1] || "";
    if (!title) continue;
    const sponsored = /Sponsored|Gesponsert/.test(b);
    out.push({ id: "", shop: "Amazon.de", title: title.slice(0, 220), price, img, url: `https://www.amazon.de/dp/${asin}`,
      info: [rating && `rating ${rating}`, reviews && `${reviews} reviews`, sponsored && "sponsored"].filter(Boolean).join(", ") });
  }
  return out;
}

export async function aliexpress(q: string): Promise<Item[]> {
  const html = await get(`https://www.aliexpress.com/w/wholesale-${encodeURIComponent(q.trim().replace(/\s+/g, "-"))}.html`);
  const out: Item[] = [];
  for (const b of html.split('"productId":"').slice(1, 30)) {
    const id = /^(\d+)"/.exec(b)?.[1];
    const title = /"displayTitle":"((?:[^"\\]|\\.)*)"/.exec(b)?.[1];
    if (!id || !title || out.some((x) => x.url.includes(id))) continue;
    let img = /"imgUrl":"([^"]+)"/.exec(b)?.[1] || ""; if (img.startsWith("//")) img = "https:" + img;
    const price = Number(/"salePrice":\{[^}]*"minPrice":([\d.]+)/.exec(b)?.[1]) || euro(/"formattedPrice":"([^"]+)"/.exec(b)?.[1]);
    const sold = /"tradeDesc":"([^"]+)"/.exec(b)?.[1] || "", star = /"starRating":([\d.]+)/.exec(b)?.[1] || "";
    const tags = [...b.slice(0, 4000).matchAll(/"tagText":"([^"]+)"/g)].map((m) => m[1]).slice(0, 3).join("; ");
    out.push({ id: "", shop: "AliExpress", title: JSON.parse(`"${title}"`).slice(0, 220), price: price || null, img, url: `https://www.aliexpress.com/item/${id}.html`,
      info: [star && `rating ${star}`, sold, tags].filter(Boolean).join(", ") });
  }
  return out;
}

/** Bartog's search wants few words: try the whole query, then just the part code (e.g. "H7"). */
export async function bartog(q: string): Promise<Item[]> {
  const tries = [q, ...q.split(/\s+/).filter((w) => /\d/.test(w) && /[a-z]/i.test(w))].filter((x, i, a) => x && a.indexOf(x) === i).slice(0, 3);
  for (const t of tries) { const r = await bartogOnce(t); if (r.length) return r; }
  return [];
}
async function bartogOnce(q: string): Promise<Item[]> {
  const html = await get(`https://www.bartog.si/iskanje-s-42.aspx?searchterm=${encodeURIComponent(q)}`);
  const out: Item[] = [];
  for (const b of html.split("<li data-productid=").slice(1, 25)) {
    const href = /href="(\/[^"]+-p-\d+\.aspx)"/.exec(b)?.[1];
    const title = text(/class="ProductNameOneLine"[^>]*>([\s\S]*?)<\/div>/.exec(b)?.[1] || "");
    if (!href || !title) continue;
    const prices = [...b.matchAll(/class="product(?:Special)?Price[^"]*"[^>]*>([^<]+)</g)].map((m) => euro(m[1])).filter((x) => x != null) as number[];
    const img = ent(/data-src="([^"]+)"/.exec(b)?.[1] || /<img[^>]*src="([^"]+ShowImage[^"]+)"/.exec(b)?.[1] || "");
    const stock = /<td title="([^"]*)"[^>]*>\s*Zaloga/.exec(b)?.[1] || "";
    out.push({ id: "", shop: "Bartog", title: title.slice(0, 220), price: prices.length ? Math.min(...prices) : null,
      img: (img.startsWith("/") ? "https://www.bartog.si" + img : img).replace(/&w=\d+&h=\d+/, "&w=400&h=400"), url: "https://www.bartog.si" + href,
      info: [stock && `in stock ${stock}`, "store nearby, LL has promo codes"].filter(Boolean).join(", ") });
  }
  return out;
}

/** Searches the shops in parallel. q = { de, en, sl }, car = car part or car tool (then Bartog too). */
export async function searchShops(q: { de?: string; en?: string; sl?: string }, car: boolean) {
  const jobs: [string, Promise<Item[]>][] = [
    ["Amazon.de", amazon(q.de || q.en || q.sl || "")],
    ["AliExpress", aliexpress(q.en || q.de || q.sl || "")],
  ];
  if (car) jobs.push(["Bartog", bartog(q.sl || q.en || q.de || "")]);
  const items: Item[] = [], failed: string[] = [];
  for (const [shop, p] of jobs) {
    try { items.push(...(await p)); } catch (e) { console.error("shop", shop, e); failed.push(shop); }
  }
  items.forEach((x, i) => (x.id = "p" + (i + 1)));
  return { items, failed };
}
