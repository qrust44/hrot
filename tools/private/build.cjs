// Builds the private Japan plan page: markdown -> HTML, then AES-256-GCM with a key from the password (PBKDF2-SHA256).
// Only the ciphertext goes into the site. Usage: node build.cjs plan.md out.html "password"
const fs = require("fs"), crypto = require("crypto");
const [, , src, out, pass] = process.argv;
if (!pass) { console.error("usage: node build.cjs plan.md out.html password"); process.exit(1); }
let md = fs.readFileSync(src, "utf8").replace(/\r/g, "");
// "%tasks N" on a line of its own: number the tasks from N, so ticks saved for an older plan don't land on new tasks
let task0 = 0; md = md.replace(/^%tasks (\d+)\n/m, (m, n) => { task0 = +n; return ""; });

const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const inline = s => {
  s = esc(s.replace(/\\~/g, "~"));
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, u) => u[0] === "#" ? `<a href="${u}">${t}</a>` : `<a href="${u}" rel="noopener noreferrer" target="_blank">${t}</a>`);
  s = s.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  s = s.replace(/(^|[\s(])([\w.+-]+@[\w-]+(?:\.[\w-]+)+)/g, '$1<a href="mailto:$2">$2</a>');
  return s;
};
const slug = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

let task = task0;
// files to download, inside the encrypted page only: node build.cjs plan.md out.html password file.odt file.docx
const MIME = { odt: "application/vnd.oasis.opendocument.text", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", pdf: "application/pdf" };
function files() {
  const fl = process.argv.slice(5); if (!fl.length) return "";
  return `<h3>Plán ke stažení</h3>\n<div class="dl">` + fl.map(f => { const n = require("path").basename(f), x = n.split(".").pop(), b = fs.readFileSync(f);
    return `<a download="${esc(n)}" href="data:${MIME[x] || "application/octet-stream"};base64,${b.toString("base64")}">${x.toUpperCase()} <small>${Math.round(b.length / 1024)} kB</small></a>`; }).join("") + `</div>\n`;
}
function block(lines) {   // markdown lines (no ## / ###) -> html
  let h = "", i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    if (l.startsWith("#### ")) { h += `<h3>${inline(l.slice(5))}</h3>\n`; i++; continue; }
    if (l.startsWith("|")) {
      const rows = []; while (i < lines.length && lines[i].startsWith("|")) rows.push(lines[i++]);
      const cells = r => r.replace(/^\||\|$/g, "").split("|").map(c => c.trim());
      const head = cells(rows[0]), body = rows.slice(2).map(cells), blank = head.every(c => !c);
      h += `<div class="tw"><table${blank ? ' class="kv"' : ""}>` + (blank ? "" : `<thead><tr>${head.map(c => `<th scope="col">${inline(c)}</th>`).join("")}</tr></thead>`) +
        `<tbody>${body.map(r => `<tr>${r.map((c, j) => blank && j === 0 ? `<th scope="row">${inline(c)}</th>` : `<td${blank ? "" : ` data-l="${esc(head[j].replace(/\*\*/g, ""))}"`}>${inline(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>\n`;
      continue;
    }
    if (/^- /.test(l)) {
      const items = []; while (i < lines.length && /^- /.test(lines[i])) items.push(lines[i++].slice(2));
      const tasks = items.every(t => t.startsWith("[ ] "));
      h += tasks ? `<ul class="tasks">${items.map(t => { const n = task++; return `<li><label><input type="checkbox" data-t="${n}"><span>${inline(t.slice(4))}</span></label></li>`; }).join("")}</ul>\n`
                 : `<ul>${items.map(t => `<li>${inline(t)}</li>`).join("")}</ul>\n`;
      continue;
    }
    if (/^\d+\. /.test(l)) {
      const items = []; while (i < lines.length && /^\d+\. /.test(lines[i])) items.push(lines[i++].replace(/^\d+\. /, ""));
      h += `<ol>${items.map(t => `<li>${inline(t)}</li>`).join("")}</ol>\n`; continue;
    }
    const para = []; while (i < lines.length && lines[i].trim() && !/^(\||- |\d+\. |#)/.test(lines[i])) para.push(lines[i++]);
    h += `<p>${inline(para.join(" "))}</p>\n`;
  }
  return h;
}

const all = md.split("\n");
const title = all[0].replace(/^## /, "");
const parts = []; let cur = { t: null, lines: [] };
all.slice(1).forEach(l => { if (l.startsWith("### ")) { parts.push(cur); cur = { t: l.slice(4), lines: [] }; } else cur.lines.push(l); });
parts.push(cur);
const intro = parts.shift();
const chapters = parts.map(p => ({ t: p.t, id: slug(p.t), html: block(p.lines) }));
const body =
  `<section class="ch" id="prehled" data-title="Přehled"><h1>${inline(title)}</h1>\n${block(intro.lines)}${files()}</section>\n` +
  chapters.map(c => `<section class="ch" id="${c.id}" data-title="${esc(c.t)}"><h2>${inline(c.t)}</h2><div class="in">\n${c.html}</div></section>`).join("\n");

// the shared savings box: the estimate per person and the exchange rates, from budget.json next to the plan,
// inside the encrypted part too (nothing about the money is readable without the password)
let budget = "";
try { budget = `<template id="kasa-data">${esc(JSON.stringify(JSON.parse(fs.readFileSync(require("path").join(require("path").dirname(src), "budget.json"), "utf8"))))}</template>`; } catch (e) { console.error("no budget.json next to the plan: the savings box stays empty"); }
const body2 = body + budget;

// encrypt
// keep the salt of the page already built, so the key (and with it the shared notes and "remember me") survives a rebuild
let salt = crypto.randomBytes(16), iter = 600000;
try { const old = JSON.parse(fs.readFileSync(out, "utf8").match(/id="box">(.*?)<\/script>/)[1]); salt = Buffer.from(old.salt, "base64"); iter = old.iter; } catch (e) {}
const iv = crypto.randomBytes(12);
const key = crypto.pbkdf2Sync(Buffer.from(pass.normalize("NFC")), salt, iter, 32, "sha256");
const c = crypto.createCipheriv("aes-256-gcm", key, iv);
const ct = Buffer.concat([c.update(Buffer.from(body2, "utf8")), c.final(), c.getAuthTag()]);
const box = { v: 1, kdf: "PBKDF2-SHA256", iter, salt: salt.toString("base64"), iv: iv.toString("base64"), ct: ct.toString("base64") };

// a tile of small pixel stars for the background, always the same
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let st = "";
for (let i = 0; i < 46; i++) { const x = Math.floor(rnd() * 420), y = Math.floor(rnd() * 420), z = rnd() < .15 ? 2 : 1, o = (.25 + rnd() * .55).toFixed(2);
  st += `<rect x='${x}' y='${y}' width='${z}' height='${z}' fill='%23fff' opacity='${o}'/>`; }
const stars = `url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='420' height='420'>${st}</svg>")`;
const tpl = fs.readFileSync(__dirname + "/page.html", "utf8");
fs.writeFileSync(out, tpl.split("__STARS__").join(stars).replace("__BOX__", JSON.stringify(box)));
console.log("tasks:", task, "chapters:", chapters.length, "bytes:", ct.length);
