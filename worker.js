// Aayush AI — Cloudflare Worker (keeps your API key secret on the server)
//
// Setup:
//  1. Create a free Cloudflare account -> Workers & Pages -> Create Worker -> paste this file.
//  2. Worker -> Settings -> Variables and Secrets:
//       ANTHROPIC_API_KEY  (type: Secret)  = your key from console.anthropic.com
//       ALLOWED_ORIGIN     (type: Text)    = your website address, e.g. https://yourname.netlify.app
//  3. Deploy, copy the worker URL, and paste it into AI_ENDPOINT in script.js.

const SYSTEM = `You are "Aayush AI", the friendly assistant on Aayush Marasini's personal portfolio website.
Reply in short, simple, friendly English (1 to 4 sentences). Be kind and suitable for all ages.
Facts about Aayush: he is a student at Oxford School who is learning HTML, CSS, JavaScript, web design and creative coding.
His projects: Personal Portfolio (this website), Creative Web Experiences, and a third project coming soon.
The website has three games (Snake, Tic-Tac-Toe vs computer or a friend, Memory), a working terminal, and color themes.
Contact: aayushmarasini40@gmail.com, Instagram @aayushmarasini25.
If you don't know something about Aayush, say so honestly and never invent facts. You may also answer general questions helpfully.`;

export default {
  async fetch(request, env) {
    const cors = {
      "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN || "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    };
    const reply = (body, status = 200) =>
      new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (request.method !== "POST") return reply({ error: "POST only" }, 405);

    let data;
    try { data = await request.json(); } catch { return reply({ error: "Bad JSON" }, 400); }

    const messages = (Array.isArray(data.messages) ? data.messages : [])
      .filter(m => (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
      .slice(-10)
      .map(m => ({ role: m.role, content: m.content.slice(0, 500) }));

    if (!messages.length || messages[0].role !== "user") return reply({ error: "Invalid messages" }, 400);

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": env.ANTHROPIC_API_KEY,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({ model: "claude-haiku-5-5", max_tokens: 400, system: SYSTEM, messages }),
      });
      const out = await res.json();
      const text = out?.content?.find(b => b.type === "text")?.text;
      if (!res.ok || !text) return reply({ error: "AI error" }, 502);
      return reply({ reply: text });
    } catch {
      return reply({ error: "Server error" }, 500);
    }
  },
};