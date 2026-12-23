/* "Try it here": a button with data-demo="URL" opens that project's live demo over the page.
   The demo loads only when you click, from the project's own site (hraz.hrot.org); nothing else is fetched. */
(function () {
  const btns = document.querySelectorAll("[data-demo]"); if (!btns.length) return;
  let dlg;
  function open(btn) {
    if (!dlg) {
      dlg = document.createElement("dialog"); dlg.className = "demo-dlg";
      dlg.innerHTML = '<div class="demo-bar"><b class="demo-t"></b><span class="demo-hint muted">Nothing is installed; it\'s the real extension running on a web page.</span>' +
        '<a class="btn small ghost demo-new" target="_blank" rel="noopener">Open in a new tab</a><button class="btn small demo-x" type="button">Close</button></div>' +
        '<iframe title="Live demo" loading="lazy"></iframe>';
      document.body.appendChild(dlg);
      dlg.querySelector(".demo-x").onclick = () => dlg.close();
      dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
      dlg.addEventListener("close", () => { document.documentElement.classList.remove("demo-open"); if (dlg._from) dlg._from.focus(); });
    }
    const url = btn.dataset.demo, f = dlg.querySelector("iframe");
    dlg.querySelector(".demo-t").textContent = btn.dataset.demoTitle || "Live demo";
    dlg.querySelector(".demo-new").href = url;
    if (f.getAttribute("src") !== url) f.setAttribute("src", url);
    dlg._from = btn;
    document.documentElement.classList.add("demo-open");
    dlg.showModal();
  }
  btns.forEach(b => b.addEventListener("click", e => { e.preventDefault(); open(b); }));
})();
