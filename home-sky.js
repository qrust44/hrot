/* The home page sky: each section a constellation; scroll or tap to open one, and again to look inside a part.
   Data from home-sky-data.js (tools/sky/make.py). Pages you have opened (qr:pages) shine. */
"use strict";
const T = window.QR_HOME;
/* the little pixel pictures the site shows next to chapter headings (from nav.js) */
const SPR = window.QR_SPR, MAP = window.QR_MAP;
const SEC = {   // in order of importance: name, colour (the site's section colours)
  da: ["Digital Autonomy", "79,220,123"], btc: ["Bitcoin & Monero", "247,147,26"], res: ["Research & Writing", "237,162,98"],
  web: ["Development", "92,196,230"], lab: ["Lab", "230,122,169"], con: ["Contact", "183,158,240"], site: ["This site", "169,187,160"],
};
const href = h => h.includes("#") ? h.replace("#", ".html#") : h + ".html";
const pageOf = h => h.split("#")[0];
/* people look left first (top, then bottom), then the middle, then top right, and least of all bottom right */
const WIDE = { W: 1600, H: 980, at: { da: [255, 280, 125], btc: [255, 770, 118], web: [800, 150, 80], res: [800, 860, 72], lab: [1345, 280, 118], con: [1455, 540, 58], site: [1345, 800, 72] } };
const TALL = { W: 900, H: 2000, at: {} };
const TALL0 = { W: 900, H: 2000, at: { da: [235, 330, 130], lab: [665, 330, 125], web: [450, 655, 78], btc: [245, 1480, 120], res: [665, 1470, 85], con: [245, 1810, 62], site: [665, 1810, 72] } };
const LV = { 1: { z: 3.6, md: 0, ch: 9, fs: 13 }, 2: { z: 2.7, md: 30, ch: 10.6, fs: 12.5 }, 3: { z: 2.1, md: 20, ch: 8.4, fs: 13 }, 4: { z: 1.6, md: 15, ch: 7.4, fs: 11.5 } };
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
let seen = []; try { seen = JSON.parse(localStorage.getItem("qr:pages") || "[]"); } catch (e) {}
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };
const NS = "http://www.w3.org/2000/svg", el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
const $ = id => document.getElementById(id), sky = $("sky"), dust = $("dust"), B = document.body, center = $("center"), tip = $("tip");
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
let L, full, cam, goal, built = [], dustEls = [], N = {};

/* ---------- the sky: from afar each section is a constellation: its main page and chapters joined by lines,
   with the pages around them as fainter stars; up close it opens into a table of contents ---------- */
