/* Projects: every card asks its project's own site for version.json (version, state, date) and fills itself in.
   What's written in the page is the last known state, shown if a site can't be reached.
   hrot.org itself takes SITE_VER from symbol.js, the same version that's in every footer, and is always live. */
(function () {
  const box = document.querySelector(".pjs"); if (!box) return;
  const STATES = { live: "Live", "in-store": "In the stores", "store-pending": "On its way to the stores", prep: "In preparation", "in-development": "In development", "pre-alpha": "Pre-alpha" };
  const CLS = { live: "live", "in-store": "store", "store-pending": "pending", prep: "prep", "in-development": "prep", "pre-alpha": "prep" };
  const date = s => { const d = new Date(s + "T12:00:00"); return isNaN(d) ? s : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }); };
  function fill(card, v, state, upd, note) {
    card.querySelector(".pj-v").textContent = v || "?";
    const st = card.querySelector(".pj-st");
    st.querySelector("span").textContent = STATES[state] || state;
    st.querySelector(".pdot").className = "pdot " + (CLS[state] || "");
    card.querySelector(".pj-upd").textContent = upd ? date(upd) : "?";
    card.classList.toggle("pj-old", !!note);
    let n = card.querySelector(".pj-note");
    if (note) { if (!n) { n = document.createElement("p"); n.className = "pj-note muted"; card.querySelector(".pj-facts").after(n); } n.textContent = note; }
    else if (n) n.remove();
  }
  const site = box.querySelector('[data-p="site"]');
  if (site) {
    const sv = window.SITE_VER || "";
    fill(site, window.SITE_REL || sv, (window.SITE_STATE || "Live").toLowerCase() === "live" ? "live" : window.SITE_STATE, sv.replace(/\./g, "-"));
  }
  const cards = [...box.querySelectorAll(".pj[data-src]")];
  cards.forEach(c => fill(c, c.dataset.v, c.dataset.state, c.dataset.upd));
  let ok = 0, bad = [];
  Promise.all(cards.map(c => {
    const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 8000);
    return fetch(c.dataset.src, { cache: "no-cache", signal: ctl.signal })
      .then(r => r.ok ? r.json() : Promise.reject(r.status))
      .then(j => { fill(c, j.version, j.state, j.updated); ok++; })
      .catch(() => { bad.push(c.dataset.p); fill(c, c.dataset.v, c.dataset.state, c.dataset.upd, "Couldn't reach its site just now, so this is the last state I know."); })
      .finally(() => clearTimeout(tm));
  })).then(() => {
    const p = document.querySelector(".pj-check"); if (!p) return;
    const t = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
    p.textContent = bad.length ? `Checked at ${t}. ${ok} of ${cards.length} answered; the rest show the last state I know.` : `Checked at ${t}, straight from each project's site.`;
  });
})();
