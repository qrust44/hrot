/* The ready-made lock + home screen pairs, made by the wallpaper maker itself (banner-maker.js), so anyone can make
   the same ones on wallpaper.html. Needs the site served on localhost:8044 and Playwright.
   node premade.js            -> ../../assets/lab/wallpapers/<name>-{lock,home}-1440x3200.png + previews,
                                 the desert pair for an iPhone (desert-{lock,home}-1170x2532.png)
                                 and the computer ones (<name>-desktop-3840x2160.png + previews)
   node premade.js try <dir>  -> every candidate into <dir>, for choosing */
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const PAIRS = [
  // peace, love, anarchy
  { name: "blueprint", bg: "blueprint", c1: "#2a5ca8", c2: "#1c4a92", c3: "#123a7a", grain: 4, mark: "trio", tc: "#e8f0ff" },
  { name: "pride", bg: "pride", mark: "trio", tc: "#0c0b10" },
  { name: "space", bg: "stars", c1: "#ffd23f", c2: "#1a2a66", c3: "#04050a", grain: 5, seed: 44, mark: "trio", own: true },
  { name: "topo", bg: "topo", c1: "#3dff6e", c2: "#13552a", c3: "#03100a", grain: 5, seed: 44, mark: "trio", tc: "#e8f5e9" },
  // the Hrot star
  { name: "blueprint-star", bg: "blueprint", c1: "#2a5ca8", c2: "#1c4a92", c3: "#123a7a", grain: 4, mark: "star", tc: "#e8f0ff" },
  { name: "sunset", bg: "sunset", c1: "#ffb347", c2: "#c2368f", c3: "#140a2a", grain: 5, seed: 44, mark: "star", tc: "#140a2a" },
  { name: "waves", bg: "waves", c1: "#3cd7ff", c2: "#2a3f6b", c3: "#070b14", grain: 5, seed: 44, mark: "star", tc: "#f2f2f2" },
  { name: "dusk", bg: "gradient", c1: "#3b1468", c2: "#120a24", c3: "#0b0b10", grain: 5, mark: "star", tc: "#f0c848" },
];
// the desert for an iPhone 13: asleep on the lock screen, awake once unlocked
const DESERT = { name: "desert", fmt: "iphone", bg: "desert", grain: 4, layout: "lock", mark: "none", els: [] };
// for a computer: 3840 x 2160, the mark in the middle; a smaller screen just scales it down
const DESKS = [
  { name: "desert", bg: "desert", grain: 4, layout: "free", mark: "none", els: [] },
  { name: "space", bg: "stars", c1: "#ffd23f", c2: "#1a2a66", c3: "#04050a", grain: 5, seed: 44, layout: "lock", mark: "trio", own: true },
  { name: "blueprint-star", bg: "blueprint", c1: "#2a5ca8", c2: "#1c4a92", c3: "#123a7a", grain: 4, layout: "lock", mark: "star", tc: "#e8f0ff" },
  { name: "dusk", bg: "gradient", c1: "#3b1468", c2: "#120a24", c3: "#0b0b10", grain: 5, layout: "lock", mark: "star", tc: "#f0c848" },
];
// every wallpaper also as a profile picture: the Hrot star (avatars) and peace, love, anarchy (logos), 1440 x 1440
// node premade.js squares  -> ../../assets/lab/avatars/walls/<name>.png and ../../assets/lab/logos/walls/<name>.png
const SQUARES = [
  { name: "blueprint", bg: "blueprint", c1: "#2a5ca8", c2: "#1c4a92", c3: "#123a7a", grain: 4, tc: "#e8f0ff" },
  { name: "pride", bg: "pride", tc: "#0c0b10" },
  { name: "space", bg: "stars", c1: "#ffd23f", c2: "#1a2a66", c3: "#04050a", grain: 5, seed: 44, own: true, star: "#ffd23f" },
  { name: "topo", bg: "topo", c1: "#3dff6e", c2: "#13552a", c3: "#03100a", grain: 5, seed: 44, tc: "#e8f5e9" },
  { name: "sunset", bg: "sunset", c1: "#ffb347", c2: "#c2368f", c3: "#140a2a", grain: 5, seed: 44, tc: "#140a2a" },
  { name: "waves", bg: "waves", c1: "#3cd7ff", c2: "#2a3f6b", c3: "#070b14", grain: 5, seed: 44, tc: "#f2f2f2" },
  { name: "dusk", bg: "gradient", c1: "#3b1468", c2: "#120a24", c3: "#0b0b10", grain: 5, tc: "#f0c848" },
  { name: "desert", bg: "desert", grain: 4, tc: "#ffd88a" },
];
(async () => {
  if (process.argv[2] === "squares") {
    const b = await chromium.launch(), p = await b.newPage(), root = path.join(__dirname, "../../assets/lab");
    await p.goto("http://localhost:8044/wallpaper.html", { waitUntil: "networkidle" });
    await p.waitForFunction(() => window.qrWall && qrWall.ready());
    for (const d of ["avatars/walls", "logos/walls"]) fs.mkdirSync(`${root}/${d}`, { recursive: true });
    for (const sq of SQUARES) for (const [dir, mark] of [["avatars/walls", "star"], ["logos/walls", "trio"]]) {
      const o = Object.assign({ fmt: "av", layout: "lock", own: false, tint: false, tod: "night", els: [], sym: { peace: true, heart: true, anarchy: true } }, sq, { mark });
      if (mark === "star") { o.own = false; if (sq.star) o.tc = sq.star; }
      await p.evaluate(o => qrWall.set(o), o);
      fs.writeFileSync(`${root}/${dir}/${sq.name}.png`, Buffer.from((await p.evaluate(() => qrWall.png("av"))).split(",")[1], "base64"));
      console.log(dir, sq.name);
    }
    await b.close(); return;
  }
  const tryDir = process.argv[2] === "try" ? process.argv[3] : null, out = tryDir || path.join(__dirname, "../../assets/lab/wallpapers");
  const b = await chromium.launch(), p = await b.newPage();
  await p.goto("http://localhost:8044/wallpaper.html", { waitUntil: "networkidle" });
  await p.waitForFunction(() => window.qrWall && qrWall.ready());
  const sharp = s => Buffer.from(s.split(",")[1], "base64");
  for (const pr of process.argv.includes("desk") ? [] : PAIRS) {
    await p.evaluate(o => qrWall.set(Object.assign({ fmt: "phone", layout: "lock", own: false, tint: true, sym: { peace: true, heart: true, anarchy: true } }, o)), pr);
    for (const k of ["lock", "home"]) {
      fs.writeFileSync(`${out}/${pr.name}-${k}-1440x3200.png`, sharp(await p.evaluate(k => qrWall.png("phone", k), k)));
      // a small preview for the page, a quarter of the size, averaged so the grid doesn't shimmer
      fs.writeFileSync(`${out}/${pr.name}-${k}-preview.png`, sharp(await p.evaluate(k => { const s = new Image(); return new Promise(r => { s.onload = () => { const c = document.createElement("canvas"); c.width = 360; c.height = 800; const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(s, 0, 0, 360, 800); r(c.toDataURL("image/png")); }; s.src = qrWall.png("phone", k); }); }, k)));
    }
    console.log(pr.name);
  }
  for (const pr of process.argv.includes("desk") ? [] : [DESERT]) {
    await p.evaluate(o => qrWall.set(Object.assign({ tint: true }, o)), pr);
    for (const k of ["lock", "home"]) {
      fs.writeFileSync(`${out}/${pr.name}-${k}-1170x2532.png`, sharp(await p.evaluate(k => qrWall.png("iphone", k), k)));
      fs.writeFileSync(`${out}/${pr.name}-${k}-preview.png`, sharp(await p.evaluate(k => { const s = new Image(); return new Promise(r => { s.onload = () => { const c = document.createElement("canvas"); c.width = 360; c.height = 779; const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(s, 0, 0, 360, 779); r(c.toDataURL("image/png")); }; s.src = qrWall.png("iphone", k); }); }, k)));
    }
    console.log(pr.name);
  }
  for (const pr of DESKS) {
    await p.evaluate(o => qrWall.set(Object.assign({ fmt: "desk", own: false, tint: true, sym: { peace: true, heart: true, anarchy: true } }, o)), pr);
    fs.writeFileSync(`${out}/${pr.name}-desktop-3840x2160.png`, sharp(await p.evaluate(() => qrWall.png("desk"))));
    fs.writeFileSync(`${out}/${pr.name}-desktop-preview.png`, sharp(await p.evaluate(() => { const s = new Image(); return new Promise(r => { s.onload = () => { const c = document.createElement("canvas"); c.width = 640; c.height = 360; const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(s, 0, 0, 640, 360); r(c.toDataURL("image/png")); }; s.src = qrWall.png("desk"); }); })));
    console.log(pr.name, "desktop");
  }
  await b.close();
})();
