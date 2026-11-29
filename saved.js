/* foodtour.js — Vietnam Food Tour planner.
   • Places come ONLY from foodplaces.js (the owner's data). Nothing is invented by the AI.
   • "Add more" asks the AI to RECOMMEND from that list (it must answer with ids from the list;
     anything else is ignored). If the AI is unavailable, a local ranking is used instead.
   • Locating places on the map is handled here: exact pin from lat/lng, otherwise name + address. */
(() => {
    "use strict";
    const TOUR_KEY = "raoute_foodtour";
    const $ = (sel, root = document) => root.querySelector(sel);
    const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
    const esc = (t) => String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    const RS = () => window.RaouteSettings;
    const curLang = () => RS().state.lang;
    //A field may be a plain string or { en, vi, es } — pick the visitor's language, then fall back
    const L = (v) => {
        if (v == null) return "";
        if (typeof v === "string") return v;
        return v[curLang()] || v.en || v.vi || Object.values(v)[0] || "";
    };

    //-------------------------------------------------- constants
    const TYPES = {
        breakfast:     { icon: "fa-bread-slice",          label: "Breakfast",    grad: "linear-gradient(135deg,#f6a23a,#e0575a)", slot: 0 },
        lunch:         { icon: "fa-utensils",             label: "Lunch",        grad: "linear-gradient(135deg,#3d7bd9,#5b3fd4)", slot: 3 },
        "second breakfast": { icon: "fa-mug-hot",         label: "Second breakfast", grad: "linear-gradient(135deg,#c98a4b,#8a5333)", slot: 1 },
        dinner:        { icon: "fa-bowl-rice",            label: "Dinner",       grad: "linear-gradient(135deg,#e5484d,#8a2a4a)", slot: 6 },
        night:         { icon: "fa-martini-glass-citrus", label: "Night",        grad: "linear-gradient(135deg,#7c5cff,#3f3d9c)", slot: 7 },
        cafe:          { icon: "fa-mug-saucer",           label: "Cafe",         grad: "linear-gradient(135deg,#a06b4a,#5a3b2e)", slot: 1 },
        "street-food": { icon: "fa-bowl-food",            label: "Street food",  grad: "linear-gradient(135deg,#ef8a3c,#c2412d)", slot: 2 },
        restaurant:    { icon: "fa-utensils",             label: "Restaurant",   grad: "linear-gradient(135deg,#3d7bd9,#5b3fd4)", slot: 3 },
        dessert:       { icon: "fa-ice-cream",            label: "Dessert",      grad: "linear-gradient(135deg,#ef7fb0,#a24bd0)", slot: 4 },
        drinks:        { icon: "fa-martini-glass-citrus", label: "Drinks",       grad: "linear-gradient(135deg,#34b58b,#1f7aa8)", slot: 7 },
        "late-night":  { icon: "fa-moon",                 label: "Late night",   grad: "linear-gradient(135deg,#3b3f8f,#1c1b3a)", slot: 8 }
    };
    TYPES["late night"] = TYPES["late-night"];   //also accept "late night" written with a space
    const typeOf = (p) => TYPES[p.type] || TYPES.restaurant;
    const typeClass = (p) => String(p.type || "").trim().replace(/\s+/g, "-");
    //Nine two-hour windows from early morning to late night — the drop targets of the timeline
    const SLOT_LABELS = ["Breakfast", "Coffee & second breakfast", "Morning snacks", "Lunch", "Afternoon treats",
        "Early evening bites", "Dinner", "Evening drinks & snacks", "Late night"];
    const SLOT_COUNT = SLOT_LABELS.length;

    //-------------------------------------------------- time helpers
    const pad = (n) => String(n).padStart(2, "0");
    const toMin = (t) => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(t || "")); return m ? (+m[1]) * 60 + (+m[2]) : null; };
    const fromMin = (m) => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`;
    const slotStartMin = (i) => (6 + i * 2) * 60;
    const slotRange = (i) => `${fromMin(slotStartMin(i))} – ${fromMin(slotStartMin(i) + 120)}`;
    const slotOfTime = (t) => {
        const m = toMin(t); if (m === null) return 3;
        let h = m / 60; if (h < 4) h += 24; else if (h < 6) h = 6;
        return Math.max(0, Math.min(SLOT_COUNT - 1, Math.floor((h - 6) / 2)));
    };
    const sortKey = (t) => { const m = toMin(t) ?? 720; return m < 240 ? m + 1440 : m; };   // after-midnight times sort last
    const isOpenAt = (p, t) => {
        const a = toMin(p.openFrom), b = toMin(p.openTo), x = toMin(t);
        if (a === null || b === null || x === null) return true;
        return b <= a ? (x >= a || x <= b) : (x >= a && x <= b);
    };
    const fitsOpen = (p, s) => toMin(p.openFrom) !== null && toMin(p.openTo) !== null &&
        isOpenAt(p, fromMin(slotStartMin(s) + 30)) && isOpenAt(p, fromMin(slotStartMin(s) + 90));
    //The time to show when a place is put in a slot: its own best time if it falls there, else an opening-hours-safe time
    const placeTimeFor = (p, slot) => {
        if (p.bestTime && slotOfTime(p.bestTime) === slot) return p.bestTime;
        for (const add of [0, 30, 60, 90]) { const t = fromMin(slotStartMin(slot) + add); if (isOpenAt(p, t)) return t; }
        return fromMin(slotStartMin(slot));
    };

    //Data comes from foodplaces.js (loaded before this file)
    const PROVINCES = typeof FOOD_PROVINCES !== "undefined" ? FOOD_PROVINCES : [];
    const RAW_PLACES = typeof FOOD_PLACES !== "undefined" ? FOOD_PLACES : [];

    const normText = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();
    const flat = (v) => (v == null ? "" : typeof v === "string" ? v : Object.values(v).join(" "));
    const PLACES = [];
    const BY_ID = new Map();
    (() => {
        const issues = [];
        const provKeys = new Set(PROVINCES.map(p => p.key));
        RAW_PLACES.forEach((p, i) => {
            const missing = ["id", "province", "name", "type"].filter(k => !p || !p[k]);
            if (missing.length) { issues.push(`place #${i + 1}: missing ${missing.join(", ")}`); return; }
            if (BY_ID.has(p.id)) { issues.push(`${p.id}: duplicate id (skipped)`); return; }
            if (!TYPES[p.type]) issues.push(`${p.id}: unknown type "${p.type}" (treated as restaurant)`);
            if (!provKeys.has(p.province)) issues.push(`${p.id}: province "${p.province}" is not in FOOD_PROVINCES`);
            if (p.bestTime && toMin(p.bestTime) === null) issues.push(`${p.id}: bestTime "${p.bestTime}" should look like "07:30"`);
            if ((p.lat != null) !== (p.lng != null)) issues.push(`${p.id}: give both lat and lng, or neither`);
            p._slot = p.bestTime && toMin(p.bestTime) !== null ? slotOfTime(p.bestTime)
                : toMin(p.openFrom) !== null ? slotOfTime(p.openFrom) : typeOf(p).slot;
            p._search = normText([p.name, flat(p.dish), flat(p.description), p.address, typeOf(p).label].join(" "));
            PLACES.push(p); BY_ID.set(p.id, p);
        });
        if (issues.length) console.warn(`[foodplaces.js] ${issues.length} thing(s) to fix:\n - ` + issues.join("\n - "));
    })();
    const placesIn = (key) => PLACES.filter(p => p.province === key);
    const provinceOf = (key) => PROVINCES.find(p => p.key === key) || { key };
    const provinceLabel = (key) => { const p = provinceOf(key); return L({ en: p.key, vi: p.vi, es: p.es }); };

    //-------------------------------------------------- state
    let tour = null;                // { provinceKey, days: [{ dayNumber, stops: [{ sid, placeId, time }] }] }
    let activeDay = 0;
    let mapFocus = null;            // placeId while the map is zoomed on one stop
    let pending = null;             // { sid } while the visitor is choosing a slot to move a stop to
    let panel = { mode: "search", query: "", targetSlot: null, stopSid: null, status: "idle", items: [], note: "" };
    let selectedProvince = "";
    let daysCount = 2;
    let nextSid = 1;
    const newSid = () => `s${nextSid++}`;

    const save = () => { try { sessionStorage.setItem(TOUR_KEY, JSON.stringify({ tour, activeDay })); } catch { /* ignore */ } };
    const load = () => {
        try {
            const d = JSON.parse(sessionStorage.getItem(TOUR_KEY) || "null");
            if (!d?.tour?.days?.length) return false;
            d.tour.days.forEach(day => { day.stops = day.stops.filter(s => BY_ID.has(s.placeId)); });   // drop places removed from the data file
            tour = d.tour; activeDay = Math.min(d.activeDay || 0, tour.days.length - 1);
            nextSid = 1 + Math.max(0, ...tour.days.flatMap(day => day.stops.map(s => parseInt(String(s.sid).slice(1), 10) || 0)));
            return true;
        } catch { return false; }
    };

    const dayOf = () => tour.days[activeDay];
    const sortDay = (day) => day.stops.sort((a, b) => slotOfTime(a.time) - slotOfTime(b.time) || sortKey(a.time) - sortKey(b.time));
    const allStops = () => tour.days.flatMap(d => d.stops);
    const inTour = (placeId) => allStops().some(s => s.placeId === placeId);
    const findStop = (sid) => {
        for (const day of tour.days) { const stop = day.stops.find(s => s.sid === sid); if (stop) return { day, stop }; }
        return null;
    };

    //-------------------------------------------------- building a tour from the data
    const buildTour = (provinceKey, days) => {
        const cands = placesIn(provinceKey);
        const used = new Set();
        const grid = Array.from({ length: days }, () => Array(SLOT_COUNT).fill(null));
        const best = (arr) => arr.slice().sort((a, b) => (b.rating || 0) - (a.rating || 0))[0];
        //Pass 1: a place whose own best time is in the slot. Pass 2: leftovers that are open during the slot.
        for (const pass of [1, 2]) {
            for (let d = 0; d < days; d++) {
                for (let s = 0; s < SLOT_COUNT; s++) {
                    if (grid[d][s]) continue;
                    const pool = cands.filter(p => !used.has(p.id));
                    const pick = best(pass === 1 ? pool.filter(p => p._slot === s) : pool.filter(p => p._slot !== s && fitsOpen(p, s)));
                    if (pick) { used.add(pick.id); grid[d][s] = pick; }
                }
            }
        }
        return {
            provinceKey,
            days: grid.map((row, d) => ({
                dayNumber: d + 1,
                stops: row.map((p, s) => p && { sid: newSid(), placeId: p.id, time: placeTimeFor(p, s) }).filter(Boolean)
            }))
        };
    };

    //-------------------------------------------------- finding / recommending places
    const candidatesLeft = () => placesIn(tour.provinceKey).filter(p => !inTour(p.id));
    const searchLocal = (q) => {
        const tokens = normText(q).split(/\s+/).filter(Boolean);
        if (!tokens.length) return [];
        return candidatesLeft().filter(p => tokens.every(t => p._search.includes(t))).slice(0, 12);
    };
    const REASONS = { slot: "Fits this time slot.", variety: "Adds variety to your day.", rated: "A highly rated pick." };
    const rankLocal = (cands, targetSlot) => {
        const have = new Set(dayOf().stops.map(s => TYPES[BY_ID.get(s.placeId)?.type] ? BY_ID.get(s.placeId).type : "restaurant"));
        return cands.map(p => {
            const slotFit = targetSlot == null ? 0 : p._slot === targetSlot ? 5 : fitsOpen(p, targetSlot) ? 2 : 0;
            const variety = have.has(p.type) ? 0 : 2;
            return { place: p, score: slotFit + variety + (p.rating || 0), reason: slotFit >= 5 ? REASONS.slot : variety ? REASONS.variety : REASONS.rated };
        }).sort((a, b) => b.score - a.score).map(({ place, reason }) => ({ place, reason }));
    };
    const alternativesFor = (stop) => {
        const cur = BY_ID.get(stop.placeId), slot = slotOfTime(stop.time);
        return candidatesLeft().map(p => ({
            place: p, reason: "",
            score: (p.type === cur.type ? 3 : 0) + (p._slot === slot ? 4 : fitsOpen(p, slot) ? 2 : 0) + (p.rating || 0) / 5
        })).sort((a, b) => b.score - a.score).slice(0, 6);
    };

    const FOOD_RECOMMEND_SYSTEM = `You are Raoute's Vietnam food guide. A traveller is building a food tour and pressed "Add more".
Choose the places that would best complete their tour from the CANDIDATES list ONLY.
Reply ONLY with one JSON object, no markdown fences: {"recommendations":[{"id": string, "reason": string}]}
Rules:
- At most 5 items, best first.
- "id" must be copied exactly from the CANDIDATES list. Never invent a place or an id.
- "reason": one short, friendly sentence (max 18 words) saying why it fits: the time of day, a dish they don't have yet, variety, or price.
- Prefer places that fill the requested time window (if one is given), differ in type from what is already in the day, and are well rated.`;

    const recommend = async (targetSlot) => {
        panel = { mode: "recommend", query: panel.query, targetSlot, stopSid: null, status: "loading", items: [], note: "" };
        renderPanel();
        const cands = candidatesLeft();
        if (!cands.length) { panel.status = "done"; renderPanel(); return; }
        const local = rankLocal(cands, targetSlot);
        let items = null;
        try {
            if (typeof RAOUTE_API_URL === "undefined") throw new Error("no API configured");
            const payload = {
                province: provinceOf(tour.provinceKey).key,
                requestedWindow: targetSlot == null ? null : `${slotRange(targetSlot)} (${SLOT_LABELS[targetSlot]})`,
                alreadyInThisDay: dayOf().stops.map(s => { const p = BY_ID.get(s.placeId); return `${s.time} ${p.name} (${p.type})`; }),
                CANDIDATES: local.slice(0, 40).map(({ place: p }) => ({
                    id: p.id, name: p.name, type: p.type, dish: L(p.dish), bestTime: p.bestTime || null, rating: p.rating || null, priceVND: p.priceVND || null
                }))
            };
            const res = await fetch(RAOUTE_API_URL, {
                method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    contents: [{ role: "user", parts: [{ text: "TASK: RECOMMEND\n" + JSON.stringify(payload) }] }],
                    systemInstruction: { parts: [{ text: FOOD_RECOMMEND_SYSTEM + RS().languageInstruction() }] },
                    generationConfig: { responseMimeType: "application/json" }
                })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error?.message || `Request failed (${res.status})`);
            const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
            const parsed = JSON.parse(text.replace(/```json|```/g, "").trim());
            const seen = new Set(), valid = new Set(cands.map(p => p.id));
            items = (parsed.recommendations || []).filter(r => r && valid.has(r.id) && !seen.has(r.id) && seen.add(r.id))
                .slice(0, 5).map(r => ({ place: BY_ID.get(r.id), reason: String(r.reason || "") }));   // unknown ids are dropped
            if (!items.length) throw new Error("no usable recommendations");
        } catch {
            items = local.slice(0, 5);
            panel.note = "AI recommendations are unavailable right now — showing our top matches instead.";
        }
        panel.items = items; panel.status = "done";
        renderPanel();
    };

    //-------------------------------------------------- map (locating places)
    const locationQuery = (p) => {
        if (typeof p.lat === "number" && typeof p.lng === "number") return `${p.lat},${p.lng}`;
        return `${p.name}, ${p.address || provinceOf(p.province).key}, Vietnam`;
    };
    //Upgrade 10: start a journey from this stop, following the order of the day
    const startJourney = (sid) => {
        if (!window.RaouteJourney) return;
        const day = dayOf(); sortDay(day);
        const stops = day.stops.map(s => { const p = BY_ID.get(s.placeId); return p && { id: p.id, name: p.name, query: locationQuery(p), lat: p.lat, lng: p.lng }; }).filter(Boolean);
        const idx = day.stops.findIndex(s => s.sid === sid);
        RaouteJourney.start({ source: "food", title: `Day ${day.dayNumber}`, stops, index: Math.max(0, idx) });
    };
    const mapPlan = () => {
        const enc = encodeURIComponent;
        const focus = mapFocus && BY_ID.get(mapFocus);
        if (focus) {
            const q = typeof focus.lat === "number" && typeof focus.lng === "number" ? `${focus.lat},${focus.lng}(${focus.name})` : locationQuery(focus);
            return { label: focus.name, embed: `https://www.google.com/maps?q=${enc(q)}&output=embed`, open: `https://www.google.com/maps/search/?api=1&query=${enc(locationQuery(focus))}`, route: false };
        }
        const stops = dayOf().stops.map(s => BY_ID.get(s.placeId)).filter(Boolean);
        if (stops.length >= 2) {
            const qs = stops.map(locationQuery);
            return { label: "Day route", embed: `https://www.google.com/maps?saddr=${enc(qs[0])}&daddr=${qs.slice(1).map(enc).join("+to:")}&output=embed`,
                     open: `https://www.google.com/maps/dir/${qs.map(enc).join("/")}`, route: true };
        }
        if (stops.length === 1) {
            return { label: "Day route", embed: `https://www.google.com/maps?q=${enc(locationQuery(stops[0]))}&output=embed`,
                     open: `https://www.google.com/maps/search/?api=1&query=${enc(locationQuery(stops[0]))}`, route: true };
        }
        const where = `${provinceOf(tour.provinceKey).key}, Vietnam`;
        return { label: "Day route", embed: `https://www.google.com/maps?q=${enc(where)}&output=embed`, open: `https://www.google.com/maps/search/?api=1&query=${enc(where)}`, route: true };
    };
    const updateMap = () => {
        const plan = mapPlan();
        const frame = $("#food-map-frame");
        if (frame.getAttribute("src") !== plan.embed) frame.setAttribute("src", plan.embed);   // only reload when it really changed
        $("#map-open").setAttribute("href", plan.open);
        $("#map-label").textContent = plan.label;
        $("#map-route-btn").hidden = plan.route;
    };

    //-------------------------------------------------- photos
    const photoCache = new Map();
    const fetchPhoto = async (q) => {
        if (!q || typeof PEXELS_API_KEY === "undefined" || !PEXELS_API_KEY) return null;
        if (photoCache.has(q)) return photoCache.get(q);
        try {
            const res = await fetch(`https://api.pexels.com/v1/search?query=${encodeURIComponent(q)}&per_page=6&orientation=landscape`, { headers: { Authorization: PEXELS_API_KEY } });
            const data = await res.json();
            const photos = data.photos || [];
            const pick = photos[Math.floor(Math.random() * photos.length)];
            const url = pick?.src?.medium || null;
            photoCache.set(q, url); return url;
        } catch { photoCache.set(q, null); return null; }
    };
    const thumbHTML = (p, cls) => {
        const t = typeOf(p);
        const own = p.photo ? `<img src="${esc(p.photo)}" alt="" draggable="false" onerror="this.remove()">` : "";
        const q = p.photo ? "" : `${L(p.dish) || p.name} Vietnamese food`;
        return `<div class="${cls}" style="background:${t.grad}" data-photo="${esc(q)}"><i class="fa-solid ${t.icon}"></i>${own}</div>`;
    };
    const hydratePhotos = (root) => {
        $$("[data-photo]", root).forEach(el => {
            const q = el.dataset.photo; if (!q) return;
            el.dataset.photo = "";
            fetchPhoto(q).then(url => {
                if (!url || el.querySelector("img")) return;
                const img = document.createElement("img");
                img.src = url; img.alt = ""; img.draggable = false; img.loading = "lazy";
                el.appendChild(img);
            });
        });
    };

    //-------------------------------------------------- rendering
    const money = (vnd) => (vnd ? RS().formatMoneyVND(vnd) : "");
    const metaHTML = (p) => {
        const bits = [];
        if (p.rating) bits.push(`<span class="m-rate"><i class="fa-solid fa-star"></i>${Number(p.rating).toFixed(1)}</span>`);
        if (p.priceVND) bits.push(`<span>${money(p.priceVND)}</span>`);
        return bits.join('<span class="m-dot">·</span>');
    };
    const stopCardHTML = (stop) => {
        const p = BY_ID.get(stop.placeId), t = typeOf(p);
        const closed = !isOpenAt(p, stop.time);
        return `
        <article class="stop-card" draggable="true" data-drag="stop:${stop.sid}" data-sid="${stop.sid}">
            ${thumbHTML(p, "food-thumb")}
            <div class="stop-body">
                <div class="stop-top"><span class="type-chip type-${esc(typeClass(p))}">${t.label}</span><span class="stop-time">${esc(stop.time)}</span>
                    ${closed ? `<span class="closed-chip"><i class="fa-solid fa-triangle-exclamation"></i>May be closed at this time</span>` : ""}</div>
                <h4>${esc(p.name)}</h4>
                ${p.dish ? `<p class="stop-dish"><i class="fa-solid fa-bowl-food"></i>${esc(L(p.dish))}</p>` : ""}
                ${p.description ? `<p class="stop-desc">${esc(L(p.description))}</p>` : ""}
                ${p.address ? `<p class="stop-addr"><i class="fa-solid fa-location-dot"></i>${esc(p.address)}</p>` : ""}
                ${p.tip ? `<p class="stop-tip"><i class="fa-solid fa-lightbulb"></i>${esc(L(p.tip))}</p>` : ""}
                <div class="stop-meta">${metaHTML(p)}</div>
                <div class="stop-actions">
                    ${window.RaouteJourney ? `<button type="button" class="primary" data-action="journey" data-sid="${stop.sid}"><span aria-hidden="true">➤</span> ${RaouteJourney.label("start")}</button>${RaouteJourney.visitedHTML(p.id)}` : ""}
                    <button type="button" data-action="map" data-pid="${esc(p.id)}"><i class="fa-solid fa-map-location-dot"></i>Map</button>
                    <button type="button" data-action="move" data-sid="${stop.sid}"><i class="fa-solid fa-arrows-up-down-left-right"></i>Move</button>
                    <button type="button" data-action="change" data-sid="${stop.sid}"><i class="fa-solid fa-shuffle"></i>Change</button>
                    <button type="button" class="danger" data-action="remove" data-sid="${stop.sid}"><i class="fa-solid fa-trash"></i>Remove</button>
                </div>
            </div>
        </article>`;
    };
    const resultCardHTML = (item, action) => {
        const p = item.place, t = typeOf(p);
        const drag = action === "add" ? `draggable="true" data-drag="place:${esc(p.id)}"` : "";
        return `
        <article class="result-card" ${drag}>
            ${thumbHTML(p, "result-thumb")}
            <div class="result-body">
                <div class="stop-top"><span class="type-chip type-${esc(typeClass(p))}">${t.label}</span>${p.bestTime ? `<span class="stop-time">${esc(p.bestTime)}</span>` : ""}</div>
                <h4>${esc(p.name)}</h4>
                ${p.dish ? `<p class="stop-dish"><i class="fa-solid fa-bowl-food"></i>${esc(L(p.dish))}</p>` : ""}
                ${item.reason ? `<p class="result-reason"><i class="fa-solid fa-wand-magic-sparkles"></i>${esc(item.reason)}</p>` : ""}
                <div class="stop-meta">${metaHTML(p)}</div>
                <div class="result-actions">
                    <button type="button" class="primary" data-action="${action}" data-pid="${esc(p.id)}"><i class="fa-solid ${action === "use" ? "fa-check" : "fa-plus"}"></i>${action === "use" ? "Use this" : "Add"}</button>
                    <button type="button" data-action="map" data-pid="${esc(p.id)}"><i class="fa-solid fa-map-location-dot"></i>Map</button>
                </div>
            </div>
        </article>`;
    };

    const COVER_GRADS = ["linear-gradient(135deg,#ff8a1f,#ff4d6d)", "linear-gradient(135deg,#12b5a6,#2f8cff)", "linear-gradient(135deg,#5b4bdb,#ff4d6d)", "linear-gradient(135deg,#ffc22e,#ff7a1a)", "linear-gradient(135deg,#2f8cff,#5b4bdb)"];
    const renderHead = () => {
        const idx = Math.max(0, PROVINCES.findIndex(p => p.key === tour.provinceKey));
        const photo = bannerOf(tour.provinceKey);
        $("#board-head").innerHTML = `
            <div class="board-cover" style="--cover-grad:${COVER_GRADS[idx % COVER_GRADS.length]}">
                ${photo ? `<img class="cover-img" src="${esc(photo)}" alt="" draggable="false" onerror="this.remove()">` : ""}
                <div class="cover-shade"></div>
                <div class="cover-content">
                    <div>
                        <p class="board-eyebrow"><i class="fa-solid fa-utensils"></i>Vietnam Food Tour</p>
                        <h1>${esc(provinceLabel(tour.provinceKey))}</h1>
                        <div class="board-chips"><span><i class="fa-solid fa-location-dot"></i>${esc(provinceLabel(tour.provinceKey))}</span><span>${tour.days.length} days</span><span>${allStops().length} stops</span></div>
                        <p class="board-note"><i class="fa-solid fa-circle-info"></i>Opening hours can change — please double-check before you go.</p>
                    </div>
                    <button type="button" class="food-ghost-btn" data-action="new-tour"><i class="fa-solid fa-rotate-left"></i>New food tour</button>
                </div>
            </div>`;
    };
    const renderTabs = () => {
        $("#day-tabs").innerHTML = tour.days.map((d, i) =>
            `<button type="button" class="day-tab ${i === activeDay ? "active" : ""}" data-tab="${i}">Day ${d.dayNumber}</button>`).join("");
    };
    const renderSummary = () => {
        const day = dayOf();
        const total = day.stops.reduce((sum, s) => sum + (BY_ID.get(s.placeId)?.priceVND || 0), 0);
        $("#day-summary").innerHTML = `<span><i class="fa-solid fa-sack-dollar"></i>Estimated spend per person</span><strong>${total ? money(total) : "—"}</strong><span class="m-dot">·</span><span>${day.stops.length} stops</span>`;
    };
    const renderPending = () => {
        const host = $("#pending-bar");
        if (!pending) { host.hidden = true; host.innerHTML = ""; return; }
        const f = findStop(pending.sid);
        host.hidden = false;
        host.innerHTML = `<span><i class="fa-solid fa-arrows-up-down-left-right"></i>Choose a time slot for ${esc(f ? BY_ID.get(f.stop.placeId).name : "")}</span><button type="button" data-action="cancel-pending">Cancel</button>`;
    };
    const SLOT_ICONS = ["fa-sun", "fa-mug-hot", "fa-cookie-bite", "fa-utensils", "fa-ice-cream", "fa-cloud-sun", "fa-bowl-rice", "fa-martini-glass-citrus", "fa-moon"];
    const SLOT_COLORS = ["#ffb020", "#c07a4a", "#ff8a3d", "#ff5a5f", "#ff6fb1", "#ff9f43", "#e5484d", "#7c5cff", "#3f3d9c"];
    const renderTimeline = () => {
        const day = dayOf();
        $("#timeline").innerHTML = SLOT_LABELS.map((label, i) => {
            const stops = day.stops.filter(s => slotOfTime(s.time) === i);
            return `
            <div class="slot" data-slot="${i}" style="--slot-c:${SLOT_COLORS[i]}">
                <div class="slot-time"><span class="slot-icon"><i class="fa-solid ${SLOT_ICONS[i]}"></i></span><strong>${fromMin(slotStartMin(i))}</strong><span>${slotRange(i)}</span><em>${label}</em>
                    <button type="button" class="slot-add" data-action="addmore" data-slot="${i}"><i class="fa-solid fa-plus"></i>Add more</button></div>
                <div class="slot-drop" data-slot="${i}">
                    ${stops.map(stopCardHTML).join("")}
                    ${stops.length ? "" : `<p class="slot-empty"><i class="fa-solid fa-plus"></i>Drop a place here</p>`}
                    ${pending ? `<button type="button" class="place-here" data-action="place-here" data-slot="${i}"><i class="fa-solid fa-arrow-down-to-line"></i>Place here</button>` : ""}
                </div>
            </div>`;
        }).join("");
        hydratePhotos($("#timeline"));
    };
    const panelTitle = () => {
        if (panel.mode === "change") { const f = panel.stopSid && findStop(panel.stopSid); return `Replace: ${f ? BY_ID.get(f.stop.placeId).name : ""}`; }
        if (panel.mode === "recommend") return panel.targetSlot == null ? "Recommended for you" : `Recommended for you · ${SLOT_LABELS[panel.targetSlot]}`;
        return "Find a food spot";
    };
    const renderResults = () => {
        const host = $("#result-list");
        let html = "";
        if (panel.mode === "search") {
            const found = searchLocal(panel.query);
            if (!panel.query.trim()) html = `<p class="panel-hint">Type a dish or place name to search our list.</p>`;
            else if (!found.length) html = `<p class="panel-hint">No matches. Try another dish or place name.</p>`;
            else html = found.map(p => resultCardHTML({ place: p, reason: "" }, "add")).join("");
        } else if (panel.status === "loading") {
            html = `<p class="panel-hint"><i class="fa-solid fa-circle-notch fa-spin"></i>Asking Raoute for recommendations...</p>`;
        } else if (!panel.items.length) {
            html = `<p class="panel-hint">${panel.mode === "change" ? "No alternatives left for this city." : "You've already added every place we have for this city."}</p>`;
        } else {
            html = (panel.note ? `<p class="panel-note-small"><i class="fa-solid fa-circle-info"></i>${panel.note}</p>` : "") +
                panel.items.map(it => resultCardHTML(it, panel.mode === "change" ? "use" : "add")).join("");
        }
        host.innerHTML = html;
        hydratePhotos(host);
    };
    const renderPanel = () => {
        const searchable = panel.mode !== "change";
        $("#food-panel").innerHTML = `
            <div class="panel-head"><h3>${esc(panelTitle())}</h3>
                ${panel.mode !== "search" ? `<button type="button" class="panel-back" data-action="back-search"><i class="fa-solid fa-arrow-left"></i>Back to search</button>` : ""}</div>
            ${searchable ? `
            <form id="food-search-form" class="food-search">
                <input id="food-search-input" type="search" placeholder="Search by dish, place or street..." value="${esc(panel.query)}" autocomplete="off">
                <button type="submit" aria-label="Search"><i class="fa-solid fa-magnifying-glass"></i></button>
            </form>
            <button type="button" class="addmore-btn" data-action="addmore"><i class="fa-solid fa-wand-magic-sparkles"></i>Add more</button>` : ""}
            <div id="result-list" class="result-list"></div>`;
        renderResults();
    };
    const renderAll = () => {
        renderHead(); renderTabs(); renderSummary(); renderPending(); renderTimeline(); renderPanel(); updateMap();
    };
    const commit = () => { save(); renderAll(); };

    //-------------------------------------------------- tour edits
    const removeStop = (sid) => {
        const f = findStop(sid); if (!f) return;
        f.day.stops = f.day.stops.filter(s => s.sid !== sid);
        if (pending?.sid === sid) pending = null;
        if (panel.stopSid === sid) panel = { ...panel, mode: "search", stopSid: null, items: [] };
        commit();
    };
    //Move a stop into a slot of the given day (cross-day moves included)
    const moveStop = (sid, slot, dayIdx = activeDay) => {
        const f = findStop(sid); if (!f) return;
        f.day.stops = f.day.stops.filter(s => s.sid !== sid);
        f.stop.time = placeTimeFor(BY_ID.get(f.stop.placeId), slot);
        tour.days[dayIdx].stops.push(f.stop);
        tour.days.forEach(sortDay);
        pending = null; commit();
    };
    const addPlace = (placeId, slot, dayIdx = activeDay) => {
        const p = BY_ID.get(placeId); if (!p || inTour(placeId)) return;
        const s = slot == null ? p._slot : slot;
        tour.days[dayIdx].stops.push({ sid: newSid(), placeId, time: placeTimeFor(p, s) });
        sortDay(tour.days[dayIdx]);
        panel.items = panel.items.filter(it => it.place.id !== placeId);
        commit();
    };
    const useAlternative = (placeId) => {
        const f = panel.stopSid && findStop(panel.stopSid), p = BY_ID.get(placeId); if (!f || !p) return;
        const slot = slotOfTime(f.stop.time);                       // keep the time frame the visitor chose
        f.stop.placeId = placeId; f.stop.time = placeTimeFor(p, slot);
        sortDay(f.day);
        panel = { mode: "search", query: "", targetSlot: null, stopSid: null, status: "idle", items: [], note: "" };
        commit();
    };
    const startChange = (sid) => {
        const f = findStop(sid); if (!f) return;
        panel = { mode: "change", query: "", targetSlot: null, stopSid: sid, status: "done", items: alternativesFor(f.stop), note: "" };
        renderPanel();
        if (window.matchMedia("(max-width: 900px)").matches) $("#food-panel").scrollIntoView({ behavior: "smooth", block: "start" });
    };

    //-------------------------------------------------- events (board)
    const board = $("#food-board");
    board.addEventListener("click", (e) => {
        const tab = e.target.closest("[data-tab]");
        if (tab) { activeDay = +tab.dataset.tab; mapFocus = null; save(); renderAll(); return; }
        const a = e.target.closest("[data-action]"); if (!a) return;
        const d = a.dataset;
        switch (d.action) {
            case "remove": removeStop(d.sid); break;
            case "change": startChange(d.sid); break;
            case "move": pending = { sid: d.sid }; renderPending(); renderTimeline(); break;
            case "cancel-pending": pending = null; renderPending(); renderTimeline(); break;
            case "place-here": if (pending) moveStop(pending.sid, +d.slot); break;
            case "journey": startJourney(d.sid); break;
            case "map": mapFocus = d.pid; updateMap(); $("#food-map").scrollIntoView({ behavior: "smooth", block: "center" }); break;
            case "show-route": mapFocus = null; updateMap(); break;
            case "add": addPlace(d.pid, panel.mode === "recommend" ? panel.targetSlot : null); break;
            case "use": useAlternative(d.pid); break;
            case "addmore": recommend(d.slot === undefined ? null : +d.slot); if (window.matchMedia("(max-width: 900px)").matches) $("#food-panel").scrollIntoView({ behavior: "smooth", block: "start" }); break;
            case "back-search": panel = { ...panel, mode: "search", stopSid: null, targetSlot: null, status: "idle", items: [], note: "" }; renderPanel(); break;
            case "new-tour": tour = null; pending = null; mapFocus = null; try { sessionStorage.removeItem(TOUR_KEY); } catch { /* ignore */ } showSetup(); break;
        }
    });
    board.addEventListener("submit", (e) => { if (e.target.id === "food-search-form") e.preventDefault(); });
    let searchTimer = null;
    board.addEventListener("input", (e) => {
        if (e.target.id !== "food-search-input") return;
        panel.query = e.target.value;
        if (panel.mode !== "search") panel = { ...panel, mode: "search", stopSid: null, targetSlot: null, status: "idle", items: [], note: "" };
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => { $(".panel-head h3").textContent = panelTitle(); renderResults(); }, 120);
    });

    //-------------------------------------------------- drag & drop (desktop). Phones use Move / Add buttons.
    let dragging = null;
    board.addEventListener("dragstart", (e) => {
        const el = e.target.closest?.("[data-drag]"); if (!el) return;
        dragging = el.dataset.drag;
        e.dataTransfer.effectAllowed = "move";
        try { e.dataTransfer.setData("text/plain", dragging); } catch { /* ignore */ }
        requestAnimationFrame(() => { el.classList.add("dragging"); board.classList.add("is-dragging"); });
    });
    board.addEventListener("dragend", () => {
        dragging = null; board.classList.remove("is-dragging");
        $$(".dragging, .drag-over", board).forEach(el => el.classList.remove("dragging", "drag-over"));
    });
    board.addEventListener("dragover", (e) => {
        const zone = e.target.closest(".slot-drop, .day-tab"); if (!zone || !dragging) return;
        e.preventDefault(); e.dataTransfer.dropEffect = "move"; zone.classList.add("drag-over");
    });
    board.addEventListener("dragleave", (e) => {
        const zone = e.target.closest(".slot-drop, .day-tab");
        if (zone && !zone.contains(e.relatedTarget)) zone.classList.remove("drag-over");
    });
    board.addEventListener("drop", (e) => {
        const zone = e.target.closest(".slot-drop, .day-tab"); if (!zone) return;
        e.preventDefault(); zone.classList.remove("drag-over");
        const payload = (e.dataTransfer.getData("text/plain") || dragging || "");
        const [kind, id] = [payload.slice(0, payload.indexOf(":")), payload.slice(payload.indexOf(":") + 1)];
        const isTab = zone.classList.contains("day-tab");
        const dayIdx = isTab ? +zone.dataset.tab : activeDay;
        if (kind === "stop") {
            const f = findStop(id); if (!f) return;
            moveStop(id, isTab ? slotOfTime(f.stop.time) : +zone.dataset.slot, dayIdx);
        } else if (kind === "place") {
            addPlace(id, isTab ? null : +zone.dataset.slot, dayIdx);
        }
        dragging = null; board.classList.remove("is-dragging");
    });
    $("#map-route-btn").addEventListener("click", () => { mapFocus = null; updateMap(); });

    //-------------------------------------------------- photos for the landing page (foodslides.js)
    const SLIDES = typeof FOOD_HERO_SLIDES !== "undefined" ? FOOD_HERO_SLIDES : [];
    const DISHES = typeof FOOD_DISHES !== "undefined" ? FOOD_DISHES : [];
    var PROVINCE_PHOTOS = typeof FOOD_PROVINCE_PHOTOS !== "undefined" ? FOOD_PROVINCE_PHOTOS : {};
    var PROVINCE_INFO = typeof FOOD_PROVINCE_INFO !== "undefined" ? FOOD_PROVINCE_INFO : {};   //photo, cover, region, tagline, dishes per province (foodslides.js)
    const infoOf = (key) => PROVINCE_INFO[key] || {};
    const photoOf = (key) => infoOf(key).photo || PROVINCE_PHOTOS[key] || "";
    //Wide banner at the top of the food-tour board: its own image (info.banner), never the card photo. No banner => clean gradient.
    const bannerOf = (key) => infoOf(key).banner || "";
    const coverOf = (key) => infoOf(key).cover || photoOf(key);
    const hasPexels = () => typeof PEXELS_API_KEY !== "undefined" && !!PEXELS_API_KEY;
    //Pexels returns REAL photographs. We take the top (most relevant) hit, in a pre-cropped size, and remember it for a week.
    const photoStore = (() => { try { return JSON.parse(localStorage.getItem("raoute_food_photos") || "{}"); } catch { return {}; } })();
    const firstPhotoCache = new Map();
    const fetchPhotoFirst = (q, size) => {
        if (!q || !hasPexels()) return Promise.resolve(null);
        const key = `${size}::${q}`, hit = photoStore[key];
        if (hit && Date.now() - hit.t < 7 * 864e5) return Promise.resolve(hit.url);
        if (firstPhotoCache.has(key)) return firstPhotoCache.get(key);
        const pr = fetch(`https://api.pexels.com/v1/search?query=${encodeURIComponent(q)}&per_page=1&orientation=${size === "portrait" ? "portrait" : "landscape"}`, { headers: { Authorization: PEXELS_API_KEY } })
            .then(r => r.json())
            .then(d => {
                const src = d.photos?.[0]?.src || {}, url = src[size] || src.large || src.medium || null;
                if (url) { photoStore[key] = { t: Date.now(), url }; try { localStorage.setItem("raoute_food_photos", JSON.stringify(photoStore)); } catch { /* ignore */ } }
                return url;
            }).catch(() => null);
        firstPhotoCache.set(key, pr);
        return pr;
    };
    const preload = (src) => new Promise(res => { const i = new Image(); i.onload = () => res(true); i.onerror = () => res(false); i.src = src; });

    //-------------------------------------------------- hero slider (slide-style photo showcase)
    let slides = [], slideIdx = 0, slideTimer = null;
    const SLIDE_MS = 7000; //ms per slide — raise for slower, lower for faster
    const SLIDE_GRADS = ["linear-gradient(135deg,#ff8a1f,#ff4d6d)", "linear-gradient(135deg,#12b5a6,#2f8cff)", "linear-gradient(135deg,#5b4bdb,#ff4d6d)", "linear-gradient(135deg,#ffc22e,#ff7a1a)"];
    const renderSlides = () => {
        const host = $("#hero-slides"); if (!host) return;
        host.innerHTML = slides.map((sl, i) => `
            <figure class="slide ${i === slideIdx ? "active" : ""}" style="--slide-grad:${SLIDE_GRADS[i % SLIDE_GRADS.length]}">
                <div class="slide-media"><i class="fa-solid fa-bowl-food"></i>${sl.src ? `<img src="${esc(sl.src)}" alt="" draggable="false" style="object-position:${esc(sl.pos || "50% 50%")}">` : ""}</div>
                <figcaption><span class="slide-tag"><i class="fa-solid fa-location-dot"></i>${esc(sl.tag || "Vietnam")}</span>
                    <strong class="slide-title">${esc(L(sl.title))}</strong><span class="slide-sub">${esc(L(sl.sub))}</span></figcaption>
            </figure>`).join("");
        $("#slide-dots").innerHTML = slides.map((_, i) => `<button type="button" class="${i === slideIdx ? "active" : ""}" data-slide="${i}" aria-label="Photo ${i + 1}"></button>`).join("");
        updateSlideCount();
    };
    const updateSlideCount = () => { const c = $("#slide-count"); if (c) c.textContent = `${pad(slideIdx + 1)} / ${pad(slides.length)}`; };
    const restartProgress = () => {
        const bar = $("#slide-progress"); if (!bar) return;
        bar.classList.remove("run"); void bar.offsetWidth;
        if (slideTimer) { bar.style.setProperty("--slide-ms", SLIDE_MS + "ms"); bar.classList.add("run"); }
    };
    const showSlide = (i) => {
        if (!slides.length) return;
        slideIdx = (i + slides.length) % slides.length;
        $$("#hero-slides .slide").forEach((el, n) => el.classList.toggle("active", n === slideIdx));
        $$("#slide-dots button").forEach((el, n) => el.classList.toggle("active", n === slideIdx));
        updateSlideCount(); restartProgress();
    };
    const startSlides = () => {
        stopSlides();
        if (slides.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        slideTimer = setInterval(() => showSlide(slideIdx + 1), SLIDE_MS);
        restartProgress();
    };
    const stopSlides = () => { clearInterval(slideTimer); slideTimer = null; $("#slide-progress")?.classList.remove("run"); };
    const initHero = async () => {
        if (!$("#hero-slider")) return;
        const resolved = await Promise.all(SLIDES.map(async (sl) => {
            let src = null;
            if (sl.img && await preload(sl.img)) src = sl.img;
            if (!src && sl.q) { const url = await fetchPhotoFirst(sl.q, "landscape"); if (url && await preload(url)) src = url; }
            return src ? { ...sl, src } : null;
        }));
        slides = resolved.filter(Boolean);
        if (!slides.length) slides = [{ tag: "Vietnam", title: { en: "Breakfast to midnight", vi: "Từ sáng đến khuya", es: "Del desayuno a la medianoche" }, sub: { en: "Famous eateries, planned day by day", vi: "Những quán ăn nổi tiếng, lên kế hoạch từng ngày", es: "Locales famosos, planificados día a día" } }];
        slideIdx = 0; renderSlides();
        //Two floating photo "stickers" on the corners, taken from other slides
        const stick = slides.filter(sl => sl.src).slice(2, 4);
        $("#hero-stickers").innerHTML = stick.map((sl, i) => `<div class="sticker s${i + 1}"><img src="${esc(sl.src)}" alt="" draggable="false" style="object-position:${esc(sl.pos || "50% 50%")}"><span>${esc(sl.tag || "")}</span></div>`).join("");
        startSlides();
    };
    $("#slide-prev")?.addEventListener("click", () => { showSlide(slideIdx - 1); startSlides(); });
    $("#slide-next")?.addEventListener("click", () => { showSlide(slideIdx + 1); startSlides(); });
    $("#slide-dots")?.addEventListener("click", (e) => { const b = e.target.closest("[data-slide]"); if (b) { showSlide(+b.dataset.slide); startSlides(); } });
    $("#hero-slider")?.addEventListener("mouseenter", stopSlides);
    $("#hero-slider")?.addEventListener("mouseleave", startSlides);
    document.addEventListener("visibilitychange", () => { document.hidden ? stopSlides() : startSlides(); });

    //-------------------------------------------------- "must-try dishes" cards
    const DISH_GRADS = ["linear-gradient(160deg,#ff8a1f,#e0334f)", "linear-gradient(160deg,#12b5a6,#2f8cff)", "linear-gradient(160deg,#ffc22e,#ff7a1a)", "linear-gradient(160deg,#5b4bdb,#ff4d6d)", "linear-gradient(160deg,#2f8cff,#5b4bdb)"];
    const renderDishes = () => {
        const host = $("#dish-strip"); if (!host) return;
        host.innerHTML = DISHES.map((d, i) => `
            <article class="dish-card" style="--dish-grad:${DISH_GRADS[i % DISH_GRADS.length]}">
                <i class="fa-solid fa-bowl-food dish-icon"></i><div class="dish-shade"></div>
                <div class="dish-text"><span class="dish-city">${esc(d.city || "")}</span><h4>${esc(L(d.name))}</h4><p>${esc(L(d.sub))}</p></div>
            </article>`).join("");
        $$(".dish-card", host).forEach(async (card, i) => {
            const d = DISHES[i];
            let src = null;
            if (d.img && await preload(d.img)) src = d.img;
            if (!src && d.q) { const url = await fetchPhotoFirst(d.q, "portrait"); if (url && await preload(url)) src = url; }
            if (!src) return;
            const img = document.createElement("img");
            img.src = src; img.alt = ""; img.draggable = false; img.loading = "lazy";
            img.style.objectPosition = d.pos || "50% 50%";
            card.prepend(img); card.classList.add("has-photo");
        });
    };

    //-------------------------------------------------- setup screen
    const setup = $("#food-setup");
    const chips = $("#province-chips");
    const setMsg = (text) => { $("#setup-message").textContent = text || ""; };
    const TILE_GRADS = ["linear-gradient(135deg,#ff8a1f,#ff4d6d)", "linear-gradient(135deg,#12b5a6,#2f8cff)", "linear-gradient(135deg,#5b4bdb,#ff4d6d)", "linear-gradient(135deg,#ffc22e,#ff7a1a)", "linear-gradient(135deg,#2f8cff,#5b4bdb)"];
    //Regions, words and the extra setup parts (created here so the HTML file needs no change)
    const REGIONS = [
        { key: "all",     label: { en: "All", vi: "Tất cả", es: "Todas" } },
        { key: "north",   label: { en: "North", vi: "Miền Bắc", es: "Norte" } },
        { key: "central", label: { en: "Central", vi: "Miền Trung", es: "Centro" } },
        { key: "south",   label: { en: "South", vi: "Miền Nam", es: "Sur" } }
    ];
    const W_PLACES = { en: "places", vi: "quán", es: "sitios" };
    const W_SOON = { en: "Coming soon", vi: "Sắp có", es: "Próximamente" };
    const W_HIGHLIGHTS = { en: "Highlights", vi: "Nổi bật", es: "Destacados" };
    const W_KNOWN = { en: "Known for", vi: "Nổi tiếng với", es: "Conocido por" };
    //Built-in region of Vietnamese provinces/cities (key = the `key` in FOOD_PROVINCES).
    //To override one, write  region: "north" | "central" | "south"  in FOOD_PROVINCES or FOOD_PROVINCE_INFO.
    const DEFAULT_REGION = {};
    const REGION_KEYS = {
        north: ["Hanoi", "Hai Phong", "Quang Ninh", "Ha Long", "Ninh Binh", "Lao Cai", "Sa Pa", "Ha Giang", "Cao Bang", "Lang Son", "Thai Nguyen", "Bac Ninh", "Bac Giang", "Bac Kan", "Hung Yen", "Phu Tho", "Tuyen Quang", "Son La", "Dien Bien", "Lai Chau", "Hai Duong", "Vinh Phuc", "Nam Dinh", "Thai Binh", "Ha Nam", "Hoa Binh", "Yen Bai"],
        central: ["Thanh Hoa", "Nghe An", "Ha Tinh", "Quang Binh", "Quang Tri", "Hue", "Da Nang", "Hoi An", "Quang Nam", "Quang Ngai", "Binh Dinh", "Quy Nhon", "Phu Yen", "Khanh Hoa", "Nha Trang", "Ninh Thuan", "Binh Thuan", "Phan Thiet", "Kon Tum", "Gia Lai", "Dak Lak", "Dak Nong", "Lam Dong", "Da Lat"],
        south: ["Ho Chi Minh City", "Vung Tau", "Ba Ria - Vung Tau", "Dong Nai", "Binh Duong", "Binh Phuoc", "Tay Ninh", "Long An", "Tien Giang", "Ben Tre", "Vinh Long", "Tra Vinh", "Dong Thap", "An Giang", "Can Tho", "Hau Giang", "Soc Trang", "Bac Lieu", "Ca Mau", "Kien Giang", "Phu Quoc"]
    };
    Object.entries(REGION_KEYS).forEach(([r, keys]) => keys.forEach(k => { DEFAULT_REGION[k] = r; }));
    const regionOf = (p) => p.region || infoOf(p.key).region || DEFAULT_REGION[p.key] || "";
    let regionFilter = "all";
    const regionLabel = (key) => L((REGIONS.find(r => r.key === key) || REGIONS[0]).label);
    const ensureSetupParts = () => {
        if (!$("#region-pills")) { const d = document.createElement("div"); d.id = "region-pills"; d.className = "region-pills"; chips.parentNode.insertBefore(d, chips); }
        if (!$("#province-spotlight")) { const d = document.createElement("div"); d.id = "province-spotlight"; d.className = "province-spotlight"; chips.insertAdjacentElement("afterend", d); }
        if (!$("#place-map")) { const d = document.createElement("div"); d.id = "place-map"; d.className = "place-map"; $("#province-spotlight").insertAdjacentElement("afterend", d); }
    };
    ensureSetupParts();
    const renderSpotlight = () => {
        const host = $("#province-spotlight"); if (!host) return;
        const key = selectedProvince, p = key && PROVINCES.find(x => x.key === key);
        if (!p) { host.innerHTML = ""; return; }
        const info = infoOf(key), list = placesIn(key), photo = coverOf(key);
        const top = list.slice().sort((a, b) => (b.rating || 0) - (a.rating || 0)).slice(0, 3);
        host.innerHTML = `
            <div class="spot-photo" style="--tile-grad:${TILE_GRADS[PROVINCES.indexOf(p) % TILE_GRADS.length]}">${photo ? `<img src="${esc(photo)}" alt="" draggable="false" onerror="this.remove()">` : `<i class="fa-solid fa-utensils"></i>`}</div>
            <div class="spot-body" data-no-i18n>
                <span class="spot-region">${esc(regionOf(p) ? regionLabel(regionOf(p)) : "Vietnam")} · ${list.length ? `${list.length} ${esc(L(W_PLACES))}` : esc(L(W_SOON))}</span>
                <h3>${esc(provinceLabel(key))}</h3>
                ${info.tagline ? `<p class="spot-tag">${esc(L(info.tagline))}</p>` : ""}
                ${(info.dishes || []).length ? `<div class="spot-row"><span class="spot-label">${esc(L(W_KNOWN))}</span>${info.dishes.map(d => `<b>${esc(L(d))}</b>`).join("")}</div>` : ""}
                ${top.length ? `<div class="spot-row"><span class="spot-label">${esc(L(W_HIGHLIGHTS))}</span>${top.map(t => `<span class="spot-chip">${esc(t.name)}</span>`).join("")}</div>` : ""}
            </div>`;
    };

    //-------------------------------------------------- places map on the setup screen (Upgrade 9)
    //A small self-contained map (OpenStreetMap tiles, no API key). Every place of the chosen city is a coloured dot:
    //the colour = the meal time (from bestTime). Hover (or tap) a dot for a quick summary.
    //Position: lat + lng in foodplaces.js (exact). A place without them is looked up once from its name + address
    //(OpenStreetMap Nominatim), remembered in the browser, and drawn with a dashed ring = approximate.
    const MEAL_GROUPS = [
        { key: "breakfast", slots: [0, 1], color: "#ffb020", range: "06:00–10:00", label: { en: "Breakfast", vi: "Bữa sáng", es: "Desayuno" } },
        { key: "lunch",     slots: [2, 3], color: "#ff5a3d", range: "10:00–14:00", label: { en: "Lunch", vi: "Bữa trưa", es: "Almuerzo" } },
        { key: "afternoon", slots: [4, 5], color: "#12b5a6", range: "14:00–18:00", label: { en: "Afternoon", vi: "Buổi chiều", es: "Tarde" } },
        { key: "dinner",    slots: [6],    color: "#7c5cff", range: "18:00–20:00", label: { en: "Dinner", vi: "Bữa tối", es: "Cena" } },
        { key: "night",     slots: [7, 8], color: "#2b2d6e", range: "20:00–24:00", label: { en: "Night", vi: "Ăn đêm", es: "Noche" } }
    ];
    const mealOf = (p) => MEAL_GROUPS.find(g => g.slots.includes(p._slot)) || MEAL_GROUPS[1];
    const MAP_T = {
        title: { en: "Places on the map", vi: "Địa điểm trên bản đồ", es: "Lugares en el mapa" },
        hint: { en: "Hover a dot for details. Drag to move, scroll or +/− to zoom.", vi: "Rê chuột vào chấm để xem thông tin. Kéo để di chuyển, cuộn hoặc +/− để thu phóng.", es: "Pasa el cursor por un punto para ver detalles. Arrastra para mover, usa la rueda o +/− para el zoom." },
        places: { en: "places", vi: "quán", es: "sitios" },
        locating: { en: "locating", vi: "đang định vị", es: "localizando" },
        nopin: { en: "not on the map yet (add lat/lng)", vi: "chưa có vị trí (hãy thêm lat/lng)", es: "sin ubicación (añade lat/lng)" },
        approx: { en: "Approximate location", vi: "Vị trí ước lượng", es: "Ubicación aproximada" },
        empty: { en: "Pick a city to see its places on the map.", vi: "Chọn một thành phố để xem các quán trên bản đồ.", es: "Elige una ciudad para ver sus lugares en el mapa." },
        osm: { en: "© OpenStreetMap contributors", vi: "© Những người đóng góp OpenStreetMap", es: "© Colaboradores de OpenStreetMap" }
    };
    //Map style: CARTO "Voyager" (light, clean, Google-like). Put your key in config.js:   const CARTO_API_KEY = "YOUR_KEY";
    //(only the key itself; a full tile URL containing {z}/{x}/{y} or ?key=... is accepted too). Without a key CARTO shows an "API key required" watermark.
    //To use the standard OpenStreetMap map instead (no key): set url to "https://tile.openstreetmap.org/{z}/{x}/{y}.png" and attr to "© OpenStreetMap contributors".
    const cartoRaw = typeof CARTO_API_KEY !== "undefined" ? String(CARTO_API_KEY || "").trim() : "";
    const cartoUrl = (() => {
        const base = "https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";
        if (!cartoRaw) return base;
        if (/^https?:/i.test(cartoRaw)) {
            if (cartoRaw.includes("{z}")) return cartoRaw;
            const m = cartoRaw.match(/[?&](?:key|api_key)=([^&\s]+)/);
            return m ? `${base}?key=${m[1]}` : base;
        }
        return `${base}?key=${encodeURIComponent(cartoRaw)}`;
    })();
    const MAP_TILES = { url: cartoUrl, attr: "© OpenStreetMap contributors © CARTO" };
    const tileUrl = (z, x, y) => MAP_TILES.url.replace("{z}", z).replace("{x}", x).replace("{y}", y).replace("{r}", window.devicePixelRatio > 1.5 ? "@2x" : "");
    //The map of a city never shows other provinces: it is locked to this area [south, west, north, east] (approximate).
    //Change one with  bounds: [S, W, N, E]  in FOOD_PROVINCES or FOOD_PROVINCE_INFO. A city not listed here is locked to the area around its pins.
    const DEFAULT_BOUNDS = {
        "Hanoi": [20.95, 105.72, 21.12, 105.95], "Ho Chi Minh City": [10.68, 106.55, 10.92, 106.86], "Da Nang": [15.95, 108.10, 16.17, 108.33],
        "Hue": [16.38, 107.50, 16.52, 107.68], "Da Lat": [11.88, 108.36, 12.00, 108.52], "Hoi An": [15.82, 108.28, 15.95, 108.42],
        "Hai Phong": [20.70, 106.55, 20.95, 106.85], "Vung Tau": [10.28, 107.00, 10.48, 107.20]
    };
    const PM = { z: 5, minZ: 3, bounds: null, cx: 0, cy: 0, w: 0, h: 0, items: [], off: new Set(), prov: "", tiles: new Map(), pinned: null, built: false, fitPending: true, userMoved: false };
    const TILE = 256;
    const mercX = (lng, z) => (lng + 180) / 360 * TILE * 2 ** z;
    const mercY = (lat, z) => { const s = Math.sin(lat * Math.PI / 180); return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * TILE * 2 ** z; };
    const unX = (x, z) => x / (TILE * 2 ** z) * 360 - 180;
    const unY = (y, z) => { const n = Math.PI - 2 * Math.PI * y / (TILE * 2 ** z); return 180 / Math.PI * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n))); };
    const hasXY = (p) => typeof p.lat === "number" && typeof p.lng === "number";

    //--- looking up places that have no lat/lng (one request per ~1.1 s, results cached in the browser)
    const GEO_KEY = "raoute_geo_v1";
    let geoCache = {};
    try { geoCache = JSON.parse(localStorage.getItem(GEO_KEY) || "{}"); } catch { geoCache = {}; }
    const geoSave = () => { try { localStorage.setItem(GEO_KEY, JSON.stringify(geoCache)); } catch { /* ignore */ } };
    const geoKey = (p) => `${p.id}|${p.address || ""}`;
    const sleep = (ms) => new Promise(r => setTimeout(r, ms));
    const geoLookup = async (q) => {
        const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=vn&q=${encodeURIComponent(q)}`, { headers: { Accept: "application/json" } });
        const d = await r.json();
        return d && d[0] ? { lat: +d[0].lat, lng: +d[0].lon } : null;
    };
    //Reject a looked-up position that lies outside the city's area (a wrong match somewhere else in Vietnam)
    const cfgBoundsOf = (key) => { const p = PROVINCES.find(x => x.key === key) || {}; return p.bounds || infoOf(key).bounds || DEFAULT_BOUNDS[key] || null; };
    const geoOk = (p, c) => {
        const b = cfgBoundsOf(p.province); if (!b || !c) return !!c;
        const dy = (b[2] - b[0]) * 0.25, dx = (b[3] - b[1]) * 0.25;
        return c.lat >= b[0] - dy && c.lat <= b[2] + dy && c.lng >= b[1] - dx && c.lng <= b[3] + dx;
    };
    const geoQueue = []; let geoBusy = false;
    const geoRun = async () => {
        if (geoBusy) return; geoBusy = true;
        while (geoQueue.length) {
            const it = geoQueue.shift(), p = it.p; let net = true;
            try {
                let c = await geoLookup(`${p.name}, ${p.address || ""}, Vietnam`);
                if (!c && p.address) { await sleep(1100); c = await geoLookup(`${p.address}, Vietnam`); }
                if (c && !geoOk(p, c)) c = null;
                geoCache[geoKey(p)] = c || { fail: Date.now() }; geoSave();
                if (c) { it.lat = c.lat; it.lng = c.lng; it.approx = true; } else it.failed = true;
            } catch { net = false; it.failed = true; }
            it.pending = false;
            if (PM.items.includes(it)) pmRefresh();
            if (net) await sleep(1100);
        }
        geoBusy = false;
    };

    //--- drawing
    const pmEls = () => ({ tiles: $("#pm-tiles"), marks: $("#pm-marks"), tip: $("#pm-tip"), canvas: $("#pm-canvas") });
    const pmSize = () => { const c = $("#pm-canvas"); if (!c) return false; const w = c.clientWidth, h = c.clientHeight; const changed = w !== PM.w || h !== PM.h; PM.w = w; PM.h = h; return changed; };
    //Area the map is locked to: the configured bounds (plus any pin outside them), or the area around the pins
    const pmBounds = () => {
        const cfg = cfgBoundsOf(PM.prov);
        const pts = PM.items.filter(i => i.lat != null);
        let s = 90, w = 180, n = -90, e = -180;
        if (cfg) { [s, w, n, e] = cfg; }
        if (pts.length) {
            const lats = pts.map(i => i.lat), lngs = pts.map(i => i.lng);
            let ps = Math.min(...lats), pn = Math.max(...lats), pw = Math.min(...lngs), pe = Math.max(...lngs);
            if (!cfg) { const dy = Math.max((pn - ps) * 0.35, 0.02), dx = Math.max((pe - pw) * 0.35, 0.02); ps -= dy; pn += dy; pw -= dx; pe += dx; }
            s = Math.min(s, ps); n = Math.max(n, pn); w = Math.min(w, pw); e = Math.max(e, pe);
        } else if (!cfg) return null;
        return [s, w, n, e];
    };
    const pmLimits = (z, b) => ({ x0: mercX(b[1], z), x1: mercX(b[3], z), y0: mercY(b[2], z), y1: mercY(b[0], z) });
    const pmClamp = () => {
        const b = PM.bounds = pmBounds(); if (!b || !PM.w) { PM.minZ = 3; return; }
        let mz = 18;
        for (let z = 3; z <= 18; z++) { const l = pmLimits(z, b); if (l.x1 - l.x0 >= PM.w && l.y1 - l.y0 >= PM.h) { mz = z; break; } }
        PM.minZ = mz;
        if (PM.z < mz) { const lng = unX(PM.cx, PM.z), lat = unY(PM.cy, PM.z); PM.z = mz; PM.cx = mercX(lng, mz); PM.cy = mercY(lat, mz); }
        const l = pmLimits(PM.z, b);
        PM.cx = l.x1 - l.x0 >= PM.w ? Math.max(l.x0 + PM.w / 2, Math.min(l.x1 - PM.w / 2, PM.cx)) : (l.x0 + l.x1) / 2;
        PM.cy = l.y1 - l.y0 >= PM.h ? Math.max(l.y0 + PM.h / 2, Math.min(l.y1 - PM.h / 2, PM.cy)) : (l.y0 + l.y1) / 2;
    };
    const pmDraw = () => {
        pmClamp();
        const { tiles, marks } = pmEls(); if (!tiles || !PM.w) return;
        const z = PM.z, n = 2 ** z, left = PM.cx - PM.w / 2, top = PM.cy - PM.h / 2, keep = new Set();
        for (let tx = Math.floor(left / TILE); tx <= Math.floor((left + PM.w) / TILE); tx++) {
            for (let ty = Math.floor(top / TILE); ty <= Math.floor((top + PM.h) / TILE); ty++) {
                if (ty < 0 || ty >= n) continue;
                const k = `${z}/${tx}/${ty}`; keep.add(k);
                let img = PM.tiles.get(k);
                if (!img) { img = new Image(); img.alt = ""; img.draggable = false; img.className = "pm-tile"; img.src = tileUrl(z, ((tx % n) + n) % n, ty); img.onerror = () => img.remove(); tiles.appendChild(img); PM.tiles.set(k, img); }
                img.style.transform = `translate(${Math.round(tx * TILE - left)}px, ${Math.round(ty * TILE - top)}px)`;
            }
        }
        PM.tiles.forEach((img, k) => { if (!keep.has(k)) { img.remove(); PM.tiles.delete(k); } });
        PM.items.forEach(it => {
            if (!it.el) return;
            const show = it.lat != null && !PM.off.has(mealOf(it.p).key);
            it.el.hidden = !show;
            if (show) { it.x = mercX(it.lng, z) - left; it.y = mercY(it.lat, z) - top; it.el.style.transform = `translate(${it.x}px, ${it.y}px)`; }
        });
        if (PM.pinned && PM.pinned.el && !PM.pinned.el.hidden) pmTip(PM.pinned);
    };
    const pmFit = () => {
        if (!PM.w) { PM.fitPending = true; return; }
        PM.fitPending = false;
        const pts = PM.items.filter(it => it.lat != null);
        if (!pts.length) {
            const b = pmBounds();
            if (b) { PM.z = 3; PM.cx = mercX((b[1] + b[3]) / 2, 3); PM.cy = mercY((b[0] + b[2]) / 2, 3); }   //pmDraw then raises the zoom to the locked area
            else { PM.z = 5; PM.cx = mercX(107, 5); PM.cy = mercY(16, 5); }
            pmDraw(); return;
        }
        let z = 16;
        if (pts.length > 1) {
            for (z = 17; z > 3; z--) {
                const xs = pts.map(i => mercX(i.lng, z)), ys = pts.map(i => mercY(i.lat, z));
                if (Math.max(...xs) - Math.min(...xs) <= PM.w - 120 && Math.max(...ys) - Math.min(...ys) <= PM.h - 120) break;
            }
        }
        const xs = pts.map(i => mercX(i.lng, z)), ys = pts.map(i => mercY(i.lat, z));
        PM.z = z; PM.cx = (Math.max(...xs) + Math.min(...xs)) / 2; PM.cy = (Math.max(...ys) + Math.min(...ys)) / 2;
        pmDraw();
    };
    const pmZoomAt = (dir, px, py) => {
        pmClamp(); const nz = Math.max(PM.minZ, Math.min(18, PM.z + dir)); if (nz === PM.z) return;
        PM.userMoved = true;
        px = px ?? PM.w / 2; py = py ?? PM.h / 2;
        const lng = unX(PM.cx - PM.w / 2 + px, PM.z), lat = unY(PM.cy - PM.h / 2 + py, PM.z);
        PM.z = nz; PM.cx = mercX(lng, nz) - px + PM.w / 2; PM.cy = mercY(lat, nz) - py + PM.h / 2;
        pmDraw();
    };
    const pmTipHide = () => { const t = $("#pm-tip"); if (t) t.hidden = true; };
    const pmTip = (it) => {
        const t = $("#pm-tip"); if (!t || !it || it.lat == null) return;
        const p = it.p, g = mealOf(p), ty = typeOf(p);
        const meta = [p.rating ? `<b>★ ${Number(p.rating).toFixed(1)}</b>` : "", esc(ty.label), p.priceVND ? esc(money(p.priceVND)) : ""].filter(Boolean).join(" · ");
        t.innerHTML = `
            <strong data-no-i18n>${esc(p.name)}</strong>
            <span class="tip-meta" data-no-i18n>${meta}</span>
            ${p.dish ? `<span class="tip-dish" data-no-i18n>${esc(L(p.dish))}</span>` : ""}
            <span class="tip-meal" style="--c:${g.color}" data-no-i18n><i></i>${esc(L(g.label))} · ${esc(p.bestTime || g.range)}</span>
            ${p.address ? `<span class="tip-addr" data-no-i18n>${esc(p.address)}</span>` : ""}
            ${it.approx ? `<span class="tip-approx" data-no-i18n>${esc(L(MAP_T.approx))}</span>` : ""}`;
        t.hidden = false;
        const below = it.y < 150, x = Math.max(120, Math.min(PM.w - 120, it.x));
        t.classList.toggle("below", below);
        t.style.transform = `translate(${x}px, ${it.y + (below ? 14 : -14)}px) translate(-50%, ${below ? "0" : "-100%"})`;
    };
    const pmLegend = () => {
        const host = $("#pm-legend"); if (!host) return;
        host.innerHTML = MEAL_GROUPS.map(g => {
            const n = PM.items.filter(it => mealOf(it.p).key === g.key).length;
            return `<button type="button" class="pm-chip ${PM.off.has(g.key) ? "off" : ""} ${n ? "" : "zero"}" data-meal="${g.key}" title="${esc(g.range)}" data-no-i18n><span class="pm-sw" style="background:${g.color}"></span>${esc(L(g.label))}<em>${n}</em></button>`;
        }).join("");
        const total = PM.items.length, pinned = PM.items.filter(i => i.lat != null).length, wait = PM.items.filter(i => i.pending).length, lost = PM.items.filter(i => i.failed).length;
        const c = $("#pm-count");
        if (c) c.innerHTML = `<b>${total}</b> ${esc(L(MAP_T.places))}` + (wait ? `<span class="pm-note"> · ${wait} ${esc(L(MAP_T.locating))}…</span>` : "") + (lost ? `<span class="pm-note"> · ${lost} ${esc(L(MAP_T.nopin))}</span>` : "");
        const e = $("#pm-empty"); if (e) e.hidden = total > 0 || !!PM.prov;
        void pinned;
    };
    const pmRefresh = () => { pmLegend(); if (PM.fitPending || !PM.userMoved) pmFit(); else pmDraw(); };   //keep re-fitting while pins arrive, until the visitor moves the map
    const pmBuild = () => {
        const host = $("#place-map"); if (!host || PM.built) return;
        PM.built = true;
        host.innerHTML = `
            <div class="pm-head" data-no-i18n><h3 id="pm-title"></h3><span class="pm-count" id="pm-count"></span></div>
            <div class="pm-canvas" id="pm-canvas">
                <div class="pm-tiles" id="pm-tiles"></div>
                <div class="pm-marks" id="pm-marks"></div>
                <div class="pm-legend" id="pm-legend"></div>
                <div class="pm-tip" id="pm-tip" hidden></div>
                <p class="pm-empty" id="pm-empty" hidden data-no-i18n></p>
                <div class="pm-zoom"><button type="button" data-z="1" aria-label="Zoom in">+</button><button type="button" data-z="-1" aria-label="Zoom out">−</button></div>
                <span class="pm-attr" id="pm-attr" data-no-i18n></span>
            </div>`;
        const cv = $("#pm-canvas");
        let drag = null, moved = false, wheelAt = 0;
        cv.addEventListener("pointerdown", (e) => { if (e.target.closest(".pm-zoom, .pm-dot, .pm-legend")) return; drag = { x: e.clientX, y: e.clientY }; moved = false; cv.setPointerCapture(e.pointerId); cv.classList.add("grabbing"); });
        cv.addEventListener("pointermove", (e) => {
            if (!drag) return;
            const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
            if (Math.abs(dx) + Math.abs(dy) > 3) { moved = true; PM.userMoved = true; }
            drag = { x: e.clientX, y: e.clientY }; PM.cx -= dx; PM.cy -= dy; pmDraw();
        });
        const end = () => { drag = null; cv.classList.remove("grabbing"); };
        cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
        cv.addEventListener("click", (e) => { if (moved || e.target.closest(".pm-dot, .pm-zoom, .pm-tip, .pm-legend")) return; PM.pinned = null; pmTipHide(); });
        cv.addEventListener("wheel", (e) => { e.preventDefault(); const now = Date.now(); if (now - wheelAt < 220) return; wheelAt = now; const r = cv.getBoundingClientRect(); pmZoomAt(e.deltaY < 0 ? 1 : -1, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
        cv.addEventListener("dblclick", (e) => { if (e.target.closest(".pm-dot, .pm-zoom, .pm-legend")) return; const r = cv.getBoundingClientRect(); pmZoomAt(1, e.clientX - r.left, e.clientY - r.top); });
        $(".pm-zoom", cv).addEventListener("click", (e) => { const b = e.target.closest("[data-z]"); if (b) pmZoomAt(+b.dataset.z); });
        $("#pm-legend").addEventListener("click", (e) => { const b = e.target.closest("[data-meal]"); if (!b) return; const k = b.dataset.meal; PM.off.has(k) ? PM.off.delete(k) : PM.off.add(k); PM.pinned = null; pmTipHide(); pmLegend(); pmDraw(); });
        if (window.ResizeObserver) new ResizeObserver(() => { if (pmSize()) { PM.fitPending || !PM.items.length ? pmFit() : pmDraw(); } }).observe(cv);
    };
    const pmTexts = () => {
        const t = $("#pm-title"); if (!t) return;
        t.textContent = L(MAP_T.title); $("#pm-attr").textContent = MAP_TILES.attr;
        const e = $("#pm-empty"); e.textContent = L(MAP_T.empty);
    };
    const renderPlaceMap = (force) => {
        const host = $("#place-map"); if (!host || setup.hidden) return;
        pmBuild(); pmTexts();
        if (!force && PM.prov === selectedProvince && PM.built && PM.items.length) { pmLegend(); return; }
        PM.prov = selectedProvince; PM.pinned = null; PM.userMoved = false; pmTipHide(); PM.off.clear();
        const marks = $("#pm-marks"); marks.innerHTML = "";
        PM.items = placesIn(selectedProvince).map(p => {
            const it = { p, lat: null, lng: null, approx: false, pending: false, failed: false, el: null };
            const c = geoCache[geoKey(p)];
            if (hasXY(p)) { it.lat = p.lat; it.lng = p.lng; }
            else if (c && c.lat != null && geoOk(p, c)) { it.lat = c.lat; it.lng = c.lng; it.approx = true; }
            else if (c && c.fail && Date.now() - c.fail < 7 * 864e5) it.failed = true;
            else { it.pending = true; geoQueue.push(it); }
            const b = document.createElement("button");
            b.type = "button"; b.className = "pm-dot" + (it.approx ? " approx" : ""); b.style.setProperty("--c", mealOf(p).color); b.setAttribute("aria-label", p.name); b.hidden = it.lat == null;
            b.addEventListener("mouseenter", () => { if (!PM.pinned) pmTip(it); });
            b.addEventListener("mouseleave", () => { if (!PM.pinned) pmTipHide(); });
            b.addEventListener("focus", () => pmTip(it));
            b.addEventListener("click", (e) => { e.stopPropagation(); PM.pinned = PM.pinned === it ? null : it; PM.pinned ? pmTip(it) : pmTipHide(); });
            marks.appendChild(b); it.el = b; return it;
        });
        PM.fitPending = true; pmSize(); pmLegend(); pmFit();
        if (geoQueue.length) geoRun();
    };

    const renderChips = () => {
        if (!PROVINCES.length) { chips.innerHTML = `<p class="setup-sub" data-no-i18n>No provinces are set up yet — add them to FOOD_PROVINCES in foodplaces.js.</p>`; return; }
        ensureSetupParts();
        $("#region-pills").innerHTML = REGIONS.map(r => `<button type="button" class="region-pill ${r.key === regionFilter ? "active" : ""}" data-region="${r.key}" data-no-i18n>${esc(L(r.label))}</button>`).join("");
        const q = normText($("#province-filter").value);
        const list = PROVINCES.filter(p => (regionFilter === "all" || regionOf(p) === regionFilter) && (!q || normText(`${p.key} ${p.vi || ""} ${p.es || ""}`).includes(q)));
        const card = (p) => {
            const n = placesIn(p.key).length, photo = photoOf(p.key), info = infoOf(p.key), reg = regionOf(p);
            const art = photo
                ? `<span class="tile-photo"><img src="${esc(photo)}" alt="" draggable="false" onerror="this.parentNode.remove()"></span>`
                : `<i class="tile-icon fa-solid fa-utensils"></i>`;
            const dishes = (info.dishes || []).slice(0, 3).map(d => `<b>${esc(L(d))}</b>`).join("");
            return `<button type="button" class="province-chip ${p.key === selectedProvince ? "selected" : ""} ${n ? "" : "is-empty"}" data-province="${esc(p.key)}" style="--tile-grad:${TILE_GRADS[PROVINCES.indexOf(p) % TILE_GRADS.length]}">
                ${art}<em data-no-i18n>${n ? `${n} ${esc(L(W_PLACES))}` : esc(L(W_SOON))}</em>
                <span class="tile-info" data-no-i18n>
                    ${reg ? `<span class="tile-region">${esc(regionLabel(reg))}</span>` : ""}
                    <span class="tile-name">${esc(provinceLabel(p.key))}</span>
                    ${info.tagline ? `<span class="tile-tag">${esc(L(info.tagline))}</span>` : ""}
                    ${dishes ? `<span class="tile-dishes">${dishes}</span>` : ""}
                </span><i class="tile-check fa-solid fa-circle-check"></i></button>`;
        };
        let html = "";
        if (regionFilter === "all") {
            //"All" view: cities grouped under North / Central / South headings
            REGIONS.filter(r => r.key !== "all").concat([{ key: "", label: { en: "Other", vi: "Khác", es: "Otras" } }]).forEach(r => {
                const group = list.filter(p => regionOf(p) === r.key);
                if (group.length) html += `<h4 class="region-head" data-no-i18n><span>${esc(L(r.label))}</span><em>${group.length}</em></h4>` + group.map(card).join("");
            });
        } else html = list.map(card).join("");
        chips.innerHTML = html || `<p class="setup-sub" data-no-i18n>${esc(L(q
            ? { en: "No city matches your search.", vi: "Không có thành phố phù hợp.", es: "Ninguna ciudad coincide." }
            : { en: "No city in this region yet.", vi: "Chưa có thành phố nào ở khu vực này.", es: "Aún no hay ciudades en esta región." }))}</p>`;
        renderSpotlight();
        renderPlaceMap();
    };
    const renderDays = () => { $("#days-value").textContent = `${daysCount} days`; };
    const showSetup = () => { $("#food-board").hidden = true; setup.hidden = false; setMsg(""); renderChips(); renderDays(); };
    const showBoard = () => { setup.hidden = true; $("#food-board").hidden = false; renderAll(); window.scrollTo({ top: 0 }); };

    chips.addEventListener("click", (e) => {
        const c = e.target.closest("[data-province]"); if (!c) return;
        selectedProvince = c.dataset.province; setMsg(""); renderChips();
    });
    $("#province-filter").addEventListener("input", renderChips);
    $("#region-pills").addEventListener("click", (e) => { const b = e.target.closest("[data-region]"); if (b) { regionFilter = b.dataset.region; renderChips(); } });
    selectedProvince = (PROVINCES.find(p => placesIn(p.key).length) || {}).key || "";   //start with the first city that has places
    $("#days-minus").addEventListener("click", () => { daysCount = Math.max(1, daysCount - 1); renderDays(); });
    $("#days-plus").addEventListener("click", () => { daysCount = Math.min(7, daysCount + 1); renderDays(); });
    $("#create-tour-btn").addEventListener("click", () => {
        if (!selectedProvince) { setMsg("Please choose a province or city."); return; }
        if (!placesIn(selectedProvince).length) { setMsg(`No places have been added for ${provinceLabel(selectedProvince)} yet.`); return; }
        tour = buildTour(selectedProvince, daysCount);
        activeDay = 0; mapFocus = null; pending = null;
        panel = { mode: "search", query: "", targetSlot: null, stopSid: null, status: "idle", items: [], note: "" };
        save(); showBoard();
    });

    //Currency / language changes: redraw what is on screen (prices, province names)
    document.addEventListener("raoute:settings-changed", (e) => {
        if (setup.hidden) { if (tour) renderAll(); } else { renderChips(); renderDays(); if ($("#setup-message").textContent) setMsg(""); }
    });

    //Language change: captions & dish names come from {en, vi, es} data, so redraw them
    document.addEventListener("raoute:settings-changed", (e) => {
        if (e.detail?.type !== "lang") return;
        if (slides.length) { renderSlides(); }
        renderDishesText();
        if (PM.built) { pmTexts(); pmLegend(); }
    });
    const renderDishesText = () => {
        $$("#dish-strip .dish-card").forEach((card, i) => {
            const d = DISHES[i]; if (!d) return;
            card.querySelector("h4").textContent = L(d.name); card.querySelector("p").textContent = L(d.sub);
        });
    };
    initHero(); renderDishes();

    if (load()) showBoard(); else showSetup();
})();