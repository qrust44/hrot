/* What inflation did to your korunas, and what else the money could have done.
   1) One amount or a monthly saving between two years: notes in a drawer, a savings account, an S&P 500 index fund,
      gold and a Czech pension savings plan (doplňkové penzijní spoření), in korunas and in buying power.
   2) Your pension: what the state pension formula gives you, against investing the same pension insurance yourself.
   Everything is counted here in the browser; nothing is saved or sent. Sources are listed on the page. */
(function () {
  const root = document.getElementById("inf"); if (!root) return;
  const $ = id => document.getElementById(id);

  // ČSÚ, csu.gov.cz/mira_inflace: míra inflace vyjádřená přírůstkem průměrného ročního indexu spotřebitelských cen, in %
  const RATE = { 2000: 3.9, 2001: 4.7, 2002: 1.8,
    2003: 0.1, 2004: 2.8, 2005: 1.9, 2006: 2.5, 2007: 2.8, 2008: 6.3, 2009: 1.0, 2010: 1.5, 2011: 1.9, 2012: 3.3, 2013: 1.4,
    2014: 0.4, 2015: 0.3, 2016: 0.7, 2017: 2.5, 2018: 2.1, 2019: 2.8, 2020: 3.2, 2021: 3.8, 2022: 15.1, 2023: 10.7, 2024: 2.4, 2025: 2.5 };
  // S&P 500 with dividends put back in, in korunas, % a year. From Robert Shiller's monthly data (December average to
  // December average) and the ČNB koruna/dollar rate (December average).
  const SPX = { 2000: 3.0, 2001: -18.3, 2002: -32.9, 2003: 5.0, 2004: -2.0, 2005: 14.4, 2006: -1.7, 2007: -8.8, 2008: -34.4,
    2009: 19.1, 2010: 21.6, 2011: 3.9, 2012: 16.0, 2013: 35.4, 2014: 29.3, 2015: 13.2, 2016: 15.3, 2017: 2.2, 2018: 2.8,
    2019: 27.5, 2020: 11.7, 2021: 32.5, 2022: -12.8, 2023: 19.2, 2024: 38.8, 2025: -0.2 };
  // Gold in korunas, % a year: December price in dollars, ČNB December rate.
  const GOLD = { 2000: 4.7, 2001: -4.6, 2002: 1.1, 2003: 5.3, 2004: -5.6, 2005: 23.3, 2006: 6.3, 2007: 9.4, 2008: 9.7,
    2009: 27.4, 2010: 30.7, 2011: 20.0, 2012: 2.0, 2013: -24.3, 2014: 9.6, 2015: -0.6, 2016: 10.9, 2017: -7.7, 2018: 3.6,
    2019: 19.6, 2020: 18.4, 2021: -0.5, 2022: 3.0, 2023: 10.4, 2024: 39.6, 2025: 40.6 };
  // S&P 500 with dividends, after US inflation, a year from 1872 (Shiller). For the pension: every stretch of years it has seen.
  const REAL0 = 1872, REAL = "0.1058,-0.0104,0.1681,0.0865,-0.1021,0.1081,0.3033,0.2600,0.2659,0.0074,0.0453,0.0484,-0.0308,0.2873,0.1871,-0.0814,0.0211,0.1460,-0.1098,0.2908,0.0491,-0.0887,0.1005,0.0204,0.0357,0.1722,0.2170,-0.0580,0.2356,0.1467,-0.0176,-0.0942,0.2570,0.1984,0.0153,-0.2795,0.4046,0.0780,-0.0014,0.0814,0.0086,-0.1203,-0.0425,0.3315,-0.0324,-0.3666,0.0479,0.0494,-0.2061,0.2914,0.3029,0.0109,0.2615,0.2482,0.1528,0.3893,0.3975,-0.0476,-0.1882,-0.3579,-0.0086,0.5325,-0.0425,0.4275,0.3381,-0.3382,0.2598,0.0201,-0.1031,-0.1880,0.0745,0.2335,0.1732,0.3510,-0.2304,-0.0400,0.0377,0.1894,0.2071,0.1962,0.1704,0.0024,0.4916,0.3445,0.0323,-0.1220,0.3540,0.1198,-0.0177,0.2923,-0.1091,0.2021,0.1546,0.1042,-0.1140,0.1737,0.1001,-0.1683,-0.0273,0.1006,0.1786,-0.2352,-0.3421,0.2909,0.1684,-0.1219,-0.0110,0.0430,0.1574,-0.1049,0.1481,0.1867,0.0074,0.2655,0.2277,-0.0435,0.1377,0.2443,-0.0797,0.1844,0.1225,0.0702,-0.0216,0.3499,0.1959,0.2957,0.2350,0.1838,-0.0884,-0.1415,-0.2204,0.2001,0.0926,0.0355,0.1144,0.0214,-0.3929,0.2659,0.1234,-0.0083,0.1480,0.2779,0.1499,0.0130,0.0946,0.1842,-0.0366,0.2333,0.1691,0.1983,-0.2014,0.1774,0.2638,0.1244".split(",").map(Number);
  const FIRST = 1999, LAST = Math.max(...Object.keys(RATE).map(Number));
  const P = { [FIRST]: 1 };                                  // price level, 1999 = 1
  for (let y = FIRST + 1; y <= LAST; y++) P[y] = P[y - 1] * (1 + RATE[y] / 100);

  const kc = n => (n < 0 ? "−" : "") + Math.round(Math.abs(n)).toLocaleString("en-GB").replace(/,/g, " ") + " Kč";
  const pc = n => (n > 0.005 ? "+" : n < -0.005 ? "−" : "") + Math.abs(n * 100).toFixed(0) + " %";
  const num = (id, min = 0) => Math.max(min, +$(id).value || 0);

  const from = $("inf-from"), to = $("inf-to");
  for (let y = FIRST; y <= LAST; y++) { from.add(new Option(y, y)); to.add(new Option(y, y)); }
  from.value = 2005; to.value = LAST;
  $("inf-last").textContent = LAST;
  let mode = "once";

  // a line chart; every series is a list of values, one per year
  function chart(ys, series, label) {
    const W = 640, H = 240, pl = 54, pr = 12, pt = 12, pb = 26;
    const raw = Math.max(1, ...series.flatMap(s => s.v)) * 1.02, mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const [top, nd] = [[1, 4], [1.5, 3], [2, 4], [2.5, 5], [3, 3], [4, 4], [5, 5], [6, 3], [8, 4], [10, 5]].find(([f]) => f * mag >= raw);
    const max = top * mag;   // a round top for the scale, split into round steps
    const x = i => pl + (W - pl - pr) * (ys.length === 1 ? 0 : i / (ys.length - 1));
    const yv = v => pt + (H - pt - pb) * (1 - Math.max(0, v) / max);
    const line = arr => arr.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${yv(v).toFixed(1)}`).join("");
    const ticks = Array.from({ length: nd + 1 }, (_, i) => max * i / nd);
    const lab = t => t >= 1e6 ? +(t / 1e6).toFixed(2) + "M" : t >= 1e4 ? +(t / 1e3).toFixed(1) + "k" : Math.round(t).toLocaleString("en-GB");
    const step = Math.max(1, Math.ceil(ys.length / 8));
    return `<svg class="inf-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">
      ${ticks.map(t => `<line x1="${pl}" x2="${W - pr}" y1="${yv(t)}" y2="${yv(t)}" class="g"/><text x="${pl - 6}" y="${yv(t) + 4}" text-anchor="end">${lab(t)}</text>`).join("")}
      ${ys.map((y, i) => i % step === 0 || (i === ys.length - 1 && i % step >= step / 2) ? `<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${y}</text>` : "").join("")}
      ${series.slice().reverse().map(s => `<path d="${line(s.v)}" class="${s.c}"/>`).join("")}
    </svg>`;
  }

  // one year of a monthly saving: the money goes in through the year, so on average it earns about half of that year
  const grow = (bal, r, add) => bal * (1 + r) + add * Math.sqrt(1 + r);

  function table(res, base, a, b, monthly) {
    const best = Math.max(...res.map(o => o.end));
    return `<div class="inf-tw"><table class="inf-tab">
      <caption class="sr-only">Each option in ${b}: korunas, buying power in ${a} money and the change</caption>
      <thead><tr><th scope="col">Option</th><th scope="col">In ${b}</th><th scope="col">In ${a} money</th><th scope="col">${monthly ? "Against what you put in" : "Buying power"}</th></tr></thead>
      <tbody>${res.map(o => { const rv = o.vals.at(-1), ch = rv / base - 1;
        return `<tr${o.end === best ? ' class="top"' : ""}><th scope="row"><span class="dot ${o.c}"></span>${o.name}</th><td>${kc(o.end)}</td><td>${kc(rv)}</td><td class="${ch >= 0 ? "up" : "dn"}">${pc(ch)}</td></tr>`; }).join("")}</tbody>
    </table></div>`;
  }

  function render(e) {
    const out = $("inf-out");
    const amount = num("inf-amt");
    let a = +from.value, b = +to.value;
    const rate = num("inf-rate") / 100, tax = $("inf-tax").checked ? 0.15 : 0;
    const fee = num("inf-fee") / 100;
    if (!amount) { out.innerHTML = '<p class="muted">Type in an amount.</p>'; return; }
    if (a === b) { out.innerHTML = '<p class="muted">Pick two different years.</p>'; return; }
    if (a > b) { [a, b] = [b, a]; from.value = a; to.value = b; }   // always from the earlier year to the later one
    const k = P[b] / P[a], yrs = b - a;
    const ys = []; for (let y = a; y <= b; y++) ys.push(y);
    const real = (v, y) => v * P[a] / P[y];                       // korunas of year y in money of year a

    const opts = [
      { c: "i-cs", name: "Notes in a drawer", r: () => 0 },
      { c: "i-sv", name: `Savings account, ${+(rate * 100).toFixed(2)} %${tax ? " after tax" : ""}`, r: () => rate * (1 - tax) },
      { c: "i-sp", name: `S&P 500 index fund${fee ? `, ${+(fee * 100).toFixed(2)} % fee` : ""}`, r: y => SPX[y] / 100 - fee },
      { c: "i-gd", name: "Gold", r: y => GOLD[y] / 100 },
    ];
    let html = "", res;
    if (mode === "once") {
      res = opts.map(o => { let v = amount; const vals = [amount]; for (let y = a + 1; y <= b; y++) { v *= 1 + o.r(y); vals.push(real(v, y)); } return { ...o, end: v, vals }; });
      const worst = Object.entries(RATE).filter(([y]) => y > a && y <= b).sort((p, q) => q[1] - p[1])[0];
      html = `
        <div class="inf-res">
          <p class="inf-k">${kc(amount)} kept from ${a} buys in ${b} only what</p>
          <b class="inf-big">${kc(amount / k)}</b>
          <p class="inf-sub">bought in ${a}. To buy in ${b} what ${kc(amount)} bought in ${a}, you need <b>${kc(amount * k)}</b>.</p>
        </div>
        <dl class="inf-sum">
          <div><dt>Notes in a drawer lost</dt><dd>${((1 - 1 / k) * 100).toFixed(0)} % of what they buy</dd></div>
          <div><dt>Prices went up</dt><dd>${k.toFixed(2).replace(/\.00$/, "")}× in ${yrs} ${yrs === 1 ? "year" : "years"}</dd></div>
          <div><dt>On average</dt><dd>${((Math.pow(k, 1 / yrs) - 1) * 100).toFixed(1)} % a year</dd></div>
          ${worst ? `<div><dt>The worst year</dt><dd>${worst[0]}, prices up ${worst[1]} %</dd></div>` : ""}
        </dl>
        <h3 class="inf-h">What else ${kc(amount)} from ${a} could have done</h3>
        ${table(res, amount, a, b)}`;
    } else {
      // every month: the options above plus a Czech pension savings plan with the state contribution (zákon 427/2011 Sb., § 14)
      const own = amount, stateC = own >= 1700 ? 340 : own >= 500 ? Math.floor(own) * 0.2 : 0;
      const emp = num("inf-emp"), dyn = $("inf-fund").value === "dyn";
      const all = [...opts, { c: "i-ps", name: `Pension savings, ${dyn ? "shares fund" : "conservative fund"}`,
        r: dyn ? y => SPX[y] / 100 - 0.01 : () => Math.max(0, rate - 0.004), extra: stateC + emp }];
      let putReal = 0;
      res = all.map((o, i) => {
        let v = 0, put = 0; const vals = [0];
        for (let y = a + 1; y <= b; y++) {
          const add = own * 12 * P[y] / P[a + 1];                    // the monthly amount keeps up with prices
          put += add; if (!i) putReal += real(add, y);
          v = grow(v, o.r(y), add + (o.extra || 0) * 12 * P[y] / P[a + 1]); vals.push(real(v, y));
        }
        return { ...o, end: v, put, vals };
      });
      html = `
        <div class="inf-res">
          <p class="inf-k">${kc(own)} a month from ${a + 1} to ${b}, raised every year with prices</p>
          <b class="inf-big">${kc(res[0].put)}</b>
          <p class="inf-sub">put in, in all. That's ${kc(putReal)} in ${a} money.</p>
        </div>
        <p class="muted">${stateC ? `The pension savings plan gets <b>${kc(stateC)}</b> a month from the state on top of your ${kc(own)}${emp ? `, and ${kc(emp)} from your employer` : ""}. It's counted in its line only.` : "The state adds to a pension savings plan only from 500 Kč a month."}</p>
        <h3 class="inf-h">Where the money ends up by ${b}</h3>
        ${table(res, putReal, a, b, true)}`;
    }
    out.innerHTML = html + chart(ys, res.map(o => ({ c: o.c, v: o.vals })), `Buying power of the money, in ${a} korunas, each year from ${a} to ${b}`) +
      `<p class="inf-leg">${res.map(o => `<span class="${o.c}">${o.name.split(",")[0]}</span>`).join("")} <span class="muted">· buying power in ${a} korunas</span></p>`;
    if (e && window.qrAch) qrAch.unlock("inflation");
  }

  root.addEventListener("input", render);
  root.addEventListener("change", render);
  root.querySelectorAll("[data-mode]").forEach(btn => btn.addEventListener("click", e => {
    mode = btn.dataset.mode;
    root.querySelectorAll("[data-mode]").forEach(x => x.setAttribute("aria-pressed", x === btn));
    $("inf-amt-l").textContent = mode === "once" ? "Amount (Kč)" : "Every month (Kč)";
    $("inf-amt").value = mode === "once" ? 100000 : 2000;
    root.querySelectorAll(".inf-month").forEach(el => el.hidden = mode !== "month");
    render(e);
  }));
  render();

  /* ---------- the pension ---------- */
  const pen = $("pen");
  // zákon 155/1995 Sb.: § 15 (3) how much of the pay below the first reduction limit counts, § 34 (1) the percentage per year
  const share1 = y => y <= 2025 ? 1 : y >= 2035 ? 0.9 : 1 - (y - 2025) / 100;
  const perYear = y => y <= 2025 ? 0.015 : y >= 2035 ? 0.0145 : 0.015 - (y - 2025) * 0.00005;
  const AVG = 48967;                      // average wage for 2026, as in the tax freedom day tool
  function statePension(gross, years, year) {
    const r1 = Math.ceil(0.44 * AVG), r2 = Math.ceil(4 * AVG);            // § 15 (4): the reduction limits
    const base = Math.min(gross, r1) * share1(year) + Math.max(0, Math.min(gross, r2) - r1) * 0.26;
    const basic = Math.ceil(0.10 * AVG);                                  // § 33 (1): 10 % of the average wage
    const pct = Math.max(basic, base * Math.floor(years) * perYear(year)); // § 33 (2): at least the basic part
    return { basic, pct, total: basic + pct, base };
  }
  // the pot after n years of paying in c a year at the real returns of one stretch of history
  function pot(start, n, c, fee) {
    let v = 0; for (let i = 0; i < n; i++) v = grow(v, REAL[start - REAL0 + i] - fee, c); return v;
  }
  function renderPen(e) {
    const o = $("pen-out");
    const gross = num("pen-gross"), start = num("pen-start"), ret = num("pen-ret"), live = num("pen-live", 1);
    const fee = num("pen-fee") / 100;
    const n = Math.round(ret - start);
    if (!gross || n < 5 || n > 55) { o.innerHTML = '<p class="muted">Type in your pay and two ages between 5 and 55 years apart.</p>'; return; }
    const sp = statePension(gross, n, 2040);   // the rules as they'll stand for anyone retiring after 2034
    const contrib = gross * 0.28 * 12;         // zákon 589/1992 Sb., § 7: 21.5 % from the employer + 6.5 % from you
    const pots = []; for (let s = REAL0; s + n <= REAL0 + REAL.length; s++) pots.push({ s, v: pot(s, n, contrib, fee) });
    pots.sort((p, q) => p.v - q.v);
    const pick = { worst: pots[0], mid: pots[Math.floor(pots.length / 2)], best: pots.at(-1) };
    const beat = pots.filter(p => p.v / (live * 12) > sp.total).length / pots.length;
    const months = live * 12, flat = contrib * n;
    const span = p => `${p.s}–${p.s + n - 1}`;
    const row = (name, c, v, note) => `<tr${v / months > sp.total ? ' class="top"' : ""}><th scope="row"><span class="dot ${c}"></span>${name}<small>${note}</small></th><td>${kc(v)}</td><td>${kc(v / months)}</td></tr>`;
    o.innerHTML = `
      <div class="inf-res">
        <p class="inf-k">Every month, you and your employer pay for pensions</p>
        <b class="inf-big">${kc(gross * 0.28)}</b>
        <p class="inf-sub">28 % of your gross pay, for ${n} years. That's <b>${kc(flat)}</b> in today's money.</p>
      </div>
      <dl class="inf-sum">
        <div><dt>The state pension, roughly</dt><dd>${kc(sp.total)} a month</dd></div>
        <div><dt>The same for everyone</dt><dd>${kc(sp.basic)}</dd></div>
        <div><dt>From your pay and years</dt><dd>${kc(sp.pct)}</dd></div>
      </dl>
      <h3 class="inf-h">If the same money had gone into an S&P 500 fund</h3>
      <div class="inf-tw"><table class="inf-tab pen">
        <caption class="sr-only">The pot at ${ret} and what it pays a month over ${live} years, in today's money</caption>
        <thead><tr><th scope="col">${n} years of paying in, during…</th><th scope="col">The pot at ${ret}</th><th scope="col">A month, for ${live} years</th></tr></thead>
        <tbody>
          ${row("The worst stretch", "i-dn2", pick.worst.v, span(pick.worst))}
          ${row("A middle stretch", "i-sp", pick.mid.v, `${span(pick.mid)}, half the others did better`)}
          ${row("The best stretch", "i-up2", pick.best.v, span(pick.best))}
          ${row("Only kept up with prices", "i-cs", flat, "like a savings account that just beats inflation")}
          <tr class="i-st"><th scope="row"><span class="dot i-st"></span>The state pension<small>by the formula in the law</small></th><td>–</td><td>${kc(sp.total)}</td></tr>
        </tbody>
      </table></div>
      <p class="inf-save">Out of all ${pots.length} stretches of ${n} years since ${REAL0}, the fund would have paid more than the state pension in <b>${Math.round(beat * 100)} %</b> of them.</p>
      <p class="muted">All in today's money. The pot is spread evenly over ${live} years, and after ${ret} it only keeps up with prices. If you live longer, it runs out; the state pension doesn't. If you die sooner, what's left goes to your family; a state pension doesn't.</p>`;
    if (e && window.qrAch) qrAch.unlock("inflation");
  }
  if (pen) { pen.addEventListener("input", renderPen); pen.addEventListener("change", renderPen); renderPen(); }

  // what monthly subscriptions add up to, and the same money in the S&P 500 (after inflation, 0.2 % fee)
  const sub = $("sub");
  if (sub) {
    const rowsEl = $("sub-rows");
    let subN = 0;
    const addRow = (name = "", amt = "") => {
      const k = ++subN, d = document.createElement("div"); d.className = "sub-row";
      d.innerHTML = `<label class="td-in"><span>What</span><input type="text" maxlength="30" placeholder="e.g. music" value="${name}" autocomplete="off"></label>
        <label class="td-in"><span>Kč a month</span><input type="number" min="0" step="1" inputmode="numeric" value="${amt}"></label>
        <button type="button" class="btn small ghost sub-x" aria-label="Remove">×</button>`;
      d.querySelector(".sub-x").onclick = () => { d.remove(); renderSub(); };
      rowsEl.appendChild(d);
    };
    function renderSub() {
      const m = [...rowsEl.querySelectorAll("input[type=number]")].reduce((a, i) => a + Math.max(0, +i.value || 0), 0);
      if (!m) { $("sub-out").innerHTML = `<p class="muted">Add what you pay a month.</p>`; return; }
      const rows = [10, 20, 30].map(n => {
        const v = []; for (let s = REAL0; s + n <= REAL0 + REAL.length; s++) v.push(pot(s, n, m * 12, 0.002));
        v.sort((a, b) => a - b);
        return `<tr><th scope="row">${n} years</th><td>${kc(m * 12 * n)}</td><td class="i-up2">${kc(v[Math.floor(v.length / 2)])}</td><td>${kc(v[0])}</td></tr>`;
      }).join("");
      $("sub-out").innerHTML = `
        <div class="inf-res"><p class="inf-k">Together</p><b class="inf-big">${kc(m)} a month</b><p class="inf-sub">That's <b>${kc(m * 12)}</b> a year.</p></div>
        <div class="inf-tw"><table class="inf-tab">
          <caption class="sr-only">What the subscriptions cost over 10, 20 and 30 years, and the same money in the S&P 500</caption>
          <thead><tr><th scope="col">Over</th><th scope="col">You pay</th><th scope="col">In the S&amp;P 500, a middle stretch</th><th scope="col">The worst stretch</th></tr></thead>
          <tbody>${rows}</tbody>
        </table></div>
        <p class="muted">In today's money, as if the prices only kept up with inflation. The S&amp;P 500 columns put the same amount in every month, through every stretch of that many years since ${REAL0}, after inflation and a 0.2 % yearly fee. Half the stretches did better than the middle one.</p>`;
    }
    addRow("Example", 300);
    $("sub-add").onclick = () => { addRow(); rowsEl.lastChild.querySelector("input").focus(); };
    sub.addEventListener("input", renderSub);
    renderSub();
  }

  window.qrInflation = { RATE, P, SPX, GOLD, REAL, statePension, pot };   // for the check script
})();
