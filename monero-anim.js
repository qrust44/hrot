/* How Monero hides a payment: three short animated scenes on a canvas (who sends, who receives, how much).
   The caption under the canvas says the same thing in words, for screen readers and for reduced motion. */
(function () {
  const box = document.getElementById("xa"); if (!box) return;
  const c = box.querySelector("canvas"), x = c.getContext("2d"), cap = box.querySelector(".xa-cap");
  const W = c.width, H = c.height, OR = "#f26822", GR = "#4a4a4a", FG = "#e8e8e8", DIM = "#8a8a8a";
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const font = (s, w = 400) => `${w} ${s}px ui-monospace, Menlo, Consolas, monospace`;
  const ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
  const lerp = (a, b, t) => a + (b - a) * t;
  // a fixed pseudo-random so the decoys don't jump around between frames
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const DOTS = []; for (let i = 0; i < 60; i++) DOTS.push({ x: 40 + (i % 12) * 22 + rnd() * 6, y: 70 + Math.floor(i / 12) * 34 + rnd() * 8 });
  const RING = []; while (RING.length < 15) { const k = Math.floor(rnd() * 60); if (k !== 27 && !RING.includes(k)) RING.push(k); }
  const ME = 27;
  const hex = n => { let s = ""; for (let i = 0; i < n; i++) s += "0123456789abcdef"[Math.floor(rnd() * 16)]; return s; };
  const ADDR = [hex(10), hex(10), hex(10)];

  function txt(s, X, Y, col = FG, size = 13, w = 400, al = "left") { x.fillStyle = col; x.font = font(size, w); x.textAlign = al; x.fillText(s, X, Y); }
  function dot(X, Y, r, col) { x.beginPath(); x.arc(X, Y, r, 0, 7); x.fillStyle = col; x.fill(); }

  const SCENES = [
    { name: "Who sends", len: 9, caps: [
      [0, "Every coin ever received sits on the chain as an output. One of them is yours."],
      [2, "To pay, your wallet picks 15 other outputs from the chain as decoys."],
      [4.2, "All 16 go into one ring signature. It proves one of them is spending, without saying which."],
      [6.5, "From outside, every member of the ring looks exactly the same. Nobody can point at yours."]],
      draw(t) {
        const cx = 500, cy = 150, R = 80;
        txt("the chain", 40, 44, DIM, 12);
        const gather = ease((t - 4.2) / 1.6), blend = ease((t - 6.5) / 1);
        DOTS.forEach((d, i) => {
          const k = i === ME ? 15 : RING.indexOf(i);
          let col = GR, X = d.x, Y = d.y;
          if (i === ME) col = OR;
          if (k >= 0 && t > 2 + k * 0.12) col = i === ME ? OR : "#9a9a9a";
          if (k >= 0) { const a = k / 16 * Math.PI * 2 - Math.PI / 2; X = lerp(d.x, cx + Math.cos(a) * R, gather); Y = lerp(d.y, cy + Math.sin(a) * R, gather); }
          if (k >= 0 && blend > 0) col = i === ME ? (blend > 0.5 ? "#9a9a9a" : OR) : "#9a9a9a";
          dot(X, Y, k >= 0 ? 7 : 5, col);
        });
        if (t < 6.5) txt("yours", DOTS[ME].x, DOTS[ME].y - 12, OR, 11, 400, "center");
        if (gather > 0) { x.globalAlpha = gather; x.strokeStyle = DIM; x.setLineDash([3, 4]); x.beginPath(); x.arc(cx, cy, R, 0, 7); x.stroke(); x.setLineDash([]);
          txt("ring of 16", cx, cy + 4, FG, 13, 600, "center"); x.globalAlpha = 1; }
        if (blend > 0.5) { x.globalAlpha = ease((blend - 0.5) * 2); txt("which one paid? any of them", cx, cy + R + 34, OR, 12, 400, "center"); x.globalAlpha = 1; }
      } },
    { name: "Who receives", len: 9, caps: [
      [0, "You share one address, for example on a website for donations."],
      [1.8, "Each sender's wallet turns it into a brand new one-time address for that single payment."],
      [5, "On the chain, three payments to you look like payments to three strangers."],
      [7, "Only your wallet recognises them as yours, with your private view key."]],
      draw(t) {
        x.strokeStyle = OR; x.lineWidth = 2; x.strokeRect(220, 26, 200, 36); x.lineWidth = 1;
        txt("your address", 320, 49, OR, 13, 600, "center");
        ["Alice", "Bob", "Carol"].forEach((n, i) => {
          const X = 90 + i * 230, s = ease((t - 1.8 - i * 0.9) / 1.2);
          txt(n, X, 120, FG, 13, 600, "center");
          if (s > 0) {
            x.strokeStyle = DIM; x.setLineDash([3, 4]); x.beginPath(); x.moveTo(X, 130); x.lineTo(X, lerp(130, 205, s)); x.stroke(); x.setLineDash([]);
            x.globalAlpha = s; x.strokeStyle = GR; x.strokeRect(X - 75, 212, 150, 30);
            const mine = t > 7;
            txt(ADDR[i], X, 232, mine ? OR : FG, 12, 400, "center"); x.globalAlpha = 1;
            if (mine) txt("yours ✓", X, 262, OR, 11, 400, "center");
          }
        });
        if (t > 5 && t < 7) { x.globalAlpha = ease((t - 5) / 0.6); txt("three unrelated addresses?", 320, 285, DIM, 12, 400, "center"); x.globalAlpha = 1; }
      } },
    { name: "How much", len: 8, caps: [
      [0, "A payment has amounts: what goes in, what goes out, and the fee."],
      [2, "The amounts are encrypted (RingCT). On the chain they're just noise."],
      [4.5, "The network can still check that what went in equals what came out plus the fee."],
      [6.2, "So nobody can create money out of thin air, and nobody ever sees the numbers."]],
      draw(t) {
        const hide = ease((t - 2) / 1.4), ok = ease((t - 4.5) / 1);
        const rows = [["in", "2.5", 60, 120], ["out", "1.8", 380, 90], ["out", "0.69", 380, 150], ["fee", "0.01", 380, 210]];
        rows.forEach(([k, v, X, Y], i) => {
          x.strokeStyle = GR; x.strokeRect(X, Y - 22, 200, 36);
          txt(k, X + 12, Y + 1, DIM, 12);
          const scr = hex(8); seed += i;   // a fresh scramble each frame looks like noise
          txt(hide < 0.5 ? v + " XMR" : "▒▒▒▒ " + scr.slice(0, 6), X + 188, Y + 1, hide < 0.5 ? FG : DIM, 13, 600, "right");
        });
        x.strokeStyle = DIM; x.beginPath(); x.moveTo(260, 116); x.lineTo(380, 86); x.moveTo(260, 116); x.lineTo(380, 146); x.moveTo(260, 116); x.lineTo(380, 206); x.stroke();
        if (ok > 0) { x.globalAlpha = ok; txt("in = out + fee  ✓", 160, 250, OR, 15, 600, "center"); txt("checked without seeing a single number", 160, 274, DIM, 12, 400, "center"); x.globalAlpha = 1; }
      } }
  ];

  let si = 0, t0 = performance.now(), paused = still, frame = 0;
  const tabs = box.querySelectorAll("[data-s]");
  function caption(t) { const s = SCENES[si]; let txtc = s.caps[0][1]; s.caps.forEach(([at, m]) => { if (t >= at) txtc = m; }); if (cap.textContent !== txtc) cap.textContent = txtc; }
  function show(i) { si = i; t0 = performance.now(); tabs.forEach((b, k) => b.setAttribute("aria-pressed", k === i)); if (still) render(SCENES[si].len); }
  function render(t) {
    seed = 7 + Math.floor(t * 6);           // the scramble changes a few times a second
    x.clearRect(0, 0, W, H); SCENES[si].draw(t);
    if (still) cap.textContent = SCENES[si].caps.map(a => a[1]).join(" "); else caption(t);
    seed = 7;
  }
  function loop(now) {
    let t = (now - t0) / 1000;
    if (t > SCENES[si].len + 1.5) { show((si + 1) % SCENES.length); t = 0; }
    render(t); frame = requestAnimationFrame(loop);
  }
  tabs.forEach((b, i) => b.addEventListener("click", () => show(i)));
  // only animate while the canvas is on screen
  new IntersectionObserver(es => es.forEach(e => {
    cancelAnimationFrame(frame);
    if (e.isIntersecting && !still) { t0 = performance.now(); frame = requestAnimationFrame(loop); }
  })).observe(c);
  show(0); render(still ? SCENES[0].len : 0);
})();
