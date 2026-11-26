// Vercel serverless function: POST /api/chat
// Forwards chat messages to the Make webhook (CHAT_WEBHOOK_URL) and returns { ok, reply }.
// The webhook URL stays on the server and is never sent to the browser.
module.exports = async (req, res) => {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "Method not allowed." });
  }
  const url = process.env.CHAT_WEBHOOK_URL;
  if (!url) {
    return res.status(500).json({ ok: false, error: "Chat is not configured: CHAT_WEBHOOK_URL is not set on the server." });
  }

  let b = req.body;
  if (typeof b === "string") { try { b = JSON.parse(b); } catch { b = {}; } }
  b = b || {};
  const message = String(b.message || "").trim().slice(0, 2000);
  if (!message) return res.status(400).json({ ok: false, error: "Message is required." });

  const history = Array.isArray(b.history) ? b.history.slice(-20).map(h => ({
    role: h && h.role === "assistant" ? "assistant" : "user",
    content: String((h && h.content) || "").slice(0, 2000)
  })) : [];

  const payload = {
    sessionId: String(b.sessionId || "").slice(0, 80),
    message,
    history,
    page: String(b.page || "").slice(0, 300),
    timestamp: new Date().toISOString()
  };

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 55000);
  try {
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: ctrl.signal
    });
    const raw = await r.text();
    if (!r.ok) return res.status(502).json({ ok: false, error: "The chat service returned an error." });

    let reply = "", data = raw;
    try { data = JSON.parse(raw); } catch {}
    if (Array.isArray(data)) data = data[0];
    if (data && typeof data === "object") {
      for (const k of ["reply", "response", "message", "output", "text", "answer"]) {
        if (typeof data[k] === "string" && data[k].trim()) { reply = data[k].trim(); break; }
      }
    } else if (typeof data === "string") {
      reply = data.trim();
    }
    if (!reply || reply.toLowerCase() === "accepted") {
      return res.status(502).json({ ok: false, error: "The chat service did not return a reply. Check that the Make scenario ends with a Webhook response." });
    }
    return res.status(200).json({ ok: true, reply });
  } catch (e) {
    return res.status(502).json({ ok: false, error: "Could not reach the chat service. Please try again." });
  } finally {
    clearTimeout(timer);
  }
};
