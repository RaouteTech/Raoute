/* config.example.js — copy this file to config.js for LOCAL development (for example with VS Code Live Server).
   config.js is git-ignored. On Vercel, config.js is generated automatically by scripts/build.js from environment variables,
   so you do not upload it. */

// ---------- public settings (the same values as the PUBLIC section of .env.example) ----------
window.RAOUTE_BACKEND_URL = "";          // https://script.google.com/macros/s/<id>/exec
window.RAOUTE_GOOGLE_CLIENT_ID = "";     // xxxx.apps.googleusercontent.com
window.RAOUTE_DAILY_LIMIT = 5;
window.RAOUTE_FEEDBACK_ENDPOINT = "";    // leave empty to use FormSubmit
window.CARTO_API_KEY = "";

// ---------- AI: pick ONE of the two ----------
// A) Use your deployed server (best: no key on your computer). Add http://127.0.0.1:5500 to ALLOWED_ORIGINS in Vercel first.
window.RAOUTE_API_URL = "https://YOUR-SITE.vercel.app/api/ai";
// B) Call Gemini directly with a key of your own. Local use only: this file must never be committed or uploaded.
// window.RAOUTE_API_URL = "https://generativelanguage.googleapis.com/v1beta/models/YOUR_MODEL:generateContent?key=YOUR_KEY";

// ---------- Pexels photos: pick ONE ----------
window.RAOUTE_PEXELS_URL = "https://YOUR-SITE.vercel.app/api/pexels";   // A) deployed server
// window.PEXELS_API_KEY = "YOUR_PEXELS_KEY";                          // B) direct, local use only