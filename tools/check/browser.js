/* Opens every page in a real browser (Chromium, through Playwright) on a phone and a laptop screen and fails if
   - a script throws an error,
   - a page asks for a file of this site that isn't there,
   - something sticks out sideways so the page scrolls left and right,
   - the accessibility check (axe-core) finds a problem,
   - in a list where the lines carry marks (the map, or the headings of a section), one line is missing its mark.
   Usage, from the site folder:  node tools/check/browser.js            (every page)
                                 node tools/check/browser.js lab.html   (some pages)
   Needs the packages playwright and axe-core (GitHub Actions installs them, see .github/workflows/check.yml). */
const fs = require("fs"), path = require("path"), http = require("http");
const { chromium } = require("playwright");
const ROOT = path.resolve(__dirname, "../.."), AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2",
  ".json": "application/json", ".jpg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif", ".xml": "application/xml", ".txt": "text/plain",
  ".pdf": "application/pdf", ".webmanifest": "application/manifest+json", ".ico": "image/x-icon", ".mp3": "audio/mpeg" };
const pages = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(ROOT).filter(f => f.endsWith(".html")).sort();
const WIDTHS = [390, 1280];

const missing = new Set();
const server = http.createServer((q, r) => {
  let f = path.join(ROOT, decodeURIComponent(new URL(q.url, "http://x").pathname));
  if (!f.startsWith(ROOT)) { r.writeHead(403); return r.end(); }
  if (f.endsWith("/")) f += "index.html";
  fs.readFile(f, (err, body) => {
    if (err) { missing.add(q.url.split("?")[0]); r.writeHead(404); return r.end(); }
    r.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); r.end(body);
  });
});

(async () => {
  await new Promise(ok => server.listen(0, "127.0.0.1", ok));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const problems = [];
  for (const W of WIDTHS) {
    const ctx = await browser.newContext({ viewport: { width: W, height: 900 }, serviceWorkers: "block", reducedMotion: "reduce" });
    await ctx.route(u => !u.href.startsWith(base), r => r.abort());          // nothing leaves the machine
    for (const pg of pages) {
      const p = await ctx.newPage(), bad = m => problems.push(`${pg} at ${W}px: ${m}`);
      p.on("pageerror", e => bad("script error: " + e.message.split("\n")[0]));
      missing.clear();
      try { await p.goto(base + pg, { waitUntil: "networkidle", timeout: 30000 }); }
      catch (e) { bad("didn't load: " + e.message.split("\n")[0]); await p.close(); continue; }
      await p.waitForTimeout(300);
      for (const m of missing) if (!/favicon\.ico$/.test(m)) bad("missing file " + m);
      const wide = await p.evaluate(() => {
        const W = document.documentElement.clientWidth;
        if (document.documentElement.scrollWidth <= W + 1) return null;
        const el = [...document.querySelectorAll("body *")].find(e => {
          const b = e.getBoundingClientRect(); if (b.right <= W + 2 || !b.width || getComputedStyle(e).position === "fixed") return false;
          for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) if (getComputedStyle(a).overflowX !== "visible") return false;
          return true;
        });
        return el ? `${el.tagName.toLowerCase()}${el.id ? "#" + el.id : ""}${el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/).join(".") : ""}` : "?";
      });
      if (wide) bad("sticks out sideways: " + wide);
      const marks = await p.evaluate(() => {
        const out = [], has = el => { const c = getComputedStyle(el, "::before").content; return c && c !== "none" && c !== "normal" && c !== '""'; };
        let grp = [];                                     // headings under one h2: all with a mark, or none
        const flush = () => { const w = grp.filter(x => x[1]); if (w.length && w.length < grp.length) out.push(`heading without its mark: ${grp.filter(x => !x[1]).map(x => x[0]).join(", ")} (next to ${w.map(x => x[0]).join(", ")})`); grp = []; };
        for (const h of document.querySelectorAll("main h2, main h3")) { if (h.tagName === "H2") { flush(); continue; } grp.push([h.id || h.textContent.trim().slice(0, 30), has(h)]); }
        flush();
        if (!window.__marksMap) {                           // the map is the same on every page: once is enough
          window.__marksMap = 1;
          document.querySelectorAll(".qt ul").forEach(ul => {
            const leaf = [...ul.children].filter(l => l.matches("li") && !l.classList.contains("qt-has"));
            const w = leaf.filter(l => l.querySelector(".qt-a > .qt-k"));
            if (w.length && w.length < leaf.length) out.push(`map line without its mark: ${leaf.filter(l => !l.querySelector(".qt-a > .qt-k")).map(l => l.querySelector(".qt-l")?.textContent).join(", ")}`);
          });
        }
        return out;
      });
      marks.forEach(bad);
      await p.addScriptTag({ content: AXE });
      const v = await p.evaluate(async () => (await axe.run(document, { resultTypes: ["violations"], rules: { region: { enabled: false } } }))
        .violations.map(v => `${v.id} (${v.impact}): ${v.nodes.slice(0, 2).map(n => n.target.join(" ")).join(", ")}`));
      v.forEach(x => bad("accessibility " + x));
      await p.close();
    }
    await ctx.close();
  }
  await browser.close(); server.close();
  if (problems.length) { console.log(`${problems.length} problem(s):`); problems.forEach(x => console.log(" - " + x)); process.exit(1); }
  console.log(`All good: ${pages.length} pages at ${WIDTHS.join(" and ")} px, no script errors, missing files, sideways scrolling, missing marks or accessibility problems.`);
})();
