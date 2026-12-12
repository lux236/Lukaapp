// Bot chart, TradingView style: candles from Binance (years of history, keyless) drawn with TradingView's free
// Lightweight Charts library. The coin's lines are price lines ("Buy $200"), the DCA between lines is shaded,
// a line can be tapped (select), dragged (move) or deleted, and holding a finger on empty space asks for a new line.
// Coins Binance doesn't list fall back to a line chart of the last 12 months (CoinGecko points passed in).
const LIB = "https://cdn.jsdelivr.net/npm/lightweight-charts@4.2.0/dist/lightweight-charts.standalone.production.js";
let libP = null;
export function loadLib() {
  if (window.LightweightCharts) return Promise.resolve(window.LightweightCharts);
  return (libP ||= new Promise((ok, no) => {
    const s = document.createElement("script"); s.src = LIB; s.async = true;
    s.onload = () => ok(window.LightweightCharts); s.onerror = () => { libP = null; no(new Error("chart library did not load")); };
    document.head.appendChild(s);
  }));
}

// Binance candles: interval "1d" | "1w" | "1M"; cached per symbol for 5 minutes
const kc = new Map();
export async function candles(symbol, interval) {
  const sym = String(symbol || "").toUpperCase().replace(/[^A-Z0-9]/g, "") + "USDT", key = sym + interval, hit = kc.get(key);
  if (hit && Date.now() - hit.at < 300e3) return hit.bars;
  const r = await fetch(`https://api.binance.com/api/v3/klines?symbol=${sym}&interval=${interval}&limit=1000`);
  if (!r.ok) throw new Error("Binance HTTP " + r.status);
  const bars = (await r.json()).map((k) => ({ time: Math.floor(k[0] / 1000), open: +k[1], high: +k[2], low: +k[3], close: +k[4] }));
  if (!bars.length) throw new Error("no candles");
  kc.set(key, { at: Date.now(), bars }); return bars;
}

const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const ATTR = 26; // time axis height under the pane

