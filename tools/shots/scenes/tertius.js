// Tertius: the title, a cutscene, somebody across the table, the desk from above, a letter that came after the verdict and the evening paper.
// The game starts from a prepared save, so it is always the same evening.
module.exports = {
  phone: false, tries: 3, viewport: { width: 1280, height: 800 }, scheme: "dark", quality: 84,
  async run({ page, base, wait, shot }) {
    const k = async (id, ms = 500) => { await page.locator(`[data-k="${id}"]`).first().click(); await wait(ms); };
    const has = (q) => page.locator(q).count();
    const start = async (n) => {
      await page.evaluate(async (n) => {
        const c = (await import("/js/cases/index.js")).default, R = await import("/js/rules.js"), s = R.newGame(77);
        s.money = 6000; s.n = n; s.flags = { coatMilo: true, irisWeb: true, treeStays: true };
        s.log = c.slice(0, n).map((x) => ({ case: x.id, declined: false, p: x.reasons[0].p, reason: x.reasons[0].id, overturned: false }));
        localStorage.setItem("tertius.save", JSON.stringify(s));
      }, n);
      await page.reload(); await wait(800); await k("continue");
    };
    const meet = async () => { if (await has("[data-k=skipfilm]")) await k("skipfilm"); if (await has("[data-k=begin]")) { await k("begin"); if (await has("[data-k=skip]")) await k("skip"); } await k("meet"); };
    await page.goto(base); await wait(4000); await shot("1-title");
    await start(1); await wait(2600); await shot("2-film");
    await start(8); await meet(); await wait(5200); await shot("3-hearing");
    await start(10); await meet(); while (await has("[data-k=next]")) { await wait(400); await k("next"); } await wait(400); await k("accept");
    for (const s of await page.locator(".spot").evaluateAll((e) => e.map((x) => x.dataset.k))) await k(s, 300);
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
      localStorage.setItem("tertius.save", JSON.stringify(s));
    });
    await page.reload(); await wait(800); await k("continue"); while (await has("[data-k=letter]")) await k("letter"); await k("evening"); await wait(900); await shot("6-paper");
  },
};
