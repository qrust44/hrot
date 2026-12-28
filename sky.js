/* The site map as a night sky (sky.html). Every page is a star, every section a constellation around its main page.
   Pages you've opened (achievements.js keeps their names in qr:pages, in this browser only) shine in the section's colour. */
(function () {
  const box = document.getElementById("sky"), D = window.QR_SKY; if (!box || !D) return;
  let seen = []; try { seen = JSON.parse(localStorage.getItem("qr:pages") || "[]"); } catch (e) {}
  const SEC = {   // name, colour, where the constellation sits on a 1000 × 640 sky, and how wide it spreads
    home: ["Home", "242,204,92", 520, 300, 0], da: ["Digital Autonomy", "79,220,123", 200, 180, 125], web: ["Development", "92,196,230", 520, 95, 55],
    btc: ["Bitcoin & Monero", "247,147,26", 820, 185, 110], res: ["Research & Writing", "237,162,98", 830, 470, 85], lab: ["Lab", "230,122,169", 545, 490, 125],
    con: ["Contact", "183,158,240", 120, 500, 45], site: ["This site", "169,187,160", 290, 410, 70],
  };
  const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };
  const NS = "http://www.w3.org/2000/svg", el = (n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; };
  const svg = el("svg", { viewBox: "0 0 1000 640", class: "sky-svg", role: "group", "aria-label": "The site as a night sky" });
  // dust: faint stars that aren't pages
  let q = 7; const rnd = () => (q = (Math.imul(q, 1103515245) + 12345) >>> 0) / 4294967296;
  for (let i = 0; i < 260; i++) svg.appendChild(el("rect", { x: Math.floor(rnd() * 1000), y: Math.floor(rnd() * 640), width: 2, height: 2, class: "sky-dust", opacity: (.12 + rnd() * .35).toFixed(2) }));
  const names = Object.keys(D.pages), stars = {}, total = names.length;
  let lit = 0;
  for (const s of Object.keys(SEC)) {
    const [label, rgb, cx, cy, R] = SEC[s], hub = D.hub[s], list = names.filter(n => D.pages[n].s === s).sort((a, b) => (a === hub ? -1 : b === hub ? 1 : hash(a) - hash(b)));
    list.forEach((n, i) => { const a = i * 2.39996 + hash(n) * .8, r = i ? R * Math.sqrt((i + .3) / list.length) : 0; stars[n] = { x: Math.round(cx + Math.cos(a) * r), y: Math.round(cy + Math.sin(a) * r * .8), s, hub: n === hub, rgb }; });
    // the lines: the shortest tree that joins the stars of one section (Prim), so each section draws its own figure
    const left = list.slice(1), done = list.slice(0, 1), g = el("g", { class: "sky-lines" });
    while (left.length) { let best = null; for (const a of done) for (const b of left) { const d = Math.hypot(stars[a].x - stars[b].x, stars[a].y - stars[b].y); if (!best || d < best[2]) best = [a, b, d]; }
      const [a, b] = best, on = seen.includes(a) && seen.includes(b); g.appendChild(el("line", { x1: stars[a].x, y1: stars[a].y, x2: stars[b].x, y2: stars[b].y, class: on ? "on" : "", style: `--c:${rgb}` }));
      done.push(b); left.splice(left.indexOf(b), 1); }
    svg.appendChild(g);
    const t = el("text", { x: cx, y: Math.min(630, cy + R * .8 + (R ? 34 : 30)), class: "sky-sec", style: `--c:${rgb}`, "text-anchor": "middle", "aria-hidden": "true" }); t.textContent = label; svg.appendChild(t);
  }
  for (const n of names) {
    const st = stars[n], p = D.pages[n], on = seen.includes(n), href = (n === "index" ? "index" : n) + ".html"; if (on) lit++;
    const a = el("a", { href, class: "sky-star" + (on ? " on" : "") + (st.hub ? " hub" : ""), style: `--c:${st.rgb};--d:${(hash(n) * 4).toFixed(2)}s`, "aria-label": `${p.t}${on ? "" : " (not opened yet)"}` });
    if (p.cs) a.setAttribute("hreflang", "cs");
    const k = st.hub ? 3 : 2, x = st.x, y = st.y;
    a.appendChild(el("circle", { cx: x, cy: y, r: 13, class: "sky-hit" }));
    if (on) { a.appendChild(el("rect", { x: x - k * 2.5, y: y - k / 2, width: k * 5, height: k, class: "sky-ray" })); a.appendChild(el("rect", { x: x - k / 2, y: y - k * 2.5, width: k, height: k * 5, class: "sky-ray" })); }
    a.appendChild(el("rect", { x: x - k, y: y - k, width: k * 2, height: k * 2, class: "sky-core" }));
    const lab = el("text", { x, y: y - 14, class: "sky-name", "text-anchor": x > 900 ? "end" : x < 100 ? "start" : "middle" }); lab.textContent = p.t; a.appendChild(lab);
    svg.appendChild(a);
  }
  box.appendChild(svg);
  const c = document.getElementById("sky-count"); if (c) c.textContent = lit === total ? `You've opened all ${total} pages. The whole sky is lit.` : `You've opened ${lit} of ${total} pages.`;
  // the same, as a plain list
  const ul = document.getElementById("sky-list");
  if (ul) for (const s of Object.keys(SEC)) { const list = names.filter(n => D.pages[n].s === s).sort((a, b) => D.pages[a].t.localeCompare(D.pages[b].t)); if (!list.length) continue;
    const li = document.createElement("li"), h = document.createElement("b"); h.textContent = SEC[s][0]; li.appendChild(h); const u = document.createElement("ul");
    for (const n of list) { const i = document.createElement("li"), a = document.createElement("a"); a.href = n + ".html"; a.textContent = D.pages[n].t; if (D.pages[n].cs) { a.lang = "cs"; a.hreflang = "cs"; } i.appendChild(a);
      if (seen.includes(n)) { const m = document.createElement("span"); m.className = "sky-seen"; m.textContent = " ✓"; m.title = "Opened"; i.appendChild(m); } u.appendChild(i); }
    li.appendChild(u); ul.appendChild(li); }
})();
