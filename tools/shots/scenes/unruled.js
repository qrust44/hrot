// Unruled: the start, your character, a settlement of twenty neighbours among red rocks, one person and proposing a deal.
// The world has a fixed seed, so it's the same settlement each time; the game runs a few seconds and choices are made for you.
module.exports = {
  phone: false, tries: 4, viewport: { width: 1280, height: 800 }, scheme: "dark", quality: 82,
  async run({ page, base, wait, shot }) {
    const btn = (name, o) => page.getByRole("button", { name, ...o });
    const card = page.locator("#okno");
    const answer = async () => {   // whatever the game asks, take the first choice; skip tips
      for (const sel of ["#okno .volby button", 'button:has-text("Skip the tips")', 'button:has-text("Got it")', 'button:has-text("Let the character choose")']) {
        const x = page.locator(sel).first();
        if (await x.isVisible().catch(() => false)) { await x.click().catch(() => {}); await wait(300); }
      }
    };
    const close = async () => { const x = card.locator('button:has-text("×")').first(); if (await x.isVisible().catch(() => false)) { await x.click(); await wait(300); } };
    const settle = async () => { for (let i = 0; i < 15; i++) { await answer(); await close(); if (!(await page.locator("#okno .volby button").first().isVisible().catch(() => false))) break; } };

    await page.goto(base); await wait(3500);
    await shot("1-start");
    await btn("Start", { exact: true }).click(); await wait(1200);
    await shot("2-character");
    await btn("Next").click(); await wait(1000);
    await page.fill("#seme", "2027"); await btn("red rocks").click(); await btn(/^twenty neighbour/).click(); await wait(300);
    await btn("Start", { exact: true }).last().click(); await wait(2500);
    // let it run a little, but stop while it's still daylight on the first day
    await answer(); await page.click('[data-l=rychlost][data-n=" 3"]').catch(() => {});
    for (let i = 0; i < 6; i++) { await wait(1000); await answer(); }
    await page.click("[data-l=stop]").catch(() => {}); await wait(400);
    await settle(); await page.click("#me").catch(() => {}); await page.click("#plus").catch(() => {}); await wait(600); await settle(); await wait(400);
    await shot("3-settlement");
    await page.click("[data-o=lide]"); await wait(700);
    const tabs = /^(Deals|Plans|Stories|Gather|Speech|Beyond|What goes on)\b/;   // the panel's own buttons; the rest are people
    const names = await card.locator("button").allInnerTexts();
    const who = names.map(t => t.trim()).find(t => /^[A-Z][a-z]+$/.test(t) && !tabs.test(t));
    await card.locator("button", { hasText: new RegExp(`^${who}$`) }).first().click(); await wait(800);
    await shot("4-person");
    await close(); await settle();
    await page.click("[data-o=lide]"); await wait(700);
    await card.locator("button", { hasText: /^Deals/ }).click(); await wait(700);
    await card.locator("button", { hasText: /^Propose a new/ }).click(); await wait(700);
    await page.click("[data-dl=setreni]"); await wait(600);
    await card.locator("button", { hasText: /^Limit water/ }).click(); await wait(600);
    await card.locator("button", { hasText: /^6$/ }).click().catch(() => {}); await wait(400);
    await shot("5-deals");
  },
};
