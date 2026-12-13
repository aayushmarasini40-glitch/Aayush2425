// Visitor counter + PIN-protected stats — Cloudflare Worker
//
// Why a server? A website can't count visitors from other people's devices by itself, and a PIN
// checked only in the browser can be bypassed by anyone. This Worker keeps the numbers and checks
// the PIN on the server.
//
// Setup (free):
//  1. Cloudflare dashboard -> Workers & Pages -> Create Worker -> paste this file -> Deploy.
//  2. Storage & Databases -> KV -> Create a namespace (e.g. "portfolio-stats").
//  3. Worker -> Settings -> Bindings -> Add -> KV namespace -> Variable name: STATS -> pick your namespace.
//  4. Worker -> Settings -> Variables and Secrets:
//       DASH_PIN        (type: Secret)  = your private PIN, digits only, 6 or more digits is best
//       ALLOWED_ORIGIN  (type: Text)    = your website address, e.g. https://yourname.netlify.app
//  5. Copy the Worker URL and paste it into COUNTER_ENDPOINT in script.js (no slash at the end).
//
// Notes: free KV allows about 1,000 writes per day (roughly 300 page views a day with this code).
// Only a random visitor ID is stored. No names, emails or IP addresses are saved
// (the IP is used only to slow down people guessing the PIN).

export default {
  async fetch(request, env) {
    const cors = {
      "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN || "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, X-Pin",
    };
    const json = (body, status = 200) =>
      new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

    const path = new URL(request.url).pathname.replace(/\/+$/, "");
    const today = (offset = 0) => new Date(Date.now() - offset * 864e5).toISOString().slice(0, 10);
    const read = async key => parseInt((await env.STATS.get(key)) || "0", 10);
    const bump = async (key, ttl) => {
      const next = (await read(key)) + 1;
      await env.STATS.put(key, String(next), ttl ? { expirationTtl: ttl } : undefined);
    };

    // a page was opened
    if (path.endsWith("/hit") && request.method === "POST") {
      const body = await request.json().catch(() => ({}));
      const id = String(body.id || "");
      if (!/^[\w-]{8,64}$/.test(id)) return json({ error: "Bad id" }, 400);

      await bump("views");
      await bump(`d:${today()}`, 60 * 24 * 3600);

      if (!(await env.STATS.get(`v:${id}`))) {
        await env.STATS.put(`v:${id}`, "1", { expirationTtl: 365 * 24 * 3600 });
        await bump("visitors");
      }
      return json({ ok: true });
    }

    // the owner asks for numbers (PIN required)
    if (path.endsWith("/stats") && request.method === "GET") {
      const ip = request.headers.get("CF-Connecting-IP") || "unknown";
      const failKey = `fail:${ip}`;
      const fails = await read(failKey);
      if (fails >= 5) return json({ error: "Too many tries. Please wait 15 minutes." }, 429);

      const pin = request.headers.get("X-Pin") || "";
      const real = String(env.DASH_PIN || "");
      let diff = pin.length ^ real.length;
      for (let i = 0; i < Math.max(pin.length, real.length); i++) diff |= (pin.charCodeAt(i) || 0) ^ (real.charCodeAt(i) || 0);

      if (!real || diff !== 0) {
        await env.STATS.put(failKey, String(fails + 1), { expirationTtl: 900 });
        return json({ error: "Wrong PIN" }, 401);
      }

      const days = [];
      for (let i = 6; i >= 0; i--) days.push({ date: today(i), views: await read(`d:${today(i)}`) });

      return json({ views: await read("views"), visitors: await read("visitors"), today: days[6].views, days });
    }

    return json({ error: "Not found" }, 404);
  },
};