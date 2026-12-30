// Unruled 0.3: the start, your character, the settlement in the late afternoon, a talk with a neighbour, the map and a boat at sea.
// The world has a fixed seed, so it's the same valley each time. On this computer the game offers window.__u to set things up.
module.exports = {
  phone: false, tries: 3, viewport: { width: 1280, height: 800 }, scheme: "light", quality: 82,
  async run({ page, base, wait, shot }) {
    await page.addInitScript(() => localStorage.setItem("unruled:nastaveni", JSON.stringify({ jazyk: "en", kvalita: "1" })));
    await page.goto(base);
    await page.waitForSelector("#start", { state: "detached", timeout: 60000 }); await wait(14000);
    await shot("1-start");
    await page.click(".nab .hl"); await page.waitForSelector(".tvor"); await page.fill(".tvor input[type=text]", "Robin"); await wait(700);
    await shot("2-character");
    await page.click(".spod .hl"); await page.waitForSelector(".kraje"); await page.click(".spod .hl"); await page.waitForFunction(() => __u.rezim === "hra"); await wait(500);
    await page.evaluate(() => { const S = __u.S, s = S.novy(7, { jm: "Robin", look: { ...S.ja(__u.s).look } }); for (let i = 0; i < 1440 * 3 + 540; i++) { S.krok(s); const j = S.ja(s); j.hlad = 15; j.sila = 90; j.ma.jidlo = 4; j.ma.drevo = 9; }
      s.pocasi = "jasno"; s.pocDo = s.t + 2000; s.hlas = []; for (const d of [...s.domy, ...s.stavby]) d.hot = 1; s.poc.uslo = 9; S.ja(s).x = S.ja(s).px = s.ohen.x + 1; S.ja(s).z = S.ja(s).pz = s.ohen.z + 8; __u.spust(s); __u.rych = 0; __u.K.vse(1); __u.cam.yaw = -.5; __u.cam.sklon = .2; __u.cam.zoom = 14; });
    await wait(14000);
    await shot("3-valley");
    await page.evaluate(() => { const s = __u.s, j = __u.S.ja(s), k = s.lide.find((x) => x.id !== s.hrac && !x.pryc); k.uvnitr = false; j.uvnitr = false; j.x = j.px = s.ohen.x + 1; j.z = j.pz = s.ohen.z + 5; k.x = k.px = j.x + 2; k.z = k.pz = j.z + .6; __u.hovor(k.id); }); await wait(3500);
    await page.click("#hovor .vol button >> nth=0"); await wait(700);
    await shot("4-talk");
    await page.keyboard.press("Escape"); await page.keyboard.press("Escape"); await page.evaluate(() => { const s = __u.s, S = __u.S, w = S.W(s), j = S.ja(s); __u.zavri(); for (const [a, b, c] of [[-34, -10, 30], [10, -40, 28], [44, 26, 24], [-10, 34, 26]]) S.odkryj(s, s.ohen.x + a, s.ohen.z + b, c); for (const m of w.mista) if (S.odkryto(s, m.x, m.z)) s.nalez[m.k] = { t: s.t, h: 0 }; __u.otevri("mapa"); }); await wait(2500);
    await shot("5-map");
    await page.evaluate(() => { const s = __u.s, S = __u.S; __u.zavri(); s.stavby.push({ k: "lod", id: 99100, hot: 1, ry: 0, x: s.n / 2, z: s.n - 8, kdo: s.hrac }); s.zm++; __u.J.naLod(s, 99100); __u.otevri("more"); }); await wait(900);
    await page.click("#okno .vol button >> nth=0"); await wait(700); await page.evaluate(() => { const G = __u.okno.G; for (let i = 0; i < 170; i++) G.krok(.05); }); await wait(2600);
    await shot("6-sea");
  },
};
