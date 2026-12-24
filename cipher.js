/* Daily cipher: one short message a day, hidden with an old cipher, a different one each day of the week.
   Everyone gets the same puzzle on the same day. Progress stays in this browser (localStorage); nothing is sent. */
(function () {
  const root = document.getElementById("cy"); if (!root) return;
  const START = Date.UTC(2026, 11, 23);              // puzzle no. 1
  const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  // [message, where it's from]. Letters and spaces only.
  const MSG = [
    ["dont trust verify", "a Bitcoin saying"],
    ["cypherpunks write code", "Eric Hughes, A Cypherpunk's Manifesto, 1993"],
    ["what hath god wrought", "the first long-distance Morse telegram, Washington to Baltimore, 1844"],
    ["not your keys not your coins", "a Bitcoin saying"],
    ["veni vidi vici", "Julius Caesar, 47 BC, as told by Suetonius"],
    ["chancellor on brink of second bailout for banks", "the headline Satoshi Nakamoto put into Bitcoin's first block, 2009"],
    ["running bitcoin", "Hal Finney, the first tweet about Bitcoin, 2009"],
    ["if privacy is outlawed only outlaws will have privacy", "Phil Zimmermann, Why I Wrote PGP, 1991"],
    ["attack at dawn", "the classic example message in cryptography books"],
    ["use a different password everywhere", "a tip from this site"],
    ["information wants to be free", "Stewart Brand, the first Hackers Conference, 1984"],
    ["mr watson come here i want to see you", "Alexander Graham Bell, the first telephone call, 1876"],
    ["hello world", "the first program in The C Programming Language, 1978"],
    ["privacy is necessary for an open society in the electronic age", "Eric Hughes, A Cypherpunk's Manifesto, 1993"],
    ["tick tock next block", "a Bitcoin saying"],
    ["keep your seed on paper", "a tip from this site"],
    ["a peer to peer electronic cash system", "the title of the Bitcoin paper, 2008"],
    ["lock your sim card with a pin", "a tip from this site"],
    ["the enemy knows the system", "Claude Shannon's maxim, 1949"],
    ["check the checksum before you install", "a tip from this site"],
    ["stay humble stack sats", "a Bitcoin saying"],
    ["encrypt your disk", "a tip from this site"],
    ["free as in freedom", "the free software movement's motto"],
    ["turn on two factor login", "a tip from this site"],
    ["fix the money fix the world", "a Bitcoin saying"],
    ["update your phone", "a tip from this site"],
    ["i am not a number i am a free man", "The Prisoner, TV series, 1967"],
    ["read the source", "a tip from this site"],
    ["your data your rules", "a tip from this site"],
    ["back up before you upgrade", "a tip from this site"],
    ["the medium is the message", "Marshall McLuhan, Understanding Media, 1964"],
  ];
  const KEYS = ["SEED", "HROT", "SATS", "NODE", "KEYS", "BYTE", "COIN"];
  const caesar = (s, k) => s.replace(/[A-Z]/g, c => A[(A.indexOf(c) + k + 26) % 26]);
  const atbash = s => s.replace(/[A-Z]/g, c => A[25 - A.indexOf(c)]);
  const MORSE = { A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.", G: "--.", H: "....", I: "..", J: ".---", K: "-.-", L: ".-..", M: "--", N: "-.", O: "---", P: ".--.", Q: "--.-", R: ".-.", S: "...", T: "-", U: "..-", V: "...-", W: ".--", X: "-..-", Y: "-.--", Z: "--.." };
  const vig = (s, key) => { let j = 0; return s.replace(/[A-Z]/g, c => A[(A.indexOf(c) + A.indexOf(key[j++ % key.length])) % 26]); };
  const rail = (s, n) => { const t = s.replace(/ /g, ""), rows = Array.from({ length: n }, () => ""); let r = 0, d = 1; for (const c of t) { rows[r] += c; if (n > 1) { if (r === 0) d = 1; else if (r === n - 1) d = -1; r += d; } } return rows.join("").match(/.{1,5}/g).join(" "); };
  const POLY = "ABCDEFGHIKLMNOPQRSTUVWXYZ";   // 5 x 5, I and J share a square
  const polybius = s => s.split(" ").map(w => [...w].map(c => { const i = POLY.indexOf(c === "J" ? "I" : c); return `${Math.floor(i / 5) + 1}${i % 5 + 1}`; }).join(" ")).join(" / ");

  // one cipher for each day of the week, from easy on Monday to harder at the weekend
  const KIND = {
    1: { name: "Caesar, shift given", how: "Every letter was moved forward in the alphabet by the same number of places. Move each one back.", make: (m, d) => { const k = 3 + d % 8; return { c: caesar(m, k), extra: `Each letter was moved <b>${k}</b> places forward.`, k }; } },
    2: { name: "Atbash", how: "The alphabet turned around: A is Z, B is Y, C is X, and so on. The same step hides and reveals.", make: m => ({ c: atbash(m) }) },
    3: { name: "Morse code", how: "Dots and dashes for each letter, a space between letters, a slash between words. Made for the telegraph in the 1830s and 40s.", make: m => ({ c: m.split(" ").map(w => [...w].map(c => MORSE[c]).join(" ")).join(" / ") }) },
    4: { name: "Polybius square", how: "A 5 × 5 grid of the alphabet (I and J share a square). Each letter becomes two digits: its row, then its column. Greek, about 150 BC.", make: m => ({ c: polybius(m) }) },
    5: { name: "Caesar, shift unknown", how: "Like Monday's, but you don't get the number. Look for short words: a one-letter word is usually A or I, and E is the most common letter in English.", make: (m, d) => { const k = 4 + (d * 7) % 19; return { c: caesar(m, k), k }; } },
    6: { name: "Vigenère", how: "Caesar with a key word: each letter is shifted by the matching letter of the key (A = 0, B = 1 …), and the key repeats. Spaces don't use up the key. It was called unbreakable for three hundred years.", make: (m, d) => { const key = KEYS[d % KEYS.length]; return { c: vig(m, key), extra: `The key is <b>${key}</b>.`, key }; } },
    0: { name: "Rail fence", how: "The letters were written in a zigzag over a few rows and then read row by row. Spaces were taken out and the result cut into groups of five.", make: (m, d) => { const n = 2 + d % 2; return { c: rail(m, n), extra: `<b>${n}</b> rows.`, n }; } },
  };

  const local0 = d => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const today = Math.floor((local0(new Date()) - START) / 864e5) + 1;
  const norm = s => s.toUpperCase().replace(/[^A-Z]/g, "").replace(/J/g, "I");
  const LS = "qr:cipher";
  const load = () => { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch (e) { return {}; } };
  const save = s => { try { localStorage.setItem(LS, JSON.stringify(s)); } catch (e) {} };
  let st = load(); st.done = st.done || {}; st.hints = st.hints || {};
  let day = Math.max(1, today);

  // the hidden phrase of the month: every day solved in that month uncovers some of its letters
  const TAJ = ["not your keys not your coins", "privacy is not a crime", "run your own node", "dont trust verify", "stack sats",
    "self custody", "encrypt everything", "open source wins", "twenty one million", "cash is freedom", "low time preference", "own your data"];
  st.taj = st.taj || {};
  function month(n) {
    const d = new Date(START + (n - 1) * 864e5), y = d.getUTCFullYear(), m = d.getUTCMonth();
    const key = y * 12 + m, phrase = TAJ[key % TAJ.length].toUpperCase();
    const days = []; for (let i = 1; i <= new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); i++) {
      const k = Math.floor((Date.UTC(y, m, i) - START) / 864e5) + 1; if (k >= 1) days.push(k); }
    const letters = [...phrase].map((c, i) => ({ c, i })).filter(o => o.c !== " ");
    // spread the letters over the month's days in a fixed shuffled order
    const order = letters.map((o, j) => ({ o, r: (j * 7919 + key * 104729) % 1009 })).sort((a, b) => a.r - b.r).map(x => x.o);
    const owner = {}; order.forEach((o, j) => owner[o.i] = days[j % days.length]);
    return { key, phrase, days, owner, name: d.toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }) };
  }
  function tajHTML(n) {
    const M = month(n), solved = st.taj[M.key];
    const shown = i => solved || (st.done[M.owner[i]] && !st.done[M.owner[i]].shown);
    const words = M.phrase.split(" "); let i = 0;
    const grid = words.map(w => `<span class="cy-tw">${[...w].map(c => { const k = i++; return `<b class="${shown(k) ? "on" : ""}">${shown(k) ? c : ""}</b>`; }).join("")}</span>`).join(""); 
    const open = Object.keys(M.owner).filter(k => shown(+k)).length, all = Object.keys(M.owner).length;
    return `<div class="cy-taj"><p class="cy-hk">The hidden phrase of ${M.name}</p>
      <div class="cy-grid" role="img" aria-label="${solved ? M.phrase.toLowerCase() : `${open} of ${all} letters uncovered`}">${grid}</div>
      ${solved ? `<p class="cy-msg">Solved. ${M.phrase.toLowerCase()}.</p>` : `<p class="muted">Each day you solve this month uncovers ${Math.ceil(all / M.days.length)} letter${Math.ceil(all / M.days.length) > 1 ? "s" : ""}. Got it already? Guess.</p>
      <form class="cy-form cy-tg" id="cy-tg" autocomplete="off"><label class="td-in"><span class="sr-only">The phrase</span><input type="text" id="cy-tin" spellcheck="false" autocapitalize="off" placeholder="The whole phrase"></label><button class="btn small" type="submit">Guess</button></form>
      <p class="cy-msg" id="cy-tmsg" aria-live="polite"></p>`}</div>`;
  }

  function puzzle(n) {
    const date = new Date(START + (n - 1) * 864e5);
    const wd = date.getUTCDay();
    const [msg, by] = MSG[(n * 11) % MSG.length];
    const M = msg.toUpperCase();
    const p = KIND[wd].make(M, n);
    return { n, date, wd, kind: KIND[wd], msg: M, by, ...p };
  }

  // helpers that show how a cipher works without doing the work for you
  function helper(p) {
    if (p.wd === 1 || p.wd === 5 || p.wd === 6) {
      return `<div class="cy-help"><p class="cy-hk">Shift the alphabet</p><label class="cy-shift">Shift <input type="range" min="0" max="25" value="${p.wd === 1 ? p.k : 0}" id="cy-k"> <b id="cy-kv"></b></label><div class="cy-strip" id="cy-strip"></div><p class="muted">Top row: a letter in the message. Bottom row: what it stands for at this shift.</p></div>`;
    }
    if (p.wd === 2) return `<div class="cy-help"><p class="cy-hk">The turned alphabet</p><div class="cy-strip">${[...A].map(c => `<span><b>${c}</b><i>${atbash(c)}</i></span>`).join("")}</div></div>`;
    if (p.wd === 3) return `<div class="cy-help"><p class="cy-hk">Morse table</p><div class="cy-morse">${[...A].map(c => `<span><b>${c}</b><i>${MORSE[c]}</i></span>`).join("")}</div></div>`;
    if (p.wd === 4) return `<div class="cy-help"><p class="cy-hk">The square</p><table class="cy-poly"><tr><td aria-hidden="true"></td>${[1, 2, 3, 4, 5].map(i => `<th>${i}</th>`).join("")}</tr>${[0, 1, 2, 3, 4].map(r => `<tr><th>${r + 1}</th>${[0, 1, 2, 3, 4].map(c => `<td>${POLY[r * 5 + c] === "I" ? "I/J" : POLY[r * 5 + c]}</td>`).join("")}</tr>`).join("")}</table></div>`;
    return `<div class="cy-help"><p class="cy-hk">How a zigzag looks</p><pre class="cy-rail">W . . . E . . . C . . . R . .
. E . R . D . S . O . E . E .
. . A . . . I . . . V . . . D</pre><p class="muted">“WE ARE DISCOVERED” over three rows is read as WECR + ERDSOEE + AIVD. To undo it, count how many letters fall on each row, cut the message into those pieces and fill the zigzag back in.</p></div>`;
  }

  function streak() {
    let s = 0; for (let n = today; n >= 1; n--) { if (st.done[n] && st.done[n].onDay) s++; else if (n !== today) break; }
    return s;
  }

  function render() {
    const p = puzzle(day), done = st.done[day], hints = st.hints[day] || 0, isToday = day === today;
    const dstr = p.date.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
    root.innerHTML = `
      <div class="cy-top">
        <button type="button" class="btn small ghost" id="cy-prev" ${day <= 1 ? "disabled" : ""} aria-label="The day before">◀</button>
        <div class="cy-no"><b>No. ${day}</b><span>${dstr}${isToday ? " · today" : ""}</span></div>
        <button type="button" class="btn small ghost" id="cy-next" ${day >= today ? "disabled" : ""} aria-label="The next day">▶</button>
      </div>
      <p class="cy-kind"><span class="cy-tag">${p.kind.name}</span>${p.extra ? " " + p.extra : ""}</p>
      <p class="cy-code" id="cy-code" tabindex="0" aria-label="The message">${p.c.includes(" / ") ? p.c.split(" / ").map(w => `<span class="cy-w">${w}</span>`).join(" / ") : p.c}</p>
      ${done ? `<div class="cy-win"><p class="cy-hk">${done.shown ? "The answer" : "Solved"}</p><p class="cy-ans">${p.msg.toLowerCase()}</p><p class="muted">— ${p.by}</p>
          <div class="btn-row"><button type="button" class="btn small" id="cy-share">Copy my result</button></div></div>`
        : `<form class="cy-form" id="cy-form" autocomplete="off"><label class="td-in"><span>Your answer</span><input type="text" id="cy-in" spellcheck="false" autocapitalize="off"></label>
          <div class="btn-row"><button class="btn small" type="submit">Check</button><button class="btn small ghost" type="button" id="cy-hint">${hints === 0 ? "How does it work?" : hints === 1 ? "Show the first word" : "Show me the answer"}</button></div>
          <p class="cy-msg" id="cy-msg" aria-live="polite"></p></form>`}
      ${hints >= 1 && !done ? `<p class="cy-how">${p.kind.how}${p.wd === 5 && hints >= 2 ? ` The shift is <b>${p.k}</b>.` : ""}</p>` : ""}
      ${hints >= 2 && !done ? `<p class="cy-how">The first word is <b>${p.msg.split(" ")[0].toLowerCase()}</b>.</p>` : ""}
      ${helper(p)}
      <p class="cy-stat">${streak() ? `Days in a row: <b>${streak()}</b> · ` : ""}Solved: <b>${Object.values(st.done).filter(d => !d.shown).length}</b>${isToday ? ` · <span id="cy-next-in"></span>` : ""}</p>
      ${tajHTML(day)}`;
    wire(p);
  }

  function wire(p) {
    const q = id => document.getElementById(id);
    q("cy-prev").onclick = () => { day--; render(); };
    q("cy-next").onclick = () => { day++; render(); };
    const k = q("cy-k");
    if (k) { const draw = () => { q("cy-kv").textContent = k.value; q("cy-strip").innerHTML = [...A].map(c => `<span><b>${c}</b><i>${caesar(c, -k.value)}</i></span>`).join(""); }; k.oninput = draw; draw(); }
    const f = q("cy-form");
    if (f) {
      f.onsubmit = e => {
        e.preventDefault();
        const v = norm(q("cy-in").value);
        if (!v) return;
        if (v === norm(p.msg)) {
          st.done[day] = { onDay: day === today, hints: st.hints[day] || 0 }; save(st);
          if (window.qrAch) { qrAch.unlock("cipher"); if (streak() >= 7) qrAch.unlock("cipher7"); }
          render();
        } else {
          const ok = [...v].filter((c, i) => c === norm(p.msg)[i]).length;
          q("cy-msg").textContent = ok > norm(p.msg).length / 2 ? "Close: most letters are right." : "Not yet. Try again.";
        }
      };
      q("cy-hint").onclick = () => {
        const h = (st.hints[day] || 0) + 1;
        if (h >= 3) { st.done[day] = { shown: true }; }
        else st.hints[day] = h;
        save(st); render();
      };
    }
    const tg = q("cy-tg");
    if (tg) tg.onsubmit = e => {
      e.preventDefault();
      const M = month(day);
      if (norm(q("cy-tin").value) === norm(M.phrase)) { st.taj[M.key] = true; save(st); if (window.qrAch) qrAch.unlock("tajenka"); render(); }
      else q("cy-tmsg").textContent = "Not that. More letters come with every day you solve.";
    };
    const sh = q("cy-share");
    if (sh) sh.onclick = () => {
      const d = st.done[day], txt = `Hrot daily cipher no. ${day}: ${d.shown ? "gave up" : "solved" + (d.hints ? ` with ${d.hints} hint${d.hints > 1 ? "s" : ""}` : " without hints")} 🔐\nhttps://hrot.org/cipher.html`;
      (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => { sh.textContent = "Copied"; }, () => { sh.textContent = "Couldn't copy"; });
    };
    const ni = q("cy-next-in");
    if (ni) { const tick = () => { const now = new Date(), m = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - now; const h = Math.floor(m / 36e5), mi = Math.floor(m / 6e4) % 60; ni.textContent = `next one in ${h} h ${mi} min`; }; tick(); clearInterval(window.__cyT); window.__cyT = setInterval(tick, 30000); }
  }

  if (today < 1) { root.innerHTML = '<p class="muted">The first cipher comes out on 23 December 2026.</p>'; return; }
  render();
  window.qrCipher = { puzzle, MSG, KIND, norm };   // for the check script
})();
