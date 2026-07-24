export default async function handler(req, res) {
  const message = (req.query.message || "").toString().trim();
  if (!message) {
    res.status(400).json({ error: "message is required" });
    return;
  }

  const webhookUrl = process.env.N8N_WEBHOOK_URL;
  if (!webhookUrl) {
    res.status(500).json({ error: "server misconfigured" });
    return;
  }

  const url = new URL(webhookUrl);
  url.searchParams.set("chatInput", message);

  try {
    const n8nRes = await fetch(url);
    if (!n8nRes.ok) {
      res.status(502).json({ error: "upstream error" });
      return;
    }

    const data = await n8nRes.json();
    const text = Array.isArray(data) ? data[0]?.text : data?.text;
    if (!text) {
      res.status(502).json({ error: "upstream response missing text" });
      return;
    }

    res.status(200).json({ text });
  } catch {
    res.status(502).json({ error: "upstream request failed" });
  }
}
