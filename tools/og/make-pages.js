// A share preview for every page: og/<page>.jpg, 1200 × 630, in the page's section colour,
// with the page's title and description (from its <title> and og:description). The home page keeps og.jpg (make.js).
// Run from the site's root folder: node tools/og/make-pages.js   (no server needed). Then it points each page's og:image at its picture.
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const ROOT = process.cwd();
const SEC = { da: ["Digital Autonomy", "127,224,168"], web: ["Development", "124,196,232"], btc: ["Bitcoin & Monero", "247,147,26"],
  res: ["Research & Writing", "236,104,90"], lab: ["Lab", "230,122,169"], site: ["This site", "240,200,72"], con: ["Contact", "183,158,240"] };
const unesc = s => s.replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const only = process.argv.slice(2);
(async () => {
  fs.mkdirSync("og", { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await p.route("http://og.local/**", r => { const f = path.join(ROOT, decodeURIComponent(new URL(r.request().url()).pathname)); r.fulfill({ body: fs.existsSync(f) ? fs.readFileSync(f) : "", contentType: f.endsWith(".html") ? "text/html" : undefined }); });
  for (const f of fs.readdirSync(".").filter(f => f.endsWith(".html")).sort()) {
    if (only.length && !only.includes(f)) continue;
    let s = fs.readFileSync(f, "utf8");
    const sec = (s.match(/data-sec="([^"]+)"/) || [])[1];
    if (!SEC[sec] || !/og:image" content=/.test(s) || /name="robots" content="noindex/.test(s) || f === "text-template.html") continue;
    const title = unesc((s.match(/<title>([^<]*)<\/title>/) || [])[1] || "").replace(/ — Hrot$/, "");
    const desc = unesc((s.match(/og:description" content="([^"]*)"/) || [])[1] || "");
    const q = new URLSearchParams({ t: title, d: desc, s: SEC[sec][0], c: SEC[sec][1], u: f });
    await p.goto("http://og.local/tools/og/page.html?" + q); await p.waitForSelector("body[data-ready]"); await p.waitForTimeout(150);
    const out = "og/" + f.replace(/\.html$/, ".jpg");
    await p.screenshot({ path: out, type: "jpeg", quality: 80 });
    const v = Date.now().toString(36);
    s = s.replace(/(<meta property="og:image" content=")[^"]*(")/, `$1https://hrot.org/${out}?v=${v}$2`)
         .replace(/(<meta property="og:image:alt" content=")[^"]*(")/, `$1${(title + ", on Hrot's site").replace(/"/g, "&quot;")}$2`);
    fs.writeFileSync(f, s);
    console.log(out, Math.round(fs.statSync(out).size / 1024) + " kB");
  }
  await b.close();
})();