function layoutTree(s) {
  const [cx, cy, R] = L.at[s], root = T[s], P = {}, list = [];
  const add = (node, lv, parent, x, y) => { const key = s + ":" + list.length; N[key] = { t: node.t, h: node.h, id: node.id, d: node.d || "", deep: !!node.deep, lv: Math.min(lv, 4), p: parent, s }; list.push(key); P[key] = [x, y]; return key; };
  let q = Math.floor(hash(s + "sky") * 1e9) || 7; const rnd = () => (q = (Math.imul(q, 1103515245) + 12345) >>> 0) / 4294967296;
  const hub = add(root, 1, null, cx, cy), n2 = root.k.length, a0 = rnd() * 6.283, ry = L === TALL ? .92 : .8;
  const walk = (node, lv, parent, px, py, spread) => node.k.forEach((ch, i) => { let x, y;
    if (lv === 2) { const a = a0 + i * 6.283 / n2 + (rnd() - .5) * .7, r = R * (.42 + rnd() * .5); x = cx + Math.cos(a) * r; y = cy + Math.sin(a) * r * ry; }
    else { const a = rnd() * 6.283, r = spread * (.4 + rnd() * .6); x = px + Math.cos(a) * r; y = py + Math.sin(a) * r * ry; }
    walk(ch, lv + 1, add(ch, lv, parent, x, y), x, y, spread * .55); });
  walk(root, 2, hub, cx, cy, R * .36);
  const vis = list.filter(k => !N[k].deep && N[k].lv <= 3);   // keep the visible stars apart and inside the constellation
  for (let it = 0; it < 90; it++) for (const A of vis) { if (A === hub) continue;
    for (const Bk of vis) { if (A === Bk) continue; const md = N[A].lv === 3 && N[Bk].lv === 3 ? 13 : 24, dx = P[A][0] - P[Bk][0], dy = P[A][1] - P[Bk][1], d = Math.hypot(dx, dy) || .1;
      if (d < md) { P[A][0] += dx / d * (md - d) * .5; P[A][1] += dy / d * (md - d) * .5; } }
    const dx = P[A][0] - cx, dy = (P[A][1] - cy) / ry, d = Math.hypot(dx, dy); if (d > R * 1.08) { P[A][0] = cx + dx / d * R * 1.08; P[A][1] = cy + dy / d * R * 1.08 * ry; } }
  list.forEach(k => { if (N[k].deep || N[k].lv === 4) P[k] = [...P[N[k].p]]; P[k] = P[k].map(Math.round); });
  // the figure: main page and chapters joined in a line around it, with a short spur to one star of each chapter
  const chs = list.filter(k => N[k].lv === 2).sort((a, b) => Math.atan2(P[a][1] - cy, P[a][0] - cx) - Math.atan2(P[b][1] - cy, P[b][0] - cx));
  const fig = chs.length ? [[hub, chs[0]], ...chs.slice(1).map((k, i) => [chs[i], k])] : [];
  list.forEach(m => { if (N[m].lv === 3 && !N[m].deep) fig.push([N[m].p, m]); });
  return { list, P, hub, fig };
}
// on a phone the words and buttons in the middle take a different share of the height on every screen,
// so the constellations above and below are moved to clear them (and the line of help at the bottom)
function fitTall() {
  const c = document.getElementById("center"), h = document.getElementById("hint"); if (!c) return true;
  const k = full.h / innerHeight, u = py => full.y + py * k, half = c.offsetHeight / 2;
  const top = u(innerHeight / 2 - half), bot = u(innerHeight / 2 + half), floor = u(h && h.offsetHeight ? innerHeight - 14 - h.offsetHeight : innerHeight) - 20;
  const at = L.at = JSON.parse(JSON.stringify(TALL0.at)), lab = 70;   // lab: room for a name above a constellation
  at.web[1] = Math.min(at.web[1], top - at.web[2] - 40);
  const row2 = Math.max(at.btc[1], bot + lab + at.btc[2]), row3 = Math.max(at.con[1], row2 + at.btc[2] + lab + at.con[2] + 20);
  at.btc[1] = row2; at.res[1] = row2 + (TALL0.at.res[1] - TALL0.at.btc[1]);
  at.con[1] = at.site[1] = Math.min(row3, floor - at.site[2]);
  // fits when Development stays below the top row and the bottom row stays below Bitcoin and above the help line
  return at.web[1] - at.web[2] - lab >= at.da[1] + at.da[2] * .75 && at.con[1] - at.con[2] - lab >= row2 + at.btc[2] * .8 && at.con[1] + at.con[2] <= floor + 1;
}
function build() {
  L = innerWidth / innerHeight < .9 ? TALL : WIDE; const asp = innerWidth / innerHeight;
  // on a small phone everything is drawn a little smaller until the constellations clear the words in the middle
  for (const z of L === TALL ? [1, 1.12, 1.25, 1.4, 1.55] : [1]) {
    const W = L.W * z, H = L.H * z, ox = (L.W - W) / 2, oy = (L.H - H) / 2;
    full = asp > W / H ? { x: ox - (H * asp - W) / 2, y: oy, w: H * asp, h: H } : { x: ox, y: oy - (W / asp - H) / 2, w: W, h: W / asp };
    if (L !== TALL || fitTall()) break;
    if (z === 1.55) { full = asp > L.W / L.H ? { x: -(L.H * asp - L.W) / 2, y: 0, w: L.H * asp, h: L.H } : { x: 0, y: -(L.W / asp - L.H) / 2, w: L.W, h: L.W / asp }; fitTall(); }   // nothing fits: the usual size
  }
  cam = { ...full }; goal = { ...full };
  sky.innerHTML = ""; dust.innerHTML = ""; dust.dataset.vb = ""; built = []; dustEls = []; N = {};
  let q = 11; const rnd = () => (q = (Math.imul(q, 1103515245) + 12345) >>> 0) / 4294967296;
  for (let i = 0; i < 520; i++) { const x = full.x - full.w * .3 + rnd() * full.w * 1.6, y = full.y - full.h * .3 + rnd() * full.h * 1.6, sz = rnd() < .1 ? 3 : 2;
    dustEls.push([el("rect", { x: x | 0, y: y | 0, width: sz, height: sz }, dust), .1 + rnd() * .42, Math.hypot(x - L.W / 2, y - L.H / 2)]); }
  Object.keys(SEC).forEach((s, k) => {
    const [label, rgb] = SEC[s], [cx, cy, R] = L.at[s], { list, P, hub, fig } = layoutTree(s), lit = key => seen.includes(pageOf(N[key].h));
    const g = el("g", { class: "cons", tabindex: 0, role: "group", "aria-label": `${label}: press Enter to look closer`, "data-s": s, style: `--c:${rgb}` }, sky);
    el("ellipse", { cx, cy, rx: R + 55, ry: R * .85 + 55, class: "hit" }, g);
    const tl = el("g", { class: "lines tree" }, g), lg = el("g", { class: "lines" }, g), lines = [], tlines = [];
    list.slice(1).forEach(key => { const ln = el("line", { class: `l${N[key].lv}` + (lit(N[key].p) && lit(key) ? " on" : "") }, tl); tlines.push([ln, N[key].p, key]); });
    fig.forEach(([a, b]) => { const d = Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]);
      const ln = el("line", { x1: P[a][0], y1: P[a][1], x2: P[b][0], y2: P[b][1], class: (N[b].lv === 2 ? "l2" : "l3 faint") + (lit(a) && lit(b) ? " on" : "") }, lg);
      ln.style.strokeDasharray = d; ln.style.strokeDashoffset = d; lines.push([ln, d, a, b]); });
    const top = Math.min(...list.filter(n => N[n].lv <= 3).map(n => P[n][1])), ty = top - 30, tg = el("g", { class: "tg" }, g), t = el("text", { x: cx, y: ty, class: "title", "text-anchor": "middle" }, tg); t.textContent = label;
    const r1 = el("line", { class: "title-rule" }, tg), r2 = el("line", { class: "title-rule" }, tg);
    const stars = list.map(key => { const [x, y] = P[key], nd = N[key], on = lit(key), z = LV[nd.lv].z;
      const a = el("a", { href: href(nd.h), class: `star v${nd.lv}` + (on ? " on" : "") + (nd.deep ? " deep" : ""), tabindex: -1, "data-n": key, "data-s": s, "aria-label": (nd.lv === 1 ? label + ", main page" : nd.t) + (on ? "" : ", not opened yet"), transform: `translate(${x} ${y})`, style: `--c:${rgb};--d:${(hash(key) * 5).toFixed(2)}s` }, g);
      const w = el("g", { class: "w" }, a); a.w = w;
      el("circle", { r: [0, 20, 15, 12, 10][nd.lv], class: "hit" }, w); const gl = el("g", { class: "gl" }, w);
      if (nd.lv === 1) { el("circle", { r: z * 3.2, class: "ring" }, gl);
        [[-z * .4, -z * 2.6, z * .8, z * 5.2], [-z * 2.6, -z * .4, z * 5.2, z * .8]].forEach(([x, y, w, h]) => el("rect", { x, y, width: w, height: h, class: "hray" }, gl)); }
      else if (nd.lv === 2) { const m = MAP[nd.id] || ["star"], pg = el("g", { class: "pic" }, w);   // the chapter's picture, shown up close, on its own bit of night so lines don't run through it
        el("rect", { x: -1.5, y: -1.5, width: 11, height: 11, class: "pbg" }, pg);
        SPR[m[0]].forEach((row, y) => [...row].forEach((ch, x) => { if (ch === "#") el("rect", { x, y, width: 1, height: 1 }, pg); })); }
      if (nd.lv > 2) { el("rect", { x: -z * 2.6, y: -z / 2, width: z * 5.2, height: z, class: "ray" }, gl); el("rect", { x: -z / 2, y: -z * 2.6, width: z, height: z * 5.2, class: "ray" }, gl); }
      el("rect", { x: -z, y: -z, width: z * 2, height: z * 2, class: "core" }, gl);
      const lb = el("text", { class: "lab", x: 0, y: 0 }, w); lb.textContent = nd.lv === 1 ? label : short(nd.t);
      if (nd.d) { const ds = el("text", { class: "dsc", x: 0, y: 0 }, w); const dm = innerWidth < 700 ? 40 : 66; ds.textContent = nd.d.length > dm ? nd.d.slice(0, dm - 2).trimEnd() + "…" : nd.d; a.dsc = ds; }
      return a; });
    const kids = {}; list.forEach(n => { const pa = N[n].p; if (pa) (kids[pa] = kids[pa] || []).push(n); });
    const c = { s, g, lines, tlines, stars, title: tg, rules: [r1, r2], cx, cy, R, ty, k, list, hub, base: P, kids, cur: {}, dstack: [], t: -1, tw: 0 };
    stars.forEach(a => { if (kids[a.dataset.n] && N[a.dataset.n].lv > 1) a.classList.add("more"); });
    openLayout(c); built.push(c);
    g.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); focusOn(s); } });
  });
  measure(); render(true);
}
function measure() { const u = full.w / sky.clientWidth; built.forEach(c => { c.tw = c.title.querySelector("text").getComputedTextLength() / u; }); }   // the name's width in screen pixels, once

