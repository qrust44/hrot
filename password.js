/* Password & passphrase generator. Uses the browser's cryptographic random numbers. */
(function () {
  const root = document.getElementById("pw");
  if (!root) return;
  const $ = id => document.getElementById(id);
  const WORDS = window.EFF_WORDS || [];

  /* unbiased random integer in [0, n) */
  function rand(n) {
    const max = Math.floor(0x100000000 / n) * n, buf = new Uint32Array(1);
    do crypto.getRandomValues(buf); while (buf[0] >= max);
    return buf[0] % n;
  }

  let mode = "phrase";
  const SETS = { lo: "abcdefghijklmnopqrstuvwxyz", up: "ABCDEFGHIJKLMNOPQRSTUVWXYZ", dg: "0123456789", sy: "!@#$%^&*()-_=+[]{};:,.?/~" };
  const AMB = /[l1IO0o]/g;

  function phrase() {
    const n = +$("words").value, sep = $("sep").value, cap = $("cap").checked, num = $("num").checked;
    const w = Array.from({ length: n }, () => WORDS[rand(WORDS.length)]);
    const out = w.map(x => cap ? x[0].toUpperCase() + x.slice(1) : x);
    let bits = n * Math.log2(WORDS.length);
    if (num) { const i = rand(n); out[i] += rand(10); bits += Math.log2(10 * n); }
    return { value: out.join(sep), bits };
  }
  function password() {
    const len = +$("len").value;
    let pool = Object.keys(SETS).filter(k => $(k).checked).map(k => SETS[k]).join("");
    if ($("amb").checked) pool = pool.replace(AMB, "");
    if (!pool) { $("lo").checked = true; return password(); }
    // make sure every chosen character type appears at least once
    const sets = Object.keys(SETS).filter(k => $(k).checked).map(k => $("amb").checked ? SETS[k].replace(AMB, "") : SETS[k]);
    let v;
    do v = Array.from({ length: len }, () => pool[rand(pool.length)]).join("");
    while (len >= sets.length && !sets.every(s => [...v].some(c => s.includes(c))));
    return { value: v, bits: len * Math.log2(pool.length) };
  }

  function human(sec) {
    if (sec < 1) return "instantly";
    const U = [["seconds", 60], ["minutes", 60], ["hours", 24], ["days", 365.25], ["years", 1000], ["thousand years", 1000], ["million years", 1000], ["billion years", 1000]];
    let v = sec, i = 0;
    while (i < U.length - 1 && v >= U[i][1]) { v /= U[i][1]; i++; }
    if (i === U.length - 1 && v >= 1000) return "longer than the universe has existed, many times over";
    return `about ${v < 10 ? v.toFixed(1).replace(/\.0$/, "") : Math.round(v).toLocaleString("en")} ${U[i][0]}`;
  }
  const GUESSES = 1e11;

  function render() {
    const r = mode === "phrase" ? phrase() : password();
    const out = $("pw-value");
    out.textContent = r.value;
    out.classList.remove("pop"); void out.offsetWidth; out.classList.add("pop");
    const bits = Math.round(r.bits);
    const [label, cls] = bits < 45 ? ["Weak", "w0"] : bits < 60 ? ["Okay", "w1"] : bits < 75 ? ["Strong", "w2"] : ["Very strong", "w3"];
    $("pw-label").textContent = label;
    $("pw-label").className = "pw-l " + cls;
    $("pw-bits").textContent = `· ${bits} bits`;
    $("pw-bar").style.width = Math.min(100, bits / 100 * 100) + "%";
    $("pw-bar").className = cls;
    $("pw-time").textContent = human(Math.pow(2, r.bits) / 2 / GUESSES);
  }

  root.querySelectorAll("[data-mode]").forEach(b => b.addEventListener("click", () => {
    mode = b.dataset.mode;
    root.querySelectorAll("[data-mode]").forEach(x => x.setAttribute("aria-selected", String(x === b)));
    root.querySelectorAll(".pw-opts").forEach(o => (o.hidden = o.dataset.for !== mode));
    render();
  }));
  root.querySelectorAll(".pw-opts input, .pw-opts select").forEach(i => i.addEventListener("input", () => {
    $("o-words").textContent = $("words").value; $("o-len").textContent = $("len").value; render();
  }));
  $("pw-new").addEventListener("click", render);
  $("pw-copy").addEventListener("click", async () => {
    const v = $("pw-value").textContent, b = $("pw-copy");
    try { await navigator.clipboard.writeText(v); } catch (e) { const t = document.createElement("textarea"); t.value = v; document.body.appendChild(t); t.select(); try { document.execCommand("copy"); } catch (e2) {} t.remove(); }
    b.textContent = "Copied ✓"; setTimeout(() => (b.textContent = "Copy"), 1400);
  });
  render();
})();

/* Test your own: a rough strength estimate for a password the visitor types in, counted the way cracking tools guess.
   The password never leaves this function: nothing is stored or sent. */