// el: empty container. o: { coin, lines (limit buys), zones (DCA zones), fmt, t, pts (fallback [ms, price]), range, iv, onTap(price), onEdit(line), onDelete(line), onMove(line, price), onRange(r, iv) }
export function mountBotChart(el, o) {
  const LW = window.LightweightCharts;
  el.innerHTML = `<div class="tvbox"><div class="tvchart"></div><svg class="tvbands"></svg></div>
    <div class="tvtools"></div>
    <div class="seg tvseg" role="group"><button data-iv="1d">1D</button><button data-iv="1w">1W</button><button data-iv="1M">1M</button></div>`;
  const box = el.querySelector(".tvbox"), bandsEl = el.querySelector(".tvbands"), toolsEl = el.querySelector(".tvtools"), segEl = el.querySelector(".tvseg");
  let lines = o.lines, sel = null, drag = null, iv = o.iv || "1w", bars = [], live = true, dead = false, mode = "candle";
  const pf = (v) => (v >= 1000 ? 0 : v >= 1 ? 2 : 5);

  const chart = LW.createChart(el.querySelector(".tvchart"), {
    autoSize: true,
    layout: { background: { type: "solid", color: "transparent" }, textColor: css("--muted"), fontFamily: getComputedStyle(document.body).fontFamily, fontSize: 11, attributionLogo: false },
    localization: { priceFormatter: o.fmt },
    grid: { vertLines: { visible: false }, horzLines: { color: "rgba(128,128,128,.10)" } },
    rightPriceScale: { mode: LW.PriceScaleMode.Logarithmic, borderVisible: false, scaleMargins: { top: 0.08, bottom: 0.06 } },
    timeScale: { borderVisible: false, rightOffset: 4, barSpacing: 7 },
    crosshair: { mode: LW.CrosshairMode.Normal },
    handleScroll: { vertTouchDrag: false },
    handleScale: { axisPressedMouseMove: { time: true, price: false } },
  });
  // keep every line in view: the autoscale range always includes the lines
  const auto = (orig) => { const r = orig(); if (!r) return r; const ps = lines.map((l) => +l.price); if (ps.length) { r.priceRange.minValue = Math.min(r.priceRange.minValue, ...ps) * 0.97; r.priceRange.maxValue = Math.max(r.priceRange.maxValue, ...ps); } return r; };
  let series = null;
  function makeSeries(kind) {
    if (series) chart.removeSeries(series);
    const ref = +(lines[0]?.price || bars.at(-1)?.close || 1), priceFormat = { type: "price", precision: pf(ref), minMove: 1 / 10 ** pf(ref) };
    series = kind === "candle"
      ? chart.addCandlestickSeries({ upColor: css("--up") || "#1f9a6e", downColor: css("--down") || "#d0454f", borderVisible: false, wickUpColor: css("--up") || "#1f9a6e", wickDownColor: css("--down") || "#d0454f", priceLineColor: css("--accent"), priceLineStyle: LW.LineStyle.Dotted, priceFormat, autoscaleInfoProvider: auto })
      : chart.addAreaSeries({ lineColor: css("--accent"), topColor: "rgba(31,122,90,.22)", bottomColor: "rgba(31,122,90,0)", lineWidth: 2, priceLineColor: css("--accent"), priceLineStyle: LW.LineStyle.Dotted, priceFormat, autoscaleInfoProvider: auto });
    mode = kind; pls.clear();
  }

  // price lines
  const pls = new Map();
  function drawLines() {
    for (const pl of pls.values()) series.removePriceLine(pl); pls.clear();
    const buy = css("--bot-buy"), mut = css("--muted"), card = css("--bg");
    for (const l of lines) {
      const on = sel?.id === l.id, isBuy = +l.amount > 0 && !l.filled_at;
      const col = isBuy ? buy : mut;
      pls.set(l.id, series.createPriceLine({ price: +l.price, color: col, lineWidth: on ? 3 : isBuy ? 2 : 1, lineStyle: isBuy ? LW.LineStyle.Solid : LW.LineStyle.Dashed, axisLabelVisible: true,
        title: l.filled_at ? o.t("Bought {0}", o.fmt(l.amount)) : isBuy ? o.t("Buy {0}", o.fmt(l.amount)) : "", axisLabelColor: col, axisLabelTextColor: card }));
    }
    tools();
  }
  function tools() {
    toolsEl.innerHTML = sel ? `<b>${o.t("Line at {0}", o.fmt(sel.price))}<small>${o.t("Drag it up or down to move it")}</small></b>
      <button class="tb" data-tv="edit">${o.t("Edit")}</button><button class="tb del" data-tv="del">${o.t("Delete")}</button><button class="tb ok" data-tv="done">${o.t("Done")}</button>` : "";
  }

  // DCA zones: amber bands (deeper where the monthly DCA is bigger) with their amount; follow zoom/scroll every frame
  function bands() {
    if (dead) return;
    const w = chart.timeScale().width(), h = box.clientHeight - ATTR;
    if (series && w > 0 && h > 0) {
      bandsEl.setAttribute("width", w); bandsEl.setAttribute("height", h); bandsEl.setAttribute("viewBox", `0 0 ${w} ${h}`);
      const Z = o.zones || [], mx = Math.max(1, ...Z.map((z) => +z.amount || 0)), band = css("--band") || "199,119,42", exp = css("--exp"), card = css("--bg");
      let g = "";
      for (const z of Z) {
        const yt = z.hi == null ? 0 : series.priceToCoordinate(+z.hi), yb = z.lo == null ? h : series.priceToCoordinate(+z.lo);
        if (yt == null || yb == null) continue;
        const y0 = Math.max(0, yt), y1 = Math.min(h, yb), d = +z.amount || 0; if (y1 - y0 < 2) continue;
        g += `<rect x="0" y="${y0}" width="${w}" height="${y1 - y0}" fill="rgba(${band},${(0.05 + 0.12 * d / mx).toFixed(3)})"/>`;
        if (z.hi != null && yt >= 0 && yt <= h) g += `<line x1="0" x2="${w}" y1="${yt}" y2="${yt}" stroke="${exp}" stroke-width="1" stroke-dasharray="4 4" opacity=".7"/>`;
        if (z.lo != null && yb >= 0 && yb <= h) g += `<line x1="0" x2="${w}" y1="${yb}" y2="${yb}" stroke="${exp}" stroke-width="1" stroke-dasharray="4 4" opacity=".7"/>`;
        if (y1 - y0 > 22) {
          const txt = o.t("DCA {0} / mo", o.fmt(d)), tw = txt.length * 5.6 + 18, cy = (y0 + y1) / 2;
          g += `<rect x="8" y="${cy - 9}" width="${tw}" height="18" rx="9" fill="${card}" opacity=".92"/><circle cx="17" cy="${cy}" r="3" fill="${exp}"/><text x="24" y="${cy + 3.6}" font-size="10" font-weight="800" fill="${exp}">${txt}</text>`;
        }
      }
      bandsEl.innerHTML = g;
    }
    requestAnimationFrame(bands);
  }

  // price/date in the card header while the finger is on the chart
  function head(bar) {
    const pr = document.getElementById("bot-pr"), wh = document.getElementById("bot-when"); if (!pr || !wh) return;
    if (!bar) { pr.textContent = o.fmt(o.price ?? bars.at(-1)?.close ?? 0); wh.textContent = mode === "candle" ? o.t("Now · candles: Binance {0}/USDT", String(o.coin.symbol || "").toUpperCase()) : o.t("Last 12 months"); return; }
    const d = new Date(bar.time * 1000), loc = document.documentElement.lang || undefined;
    const when = iv === "1M" ? d.toLocaleDateString(loc, { month: "long", year: "numeric", timeZone: "UTC" }) : (iv === "1w" ? o.t("Week of {0}", "") : "") + d.toLocaleDateString(loc, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
    pr.textContent = o.fmt(bar.close ?? bar.value);
    wh.textContent = bar.high != null ? `${when} · ${o.t("high {0}", o.fmt(bar.high))} · ${o.t("low {0}", o.fmt(bar.low))}` : when;
  }
  chart.subscribeCrosshairMove((p) => { if (drag) return; const b = p.time && series && p.seriesData.get(series); head(b ? { ...b, time: p.time } : null); });

  async function load(next) {
    iv = next; segEl.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.iv === iv));
    try { bars = await candles(o.coin.symbol, iv); if (dead) return; if (mode !== "candle" || !series) makeSeries("candle"); series.setData(bars); segEl.hidden = false; }
    catch (e) {
      console.warn("binance", e); if (dead) return;
      const pts = o.pts || []; if (!pts.length) return;
      makeSeries("area"); bars = pts.map(([ms, v]) => ({ time: Math.floor(ms / 86400e3) * 86400, value: v })).filter((b, i, a) => !i || b.time > a[i - 1].time); series.setData(bars); segEl.hidden = true;
    }
    drawLines();
    const n = bars.length, show = { "1d": 180, "1w": 150, "1M": 80 }[iv] || 150;
    if (o.range && o.iv === iv) chart.timeScale().setVisibleLogicalRange(o.range); else chart.timeScale().setVisibleLogicalRange({ from: Math.max(0, n - show), to: n + 3 });
    o.range = null; head(null);
  }
  chart.timeScale().subscribeVisibleLogicalRangeChange((r) => { if (r) o.onRange?.(r, iv); });

  // lines: find the one under the finger; while dragging, the chart itself doesn't scroll
  const near = (y) => { let best = null, bd = 16; for (const l of lines) { const ly = series?.priceToCoordinate(+l.price); if (ly != null && Math.abs(ly - y) < bd) { bd = Math.abs(ly - y); best = l; } } return best; };
  const local = (e) => { const r = box.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const onLine = (e) => { const p = local(e); return p.x <= chart.timeScale().width() ? near(p.y) : null; };
  box.addEventListener("touchstart", (e) => { if (e.touches.length === 1 && onLine(e.touches[0])) e.preventDefault(); }, { passive: false, capture: true });
  box.addEventListener("pointerdown", (e) => {
    const l = onLine(e); if (!l) return;
    e.stopPropagation(); e.preventDefault(); sel = l; drag = { id: e.pointerId, from: +l.price, moved: false };
    box.setPointerCapture(e.pointerId); chart.applyOptions({ handleScroll: false, handleScale: false }); drawLines();
  }, true);
  box.addEventListener("pointermove", (e) => {
    if (!drag) return; e.stopPropagation();
    const p = series.coordinateToPrice(local(e).y); if (!(p > 0)) return;
    const d = pf(p), v = Math.round(p * 10 ** d) / 10 ** d;
    if (Math.abs(v - drag.from) / drag.from < 0.002 && !drag.moved) return; // a tap, not a drag
    drag.moved = true; sel.price = v; pls.get(sel.id)?.applyOptions({ price: v }); tools();
  }, true);
  const end = () => {
    if (!drag) return; const d = drag; drag = null;
    chart.applyOptions({ handleScroll: { vertTouchDrag: false, horzTouchDrag: true, mouseWheel: true, pressedMouseMove: true }, handleScale: true }); drawLines();
    if (d.moved) o.onMove?.(sel, sel.price, d.from);
  };
  box.addEventListener("pointerup", end, true); box.addEventListener("pointercancel", end, true);
  // tap on empty space only deselects; HOLD on empty space (0.5 s, finger still) asks for a new line
  chart.subscribeClick((p) => { if (drag || !p.point || near(p.point.y)) return; if (sel) { sel = null; drawLines(); } });
  let hold = null;
  const holdOff = () => { if (hold) { clearTimeout(hold.t); hold = null; } };
  box.addEventListener("pointerdown", (e) => {
    holdOff(); if (!e.isPrimary || drag || onLine(e)) return;
    const p = local(e); if (p.x > chart.timeScale().width()) return;
    hold = { x: e.clientX, y: e.clientY, t: setTimeout(() => {
      const v = series?.coordinateToPrice(p.y); hold = null; if (!(v > 0)) return;
      try { navigator.vibrate?.(30); } catch { /* */ }
      sel = null; drawLines(); o.onTap?.(v);
    }, 500) };
  });
  box.addEventListener("pointermove", (e) => { if (hold && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 8) holdOff(); });
  for (const ev of ["pointerup", "pointercancel", "pointerleave"]) box.addEventListener(ev, holdOff);
  box.addEventListener("contextmenu", (e) => e.preventDefault());
  toolsEl.addEventListener("click", (e) => {
    const a = e.target.closest("[data-tv]")?.dataset.tv; if (!a || !sel) return;
    if (a === "edit") o.onEdit?.(sel); if (a === "del") o.onDelete?.(sel);
    if (a === "done") { sel = null; drawLines(); }
  });
  segEl.addEventListener("click", (e) => { const b = e.target.closest("[data-iv]"); if (b && b.dataset.iv !== iv) { o.range = null; load(b.dataset.iv); } });

  load(iv); requestAnimationFrame(bands);
  return {
    el,
    update(next) { o = { ...o, ...next }; lines = o.lines; if (sel) sel = lines.find((l) => l.id === sel.id) || null; if (series) drawLines(); head(null); },
    setFallback(pts) { o.pts = pts; if (pts?.length && (mode !== "candle" || !series)) load(iv); },
    destroy() { dead = true; chart.remove(); },
  };
}
