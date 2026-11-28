const router = require("express").Router();
const fetch = require("node-fetch");
const { wrap, HttpError } = require("../lib/http");
const { SERPAPI_KEY } = require("../lib/env");

const TTL = 30 * 60 * 1000;
const TOPICS = {
  all: "Pakistan real estate market",
  lahore: "Lahore property real estate",
  karachi: "Karachi property real estate",
  islamabad: "Islamabad Rawalpindi property real estate",
  policy: "Pakistan property tax REIT SECP policy",
};
const cache = new Map();
const safeUrl = (u) => (/^https?:\/\//i.test(u || "") ? u : null);

router.get("/news", wrap(async (req, res) => {
  const topic = Object.hasOwn(TOPICS, req.query.topic) ? req.query.topic : "all";
  const hit = cache.get(topic);
  if (hit && Date.now() - hit.cachedAt < TTL) return res.json(hit);
  if (!SERPAPI_KEY) throw new HttpError(503, "News is not set up on this server. Add SERPAPI_KEY to server/.env.");
  try {
    const url = new URL("https://serpapi.com/search.json");
    url.search = new URLSearchParams({ engine: "google_news", q: TOPICS[topic], hl: "en", gl: "pk", api_key: SERPAPI_KEY }).toString();
    const response = await fetch(url.toString(), { timeout: 15000 });
    if (!response.ok) throw new Error(`SerpApi responded with ${response.status}`);
    const data = await response.json();
    const headlines = (data.news_results || [])
      .flatMap((a) => (a.stories?.length ? a.stories : [a]))
      .filter((a) => a.title && safeUrl(a.link))
      .slice(0, 12)
      .map((a) => ({ title: a.title, link: a.link, source: a.source?.name || "Unknown", date: a.date || null, image: safeUrl(a.thumbnail) }));
    const entry = { headlines, cachedAt: Date.now() };
    cache.set(topic, entry);
    res.json(entry);
  } catch (err) {
    // Never log the message: it contains the request address, and so the key.
    console.error("market news:", err.code || err.name);
    if (hit) return res.json({ ...hit, stale: true });
    throw new HttpError(502, "Could not load market news right now.");
  }
}));

module.exports = router;
