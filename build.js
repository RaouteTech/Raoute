"use strict";
/* Build step for Vercel (vercel.json: "buildCommand": "node build.js", "outputDirectory": "dist"). Put this file in the project root..
   1) copies the website files into dist/ (never the api/, scripts/, config, README, package files)
   2) writes dist/config.js from environment variables. ONLY the public values below are written.
      Secrets (GEMINI_API_KEY, GEMINI_MODEL, PEXELS_API_KEY) are read by the functions in api/ on the server and never reach the browser. */
const fs = require("fs");
const path = require("path");

const ROOT = __dirname;
const OUT = path.join(ROOT, "dist");
const SKIP_DIRS = new Set(["node_modules", "dist", "api", "scripts", "docs", ".git", ".github", ".vercel"]);
const SKIP_FILES = new Set(["config.js", "config.example.js", "build.js", "package.json", "package-lock.json", "vercel.json", ".gitignore", ".vercelignore", ".env", ".env.example", "readme.md", "deploy.md", "security.md", "license"]);
const SITE_EXT = new Set([".html", ".css", ".js", ".json", ".webmanifest", ".svg", ".png", ".jpg", ".jpeg", ".webp", ".avif", ".gif", ".ico", ".txt", ".xml", ".woff", ".woff2", ".mp4", ".webm"]);

const copyDir = (from, to, depth = 0) => {
    fs.mkdirSync(to, { recursive: true });
    for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
        const src = path.join(from, entry.name), dst = path.join(to, entry.name);
        if (entry.isDirectory()) { if (depth === 0 && SKIP_DIRS.has(entry.name)) continue; if (entry.name.startsWith(".")) continue; copyDir(src, dst, depth + 1); continue; }
        if (depth === 0 && (SKIP_FILES.has(entry.name.toLowerCase()) || entry.name.startsWith("."))) continue;
        if (!SITE_EXT.has(path.extname(entry.name).toLowerCase())) continue;
        fs.copyFileSync(src, dst);
    }
};

fs.rmSync(OUT, { recursive: true, force: true });
copyDir(ROOT, OUT);

//Public settings only: these end up in the browser, so nothing secret may be listed here.
const env = (k) => String(process.env[k] || "").trim();
const lines = [
    "/* Generated at build time by build.js from Vercel environment variables. Do not edit and do not commit. Public values only. */",
    `window.RAOUTE_API_URL = "/api/ai";            // the AI key lives on the server (api/ai.js)`,
    `window.RAOUTE_PEXELS_URL = "/api/pexels";     // the Pexels key lives on the server (api/pexels.js)`
];
const PUBLIC = [["RAOUTE_BACKEND_URL", "string"], ["RAOUTE_GOOGLE_CLIENT_ID", "string"], ["RAOUTE_FEEDBACK_ENDPOINT", "string"], ["CARTO_API_KEY", "string"], ["RAOUTE_DAILY_LIMIT", "number"]];
const missing = [];
for (const [name, type] of PUBLIC) {
    const v = env(name);
    if (!v) { missing.push(name); continue; }
    if (/AIza[0-9A-Za-z_-]{20}|sk-[A-Za-z0-9]{20}/.test(v) && name !== "CARTO_API_KEY") { console.error(`[build] ${name} looks like a secret key. Public settings must not contain secrets.`); process.exit(1); }
    lines.push(`window.${name} = ${type === "number" && Number.isFinite(Number(v)) ? Number(v) : JSON.stringify(v)};`);
}
//The pages still call api.pexels.com with PEXELS_API_KEY: send those calls to our server instead. "server" is only a placeholder, not a key.
lines.push(`window.PEXELS_API_KEY = "server";
(function () {
    var realFetch = window.fetch, direct = "https://api.pexels.com/v1/search";
    window.fetch = function (input, options) {
        if (typeof input === "string" && input.indexOf(direct) === 0) return realFetch.call(window, window.RAOUTE_PEXELS_URL + input.slice(direct.length), { signal: options && options.signal });
        return realFetch.apply(window, arguments);
    };
})();`);
fs.writeFileSync(path.join(OUT, "config.js"), lines.join("\n") + "\n");

