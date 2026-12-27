// Kujon: Today, subjects, ways to study and the calendar, with the two example subjects it starts with.
module.exports = {
  scheme: "dark",
  init: () => { try { sessionStorage.setItem("kujon.intro", "1"); } catch (_) {} },
  async run({ page, base, wait, shot }) {
    const tab = async h => { await page.click(`nav a[href="#${h}"]`); await wait(700); await page.evaluate(() => scrollTo(0, 0)); await wait(300); };
    await page.goto(base); await wait(3000);
    await shot("1-today");
    await tab("predmety"); await shot("2-subjects");
    await tab("penal"); await shot("3-study");
    await tab("kalendar"); await shot("4-calendar");
  },
};
