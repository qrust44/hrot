/* Halving calculator: how far the next Bitcoin halving is and how the new supply shrinks, straight from the rules.
   The block height is estimated from the clock (a block every 10 minutes on average since block 840,000).
   Only if the visitor asks does it fetch the real height from mempool.space. Nothing else leaves the browser. */
(function () {
  const root = document.getElementById("hv"); if (!root) return;
  const $ = id => document.getElementById(id);
  const ERA = 210000, SAT = 1e8;
  const ANCHOR = { h: 840000, t: Date.UTC(2024, 3, 20, 0, 9, 27) };   // the fourth halving, 20 April 2024 00:09:27 UTC
  const PAST = ["3 Jan 2009", "28 Nov 2012", "9 Jul 2016", "11 May 2020", "20 Apr 2024"];
  // the reward in satoshis, as Bitcoin Core counts it: 50 BTC shifted right once per era (GetBlockSubsidy)
  const reward = era => era >= 64 ? 0 : Math.floor(50 * SAT / Math.pow(2, era));
  const minedBy = h => { let s = 0; for (let e = 0; e * ERA < h; e++) s += Math.min(ERA, h - e * ERA) * reward(e); return s; };
  const TOTAL = minedBy(64 * ERA);
  const btc = s => (s / SAT).toLocaleString("en-GB", { maximumFractionDigits: 8 });
  const fmt = n => Math.round(n).toLocaleString("en-GB");
  let height = null, live = false;

  const guess = () => ANCHOR.h + Math.floor((Date.now() - ANCHOR.t) / 6e5);

  function render() {
    const h = height ?? guess(), era = Math.floor(h / ERA), next = (era + 1) * ERA, left = next - h;
    const when = new Date(Date.now() + left * 6e5);
    const mined = minedBy(h);
    const d = Math.floor(left * 10 / 1440);
    $("hv-out").innerHTML = `
      <div class="inf-res">
        <p class="inf-k">The next halving, at block ${fmt(next)}</p>
        <b class="inf-big">${live ? "" : "about "}${fmt(d)} days</b>
        <p class="inf-sub">${fmt(left)} blocks to go, so around <b>${when.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</b>. Blocks come every 10 minutes on average, but rarely exactly, so the date moves by days or weeks.</p>
      </div>
      <dl class="inf-sum">
        <div><dt>Block height ${live ? "now" : "(estimated)"}</dt><dd>${fmt(h)}</dd></div>
        <div><dt>New coins per block</dt><dd>${btc(reward(era))} → ${btc(reward(era + 1))} BTC</dd></div>
        <div><dt>New coins a day</dt><dd>about ${fmt(reward(era) * 144 / SAT)} BTC</dd></div>
        <div><dt>Mined so far</dt><dd>${(mined / TOTAL * 100).toFixed(2)} %</dd></div>
      </dl>
      <div class="hv-bar" role="img" aria-label="${(mined / TOTAL * 100).toFixed(1)} percent of all bitcoin mined"><i style="width:${mined / TOTAL * 100}%"></i></div>
      <p class="muted">${btc(mined)} of ${btc(TOTAL)} BTC. The rest comes slower and slower until around 2140.</p>`;
    const rows = [];
    for (let e = 0; e < 10; e++) {
      const end = minedBy((e + 1) * ERA);
      rows.push(`<tr${e === era ? ' class="now"' : ""}><td>${e + 1}</td><td>${fmt(e * ERA)}–${fmt((e + 1) * ERA - 1)}</td><td>${PAST[e] || (e === era + 1 ? "next" : "later")}</td><td>${btc(reward(e))}</td><td>${(end / TOTAL * 100).toFixed(2)} %</td></tr>`);
    }
    $("hv-tab").innerHTML = rows.join("");
  }

  $("hv-live").addEventListener("click", async e => {
    const b = e.currentTarget; b.disabled = true; b.textContent = "Asking mempool.space…";
    try {
      const r = await fetch("https://mempool.space/api/blocks/tip/height", { referrerPolicy: "no-referrer", credentials: "omit" });
      const n = parseInt(await r.text(), 10);
      if (!r.ok || !(n > ANCHOR.h)) throw 0;
      height = n; live = true; b.textContent = "Exact height from mempool.space";
      if (window.qrAch) qrAch.unlock("halving");
    } catch (err) { b.disabled = false; b.textContent = "Couldn't reach mempool.space. Try again"; }
    render();
  });
  render();
  setInterval(() => { if (!live) render(); }, 60000);
  if (window.qrAch) setTimeout(() => qrAch.unlock("halving"), 8000);   // for staying a while with the numbers
  window.qrHalvingRules = { reward, minedBy, TOTAL };   // for the check script
})();
