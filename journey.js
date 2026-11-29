/* Raoute – Upgrade 10: "Start journey" (shared by foodtour.html and itinerary.html)
   Usage:
     RaouteJourney.start({ source: "food|trip", title: "Day 1", stops: [{id,name,query,lat,lng}], index: 0 })
     RaouteJourney.isDone(id)  -> true if the stop was finished
   Flow: Start -> Google Maps (route from the user's current location) -> user comes back -> Finish -> next stop -> Start ...
*/
(function () {
    "use strict";
    const KEY = "raoute_journey_v1";
    const lang = () => { try { return (window.RaouteSettings && RaouteSettings.state.lang) || localStorage.getItem("raoute_lang") || "en"; } catch { return "en"; } };
    const T = {
        en: { stop: "Stop", of: "of", start: "Start journey", go: "Navigate again", finish: "Finish", skip: "Skip", end: "End journey", next: "Next stop", done: "Journey complete!", doneSub: "You visited all your stops.", close: "Close", opened: "Google Maps opened — tap Finish when you arrive and are done here.", visited: "Visited" },
        vi: { stop: "Điểm", of: "/", start: "Bắt đầu hành trình", go: "Chỉ đường lại", finish: "Hoàn thành", skip: "Bỏ qua", end: "Kết thúc hành trình", next: "Điểm tiếp theo", done: "Hoàn thành hành trình!", doneSub: "Bạn đã đi hết các điểm.", close: "Đóng", opened: "Đã mở Google Maps — nhấn Hoàn thành khi bạn đã đến và xong việc tại đây.", visited: "Đã đi" },
        es: { stop: "Parada", of: "de", start: "Iniciar viaje", go: "Navegar de nuevo", finish: "Terminar", skip: "Omitir", end: "Terminar viaje", next: "Siguiente parada", done: "¡Viaje completado!", doneSub: "Visitaste todas tus paradas.", close: "Cerrar", opened: "Google Maps abierto — pulsa Terminar cuando hayas llegado y acabado aquí.", visited: "Visitado" }
    };
    const t = (k) => (T[lang()] || T.en)[k] || T.en[k];
    const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

    let state = null; // { source, title, stops, index, done:[ids], opened:bool, finished:bool }
    try { state = JSON.parse(sessionStorage.getItem(KEY) || "null"); } catch { state = null; }
    const save = () => { try { state ? sessionStorage.setItem(KEY, JSON.stringify(state)) : sessionStorage.removeItem(KEY); } catch { /* ignore */ } };

    //Google Maps directions: no origin => Google uses the user's current location
    const mapsUrl = (s) => {
        const dest = (typeof s.lat === "number" && typeof s.lng === "number") ? `${s.lat},${s.lng}` : (s.query || s.name);
        return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}&travelmode=driving&dir_action=navigate`;
    };

    const css = `
    .rj-bar{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:9000;width:min(560px,calc(100vw - 24px));background:#1b1d22;color:#fff;border:1px solid rgba(255,255,255,.14);border-radius:18px;box-shadow:0 12px 40px rgba(0,0,0,.35);padding:14px 16px;font-family:"Plus Jakarta Sans",system-ui,sans-serif}
    .rj-top{display:flex;align-items:center;gap:10px}
    .rj-badge{flex:none;min-width:34px;height:34px;border-radius:50%;background:#2563eb;color:#fff;display:grid;place-items:center;font-weight:700;font-size:14px}
    .rj-info{flex:1;min-width:0}
    .rj-step{font-size:12px;opacity:.7;margin:0}
    .rj-name{font-size:15px;font-weight:700;margin:2px 0 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .rj-x{flex:none;background:none;border:0;color:inherit;opacity:.6;cursor:pointer;font-size:20px;line-height:1;padding:4px 6px}
    .rj-x:hover{opacity:1}
    .rj-hint{font-size:12px;opacity:.75;margin:8px 0 0}
    .rj-actions{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}
    .rj-btn{flex:1;min-width:110px;border:1px solid rgba(255,255,255,.3);background:transparent;color:#fff;border-radius:12px;padding:10px 12px;font:600 14px inherit;cursor:pointer}
    .rj-btn.primary{background:#2563eb;border-color:#2563eb;color:#fff}
    .rj-btn.ok{background:#16a34a;border-color:#16a34a;color:#fff}
    .rj-btn:hover{filter:brightness(1.1)}
    .rj-dots{display:flex;gap:5px;margin-top:10px}
    .rj-dots span{flex:1;height:4px;border-radius:3px;background:rgba(127,127,127,.35)}
    .rj-dots span.d{background:#16a34a}.rj-dots span.c{background:#2563eb}
    .rj-start-btn{display:inline-flex;align-items:center;gap:6px;border:0;border-radius:10px;padding:8px 14px;background:#2563eb;color:#fff;font:600 13px inherit;cursor:pointer}
    .rj-start-btn:hover{filter:brightness(1.1)}
    .rj-visited[hidden]{display:none}
    .rj-visited{display:inline-flex;align-items:center;gap:5px;font-size:12px;font-weight:700;color:#16a34a}
    `;
    const style = document.createElement("style"); style.textContent = css; document.head.appendChild(style);

    let bar = null;
    const ensureBar = () => { if (!bar) { bar = document.createElement("div"); bar.className = "rj-bar"; document.body.appendChild(bar); } return bar; };
    const hideBar = () => { if (bar) { bar.remove(); bar = null; } };

    const render = () => {
        if (!state) { hideBar(); refreshButtons(); return; }
        const b = ensureBar();
        const n = state.stops.length;
        const dots = `<div class="rj-dots">${state.stops.map((s, i) => `<span class="${state.done.includes(s.id) ? "d" : i === state.index ? "c" : ""}"></span>`).join("")}</div>`;
        if (state.finished) {
            b.innerHTML = `<div class="rj-top"><div class="rj-badge" style="background:#16a34a">✓</div><div class="rj-info"><p class="rj-name">${t("done")}</p><p class="rj-step">${t("doneSub")}</p></div><button class="rj-x" data-rj="end" aria-label="${t("close")}">×</button></div>${dots}`;
        } else {
            const s = state.stops[state.index];
            b.innerHTML = `
            <div class="rj-top"><div class="rj-badge">${state.index + 1}</div>
              <div class="rj-info"><p class="rj-step">${t("stop")} ${state.index + 1} ${t("of")} ${n}${state.title ? " · " + esc(state.title) : ""}</p><p class="rj-name">${esc(s.name)}</p></div>
              <button class="rj-x" data-rj="end" aria-label="${t("end")}" title="${t("end")}">×</button></div>
            ${state.opened ? `<p class="rj-hint">${t("opened")}</p>` : ""}
            <div class="rj-actions">
              <button class="rj-btn primary" data-rj="go">${state.opened ? t("go") : t("start")}</button>
              <button class="rj-btn ok" data-rj="finish">${t("finish")}</button>
              <button class="rj-btn" data-rj="skip">${t("skip")}</button>
            </div>${dots}`;
        }
        refreshButtons();
    };

    const advance = () => {
        if (state.index >= state.stops.length - 1) { state.finished = true; state.opened = false; }
        else { state.index++; state.opened = false; }
        save(); render();
    };
    const openMaps = () => {
        const s = state.stops[state.index];
        state.opened = true; save();
        window.open(mapsUrl(s), "_blank", "noopener");
        render();
    };

    document.addEventListener("click", (e) => {
        const a = e.target.closest("[data-rj]"); if (!a || !state) return;
        const act = a.dataset.rj;
        if (act === "go") openMaps();
        else if (act === "finish") { const s = state.stops[state.index]; if (!state.done.includes(s.id)) state.done.push(s.id); advance(); }
        else if (act === "skip") advance();
        else if (act === "end") { state = null; save(); render(); }
    });

    //Buttons on cards: <button data-rj-start="placeId" data-rj-scope="..."> are wired by the host page through start().
    const refreshButtons = () => {
        document.querySelectorAll("[data-rj-visited]").forEach(el => {
            const id = el.dataset.rjVisited;
            el.hidden = !(state && state.done.includes(id));
        });
        document.dispatchEvent(new CustomEvent("raoute:journey", { detail: state }));
    };

    window.RaouteJourney = {
        start(opts) {
            const stops = (opts.stops || []).filter(s => s && s.name);
            if (!stops.length) return;
            const prevDone = state && state.source === opts.source ? state.done : [];
            state = { source: opts.source || "trip", title: opts.title || "", stops, index: Math.min(Math.max(opts.index || 0, 0), stops.length - 1), done: prevDone, opened: false, finished: false };
            save(); render(); openMaps();
        },
        isDone: (id) => !!(state && state.done.includes(id)),
        active: () => state,
        buttonHTML: (label) => `<button type="button" class="rj-start-btn" data-rj-begin><span aria-hidden="true">➤</span> ${esc(label || t("start"))}</button>`,
        visitedHTML: (id) => `<span class="rj-visited" data-rj-visited="${esc(id)}"${state && state.done.includes(id) ? "" : " hidden"}>✓ ${t("visited")}</span>`,
        label: t
    };
    if (state) render();
})();