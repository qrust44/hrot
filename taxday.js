/* Tax freedom day: the share of what your work costs that goes to the state, as a date.
   Czech rules for employees in 2026 and 2027. Everything is counted here in the browser; nothing is saved or sent. */
(function () {
  const root = document.getElementById("td"); if (!root) return;
  // the numbers that change every year: the average wage (nařízení vlády) and the minimum wage (sdělení MPSV), Kč a month.
  // Everything else below is the same in both years (checked in the law as it reads from 1 January 2027).
  const YEARS = { 2026: { avg: 48967, minw: 22400 }, 2027: { avg: 51663, minw: 24900 } };
  const now = new Date().getFullYear();
  let Y = YEARS[now] ? now : now > 2027 ? 2027 : 2026, AVG, MINW, R;
  const setYear = y => { Y = y; AVG = YEARS[y].avg; MINW = YEARS[y].minw; R = rules(); };
  const rules = () => ({
    erSoc: 0.248, eeSoc: 0.071,                                // Act 589/1992 § 7
    hi: 0.135, erHiPart: 2 / 3,                                // Act 592/1992 § 2, Act 48/1997 § 9
    t1: 0.15, t2: 0.23, t2From: 36 * AVG,                      // Act 586/1992 § 16
    credit: 30840, kids: [15204, 22320, 27840],                // § 35ba, § 35c
    bonusMin: 6 * MINW,                                        // § 35c (4)
    socCap: 48 * AVG,                                          // Act 589/1992 § 15a
    vat: 0.21, vatLow: 0.12,                                   // Act 235/2004 § 47
    fuel: { petrol: 12.84, diesel: 9.95 },                     // Act 353/2003 § 48, Kč a litre
  });
  setYear(Y);
  const $ = id => document.getElementById(id);
  const out = $("td-out");
  let fuelKind = "petrol";
  const kc = n => Math.round(n).toLocaleString("cs-CZ").replace(/\s/g, " ") + " Kč";
  const pct = n => (n * 100).toFixed(1).replace(".", ",") + " %";

  function calc(g, kids, spend, free, low, litres) {
    const year = g * 12;
    const socBase = Math.min(year, R.socCap);
    const erSoc = socBase * R.erSoc, eeSoc = socBase * R.eeSoc;
    const erHi = year * R.hi * R.erHiPart, eeHi = year * R.hi * (1 - R.erHiPart);
    const cost = year + erSoc + erHi;
    const base = Math.floor(year / 100) * 100;
    let tax = R.t1 * Math.min(base, R.t2From) + R.t2 * Math.max(0, base - R.t2From);
    tax = Math.max(0, tax - R.credit);
    let kidCredit = 0; for (let i = 0; i < kids; i++) kidCredit += R.kids[Math.min(i, 2)];
    tax -= kidCredit;
    if (tax < 0 && (year < R.bonusMin || -tax < 100)) tax = 0;      // a bonus is paid out only above 6x the minimum wage, and from 100 Kč
    const net = year - eeSoc - eeHi - tax;
    const spent = Math.max(0, net) * spend;
    const withVat = spent * (1 - free);
    const vat = withVat * ((1 - low) * R.vat / (1 + R.vat) + low * R.vatLow / (1 + R.vatLow));
    const fuel = litres * 12 * R.fuel[fuelKind];
    const parts = [
      ["Sociální pojištění, zaměstnavatel", erSoc, "s1"],
      ["Zdravotní pojištění, zaměstnavatel", erHi, "s2"],
      ["Sociální pojištění, ty", eeSoc, "s3"],
      ["Zdravotní pojištění, ty", eeHi, "s4"],
      [tax < 0 ? "Daň z příjmu (stát ti vyplácí bonus)" : "Daň z příjmu", tax, "s5"],
      ["DPH v tom, co kupuješ", vat, "s6"],
      ["Spotřební daň z paliv", fuel, "s7"],
    ];
    const state = parts.reduce((a, p) => a + p[1], 0);
    return { cost, net, state, parts, share: state / cost, kept: cost - state };
  }

  const dateOf = n => { const d = new Date(Date.UTC(Y, 0, 1)); d.setUTCDate(d.getUTCDate() + n); return d; };
  const fmtDate = d => d.toLocaleDateString("cs-CZ", { day: "numeric", month: "long", timeZone: "UTC" });

  function render(e) {
    const g = Math.max(0, +$("td-gross").value || 0);
    const kids = +$("td-kids").value;
    const spend = +$("td-spend").value / 100, free = +$("td-free").value / 100, low = +$("td-low").value / 100;
    const litres = Math.max(0, +$("td-fuel").value || 0);
    $("td-spend-v").textContent = $("td-spend").value + " %";
    $("td-free-v").textContent = $("td-free").value + " %";
    $("td-low-v").textContent = $("td-low").value + " %";
    if (!g) { out.innerHTML = '<p class="muted">Zadej hrubou mzdu a uvidíš svůj den.</p>'; return; }
    const r = calc(g, kids, spend, free, low, litres);
    const share = Math.min(Math.max(r.share, 0), 1);
    const days = Math.round(share * 365);
    const free1 = dateOf(days);                       // the first day that's yours
    const pos = r.parts.filter(p => p[1] > 0);
    out.innerHTML = `
      <div class="td-day"><span class="td-k">Tvůj den daňové svobody v roce ${Y}</span><b class="td-date">${days >= 365 ? "nikdy" : fmtDate(free1)}</b>
        <span class="td-sub">Do té doby jde <b>${days} ${days === 1 ? "den" : days < 5 && days > 1 ? "dny" : "dní"}</b> tvé roční práce státu.</span></div>
      <div class="td-cal" aria-hidden="true">${Array.from({ length: 12 }, (_, m) => { const a = Date.UTC(Y, m, 1), b = Date.UTC(Y, m + 1, 1), d0 = Date.UTC(Y, 0, 1); const s = (a - d0) / 864e5, e = (b - d0) / 864e5; const f = Math.min(Math.max((days - s) / (e - s), 0), 1); return `<span><i style="--f:${f}"></i><em>${["led","úno","bře","dub","kvě","čvn","čvc","srp","zář","říj","lis","pro"][m]}</em></span>`; }).join("")}</div>
      <div class="td-bar" role="img" aria-label="Ze každých 100 Kč, které tvoje práce stojí, jde ${(share * 100).toFixed(0)} Kč státu">${pos.map(p => `<i class="${p[2]}" style="flex:${p[1]}" title="${p[0]}: ${kc(p[1])} za rok"></i>`).join("")}<i class="keep" style="flex:${Math.max(r.kept, 0)}" title="Tvoje: ${kc(r.kept)} za rok"></i></div>
      <p class="td-big">Ze každých <b>100 Kč</b>, které tvoje práce stojí, jde <b>${(share * 100).toFixed(0)} Kč</b> státu.</p>
      <dl class="td-sum">
        <div><dt>Zaměstnavatele stojíš</dt><dd>${kc(r.cost / 12)} měsíčně</dd></div>
        <div><dt>Přijde ti na účet</dt><dd>${kc(r.net / 12)} měsíčně</dd></div>
        <div><dt>Stát dostane celkem</dt><dd>${kc(r.state / 12)} měsíčně</dd></div>
      </dl>
      <table class="td-tab"><caption class="sr-only">Kam to jde, za rok</caption><tbody>
        ${r.parts.filter(p => p[1] !== 0).map(p => `<tr><th scope="row"><i class="${p[2]}"></i>${p[0]}</th><td>${kc(p[1])}</td><td>${pct(p[1] / r.cost)}</td></tr>`).join("")}
        <tr class="td-tot"><th scope="row">Celkem za rok</th><td>${kc(r.state)}</td><td>${pct(r.share)}</td></tr>
      </tbody></table>`;
    if (e && window.qrAch) qrAch.unlock("taxday");   // only once you've typed something
  }

  root.addEventListener("input", render);
  root.addEventListener("change", render);
  root.querySelector(".seg[data-fuelseg]").addEventListener("click", e => {
    const b = e.target.closest("button[data-fuel]"); if (!b) return;
    fuelKind = b.dataset.fuel;
    root.querySelectorAll("[data-fuel]").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
    render(e);
  });
  const yseg = root.querySelector(".seg[data-yearseg]");
  const paintYear = () => { yseg.querySelectorAll("[data-y]").forEach(x => x.setAttribute("aria-pressed", String(+x.dataset.y === Y))); document.querySelectorAll("[data-td-year]").forEach(x => x.textContent = Y); };
  yseg.addEventListener("click", e => { const b = e.target.closest("button[data-y]"); if (!b) return; setYear(+b.dataset.y); paintYear(); render(e); });
  paintYear();
  // the numbers on the page come from here, so they can't drift apart
  render();
  window.qrTaxDay = (y, ...a) => { const was = Y; setYear(y); const r = calc(...a); setYear(was); return r; };   // for the check script
})();
