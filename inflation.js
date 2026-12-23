/* What inflation did to your korunas: the buying power of an amount of Kč between two years.
   Yearly inflation from the Czech Statistical Office (ČSÚ): how much the average price level of a year rose against the year before.
   Everything is counted here in the browser; nothing is saved or sent. */
(function () {
  const root = document.getElementById("inf"); if (!root) return;
  // ČSÚ, csu.gov.cz/mira_inflace: míra inflace vyjádřená přírůstkem průměrného ročního indexu spotřebitelských cen, in %
  const RATE = { 2000: 3.9, 2001: 4.7, 2002: 1.8,
    2003: 0.1, 2004: 2.8, 2005: 1.9, 2006: 2.5, 2007: 2.8, 2008: 6.3, 2009: 1.0, 2010: 1.5, 2011: 1.9, 2012: 3.3, 2013: 1.4,
    2014: 0.4, 2015: 0.3, 2016: 0.7, 2017: 2.5, 2018: 2.1, 2019: 2.8, 2020: 3.2, 2021: 3.8, 2022: 15.1, 2023: 10.7, 2024: 2.4, 2025: 2.5 };
  const FIRST = 1999, LAST = Math.max(...Object.keys(RATE).map(Number));
  const P = { [FIRST]: 1 };                                  // price level, 1999 = 1
  for (let y = FIRST + 1; y <= LAST; y++) P[y] = P[y - 1] * (1 + RATE[y] / 100);
  const $ = id => document.getElementById(id);
  const out = $("inf-out");
  const kc = n => Math.round(n).toLocaleString("en-GB").replace(/,/g, " ") + " Kč";

  const from = $("inf-from"), to = $("inf-to");
  for (let y = FIRST; y <= LAST; y++) { from.add(new Option(y, y)); to.add(new Option(y, y)); }
  from.value = 2005; to.value = LAST;
  $("inf-last").textContent = LAST;

  function chart(a, b, amount, rate, tax) {
    const W = 640, H = 220, pl = 54, pr = 12, pt = 12, pb = 26;
    const ys = []; for (let y = a; y <= b; y++) ys.push(y);
    const cash = ys.map(y => amount * P[a] / P[y]);              // what the untouched notes buy, in money of year a
    let bal = amount; const save = ys.map((y, i) => { if (i) bal *= 1 + rate * (1 - tax); return bal * P[a] / P[y]; });
    const raw = Math.max(amount, ...save) * 1.02, mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const [top, nd] = [[1, 4], [1.5, 3], [2, 4], [2.5, 5], [3, 3], [4, 4], [5, 5], [6, 3], [8, 4], [10, 5]].find(([f]) => f * mag >= raw);
    const max = top * mag, min = 0;   // a round top for the scale, split into round steps
    const x = i => pl + (W - pl - pr) * (ys.length === 1 ? 0 : i / (ys.length - 1));
    const yv = v => pt + (H - pt - pb) * (1 - (v - min) / (max - min));
    const line = arr => arr.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${yv(v).toFixed(1)}`).join("");
    const ticks = Array.from({ length: nd + 1 }, (_, i) => max * i / nd);
    const lab = t => t >= 1e6 ? +(t / 1e6).toFixed(2) + "M" : t >= 1e4 ? +(t / 1e3).toFixed(1) + "k" : Math.round(t).toLocaleString("en-GB");
    const step = Math.max(1, Math.ceil(ys.length / 8));
    return `<svg class="inf-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Buying power of ${kc(amount)} from ${a}, each year until ${b}">
      ${ticks.map(t => `<line x1="${pl}" x2="${W - pr}" y1="${yv(t)}" y2="${yv(t)}" class="g"/><text x="${pl - 6}" y="${yv(t) + 4}" text-anchor="end">${lab(t)}</text>`).join("")}
      ${ys.map((y, i) => i % step === 0 || (i === ys.length - 1 && i % step >= step / 2) ? `<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${y}</text>` : "").join("")}
      ${rate ? `<path d="${line(save)}" class="sv"/>` : ""}
      <path d="${line(cash)}" class="cs"/>
    </svg>`;
  }

  function render(e) {
    const amount = Math.max(0, +$("inf-amt").value || 0);
    let a = +from.value, b = +to.value;
    const rate = Math.max(0, +$("inf-rate").value || 0) / 100, tax = $("inf-tax").checked ? 0.15 : 0;
    if (!amount) { out.innerHTML = '<p class="muted">Type in an amount.</p>'; return; }
    if (a === b) { out.innerHTML = '<p class="muted">Pick two different years.</p>'; return; }
    if (a > b) { [a, b] = [b, a]; from.value = a; to.value = b; }   // always from the earlier year to the later one
    const k = P[b] / P[a];
    const lost = 1 - 1 / k;
    const yrs = b - a;
    const avg = Math.pow(k, 1 / yrs) - 1;
    const worst = Object.entries(RATE).filter(([y]) => y > a && y <= b).sort((p, q) => q[1] - p[1])[0];
    let bal = amount; for (let i = 0; i < yrs; i++) bal *= 1 + rate * (1 - tax);
    const real = bal / k;
    out.innerHTML = `
      <div class="inf-res">
        <p class="inf-k">${kc(amount)} kept from ${a} buys in ${b} only what</p>
        <b class="inf-big">${kc(amount / k)}</b>
        <p class="inf-sub">bought in ${a}. To buy in ${b} what ${kc(amount)} bought in ${a}, you need <b>${kc(amount * k)}</b>.</p>
      </div>
      <dl class="inf-sum">
        <div><dt>Notes in a drawer lost</dt><dd>${(lost * 100).toFixed(0)} % of what they buy</dd></div>
        <div><dt>Prices went up</dt><dd>${k.toFixed(2).replace(/\.00$/, "")}× in ${yrs} ${yrs === 1 ? "year" : "years"}</dd></div>
        <div><dt>On average</dt><dd>${(avg * 100).toFixed(1)} % a year</dd></div>
        ${worst ? `<div><dt>The worst year</dt><dd>${worst[0]}, prices up ${worst[1]} %</dd></div>` : ""}
      </dl>
      ${rate ? `<p class="inf-save">In a savings account at <b>${(rate * 100).toFixed(2).replace(/\.?0+$/, "")} %</b> a year${tax ? " (after the 15 % tax on interest)" : ""}, ${kc(amount)} from ${a} grows to <b>${kc(bal)}</b> by ${b}. In buying power that's <b>${kc(real)}</b> of ${a} money: ${real >= amount ? `you came out <b>${((real / amount - 1) * 100).toFixed(0)} % ahead</b>.` : `still <b>${((1 - real / amount) * 100).toFixed(0)} % less</b> than you put in.`}</p>` : ""}
      ${chart(a, b, amount, rate, tax)}
      <p class="inf-leg"><span class="cs">Notes in a drawer</span>${rate ? '<span class="sv">Savings account</span>' : ""} <span class="muted">· buying power in ${a} korunas</span></p>`;
    if (e && window.qrAch) qrAch.unlock("inflation");
  }
  root.addEventListener("input", render);
  root.addEventListener("change", render);
  render();
  window.qrInflation = { RATE, P };   // for the check script
})();