/* ---------- the camera: everything eases towards where it should be ---------- */
/* the sky's width on screen, read once and on resize: reading it every frame made the browser lay the page out again each time */
let skyW = 0; const SW = () => skyW || (skyW = sky.clientWidth || innerWidth); addEventListener("resize", () => { skyW = 0; });
const SV = (el, k, v) => { const m = el._sv || (el._sv = {}); if (m[k] !== v) { m[k] = v; el.style.setProperty(k, v); } };
const UNIT = () => cam.w / SW(); let pinned = null, sel = null, lastPT = "mouse", lastNear = null, lastU = 0, lastSS = 0;
function render(now) {
  if (now) cam = { ...goal };
  sky.setAttribute("viewBox", `${cam.x} ${cam.y} ${cam.w} ${cam.h}`);
  const k = full.w / cam.w, u = UNIT();
  // dust drifts a little slower than the stars, so the sky has depth
  const pk = 1 + (k - 1) * .35, dw = full.w / pk, dh = full.h / pk, fx = (cam.x + cam.w / 2 - full.x - full.w / 2) * .35, fy = (cam.y + cam.h / 2 - full.y - full.h / 2) * .35;
  // moved as a picture (the graphics card does that for free) instead of being drawn again every frame
  if (dust.dataset.vb !== "1") { dust.setAttribute("viewBox", `${full.x} ${full.y} ${full.w} ${full.h}`); dust.dataset.vb = "1"; }
  const vx = full.x + full.w / 2 + fx - dw / 2, vy = full.y + full.h / 2 + fy - dh / 2, sx = SW() / full.w;
  dust.style.transform = `translate(${(-pk * (vx - full.x) * sx).toFixed(1)}px, ${(-pk * (vy - full.y) * sx).toFixed(1)}px) scale(${pk.toFixed(4)})`;
  const ss = u * Math.pow(k, .45) * (innerWidth < 700 ? .72 : 1), settled = now || (Math.abs(goal.w - cam.w) < .06 && Math.abs(goal.x - cam.x) < .06);
  // the sizes of labels and stars change in small steps while moving (each change makes the browser re-lay every label), exactly at rest
  const lc = lastNear && !lastNear.dstack.length && lastNear.ls > 1 ? lastNear : null, ue = lc ? u * (1 + (lc.ls - 1) * smooth(0, 1, lc.tt || 0)) : u;
  if (settled || Math.abs(ue / lastU - 1) > .03) { SV(sky, "--u", ue.toFixed(5)); lastU = ue; }
  if (settled || Math.abs(ss / lastSS - 1) > .02) { SV(sky, "--ss", ss.toFixed(4)); lastSS = ss; } SV(sky, "--lo", smooth(1.3, 1.7, k).toFixed(2));
  const co = (1 - smooth(1.04, 1.22, k)) * (1 - Math.min(1, Math.max(0, ...built.map(c => c.tt || 0)) * 2)); SV(center, "--co", co.toFixed(2)); SV(center, "--cs", (1 + (k - 1) * .25).toFixed(3)); center.classList.toggle("off", co < .5);
  // close up: which constellation is in the middle
  // a constellation you tapped stays the open one, even when the edge of the sky keeps it from the very middle
  let near = built.find(c => c.dstack.length) || null; if (!near && pinned && k > 1.07) near = pinned; if (!near && k > 1.07) { const mx = cam.x + cam.w / 2, my = cam.y + cam.h / 2; const dd = c => Math.hypot(c.fit.mx - mx, c.fit.my - my); near = built.reduce((a, b) => dd(b) < dd(a) ? b : a); }
  const focusNow = near;
  if (focusNow !== lastNear) { sky.classList.toggle("focus", !!focusNow); built.forEach(c => { c.g.classList.toggle("near", c === focusNow); c.stars.forEach(a => a.setAttribute("tabindex", c === focusNow ? 0 : -1)); }); lastNear = focusNow; }
  SV(sky, "--l2", smooth(1.15, 1.45, k).toFixed(2));
  let busy = false;
  built.forEach(c => { if (c !== near) c.dstack = [];
    const want = c === near ? smooth(1.04, Math.max(1.1, Math.min(c.fitK, 2.2) * .96), k) : 0, cur = c.tt ?? 0, nx = now || reduce || Math.abs(want - cur) < .004 ? want : cur + (want - cur) * (1 - Math.pow(1 - .2, dtK));
    if (nx !== want) busy = true; c.tt = nx;
    const Dn = c.dstack[c.dstack.length - 1] || null;   // a constellation that is at rest and not changing is left alone
    if (now || !c._rest || c._t !== nx || c._D !== Dn) { const mv = place(c, nx, now); if (mv) busy = true; c._rest = !mv; c._t = nx; c._D = Dn; } SV(c.g, "--lo", smooth(.45, .9, nx).toFixed(2)); SV(c.g, "--l2", c === near ? Math.max(nx, smooth(1.15, 1.45, k)).toFixed(2) : (smooth(1.15, 1.45, k) * (1 - smooth(1.3, 1.6, k))).toFixed(2));
    // the name's real width, read from the drawing whenever the sky is at rest (its letter size follows the zoom)
    if (settled || c._bw == null) { let bw = 0; try { bw = c.title.querySelector("text").getBBox().width; } catch (x) {} c._bw = bw > 0 ? bw : c.tw * u; }
    const w = settled ? c._bw : c.tw * u, gap = 8 * u, rl = (innerWidth < 700 ? 12 : 24) * u;
    const rk = [c.cx - w / 2 - gap - rl, c.cx - w / 2 - gap, c.cx + w / 2 + gap, c.cx + w / 2 + gap + rl, (c.tyNow ?? c.ty) - 4 * u].map(v => v.toFixed(1)).join();
    if (c._rk !== rk) { c._rk = rk; const [a1, a2, b1, b2, ry] = rk.split(","); c.rules[0].setAttribute("x1", a1); c.rules[0].setAttribute("x2", a2); c.rules[1].setAttribute("x1", b1); c.rules[1].setAttribute("x2", b2);
      c.rules.forEach(r => { r.setAttribute("y1", ry); r.setAttribute("y2", ry); }); } });
  const bar = $("bar"); bar.classList.toggle("show", !!near); render.busy = busy; $("hint").classList.toggle("away", k > 1.08);
  if (!near) sel = null;
  if (near) { const D = near.dstack[near.dstack.length - 1], S = sel && N[sel] && near.stars.some(a => a.dataset.n === sel) ? sel : null, key = near.s + (D ? D.n : "") + "|" + (S || "");
    if (bar.dataset.k !== key) { bar.dataset.k = key; bar.style.setProperty("--c", SEC[near.s][1]); $("open").textContent = `Open ${S ? short(N[S].t) : D ? short(N[D.n].t) : SEC[near.s][0]} →`; $("open").href = href(S ? N[S].h : D ? N[D.n].h : T[near.s].h);
      $("whole").textContent = D ? `← ${near.dstack.length > 1 ? short(N[near.dstack[near.dstack.length - 2].n].t) : SEC[near.s][0]}` : "← The whole sky"; } }
}
function clampGoal() {
  const gx = goal.x + goal.w / 2, gy = goal.y + (goal.h || goal.w * full.h / full.w) / 2;   // a size limit keeps the same middle
  goal.w = Math.min(full.w, Math.max(full.w / 7, goal.w)); goal.h = goal.w * full.h / full.w; goal.x = gx - goal.w / 2; goal.y = gy - goal.h / 2;
  const m = goal.w * .5;   // up close, even a star at the very edge of the sky can come to the middle
  if (goal.w >= full.w - .5) { goal.x = full.x; goal.y = full.y; return; }
  goal.x = Math.min(full.x + full.w - goal.w + m, Math.max(full.x - m, goal.x)); goal.y = Math.min(full.y + full.h - goal.h + m, Math.max(full.y - m, goal.y));
}
let raf = 0;
/* easing by time, not by frames: on a slow computer the sky still arrives on time, in fewer, bigger steps,
   instead of crawling; and the last tiny bit of the way is skipped instead of drawn frame after frame */