/* ---------- search engines: sitemap.xml, robots.txt and tags added to the pages in dist/ (your own files are not changed) ---------- */
const SITE = (env("SITE_URL") || "https://raoute-ai-travel-planner.vercel.app").replace(/\/+$/, "");
const PUBLIC_PAGES = ["index", "planning", "foodtour", "about", "contact", "faq", "privacy", "imprint", "terms"];
const PRIVATE_PAGES = ["account", "usersettings", "itinerary", "saved", "404"];     // kept out of search results
const hasImage = fs.existsSync(path.join(OUT, "img", "og-image.png"));
const attr = (v) => v.replace(/"/g, "&quot;").replace(/</g, "&lt;");
const addToHead = (page, make) => {
    const file = path.join(OUT, `${page}.html`);
    if (!fs.existsSync(file)) return false;
    const html = fs.readFileSync(file, "utf8");
    const tags = make(html).filter(Boolean);
    if (tags.length && /<\/head>/i.test(html)) fs.writeFileSync(file, html.replace(/<\/head>/i, (end) => `    ${tags.join("\n    ")}\n${end}`));
    return true;
};
const urlOf = (p) => (p === "index" ? `${SITE}/` : `${SITE}/${p}.html`);
//Titles, descriptions and headings used in search results. Edit the text here; set a value to "" to keep what the page already has.
const SEO_TEXT = {
    index: {
        title: "Raoute — AI Travel Planner & Vietnam Food Tour",
        description: "Raoute is an AI travel planner for personalized day-by-day trips in the US and Vietnam, with a Vietnam food tour from breakfast to late night."
    },
    about: { description: "About Raoute, an AI travel companion for planning trips across the US and Vietnam, including a Vietnam food tour." },
    planning: { heading: "Plan your trip with the Raoute AI travel planner" }
};
for (const [page, text] of Object.entries(SEO_TEXT)) {
    const file = path.join(OUT, `${page}.html`);
    if (!fs.existsSync(file)) continue;
    let html = fs.readFileSync(file, "utf8");
    if (text.title) html = html.replace(/<title>[^<]*<\/title>/i, () => `<title>${text.title.replace(/&/g, "&amp;")}</title>`);
    if (text.description) html = html.replace(/(<meta\s+name="description"\s+content=")[^"]*(")/i, (m, a, b) => a + attr(text.description) + b);
    //A heading for search engines and screen readers, only when the page has none. It takes no space on screen.
    if (text.heading && !/<h1[\s>]/i.test(html)) html = html.replace(/<body[^>]*>/i, (body) => `${body}\n    <h1 style="position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap">${text.heading}</h1>`);
    fs.writeFileSync(file, html);
}
const listed = PUBLIC_PAGES.filter((p) => addToHead(p, (html) => {
    const title = ((html.match(/<title>([^<]*)<\/title>/i) || [])[1] || "Raoute").trim();
    const desc = (html.match(/<meta\s+name="description"\s+content="([^"]*)"/i) || [])[1] || "";
    const og = [["og:type", "website"], ["og:site_name", "Raoute"], ["og:title", title], ["og:description", desc], ["og:url", urlOf(p)]];
    if (hasImage) og.push(["og:image", `${SITE}/img/og-image.png`], ["og:image:width", "1200"], ["og:image:height", "630"]);
    return [
        !/rel=["']canonical["']/i.test(html) && `<link rel="canonical" href="${urlOf(p)}">`,
        ...(/property=["']og:/i.test(html) ? [] : og.filter(([, v]) => v).map(([k, v]) => `<meta property="${k}" content="${attr(v)}">`)),
        hasImage && '<meta name="twitter:card" content="summary_large_image">',
        p === "index" && !/application\/ld\+json/i.test(html) && `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "WebSite", name: "Raoute", url: `${SITE}/` })}</script>`
    ];
}));
PRIVATE_PAGES.forEach((p) => addToHead(p, (html) => [!/name=["']robots["']/i.test(html) && '<meta name="robots" content="noindex">']));
fs.writeFileSync(path.join(OUT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${listed.map((p) => `  <url><loc>${urlOf(p)}</loc></url>`).join("\n")}\n</urlset>\n`);
fs.writeFileSync(path.join(OUT, "robots.txt"), `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`[build] search files for ${SITE}: ${listed.length} pages in sitemap.xml${hasImage ? "" : " (no img/og-image.png, so links are shared without a picture)"}`);

const count = (d) => fs.readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? count(path.join(d, e.name)) : 1), 0);
console.log(`[build] dist/ ready with ${count(OUT)} files.`);
if (missing.length) console.log(`[build] not set (those features are off until you add them): ${missing.join(", ")}`);
for (const secret of ["GEMINI_API_KEY", "GEMINI_MODEL", "PEXELS_API_KEY"]) if (!env(secret)) console.log(`[build] warning: ${secret} is not set. It is read by the functions at run time, so the related feature will answer with an error until you add it in Vercel.`);
