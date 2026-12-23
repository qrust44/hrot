/* Bitcoin timeline: the list is plain HTML; this turns it into one card at a time with arrows, keys, swipe and a year track. */
(function () {
  const root = document.getElementById("tl"); if (!root) return;
  const items = [...root.querySelectorAll(".tl-list > li")], track = document.getElementById("tl-track"), n = document.getElementById("tl-n");
  const prev = document.getElementById("tl-prev"), next = document.getElementById("tl-next");
  root.classList.add("on");
  const years = [...new Set(items.map(li => li.dataset.y))];
  track.innerHTML = years.map(y => `<button type="button" tabindex="-1" data-y="${y}">${y}</button>`).join("");
  items.forEach((li, k) => { li.id = li.id || "e" + (k + 1); });
  let i = Math.max(0, items.findIndex(li => "#" + li.id === location.hash));
  let seen = new Set();
  function go(k, dir) {
    i = Math.max(0, Math.min(items.length - 1, k));
    items.forEach((li, j) => { li.hidden = j !== i; li.classList.toggle("in-r", j === i && dir > 0); li.classList.toggle("in-l", j === i && dir < 0); });
    n.textContent = `${i + 1} / ${items.length}`;
    prev.disabled = i === 0; next.disabled = i === items.length - 1;
    track.querySelectorAll("button").forEach(b => b.classList.toggle("now", b.dataset.y === items[i].dataset.y));
    seen.add(i); if (seen.size === items.length && window.qrAch) qrAch.unlock("timeline");
    history.replaceState(null, "", "#" + items[i].id);
  }
  prev.onclick = () => go(i - 1, -1); next.onclick = () => go(i + 1, 1);
  track.onclick = e => { const y = e.target.dataset && e.target.dataset.y; if (y) { const k = items.findIndex(li => li.dataset.y === y); go(k, k > i ? 1 : -1); } };
  document.addEventListener("keydown", e => {
    if (/input|textarea|select/i.test(document.activeElement.tagName) || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "ArrowRight") { go(i + 1, 1); e.preventDefault(); } else if (e.key === "ArrowLeft") { go(i - 1, -1); e.preventDefault(); }
  });
  let sx = null;
  root.addEventListener("touchstart", e => { sx = e.touches[0].clientX; }, { passive: true });
  root.addEventListener("touchend", e => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) go(i + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1); sx = null; });
  go(i, 0);
  // a link to another card on this same page (the glossary, a shared link) only changes the hash
  addEventListener("hashchange", () => { const k = items.findIndex(li => "#" + li.id === location.hash); if (k >= 0 && k !== i) go(k, k > i ? 1 : -1); });
})();
