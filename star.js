/* star.js: the star look on every page but the home page (Hrot's site 2.0).
   The page stays as it is written; this puts it under the night sky of the home page:
   a path of stars at the top (Hrot → section → chapter → where you are), the section as a small constellation
   on the side that lights up as you read, a line down the text with a star for each chapter,
   and the rest of the sky at the end. Data from home-sky-data.js (tools/sky/make.py). */
(() => {
  const b = document.body;
  if (!b || b.dataset.sec === "home" || b.classList.contains("star") || window.QR_V1) return;
  const T = window.QR_HOME || {}, SPR = window.QR_SPR || {}, MAP = window.QR_MAP || {};
  const RGB = { da: "79,220,123", web: "92,196,230", btc: "247,147,26", res: "237,162,98", lab: "230,122,169", con: "183,158,240", site: "169,187,160" };
  const sec = T[b.dataset.sec] ? b.dataset.sec : "site", S = T[sec] || { t: "This site", h: "site", k: [] };
  const page = (location.pathname.split("/").pop() || "index.html").replace(/\.html$/, "") || "index";
  const hubPage = S.h.split("#")[0];
  const href = h => h.includes("#") ? h.replace("#", ".html#") : h + ".html";
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const chId = c => c.h.split("#")[1] || c.h;
  const pic = id => { const m = MAP[id] || ["star"], g = SPR[m[0]] || SPR.star || []; let r = ""; g.forEach((row, y) => [...row].forEach((c, x) => { if (c === "#") r += `M${x} ${y}h1v1h-1z`; })); return `<svg viewBox="-.5 -.5 9 9" shape-rendering="crispEdges" aria-hidden="true"><path d="${r}"/></svg>`; };
  const STAR = "M3 0h2v3h3v2H5v3H3V5H0V3h3z";
  let seen = []; try { seen = JSON.parse(localStorage.getItem("qr:pages") || "[]"); } catch (e) {}
  const has = (n, p) => n.h.split("#")[0] === p || (n.k || []).some(k => has(k, p));
  b.classList.add("star");
  b.style.setProperty("--c", RGB[sec]);
  const onHub = page === hubPage;
  const myCh = onHub ? null : S.k.find(c => has(c, page));

  /* dust: the far stars behind everything */
  let q = 7; const rnd = () => (q = (Math.imul(q, 1103515245) + 12345) >>> 0) / 4294967296;
  let dust = ""; for (let i = 0; i < 240; i++) { const z = rnd() < .1 ? 3 : 2; dust += `<rect x="${(rnd() * 1000) | 0}" y="${(rnd() * 1200) | 0}" width="${z}" height="${z}" opacity="${(.08 + rnd() * .35).toFixed(2)}"/>`; }
  b.insertAdjacentHTML("afterbegin", `<svg class="st-dust" viewBox="0 0 1000 1200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${dust}</svg>`);

  /* the path at the top */
  const logo = document.querySelector(".site-header .brand");
  const hdr = document.createElement("header"); hdr.className = "st-path";
  hdr.innerHTML = `<a class="st-home" href="index.html" aria-label="Hrot, the whole sky"><img src="assets/ui/hrot-logo.svg" width="26" height="26" alt=""><span>Hrot</span></a>
    <nav class="st-crumbs" aria-label="Where you are"><i></i><a href="${href(S.h)}">${esc(S.t)}</a>${myCh ? `<i></i><a class="st-ch" href="${href(myCh.h)}">${esc(myCh.t)}</a>` : ""}<i class="st-ni"></i><span class="st-now"></span></nav>
    <span class="st-sp"></span>
    <button class="st-btn st-mapb" type="button" aria-haspopup="dialog"><svg viewBox="0 0 8 8" aria-hidden="true"><path d="${STAR}"/></svg>Map</button>
    ${page === "contact" ? "" : `<a class="st-btn st-gold" href="contact.html">Contact</a>`}`;
  const old = document.querySelector(".site-header");
  if (old) old.before(hdr); else b.prepend(hdr);
  const go = old && old.querySelector(".go");
  if (go) hdr.querySelector(".st-sp").replaceWith(go);
  if (logo && logo.hasAttribute("data-nick")) hdr.querySelector(".st-home span").setAttribute("data-nick", "");

  /* the section as a small constellation: chapters with their pictures, what is in each, where you are */
  const mini = (all, k) => {
    const X = k && T[k] ? T[k] : S, mine = !k || k === sec;
    let h = `<a class="st-hub" href="${href(X.h)}"><b></b>${esc(X.t)}</a><ol>`;
    X.k.forEach(c => {
      const on = mine && myCh === c ? " on" : "";
      h += `<li class="st-li${on}${all ? " open" : ""}" data-c="${esc(chId(c))}">${c.k.length ? `<button type="button" class="st-tog" aria-expanded="${all || !!on}" aria-label="Show what is in ${esc(c.t)}"></button>` : ""}<a class="st-cha" href="${href(c.h)}">${pic(chId(c))}<span>${esc(c.t)}</span></a>`;
      if (c.k.length) {
        h += `<div class="st-sub${all ? " all" : ""}"><div>`;
        c.k.forEach(k => { const p = k.h.split("#")[0]; h += `<a href="${href(k.h)}" class="${seen.includes(p) ? "seen" : ""}${p === page && !k.h.includes("#") ? " here" : ""}"${p === page && !k.h.includes("#") ? ' aria-current="page"' : ""}>${esc(k.t)}</a>`; });
        h += `</div></div>`;
      }
      h += `</li>`;
    });
    return h + "</ol>";
  };
  const pg = document.querySelector("main > .page") || document.querySelector("main > .wrap");
  const content = (pg && pg.querySelector(":scope > .content")) || document.querySelector("main .content") || document.querySelector("main");
  if (pg) {
    const aside = document.createElement("aside"); aside.className = "st-mini"; aside.setAttribute("aria-label", S.t + " as a constellation");
    aside.innerHTML = mini(false); pg.prepend(aside); pg.classList.add("st-page");
  }
  document.addEventListener("click", e => { const t = e.target.closest(".st-tog"); if (!t) return; const li = t.parentElement, open = !(li.classList.contains("open") || (li.classList.contains("on") && !li.classList.contains("shut")));
    li.classList.toggle("open", open); li.classList.toggle("shut", !open); t.setAttribute("aria-expanded", open); });
  const map = document.createElement("div"); map.className = "st-map"; map.setAttribute("role", "dialog"); map.setAttribute("aria-label", "Map of " + S.t); map.hidden = true;
  const others = Object.keys(T).filter(k => k !== sec);
  /* the other sections at the bottom of the map show what is in them first (a tap does not leave the page); their name at the top opens them */
  map.innerHTML = `<button class="st-btn st-close" type="button">✕ Close</button><div class="st-mapin"><div class="st-mapsec">${mini(true)}</div><p class="st-mapo">${[sec, ...others].map(k => `<button type="button" data-k="${k}" style="--k:${RGB[k]}"${k === sec ? ' aria-pressed="true"' : ' aria-pressed="false"'}>${esc(T[k] ? T[k].t : S.t)}</button>`).join("")}</p></div>`;
  map.querySelector(".st-mapo").addEventListener("click", e => { const t = e.target.closest("button[data-k]"); if (!t) return; const k = t.dataset.k, box = map.querySelector(".st-mapsec");
    box.innerHTML = mini(true, k); box.style.setProperty("--c", RGB[k]); map.querySelectorAll(".st-mapo button").forEach(x => x.setAttribute("aria-pressed", x === t ? "true" : "false"));
    map.querySelector(".st-mapin").scrollTop = 0; box.querySelector(".st-hub").focus({ preventScroll: true }); });
  b.appendChild(map);
  const fab = document.createElement("button"); fab.type = "button"; fab.className = "st-fab"; fab.innerHTML = `<svg viewBox="0 0 8 8" aria-hidden="true"><path d="${STAR}"/></svg>Map`; b.appendChild(fab);
  let back = null;
  const openMap = () => { back = document.activeElement; document.documentElement.classList.add("st-lock"); map.hidden = false; requestAnimationFrame(() => map.classList.add("show")); map.querySelector(".st-close").focus(); };
  const closeMap = () => { document.documentElement.classList.remove("st-lock"); map.classList.remove("show"); setTimeout(() => { map.hidden = true; }, 300); if (back && back.focus) back.focus(); };
  hdr.querySelector(".st-mapb").onclick = openMap; fab.onclick = openMap; map.querySelector(".st-close").onclick = closeMap;
  map.addEventListener("click", e => { if (e.target === map || e.target.closest("a")) closeMap(); });
  addEventListener("keydown", e => { if (e.key === "Escape" && !map.hidden) closeMap(); });

  /* a small figure of the section beside the title, and its name above it */
  const h1 = content && content.querySelector("h1");
  if (h1) {
    const kick = document.createElement("p"); kick.className = "st-kick";
    kick.innerHTML = onHub ? `Constellation` : `<a href="${href(S.h)}">${esc(S.t)}</a>${myCh ? ` · <a href="${href(myCh.h)}">${esc(myCh.t)}</a>` : ""}`;
    h1.before(kick);
    q = [...page].reduce((a, c) => a * 31 + c.charCodeAt(0) >>> 0, 11);
    const w = 210, hh = 150, n = 6, P = [...Array(n)].map(() => [20 + rnd() * (w - 40), 16 + rnd() * (hh - 32)]).sort((a, c) => a[0] - c[0]);
    let f = `<svg class="st-fig" viewBox="0 0 ${w} ${hh}" aria-hidden="true" shape-rendering="crispEdges">`;
    P.slice(1).forEach((p, i) => f += `<line x1="${P[i][0]}" y1="${P[i][1]}" x2="${p[0]}" y2="${p[1]}"/>`);
    P.forEach((p, i) => { const z = i === 2 ? 4 : 2.4; f += `<rect class="${i === 2 ? "c" : ""}" x="${p[0] - z}" y="${p[1] - z}" width="${z * 2}" height="${z * 2}"/>`; });
    for (let i = 0; i < 9; i++) f += `<rect class="d" x="${(rnd() * w) | 0}" y="${(rnd() * hh) | 0}" width="1.6" height="1.6"/>`;
    content.insertAdjacentHTML("afterbegin", f + "</svg>");
  }

  /* the open part of the sky, big in the background at the top right: the chapter you are in, its parts as stars */
  const big = document.createElementNS("http://www.w3.org/2000/svg", "svg"); big.setAttribute("class", "st-big");  big.setAttribute("aria-hidden", "true");
  b.insertBefore(big, b.firstChild.nextSibling);
  const drawBig = node => {
    // drawn in screen pixels: the middle star always at the top right, the parts spreading left, down and most of all
    // towards the bottom left corner, and what is in each part further out the same way, over the whole page
    const W = innerWidth, H = Math.max(300, innerHeight - 56), root = node || S, kids = root.k || [], m = kids.length;
    q = [...(root.h + "big")].reduce((a, c) => a * 33 + c.charCodeAt(0) >>> 0, 5);
    big.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const cx = W - Math.min(110, W * .12), cy = Math.min(90, H * .14), D = Math.hypot(cx, H - cy), P = [];
    let g = "", L = "", st = "";
    for (let i = 0; i < 90; i++) st += `<rect class="d" x="${(rnd() * W) | 0}" y="${(rnd() * H) | 0}" width="2" height="2" opacity="${(.2 + rnd() * .5).toFixed(2)}"/>`;
    // angles between straight down (90°) and straight left (180°), bunched around the diagonal
    kids.forEach((k, i) => { const f = m > 1 ? i / (m - 1) : .5, a = (95 + f * 80 + (rnd() - .5) * 14) * Math.PI / 180, r = D * (.28 + rnd() * .34);
      P.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, a, r]); });
    P.forEach((p, i) => { L += `<line class="m" x1="${cx}" y1="${cy}" x2="${p[0].toFixed(1)}" y2="${p[1].toFixed(1)}"/>`; if (i) L += `<line class="c" x1="${P[i - 1][0].toFixed(1)}" y1="${P[i - 1][1].toFixed(1)}" x2="${p[0].toFixed(1)}" y2="${p[1].toFixed(1)}"/>`; });
    kids.forEach((k, i) => { const [x, y, a, r] = P[i], here = has(k, page);
      const sub = (k.k || []).length ? k.k.slice(0, 14) : Array.from({ length: 2 + (rnd() * 3 | 0) }, () => ({ h: "", k: [] }));
      sub.forEach((gk, j, arr) => { const aa = a + (j - (arr.length - 1) / 2) * .16 + (rnd() - .5) * .1, rr = D * (.08 + rnd() * .22), gx = x + Math.cos(aa) * rr, gy = y + Math.sin(aa) * rr, gp = gk.h.split("#")[0], gh = gp === page;
        L += `<line class="g" x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${gx.toFixed(1)}" y2="${gy.toFixed(1)}"/>`;
        g += `<rect class="s${gh ? " here" : seen.includes(gp) ? " seen" : ""}" x="${(gx - 2.5).toFixed(1)}" y="${(gy - 2.5).toFixed(1)}" width="5" height="5"/>`;
        // and one level further: what is inside each of those, as fine grey twigs
        (gk.k || []).slice(0, 8).forEach((tk, t, tr) => { const ta = aa + (t - (tr.length - 1) / 2) * .3 + (rnd() - .5) * .2, rt = D * (.03 + rnd() * .07), tx = gx + Math.cos(ta) * rt, ty = gy + Math.sin(ta) * rt;
          L += `<line class="t" x1="${gx.toFixed(1)}" y1="${gy.toFixed(1)}" x2="${tx.toFixed(1)}" y2="${ty.toFixed(1)}"/>`;
          g += `<rect class="u" x="${(tx - 1.5).toFixed(1)}" y="${(ty - 1.5).toFixed(1)}" width="3" height="3"/>`; }); });
      g += `<rect class="k${here ? " here" : ""}" x="${(x - 5).toFixed(1)}" y="${(y - 5).toFixed(1)}" width="10" height="10"/>`; });
    g += `<path class="hub" transform="translate(${cx - 8} ${cy - 8}) scale(2)" d="${STAR}"/>`;
    big.classList.remove("in"); big.innerHTML = st + `<g class="ln">${L}</g>` + g; void big.getBoundingClientRect(); big.classList.add("in");
  };
  let bigW = innerWidth; addEventListener("resize", () => { if (Math.abs(innerWidth - bigW) > 40) { bigW = innerWidth; drawBig(big._ch === undefined ? myCh : big._ch); } });
  drawBig(myCh);

  /* chapters: a star on the line down the text for each, and "Chapter n of N" */
  const hs = content ? [...content.querySelectorAll("h2")].filter(h => h.id && h.offsetParent !== null && !h.closest("dialog, details:not([open]), .st-mini, footer, aside")) : [];
  const spine = document.createElement("div"); spine.className = "st-spine"; spine.setAttribute("aria-hidden", "true"); spine.innerHTML = "<i></i>";
  if (content && hs.length) { content.classList.add("st-content"); content.prepend(spine); }
  hs.forEach((h, i) => { h.classList.add("st-h"); if (hs.length > 1) h.dataset.stn = `Chapter ${i + 1} of ${hs.length}`; const n = document.createElement("b"); spine.appendChild(n); h._st = n; });
  const now = hdr.querySelector(".st-now"), ni = hdr.querySelector(".st-ni");
  const title = h1 ? h1.textContent.replace(/\.$/, "").trim() : document.title.replace(/\s*[—|-]\s*Hrot$/, "");
  const place = () => {
    if (!content) return;
    const top = content.getBoundingClientRect().top;
    hs.forEach(h => { h._st.style.top = (h.getBoundingClientRect().top - top + h.offsetHeight / 2 - 7) + "px"; });
  };
  let raf = 0;
  const spy = () => {
    raf = 0; const y = innerHeight * .35; let cur = null;
    hs.forEach(h => { if (h.getBoundingClientRect().top < y) cur = h; });
    hs.forEach(h => { h.classList.toggle("on", h === cur); h._st.classList.toggle("on", h === cur); });
    if (onHub) document.querySelectorAll(".st-mini .st-li").forEach(li => li.classList.toggle("on", !!cur && li.dataset.c === cur.id));
    if (onHub) { const ch = cur && S.k.find(c => chId(c) === cur.id) || null; if (big._ch !== ch) { big._ch = ch; drawBig(ch); } }
    const label = cur ? cur.textContent.trim() : (onHub ? "" : title);
    if (now.dataset.t !== label) { now.dataset.t = label; now.textContent = label; ni.hidden = !label; }
    if (content) { const r = content.getBoundingClientRect(); spine.firstChild.style.height = Math.max(0, Math.min(r.height, y - r.top)) + "px"; }
  };
  addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(spy); }, { passive: true });
  addEventListener("resize", () => { place(); spy(); });
  if (window.ResizeObserver && content) new ResizeObserver(() => { place(); spy(); }).observe(content);
  place(); spy();

  /* the rest of the sky, at the end of every page */
  const foot = document.querySelector(".site-footer");
  if (foot) {
    const o = document.createElement("nav"); o.className = "st-others"; o.setAttribute("aria-label", "The rest of the sky");
    o.innerHTML = `<p>The rest of the sky</p><div>${others.map(k => `<a href="${href(T[k].h)}" style="--k:${RGB[k]}"><i></i>${esc(T[k].t)}</a>`).join("")}</div>`;
    foot.before(o);
    /* the footer: one short line, and the rest (page stats, shortcuts, signature) folded away under "More" */
    const fw = foot.querySelector(".wrap") || foot;
    const line = document.createElement("p"); line.className = "st-fline";
    line.innerHTML = `Built by <a href="index.html">Hrot</a> and Claude <i>·</i> Version ${esc(window.SITE_REL || "")} <i>·</i> <a href="changelog.html">What's new</a> (<a href="feed.xml">RSS</a>) <i>·</i> <a href="sky.html">Site map</a> <i>·</i> <a href="site.html">This site</a> <i>·</i> <a href="https://github.com/qrust44/hrot" rel="noopener">Code on GitHub</a>`;
    const more = document.createElement("details"); more.className = "st-fmore"; more.innerHTML = "<summary>More</summary><p class=\"st-fnote\">No rights reserved.</p>";
    fw.prepend(line, more);
    const tidy = () => fw.querySelectorAll(":scope > .lap, :scope > .pgp-end, .kbd-hint").forEach(n => { if (n.parentNode !== more) more.append(n); });
    tidy(); new MutationObserver(tidy).observe(fw, { childList: true, subtree: true });
  }

  /* a link to something that is already on this page (a chapter that also has its own page, like Guides or
     Makers, or an anchor here): glide down to it instead of loading the page again */
  const PART = { stack: "digital-autonomy#stack", guides: "digital-autonomy#guides", makers: "lab#makers", toys: "lab#toys", sites: "lab#sites",
    downloads: "lab#downloads", custody: "bitcoin-monero#custody", tax: "bitcoin-monero#tax", verify: "contact#verify" };
  document.addEventListener("click", e => { const a = e.target.closest && e.target.closest("a[href]");
    if (!a || a.target || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    let u; try { u = new URL(a.href); } catch (x) { return; } if (u.origin !== location.origin) return;
    const to = (u.pathname.split("/").pop() || "index.html").replace(/\.html$/, ""), here = (location.pathname.split("/").pop() || "index.html").replace(/\.html$/, "");
    let id = "";
    if (to === here && u.hash) id = decodeURIComponent(u.hash.slice(1));
    else if (!u.hash && PART[to] && PART[to].split("#")[0] === here) id = PART[to].split("#")[1];
    else if (u.hash && (to === here || Object.keys(PART).some(k => k === here && PART[k].split("#")[0] === to))) id = decodeURIComponent(u.hash.slice(1));
    const el = id && document.getElementById(id); if (!el) return;
    e.preventDefault();
    if (el.tagName === "DETAILS") el.open = true;
    el.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    if (location.hash !== "#" + id) history.pushState({ st: 1 }, "", "#" + id);
    if (!map.hidden && map.contains(a)) { document.documentElement.classList.remove("st-lock"); map.classList.remove("show"); setTimeout(() => { map.hidden = true; }, 300); }
  });

  addEventListener("popstate", () => { const id = decodeURIComponent(location.hash.slice(1)), el = id && document.getElementById(id);
    const sm = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    if (el) el.scrollIntoView({ behavior: sm, block: "start" }); else if (!id) scrollTo({ top: 0, behavior: sm }); });

  /* moving between pages of the same section: the browser slides the text instead of reloading the look
     (View Transitions; the header and the map on the left stay where they are). Further along the section
     slides up, back slides down. */
  const order = []; (function walk(n) { const p = n.h.split("#")[0]; if (!order.includes(p)) order.push(p); (n.k || []).forEach(walk); })(S);
  document.addEventListener("click", e => { const a = e.target.closest && e.target.closest("a[href]"); if (!a || a.target || e.defaultPrevented) return;
    let u; try { u = new URL(a.href); } catch (x) { return; } if (u.origin !== location.origin || u.pathname === location.pathname) return;
    const to = (u.pathname.split("/").pop() || "").replace(/\.html$/, ""), i = order.indexOf(to), j = order.indexOf(page);
    try { sessionStorage.setItem("qr:vt", i < 0 || j < 0 || i === j ? "st-fade" : i > j ? "st-fwd" : "st-back"); } catch (x) {} });
  addEventListener("pageswap", e => { if (!e.viewTransition) return; try { const d = sessionStorage.getItem("qr:vt"); if (d) e.viewTransition.types.add(d); } catch (x) {} });

  /* coming in from the sky: the map's stars light up one after another */
  let slid = false; try { slid = !!sessionStorage.getItem("qr:vt"); } catch (x) {} setTimeout(() => { try { sessionStorage.removeItem("qr:vt"); } catch (x) {} }, 1500);   // came by sliding from a page of the section: the map is already there
  if (!slid && !matchMedia("(prefers-reduced-motion: reduce)").matches && Element.prototype.animate) {
    document.querySelectorAll(".st-mini .st-li").forEach((li, i) => li.animate([{ opacity: 0, transform: "translateX(-8px)" }, { opacity: 1, transform: "none" }], { duration: 600, delay: 120 + i * 110, easing: "cubic-bezier(.22,.61,.36,1)", fill: "backwards" }));
  }
})();
