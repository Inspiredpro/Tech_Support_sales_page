// Vercel serverless function: POST /api/enquiry
// Forwards the enquiry to Make as JSON. The webhook URL lives only in the
// MAKE_WEBHOOK_URL environment variable and is never sent to the browser.
module.exports = async (req, res) => {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "Method not allowed." });
  }

  const webhookUrl = process.env.MAKE_WEBHOOK_URL;
  if (!webhookUrl) {
    return res.status(500).json({
      ok: false,
      error: "Configuration error: MAKE_WEBHOOK_URL is not set on the server. Your enquiry was not sent."
    });
  }

  let b = req.body;
  if (typeof b === "string") { try { b = JSON.parse(b); } catch { b = {}; } }
  b = b || {};
  const clean = (v, max) => String(v == null ? "" : v).trim().slice(0, max);

  const name = clean(b.name, 120), email = clean(b.email, 200), phone = clean(b.phone, 40),
        product = clean(b.product, 200), budget = clean(b.budget, 80), message = clean(b.message, 3000);

  if (!name || !email || !phone || !product) {
    return res.status(400).json({ ok: false, error: "Name, email, phone and product are required." });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ ok: false, error: "Please enter a valid email address." });
  }

  // Exact field names expected by Make
  const payload = {
    "Customer Name": name,
    "Email": email,
    "Phone": phone,
    "Product Interested In": product,
    "Budget": budget,
    "Customer Message": message,
    "Lead Source": "Product Page",
    "Submission Date": new Date().toISOString()
  };

  try {
    const r = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (!r.ok) {
      return res.status(502).json({ ok: false, error: "The enquiry service rejected the request. Please try again later." });
    }
    return res.status(200).json({ ok: true });
  } catch (e) {
    return res.status(502).json({ ok: false, error: "Could not reach the enquiry service. Please try again later." });
  }
};
