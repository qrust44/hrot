// hrot-sync: a shared, end-to-end encrypted state for private pages on hrot.org.
// The browser encrypts everything with a key derived from the page password; this Worker only ever sees
// ciphertext. A room exists only if it is listed in ROOMS ({ roomId: sha256(authToken) }), both derived
// from the password in the browser, so nobody without the password can read, write or create anything.
// Writes are compare-and-swap on a version number, so two people saving at once never overwrite each other:
// the second one gets 409, merges and saves again.
const ORIGINS = ["https://hrot.org", "https://www.hrot.org", "https://qrust44.github.io"];
const MAX = 400000;
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");

export default {
  async fetch(req, env) {
    const origin = req.headers.get("Origin") || "";
    const cors = {
      "Access-Control-Allow-Origin": ORIGINS.includes(origin) ? origin : ORIGINS[0],
      "Access-Control-Allow-Methods": "GET, PUT, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, X-Auth, If-Match",
      "Access-Control-Max-Age": "86400",
      "Vary": "Origin",
      "Cache-Control": "no-store",
    };
    const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, "Content-Type": "application/json" } });
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

    const m = new URL(req.url).pathname.match(/^\/r\/([0-9a-f]{64})$/);
    if (!m) return json({ error: "not found" }, 404);
    const id = m[1], auth = req.headers.get("X-Auth") || "";
    let rooms = {}; try { rooms = JSON.parse(env.ROOMS || "{}"); } catch (e) {}
    if (!rooms[id] || !/^[0-9a-f]{64}$/.test(auth) ||
        hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(auth))) !== rooms[id])
      return json({ error: "forbidden" }, 403);

    const row = await env.DB.prepare("SELECT ver, data FROM rooms WHERE id = ?").bind(id).first();
    if (req.method === "GET") return json(row ? { ver: row.ver, data: row.data } : { ver: 0 });
    if (req.method !== "PUT") return json({ error: "method" }, 405);

    const data = await req.text();
    if (!data || data.length > MAX) return json({ error: "size" }, 413);
    const want = parseInt(req.headers.get("If-Match") || "0", 10) || 0;
    const now = Date.now();
    const r = row
      ? await env.DB.prepare("UPDATE rooms SET ver = ver + 1, data = ?, t = ? WHERE id = ? AND ver = ?").bind(data, now, id, want).run()
      : want === 0
        ? await env.DB.prepare("INSERT INTO rooms (id, ver, data, t) VALUES (?, 1, ?, ?) ON CONFLICT(id) DO NOTHING").bind(id, data, now).run()
        : { meta: { changes: 0 } };
    if (!r.meta.changes) return json({ error: "conflict" }, 409);
    return json({ ver: want + 1 });
  },
};