let lastT = 0, dtK = 1;
function tick(t) { raf = 0; const now = t || performance.now(), dt = Math.min(64, lastT ? now - lastT : 16.7); lastT = now; dtK = dt / 16.7;
  const f = reduce ? 1 : 1 - Math.pow(1 - .17, dtK); let moving = false; const eps = Math.max(.05, cam.w * .0006);
  for (const k of ["x", "y", "w", "h"]) { const d = goal[k] - cam[k]; if (Math.abs(d) > eps) { cam[k] += d * f; moving = true; } else cam[k] = goal[k]; }
  render(); const on = moving || render.busy; if (sky._mv !== on) { sky._mv = on; sky.classList.toggle("moving", on); } if (on) raf = requestAnimationFrame(tick); }
const go = () => { clampGoal(); if (!raf) { lastT = 0; raf = requestAnimationFrame(tick); } };
/* the constellation under a point on the screen (its invisible area; the one whose middle is nearest when they overlap) */
function under(px, py) { let best = null, bd = Infinity;
  built.forEach(c => { const h = c.g.querySelector(":scope > .hit"); if (!h) return; const r = h.getBoundingClientRect();
    if (px < r.left || px > r.right || py < r.top || py > r.bottom) return;
    const d = Math.hypot(px - (r.left + r.width / 2), py - (r.top + r.height / 2)) / Math.max(1, r.width); if (d < bd) { bd = d; best = c; } });
  return best; }
function zoomAt(px, py, factor) {   // px, py: a point on the screen that stays where it is
  // zooming in opens the constellation under the pointer or the fingers, not the one that happens to be nearest the middle of the screen
  if (factor < 1 && (!lastNear || (lastNear.tt || 0) < .5)) { const t = under(px, py); if (t) pinned = t; else if (!lastNear) pinned = null; }
  const r = sky.getBoundingClientRect(), fx = (px - r.left) / r.width, fy = (py - r.top) / r.height, X = goal.x + fx * goal.w, Y = goal.y + fy * goal.h;
  goal.w *= factor; goal.h = goal.w * full.h / full.w; goal.x = X - fx * goal.w; goal.y = Y - fy * goal.h;
  const c = pinned || lastNear; if (c && !c.dstack.length && factor < 1 && goal.w < c.fit.w) { fitTo(c.fit); hideTip(); return; }
  go(); hideTip();
}
function zoomIn(f, px, py, factor) {   // zoom within an open constellation: down to 60 % of its view, its middle kept in sight
  const r = sky.getBoundingClientRect(), fx = (px - r.left) / r.width, fy = (py - r.top) / r.height, X = goal.x + fx * goal.w, Y = goal.y + fy * goal.h;
  const w = Math.max(f.w * .6, full.w / 4.5, Math.min(f.w, goal.w * factor)), h = w * full.h / full.w, fh = f.w * full.h / full.w;
  const sx = Math.max(0, (f.w - w) / 2), sy = Math.max(0, (fh - h) / 2), cx = Math.min(f.mx + sx, Math.max(f.mx - sx, X - fx * w + w / 2)), cy = Math.min(f.my + sy, Math.max(f.my - sy, Y - fy * h + h / 2));
  goal = { x: cx - w / 2, y: cy - h / 2, w, h }; go(); hideTip();
}
/* up close, the stars of a constellation step apart so every name has its own line: worked out once for the zoom it opens at */
/* up close, a constellation is laid out like a table of contents: main page on top, its chapters in columns,
   what is in each chapter under it (on a phone: one column, indented). Worked out in screen pixels, then fitted to the screen. */
