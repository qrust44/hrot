// Tertius: the title, a cutscene, somebody across the table, the desk from above, a letter that came after the verdict and the evening paper.
// The game starts from a prepared save, so it is always the same evening.
const solve = require(require("path").join(__dirname, "../../../../tertius/test/solve.cjs"));
module.exports = {
  phone: false, tries: 3, viewport: { width: 1280, height: 800 }, scheme: "dark", quality: 84,
  async run({ page, base, wait, shot }) {
    const k = async (id, ms = 500) => { await page.locator(`[data-k="${id}"]`).first().click(); await wait(ms); };
    const has = (q) => page.locator(q).count();
    const start = async (n) => {
      await page.evaluate(async (n) => {
        // played by the rules up to that morning: the game does not accept a save put together by hand
        const c = (await import("/js/cases/index.js")).default, R = await import("/js/rules.js"); let s = R.newGame(77), i = 0;
        while (!(s.n === n && s.phase === "arrival")) { const pick = (l) => l[Math.floor(R.roll(77, "p" + i++) * l.length)]; s = R.act(s, s.phase === "verdict" ? { t: "verdict", ...pick([...R.verdicts(s, c[s.n])]) } : pick(R.actions(s, c).filter((x) => x.t !== "decline")), c); }
        localStorage.setItem("tertius.save", JSON.stringify(s));
      }, n);
      await page.reload(); await wait(800); await k("continue");
    };
    const meet = async () => { if (await has("[data-k=skipfilm]")) await k("skipfilm"); if (await has("[data-k=begin]")) { await k("begin"); if (await has("[data-k=skip]")) await k("skip"); } await k("meet"); };
    await page.goto(base); await wait(4000); await shot("1-title");
    await k("new", 900);
    for (let i = 0; i < 3; i++) { await wait(1500); await page.keyboard.press("Enter"); }   // from the first film: two people and two crashed cars
    await wait(12100); await shot("2-film");
    await start(8); await meet(); await wait(5200); await shot("3-hearing");
    await start(10); await meet(); while (await has("[data-k=next]")) { await wait(400); await k("next"); } await wait(400); await k("accept");
    for (const s of await page.locator(".spot").evaluateAll((e) => e.map((x) => x.dataset.k))) { await k(s, 300); if (await has(".closeup")) { await solve(page, false); await wait(300); } }   // a trace is looked at from close up
    await k("open"); await wait(900);
    const l = await page.evaluate(async () => (await import("/js/cases/index.js")).default[10].links.map((x) => [x.a, x.b]));
    for (const [a, b] of l) if (await has(`[data-k="mark:${a}"]`) && await has(`[data-k="mark:${b}"]`)) { await k(`mark:${a}`, 200); await k(`mark:${b}`, 200); break; }
    await page.evaluate(() => { const a = document.querySelector("#app"); a.scrollTop = 0; scrollTo(0, 0); }); await wait(1200); await shot("4-file");
    await k("go:hearing"); await k("close"); if (await has('[data-k^="offer:"]')) await k("offer:tell");
    for (const f of await page.locator(".verdict fieldset").all()) { await f.locator(".opt").nth(1).click(); await wait(100); }
    await k("seal", 1600); if (await has('[data-k="explain:explain"]')) await k("explain:explain"); await wait(4500); await shot("5-letter");
    // the evening paper of the sixth day, after a whole game played by the rules
    await page.evaluate(async () => {
      const c = (await import("/js/cases/index.js")).default, R = await import("/js/rules.js"); let s = R.newGame(21), i = 0;
      while (!(s.n === 11 && s.phase === "after")) { const pick = (l) => l[Math.floor(R.roll(21, "p" + i++) * l.length)]; s = R.act(s, s.phase === "verdict" ? { t: "verdict", ...pick([...R.verdicts(s, c[s.n])]), words: "Whoever breaks a door pays for the door" } : pick(R.actions(s, c).filter((x) => x.t !== "decline")), c); }
      s.seen[`paper-${c[s.n].day}`] = s.n;   // only somebody who has found the paper reads it
      localStorage.setItem("tertius.save", JSON.stringify(s));
    });
    await page.reload(); await wait(800); await k("continue"); for (let i = 0; i < 30 && !await has("[data-k=evening]"); i++) for (const x of ["letter", "onward", "more", "guest:", "say", "next"]) if (await has(`[data-k^="${x}"]`)) { await page.locator(`[data-k^="${x}"]`).first().click(); await wait(500); break; } await k("evening"); await wait(900); await shot("6-paper");
    // and the telescope in the office before one goes to sleep
    for (let i = 0; i < 30 && !await has('[data-k="toy:telescope"]'); i++) for (const x of ["guest:", "more", "onward"]) if (await has(`[data-k^="${x}"]`)) { await page.locator(`[data-k^="${x}"]`).first().click(); await wait(500); break; }
    await k("toy:telescope"); const r = await page.locator(".toycanvas").boundingBox(); await page.mouse.move(r.x + (156 - 30) / 440 * r.width, r.y + (48 - 20) / 270 * r.height); await wait(2600); await shot("7-telescope");
  },
};
