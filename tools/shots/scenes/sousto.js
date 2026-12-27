// Sousto: the start, how you eat, the targets, a logged day and meal ideas. Dark, as the app looks by default at night.
module.exports = {
  scheme: "dark",
  async run({ page, base, wait, click, shot }) {
    await page.goto(base); await wait(4500);
    await shot("1-intro");
    await click("[data-ob=next]"); await click("[data-pick=track][data-v=all]"); await click("[data-ob=next]");
    await click("[data-pick=goal][data-v=keep]"); await click("[data-ob=next]");
    await click("[data-pick=diet][data-v=omni]"); await page.evaluate(() => scrollTo(0, 0)); await wait(300);
    await shot("2-eating-style");
    await click("[data-ob=next]"); await click("[data-set=sex][data-v=f]"); await click("[data-ob=next]");
    await click('[data-pick=act][data-v="2"]'); await click("[data-ob=next]");
    await click('[data-pick=wk][data-v="1"]'); await click("[data-set=type][data-v=mixed]"); await click('[data-set=dur][data-v="45"]'); await click("[data-ob=next]");
    await page.evaluate(() => scrollTo(0, 0)); await wait(300);
    await shot("3-targets");
    await click("[data-ob=next]"); await click("[data-ob=finish]"); await wait(1200);
    // a day with some meals in it: pick basic foods for each meal and log them
    for (const [meal, foods] of [["b", [3, 15]], ["l", [25, 6, 31]], ["d", [12, 1, 46]], ["s", [37]]]) for (const i of foods) {
      await click(`[data-add=${meal}]`, 450); await click(`[data-i="${i}"]`, 450); await click("#a-ok", 500);
    }
    await page.evaluate(() => scrollTo(0, 0)); await wait(7000);   // let the "Added …" note go away
    await shot("4-today");
    await click("#tideas", 900);
    const snacks = page.locator("button:visible", { hasText: /^Snacks$/ }).first();
    if (await snacks.count()) { await snacks.click(); await wait(600); }
    await shot("5-ideas");
  },
};