const labW = n => { const v = LV[N[n].lv]; return (N[n].lv === 1 ? SEC[N[n].s][0].length * 1.16 : short(N[n].t).length) * v.ch + (N[n].lv === 2 ? 46 : 26); };
const short = t => t.length > 34 ? t.slice(0, 32).trimEnd() + "…" : t;
function openLayout(c) {
  const sw = sky.clientWidth, sh = sky.clientHeight, phone = sw < 700, X = {}, kids = n => (c.kids[n] || []).filter(m => !N[m].deep);
  const chapters = kids(c.hub), RH = { 2: 30, 3: 22, 4: 19 }, IN = { 3: 16, 4: 32 };
  const col = ch => { const rows = [[ch, 0, 0]]; let y = 0; kids(ch).forEach(k => { y += RH[3]; rows.push([k, IN[3], y]); kids(k).forEach(g => { y += RH[4]; rows.push([g, IN[4], y]); }); });
    return { rows, w: Math.max(...rows.map(([n, x]) => x + labW(n))) + 30, h: y + 8 }; };
  const cols = chapters.map(col);
  if (phone) { let y = 50; cols.forEach(cl => { cl.rows.forEach(([n, x, yy]) => X[n] = [x - sw * .36, y + yy]); y += cl.h + 18; }); X[c.hub] = [-sw * .36 - 14 + 14, 0]; }
  else {   // around the middle, like the constellation itself: chapters at loose angles, pushed apart until nothing overlaps
    Object.assign(X, ring(cols, labW(c.hub), c.s + "open"));
    X[c.hub] = [0, 0]; }
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; Object.keys(X).forEach(n => { const [x, y] = X[n]; x0 = Math.min(x0, x - 14); x1 = Math.max(x1, x + labW(n)); y0 = Math.min(y0, y - 16); y1 = Math.max(y1, y + 12); });
  // on a big screen a small constellation is drawn bigger, names and gaps alike, so it fills the view
  const ls = phone ? 1 : Math.max(1, Math.min(1.6, sw * .78 / (x1 - x0), (sh - 210) / (y1 - y0))); c.ls = ls;
  if (ls > 1) { Object.keys(X).forEach(n => { X[n] = [X[n][0] * ls, X[n][1] * ls]; }); x0 *= ls; x1 *= ls; y0 *= ls; y1 *= ls; }
  const u = full.w / sw, upx = Math.min(u / 1.12, Math.max((x1 - x0) / (sw * .92), (y1 - y0) / (sh - (phone ? 190 : 170))) * u);   // user units per pixel at this zoom
  const bw = (x1 - x0) * upx, bh = (y1 - y0) * upx;
  let ox = c.cx - (x0 + x1) / 2 * upx, oy = c.cy - (y0 + y1) / 2 * upx;
  const L0 = ox + x0 * upx, T0 = oy + y0 * upx;   // keep the whole thing on the sky
  ox += Math.min(full.x + full.w - (L0 + bw), Math.max(full.x - L0, 0)); oy += Math.min(full.y + full.h - (T0 + bh), Math.max(full.y - T0, 0));
  const P = {}; c.list.forEach(n => { if (X[n]) P[n] = [ox + X[n][0] * upx, oy + X[n][1] * upx]; }); c.list.forEach(n => { if (!P[n]) P[n] = P[N[n].p]; }); c.upx = upx;
  const w = upx * sw, vh = upx * (sh - (phone ? 150 : 120)), top = oy + y0 * upx;
  c.open = P; c.fit = { w, mx: ox + (x0 + x1) / 2 * upx, my: bh > vh ? top + vh / 2 + 10 * upx : oy + (y0 + y1) / 2 * upx + 10 * upx }; c.fitK = full.w / w;
}
function ring(cols, hw, seed) {   // boxes at loose angles around a middle label, pushed apart until nothing overlaps
  const X = {};
  let q = Math.floor(hash(seed) * 1e9) || 3; const rnd = () => (q = (Math.imul(q, 1103515245) + 12345) >>> 0) / 4294967296;
    const n = cols.length, a0 = -Math.PI / 2 + (rnd() - .5) * .8, Bx = [];
    // the tallest chapters go to the sides, where there is room; the short ones above and below
    const slots = cols.map((_, i) => a0 + (i + .5) * 2 * Math.PI / n + (rnd() - .5) * .9 / Math.max(1, n / 3)).sort((a, b) => Math.abs(Math.sin(a)) - Math.abs(Math.sin(b)));
    const byH = cols.map((cl, i) => i).sort((a, b) => cols[b].h - cols[a].h), ang = []; byH.forEach((ci, j) => ang[ci] = slots[j]);
    cols.forEach((cl, i) => { const a = ang[i], r = 110 + rnd() * 80 + Math.sqrt(cl.w * cl.h) * .3;
      Bx.push({ cl, x: Math.cos(a) * r * 1.25 - (Math.cos(a) < -.3 ? cl.w : Math.cos(a) > .3 ? 0 : cl.w / 2), y: Math.sin(a) * r * .7 - cl.h * (Math.sin(a) < -.3 ? 1 : Math.sin(a) > .3 ? 0 : .5) }); });
    const hub = { x: -22, y: -22, w: hw + 40, h: 44, fixed: 1 }, all = [hub, ...Bx.map(b => Object.assign(b, { w: b.cl.w + 24, h: b.cl.h + 40 }))];
    for (let it = 0; it < 400; it++) { let moved = false;
      for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const A = all[i], B = all[j];
        const ox = Math.min(A.x + A.w, B.x + B.w) - Math.max(A.x, B.x), oy = Math.min(A.y + A.h, B.y + B.h) - Math.max(A.y, B.y); if (ox <= 0 || oy <= 0) continue; moved = true;
        const dx = (B.x + B.w / 2) - (A.x + A.w / 2), dy = (B.y + B.h / 2) - (A.y + A.h / 2), ux = ox < oy * 1.6;
        const m = (ux ? ox : oy) / 2 + 1, sx = ux ? Math.sign(dx || 1) * m : 0, sy = ux ? 0 : Math.sign(dy || 1) * m;
        if (A.fixed) { B.x += sx * 2; B.y += sy * 2; } else { A.x -= sx; A.y -= sy; B.x += sx; B.y += sy; } }
      // and a gentle pull back towards the middle, so it stays a constellation and not a scatter
      all.forEach(b => { if (!b.fixed) { b.x -= (b.x + b.w / 2) * .025; b.y -= (b.y + b.h / 2) * .025; } });
      if (!moved && it > 60) break; }
    Bx.forEach(b => b.cl.rows.forEach(([nn, dx, yy]) => X[nn] = [b.x + 12 + dx, b.y + 20 + yy]));
  return X;
}
function deepLayout(c, n) {
  const sw0 = sky.clientWidth, sh0 = sky.clientHeight;
  // a chapter opens all the way, like the section did: its parts around it, each with everything in it
  if (N[n].lv === 2 && sw0 >= 700 && (c.kids[n] || []).some(k => (c.kids[k] || []).length)) {
    const cols = (c.kids[n] || []).map(k => { const rows = [[k, 0, 0]]; let y = 0; (c.kids[k] || []).forEach(g => { y += 21; rows.push([g, 16, y]); });
      return { rows, w: Math.max(...rows.map(([m, x]) => x + labW(m))) + 30, h: y + 8 }; });
    const X = ring(cols, labW(n), c.s + n); X[n] = [0, 0];
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; Object.keys(X).forEach(m => { const [x, y] = X[m]; x0 = Math.min(x0, x - 14); x1 = Math.max(x1, x + labW(m)); y0 = Math.min(y0, y - 16); y1 = Math.max(y1, y + 12); });
    const u = full.w / sw0, upx = Math.min(c.upx / 1.25, Math.max((x1 - x0) / (sw0 * .92), (y1 - y0) / (sh0 - 170)) * u), bw = (x1 - x0) * upx, bh = (y1 - y0) * upx;
    let ox = c.open[n][0] - (x0 + x1) / 2 * upx, oy = c.open[n][1] - (y0 + y1) / 2 * upx; const L0 = ox + x0 * upx, T0 = oy + y0 * upx;
    ox += Math.min(full.x + full.w - (L0 + bw), Math.max(full.x - L0, 0)); oy += Math.min(full.y + full.h - (T0 + bh), Math.max(full.y - T0, 0));
    const P = {}; Object.keys(X).forEach(m => { if (m !== n) P[m] = [ox + X[m][0] * upx, oy + X[m][1] * upx]; });
    const up = []; for (let a = N[n].p; a; a = N[a].p) up.push(a);
    return { n, P, at: [ox, oy], set: new Set(Object.keys(P)), up: new Set(up), ring: 1, fit: { w: upx * sw0, mx: ox + (x0 + x1) / 2 * upx, my: oy + (y0 + y1) / 2 * upx + 10 * upx } };
  }
  const sw = sky.clientWidth, sh = sky.clientHeight, rows = []; let y = 0;
  (c.kids[n] || []).forEach(k => { y += N[k].d ? 40 : 27; rows.push([k, 24, y]);
    if (!N[k].deep) (c.kids[k] || []).filter(g => !N[g].deep).forEach(g => { y += N[g].d ? 37 : 23; rows.push([g, 44, y]); }); });
  const upx = c.upx / 1.9, [nx, ny] = c.open[n], P = {};
  rows.forEach(([k, x, yy]) => P[k] = [nx + x * upx, ny + yy * upx]);
  const wpx = Math.max(labW(n), ...rows.map(([k, x]) => x + Math.max(labW(k), N[k].d ? Math.min(N[k].d.length, 66) * 6.4 + 24 : 0))), hpx = y + 34;
  const w = upx * sw, vh = upx * (sh - 170), mx = wpx > sw * .92 ? nx - 24 * upx + w / 2 : nx + (wpx / 2 - 14) * upx;
  const my = hpx * upx > vh ? ny - 34 * upx + vh / 2 : ny + (hpx / 2 - 16) * upx;
  const up = []; for (let a = N[n].p; a; a = N[a].p) up.push(a);
  return { n, P, set: new Set(rows.map(r => r[0])), up: new Set(up), fit: { w, mx, my: my + 12 * upx } };
}
function place(c, t, now) {   // where every star should be, and how bright; they ease there
  const D = c.dstack[c.dstack.length - 1]; let moving = false;
  c.stars.forEach(a => { const n = a.dataset.n, nd = N[n], b = c.base[n], o = c.open[n];
    let x = b[0] + (o[0] - b[0]) * t, y = b[1] + (o[1] - b[1]) * t, op = nd.deep ? 0 : nd.lv === 4 ? t : nd.lv === 3 ? .7 + .3 * t : 1;
    if (D) { if (D.set.has(n)) { [x, y] = D.P[n]; op = 1; } else if (n === D.n) { op = 1; if (D.at) [x, y] = D.at; } else op = D.up.has(n) ? .3 : (nd.deep ? 0 : .07); }
    const cu = c.cur[n] || (c.cur[n] = [x, y, op]), f = now || reduce ? 1 : 1 - Math.pow(1 - .24, dtK);
    for (const [i, v] of [[0, x], [1, y], [2, op]]) { const d = v - cu[i]; if (Math.abs(d) > (i === 2 ? .004 : .02)) { cu[i] += d * f; moving = true; } else cu[i] = v; }
    const tr = `translate(${cu[0].toFixed(1)} ${cu[1].toFixed(1)})`, op3 = cu[2].toFixed(3); if (a._tr !== tr) { a.setAttribute("transform", tr); a._tr = tr; } if (a._op !== op3) { a.w.style.opacity = op3; a._op = op3; const gn = cu[2] < .05; if (a._gn !== gn) { a._gn = gn; a.classList.toggle("gone", gn); } }
    if (a.dsc) { const sh = !!(D && !D.ring && D.set.has(n)); if (a.dsc._sh !== sh) { a.dsc._sh = sh; a.dsc.classList.toggle("show", sh); } } });
  // every write below re-styles the element, so only what really changed is written
  const lt = smooth(.3, 1, t);
  c.tlines.forEach(l => { const [ln, a, b] = l, p = c.cur[a], q = c.cur[b], o = (Math.min(p[2], q[2]) * lt).toFixed(2);
    const g = p[0].toFixed(1) + p[1].toFixed(1) + q[0].toFixed(1) + q[1].toFixed(1);
    if (l._g !== g) { l._g = g; ln.setAttribute("x1", p[0].toFixed(1)); ln.setAttribute("y1", p[1].toFixed(1)); ln.setAttribute("x2", q[0].toFixed(1)); ln.setAttribute("y2", q[1].toFixed(1)); }
    if (l._o !== o) { l._o = o; ln.style.opacity = o; } });
  const fo = (1 - smooth(0, .5, t)).toFixed(2); if (c._fo !== fo) { c._fo = fo; c.lines.forEach(([ln]) => ln.style.opacity = fo); c.title.style.opacity = fo; }
  return moving;
}
function deepen(c, n) { sel = null; const D = deepLayout(c, n); c.dstack.push(D); fitTo(D.fit); hideTip(); }
function shallower(c) { sel = null; c.dstack.pop(); const D = c.dstack[c.dstack.length - 1]; fitTo(D ? D.fit : c.fit); }
function fitTo(f) { const asp = full.w / full.h, w = f.w, h = w / asp; goal = { x: f.mx - w / 2, y: f.my - h / 2 + h * .04, w, h }; go(); }
function focusOn(s) {
  const c = built.find(b => b.s === s); c.dstack = []; pinned = c; sel = null; fitTo(c.fit); hideTip();
  setTimeout(() => { const a = c.stars[0]; if (document.activeElement === c.g) a.focus({ preventScroll: true }); }, 500);
}
function whole() { pinned = null; sel = null; built.forEach(c => c.dstack = []); goal = { ...full }; go(); }
function back() { const c = built.find(c => c.dstack.length); if (c) shallower(c); else whole(); }
$("whole").addEventListener("click", back);

