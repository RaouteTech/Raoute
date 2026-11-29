"use strict";
/* /api/pexels — stock photos without putting the Pexels key in the browser.
   GET /api/pexels?query=pho+bo&per_page=6&page=1&orientation=landscape   (same answer as api.pexels.com/v1/search)
   Environment variable: PEXELS_API_KEY (required). Answers are cached by Vercel's CDN for a day. */
const { originAllowed, cors, rateLimited, fail } = require("./_lib");

module.exports = async (req, res) => {
    if (cors(req, res, "GET")) return;
    if (req.method !== "GET") return fail(res, 405, "Use GET.");
    if (!originAllowed(req)) return fail(res, 403, "This request did not come from the Raoute website.");
    const key = String(process.env.PEXELS_API_KEY || "").trim();
    if (!key) return fail(res, 500, "Photos are not configured on the server (PEXELS_API_KEY).");
    if (rateLimited(req, 90, "pexels")) return fail(res, 429, "Too many requests.");

    const q = req.query || {};
    const query = String(q.query || "").trim().slice(0, 100);
    if (!query) return fail(res, 400, "Missing query.");
    const num = (v, lo, hi, d) => Math.min(hi, Math.max(lo, parseInt(v, 10) || d));
    const params = new URLSearchParams({ query, per_page: String(num(q.per_page, 1, 30, 10)), page: String(num(q.page, 1, 10, 1)) });
    if (/^(landscape|portrait|square)$/.test(String(q.orientation))) params.set("orientation", q.orientation);

    try {
        const upstream = await fetch(`https://api.pexels.com/v1/search?${params}`, { headers: { Authorization: key } });
        const text = await upstream.text();
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.setHeader("Cache-Control", upstream.ok ? "public, s-maxage=86400, stale-while-revalidate=604800" : "no-store");
        res.status(upstream.status).send(text);
    } catch { fail(res, 502, "Could not reach the photo service."); }
};