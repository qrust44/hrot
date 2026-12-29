// Unruled 2.0: the start, your character, the valley, a talk with a neighbour and choosing a home.
// The world has a fixed seed, so it's the same valley each time. On this computer the game offers window.__u to set things up.
module.exports = {
  phone: false, tries: 3, viewport: { width: 1280, height: 800 }, scheme: "light", quality: 82,
  async run({ page, base, wait, shot }) {
    await page.goto(base);
    await page.waitForSelector("#start", { state: "detached", timeout: 60000 }); await wait(1500);
    await shot("1-start");
    await page.click(".nab .hl"); await page.waitForSelector(".tvor"); await page.fill(".tvor input[type=text]", "Robin"); await wait(700);
    await shot("2-character");
    await page.click(".spod .hl"); await wait(500);
    await page.evaluate(() => { const S = __u.S, s = S.novy(7, { jm: "Robin", look: { ...S.ja(__u.s).look } }); for (let i = 0; i < 1440 * 3 + 120; i++) { S.krok(s); const j = S.ja(s); j.hlad = 15; j.sila = 90; j.ma.jidlo = 4; j.ma.drevo = 9; }
      s.pocasi = "jasno"; s.pocDo = s.t + 2000; s.hlas = []; const w = S.W(s); for (const [a, b, c] of [[0, 0, 60], [40, 10, 26], [-30, 30, 24]]) S.odkryj?.(s, s.ohen.x + a, s.ohen.z + b, c); __u.spust(s); __u.rych = 0; __u.cam.zoom *= 1.35; });
    await wait(6000);
    await shot("3-valley");
    await page.evaluate(() => { const s = __u.s, j = __u.S.ja(s), k = s.lide.find((x) => x.id !== s.hrac && !x.pryc); k.uvnitr = false; j.uvnitr = false; j.x = j.px = s.ohen.x + 1; j.z = j.pz = s.ohen.z + 5; k.x = k.px = j.x + 2; k.z = k.pz = j.z + .6; __u.hovor(k.id); }); await wait(3500);
    await page.click("#hovor .vol button >> nth=0"); await wait(700);
    await shot("4-talk");
    await page.keyboard.press("Escape"); await page.keyboard.press("Escape"); await page.evaluate(() => { __u.zavri(); __u.otevri("stavet"); }); await wait(2500);
    await shot("5-build");
  },
};
