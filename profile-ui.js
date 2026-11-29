/* profile-ui.js — Raoute: the wordmark and the profile photo. Load it after auth.js on every page.

   1) Wordmark. Turns the plain text "Raoute" in .topnav-logo / .brand into a wordmark whose "o" is a ring with a coral dot
      (a stop on a route). The look is in pages-polish.css (.rt-wm / .rt-o).

   2) Profile photo.
      - Nobody has a photo yet: a neutral grey silhouette, like Facebook's default picture.
      - A Google account that has a picture keeps it, until the person picks their own.
      - Click the picture in the account menu, on Settings or on the Account page to choose a photo from the computer.
        It is cropped to a centred square, shrunk to 200 px and kept in this browser, separately for each signed-in email
        (and for a guest). It does not leave the browser; nothing is sent to the backend.
      RaouteAvatar.get() / .set(dataUrl) / .clear() / .isCustom()   Event "raoute:avatar" fires after any change. */
(() => {
    "use strict";

    /* ---------------- wordmark ---------------- */
    const WORDMARK = '<b class="rt-wm" aria-hidden="true">Ra<u class="rt-o"></u>ute</b>';
    document.querySelectorAll(".topnav-logo, .brand").forEach(el => {
        if (el.querySelector(".rt-wm")) return;
        el.setAttribute("aria-label", "Raoute");
        [...el.childNodes].forEach(node => {
            if (node.nodeType !== 3 || !/Raoute/.test(node.nodeValue)) return;
            const tpl = document.createElement("template");
            tpl.innerHTML = node.nodeValue.replace("Raoute", WORDMARK);
            node.replaceWith(tpl.content);
        });
    });

    /* ---------------- profile photo ---------------- */
    const STORE = "raoute_avatar_v1";
    const SIZE = 200;
    const DEFAULT = "data:image/svg+xml;utf8," + encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#e4e6eb"/>'
        + '<circle cx="50" cy="39" r="17" fill="#a6a9ae"/><path d="M13 100c0-23 16-37 37-37s37 14 37 37z" fill="#a6a9ae"/></svg>');

    const T = {
        en: { change: "Change profile photo", done: "Profile photo updated", bad: "That file is not an image", fail: "Could not read that image", big: "Please choose an image under 15 MB", remove: "Remove photo", removed: "Profile photo removed" },
        vi: { change: "Đổi ảnh đại diện", done: "Đã cập nhật ảnh đại diện", bad: "Tệp này không phải là ảnh", fail: "Không đọc được ảnh này", big: "Vui lòng chọn ảnh dưới 15 MB", remove: "Xoá ảnh", removed: "Đã xoá ảnh đại diện" },
        es: { change: "Cambiar foto de perfil", done: "Foto de perfil actualizada", bad: "Ese archivo no es una imagen", fail: "No se pudo leer la imagen", big: "Elige una imagen de menos de 15 MB", remove: "Quitar foto", removed: "Foto de perfil eliminada" }
    };
    const lang = () => { try { return (window.RaouteSettings && RaouteSettings.state.lang) || "en"; } catch { return "en"; } };
    const t = (k) => (T[lang()] || T.en)[k] || T.en[k];

    const authUser = () => { try { return window.RaouteAuth ? RaouteAuth.user() : null; } catch { return null; } };
    const who = () => { const u = authUser(); return (u && (u.email || u.id)) || "guest"; };
    const readAll = () => { try { return JSON.parse(localStorage.getItem(STORE) || "{}") || {}; } catch { return {}; } };
    const writeAll = (all) => { try { localStorage.setItem(STORE, JSON.stringify(all)); return true; } catch { return false; } };

    const custom = () => readAll()[who()] || "";
    const current = () => custom() || (authUser() && authUser().picture) || DEFAULT;

    const TARGETS = ".account-avatar, .account-dropdown-header .avatar-lg, .set-avatar, .acc-avatar";
    const EDITABLE = ".account-dropdown-header .avatar-lg, .set-avatar, .acc-avatar";
    const marks = new WeakMap();
    let painting = false;

    const paint = (el) => {
        const src = current();
        if (marks.get(el) === src && el.querySelector("img.rt-ava")) return;
        painting = true;
        el.textContent = "";
        const img = document.createElement("img");
        img.className = "rt-ava"; img.alt = ""; img.draggable = false; img.referrerPolicy = "no-referrer"; img.src = src;
        img.setAttribute("data-no-i18n", "");
        img.addEventListener("error", () => { if (img.src !== DEFAULT) img.src = DEFAULT; }); //a broken picture falls back to the silhouette
        el.appendChild(img);
        marks.set(el, src);
        painting = false;
    };
    const paintAll = () => document.querySelectorAll(TARGETS).forEach(paint);

    /* ---------------- choosing a photo ---------------- */
    let toastTimer = 0;
    const toast = (msg) => {
        let el = document.querySelector(".rt-toast");
        if (!el) { el = document.createElement("div"); el.className = "rt-toast"; el.setAttribute("role", "status"); document.body.appendChild(el); }
        el.textContent = msg; el.classList.add("show");
        clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
    };

    //Centred square crop, EXIF rotation respected where the browser supports it
    const toSquare = async (file) => {
        let src, w, h, release = () => { };
        if (window.createImageBitmap) {
            try { src = await createImageBitmap(file, { imageOrientation: "from-image" }); w = src.width; h = src.height; release = () => src.close && src.close(); } catch { src = null; }
        }
        if (!src) {
            const url = URL.createObjectURL(file);
            src = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
            w = src.naturalWidth; h = src.naturalHeight; release = () => URL.revokeObjectURL(url);
        }
        const side = Math.min(w, h), sx = (w - side) / 2, sy = (h - side) / 2;
        const canvas = document.createElement("canvas"); canvas.width = canvas.height = SIZE;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, SIZE, SIZE); //a transparent PNG would turn black as a JPEG
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(src, sx, sy, side, side, 0, 0, SIZE, SIZE);
        release();
        return canvas.toDataURL("image/jpeg", 0.85);
    };

    const set = (dataUrl) => {
        const all = readAll(); all[who()] = dataUrl;
        if (!writeAll(all)) return false;
        paintAll(); document.dispatchEvent(new CustomEvent("raoute:avatar")); return true;
    };
    const clear = () => {
        const all = readAll(); delete all[who()]; writeAll(all);
        paintAll(); document.dispatchEvent(new CustomEvent("raoute:avatar"));
    };

    const input = document.createElement("input");
    input.type = "file"; input.accept = "image/*"; input.hidden = true;
    document.body.appendChild(input);
    input.addEventListener("change", async () => {
        const file = input.files && input.files[0]; input.value = "";
        if (!file) return;
        if (!/^image\//.test(file.type)) return toast(t("bad"));
        if (file.size > 15 * 1024 * 1024) return toast(t("big"));
        try { toast(set(await toSquare(file)) ? t("done") : t("fail")); } catch { toast(t("fail")); }
    });

    const makeEditable = (el) => {
        if (el.classList.contains("rt-ava-edit")) return;
        el.classList.add("rt-ava-edit");
        el.setAttribute("role", "button"); el.setAttribute("tabindex", "0"); el.setAttribute("aria-label", t("change")); el.title = t("change");
        el.addEventListener("click", (e) => { e.preventDefault(); input.click(); });
        el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); input.click(); } });
    };

    //Settings page: a "Remove photo" button next to the sign-in button, shown only when a photo was chosen
    const ensureRemove = () => {
        const strip = document.querySelector(".set-user"); if (!strip) return;
        let btn = strip.querySelector(".rt-remove");
        if (!btn) {
            btn = document.createElement("button"); btn.type = "button"; btn.className = "rt-remove";
            btn.addEventListener("click", () => { clear(); toast(t("removed")); });
            const anchor = strip.querySelector("#set-auth-btn"); strip.insertBefore(btn, anchor || null);
        }
        btn.textContent = t("remove"); btn.hidden = !custom();
    };

    const refresh = () => { paintAll(); ensureRemove(); };

    const boot = () => {
        document.querySelectorAll(EDITABLE).forEach(makeEditable);
        paintAll(); ensureRemove();
        //Auth.js, settings and the account page rewrite these elements; paint the picture again whenever they do
        const obs = new MutationObserver(() => { if (!painting) document.querySelectorAll(TARGETS).forEach(paint); });
        document.querySelectorAll(TARGETS).forEach(el => obs.observe(el, { childList: true }));
        document.addEventListener("raoute:auth", refresh);
        window.addEventListener("storage", (e) => { if (e.key === STORE) refresh(); }); //another tab changed the photo: update this one too
        document.addEventListener("raoute:avatar", ensureRemove);
        document.addEventListener("raoute:settings-changed", () => { document.querySelectorAll(".rt-ava-edit").forEach(el => { el.setAttribute("aria-label", t("change")); el.title = t("change"); }); ensureRemove(); });
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();


    /* ---------------- instructions for Raoute's AI (shared by the account page and the planner) ----------------
       Everybody starts with the sample below. When a signed-in person edits it, their own text replaces it.
       It is kept in the account preferences (preferences.aiPrompt) and mirrored in this browser as a fallback.
       "(none)" means the person cleared it on purpose, so the sample must not come back. */
    const AI_SAMPLE = "Plan relaxed days with one main highlight and one or two lighter stops. Mix well-known places with local favourites, and include local food at every meal. Keep walking short and group places that are close together. Prefer mid-range stays with good reviews. Tell me roughly how long each stop takes and how to get there, and suggest an alternative when a place may be crowded or closed.";
    const AI_NONE = "(none)", AI_KEY = "raoute_ai_prompt_v1", AI_MAX = 1200;
    const aiMirror = () => { try { return JSON.parse(localStorage.getItem(AI_KEY) || "{}") || {}; } catch { return {}; } };
    const aiOwner = (p) => String((p && p.email) || "").toLowerCase();
    const aiRaw = (p) => {
        const pr = (p && p.preferences) || {};
        if (typeof pr.aiPrompt === "string") return pr.aiPrompt;
        const m = aiMirror()[aiOwner(p)];
        return typeof m === "string" ? m : null;
    };
    window.RaouteAIPrompt = {
        SAMPLE: AI_SAMPLE, NONE: AI_NONE, MAX: AI_MAX,
        raw: aiRaw,                                                   // null = never edited
        isSample: (p) => aiRaw(p) === null,
        resolve: (p) => { const v = aiRaw(p); return v === null ? AI_SAMPLE : (v === AI_NONE ? "" : String(v)); },
        remember: (p, text) => { const m = aiMirror(); m[aiOwner(p)] = text; try { localStorage.setItem(AI_KEY, JSON.stringify(m)); } catch { /* storage full */ } }
    };

    window.RaouteAvatar = { get: current, set, clear, isCustom: () => !!custom(), defaultImage: DEFAULT };
})();