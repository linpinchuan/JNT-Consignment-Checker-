// JNT Consignment Checker - settings sync (Netlify Function + Netlify Blobs)
// GET  /api/settings  -> returns the saved settings (public read)
// PUT  /api/settings  -> saves settings, requires header X-Sync-Key = env var SYNC_KEY
import { getStore } from "@netlify/blobs";

export default async (req) => {
  const headers = { "Content-Type": "application/json", "Cache-Control": "no-store" };
  const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers });
  const store = getStore("jnt-settings");

  if (req.method === "GET") {
    const v = await store.get("settings");
    return new Response(v || "{}", { headers });
  }

  if (req.method === "PUT") {
    const secret = Netlify.env.get("SYNC_KEY");
    if (!secret || req.headers.get("x-sync-key") !== secret) return json({ error: "bad key" }, 401);
    const body = await req.text();
    if (body.length > 400000) return json({ error: "too large" }, 413);
    let obj;
    try { obj = JSON.parse(body); } catch (e) { return json({ error: "bad json" }, 400); }
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) return json({ error: "bad json" }, 400);
    await store.set("settings", JSON.stringify(obj));
    return json({ ok: true, updatedAt: obj.updatedAt || 0 });
  }

  return json({ error: "method not allowed" }, 405);
};

export const config = { path: "/api/settings" };
