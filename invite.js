/* Hidden Hraz invite card: a pixel card drawn on a canvas, downloaded as a PNG. Nothing is sent anywhere. */
(function () {
  const c = document.getElementById("inv-c"); if (!c) return;
  const $ = id => document.getElementById(id), x = c.getContext("2d");
  const THEME = { lake: ["#0d2340", "#2468c2", "#9fd0ff"], night: ["#0b0b14", "#3b3f8f", "#c9c2ff"], moss: ["#10241a", "#2f7a4f", "#bdf0c9"] };
  let theme = "lake";
  const icon = new Image(); icon.src = "assets/projects/hraz/toolbar32.png";
  const font = new FontFace("Pixelify Sans", "url(assets/projects/hraz/pixelify-sans-latin-600-normal.woff2)", { weight: "600" });
  font.load().then(f => { document.fonts.add(f); draw(); }).catch(draw);
  icon.onload = draw;

  function wrap(t, w) { const out = []; let line = ""; for (const word of t.split(" ")) { const tr = line ? line + " " + word : word; if (x.measureText(tr).width > w && line) { out.push(line); line = word; } else line = tr; } if (line) out.push(line); return out; }
  function draw() {
    const [bg, mid, hi] = THEME[theme], W = c.width, H = c.height, P = 10;
    x.imageSmoothingEnabled = false;
    x.fillStyle = bg; x.fillRect(0, 0, W, H);
    // water and a dam of pixel logs along the bottom
    for (let i = 0; i < W / P; i++) for (let j = 0; j < 6; j++) { x.fillStyle = (i + j * 3) % 7 ? mid : hi; x.globalAlpha = 0.18 + j * 0.05; x.fillRect(i * P, H - 60 + j * P, P, P); }
    x.globalAlpha = 1;
    for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? "#8a5a2b" : "#a8723a"; x.fillRect(W - 250 + i * 20, H - 100, 18, 70); x.fillStyle = "#5c3a1a"; x.fillRect(W - 250 + i * 20, H - 100, 18, 6); }
    // frame
    x.fillStyle = hi; [[0, 0, W, 6], [0, H - 6, W, 6], [0, 0, 6, H], [W - 6, 0, 6, H]].forEach(r => x.fillRect(...r));
    if (icon.complete && icon.naturalWidth) x.drawImage(icon, 30, 28, 64, 64);
    const ff = "'Pixelify Sans', monospace";
    x.fillStyle = hi; x.font = `600 18px ${ff}`; x.fillText("YOU'RE INVITED", 110, 50);
    x.fillStyle = "#fff"; x.font = `600 40px ${ff}`;
    const to = $("inv-to").value.trim();
    x.fillText(to ? `${to}, try Hraz` : "Try Hraz", 110, 90);
    x.font = `600 20px ${ff}`; x.fillStyle = "#e8eef7";
    const msg = $("inv-msg").value.trim() || "A pause before the sites that eat your time.";
    wrap(msg, W - 150).slice(0, 3).forEach((l, i) => x.fillText(l, 40, 150 + i * 28));
    const from = $("inv-from").value.trim();
    if (from) { x.fillStyle = hi; x.font = `600 18px ${ff}`; x.fillText("— " + from, 40, 150 + 3 * 28); }
    x.fillStyle = "#fff"; x.font = `600 16px ${ff}`; x.fillText("hraz.hrot.org  ·  free, no subscription", 40, H - 22);
  }
  $("inv").addEventListener("input", draw);
  document.querySelectorAll("[data-t]").forEach(b => b.addEventListener("click", () => {
    theme = b.dataset.t; document.querySelectorAll("[data-t]").forEach(o => o.setAttribute("aria-pressed", o === b)); draw();
  }));
  $("inv-png").addEventListener("click", () => {
    const a = document.createElement("a"); a.download = "hraz-invite.png"; a.href = c.toDataURL("image/png"); a.click();
    if (window.qrAch) qrAch.unlock("invite");
  });
  $("inv-copy").addEventListener("click", async e => {
    try { await navigator.clipboard.writeText("https://hraz.hrot.org/"); e.target.textContent = "Copied ✓"; } catch (err) { e.target.textContent = "hraz.hrot.org"; }
  });
  draw();
})();
