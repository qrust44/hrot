// Panev: the splash, home, a recipe, cooking mode with a timer, and picking cuisines you love (Settings).
module.exports = {
  async run({ page, base, wait, click, shot }) {
    await page.goto(base); await wait(1900);   // the splash: the egg has landed, the onboarding not yet in
    await shot("1-intro");
    await wait(2500);
    for (let i = 0; i < 12; i++) {   // set-up: skip what can be skipped, otherwise Next
      const b = (await page.$("#ob-skip")) || (await page.$("#ob-next"));
      if (!b) break;
      await b.click(); await wait(400);
    }
    await wait(1500); await page.evaluate(() => scrollTo(0, 0));
    await shot("2-home");
    await page.goto(base + "#/r/shakshuka"); await wait(1500);
    await shot("3-recipe");
    await click("#cook", 600);
    const timer = await page.$("#tm"); if (timer) { await timer.click(); await wait(2300); }
    await shot("4-cook");
    await page.goto(base + "#/settings"); await wait(1000);
    await click("#pf-cuisines", 800); await click("[data-cu=it]", 250); await click("[data-cu=gr]", 600);
    await shot("5-setup");
  },
};