/* ---------- mouse, wheel, fingers, keys ---------- */
let wheelLock = 0, wheelAcc = 0;
function pick(c, px, py, rad = 70) {   // the part of the open constellation nearest the pointer that has something inside
  const D = c.dstack[c.dstack.length - 1]; let best = null, bd = rad;
  c.stars.forEach(a => { const n = a.dataset.n; if (!a.classList.contains("more") || (D && !D.set.has(n)) || (D && D.n === n) || c.cur[n][2] < .5) return;
    const r = a.querySelector(".core").getBoundingClientRect(), lr = a.querySelector(".lab").getBoundingClientRect();
    const dd = px >= r.left - 6 && px <= lr.right + 6 && Math.abs(py - (r.top + r.height / 2)) < 12 ? 0 : Math.hypot(px - r.left, py - r.top); if (dd < bd) { bd = dd; best = n; } });
  return best;
}
sky.addEventListener("wheel", e => { e.preventDefault(); if (B.classList.contains("intro")) return finish();
  const d = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1), c = lastNear;
  if (c && c.tt > .85) { if (performance.now() < wheelLock) return;
    // inside a constellation the wheel first makes it bigger, towards its own middle (never off into empty sky);
    // only at the closest view, with the pointer right on a star and a bit more scrolling, does that star open
    const D = c.dstack[c.dstack.length - 1], f = D ? D.fit : c.fit, z = Math.exp(Math.max(-100, Math.min(100, d)) * .0011);
    if (d < 0) { if (goal.w <= Math.max(f.w * .6, full.w / 7) + .5) { const n = pick(c, e.clientX, e.clientY, 26); if (n) { wheelAcc += -d; if (wheelAcc > 180) { wheelAcc = 0; deepen(c, n); wheelLock = performance.now() + 650; } } return; }
      wheelAcc = 0; zoomIn(f, e.clientX, e.clientY, z); return; }
    wheelAcc = 0; if (goal.w < f.w * .98) { zoomIn(f, e.clientX, e.clientY, z); return; }
    if (D) { shallower(c); wheelLock = performance.now() + 550; return; } } zoomAt(e.clientX, e.clientY, Math.exp(Math.max(-100, Math.min(100, d)) * .0011));
  // zooming in over a constellation also draws it gently towards the middle
  const cg = pinned ? pinned.g : e.target.closest && e.target.closest(".cons"); if (cg && d < 0 && (!lastNear || lastNear === pinned)) { const b = built.find(x => x.s === cg.dataset.s), m = Math.min(.3, -d / 400); goal.x += (b.cx - (goal.x + goal.w / 2)) * m; goal.y += (b.cy - (goal.y + goal.h / 2)) * m; go(); } }, { passive: false });
const ptr = new Map(); let dragged = false, pinch = null, last = null;
sky.addEventListener("pointerdown", e => { lastPT = e.pointerType || "mouse"; ptr.set(e.pointerId, [e.clientX, e.clientY]); dragged = false; last = [e.clientX, e.clientY];
  if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) }; } });
sky.addEventListener("pointermove", e => {
  if (!ptr.has(e.pointerId)) { if (e.pointerType === "mouse") hover(e); return; }
  ptr.set(e.pointerId, [e.clientX, e.clientY]);
  if (ptr.size === 2 && pinch) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); const r = pinch.d / d; zoomAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, r); pinch.d = d; dragged = true;
    if (pinned && r < 1 && (!lastNear || lastNear === pinned) && (pinned.tt || 0) < .85) { const m = Math.min(.2, (1 - r) * 2); goal.x += (pinned.cx - (goal.x + goal.w / 2)) * m; goal.y += (pinned.cy - (goal.y + goal.h / 2)) * m; go(); }
    return; }
  const dx = e.clientX - last[0], dy = e.clientY - last[1]; if (!dragged && Math.hypot(e.clientX - last[0], e.clientY - last[1]) < 5) return;
  if (!dragged) { dragged = true; pinned = lastNear && (lastNear.tt || 0) > .5 ? lastNear : null; sky.setPointerCapture(e.pointerId); sky.classList.add("drag"); }
  if (goal.w < full.w - .5) { const s = goal.w / SW(); if (!pinned) goal.x -= dx * s; goal.y -= dy * s; keepOn(); go(); } last = [e.clientX, e.clientY]; hideTip(); });   // an open constellation only scrolls up and down, like a page
