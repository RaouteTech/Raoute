"use strict";
/* Shared helpers for the Raoute serverless functions (api/ai.js, api/pexels.js).
   Files whose name starts with "_" are not exposed as routes by Vercel. */

const hits = new Map(); // ip -> timestamps. Per server instance, so this is a best-effort brake, not a hard limit (see DEPLOY.md).

const clientIp = (req) => String(req.headers["x-forwarded-for"] || req.headers["x-real-ip"] || req.socket?.remoteAddress || "unknown").split(",")[0].trim();

//Allow the site itself (same host) and any origin listed in ALLOWED_ORIGINS (comma separated, e.g. a custom domain or http://127.0.0.1:5500 for local tests)
const allowedList = () => String(process.env.ALLOWED_ORIGINS || "").split(",").map(s => s.trim().replace(/\/$/, "")).filter(Boolean);
const sourceOrigin = (req) => {
    if (req.headers.origin) return req.headers.origin;
    try { return req.headers.referer ? new URL(req.headers.referer).origin : ""; } catch { return ""; }
};
const originAllowed = (req) => {
    const src = sourceOrigin(req);
    if (!src) return false;                       // browsers always send Origin or Referer; scripts and curl usually do not
    try { if (new URL(src).host === req.headers.host) return true; } catch { return false; }
    return allowedList().includes(src.replace(/\/$/, ""));
};

//Answers pre-flight requests and sets CORS headers for allowed cross-origin callers. Returns true when the request is finished.
const cors = (req, res, methods) => {
    const src = sourceOrigin(req);
    if (src && allowedList().includes(src.replace(/\/$/, ""))) {
        res.setHeader("Access-Control-Allow-Origin", src);
        res.setHeader("Vary", "Origin");
        res.setHeader("Access-Control-Allow-Methods", methods + ", OPTIONS");
        res.setHeader("Access-Control-Allow-Headers", "Content-Type");
        res.setHeader("Access-Control-Max-Age", "600");
    }
    if (req.method === "OPTIONS") { res.status(204).end(); return true; }
    return false;
};

const rateLimited = (req, perMinute, bucket) => {
    const ip = `${bucket}:${clientIp(req)}`, now = Date.now(), recent = (hits.get(ip) || []).filter(t => now - t < 60000);
    if (recent.length >= perMinute) { hits.set(ip, recent); return true; }
    recent.push(now); hits.set(ip, recent);
    if (hits.size > 5000) for (const [k, v] of hits) if (!v.some(t => now - t < 60000)) hits.delete(k);
    return false;
};

//Errors use the same shape as the AI provider ({ error: { message } }) because the browser code reads data.error.message
const fail = (res, status, message) => { res.setHeader("Cache-Control", "no-store"); res.status(status).json({ error: { code: status, message } }); };

module.exports = { originAllowed, cors, rateLimited, fail };