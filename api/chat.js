const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 10;
// Best-effort only: resets on cold start and isn't shared across concurrent
// instances, but stops basic abuse loops without any external dependency.
const requestLog = new Map(); // ip -> { count, windowStart }

function isRateLimited(ip) {
  const now = Date.now();

  if (Math.random() < 0.01) {
    for (const [key, entry] of requestLog) {
      if (now - entry.windowStart > RATE_LIMIT_WINDOW_MS) {
        requestLog.delete(key);
      }
    }
  }

  const entry = requestLog.get(ip);
  if (!entry || now - entry.windowStart > RATE_LIMIT_WINDOW_MS) {
    requestLog.set(ip, { count: 1, windowStart: now });
    return false;
  }

  entry.count += 1;
  return entry.count > RATE_LIMIT_MAX_REQUESTS;
}

const UPSTREAM_TIMEOUT_MS = 20_000;

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "method not allowed" });
    return;
  }

  const ip =
    req.headers["x-forwarded-for"]?.toString().split(",")[0].trim() ||
    req.socket?.remoteAddress ||
    "unknown";

  if (isRateLimited(ip)) {
    res.status(429).json({ error: "too many requests, slow down" });
    return;
  }

  const message = (req.body?.message || "").toString().trim();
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
    const n8nRes = await fetch(url, { signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS) });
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
  } catch (err) {
    if (err.name === "TimeoutError") {
      res.status(504).json({ error: "upstream timed out" });
      return;
    }
    res.status(502).json({ error: "upstream request failed" });
  }
}