/* scrolling an open constellation (a finger reading down a long list) stays on it: from its first line at the middle of the screen down to its last */
function keepOn() { const c = pinned; if (!c) return; let y0 = Infinity, y1 = -Infinity;
  Object.values(c.cur).forEach(([x, y, o]) => { if (o < .3) return; y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
  if (!isFinite(y0)) return; const D = c.dstack[c.dstack.length - 1], f = D ? D.fit : c.fit, my = goal.y + goal.h / 2;
  const lo = Math.min(f.my, y0), hi = Math.max(f.my, y1); goal.y += Math.min(hi, Math.max(lo, my)) - my; }
const up = e => { ptr.delete(e.pointerId); if (ptr.size < 2) pinch = null; sky.classList.remove("drag"); };
sky.addEventListener("pointerup", up); sky.addEventListener("pointercancel", up);
sky.addEventListener("click", e => {
  if (dragged) { e.preventDefault(); return; }
  const k = full.w / cam.w, star = e.target.closest(".star");
  // the invisible areas around the constellations overlap on a narrow screen, so a tap goes to the one whose middle is nearest
  let cons = e.target.closest(".cons");
  if (cons && !star) { let bd = Infinity; sky.querySelectorAll(".cons > .hit").forEach(h => { const r = h.getBoundingClientRect(), d = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)) / Math.max(1, r.width);
    if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom && d < bd) { bd = d; cons = h.parentNode; } }); }
  // the whole sky on a touch screen: a tap on a star only brings its constellation closer, it never opens a page yet
  const finger = (e.pointerType || lastPT) !== "mouse" || matchMedia("(pointer: coarse)").matches;
  if (star && goal.w >= full.w - .5 && finger) { e.preventDefault(); focusOn(star.dataset.s); return; }
  if (star && finger && lastNear && (lastNear.tt || 0) > .5 && lastNear.s !== star.dataset.s) { e.preventDefault(); return; }   // a faint star of another constellation behind the open one: nothing
  if (star && finger && (!lastNear || lastNear.s !== star.dataset.s || lastNear.tt < .85)) { e.preventDefault(); focusOn(star.dataset.s); return; }   // a finger on a far star: come closer first
  // a finger in the open constellation never opens a page by itself: a star with more inside opens up (only bigger),
  // any other star is picked: its name shows and the bar at the bottom says "Open …"; a second tap on the same star opens it
  if (star && finger) { const n = star.dataset.n, c = lastNear, D = c.dstack[c.dstack.length - 1];
    if (sel === n) return;
    e.preventDefault();
    if (star.classList.contains("more") && N[n].lv > 1 && !(D && D.n === n)) { deepen(c, n); return; }
    sel = n; showTip(star, true); go(); return; }
  // looking closer, a click or tap on a star opens its page (the link does it); going deeper is for the wheel
  // looking closer and a tap on empty sky (not on a star or its name): one step back, like "← The whole sky"
  if (!star && goal.w < full.w - .5 && finger && lastNear && (lastNear.tt || 0) > .5) return;
  if (!star && goal.w < full.w - .5) { if (cons && lastNear && cons.dataset.s !== lastNear.s && lastNear.tt > .85) focusOn(cons.dataset.s); else back(); return; }
  if (!star && cons) focusOn(cons.dataset.s);
});
sky.addEventListener("dblclick", e => { e.preventDefault(); zoomAt(e.clientX, e.clientY, .5); });
function hover(e) { const a = e.target.closest(".star"); if (a && (full.w / cam.w < 1.55 || a.classList.contains("more") && !a.classList.contains("gone"))) showTip(a); else hideTip(); }
function showTip(a, picked) { const r = a.querySelector(".core").getBoundingClientRect(), s = a.dataset.s;
  tip.style.setProperty("--c", SEC[s][1]); tip.innerHTML = ""; const sm = document.createElement("small"); sm.textContent = SEC[s][0]; const nd = N[a.dataset.n]; if (nd.lv > 2) sm.textContent += " · " + N[nd.p].t; tip.append(sm, nd.lv === 1 ? "Main page" : nd.t);
  tip.classList.toggle("pick", !!picked);
  if (picked) { const h = document.createElement("small"); h.className = "more"; h.textContent = "Tap here or the star again to open"; tip.append(h); }
  else if (a.classList.contains("more") && full.w / cam.w > 1.15) { const h = document.createElement("small"); h.className = "more"; h.textContent = "Click or scroll to look inside"; tip.append(h); }
  tip.style.left = Math.min(innerWidth - 90, Math.max(90, r.left + r.width / 2)) + "px"; tip.style.top = (r.top) + "px"; tip.classList.add("show"); }
function hideTip() { tip.classList.remove("show", "pick"); }
{ let td = null; const openSel = () => { if (sel && N[sel] && tip.classList.contains("pick")) location.href = href(N[sel].h); };   // (a touch page swallows the click, so the lifted finger counts)
  tip.addEventListener("pointerdown", e => { td = [e.clientX, e.clientY]; });
  tip.addEventListener("pointerup", e => { if (td && Math.hypot(e.clientX - td[0], e.clientY - td[1]) < 10) openSel(); td = null; });
  tip.addEventListener("click", openSel); }
sky.addEventListener("pointerleave", hideTip);
sky.addEventListener("focusin", e => { const a = e.target.closest(".star"); if (a) { showTip(a); const c = built.find(b => b.s === a.dataset.s); if (full.w / cam.w < 1.5) focusOn(c.s); } });
sky.addEventListener("focusout", hideTip);
addEventListener("keydown", e => {
  if (B.classList.contains("intro")) { if (e.key !== "Tab") finish(); return; }
  if (e.key === "Escape") back();
  if (e.key === "+" || e.key === "=") zoomAt(innerWidth / 2, innerHeight / 2, .7);
  if (e.key === "-") zoomAt(innerWidth / 2, innerHeight / 2, 1.4);
});

