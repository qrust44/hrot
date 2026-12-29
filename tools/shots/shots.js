#!/usr/bin/env node
/* Screenshots of every project for Development (assets/projects/<project>/), from one command.

   node tools/shots/shots.js                  -> all projects
   node tools/shots/shots.js panev kujon      -> only these
   node tools/shots/shots.js --out /tmp/x     -> write somewhere else, to compare before replacing

   Each project is read from its own checkout: ../<project> next to this repo, or the folder in
   SHOTS_<PROJECT> (e.g. SHOTS_PANEV=~/code/panev). The checkout is served by a tiny built-in server,
   so nothing else has to run. What each shot shows is in tools/shots/scenes/<project>.js.
   Phones: 390x664 at 2x (780x1328). Unruled and Tertius: 1280x800. Saved as WebP (python3 + Pillow).
   Hraz takes the store pictures its own repo makes (store/en/*.png, store/tools/store-cap.cjs).
   Needs Playwright (require('playwright')). */
const fs = require("fs"), path = require("path"), http = require("http"), os = require("os");
const { execFileSync } = require("child_process");
const { chromium, devices } = require("playwright");

const ROOT = path.resolve(__dirname, "../..");
const ALL = ["sousto", "panev", "kujon", "unruled", "tertius", "hraz"];
const args = process.argv.slice(2), oi = args.indexOf("--out");
const OUT = oi >= 0 ? path.resolve(args.splice(oi, 2)[1]) : path.join(ROOT, "assets/projects");
const pick = args.filter(a => ALL.includes(a)), PROJECTS = pick.length ? pick : ALL;
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp",
  ".gif": "image/gif", ".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf", ".mp3": "audio/mpeg", ".txt": "text/plain" };

function checkout(name) {
  const env = process.env["SHOTS_" + name.toUpperCase()];
  for (const d of [env, path.join(ROOT, "..", name), path.join(ROOT, "..", "c-" + name)]) if (d && fs.existsSync(path.join(d, "version.json"))) return path.resolve(d);
  return null;
}

function serve(dir) {   // a static server on a free port; GET only, no directory listings
  const s = http.createServer((q, r) => {
    let f = path.join(dir, decodeURIComponent(new URL(q.url, "http://x").pathname));
    if (!f.startsWith(dir)) { r.writeHead(403); return r.end(); }
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
    if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream", "Cache-Control": "no-store" });
    fs.createReadStream(f).pipe(r);
  });
  return new Promise(ok => s.listen(0, "127.0.0.1", () => ok(s)));
}

function webp(png, out, q) {
  execFileSync("python3", ["-c", "import sys; from PIL import Image; Image.open(sys.argv[1]).convert('RGB').save(sys.argv[2], 'WEBP', quality=int(sys.argv[3]), method=6)", png, out, String(q)]);
}

(async () => {
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "shots-")), done = [];
  let failed = 0;
  for (const name of PROJECTS) {
    const dir = checkout(name);
    if (!dir) { console.log(`✗ ${name}: no checkout (put it at ../${name} or set SHOTS_${name.toUpperCase()})`); failed++; continue; }
    const out = path.join(OUT, name); fs.mkdirSync(out, { recursive: true });
    if (name === "hraz") {   // Hraz's own store pictures
      const src = path.join(dir, "store/en");
      for (const f of fs.readdirSync(src).filter(f => /^\d-.*\.png$/.test(f))) { fs.copyFileSync(path.join(src, f), path.join(out, f)); done.push(`hraz/${f}`); }
      continue;
    }
    const scene = require(`./scenes/${name}.js`), server = await serve(dir), base = `http://127.0.0.1:${server.address().port}/`;
    let ok = false, last = "", errors = [];
    for (let attempt = 1; attempt <= (scene.tries || 1) && !ok; attempt++) {   // a game doesn't always play out the same way: try again
      const ctx = await browser.newContext(scene.phone === false
        ? { viewport: scene.viewport, deviceScaleFactor: 1, locale: "en-GB", serviceWorkers: "block", colorScheme: scene.scheme || "dark" }
        : { ...devices["Pixel 7"], viewport: { width: 390, height: 664 }, deviceScaleFactor: 2, locale: "en-GB", serviceWorkers: "block", colorScheme: scene.scheme || "light" });
      await ctx.route(/.*/, r => (new URL(r.request().url()).hostname === "127.0.0.1" || r.request().url().startsWith("data:") ? r.continue() : r.abort()));   // offline: the shots must not depend on outside services
      if (scene.init) await ctx.addInitScript(scene.init);
      const page = await ctx.newPage(), shots = []; errors = [];
      page.on("pageerror", e => errors.push(e.message));
      const t = {
        page, base, wait: ms => page.waitForTimeout(ms),
        click: async (sel, ms = 350) => { await page.click(sel); await page.waitForTimeout(ms); },
        shot: async file => {   // kept aside until the whole scene has worked
          await page.evaluate(() => document.fonts.ready);
          const png = path.join(tmp, `${name}-${file}.png`); await page.screenshot({ path: png }); shots.push([png, file]);
        },
      };
      try { await scene.run(t); ok = true; } catch (e) { last = e.message.split("\n")[0]; }
      await ctx.close();
      if (ok) for (const [png, file] of shots) { webp(png, path.join(out, file + ".webp"), scene.quality || 80); done.push(`${name}/${file}.webp`); }
    }
    if (!ok) { console.log(`✗ ${name}: ${last} (nothing replaced)`); failed++; }
    if (errors.length) console.log(`! ${name}: script errors: ${errors.slice(0, 3).join(" | ")}`);
    server.close();
  }
  await browser.close(); fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`${done.length} shots in ${path.relative(process.cwd(), OUT) || "."}: ${done.join(", ")}`);
  process.exit(failed ? 1 : 0);
})();
