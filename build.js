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

const count = (d) => fs.readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? count(path.join(d, e.name)) : 1), 0);
console.log(`[build] dist/ ready with ${count(OUT)} files.`);
if (missing.length) console.log(`[build] not set (those features are off until you add them): ${missing.join(", ")}`);
for (const secret of ["GEMINI_API_KEY", "GEMINI_MODEL", "PEXELS_API_KEY"]) if (!env(secret)) console.log(`[build] warning: ${secret} is not set. It is read by the functions at run time, so the related feature will answer with an error until you add it in Vercel.`);