/* ---------- the opening ---------- */
const anims = [];
const A = (node, kf, o) => { const a = node.animate(kf, { fill: "both", ...o }); anims.push(a); return a; };
function intro() {
  if (reduce) return finish();
  const fly = $("fly"), logo = $("logo"), glow = $("glow"), lr = logo.getBoundingClientRect();
  const tx = lr.left + lr.width / 2 - innerWidth / 2, ty = lr.top + lr.height / 2 - innerHeight / 2, sc = lr.width / 200;
  const inOut = "cubic-bezier(.65,0,.35,1)", out = "cubic-bezier(.16,1,.3,1)", soft = "cubic-bezier(.22,.61,.36,1)";
  // a point of light, then the star unfolds
  A(fly, [{ opacity: 0, transform: "scale(.03) rotate(-35deg)", filter: "drop-shadow(0 0 0 rgba(255,200,46,0))" },
          { opacity: 1, transform: "scale(.06) rotate(-35deg)", filter: "drop-shadow(0 0 8px rgba(255,200,46,.9))", offset: .2 },
          { opacity: 1, transform: "scale(.98) rotate(0deg)", filter: "drop-shadow(0 0 26px rgba(255,200,46,.65))", offset: .7 },
          { opacity: 1, transform: "scale(.94) rotate(0deg)", filter: "drop-shadow(0 0 16px rgba(255,200,46,.45))" }], { duration: 2500, delay: 150, easing: soft });
  A(glow, [{ opacity: 0, transform: "scale(.3)" }, { opacity: .75, transform: "scale(1)", offset: .55 }, { opacity: 0, transform: "scale(1.35)" }], { duration: 2800, delay: 800, easing: soft });
  // the sky lights up from the middle outwards
  const maxd = Math.max(...dustEls.map(d => d[2]));
  dustEls.forEach(([r, o, d]) => A(r, [{ opacity: 0 }, { opacity: o }], { duration: 1900, delay: 1200 + d / maxd * 1500, easing: soft }));
  // the star settles next to the name
  A(fly, [{ transform: "translate(0,0) scale(.94)", opacity: 1 }, { transform: `translate(${tx}px,${ty}px) scale(${sc})`, opacity: 1 }], { duration: 1350, delay: 2650, easing: inOut, fill: "forwards" })
    .onfinish = () => { logo.style.opacity = 1; fly.style.opacity = 0; };
  A(logo, [{ opacity: 0 }, { opacity: 1 }], { duration: 10, delay: 3990 });
  // the name is typed in, key by key: each letter snaps in, the cursor jumps after it
  const chs = [...document.querySelectorAll("h1 .ch")], cur = document.querySelector(".cur"), T = 4150, gaps = [0, 160, 120, 195, 280];
  const at = []; gaps.reduce((t, g, i) => (at[i] = t + g), 0);
  chs.forEach((c, i) => A(c, [{ opacity: 0, transform: "translateY(.06em) scale(1.18)", color: "#ffc82e" }, { opacity: 1, transform: "translateY(.02em) scale(.97)", color: "#ffe9a8", offset: .35 }, { opacity: 1, transform: "none", color: i === chs.length - 1 ? "#ffc82e" : "#eceae2" }], { duration: 320, delay: T + at[i], easing: "ease-out" }));
  const x0 = chs[0].offsetLeft - 10, xs = chs.map(c => c.offsetLeft + c.offsetWidth + 4), lead = 260, tail = 1300, tot = lead + at[at.length - 1] + tail, o = ms => Math.min(1, Math.max(0, ms / tot)), kf = [];
  const key = (ms, x, op) => kf.push({ offset: o(ms), transform: `translateX(${x}px)`, opacity: op });
  key(0, x0, 0); key(1, x0, 1);
  let x = x0; at.forEach((t, i) => { key(lead + t - 1, x, 1); x = xs[i]; key(lead + t, x, 1); });
  const e0 = lead + at[at.length - 1]; key(e0 + 420, x, 1); key(e0 + 421, x, 0); key(e0 + 800, x, 0); key(e0 + 801, x, 1); key(e0 + 1200, x, 1); key(tot, x, 0);
  kf.sort((a, b) => a.offset - b.offset); kf.forEach((k, i) => { if (i && k.offset <= kf[i - 1].offset) k.offset = Math.min(1, kf[i - 1].offset + 1e-6); });
  A(cur, kf, { duration: tot, delay: T - lead, easing: "linear" });
  A(document.querySelector(".brand"), [{ opacity: 1 }, { opacity: 1 }], { duration: 1, delay: 0 });
  A(document.querySelector(".lead"), [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 1100, delay: 4500, easing: soft });
  A(document.querySelector(".go"), [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 1100, delay: 4850, easing: soft });
  A($("hint"), [{ opacity: 0 }, { opacity: 1 }], { duration: 1200, delay: 7400, easing: soft });
  // the constellations, one after another around the centre: stars, then the lines draw, then the name
  built.forEach((c, i) => { const t0 = 4700 + i * 330;
    c.stars.forEach((a, j) => A(a, [{ opacity: 0 }, { opacity: 1 }], { duration: 900, delay: t0 + (a.classList.contains("v1") ? 0 : 200 + j * 40), easing: soft }));
    c.lines.forEach(([ln, d], j) => A(ln, [{ strokeDashoffset: d }, { strokeDashoffset: 0 }], { duration: 900, delay: t0 + 300 + j * 60, easing: inOut }));
    A(c.title, [{ opacity: 0, transform: "translateY(5px)" }, { opacity: 1, transform: "none" }], { duration: 1100, delay: t0 + 450, easing: soft }); });
  const end = 4700 + built.length * 330 + 2000; setTimeout(() => B.classList.contains("intro") && finish(true), end);
}
function finish(natural) {
  if (!natural) anims.forEach(a => a.finish());
  anims.forEach(a => { try { a.commitStyles(); } catch (e) {} a.cancel(); }); anims.length = 0;
  $("fly").style.opacity = 0; $("glow").style.opacity = 0; $("logo").style.opacity = 1;
  dustEls.forEach(([r, o]) => r.style.opacity = o);
  document.querySelectorAll(".brand, h1, .lead, .go, h1 .ch").forEach(n => { n.style.opacity = 1; n.style.transform = "none"; n.style.filter = "none"; n.style.color = ""; }); document.querySelector(".cur").style.opacity = 0; $("hint").style.opacity = 1;
  built.forEach(c => { c.stars.forEach(a => a.style.opacity = 1); c.lines.forEach(([ln]) => { ln.style.strokeDashoffset = 0; ln.style.strokeDasharray = "none"; }); c.title.style.opacity = 1; c.title.style.transform = "none"; });
  B.classList.remove("intro"); $("skip").textContent = "Play it again"; $("skip").onclick = again;
}
function again() { whole(); render(true); B.classList.add("intro"); $("skip").textContent = "Skip"; $("skip").onclick = () => finish();
  document.querySelectorAll(".brand, h1, .lead, .go, #hint, #logo, h1 .ch, .cur").forEach(n => n.style.cssText = ""); build(); intro(); }
$("skip").onclick = () => finish();
if (matchMedia("(pointer: coarse)").matches) $("hint").textContent = "Every constellation is a part of the site. Tap or pinch one to look closer.";
let rw; addEventListener("resize", () => { clearTimeout(rw); rw = setTimeout(() => { const i = B.classList.contains("intro"); if (i) finish(); build(); built.forEach(c => { c.stars.forEach(a => a.style.opacity = 1); c.lines.forEach(([ln]) => { ln.style.strokeDashoffset = 0; ln.style.strokeDasharray = "none"; }); }); dustEls.forEach(([r, o]) => r.style.opacity = o); }, 200); });
/* the opening plays once per visit: coming back from a page goes straight to the sky */
let played = false; try { played = sessionStorage.getItem("qr:sky-intro") === "1"; sessionStorage.setItem("qr:sky-intro", "1"); } catch (e) {}
// the names are measured once to place the short lines beside them, so wait until their pixel font is really here
// (fonts.ready alone does not wait for a font nothing has asked for yet); if it comes later anyway, measure again
(document.fonts ? Promise.all([document.fonts.load('16px "Departure Mono"').catch(() => {}), document.fonts.ready]) : Promise.resolve()).then(() => { build(); intro(); if (played) finish(); });
if (document.fonts) document.fonts.addEventListener("loadingdone", () => { if (built.length) { measure(); go(); } });
// (only for people Hrot shows it to) seven quick taps on the star in the middle open the site as it looked before 2.0
{ let taps = []; const lg = $("logo"); if (lg) lg.addEventListener("pointerdown", () => { const t = performance.now(); taps = taps.filter(x => t - x < 3500); taps.push(t);
  if (taps.length >= 7) { try { sessionStorage.setItem("qr:v1", "1"); } catch (e) {} location.href = "v1-8c3e.html"; } }); }
// "See what I make" opens the Development constellation right here: its chapters and projects, each one a click away
$("make").addEventListener("click", e => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); if (B.classList.contains("intro")) finish(); focusOn("web");
  if (!e.detail) setTimeout(() => { const c = built.find(b => b.s === "web"); if (c && c.stars[0]) c.stars[0].focus({ preventScroll: true }); }, 700); });
