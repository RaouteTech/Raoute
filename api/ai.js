"use strict";
/* /api/ai — the AI key stays on the server.
   The browser sends the same JSON it used to send to the AI provider ({ contents, systemInstruction, generationConfig });
   this function checks it, adds the secret key and forwards it to Google's Gemini API, then returns the answer unchanged.

   Environment variables (Vercel > Project > Settings > Environment Variables):
     GEMINI_API_KEY   required   the secret key
     GEMINI_MODEL     required   the model name, e.g. the one that is in your current RAOUTE_API_URL (between "models/" and ":generateContent")
     ALLOWED_ORIGINS  optional   extra origins allowed to call this (custom domain, http://127.0.0.1:5500 for local tests)
     AI_RATE_PER_MIN  optional   requests per minute per visitor (default 12) */
const { originAllowed, cors, rateLimited, fail } = require("./_lib");

const MAX_BYTES = 4 * 1024 * 1024;                 // Vercel rejects request bodies above ~4.5 MB anyway
const GEN_KEYS = ["responseMimeType", "temperature", "topP", "topK", "maxOutputTokens"];
const FILE_TYPES = /^(image\/(png|jpe?g|webp|gif|heic|heif)|application\/pdf|text\/(plain|csv))$/i;

//Only the fields the Raoute pages really send are passed on; anything else (tools, safety overrides, other models) is dropped
const clean = (b) => {
    if (!b || typeof b !== "object" || Array.isArray(b)) return null;
    if (!Array.isArray(b.contents) || b.contents.length < 1 || b.contents.length > 80) return null;
    const contents = [];
    for (const c of b.contents) {
        if (!c || !Array.isArray(c.parts) || c.parts.length < 1 || c.parts.length > 12) return null;
        const parts = [];
        for (const p of c.parts) {
            if (typeof p.text === "string") parts.push({ text: p.text.slice(0, 200000) });
            else if (p.inline_data || p.inlineData) {
                const d = p.inline_data || p.inlineData, mime = d.mime_type || d.mimeType;
                if (typeof d.data !== "string" || !FILE_TYPES.test(String(mime || ""))) return null;
                parts.push({ inline_data: { mime_type: mime, data: d.data } });
            } else return null;
        }
        contents.push({ role: c.role === "model" ? "model" : "user", parts });
    }
    const out = { contents };
    const sys = b.systemInstruction && b.systemInstruction.parts;
    if (Array.isArray(sys)) out.systemInstruction = { parts: sys.filter(p => typeof p.text === "string").slice(0, 6).map(p => ({ text: p.text.slice(0, 200000) })) };
    const g = b.generationConfig && typeof b.generationConfig === "object" ? b.generationConfig : {};
    out.generationConfig = {};
    for (const k of GEN_KEYS) if (g[k] !== undefined) out.generationConfig[k] = g[k];
    if (out.generationConfig.maxOutputTokens > 16384) out.generationConfig.maxOutputTokens = 16384;
    if (out.generationConfig.responseMimeType && !/^(application\/json|text\/plain)$/.test(out.generationConfig.responseMimeType)) delete out.generationConfig.responseMimeType;
    return out;
};

module.exports = async (req, res) => {
    if (cors(req, res, "POST")) return;
    res.setHeader("Cache-Control", "no-store");
    if (req.method !== "POST") return fail(res, 405, "Use POST.");
    if (!originAllowed(req)) return fail(res, 403, "This request did not come from the Raoute website.");
    const key = String(process.env.GEMINI_API_KEY || "").trim(), model = String(process.env.GEMINI_MODEL || "").trim();
    if (!key || !model) return fail(res, 500, "The AI is not configured on the server (GEMINI_API_KEY / GEMINI_MODEL).");
    if (rateLimited(req, Math.max(1, parseInt(process.env.AI_RATE_PER_MIN, 10) || 12), "ai")) return fail(res, 429, "Too many requests. Please wait a moment and try again.");

    let body = req.body;
    if (typeof body === "string") { try { body = JSON.parse(body); } catch { return fail(res, 400, "Invalid JSON."); } }
    if (Buffer.byteLength(JSON.stringify(body || {})) > MAX_BYTES) return fail(res, 413, "That request is too large. Try a smaller file.");
    const payload = clean(body);
    if (!payload) return fail(res, 400, "The request is not in the expected format.");

    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 115000);
    try {
        const upstream = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
            method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key }, body: JSON.stringify(payload), signal: ctl.signal
        });
        const text = await upstream.text();
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.status(upstream.status).send(text);
    } catch (e) {
        fail(res, e && e.name === "AbortError" ? 504 : 502, e && e.name === "AbortError" ? "The AI took too long to answer. Please try again." : "Could not reach the AI service.");
    } finally { clearTimeout(timer); }
};