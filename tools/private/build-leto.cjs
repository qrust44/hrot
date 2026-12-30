// Builds a private multi-country plan page (template leto.html): markdown -> HTML, then AES-256-GCM with a key from the
// password (PBKDF2-SHA256). Only the ciphertext goes into the site; the look of every country (cfg.json, theme.css, art/*.svg)
// is inside the encrypted part too. Usage: node build-leto.cjs plan.md out.html "password"   (cfg.json, theme.css, art/, budget.json next to plan.md)
// plan.md:  "## Title", intro, "### Chapter {kind|Short name}" for chapters for every country, then "@land xx" starts a country:
//           its front-page text, then its own "### Chapter {kind|Short}" chapters.
const fs = require("fs"), crypto = require("crypto"), path = require("path");
const [, , src, out, pass] = process.argv;
if (!pass) { console.error("usage: node build-leto.cjs plan.md out.html password"); process.exit(1); }
const dir = path.dirname(src);
let md = fs.readFileSync(src, "utf8").replace(/\r/g, "");
let task0 = 0; md = md.replace(/^%tasks (\d+)\n/m, (m, n) => { task0 = +n; return ""; });

const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const inline = s => {
  s = esc(s.replace(/\\~/g, "~"));
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, u) => u[0] === "#" ? `<a href="${u}">${t}</a>` : `<a href="${u}" rel="noopener noreferrer" target="_blank">${t}</a>`);
  s = s.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  // {{wa}} → a source label (who says it); the names and colours are in cfg.sources
  s = s.replace(/\{\{([a-z]+)\}\}/g, (m, k) => { const S = (cfg.sources || {})[k]; if (!S) throw new Error("unknown source " + k);
    return `<span class="src" style="--s:${S.c}" title="Zdroj: ${esc(S.t || S.n)}">${esc(S.n)}</span>`; });
  s = s.replace(/(^|[\s(])\*([^*\s][^*]*?)\*(?=[\s).,;:!?]|$)/g, "$1<em>$2</em>");
  return s;
};
const slug = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
let task = task0;
function block(lines) {
  let h = "", i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    if (l.startsWith("#### ")) { h += `<h3>${inline(l.slice(5))}</h3>\n`; i++; continue; }
    if (l.startsWith("> ")) { const q = []; while (i < lines.length && lines[i].startsWith("> ")) q.push(lines[i++].slice(2)); h += `<blockquote>${block(q)}</blockquote>\n`; continue; }
    if (l.startsWith("|")) {
      const rows = []; while (i < lines.length && lines[i].startsWith("|")) rows.push(lines[i++]);
      const cells = r => r.replace(/^\||\|$/g, "").split("|").map(c => c.trim());
      const head = cells(rows[0]), body = rows.slice(2).map(cells), blank = head.every(c => !c);
      h += `<div class="tw"><table${blank ? ' class="kv"' : ""}>` + (blank ? "" : `<thead><tr>${head.map(c => `<th scope="col">${inline(c)}</th>`).join("")}</tr></thead>`) +
        `<tbody>${body.map(r => `<tr>${r.map((c, j) => blank && j === 0 ? `<th scope="row">${inline(c)}</th>` : `<td${blank ? "" : ` data-l="${esc(head[j].replace(/\*\*/g, ""))}"`}>${blank ? inline(c) : `<span class="cv">${inline(c)}</span>`}</td>`).join("")}</tr>`).join("")}</tbody></table></div>\n`;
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
    const para = []; while (i < lines.length && lines[i].trim() && !/^(\||- |\d+\. |#|> )/.test(lines[i])) para.push(lines[i++]);
    h += `<p>${inline(para.join(" "))}</p>\n`;
  }
  return h;
}

const all = md.split("\n");
const title = all[0].replace(/^## /, "");
let landId = "", intro = [], landIntro = {}, chapters = [], curr = null;
all.slice(1).forEach(l => {
  const m = l.match(/^@land (\w+)/);
  if (m) { landId = m[1]; landIntro[landId] = []; curr = null; return; }
  const c = l.match(/^### (.+?)(?:\s*\{(\w+)(?:\|([^}]+))?\})?\s*$/);
  if (c) { curr = { t: c[1], kind: c[2] || slug(c[1]), short: c[3] || c[1].split(":")[0], land: landId, lines: [] }; chapters.push(curr); return; }
  if (curr) curr.lines.push(l); else if (landId) landIntro[landId].push(l); else intro.push(l);
});
const cfg = JSON.parse(fs.readFileSync(path.join(dir, "cfg.json"), "utf8"));
cfg.title = cfg.title || title;
try { cfg.budget = JSON.parse(fs.readFileSync(path.join(dir, "budget.json"), "utf8")); } catch (e) { console.error("no budget.json: the savings box stays empty"); }
const art = id => { try { return `<div class="art">${fs.readFileSync(path.join(dir, "art", id + ".svg"), "utf8").replace(/<\?xml[^>]*>/, "").trim()}</div>`; } catch (e) { return ""; } };
let theme = ""; try { theme = fs.readFileSync(path.join(dir, "theme.css"), "utf8"); } catch (e) {}
const seen = {};
const body =
  `<script type="application/json" id="cfg">${JSON.stringify(cfg).replace(/</g, "\\u003c")}</script>\n<style>${theme}</style>\n` +
  `<section class="ch0" id="prehled"><h1>${inline(title)}</h1>\n${block(intro)}</section>\n` +
  chapters.filter(c => !c.land).map(sec).join("\n") +
  cfg.lands.map(L => `<section class="land" id="${L.id}" data-name="${esc(L.name)}">${art(L.id)}\n${block(landIntro[L.id] || [])}</section>\n` +
    chapters.filter(c => c.land === L.id).map(sec).join("\n")).join("\n");
function sec(c) {
  const id = (c.land ? c.land + "-" : "") + c.kind;
  if (seen[id]) throw new Error("two chapters with the id " + id); seen[id] = 1;
  return `<section class="ch" id="${id}" data-kind="${c.kind}"${c.land ? ` data-land="${c.land}"` : ""} data-title="${esc(c.t)}" data-short="${esc(c.short)}"><h2>${inline(c.t)}</h2><div class="in">\n${block(c.lines)}</div></section>`;
}
for (const L of cfg.lands) if (!landIntro[L.id]) console.error("no @land " + L.id + " in the plan");

let salt = crypto.randomBytes(16), iter = 600000;
try { const old = JSON.parse(fs.readFileSync(out, "utf8").match(/id="box">(.*?)<\/script>/)[1]); salt = Buffer.from(old.salt, "base64"); iter = old.iter; } catch (e) {}
const iv = crypto.randomBytes(12);
const key = crypto.pbkdf2Sync(Buffer.from(pass.normalize("NFC")), salt, iter, 32, "sha256");
const ci = crypto.createCipheriv("aes-256-gcm", key, iv);
const ct = Buffer.concat([ci.update(Buffer.from(body, "utf8")), ci.final(), ci.getAuthTag()]);
const box = { v: 1, kdf: "PBKDF2-SHA256", iter, salt: salt.toString("base64"), iv: iv.toString("base64"), ct: ct.toString("base64") };
const tpl = fs.readFileSync(__dirname + "/leto.html", "utf8");
fs.writeFileSync(out, tpl.replace("__BOX__", JSON.stringify(box)));
console.log("tasks:", task - task0, "chapters:", chapters.length, "bytes:", ct.length);
