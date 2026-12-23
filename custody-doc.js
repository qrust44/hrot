/* The Self-custody chapter to print or download, made in advance in the plain white house style (tools/doc, tools/custody).
   Printing opens the same PDF, so the paper copy is exactly the downloaded one. */
(function () {
  if (!window.QRX) return;
  const host = document.getElementById("cu-x"); if (!host) return;
  const file = ext => `assets/texts/self-custody.${ext}`;
  QRX.bar(host, {
    id: "custody", name: "self-custody", formats: ["pdf", "docx", "odt"],
    print: () => window.open(file("pdf"), "_blank", "noopener"),
    extra: Object.fromEntries([["pdf", "PDF"], ["docx", "Word (.docx)"], ["odt", "LibreOffice Writer (.odt)"]].map(([ext, label]) => [ext, {
      label: () => label,
      make: async () => { const r = await fetch(file(ext)); if (!r.ok) throw new Error(r.status); return { blob: await r.blob(), ext }; },
    }])),
  });
})();