(function () {
  const inp = document.getElementById("pwt-in"); if (!inp) return;
  const $ = id => document.getElementById(id);
  const WORDS = new Set(window.EFF_WORDS || []);
  // the most common passwords and words in leaked lists, English and Czech; matched anywhere in the password
  const COMMON = ("password passw0rd 123456 12345678 123456789 1234567890 qwerty qwertz azerty abc123 iloveyou admin letmein welcome monkey dragon " +
    "football baseball sunshine princess master shadow superman batman trustno1 starwars whatever freedom secret login hello pokemon minecraft " +
    "heslo heslo123 ahoj ahojky miluju milujute milacek lasko kocicka pejsek beruska sluníčko slunicko andulka zlaticko sparta slavia banik praha brno " +
    "ostrava cesko czech honza petr pavel tomas martin jakub lukas jana petra lucie tereza katka veronika michal david jirka").split(" ");
  const LEET = { "@": "a", "4": "a", "3": "e", "1": "i", "!": "i", "0": "o", "$": "s", "5": "s", "7": "t", "+": "t" };
  const ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm", "qwertzuiop", "yxcvbnm", "1234567890"];
  const pool = c => /[a-z]/.test(c) ? 26 : /[A-Z]/.test(c) ? 26 : /[0-9]/.test(c) ? 10 : 33;
  const lg = Math.log2;

  // the cheapest way to build the password from pieces; each piece costs the bits a cracker needs to guess it
  function estimate(pw) {
    const n = pw.length, low = pw.toLowerCase(), plain = [...low].map(c => LEET[c] || c).join("");
    const best = Array(n + 1).fill(Infinity), how = Array(n + 1).fill(null); best[0] = 0;
    for (let i = 0; i < n; i++) {
      if (best[i] === Infinity) continue;
      const add = (j, bits, why) => { if (best[i] + bits < best[j]) { best[j] = best[i] + bits; how[j] = { i, why }; } };
      add(i + 1, lg(pool(pw[i])), null);                                         // one character on its own
      for (let j = i + 3; j <= n; j++) {
        const raw = pw.slice(i, j), w = plain.slice(i, j), l = low.slice(i, j);
        const caps = raw !== l ? (raw === l[0].toUpperCase() + l.slice(1) ? 1 : 2) : 0;
        const leet = w !== l ? 1 : 0;
        const ci = COMMON.indexOf(w);
        if (ci >= 0) add(j, lg(ci + 2) + caps + leet, "a very common password or word");
        else if (WORDS.has(w)) add(j, 12.9 + caps + leet, `a dictionary word (${w})`);
        if (/^(19|20)\d\d$/.test(raw)) add(j, 7, "a year");
        if (/^(.)\1+$/.test(raw)) add(j, lg(pool(raw[0])) + lg(raw.length), "the same character over and over");
        const step = raw.charCodeAt(1) - raw.charCodeAt(0);
        if (Math.abs(step) === 1 && [...raw].every((c, k) => !k || raw.charCodeAt(k) - raw.charCodeAt(k - 1) === step)) add(j, 4 + lg(raw.length), "a run like abc or 123");
        if (ROWS.some(r => r.includes(l) || [...r].reverse().join("").includes(l))) add(j, 4 + lg(raw.length), "a row of keys next to each other");
      }
    }
    const why = []; for (let j = n; j > 0; j = how[j].i) if (how[j].why) why.unshift(how[j].why);
    return { bits: best[n], why: [...new Set(why)] };
  }

  function human(sec) {
    if (sec < 1) return "instantly";
    const U = [["seconds", 60], ["minutes", 60], ["hours", 24], ["days", 365.25], ["years", 1000], ["thousand years", 1000], ["million years", 1000], ["billion years", 1000]];
    let v = sec, i = 0;
    while (i < U.length - 1 && v >= U[i][1]) { v /= U[i][1]; i++; }
    if (i === U.length - 1 && v >= 1000) return "longer than the universe has existed, many times over";
    return `about ${v < 10 ? v.toFixed(1).replace(/\.0$/, "") : Math.round(v).toLocaleString("en")} ${U[i][0]}`;
  }
  function render() {
    const pw = inp.value;
    if (!pw) { $("pwt-label").textContent = "…"; $("pwt-label").className = "pw-l"; $("pwt-bits").textContent = ""; $("pwt-time").textContent = "…"; $("pwt-bar").style.width = "0"; $("pwt-why").innerHTML = ""; return; }
    const r = estimate(pw), bits = Math.round(r.bits);
    const [label, cls] = bits < 40 ? ["Weak", "w0"] : bits < 60 ? ["Okay", "w1"] : bits < 75 ? ["Strong", "w2"] : ["Very strong", "w3"];
    $("pwt-label").textContent = label; $("pwt-label").className = "pw-l " + cls;
    $("pwt-bits").textContent = `· about ${bits} bits`;
    $("pwt-bar").style.width = Math.min(100, bits) + "%"; $("pwt-bar").className = cls;
    $("pwt-time").textContent = human(Math.pow(2, r.bits) / 2 / 1e11);
    const tips = r.why.map(w => `It has ${w}.`);
    if (pw.length < 12) tips.push("It's short. Length beats clever symbols.");
    if (!tips.length) tips.push("No obvious patterns found. Make sure you don't use it anywhere else.");
    $("pwt-why").innerHTML = tips.map(t => `<li>${t.replace(/[<>&]/g, c => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" }[c]))}</li>`).join("");
  }
  inp.addEventListener("input", render);
  $("pwt-show").addEventListener("change", e => { inp.type = e.target.checked ? "text" : "password"; });
  window.qrPwTest = estimate;   // for the check script
})();
