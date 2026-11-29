const itinContainer = document.querySelector("#itin-container");
const themeToggle = document.querySelector("#theme-toggle-btn");
const editTripBtn = document.querySelector("#edit-trip-btn");
const tripMetaPill = document.querySelector("#trip-meta-pill");

const dayModal = document.querySelector("#day-modal");
const dayModalBackdrop = document.querySelector("#day-modal-backdrop");
const dayModalEyebrow = document.querySelector("#day-modal-eyebrow");
const dayModalTitle = document.querySelector("#day-modal-title");
const dayModalList = document.querySelector("#day-modal-list");
const dayModalMapFrame = document.querySelector("#day-modal-map-frame");
const dayModalMapExpand = document.querySelector("#day-modal-map-expand");
const dayModalPanel = document.querySelector(".day-modal-panel");
const dayModalPrev = document.querySelector("#day-modal-prev");
const dayModalNext = document.querySelector("#day-modal-next");
const dayModalClose = document.querySelector("#day-modal-close");

const ITINERARY_KEY = "raoute_itinerary";

//Prices are stored in USD; this shows them in whichever currency the user picked (settings.js)
const money = (usd) => RaouteSettings.formatMoney(usd);

//Currently loaded trip (mutable — Change/Delete/Add edit these objects directly)
let currentItinerary = null;
let currentTripData = null;
const saveItineraryData = () => {
    sessionStorage.setItem(ITINERARY_KEY, JSON.stringify({ itinerary: currentItinerary, tripData: currentTripData }));
    if (currentTripData && currentTripData.savedId) scheduleCloudSync(); //a saved trip follows every edit
}

//Theme toggle (kept in sync with the rest of the app)
const isLightTheme = localStorage.getItem("themeColor") !== "dark_mode"; //light unless the visitor chose dark (same rule as nav.js)
document.body.classList.toggle("light-theme", isLightTheme);
themeToggle.classList.replace(isLightTheme ? "fa-moon" : "fa-sun", isLightTheme ? "fa-sun" : "fa-moon");
themeToggle.addEventListener("click", () => {
    const isLight = document.body.classList.toggle("light-theme");
    localStorage.setItem("themeColor", isLight ? "light_mode" : "dark_mode");
    themeToggle.classList.replace(isLight ? "fa-moon" : "fa-sun", isLight ? "fa-sun" : "fa-moon");
});
editTripBtn.addEventListener("click", () => { window.location.href = "planning.html"; });

const escapeHtml = (text) => String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

//Icon + gradient per day, guessed from the model's "tag" field (falls back to keyword matching)
const DAY_STYLES = {
    beach:     { icon: "fa-umbrella-beach",   gradient: "linear-gradient(135deg,#17b6d6,#e23a5c)" },
    mountain:  { icon: "fa-mountain",         gradient: "linear-gradient(135deg,#5b7a63,#2f6b4f)" },
    city:      { icon: "fa-city",             gradient: "linear-gradient(135deg,#2a1f16,#5a4636)" },
    culture:   { icon: "fa-landmark",         gradient: "linear-gradient(135deg,#d68a2b,#a85a1f)" },
    food:      { icon: "fa-utensils",         gradient: "linear-gradient(135deg,#e0575a,#b8323a)" },
    nightlife: { icon: "fa-champagne-glasses",gradient: "linear-gradient(135deg,#c14fd6,#7a2fb0)" },
    adventure: { icon: "fa-person-hiking",    gradient: "linear-gradient(135deg,#3fa66b,#1f7a4a)" },
    relax:     { icon: "fa-spa",              gradient: "linear-gradient(135deg,#e23a5c,#ff8a1f)" },
    default:   { icon: "fa-map-location-dot", gradient: "linear-gradient(135deg,#ff8a1f,#e23a5c)" }
};
const KEYWORD_TAGS = [
    [/beach|coast|island|snorkel|surf/i, "beach"],
    [/mountain|hill|hike|trek|peak|alpine/i, "mountain"],
    [/museum|temple|history|heritage|palace|pagoda/i, "culture"],
    [/market|food|cuisine|restaurant|cooking|dinner|lunch|breakfast/i, "food"],
    [/night|bar|club|cruise/i, "nightlife"],
    [/adventure|zipline|kayak|climb|dive/i, "adventure"],
    [/spa|relax|resort|pool/i, "relax"],
    [/city|downtown|street|shopping|skyline/i, "city"]
];
const getDayStyle = (day) => {
    if (day.tag && DAY_STYLES[day.tag]) return DAY_STYLES[day.tag];
    const text = `${day.title || ""} ${(day.places || []).map(p => p.name).join(" ")}`;
    const match = KEYWORD_TAGS.find(([re]) => re.test(text));
    return match ? DAY_STYLES[match[1]] : DAY_STYLES.default;
}

//Icon + gradient per place category
const PLACE_STYLES = {
    attraction: { icon: "fa-mountain-sun",    gradient: "linear-gradient(135deg,#3fa66b,#e23a5c)", label: "Attraction" },
    restaurant: { icon: "fa-utensils",        gradient: "linear-gradient(135deg,#e0575a,#b8323a)", label: "Restaurant" },
    hotel:      { icon: "fa-bed",             gradient: "linear-gradient(135deg,#2a1f16,#5a4636)", label: "Hotel" },
    place:      { icon: "fa-map-pin",         gradient: "linear-gradient(135deg,#ff8a1f,#e23a5c)", label: "Place" }
};
const getPlaceStyle = (place) => PLACE_STYLES[place.category] || PLACE_STYLES.place;

//Weather icon per day (from the model's "weatherIcon" field)
const WEATHER_ICONS = {
    sunny: "fa-sun", "partly-cloudy": "fa-cloud-sun", cloudy: "fa-cloud", rainy: "fa-cloud-showers-heavy"
};
const renderWeather = (day) => {
    if (day.avgTempC === undefined || day.avgTempC === null) return "";
    const icon = WEATHER_ICONS[day.weatherIcon] || "fa-cloud-sun";
    return `<i class="fa-solid ${icon}"></i>${RaouteSettings.formatTemp(day.avgTempC)}`;
}

//Automatic, free photos via the Pexels API — every place gets a real stock photo without you
//ever adding a single file. Needs a free Pexels key in config.js (PEXELS_API_KEY); if that's
//empty, photos are simply skipped and the icon+gradient placeholder is used. Results are cached
//per exact query so re-renders (after Change/Delete/Add) reuse what was already found.
//Every Pexels request goes through this gateway: results are cached in this browser (7 days), requests run one at a time,
//and after an HTTP 429 (Pexels' hourly limit) it pauses for 10 minutes instead of firing hundreds of failing calls.
const PX_CACHE_KEY = "raoute_px_v1", PX_BLOCK_KEY = "raoute_px_block";
let pxCache = {};
try { pxCache = JSON.parse(localStorage.getItem(PX_CACHE_KEY) || "{}") || {}; } catch { pxCache = {}; }
const pxSave = () => {
    const keys = Object.keys(pxCache);
    if (keys.length > 250) keys.slice(0, keys.length - 250).forEach(k => delete pxCache[k]);
    try { localStorage.setItem(PX_CACHE_KEY, JSON.stringify(pxCache)); } catch { /* storage full */ }
};
let pxBlockedUntil = 0, pxChain = Promise.resolve();
try { pxBlockedUntil = Number(sessionStorage.getItem(PX_BLOCK_KEY) || 0); } catch { /* ignore */ }
const pexelsGet = (query, perPage = 15, page = 1) => {
    if (!query || typeof PEXELS_API_KEY === "undefined" || !PEXELS_API_KEY) return Promise.resolve([]);
    const ck = `${query}|${perPage}|${page}`, hit = pxCache[ck];
    if (hit && Date.now() - hit.t < 7 * 864e5) return Promise.resolve(hit.p);
    const run = pxChain.then(async () => {
        if (Date.now() < pxBlockedUntil) return [];
        try {
            const res = await fetch(`https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&per_page=${perPage}&page=${page}&orientation=landscape`, { headers: { Authorization: PEXELS_API_KEY } });
            if (res.status === 429) { pxBlockedUntil = Date.now() + 10 * 60 * 1000; try { sessionStorage.setItem(PX_BLOCK_KEY, String(pxBlockedUntil)); } catch { /* ignore */ } return []; }
            if (!res.ok) return [];
            const slim = ((await res.json())?.photos || []).map(ph => ({ alt: ph.alt || "", url: ph.src?.large || ph.src?.medium })).filter(ph => ph.url);
            pxCache[ck] = { t: Date.now(), p: slim }; pxSave();
            return slim;
        } catch { return []; }
    });
    pxChain = run.then(() => new Promise(r => setTimeout(r, 350)));
    return run;
};

const stockImageCache = new Map(); // query -> url | null

const fetchStockImage = async (query) => {
    if (!query) return null;
    if (stockImageCache.has(query)) return stockImageCache.get(query);
    const photos = await pexelsGet(query, 6);
    const url = photos.length ? photos[photoHash(query) % photos.length].url : null; //stable pick: same query, same photo
    if (photos.length) stockImageCache.set(query, url);
    return url;
}

//Category-aware search terms — keeps hotel/transfer/day photos from all colliding on the same
//generic "city name" query (which is what caused duplicate images before)
const CATEGORY_HINTS = { restaurant: "restaurant food", hotel: "hotel", attraction: "landmark", place: "" };
const TAG_HINTS = {
    beach: "beach ocean", mountain: "mountain landscape", culture: "temple landmark", food: "street food market",
    nightlife: "nightlife city lights", adventure: "outdoor adventure", relax: "resort spa", city: "city skyline"
};
const placeQuery = (city, place) => `${place.name} ${city.name} ${CATEGORY_HINTS[place.category] || ""}`.trim();
//A day's photo comes from its own lead attraction (accurate AND naturally different per day),
//falling back to the tag-based hint only when a day has no places yet
const dayQuery = (city, day) => {
    const lead = (day.places || []).find(p => p.category === "attraction") || day.places?.[0];
    return lead ? `${lead.name}, ${city.name}` : `${city.name} ${TAG_HINTS[day.tag] || "travel"}`;
};
const hotelQuery = (city) => `${city.name} hotel resort`;
const transferQuery = (city) => `${city.name} airport`;

//A thumbnail that shows the icon+gradient placeholder immediately, then quietly swaps in a real
//photo (fetched from Pexels by "query") once it arrives — no manual image import needed
const imgThumb = (query, gradient, icon, alt, extraClass = "") => `
    <div class="thumb-wrap ${extraClass}" data-img-query="${escapeHtml(query || "")}" data-img-alt="${escapeHtml(alt || "")}" style="background:${gradient}">
        <i class="fa-solid ${icon}"></i>
    </div>`;

//===================== Upgrade 13: accurate, non-repeating photos =====================
//Every place / hotel is looked up BY ITS OWN NAME. Sources, most accurate first:
//  1) Google Places photos (optional: set GOOGLE_PLACES_API_KEY in config.js) — real photos of the exact venue
//  2) Wikipedia (free): the lead + article photos of the page whose title matches the venue
//  3) Pexels, only photos whose description matches the venue's name; hotels may fall back to a different
//     generic hotel photo per property (flagged "Illustrative photo"). Attractions/restaurants never get unrelated stock.
const placesKey = () => (typeof GOOGLE_PLACES_API_KEY !== "undefined" && GOOGLE_PLACES_API_KEY) || window.GOOGLE_PLACES_API_KEY || "";
const photoHash = (str) => [...String(str)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const normName = (str) => String(str || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
const PHOTO_STOP = new Set(["the", "hotel", "resort", "restaurant", "cafe", "and", "of", "spa", "by", "at", "in", "inn", "lodge"]);
const sigTokens = (str) => normName(str).split(" ").filter(w => w.length > 2 && !PHOTO_STOP.has(w));
const nameMatches = (candidate, target) => {
    const a = sigTokens(candidate), b = sigTokens(target);
    if (!b.length) return false;
    const hit = b.filter(w => a.includes(w)).length;
    return hit >= 1 && hit / b.length >= 0.6;
};
const placeSubject = (city, place) => ({ kind: place.category || "place", name: place.name, city: city.name, address: place.address || "" });
const hotelSubject = (city, hotel) => ({ kind: "hotel", name: hotel.name, city: city.name, address: hotel.address || "", website: hotel.website || "" });
const subjectKey = (sub) => `${sub.kind}|${normName(sub.name)}|${normName(sub.city)}`;

const wikiApi = (params) => fetch(`https://en.wikipedia.org/w/api.php?origin=*&format=json&${params}`).then(r => r.json());
const wikiLead = async (sub) => {
    for (const q of [`${sub.name} ${sub.city}`, sub.name]) {
        const d = await wikiApi(`action=query&generator=search&gsrlimit=4&gsrsearch=${encodeURIComponent(q)}&prop=pageimages&piprop=thumbnail&pithumbsize=900`);
        const pages = Object.values(d?.query?.pages || {}).sort((a, b) => (a.index || 0) - (b.index || 0));
        const hit = pages.find(pg => pg.thumbnail?.source && nameMatches(pg.title, sub.name));
        if (hit) return hit;
    }
    return null;
};
const wikiMore = async (title) => {
    const d = await wikiApi(`action=query&generator=images&titles=${encodeURIComponent(title)}&gimlimit=30&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=900`);
    return Object.values(d?.query?.pages || {}).filter(pg => {
        const info = pg.imageinfo?.[0];
        return info && /^image\/(jpeg|png)$/.test(info.mime) && (info.width || 0) >= 600 && !/logo|icon|flag|map|symbol|diagram|plan|coat|seal|commons|wikimedia|signature|portrait|locator/i.test(pg.title);
    }).map(pg => pg.imageinfo[0].thumburl || pg.imageinfo[0].url);
};
const placesPhotos = async (sub, count) => {
    const key = placesKey();
    if (!key) return null;
    const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key, "X-Goog-FieldMask": "places.displayName,places.photos,places.websiteUri" },
        body: JSON.stringify({ textQuery: `${sub.name}, ${sub.address || sub.city}`, maxResultCount: 3 })
    });
    const data = await res.json();
    const hit = (data.places || []).find(pl => nameMatches(pl.displayName?.text, sub.name));
    if (!hit) return null;
    return {
        website: hit.websiteUri || "",
        urls: (hit.photos || []).slice(0, Math.max(count, 1)).map(ph => `https://places.googleapis.com/v1/${ph.name}/media?maxWidthPx=900&key=${key}`)
    };
};
//--- Photos from the hotel's OWN website (most accurate: its real rooms, building and facilities) ---
//Browsers can't read other sites directly (CORS), so the page is read through the free Jina Reader service.
//The site is only trusted if its title / domain matches the hotel's name; logos, icons and badges are filtered out.
const siteCache = new Map();
const readSite = (url) => {
    if (!siteCache.has(url)) siteCache.set(url, (async () => {
        const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 14000);
        try {
            const res = await fetch(`https://r.jina.ai/${url}`, { signal: ctl.signal, headers: { Accept: "application/json", "X-With-Images-Summary": "all" } });
            return (await res.json())?.data || null;
        } catch { return null; } finally { clearTimeout(timer); }
    })());
    return siteCache.get(url);
};
const PHOTO_CATS = [
    ["exterior", "Exterior", /exterior|facade|building|outside|entrance|aerial|front/],
    ["room", "Room", /room|suite|bedroom|bed\b|villa|bungalow|deluxe|superior|twin|double|king|queen|studio/],
    ["pool", "Pool", /pool|swim/],
    ["dining", "Dining", /restaurant|dining|breakfast|buffet|bar\b|cafe|lounge|food/],
    ["spa", "Spa", /spa|massage|wellness|sauna/],
    ["lobby", "Lobby", /lobby|reception/],
    ["gym", "Gym", /gym|fitness/],
    ["view", "View", /view|rooftop|terrace|beach|garden/]
];
const BAD_IMG = /logo|wordmark|brandmark|brand-mark|crest|emblem|monogram|signature|icon|sprite|favicon|badge|flag|payment|visa|mastercard|paypal|tripadvisor|facebook|instagram|youtube|twitter|whatsapp|zalo|avatar|placeholder|spacer|blank|transparent|loading|pixel|arrow|button|qr|\.svg|\.gif|\.ico|data:image|\b\d{1,2}x\d{1,2}\b/i;
//A real photo is big and landscape. Logos, badges and app icons from a hotel website are small, square or very narrow.
const photoCheck = new Map();
const looksLikePhoto = (w, h) => w >= 480 && h >= 280 && w / h >= 1.15 && w / h <= 2.9;
const checkPhoto = (url) => {
    if (!photoCheck.has(url)) photoCheck.set(url, new Promise(resolve => {
        const probe = new Image();
        probe.referrerPolicy = "no-referrer";
        const timer = setTimeout(() => resolve(false), 10000);
        probe.onload = () => { clearTimeout(timer); resolve(looksLikePhoto(probe.naturalWidth, probe.naturalHeight)); };
        probe.onerror = () => { clearTimeout(timer); resolve(false); };
        probe.src = url;
    }));
    return photoCheck.get(url);
};
const keepRealPhotos = async (found, count) => {
    if (!found || !found.urls.length) return null;
    const ok = await Promise.all(found.urls.map(checkPhoto));
    const urls = [], cats = [];
    found.urls.forEach((u, i) => { if (ok[i] && urls.length < count) { urls.push(u); cats.push((found.cats || [])[i] || ""); } });
    return urls.length ? { urls, cats } : null;
};

const officialPhotos = async (sub, siteUrl, count) => {
    let url;
    try { url = new URL(/^https?:/i.test(siteUrl) ? siteUrl : `https://${siteUrl}`).href; } catch { return null; }
    const data = await readSite(url);
    if (!data) return null;
    //Is this really the hotel's own page? (title / description / domain must contain its name)
    const tokens = sigTokens(sub.name);
    const idText = normName(`${data.title || ""} ${data.description || ""} ${new URL(url).hostname.replace(/[.-]/g, " ")}`).replace(/ /g, "");
    const idLoose = normName(`${data.title || ""} ${data.description || ""} ${new URL(url).hostname.replace(/[.-]/g, " ")}`);
    const hit = tokens.filter(w => idLoose.includes(w) || idText.includes(w)).length;
    if (!tokens.length || hit / tokens.length < 0.6) return null;
    //Collect image candidates from the reader's image summary and from the page text
    const found = [];
    const push = (alt, u) => { try { found.push({ alt: String(alt || ""), url: new URL(u, url).href }); } catch { /* bad url */ } };
    const imgs = data.images;
    if (Array.isArray(imgs)) imgs.forEach(i => push(i.alt || i.title, i.src || i.url || i));
    else if (imgs && typeof imgs === "object") Object.entries(imgs).forEach(([alt, u]) => push(alt.replace(/^Image \d+:?\s*/i, ""), u));
    for (const m of String(data.content || "").matchAll(/!\[([^\]]*)\]\((https?:[^)\s]+)/g)) push(m[1], m[2]);
    const seen = new Set(), cands = [];
    for (const c of found) {
        if (!/^https?:/i.test(c.url) || seen.has(c.url) || BAD_IMG.test(`${c.url} ${c.alt}`)) continue;
        seen.add(c.url);
        const text = normName(`${c.alt} ${decodeURIComponent(c.url.split("/").pop() || "").replace(/[-_.]/g, " ")}`);
        const cat = PHOTO_CATS.find(([, , re]) => re.test(text));
        cands.push({ url: c.url, cat: cat ? cat[0] : "other", label: cat ? cat[1] : "" });
    }
    if (!cands.length) return null;
    //Variety first: one photo per category (exterior, room, pool, dining...), then the rest in page order
    const picked = [];
    for (const [key] of PHOTO_CATS) { const c = cands.find(x => x.cat === key && !picked.includes(x)); if (c) picked.push(c); }
    cands.forEach(c => { if (!picked.includes(c)) picked.push(c); });
    const top = picked.slice(0, Math.max(count, 1));
    return { urls: top.map(c => c.url), cats: top.map(c => c.label) };
};
const pexelsFor = async (sub) => {
    const tokens = sigTokens(sub.name);
    const specific = (await pexelsGet(`${sub.name} ${sub.city}`, 15)).filter(ph => {
        const alt = normName(ph.alt);
        return !PEOPLE.test(alt) && tokens.length && tokens.filter(w => alt.includes(w)).length / tokens.length >= 0.5;
    });
    if (specific.length) return { urls: specific.map(ph => ph.url) };
    if (sub.kind === "hotel") { //no photo of this exact property: a different generic hotel picture per property
        const variants = ["hotel room interior", "hotel lobby", "hotel exterior building", "hotel pool", "boutique hotel", "hotel breakfast buffet"];
        const h = photoHash(sub.name), cityTokens = sigTokens(sub.city);
        const generic = (await pexelsGet(`${sub.city} ${variants[h % variants.length]}`, 15, 1 + (h % 2)))
            .filter(ph => { const alt = normName(ph.alt); return !PEOPLE.test(alt) && (cityTokens.some(w => alt.includes(w)) || /hotel|resort|room|lobby|pool/.test(alt)); });
        return { urls: generic.map(ph => ph.url) };
    }
    return { urls: [] };
};
//Wikimedia Commons: free, no key, real photos named after the place
const PEOPLE = /\b(woman|women|man|men|girl|boy|people|person|portrait|couple|smiling|smile|selfie|friends|family|child|children|kid|kids|tourist|tourists|lady|guy|chef|waiter|waitress|model|posing|thumbs|crowd)\b/;
const BAD_COMMONS = /logo|icon|flag|map|symbol|diagram|plan|coat|seal|signature|portrait|locator|stamp|poster|scan/i;
const commonsSearch = async (q, limit = 10) => {
    const d = await fetch(`https://commons.wikimedia.org/w/api.php?origin=*&format=json&action=query&generator=search&gsrnamespace=6&gsrlimit=${limit}&gsrsearch=${encodeURIComponent(q + " filetype:bitmap")}&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=900`).then(r => r.json());
    return Object.values(d?.query?.pages || {}).sort((a, b) => (a.index || 0) - (b.index || 0)).filter(pg => {
        const info = pg.imageinfo?.[0];
        return info && /^image\/(jpeg|png)$/.test(info.mime) && (info.width || 0) >= 600 && !BAD_COMMONS.test(pg.title);
    }).map(pg => ({ title: pg.title.replace(/^File:/, ""), url: pg.imageinfo[0].thumburl || pg.imageinfo[0].url }));
};
//Last resort so a card is never left without a picture: a photo of the area / kind of place, flagged "Illustrative photo"
const themedPhotos = async (sub) => {
    const cityTok = sigTokens(sub.city);
    const food = /food|restaurant|dish|dining|meal|cuisine|noodle|soup|dinner|lunch|breakfast|coffee|cafe|seafood|bowl/;
    const scenic = /landmark|temple|pagoda|bay|beach|mountain|lake|market|street|old town|museum|park|waterfall|island|cave|boat|sunset|scenery|city|skyline/;
    const theme = sub.kind === "restaurant" ? "restaurant food" : sub.kind === "hotel" ? "hotel" : "landmark scenery";
    const px = (await pexelsGet(`${sub.city} ${theme}`, 15, 1))
        .filter(ph => { const a = normName(ph.alt); return !PEOPLE.test(a) && (cityTok.some(w => a.includes(w)) || (sub.kind === "restaurant" ? food : scenic).test(a)); })
        .map(ph => ph.url);
    if (px.length) return px;
    try { return (await commonsSearch(`${sub.city} ${sub.kind === "restaurant" ? "food" : sub.kind === "hotel" ? "hotel" : "landmark"}`, 12)).map(f => f.url); } catch { return []; }
};
const photoCache = new Map(); // subject key -> Promise<{ urls, verified }>
const resolvePhotos = (sub, count = 1) => {
    const key = subjectKey(sub) + (count > 1 ? "+" : "");
    if (!photoCache.has(key)) photoCache.set(key, (async () => {
        try {
            let place = null;
            if (placesKey()) { try { place = await placesPhotos(sub, count); } catch { /* ignore */ } }
            if (sub.kind === "hotel") { //1) the hotel's own website (given by the itinerary or found by Google Places)
                const site = sub.website || place?.website;
                if (site) { const off = await keepRealPhotos(await officialPhotos(sub, site, count + 6), count); if (off) return { ...off, verified: true, source: "official" }; }
            }
            if (place?.urls?.length) return { urls: place.urls, verified: true, source: "places" }; //2) Google Places photos of the exact venue
            if (sub.kind !== "restaurant") { //3) Wikipedia article photos
                const lead = await wikiLead(sub);
                if (lead) {
                    const urls = [lead.thumbnail.source];
                    if (count > 1) (await wikiMore(lead.title)).forEach(u => { if (!urls.includes(u)) urls.push(u); });
                    return { urls, verified: true, source: "wiki" };
                }
            }
            if (sub.kind !== "restaurant") { //4) Wikimedia Commons: a photo whose file name matches the venue
                try {
                    const found = (await commonsSearch(`${sub.name} ${sub.city}`, 12)).filter(f => nameMatches(f.title, sub.name));
                    if (found.length) return { urls: found.slice(0, Math.max(count, 1)).map(f => f.url), verified: true, source: "commons" };
                } catch { /* ignore */ }
            }
            const px = await pexelsFor(sub); //5) stock photo whose description matches the name (hotels: a generic hotel picture)
            if (px.urls.length) return { urls: px.urls, verified: false, source: "stock" };
            return { urls: await themedPhotos(sub), verified: false, source: "stock" }; //6) themed photo of the area, flagged illustrative
        } catch { return { urls: [], verified: false, source: "none" }; }
    })());
    return photoCache.get(key);
};
//Unverified (stock) photos are never shared between two different places, so cards can't repeat each other
const photoOwner = new Map(); // url -> subject key
const claimPhotos = (key, urls, n) => {
    const out = [], start = photoHash(key) % Math.max(1, urls.length);
    for (let k = 0; k < urls.length && out.length < n; k++) {
        const u = urls[(start + k) % urls.length], owner = photoOwner.get(u);
        if (!owner || owner === key) { photoOwner.set(u, key); out.push(u); }
    }
    return out;
};
const photosFor = async (sub, n) => {
    const r = await resolvePhotos(sub, n);
    return { urls: r.verified ? r.urls.slice(0, n) : claimPhotos(subjectKey(sub), r.urls, n), verified: r.verified, source: r.source, cats: r.cats || [] };
};
const subjectAttr = (sub) => encodeURIComponent(JSON.stringify(sub));
//Thumbnail looked up by the venue's own name
const subjThumb = (sub, gradient, icon, alt, extraClass = "") => `
    <div class="thumb-wrap ${extraClass}" data-img-query="${escapeHtml(sub.name || "")}" data-subject="${subjectAttr(sub)}" data-img-alt="${escapeHtml(alt || "")}" style="background:${gradient}">
        <i class="fa-solid ${icon}"></i>
    </div>`;
const dayThumb = (city, day, style) => {
    const lead = (day.places || []).find(pl => pl.category === "attraction");
    return lead ? subjThumb(placeSubject(city, lead), style.gradient, style.icon, day.title, "day-thumb") : imgThumb(dayQuery(city, day), style.gradient, style.icon, day.title, "day-thumb");
};
const addPhotoBadge = (slot, text, cls = "") => { if (slot && !slot.querySelector(".photo-badge")) slot.insertAdjacentHTML("beforeend", `<span class="photo-badge ${cls}">${text}</span>`); };
const fillGallery = (gallery, urls, verified, alt, extra = {}) => {
    const slots = gallery.querySelectorAll(".gallery-slot");
    urls.forEach((url, i) => {
        const slot = slots[i];
        if (!slot || slot.querySelector("img")) return;
        const img = document.createElement("img");
        img.referrerPolicy = "no-referrer"; //some hotel sites refuse hotlinking when a referrer is sent
        img.src = url; img.alt = alt || ""; img.loading = "lazy"; img.className = "wiki-photo";
        img.onerror = () => { img.remove(); slot.querySelector(".gallery-cap")?.remove(); };
        img.onload = () => slot.classList.add("has-photo");
        slot.appendChild(img);
        if (extra.cats?.[i]) slot.insertAdjacentHTML("beforeend", `<span class="gallery-cap">${escapeHtml(extra.cats[i])}</span>`);
    });
    if (!urls.length) return;
    if (extra.source === "official") addPhotoBadge(slots[0], "From the hotel’s website", "ok");
    else if (!verified) addPhotoBadge(slots[0], "Illustrative photo");
};

//Find every not-yet-hydrated thumbnail inside `root` and load its photo in the background
const hydrateThumbImages = (root) => {
    root.querySelectorAll(".thumb-wrap[data-img-query]:not([data-img-done])").forEach(async (el) => {
        el.setAttribute("data-img-done", "1");
        let url = null, verified = true;
        if (el.dataset.subject) {
            try { const r = await photosFor(JSON.parse(decodeURIComponent(el.dataset.subject)), 1); url = r.urls[0] || null; verified = r.verified; } catch { /* no photo */ }
        } else {
            const query = el.dataset.imgQuery;
            if (!query) return;
            url = await fetchStockImage(query);
        }
        if (url && el.isConnected && !el.querySelector("img")) {
            const img = document.createElement("img");
            img.src = url;
            img.alt = el.dataset.imgAlt || "";
            img.loading = "lazy";
            img.className = "wiki-photo";
            img.referrerPolicy = "no-referrer";
            img.onerror = () => img.remove();
            img.onload = () => el.classList.add("has-photo");
            if (!verified) el.title = "Illustrative photo";
            el.appendChild(img);
        }
    });
}

//Render a star icon + rating out of 5
const renderStars = (rating) => `<i class="fa-solid fa-star"></i>${Number(rating).toFixed(1)}`;

//Build a Google Maps "search, embedded" URL — no API key required
const mapEmbedUrl = (query) => `https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed`;
const mapSearchUrl = (query) => `https://www.google.com/maps/search/${encodeURIComponent(query)}`;

//Booking link per category — public search entry points, no API key required
const getBookingLink = (place, cityName) => {
    const query = `${place.name} ${cityName}`;
    if (place.category === "hotel") {
        return { label: "Book on Booking.com", url: `https://www.booking.com/searchresults.html?ss=${encodeURIComponent(query)}` };
    }
    if (place.category === "restaurant") {
        return { label: "Find on TripAdvisor", url: `https://www.tripadvisor.com/Search?q=${encodeURIComponent(query)}` };
    }
    return null;
}

//===================== Change / Add place suggestions =====================
//===================== Upgrade 12: hour-by-hour schedule helpers =====================
const toMin = (t) => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(t || "").trim()); return m ? (+m[1]) * 60 + (+m[2]) : null; };
const hasTimes = (places) => (places || []).some(p => toMin(p.startTime) !== null);
const fmtDur = (min) => { const h = Math.floor(min / 60), m = min % 60; return h ? `${h}h${m ? ` ${m}m` : ""}` : `${m} min`; };
const sortByTime = (places) => { if (hasTimes(places)) places.sort((a, b) => (toMin(a.startTime) ?? 1e9) - (toMin(b.startTime) ?? 1e9)); };
const ACTIVITY_STYLES = {
    "check-in":    { icon: "fa-key",            label: "Check-in",     color: "#2a1f16" },
    breakfast:     { icon: "fa-bread-slice",    label: "Breakfast",    color: "#f08a24" },
    sightseeing:   { icon: "fa-camera",         label: "Explore",      color: "#12b5a6" },
    coffee:        { icon: "fa-mug-saucer",     label: "Coffee break", color: "#a06b4a" },
    lunch:         { icon: "fa-utensils",       label: "Lunch",        color: "#3d7bd9" },
    rest:          { icon: "fa-bed",            label: "Rest",         color: "#8e7cc3" },
    dinner:        { icon: "fa-bowl-rice",      label: "Dinner",       color: "#e5484d" },
    evening:       { icon: "fa-moon",           label: "Evening",      color: "#4a4fb3" },
    "check-out":   { icon: "fa-suitcase-rolling", label: "Check-out",  color: "#7b6a5a" },
    transfer:      { icon: "fa-car",            label: "Getting there", color: "#e23a5c" }
};
//The activity of a stop: the AI's own label, or a sensible guess from category + time
const activityOf = (p) => {
    if (ACTIVITY_STYLES[p.activity]) return p.activity;
    const start = toMin(p.startTime);
    if (p.category === "restaurant") return start === null || start < 630 ? "breakfast" : start < 930 ? "lunch" : "dinner";
    if (p.category === "hotel") return "rest";
    return "sightseeing";
};
const daySpan = (day) => {
    const times = (day.places || []).flatMap(p => [toMin(p.startTime), toMin(p.endTime)]).filter(v => v !== null);
    if (!times.length) return "";
    const f = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
    return ` · ${f(Math.min(...times))}–${f(Math.max(...times))}`;
};
//"Day 2" dates the AI writes when no real date was given should not be shown twice
const dateLabel = (day) => (day.date && !/^day\s*\d+$/i.test(String(day.date).trim())) ? String(day.date) : "";
const scheduleText = (day) => (day.places || []).map(p => `${p.startTime || "?"}-${p.endTime || "?"} ${p.name} (${activityOf(p)})`).join("; ") || "empty";
const extrasText = () => Object.entries(currentTripData?.extras || {}).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join("; ") || "not specified";

//One row of the day timeline: time column + the place card, with the gap to the previous stop above it
const stopRow = (places, i, cardHtml) => {
    if (!hasTimes(places)) return cardHtml;
    const p = places[i], prev = i > 0 ? places[i - 1] : null;
    const st = ACTIVITY_STYLES[activityOf(p)];
    const s = toMin(p.startTime), e = toMin(p.endTime), prevEnd = prev ? toMin(prev.endTime) : null;
    let gap = "";
    if (prevEnd !== null && s !== null) {
        const d = s - prevEnd;
        if (d < 0) gap = `<div class="stop-gap warn"><i class="fa-solid fa-triangle-exclamation"></i>Overlaps with the stop above</div>`;
        else if (d >= 90) gap = `<div class="stop-gap"><i class="fa-regular fa-hourglass-half"></i>Free time · ${fmtDur(d)}</div>`;
        else if (d >= 5) gap = `<div class="stop-gap"><i class="fa-solid fa-route"></i>${d} min to get there</div>`;
    }
    return `${gap}
        <div class="stop-row" style="--act:${st.color}">
            <div class="stop-time">
                <strong>${s !== null ? escapeHtml(p.startTime) : "–"}</strong>
                ${e !== null ? `<span>until ${escapeHtml(p.endTime)}</span>` : ""}
                <em><i class="fa-solid ${st.icon}"></i>${st.label}</em>
            </div>
            ${cardHtml}
        </div>`;
};

//Fetch the "extra" details (reviews, tips, FAQs) of a place only when the visitor opens it — keeps the first build fast
const PLACE_DETAILS_PROMPT = `You are Raoute, an AI trip planner. For ONE place, reply ONLY with a single JSON object, no markdown fences:
{"amenities": string[] (2-4 short practical notes: parking, restrooms, tickets, dress code, best time to go...), "reviewBreakdown": {"5": number, "4": number, "3": number, "2": number, "1": number} (percentages summing to ~100, consistent with the given rating), "faqs": [{"question": string, "answer": string}] (2-3 short, genuinely useful Q&As about this specific place), "hours": string (plausible opening hours)}
Never include markdown formatting inside string values.`;
const fetchPlaceDetails = async (city, place) => {
    const prompt = `Place: ${place.name}\nCity: ${city.name}\nCategory: ${place.category}\nRating: ${place.rating || "unknown"} from ${place.reviewCount || "some"} reviews\nScheduled: ${place.startTime || "n/a"}-${place.endTime || "n/a"}\nGive the details now.`;
    const response = await fetch(RAOUTE_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            systemInstruction: { parts: [{ text: PLACE_DETAILS_PROMPT + RaouteSettings.languageInstruction() }] },
            generationConfig: { responseMimeType: "application/json" }
        })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || `Request failed (${response.status})`);
    return JSON.parse(data.candidates[0].content.parts[0].text.replace(/```json|```/g, "").trim());
};
const loadPlaceExtras = async (place, city) => {
    const complete = place.faqs?.length && place.amenities?.length && place.reviewBreakdown;
    if (complete || place._detailsFailed || place._detailsLoading) return;
    place._detailsLoading = true;
    try {
        const d = await fetchPlaceDetails(city, place);
        if (d.amenities?.length) place.amenities = d.amenities;
        if (d.reviewBreakdown) place.reviewBreakdown = d.reviewBreakdown;
        if (d.faqs?.length) place.faqs = d.faqs;
        if (!place.hours && d.hours) place.hours = d.hours;
        if (!place.amenities && !place.reviewBreakdown && !place.faqs) place._detailsFailed = true;
        saveItineraryData();
    } catch { place._detailsFailed = true; }
    place._detailsLoading = false;
    //Refresh the open detail view (keeping the scroll position) if the visitor is still reading this place
    if (dayModal.classList.contains("open") && currentPlaceIndex !== null && flatDays[currentFlatIndex]?.day.places[currentPlaceIndex] === place) {
        const top = dayModalList.scrollTop;
        renderPlaceDetailView();
        dayModalList.scrollTop = top;
    }
};

const PLACE_SCHEMA_TEXT = `{"startTime": string (24h "HH:MM"), "endTime": string (24h "HH:MM", after startTime), "activity": "check-in"|"breakfast"|"sightseeing"|"coffee"|"lunch"|"rest"|"dinner"|"evening"|"check-out"|"transfer", "timeNote": string (max 12 words: why this time works), "name": string, "category": "attraction"|"restaurant"|"hotel"|"place", "rating": number (1.0-5.0), "reviewCount": number, "duration": string, "hours": string, "description": string, "address": string, "lat": number (approximate decimal degrees of this real venue), "lng": number (approximate decimal degrees), "tip": string, "amenities": string[] (2-4 short practical notes: parking, restrooms, tickets, dress code, best time to go, etc.), "reviewBreakdown": {"5": number, "4": number, "3": number, "2": number, "1": number} (percentages summing to ~100, consistent with "rating"), "faqs": [{"question": string, "answer": string}] (2-3 short genuinely useful Q&As about this specific place)}`;

const SUGGESTION_SYSTEM_PROMPT = `You are Raoute, an AI trip planner helping a traveller adjust one day of their itinerary.
Reply ONLY with a single JSON object, no markdown fences, no prose outside the JSON. Schema:
{"places": [${PLACE_SCHEMA_TEXT}, ...]}
Return 4-6 specific candidate places that REALLY exist (never invent a venue or restaurant) for the requested city that fit the day's theme and the traveller's search focus. Give every place a realistic startTime, endTime, activity and timeNote that follow the scheduling instruction in the request. Never repeat a place that is already on that day. Never include markdown formatting inside string values.`;

//Ask Gemini for a fresh batch of candidate places for the open day
const fetchPlaceSuggestions = async ({ city, day, focus, replacing }) => {
    const existingNames = (day.places || []).map(p => p.name).join(", ") || "none yet";
    const prompt = `City: ${city.name}
Day theme: ${day.title}
Traveller: ${currentTripData?.who || "not specified"}, looking for: ${currentTripData?.what || "not specified"}
Already on this day (do not repeat): ${existingNames}
Search focus from the traveller: ${focus || "must-see highlights"}
Traveller profile: ${extrasText()}
The day's schedule so far: ${scheduleText(day)}
${replacing ? `Scheduling: replace "${replacing.name}" (${replacing.startTime || "?"}-${replacing.endTime || "?"}, ${activityOf(replacing)}). Suggest places that fit that same time slot and purpose, using startTime ${replacing.startTime || "that slot"} and endTime ${replacing.endTime || ""}.` : "Scheduling: suggest experiences that fit into the free gaps of the schedule above, each with a startTime and endTime that do not overlap it (allow about 15 minutes to get around)."}
Suggest candidate places now.`;

    const response = await fetch(RAOUTE_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            systemInstruction: { parts: [{ text: SUGGESTION_SYSTEM_PROMPT + RaouteSettings.languageInstruction() }] },
            generationConfig: { responseMimeType: "application/json" }
        })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || `Request failed (${response.status})`);
    const cleaned = data.candidates[0].content.parts[0].text.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(cleaned);
    return Array.isArray(parsed.places) ? parsed.places : [];
}

//===================== Hotel suggestions (for "Change" on the Stay card) =====================
const HOTEL_SCHEMA_TEXT = `{"name": string, "roomType": string, "rating": number (1.0-10.0), "ratingLabel": string, "reviewCount": number, "highlight": string, "address": string, "lat": number (approximate decimal degrees of this real hotel), "lng": number (approximate decimal degrees), "phone": string, "website": string, "nearestAirport": string, "languagesSpoken": string[], "propertyStyle": string[], "description": string, "pros": string[] (3-5 items), "cons": string[] (1-3 items), "amenitiesIncluded": string[] (6-10 items), "amenitiesNotIncluded": string[] (1-3 items), "reviewBreakdown": {"5": number, "4": number, "3": number, "2": number, "1": number}, "policies": string[] (2-3 items), "rooms": [{"type": string, "bedType": string, "maxGuests": number, "pricePerNightUSD": number, "mealsIncluded": boolean, "freeCancellation": boolean}] (2-3 options)}`;

const HOTEL_SUGGESTION_SYSTEM_PROMPT = `You are Raoute, an AI trip planner helping a traveller pick a different hotel for one leg of their trip.
Reply ONLY with a single JSON object, no markdown fences, no prose outside the JSON. Schema:
{"hotels": [${HOTEL_SCHEMA_TEXT}, ...]}
Return exactly 10 distinct candidate hotels, resorts or guesthouses that REALLY exist and currently operate (never invent a name; give \"\" for a phone or website you are not sure of) in the requested city that genuinely fit the traveller's group size, trip vibe, and any budget hints. Order them BEST MATCH FIRST — hotels[0] should be the single best fit. Give each a different "highlight" and different, specific "pros" tied to what this traveller wants (do not reuse the same phrasing across hotels). Never repeat the hotel currently booked. Never include markdown formatting inside string values.`;

//Ask Gemini for a fresh batch of 10 candidate hotels for the given city
const fetchHotelSuggestions = async (city, currentHotelName) => {
    const nights = city.nights || 1;
    const prompt = `City: ${city.name}
Nights: ${nights}
Current hotel to replace (do not suggest this one again): ${currentHotelName || "none"}
Traveller: ${currentTripData?.who || "not specified"}, looking for: ${currentTripData?.what || "not specified"}
Trip dates/length hint: ${currentTripData?.when || "not specified"}
Suggest 10 candidate hotels now, ordered best match first.`;

    const response = await fetch(RAOUTE_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            systemInstruction: { parts: [{ text: HOTEL_SUGGESTION_SYSTEM_PROMPT + RaouteSettings.languageInstruction() }] },
            generationConfig: { responseMimeType: "application/json" }
        })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || `Request failed (${response.status})`);
    const cleaned = data.candidates[0].content.parts[0].text.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(cleaned);
    return Array.isArray(parsed.hotels) ? parsed.hotels : [];
}

//Render an error state if there's nothing to show
const renderEmptyState = () => {
    itinContainer.innerHTML = `
        <div class="itin-error">
            <i class="fa-solid fa-map"></i>
            <p>We couldn't find a trip to show. Head back and finish chatting with Raoute to generate one.</p>
            <a href="planning.html">Back to planning</a>
        </div>`;
}

//Fill the header pill with trip dates / traveller info, like Layla's top bar
const renderTripMetaPill = (itinerary, tripData) => {
    const parts = [];
    const firstRange = itinerary.cities?.[0]?.dateRange;
    const lastRange = itinerary.cities?.[itinerary.cities.length - 1]?.dateRange;
    const dateLabel = firstRange && lastRange ? (firstRange === lastRange ? firstRange : `${firstRange.split("–")[0].trim()} – ${lastRange.split("–")[1]?.trim() || lastRange}`) : (tripData?.when || "");
    if (dateLabel) parts.push(`<span><i class="fa-regular fa-calendar"></i>${escapeHtml(dateLabel)}</span>`);
    if (tripData?.who) parts.push(`<span><i class="fa-solid fa-user-group"></i>${escapeHtml(tripData.who)}</span>`);
    tripMetaPill.innerHTML = parts.join("");
}

//Build the hero banner
const renderHero = (itinerary, placeCount) => {
    const cityCount = itinerary.cities?.length || 0;
    const hotelCount = itinerary.cities?.filter(c => c.hotel).length || 0;

    return `
        <section class="itin-hero">
            <p class="eyebrow">Your Raoute itinerary</p>
            <h1>${escapeHtml(itinerary.title)}</h1>
            ${itinerary.summary ? `<p class="summary-text">${escapeHtml(itinerary.summary)}</p>` : ""}
            <div class="itin-meta">
                <span>${itinerary.totalDays} days</span>
                <span>${cityCount} ${cityCount === 1 ? "city" : "cities"}</span>
                <span>${placeCount} places</span>
                <span>${hotelCount} ${hotelCount === 1 ? "hotel" : "hotels"}</span>
                ${itinerary.travelers ? `<span>${escapeHtml(itinerary.travelers)}</span>` : ""}
            </div>
        </section>`;
}

//Build the pin -> pill -> plane -> pill -> pin route bar (round trip from home)
const renderRouteBar = (cities, homeCity) => {
    const home = homeCity && homeCity.trim();
    const pin = (label) => `<div class="route-pin"><i class="fa-solid fa-location-dot"></i>${escapeHtml(label)}</div>`;
    const connector = `<div class="route-connector"><i class="fa-solid fa-plane"></i></div>`;
    const pill = (city, i) => `<div class="route-pill" data-scroll-target="city-${i}"><span class="name">${escapeHtml(city.name)}</span>${city.dateRange ? `<span class="range">${escapeHtml(city.dateRange)}</span>` : ""}</div>`;

    const parts = [];
    if (home) parts.push(pin(home));
    cities.forEach((city, i) => {
        if (i > 0 || home) parts.push(connector);
        parts.push(pill(city, i));
    });
    if (home) { parts.push(connector); parts.push(pin(home)); }
    return `<nav class="route-bar">${parts.join("")}</nav>`;
}

//===================== Upgrade 15: real trip map (dots for every place of the chosen city / state) =====================
//Leaflet + CARTO map tiles (key shared with the Food Tour page) draw the dots. Coordinates come from: saved lookups -> Google Places (if a key is set)
//-> OpenStreetMap Nominatim (rate-limited to 1 request/second, results cached in this browser) -> the AI's own approximate
//coordinates. A result far outside the city's area is thrown away, so a namesake in another country never gets a dot.
//Map tiles: CARTO "Voyager" with the SAME key as the Food Tour page — CARTO_API_KEY in config.js
//(the key alone, or a full tile URL / ...?key=... is accepted, exactly like on the Food Tour page).
const TM_TILE_URL = (() => {
    const raw = typeof CARTO_API_KEY !== "undefined" ? String(CARTO_API_KEY || "").trim() : "";
    const base = "https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";
    if (!raw) return base;
    if (/^https?:/i.test(raw)) {
        if (raw.includes("{z}")) return raw;
        const m = raw.match(/[?&](?:key|api_key)=([^&\s]+)/);
        return m ? `${base}?key=${m[1]}` : base;
    }
    return `${base}?key=${encodeURIComponent(raw)}`;
})();
const TM_COLORS = { attraction: "#12b5a6", restaurant: "#ff7a1a", hotel: "#2a1f16" };
const TM_LABELS = { attraction: "Sights", restaurant: "Food", hotel: "Stays" };
const TM_DAY_COLORS = ["#ff4d6d", "#e23a5c", "#12b5a6", "#ff9f1a", "#8e5cf0", "#e0568f", "#4caf50", "#00a3c4"];
const tm = { city: 0, day: "all", cats: { attraction: true, restaurant: true, hotel: true }, route: false };
let tmMap = null, tmLayer = null, tmMarkers = new Map(), tmToken = 0, tmDrawTimer = 0, tmMoved = false;

const GEO_KEY = "raoute_geo_itin_v1"; //(the Food Tour page keeps its own cache under another name)
let geoStore = {};
try { geoStore = JSON.parse(localStorage.getItem(GEO_KEY) || "{}") || {}; } catch { geoStore = {}; }
const geoSave = () => { try { localStorage.setItem(GEO_KEY, JSON.stringify(geoStore)); } catch { /* storage full */ } };
const geoMiss = new Set();
const geoKeyOf = (name, city) => `${normName(name)}|${normName(city)}`;
const isNum = (v) => typeof v === "number" && isFinite(v);
const validLL = (lat, lng) => isNum(lat) && isNum(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && !(lat === 0 && lng === 0);
let geoChain = Promise.resolve();
const queueGeo = (fn) => { const run = geoChain.then(fn); geoChain = run.catch(() => {}).then(() => new Promise(r => setTimeout(r, 1100))); return run; }; //Nominatim policy: max 1 request / second

const tmCatOf = (pl) => pl.category === "hotel" ? "hotel" : pl.category === "restaurant" ? "restaurant" : "attraction";
const tmCity = () => currentItinerary.cities[Math.min(tm.city, currentItinerary.cities.length - 1)];

//The rectangle the city's places should fall in, taken from the AI's own coordinates (+ margin)
const cityBox = (city) => {
    const pts = [];
    (city.days || []).forEach(d => (d.places || []).forEach(pl => { if (validLL(pl.lat, pl.lng)) pts.push([pl.lat, pl.lng]); }));
    if (validLL(city.hotel?.lat, city.hotel?.lng)) pts.push([city.hotel.lat, city.hotel.lng]);
    if (!pts.length) return null;
    const med = (arr) => arr.slice().sort((a, b) => a - b)[Math.floor(arr.length / 2)];
    const mLat = med(pts.map(p => p[0])), mLng = med(pts.map(p => p[1]));
    const near = pts.filter(p => Math.abs(p[0] - mLat) < 3 && Math.abs(p[1] - mLng) < 3); //ignore wild outliers
    const lats = near.map(p => p[0]), lngs = near.map(p => p[1]), m = 0.3;
    return { s: Math.min(...lats) - m, n: Math.max(...lats) + m, w: Math.min(...lngs) - m, e: Math.max(...lngs) + m };
};
const inBox = (box, lat, lng) => !box || (lat >= box.s && lat <= box.n && lng >= box.w && lng <= box.e);

const placesLocate = async (name, address, cityName) => {
    const key = placesKey();
    if (!key) return null;
    const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key, "X-Goog-FieldMask": "places.displayName,places.location" },
        body: JSON.stringify({ textQuery: `${name}, ${address || cityName}`, maxResultCount: 3 })
    });
    const hit = ((await res.json()).places || []).find(pl => pl.location && nameMatches(pl.displayName?.text, name));
    return hit ? { lat: hit.location.latitude, lng: hit.location.longitude, src: "places" } : null;
};
const nominatimLocate = (name, cityName, box) => queueGeo(async () => {
    const view = box ? `&viewbox=${box.w},${box.n},${box.e},${box.s}&bounded=1` : "";
    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(`${name}, ${cityName}`)}${view}`);
    if (!res.ok) throw new Error("nominatim");
    const r = (await res.json())?.[0];
    return r ? { lat: +r.lat, lng: +r.lon, src: "osm" } : null;
});
const photonLocate = (name, cityName, box) => queueGeo(async () => {
    const bias = box ? `&lat=${(box.s + box.n) / 2}&lon=${(box.w + box.e) / 2}` : "";
    const res = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(`${name}, ${cityName}`)}&limit=5${bias}`);
    if (!res.ok) throw new Error("photon");
    const f = ((await res.json()).features || []).find(ft => {
        const [lng, lat] = ft.geometry?.coordinates || [];
        return validLL(lat, lng) && inBox(box, lat, lng) && nameMatches(ft.properties?.name, name);
    });
    return f ? { lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0], src: "photon" } : null;
});
const geoFails = { photon: 0, osm: 0 };
//Try each free geocoder in turn; one that keeps failing (blocked, rate-limited) is switched off for this visit
const geoFallback = async (name, cityName, box) => {
    for (const [id, fn] of [["photon", photonLocate], ["osm", nominatimLocate]]) {
        if (geoFails[id] >= 3) continue;
        try { const hit = await fn(name, cityName, box); geoFails[id] = 0; if (hit) return hit; } catch { geoFails[id]++; }
    }
    return null;
};
//Confirm a point's real location (cached forever once found)
const locatePlace = async (name, address, cityName, box) => {
    const key = geoKeyOf(name, cityName);
    if (geoStore[key] || geoMiss.has(key)) return geoStore[key] || null;
    let hit = null;
    try { hit = await placesLocate(name, address, cityName); } catch { /* ignore */ }
    if (hit && !inBox(box, hit.lat, hit.lng)) hit = null;
    if (!hit) hit = await geoFallback(name, cityName, box);
    if (hit && validLL(hit.lat, hit.lng) && inBox(box, hit.lat, hit.lng)) { geoStore[key] = hit; geoSave(); return hit; }
    geoMiss.add(key);
    return null;
};

//Stops of the current view, in visiting order
const tmStops = () => {
    const city = tmCity(), days = city.days || [], out = [], counters = {};
    const dayList = tm.day === "all" ? days.map((_, i) => i) : [tm.day];
    dayList.forEach(di => (days[di]?.places || []).forEach((pl, pi) => {
        if (activityOf(pl) === "transfer") return;
        const cat = tmCatOf(pl);
        if (!tm.cats[cat]) return;
        counters[di] = (counters[di] || 0) + 1;
        out.push({ key: geoKeyOf(pl.name, city.name), name: pl.name, cat, dayIndex: di, dayNumber: days[di].dayNumber, placeIndex: pi, place: pl, address: pl.address, hint: [pl.lat, pl.lng], order: counters[di] });
    }));
    const hotel = city.hotel;
    if (tm.cats.hotel && hotel?.name && !out.some(o => o.key === geoKeyOf(hotel.name, city.name))) {
        out.unshift({ key: geoKeyOf(hotel.name, city.name), name: hotel.name, cat: "hotel", dayIndex: null, dayNumber: null, placeIndex: null, place: hotel, address: hotel.address, hint: [hotel.lat, hotel.lng], order: 0, stay: true });
    }
    return out;
};
const stopLL = (st) => {
    const c = geoStore[st.key];
    if (c) return [c.lat, c.lng];
    return validLL(st.hint[0], st.hint[1]) ? [st.hint[0], st.hint[1]] : null;
};
const stopColor = (st) => (tm.day === "all" && !st.stay) ? TM_DAY_COLORS[st.dayIndex % TM_DAY_COLORS.length] : TM_COLORS[st.cat];
const stopTime = (st) => st.place.startTime ? `${st.place.startTime}${st.place.endTime ? "–" + st.place.endTime : ""}` : "";
const tmDirectionsUrl = (stops, city) => {
    const names = stops.map(st => `${st.name}, ${city.name}`);
    return names.length >= 2 ? `https://www.google.com/maps/dir/${names.slice(0, 10).map(encodeURIComponent).join("/")}` : mapSearchUrl(`${names[0] || city.name}`);
};

const renderTripMap = (cities) => {
    if (!cities.length) return "";
    return `
    <section class="trip-map" id="trip-map">
        <div class="tm-head">
            <span class="tm-title"><i class="fa-solid fa-map-location-dot"></i><b id="tm-label">Trip map</b></span>
            <div class="tm-actions">
                <button type="button" class="tm-btn" id="tm-route-btn" data-tm="route"><i class="fa-solid fa-route"></i><span>Show route</span></button>
                <a class="tm-btn" id="tm-open" href="#" target="_blank" rel="noopener"><i class="fa-solid fa-arrow-up-right-from-square"></i>Open in Google Maps</a>
                <button type="button" class="tm-btn" data-tm="full"><i class="fa-solid fa-plane"></i>Full trip route</button>
            </div>
        </div>
        <div class="tm-filters" id="tm-filters"></div>
        <div class="tm-body">
            <div class="tm-map" id="tm-map"></div>
            <aside class="tm-list" id="tm-list"></aside>
        </div>
    </section>`;
};

const renderTripMapUI = () => {
    const city = tmCity(), cities = currentItinerary.cities, days = city.days || [];
    const counts = { attraction: 0, restaurant: 0, hotel: 0 };
    days.forEach(d => (d.places || []).forEach(pl => { if (activityOf(pl) !== "transfer") counts[tmCatOf(pl)]++; }));
    if (city.hotel?.name && !counts.hotel) counts.hotel = 1;
    const chip = (attrs, label, on, extra = "") => `<button type="button" class="tm-chip ${on ? "active" : ""}" ${attrs}>${extra}${label}</button>`;
    $tm("#tm-filters").innerHTML = `
        ${cities.length > 1 ? `<div class="tm-row"><span>Area</span>${cities.map((c, i) => chip(`data-tm="city" data-v="${i}"`, escapeHtml(c.name), tm.city === i)).join("")}</div>` : ""}
        <div class="tm-row"><span>Day</span>${chip(`data-tm="day" data-v="all"`, "All days", tm.day === "all")}${days.map((d, i) => chip(`data-tm="day" data-v="${i}"`, `Day ${d.dayNumber}`, tm.day === i, tm.day === "all" ? `<i class="tm-swatch" style="background:${TM_DAY_COLORS[i % TM_DAY_COLORS.length]}"></i>` : "")).join("")}</div>
        <div class="tm-row"><span>Show</span>${Object.keys(TM_LABELS).map(k => chip(`data-tm="cat" data-v="${k}"`, `${TM_LABELS[k]} · ${counts[k]}`, tm.cats[k], `<i class="tm-swatch" style="background:${TM_COLORS[k]}"></i>`)).join("")}</div>`;
    const stops = tmStops();
    $tm("#tm-label").textContent = tm.day === "all" ? `${city.name} · all days` : `${city.name} · Day ${days[tm.day]?.dayNumber}`;
    $tm("#tm-open").href = tm.day === "all" ? mapSearchUrl(city.name) : tmDirectionsUrl(stops, city);
    $tm("#tm-open").lastChild.textContent = tm.day === "all" ? "Open in Google Maps" : "Open day route in Google Maps";
    const rb = $tm("#tm-route-btn");
    rb.classList.toggle("active", tm.route && tm.day !== "all");
    rb.querySelector("span").textContent = tm.route && tm.day !== "all" ? "Hide route" : "Show route";
    $tm("#tm-list").innerHTML = `
        <p class="tm-count">${stops.length} place${stops.length === 1 ? "" : "s"} on the map</p>
        ${stops.map((st, i) => `
            <button type="button" class="tm-item" data-tm="focus" data-i="${i}">
                <span class="tm-dot sm" style="--c:${stopColor(st)}">${st.stay ? '<i class="fa-solid fa-bed"></i>' : st.order}</span>
                <span class="tm-item-text"><b>${escapeHtml(st.name)}</b><em>${st.stay ? "Your stay" : [tm.day === "all" ? `Day ${st.dayNumber}` : "", stopTime(st), ACTIVITY_STYLES[activityOf(st.place)]?.label].filter(Boolean).join(" · ")}</em></span>
            </button>`).join("") || `<p class="tm-empty">Nothing to show for these filters.</p>`}`;
};
const $tm = (sel) => document.querySelector(`#trip-map ${sel}`);

const dotIcon = (st) => L.divIcon({
    className: "tm-icon",
    html: `<div class="tm-dot" style="--c:${stopColor(st)}">${st.stay ? '<i class="fa-solid fa-bed"></i>' : st.order}</div>`,
    iconSize: [34, 34], iconAnchor: [17, 17], popupAnchor: [0, -16]
});
const drawTripMap = (fit) => {
    if (!tmMap) return;
    const stops = tmStops();
    tmLayer.clearLayers(); tmMarkers = new Map();
    const latlngs = [], routePts = [];
    stops.forEach(st => {
        const ll = stopLL(st);
        if (!ll) return;
        routePts.push(ll);
        let entry = tmMarkers.get(st.key);
        if (!entry) {
            entry = { stops: [st], marker: L.marker(ll, { icon: dotIcon(st), riseOnHover: true }).addTo(tmLayer) };
            tmMarkers.set(st.key, entry);
            latlngs.push(ll);
        } else entry.stops.push(st);
    });
    tmMarkers.forEach(entry => {
        const st = entry.stops[0], city = tmCity();
        const rows = entry.stops.map(x => {
            const fi = x.dayIndex === null ? -1 : flatDays.findIndex(fd => fd.day === city.days[x.dayIndex]);
            return `<li>${x.stay ? "Your stay" : `Day ${x.dayNumber}${stopTime(x) ? " · " + stopTime(x) : ""}`}${fi >= 0 ? ` <button type="button" class="tm-pop-btn" data-tm-detail="${fi},${x.placeIndex}">Details</button>` : ""}</li>`;
        }).join("");
        entry.marker.bindPopup(`<div class="tm-pop"><b>${escapeHtml(st.name)}</b><p>${TM_LABELS[st.cat]}${st.place.rating ? ` · ★ ${escapeHtml(st.place.rating)}` : ""}</p><ul>${rows}</ul><a href="${mapSearchUrl(`${st.name} ${city.name}`)}" target="_blank" rel="noopener">Open in Google Maps ↗</a></div>`);
    });
    if (tm.route && tm.day !== "all" && routePts.length > 1) {
        const dedup = routePts.filter((p, i) => i === 0 || p[0] !== routePts[i - 1][0] || p[1] !== routePts[i - 1][1]);
        L.polyline(dedup, { color: "#2a1f16", weight: 4, opacity: 0.8, dashArray: "2 10", lineCap: "round" }).addTo(tmLayer);
    }
    if (fit && latlngs.length) tmMap.fitBounds(L.latLngBounds(latlngs), { padding: [50, 50], maxZoom: 15 });
};
//Confirm every visible dot's real location in the background; dots move into place as results arrive
const refineTripMap = async () => {
    const token = ++tmToken, city = tmCity(), box = cityBox(city);
    for (const st of tmStops()) {
        if (token !== tmToken) return;
        if (geoStore[st.key] || geoMiss.has(st.key)) continue;
        const hit = await locatePlace(st.name, st.address, city.name, box);
        if (token !== tmToken) return;
        if (hit) { clearTimeout(tmDrawTimer); tmDrawTimer = setTimeout(() => drawTripMap(false), 250); }
    }
    if (token === tmToken) drawTripMap(!tmMoved); //don't yank the view if the visitor already moved the map
};
const tmUpdate = (fit = true) => { tmMoved = false; renderTripMapUI(); drawTripMap(fit); refineTripMap(); };

const initTripMap = () => {
    const el = document.querySelector("#tm-map");
    if (!el) return;
    if (tmMap) { tmMap.remove(); tmMap = null; }
    tm.city = Math.min(tm.city, currentItinerary.cities.length - 1);
    if (tm.day !== "all" && !tmCity().days?.[tm.day]) tm.day = "all";
    if (!window.L) { //Leaflet could not load: fall back to a plain Google map of the area (like the Food Tour page)
        el.innerHTML = `<iframe title="Map" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="${mapEmbedUrl(tmCity().name)}"></iframe>`;
        renderTripMapUI();
        return;
    }
    tmMap = L.map(el, { zoomControl: true, scrollWheelZoom: false }).setView([20, 10], 2);
    L.tileLayer(TM_TILE_URL, { maxZoom: 19, attribution: "&copy; OpenStreetMap contributors &copy; CARTO" }).addTo(tmMap);
    tmLayer = L.layerGroup().addTo(tmMap);
    tmMap.on("focus", () => tmMap.scrollWheelZoom.enable());
    tmMap.on("blur", () => tmMap.scrollWheelZoom.disable());
    tmMap.on("dragstart", () => { tmMoved = true; });
    tmUpdate(true);
    setTimeout(() => tmMap && tmMap.invalidateSize(), 200);
};
document.addEventListener("click", (e) => {
    const detail = e.target.closest("[data-tm-detail]");
    if (detail) { const [fi, pi] = detail.dataset.tmDetail.split(",").map(Number); openDayModal(fi, pi); return; }
    const a = e.target.closest("#trip-map [data-tm]");
    if (!a || !currentItinerary) return;
    const act = a.dataset.tm, v = a.dataset.v;
    if (act === "full") return openRouteMapModal();
    if (act === "city") { tm.city = Number(v); tm.day = "all"; tm.route = false; }
    else if (act === "day") { tm.day = v === "all" ? "all" : Number(v); if (tm.day === "all") tm.route = false; }
    else if (act === "cat") tm.cats[v] = !tm.cats[v];
    else if (act === "route") { if (tm.day === "all") { tm.day = 0; tm.route = true; } else tm.route = !tm.route; }
    else if (act === "focus") {
        const st = tmStops()[Number(a.dataset.i)], entry = st && tmMarkers.get(st.key);
        if (entry && tmMap) { tmMap.flyTo(entry.marker.getLatLng(), 16, { duration: 0.6 }); entry.marker.openPopup(); }
        return;
    }
    tmUpdate(true);
});

//Build a Google Maps directions URL chaining every city as a waypoint (no API key required)
const buildRouteEmbedUrl = (cities, homeCity) => {
    const stops = cities.map(c => c.name).filter(Boolean);
    if (!stops.length) return "";
    const home = homeCity && homeCity.trim();
    const origin = home || stops[0];
    const destinationChain = (home ? stops.concat(home) : stops).join("+to:");
    return `https://www.google.com/maps?saddr=${encodeURIComponent(origin)}&daddr=${encodeURIComponent(destinationChain)}&output=embed`;
}

//Open the full interactive route map in a modal
const openRouteMapModal = () => {
    if (!currentItinerary) return;
    const url = buildRouteEmbedUrl(currentItinerary.cities, currentTripData?.whereFrom);
    document.querySelector("#route-map-frame").src = url;
    const modal = document.querySelector("#route-map-modal");
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
}
const closeRouteMapModal = () => {
    document.activeElement?.blur();
    const modal = document.querySelector("#route-map-modal");
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    document.querySelector("#route-map-frame").src = "";
    document.body.style.overflow = "";
}
document.querySelector("#route-map-close")?.addEventListener("click", closeRouteMapModal);
document.querySelector("#route-map-backdrop")?.addEventListener("click", closeRouteMapModal);

//Trip-wide highlight gallery: best-rated attractions/restaurants across all days
const renderHighlights = (flatDaysArr) => {
    const candidates = [];
    flatDaysArr.forEach((fd, flatIndex) => {
        (fd.day.places || []).forEach((place, placeIndex) => {
            if (place.category === "attraction" || place.category === "restaurant") candidates.push({ place, flatIndex, placeIndex });
        });
    });
    if (!candidates.length) return "";
    candidates.sort((a, b) => (b.place.rating || 0) - (a.place.rating || 0)); //stable: ties keep trip order
    //Each venue appears ONCE (the AI may schedule the same place on several days): keep its best-rated / earliest visit
    const seen = new Set(), top = [];
    for (const c of candidates) {
        const key = normName(c.place.name) + "|" + normName(flatDaysArr[c.flatIndex].city.name);
        if (seen.has(key)) continue;
        seen.add(key); top.push(c);
        if (top.length >= 10) break;
    }
    const KIND = { breakfast: "Breakfast", lunch: "Lunch", dinner: "Dinner", coffee: "Coffee", evening: "Evening", sightseeing: "Sightseeing" };
    const cards = top.map(({ place, flatIndex, placeIndex }) => {
        const style = getPlaceStyle(place);
        const { city, day } = flatDaysArr[flatIndex];
        const kind = place.category === "restaurant" ? (KIND[place.activity] || "Food & drink") : "Attraction";
        const meta = [`Day ${day.dayNumber}`, place.startTime, KIND[place.activity] && place.category !== "restaurant" ? KIND[place.activity] : ""].filter(Boolean).join(" · ");
        return `
        <div class="highlight-card" data-flat="${flatIndex}" data-place="${placeIndex}">
            <div class="highlight-media">
                ${subjThumb(placeSubject(city, place), style.gradient, style.icon, place.name, "highlight-thumb")}
                <span class="highlight-chip"><i class="fa-solid ${style.icon}"></i>${escapeHtml(kind)}</span>
                ${place.rating ? `<span class="highlight-score">${renderStars(place.rating)}</span>` : ""}
            </div>
            <div class="highlight-info">
                <p class="name">${escapeHtml(place.name)}</p>
                <p class="meta">${escapeHtml(meta)}</p>
                ${place.description ? `<p class="desc">${escapeHtml(place.description)}</p>` : ""}
            </div>
        </div>`;
    }).join("");
    return `
        <div class="highlights-block">
            <p class="section-label">Trip highlights</p>
            <div class="highlights-row">${cards}</div>
        </div>`;
}

//A left-rail icon + label, paired with a content card — mirrors the Depart/Transfer/Stay/Itinerary rows
const timelineRow = (icon, label, date, cardHtml) => `
    <div class="timeline-row">
        <div class="timeline-rail">
            <div class="timeline-icon"><i class="fa-solid ${icon}"></i></div>
            <div class="timeline-text">
                <p class="timeline-label">${escapeHtml(label)}</p>
                ${date ? `<p class="timeline-date">${escapeHtml(date)}</p>` : ""}
            </div>
        </div>
        ${cardHtml}
    </div>`;

//Depart / Return flight card
const renderFlightCard = (leg, kind) => {
    if (!leg) return "";
    const stopsLabel = leg.stops ? `${leg.stops} stop${leg.stops > 1 ? "s" : ""}` : "Nonstop";
    const card = `
        <div class="flight-card">
            <div class="flight-card-top">
                <span class="airline-badge">${airlineMark(lookupAirline(leg.airline))}${escapeHtml(leg.airline || "Airline")}</span>
                <span class="cabin-pill">${escapeHtml(leg.cabinClass || "Economy Class")}</span>
            </div>
            <div class="flight-route">
                <div class="flight-point">
                    <p class="code">${escapeHtml(leg.fromCity || "")}</p>
                    <p class="time">${escapeHtml(leg.departTime || "")}</p>
                </div>
                <div class="flight-path">
                    <p class="duration">${escapeHtml(leg.duration || "")}</p>
                    <div class="flight-line"><i class="fa-solid fa-plane"></i></div>
                    <p class="stops">${stopsLabel}</p>
                </div>
                <div class="flight-point right">
                    <p class="code">${escapeHtml(leg.toCity || "")}</p>
                    <p class="time">${escapeHtml(leg.arriveTime || "")}</p>
                </div>
            </div>
            <div class="flight-card-bottom">
                <div>
                    <p class="flight-price">${money(leg.priceUSD)} <span>total</span></p>
                    ${leg.routeChain ? `<p class="route-chain">${escapeHtml(leg.routeChain)}</p>` : ""}
                </div>
                <div class="card-actions">
                    <a class="book-btn flight-book-link" href="${escapeHtml(lookupAirline(leg.airline).website)}" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-arrow-up-right-from-square"></i>Book</a>
                    <button type="button" class="change-btn-outline" data-change-flight="${kind}"><i class="fa-solid fa-shuffle"></i>Change</button>
                    <button type="button" class="delete-btn-outline" data-remove-row><i class="fa-solid fa-trash"></i></button>
                </div>
            </div>
        </div>`;
    return timelineRow(kind === "depart" ? "fa-plane-departure" : "fa-plane-arrival", kind === "depart" ? "Depart" : "Return", leg.date, card);
}

//===================== Ride-hailing / taxi operators (Transfer + short car hops) =====================
//Real, public websites for well-known brands — kept here rather than trusting the AI to recall URLs.
//"phone" is intentionally empty: these are app-first services and I won't invent hotline numbers.
//If you have a verified booking hotline for a brand, type it into its "phone" field and it will
//appear automatically in the company-info popup.
//"logo" = image path for the brand logo (put the files in your img/ folder, names must match exactly).
//If a file is missing the page falls back to a coloured dot / the brand's first letter.
const KNOWN_OPERATORS = {
    "uber":     { logo: "img/uberLogo", name: "Uber",     website: "https://www.uber.com",    booking: "https://m.uber.com",     phone: "", color: "#000000" },
    "green sm": { logo: "img/greensmLogo", name: "Green SM", website: "https://www.xanhsm.com",  booking: "https://www.xanhsm.com", phone: "", color: "#1f9d55" },
    "xanh sm":  { logo: "img/greensmLogo", name: "Green SM", website: "https://www.xanhsm.com",  booking: "https://www.xanhsm.com", phone: "", color: "#1f9d55" },
    "grab":     { logo: "img/grabLogo", name: "Grab",     website: "https://www.grab.com",    booking: "https://www.grab.com",   phone: "", color: "#00b14f" },
    "bolt":     { logo: "img/boltLogo", name: "Bolt",     website: "https://bolt.eu",         booking: "https://bolt.eu",        phone: "", color: "#2f9e6b" },
    "lyft":     { logo: "img/lyftLogo", name: "Lyft",     website: "https://www.lyft.com",    booking: "https://www.lyft.com",   phone: "", color: "#ff00bf" }
};
//Brand logos: img/<brand>Logo.png (e.g. img/greensmLogo.png). Other extensions are tried automatically,
//and a brand that is not in the list below uses img/<brandname>Logo.* too (lowercase letters/digits only).
const LOGO_EXTS = ["png", "jpg", "jpeg", "webp", "svg"];
const logoBase = (logo) => String(logo || "").replace(/\.(png|jpe?g|webp|svg)$/i, "");
const logoImg = (op, alt, fail) => {
    const bases = op.logoBases || [logoBase(op.logo)];
    const list = bases.flatMap(base => LOGO_EXTS.map(ext => `${base}.${ext}`)); //e.g. img/vietjet.png, img/vietjet.jpg, ... img/vietjetLogo.png ...
    return `<img src="${escapeHtml(list[0])}" alt="${escapeHtml(alt)}" data-c="${encodeURIComponent(JSON.stringify(list))}" data-i="0" data-fail="${fail}" onerror="raLogoNext(this)">`;
};
window.raLogoNext = (img) => {
    let list = [];
    try { list = JSON.parse(decodeURIComponent(img.dataset.c)); } catch { /* ignore */ }
    const i = Number(img.dataset.i) + 1;
    if (i < list.length) { img.dataset.i = i; img.src = list[i]; return; }
    if (img.dataset.fail === "chip") img.parentNode.classList.add("no-img");
    img.remove(); //no logo file found: the coloured letter badge stays
};
const lookupOperator = (operatorName, cityName) => {
    const key = String(operatorName || "").trim().toLowerCase();
    const known = KNOWN_OPERATORS[key];
    if (known) return known;
    //Unknown brand: fall back to a web search so the link still goes somewhere useful
    const q = encodeURIComponent(`${operatorName} ${cityName || ""} taxi booking`);
    return { name: operatorName, logo: `img/${String(operatorName || "").toLowerCase().replace(/[^a-z0-9]/g, "")}Logo`, website: `https://www.google.com/search?q=${q}`, booking: `https://www.google.com/search?q=${q}`, phone: "", color: "#2a1f16" };
}

//Small "via Uber · Company info" chip; clicking it opens the operator popup
//Brand logo (or coloured dot if there is no logo / the image fails to load)
const operatorLogoHTML = (op, cls) => op.logo
    ? `<span class="${cls}" style="background:${op.color}">${logoImg(op, "", "chip")}</span>`
    : `<span class="operator-dot" style="background:${op.color}"></span>`;
const operatorChip = (operatorName, intro, cityName) => {
    if (!operatorName) return "";
    const op = lookupOperator(operatorName, cityName);
    return `<button type="button" class="operator-chip" data-operator-info
                data-operator="${escapeHtml(operatorName)}" data-intro="${escapeHtml(intro || "")}" data-city="${escapeHtml(cityName || "")}">
                ${operatorLogoHTML(op, "operator-chip-logo")}via ${escapeHtml(op.name)}<span class="operator-more">Company info</span>
            </button>`;
}

//Inter-city transport leg (car / flight / train / bus between two cities) — styled like the
//flight card's route bar so short car hops read the same way as longer legs
const MODE_ICONS = { car: "fa-car", flight: "fa-plane", train: "fa-train", bus: "fa-bus" };
const renderInterCityCard = (leg) => {
    if (!leg) return "";
    const icon = MODE_ICONS[leg.mode] || "fa-route";
    const modeLabel = leg.operator || (leg.mode ? `${leg.mode[0].toUpperCase()}${leg.mode.slice(1)}` : "Transport");
    const card = `
        <div class="flight-card">
            <div class="flight-route">
                <div class="flight-point">
                    <p class="code">${escapeHtml(leg.fromCity || "")}</p>
                    <p class="time">${escapeHtml(leg.date || "")}</p>
                </div>
                <div class="flight-path">
                    <p class="duration">${escapeHtml(leg.duration || "")}</p>
                    <div class="flight-line"><i class="fa-solid ${icon}"></i></div>
                    <p class="stops">${escapeHtml(modeLabel)}</p>
                </div>
                <div class="flight-point right">
                    <p class="code">${escapeHtml(leg.toCity || "")}</p>
                    <p class="time">${escapeHtml(leg.date || "")}</p>
                </div>
            </div>
            <div class="flight-card-bottom">
                <div>
                    <p class="flight-price">${money(leg.priceUSD)} <span>total</span></p>
                    ${leg.mode === "car" ? operatorChip(leg.operator, leg.operatorIntro, leg.toCity) : ""}
                </div>
                <div class="card-actions">
                    <button type="button" class="change-btn-outline"><i class="fa-solid fa-shuffle"></i>Change</button>
                    <button type="button" class="delete-btn-outline" data-remove-row><i class="fa-solid fa-trash"></i></button>
                </div>
            </div>
        </div>`;
    return timelineRow("fa-location-arrow", "Arrive", leg.date, card);
}

//Airport transfer card for a city
const renderTransferCard = (city) => {
    if (!city.transfer) return "";
    const t = city.transfer;
    const card = `
        <div class="transfer-card">
            ${imgThumb(transferQuery(city), "linear-gradient(135deg,#3fa66b,#e23a5c)", "fa-car", t.title || "Airport transfer")}
            <div class="transfer-info">
                <h3>${escapeHtml(t.title || "Airport Transfer")}</h3>
                <p class="transfer-meta">Travel time: ${escapeHtml(t.travelTime || "")}</p>
                ${operatorChip(t.operator, t.operatorIntro, city.name)}
            </div>
            <div class="transfer-right">
                <div class="transfer-price"><p>from <strong>${money(t.priceUSD)}</strong> <span>per person</span></p></div>
                <div class="card-actions">
                    <button type="button" class="change-btn-outline" data-change-ride="${currentItinerary.cities.indexOf(city)}"><i class="fa-solid fa-shuffle"></i>Change</button>
                    <button type="button" class="delete-btn-outline" data-remove-row><i class="fa-solid fa-trash"></i></button>
                </div>
            </div>
        </div>`;
    return timelineRow("fa-car", "Transfer", city.dateRange?.split("–")[0]?.trim(), card);
}

//Build the "Stay" hotel card for a city
const renderStayCard = (hotel, city, cityIndex) => {
    if (!hotel) return "";
    const cheapestNight = (hotel.rooms || []).reduce((min, r) => r.pricePerNightUSD && (!min || r.pricePerNightUSD < min) ? r.pricePerNightUSD : min, null);
    const card = `
        <div class="stay-card" data-city="${cityIndex}">
            ${subjThumb(hotelSubject(city, hotel), "linear-gradient(135deg,#2a1f16,#5a4636)", "fa-bed", hotel.name, "stay-thumb")}
            <div class="stay-info">
                <h3>${escapeHtml(hotel.name)}</h3>
                ${hotel.roomType ? `<p class="stay-room">${escapeHtml(hotel.roomType)}</p>` : ""}
                ${hotel.highlight ? `<p class="stay-highlight"><i class="fa-solid fa-circle-check"></i>${escapeHtml(hotel.highlight)}</p>` : ""}
                ${hotel.rating ? `
                <div class="stay-rating">
                    <div class="score">${Number(hotel.rating).toFixed(1)}</div>
                    <div class="score-text">
                        <p class="label">${escapeHtml(hotel.ratingLabel || "Rated")}</p>
                        <p class="reviews">${hotel.reviewCount ? `${hotel.reviewCount} reviews` : ""}</p>
                    </div>
                </div>` : ""}
            </div>
            <div class="stay-side">
                ${cheapestNight ? `<p class="stay-price">from <strong>${money(cheapestNight)}</strong><span>/ night</span></p>` : ""}
                <div class="card-actions">
                    <button type="button" class="change-btn-outline" data-change-hotel="${cityIndex}"><i class="fa-solid fa-shuffle"></i>Change</button>
                    <button type="button" class="delete-btn-outline" data-remove-row><i class="fa-solid fa-trash"></i></button>
                </div>
            </div>
        </div>`;
    return timelineRow("fa-building", "Stay", `${city.dateRange || ""}${city.nights ? ` · ${city.nights} nights` : ""}`, card);
}

//Build the compact day timeline for a city — click opens the day modal (Level 2)
const renderDayTimeline = (days, flatDaysArr, cityIndex, city) => {
    const items = (days || []).map((day) => {
        const style = getDayStyle(day);
        const flatIndex = flatDaysArr.findIndex(fd => fd.cityIndex === cityIndex && fd.day.dayNumber === day.dayNumber);
        const weather = renderWeather(day);
        return `
        <div class="day-item" data-flat="${flatIndex}">
            <div class="day-item-meta">
                ${dayThumb(city, day, style)}
                <div class="day-item-title">
                    <span class="day-sub">Day ${day.dayNumber}${dateLabel(day) ? " · " + escapeHtml(dateLabel(day)) : ""}${weather ? ` · <span class="weather-chip">${weather}</span>` : ""} · ${(day.places || []).length} experiences${daySpan(day)}</span>
                    <p class="day-title">${escapeHtml(day.title)}</p>${(() => { const names = [...new Set((day.places || []).filter(pl => pl.category !== "hotel").map(pl => pl.name))].slice(0, 4); return names.length ? `<p class="day-places">${names.map(escapeHtml).join(" · ")}</p>` : ""; })()}
                </div>
            </div>
            <i class="fa-solid fa-chevron-right chevron"></i>
        </div>`;
    }).join("");
    return `
        <div class="timeline-row">
            <div class="timeline-rail">
                <div class="timeline-icon"><i class="fa-solid fa-calendar-days"></i></div>
                <div class="timeline-text">
                    <p class="timeline-label">Itinerary</p>
                    <p class="timeline-date">${escapeHtml(city.dateRange || "")}</p>
                </div>
            </div>
            <div class="day-list">${items}</div>
        </div>`;
}

//Build a full city section
const renderCitySection = (city, index, flatDaysArr) => `
    <section class="city-section" id="city-${index}">
        <p class="city-section-eyebrow">${escapeHtml(city.dateRange || "")}${city.nights ? ` · ${city.nights} nights` : ""}</p>
        <h2>${escapeHtml(city.name)}</h2>
        ${city.description ? `<p class="city-description">${escapeHtml(city.description)}</p>` : ""}
        ${renderTransferCard(city)}
        ${renderStayCard(city.hotel, city, index)}
        ${renderDayTimeline(city.days, flatDaysArr, index, city)}
    </section>`;

//===================== Day modal (Level 2: place list, Level 3: place detail) =====================
let flatDays = [];            // [{ cityIndex, city, day }]
let currentFlatIndex = -1;    // which day is open
let currentPlaceIndex = null; // which place (within the open day) is showing detail, if any

const buildFlatDays = (cities) => {
    const out = [];
    cities.forEach((city, cityIndex) => {
        (city.days || []).forEach(day => out.push({ cityIndex, city, day }));
    });
    return out;
}

//Upgrade 10: start a Google Maps journey through the day's places, beginning at startIndex
const startDayJourney = (startIndex) => {
    if (!window.RaouteJourney) return;
    const { city, day } = flatDays[currentFlatIndex];
    const stops = (day.places || []).map((p, i) => ({ id: `${currentFlatIndex}-${i}-${p.name}`, name: p.name, query: [p.name, p.address || "", city.name].filter(Boolean).join(", "), lat: typeof p.lat === "number" ? p.lat : undefined, lng: typeof p.lng === "number" ? p.lng : undefined }));
    RaouteJourney.start({ source: "trip", title: `Day ${day.dayNumber}`, stops, index: startIndex });
}
const journeyDoneId = (placeIndex) => { const { day } = flatDays[currentFlatIndex]; const p = day.places[placeIndex]; return `${currentFlatIndex}-${placeIndex}-${p.name}`; }

const renderPlaceListView = () => {
    const { city, day } = flatDays[currentFlatIndex];
    dayModalPanel.classList.toggle("timed", hasTimes(day.places));
    const cards = (day.places || []).map((place, placeIndex) => {
        const style = getPlaceStyle(place);
        return stopRow(day.places, placeIndex, `
        <div class="place-card" data-place="${placeIndex}">
            ${subjThumb(placeSubject(city, place), style.gradient, style.icon, place.name, "place-thumb")}
            <div class="place-info">
                <p class="place-category"><i class="fa-solid ${style.icon}"></i>${escapeHtml(style.label)}</p>
                <p class="place-name">${escapeHtml(place.name)}</p>
                ${place.rating ? `<p class="place-rating">${renderStars(place.rating)} <span class="count">(${place.reviewCount || 0})</span></p>` : ""}
                ${place.timeNote ? `<p class="place-timenote"><i class="fa-regular fa-clock"></i>${escapeHtml(place.timeNote)}</p>` : ""}
            </div>
            <div class="place-card-actions">
                ${window.RaouteJourney ? `<button type="button" class="place-journey-btn" data-place="${placeIndex}" title="${RaouteJourney.label("start")}"><i class="fa-solid fa-location-arrow"></i>${RaouteJourney.label("start")}</button>${RaouteJourney.visitedHTML(journeyDoneId(placeIndex))}` : ""}
                <button type="button" class="place-change-btn" data-place="${placeIndex}" title="Change"><i class="fa-solid fa-shuffle"></i>Change</button>
                <button type="button" class="place-delete-btn" data-place="${placeIndex}" title="Remove"><i class="fa-solid fa-trash"></i></button>
            </div>
        </div>`);
    }).join("");
    dayModalList.innerHTML = `
        ${cards || `<p style="color:var(--subheading-color)">No places listed for this day.</p>`}
        <button type="button" class="add-experience-btn" id="add-experience-btn"><i class="fa-solid fa-plus"></i>Add Experience</button>`;

    dayModalList.querySelectorAll(".place-card").forEach(card => {
        card.addEventListener("click", () => openPlaceDetail(Number(card.dataset.place)));
    });
    dayModalList.querySelectorAll(".place-journey-btn").forEach(btn => {
        btn.addEventListener("click", (e) => { e.stopPropagation(); startDayJourney(Number(btn.dataset.place)); });
    });
    dayModalList.querySelectorAll(".place-change-btn").forEach(btn => {
        btn.addEventListener("click", (e) => { e.stopPropagation(); openSuggestPanel("change", Number(btn.dataset.place)); });
    });
    dayModalList.querySelectorAll(".place-delete-btn").forEach(btn => {
        btn.addEventListener("click", (e) => { e.stopPropagation(); deletePlace(Number(btn.dataset.place)); });
    });
    document.querySelector("#add-experience-btn").addEventListener("click", () => openSuggestPanel("add"));
    hydrateThumbImages(dayModalList);

    //Show every place for this day on one clean route map (not just the first stop)
    const stopNames = (day.places || []).map(p => `${p.name}, ${city.name}`);
    if (stopNames.length > 1) {
        dayModalMapFrame.src = `https://www.google.com/maps?saddr=${encodeURIComponent(stopNames[0])}&daddr=${encodeURIComponent(stopNames.slice(1).join("+to:"))}&output=embed`;
        dayModalMapExpand.href = mapSearchUrl(stopNames.join(" to "));
    } else {
        const query = stopNames[0] || city.name;
        dayModalMapFrame.src = mapEmbedUrl(query);
        dayModalMapExpand.href = mapSearchUrl(query);
    }
}

//Remove a place from the open day
const deletePlace = (placeIndex) => {
    const { day } = flatDays[currentFlatIndex];
    const [removed] = day.places.splice(placeIndex, 1);
    saveItineraryData();
    renderPlaceListView();
    refreshOverview();
}

//===== Suggestion panel (Level 2.5): search + Add/Replace candidate places =====
let suggestMode = null; // { type: "change", placeIndex } | { type: "add" }

const renderSuggestPanel = (places, focus = "") => {
    const { city, day } = flatDays[currentFlatIndex];
    const existingNames = new Set((day.places || []).map(p => p.name));
    const cards = places.map((place, i) => {
        const style = getPlaceStyle(place);
        const alreadyAdded = existingNames.has(place.name);
        return `
        <div class="suggest-card">
            ${subjThumb(placeSubject(city, place), style.gradient, style.icon, place.name, "place-thumb")}
            <div class="place-info">
                <p class="place-category"><i class="fa-solid ${style.icon}"></i>${escapeHtml(style.label)}</p>
                <p class="place-name">${escapeHtml(place.name)}</p>
                ${place.rating ? `<p class="place-rating">${renderStars(place.rating)} <span class="count">(${place.reviewCount || 0})</span></p>` : ""}
                ${hasTimes([place]) ? `<p class="suggest-time"><i class="fa-regular fa-clock"></i>${escapeHtml(place.startTime)}${place.endTime ? " – " + escapeHtml(place.endTime) : ""}</p>` : ""}
                ${place.description ? `<p class="suggest-desc">${escapeHtml(place.description)}</p>` : ""}
            </div>
            ${alreadyAdded
                ? `<button type="button" class="suggest-added-btn" disabled><i class="fa-solid fa-check"></i>Added to Trip</button>`
                : `<button type="button" class="suggest-add-btn" data-index="${i}"><i class="fa-solid fa-plus"></i>${suggestMode?.type === "change" ? "Replace" : "Add to Trip"}</button>`}
        </div>`;
    }).join("");

    dayModalList.innerHTML = `
        <button class="place-detail-back" id="suggest-back"><i class="fa-solid fa-arrow-left"></i>Back to Day ${day.dayNumber}</button>
        <div class="suggest-banner"><i class="fa-regular fa-circle-question"></i>AI-suggested places for this day — add as many as you like, or use Change to swap one out.</div>
        <form class="suggest-search" id="suggest-search-form">
            <input type="text" id="suggest-search-input" placeholder="Must-see, food, museums..." value="${escapeHtml(focus)}">
            <button type="submit" aria-label="Search"><i class="fa-solid fa-magnifying-glass"></i></button>
        </form>
        <div class="suggest-results">${cards}</div>`;

    document.querySelector("#suggest-back").addEventListener("click", () => { suggestMode = null; updateModalHeader(); renderPlaceListView(); });
    document.querySelector("#suggest-search-form").addEventListener("submit", (e) => {
        e.preventDefault();
        const query = document.querySelector("#suggest-search-input").value.trim();
        openSuggestPanel(suggestMode.type, suggestMode.placeIndex, query);
    });
    dayModalList.querySelectorAll(".suggest-add-btn").forEach(btn => {
        btn.addEventListener("click", () => applySuggestion(places[Number(btn.dataset.index)], btn));
    });
    hydrateThumbImages(dayModalList);
}

//Fetch and show candidate places for the current day
const openSuggestPanel = async (type, placeIndex = null, focus = "") => {
    suggestMode = { type, placeIndex };
    const { city, day } = flatDays[currentFlatIndex];
    dayModalEyebrow.textContent = `${city.name} · Day ${day.dayNumber} · ${type === "change" ? "Change Place" : "Add Experience"}`;
    dayModalTitle.textContent = type === "change" ? `Replace "${day.places[placeIndex]?.name || ""}"` : "Attraction Search";
    dayModalList.innerHTML = `<div class="suggest-loading"><i class="fa-solid fa-circle-notch"></i><p>Finding places in ${escapeHtml(city.name)}...</p></div>`;
    try {
        const places = await fetchPlaceSuggestions({ city, day, focus, replacing: type === "change" ? day.places[placeIndex] : null });
        renderSuggestPanel(places, focus);
    } catch (error) {
        dayModalList.innerHTML = `
            <button class="place-detail-back" id="suggest-back-err"><i class="fa-solid fa-arrow-left"></i>Back to Day ${day.dayNumber}</button>
            <p style="color:#d62939">Couldn't fetch suggestions: ${escapeHtml(error.message)}</p>`;
        document.querySelector("#suggest-back-err").addEventListener("click", () => { suggestMode = null; updateModalHeader(); renderPlaceListView(); });
    }
}

//Add (or replace) a chosen suggestion into the open day
const applySuggestion = (place, buttonEl) => {
    const { day } = flatDays[currentFlatIndex];
    if (suggestMode.type === "change" && suggestMode.placeIndex !== null) {
        const old = day.places[suggestMode.placeIndex];
        const next = { ...place };
        if (old && toMin(old.startTime) !== null) { //the replacement takes over the old stop's time slot
            next.startTime = old.startTime; next.endTime = old.endTime;
            if (old.category === next.category && old.activity) next.activity = old.activity;
        }
        day.places.splice(suggestMode.placeIndex, 1, next);
        saveItineraryData();
        refreshOverview();
        suggestMode = null;
        updateModalHeader();
        renderPlaceListView();
        return;
    }
    day.places.push(place);
    sortByTime(day.places);
    saveItineraryData();
    refreshOverview();
    buttonEl.outerHTML = `<button type="button" class="suggest-added-btn" disabled><i class="fa-solid fa-check"></i>Added to Trip</button>`;
}

//Fetch several distinct photos for a query (used for the detail-view gallery)
const stockGalleryCache = new Map();
const fetchStockImages = async (query, count = 5) => {
    if (!query) return [];
    const key = `${query}::${count}`;
    if (stockGalleryCache.has(key)) return stockGalleryCache.get(key);
    const urls = (await pexelsGet(query, count + 5)).map(ph => ph.url).slice(0, count);
    if (urls.length) stockGalleryCache.set(key, urls);
    return urls;
}

//Fill every not-yet-hydrated gallery inside `root` with its photos, one per slot
const hydrateGalleries = (root) => {
    root.querySelectorAll(".place-gallery[data-gallery-query]:not([data-gallery-done])").forEach(async (gallery) => {
        gallery.setAttribute("data-gallery-done", "1");
        if (gallery.dataset.subject) {
            try {
                const sub = JSON.parse(decodeURIComponent(gallery.dataset.subject));
                const r = await photosFor(sub, 5);
                fillGallery(gallery, r.urls, r.verified, sub.name, r);
            } catch { /* keep placeholders */ }
            return;
        }
        const urls = await fetchStockImages(gallery.dataset.galleryQuery, 5);
        fillGallery(gallery, urls, true, "");
    });
}

const renderPlaceDetailView = () => {
    const { city, day } = flatDays[currentFlatIndex];
    const place = day.places[currentPlaceIndex];
    const style = getPlaceStyle(place);
    const booking = getBookingLink(place, city.name);
    const query = placeQuery(city, place);
    const meta = [];
    if (hasTimes([place])) meta.push(`<span><i class="fa-solid ${ACTIVITY_STYLES[activityOf(place)].icon}"></i>${escapeHtml(place.startTime)}${place.endTime ? " – " + escapeHtml(place.endTime) : ""} · ${ACTIVITY_STYLES[activityOf(place)].label}</span>`);
    if (place.duration) meta.push(`<span><i class="fa-regular fa-clock"></i>${escapeHtml(place.duration)}</span>`);
    if (place.hours) meta.push(`<span><i class="fa-regular fa-clock"></i>${escapeHtml(place.hours)}</span>`);
    if (place.address) meta.push(`<span><i class="fa-solid fa-location-dot"></i>${escapeHtml(place.address)}</span>`);

    const gallery = `
        <div class="place-gallery" data-gallery-query="${escapeHtml(query)}" data-subject="${subjectAttr(placeSubject(city, place))}">
            <div class="gallery-slot gallery-main" style="background:${style.gradient}"><i class="fa-solid ${style.icon}"></i></div>
            <div class="gallery-thumbs">
                ${[1, 2, 3, 4].map(() => `<div class="gallery-slot" style="background:${style.gradient}"><i class="fa-solid ${style.icon}"></i></div>`).join("")}
            </div>
        </div>`;

    const amenities = (place.amenities || []).length ? `
        <p class="detail-section-title">Good to know</p>
        <ul class="amenity-list">
            ${place.amenities.map(a => `<li><i class="fa-solid fa-circle-check"></i>${escapeHtml(a)}</li>`).join("")}
        </ul>` : "";

    const reviews = (place.rating && place.reviewBreakdown) ? `
        <p class="detail-section-title">Customer reviews</p>
        <div class="reviews-summary">
            <div class="reviews-score">
                <p class="score-num">${Number(place.rating).toFixed(1)}<span>/5</span></p>
                <p class="score-count">Based on ${place.reviewCount || 0} reviews</p>
            </div>
            <div class="reviews-bars">
                ${[5, 4, 3, 2, 1].map(n => `
                <div class="review-bar-row">
                    <span class="star-n">${n}</span>
                    <div class="review-bar-track"><div class="review-bar-fill" style="width:${Number(place.reviewBreakdown[n] || 0)}%"></div></div>
                    <span class="pct">${Math.round(place.reviewBreakdown[n] || 0)}%</span>
                </div>`).join("")}
            </div>
        </div>` : "";

    const faqs = (place.faqs || []).length ? `
        <p class="detail-section-title">Frequently asked questions</p>
        <div class="faq-list">
            ${place.faqs.map(f => `
            <details class="faq-item">
                <summary>${escapeHtml(f.question)}</summary>
                <p>${escapeHtml(f.answer)}</p>
            </details>`).join("")}
        </div>` : "";

    const extrasHtml = amenities + reviews + faqs;
    const loadingHtml = `<div class="suggest-loading extras-loading"><i class="fa-solid fa-circle-notch"></i><p>Loading reviews and local tips...</p></div>`;
    dayModalList.innerHTML = `
        <button class="place-detail-back" id="place-detail-back"><i class="fa-solid fa-arrow-left"></i>Back to Day ${day.dayNumber}</button>
        <div class="place-detail">
            ${gallery}
            <p class="place-detail-category">${escapeHtml(style.label)}</p>
            <h3>${escapeHtml(place.name)}</h3>
            ${place.rating ? `<p class="place-rating">${renderStars(place.rating)} <span class="count">(${place.reviewCount || 0} reviews)</span></p>` : ""}
            ${meta.length ? `<div class="place-detail-meta">${meta.join("")}</div>` : ""}
            <div class="place-detail-actions">
                ${window.RaouteJourney ? `<button type="button" class="book-btn" id="place-journey-btn"><i class="fa-solid fa-location-arrow"></i>${RaouteJourney.label("start")}</button>` : ""}
                ${booking ? `<a class="book-btn" href="${booking.url}" target="_blank" rel="noopener"><i class="fa-solid fa-arrow-up-right-from-square"></i>${escapeHtml(booking.label)}</a>` : ""}
                <a class="view-map-link-btn" href="${mapSearchUrl(`${place.name} ${city.name}`)}" target="_blank" rel="noopener"><i class="fa-solid fa-map-location-dot"></i>Open in Google Maps</a>
            </div>
            ${place.description ? `<p class="detail-section-title">Overview</p><p class="place-detail-description">${escapeHtml(place.description)}</p>` : ""}
            ${place.timeNote ? `<div class="place-detail-tip"><i class="fa-regular fa-clock"></i>${escapeHtml(place.timeNote)}</div>` : ""}
            ${place.tip ? `<div class="place-detail-tip"><i class="fa-solid fa-lightbulb"></i>${escapeHtml(place.tip)}</div>` : ""}
            <div id="place-extras">${extrasHtml || (place._detailsFailed ? "" : loadingHtml)}</div>
        </div>`;
    document.querySelector("#place-journey-btn")?.addEventListener("click", () => startDayJourney(currentPlaceIndex));
    document.querySelector("#place-detail-back").addEventListener("click", () => {
        currentPlaceIndex = null;
        dayModalPanel.classList.remove("detail-mode");
        updateModalHeader();
        renderPlaceListView();
    });
    dayModalPanel.classList.add("detail-mode");
    const detailMapUrl = mapEmbedUrl(`${place.name} ${city.name}`);
    if (dayModalMapFrame.getAttribute("src") !== detailMapUrl) dayModalMapFrame.src = detailMapUrl; //avoid reloading the map on refresh
    dayModalMapExpand.href = mapSearchUrl(`${place.name} ${city.name}`);
    hydrateGalleries(dayModalList);
    bindGalleryLightbox(dayModalList);
    loadPlaceExtras(place, city);
}

const updateModalNav = () => {
    dayModalPrev.disabled = currentFlatIndex <= 0;
    dayModalNext.disabled = currentFlatIndex >= flatDays.length - 1;
}

//Reset the modal header back to the day's own info (used when leaving the suggestion panel)
const updateModalHeader = () => {
    const { city, day } = flatDays[currentFlatIndex];
    dayModalEyebrow.textContent = `${city.name} · Day ${day.dayNumber}${dateLabel(day) ? " · " + dateLabel(day) : ""}`;
    dayModalTitle.textContent = day.title || "";
}

const openDayModal = (flatIndex, placeIndex = null) => {
    if (flatIndex < 0 || flatIndex >= flatDays.length) return;
    currentFlatIndex = flatIndex;
    currentPlaceIndex = placeIndex;
    suggestMode = null;
    dayModalPanel.classList.remove("detail-mode");
    const { day } = flatDays[flatIndex];
    updateModalHeader();
    updateModalNav();
    if (currentPlaceIndex !== null && day.places?.[currentPlaceIndex]) {
        renderPlaceDetailView();
    } else {
        renderPlaceListView();
    }
    dayModal.classList.add("open");
    dayModal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
}

const openPlaceDetail = (placeIndex) => {
    currentPlaceIndex = placeIndex;
    renderPlaceDetailView();
}

const closeDayModal = () => {
    document.activeElement?.blur();
    dayModal.classList.remove("open");
    dayModal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    dayModalMapFrame.src = "";
}

dayModalClose.addEventListener("click", closeDayModal);
dayModalBackdrop.addEventListener("click", closeDayModal);
dayModalPrev.addEventListener("click", () => openDayModal(currentFlatIndex - 1));
dayModalNext.addEventListener("click", () => openDayModal(currentFlatIndex + 1));
document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") {
        if (!dayModal.classList.contains("open")) return;
        if (e.key === "ArrowLeft" && !dayModalPrev.disabled) openDayModal(currentFlatIndex - 1);
        if (e.key === "ArrowRight" && !dayModalNext.disabled) openDayModal(currentFlatIndex + 1);
        return;
    }
    if (dayModal.classList.contains("open")) closeDayModal();
    if (document.querySelector("#route-map-modal")?.classList.contains("open")) closeRouteMapModal();
});

//===================== Lightbox (reusable: hotel gallery + place gallery) =====================
const lightbox = document.querySelector("#lightbox-modal");
const lightboxImage = document.querySelector("#lightbox-image");
const lightboxClose = document.querySelector("#lightbox-close");
const lightboxBackdrop = document.querySelector("#lightbox-backdrop");
const lightboxPrev = document.querySelector("#lightbox-prev");
const lightboxNext = document.querySelector("#lightbox-next");
let lightboxImages = [];
let lightboxIndex = 0;

const showLightboxImage = () => {
    lightboxImage.src = lightboxImages[lightboxIndex] || "";
    lightboxPrev.style.display = lightboxImages.length > 1 ? "flex" : "none";
    lightboxNext.style.display = lightboxImages.length > 1 ? "flex" : "none";
}
const openLightbox = (images, startIndex = 0) => {
    lightboxImages = images.filter(Boolean);
    if (!lightboxImages.length) return;
    lightboxIndex = startIndex;
    showLightboxImage();
    lightbox.classList.add("open");
    lightbox.setAttribute("aria-hidden", "false");
}
const closeLightbox = () => {
    document.activeElement?.blur();
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
    lightboxImage.src = "";
}
lightboxClose.addEventListener("click", closeLightbox);
lightboxBackdrop.addEventListener("click", closeLightbox);
lightboxPrev.addEventListener("click", () => { lightboxIndex = (lightboxIndex - 1 + lightboxImages.length) % lightboxImages.length; showLightboxImage(); });
lightboxNext.addEventListener("click", () => { lightboxIndex = (lightboxIndex + 1) % lightboxImages.length; showLightboxImage(); });
document.addEventListener("keydown", (e) => {
    if (!lightbox.classList.contains("open")) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") lightboxPrev.click();
    if (e.key === "ArrowRight") lightboxNext.click();
});

//Wire every gallery-slot image in `root` to open the lightbox at that slot's index
const bindGalleryLightbox = (root) => {
    root.querySelectorAll(".place-gallery, .hotel-gallery").forEach(gallery => {
        const slots = [...gallery.querySelectorAll(".gallery-slot")];
        slots.forEach((slot, i) => {
            slot.style.cursor = "pointer";
            slot.addEventListener("click", () => {
                const urls = slots.map(s => s.querySelector("img")?.src).filter(Boolean);
                const clickedUrl = slot.querySelector("img")?.src;
                if (!clickedUrl) return;
                openLightbox(urls, urls.indexOf(clickedUrl));
            });
        });
    });
}

//===================== Hotel detail modal (tabs: Overview / Amenities / Rooms / Reviews / Policies) =====================
const hotelModal = document.querySelector("#hotel-modal");
const hotelModalBackdrop = document.querySelector("#hotel-modal-backdrop");
const hotelModalClose = document.querySelector("#hotel-modal-close");
const hotelModalEyebrow = document.querySelector("#hotel-modal-eyebrow");
const hotelModalTitle = document.querySelector("#hotel-modal-title");
const hotelModalBody = document.querySelector("#hotel-modal-body");
const hotelTabs = document.querySelector("#hotel-tabs");
let currentHotelCity = null;
let currentHotelTab = "overview";
let currentHotelOverride = null;   // when set, the modal previews this candidate instead of city.hotel
let currentHotelOnSelect = null;   // callback fired by the "Select this hotel" bar (browse mode only)

//Roughly parse a traveller count out of free text like "Family of 4" or "2 adults, 1 child"
const parseTravelerCount = (whoText) => {
    const match = String(whoText || "").match(/\d+/);
    return match ? Math.max(1, parseInt(match[0], 10)) : 2;
}

//Work out how many of each room type are needed, and their total cost, cheapest first
const computeRoomPlan = (rooms, travelerCount, nights) => {
    return (rooms || []).map(room => {
        const roomsNeeded = Math.max(1, Math.ceil(travelerCount / (room.maxGuests || 2)));
        const totalPrice = Math.round((room.pricePerNightUSD || 0) * nights * roomsNeeded);
        return { ...room, roomsNeeded, totalPrice };
    }).sort((a, b) => a.totalPrice - b.totalPrice);
}

//Build 5 distinct, purposeful search queries so the hero shot is a scenic exterior and the
//thumbnails are genuinely rooms/amenities — not five copies of the same "city hotel" photo
const hotelGalleryQueries = (city, hotel) => {
    const kw = (hotel.amenitiesIncluded || []).join(" ").toLowerCase();
    const pick = (term, fallback) => kw.includes(term) ? `${city.name} hotel ${term}` : fallback;
    return [
        `${city.name} luxury resort aerial exterior`,
        `${city.name} hotel room interior bed`,
        `${city.name} hotel room interior window`,
        pick("pool", `${city.name} hotel pool`),
        pick("spa", pick("restaurant", `${city.name} hotel lobby`))
    ];
}

const renderHotelOverviewTab = (city, hotel) => {
    const galleryQueries = hotelGalleryQueries(city, hotel);
    const gallery = `
        <div class="hotel-gallery" data-gallery-queries='${escapeHtml(JSON.stringify(galleryQueries))}'>
            <div class="gallery-slot gallery-main" style="background:linear-gradient(135deg,#2a1f16,#5a4636)"><i class="fa-solid fa-hotel"></i></div>
            <div class="gallery-thumbs">
                ${[1, 2, 3, 4].map(() => `<div class="gallery-slot" style="background:linear-gradient(135deg,#2a1f16,#5a4636)"><i class="fa-solid fa-hotel"></i></div>`).join("")}
            </div>
        </div>`;

    const facts = [];
    if (hotel.nearestAirport) facts.push(["fa-plane", "Nearest airport", hotel.nearestAirport]);
    if (hotel.languagesSpoken?.length) facts.push(["fa-language", "Languages spoken", hotel.languagesSpoken.join(", ")]);
    if (hotel.propertyStyle?.length) facts.push(["fa-star", "Property style", hotel.propertyStyle.join(" · ")]);

    const prosCons = (hotel.pros?.length || hotel.cons?.length) ? `
        <div class="fit-box">
            <p class="fit-title"><i class="fa-solid fa-wand-magic-sparkles"></i>Why it fits your search</p>
            ${(hotel.pros || []).map(p => `<p class="fit-row good"><i class="fa-solid fa-check"></i>${escapeHtml(p)}</p>`).join("")}
            ${(hotel.cons || []).map(c => `<p class="fit-row bad"><i class="fa-solid fa-xmark"></i>${escapeHtml(c)}</p>`).join("")}
        </div>` : "";

    return `
        ${gallery}
        <div class="hotel-overview-top">
            <button type="button" class="choose-room-btn" id="choose-room-btn">Choose your room</button>
        </div>
        <div class="hotel-overview-grid">
            <div>
                ${hotel.description ? `<p class="place-detail-description">${escapeHtml(hotel.description)}</p>` : ""}
                ${prosCons}
            </div>
            ${facts.length ? `<div class="hotel-facts">${facts.map(([icon, label, val]) => `
                <div class="hotel-fact"><i class="fa-solid ${icon}"></i><div><p class="fact-label">${escapeHtml(label)}</p><p class="fact-val">${escapeHtml(val)}</p></div></div>`).join("")}</div>` : ""}
        </div>`;
}

const renderHotelAmenitiesTab = (hotel) => `
    ${(hotel.amenitiesIncluded || []).length ? `
    <p class="detail-section-title">What this place offers</p>
    <ul class="amenity-list">${hotel.amenitiesIncluded.map(a => `<li><i class="fa-solid fa-circle-check"></i>${escapeHtml(a)}</li>`).join("")}</ul>` : ""}
    ${(hotel.amenitiesNotIncluded || []).length ? `
    <p class="detail-section-title">Not available</p>
    <ul class="amenity-list not-included">${hotel.amenitiesNotIncluded.map(a => `<li><i class="fa-solid fa-circle-xmark"></i>${escapeHtml(a)}</li>`).join("")}</ul>` : ""}
    ${!(hotel.amenitiesIncluded || []).length && !(hotel.amenitiesNotIncluded || []).length ? `<p class="place-detail-description">No amenity details available.</p>` : ""}`;

const renderHotelRoomsTab = (city, hotel) => {
    const nights = city.nights || 1;
    const travelerCount = parseTravelerCount(currentTripData?.who);
    const plan = computeRoomPlan(hotel.rooms, travelerCount, nights);
    if (!plan.length) return `<p class="place-detail-description">No room options available.</p>`;
    return `
        <p class="rooms-tab-sub">Priced for ${travelerCount} traveller${travelerCount > 1 ? "s" : ""} · ${nights} night${nights > 1 ? "s" : ""}</p>
        <div class="room-list">
            ${plan.map((room, i) => `
            <div class="room-card${i === 0 ? " recommended" : ""}">
                ${i === 0 ? `<p class="room-recommended-badge"><i class="fa-solid fa-star"></i>Best fit for your group</p>` : ""}
                <div class="room-card-top">
                    <div>
                        <h4>${escapeHtml(room.type)}</h4>
                        <p class="room-meta"><i class="fa-solid fa-bed"></i>${escapeHtml(room.bedType || "")} · Sleeps ${room.maxGuests || 2}</p>
                        <p class="room-meta">${room.mealsIncluded ? `<i class="fa-solid fa-utensils"></i>Breakfast included` : `<i class="fa-regular fa-circle-xmark"></i>No meals included`}</p>
                        <p class="room-meta">${room.freeCancellation ? `<i class="fa-solid fa-calendar-check"></i>Free cancellation` : `<i class="fa-regular fa-calendar"></i>Non-refundable`}</p>
                    </div>
                    <div class="room-price-box">
                        <p class="room-total">${money(room.totalPrice)}</p>
                        <p class="room-sub">${room.roomsNeeded}× room${room.roomsNeeded > 1 ? "s" : ""} · ${nights} night${nights > 1 ? "s" : ""} total</p>
                        <button type="button" class="book-btn" disabled title="Booking isn't available yet"><i class="fa-solid fa-lock"></i>Reserve</button>
                    </div>
                </div>
            </div>`).join("")}
        </div>`;
}

const renderHotelReviewsTab = (hotel) => {
    if (!hotel.rating) return `<p class="place-detail-description">No reviews available.</p>`;
    const breakdown = hotel.reviewBreakdown || {};
    return `
        <div class="reviews-summary">
            <div class="reviews-score">
                <p class="score-num">${Number(hotel.rating).toFixed(1)}<span>/10</span></p>
                <p class="score-count">${escapeHtml(hotel.ratingLabel || "Rated")} · ${hotel.reviewCount || 0} reviews</p>
            </div>
            <div class="reviews-bars">
                ${[5, 4, 3, 2, 1].map(n => `
                <div class="review-bar-row">
                    <span class="star-n">${n}</span>
                    <div class="review-bar-track"><div class="review-bar-fill" style="width:${Number(breakdown[n] || 0)}%"></div></div>
                    <span class="pct">${Math.round(breakdown[n] || 0)}%</span>
                </div>`).join("")}
            </div>
        </div>`;
}

const renderHotelPoliciesTab = (hotel) => {
    const contact = [];
    if (hotel.phone) contact.push(["fa-phone", "Phone", hotel.phone]);
    if (hotel.website) contact.push(["fa-globe", "Website", hotel.website]);
    if (hotel.address) contact.push(["fa-location-dot", "Address", hotel.address]);
    return `
        ${contact.length ? `
        <p class="detail-section-title">Contact & location</p>
        <div class="hotel-facts">${contact.map(([icon, label, val]) => `
            <div class="hotel-fact"><i class="fa-solid ${icon}"></i><div><p class="fact-label">${escapeHtml(label)}</p><p class="fact-val">${escapeHtml(val)}</p></div></div>`).join("")}</div>` : ""}
        ${(hotel.policies || []).length ? `
        <p class="detail-section-title">The fine print</p>
        <ul class="amenity-list">${hotel.policies.map(p => `<li><i class="fa-solid fa-circle-info"></i>${escapeHtml(p)}</li>`).join("")}</ul>` : ""}`;
}

const HOTEL_TABS_ORDER = ["overview", "amenities", "rooms", "reviews", "policies"];
const HOTEL_TAB_RENDERERS = {
    overview: renderHotelOverviewTab,
    amenities: (city, hotel) => renderHotelAmenitiesTab(hotel),
    rooms: renderHotelRoomsTab,
    reviews: (city, hotel) => renderHotelReviewsTab(hotel),
    policies: (city, hotel) => renderHotelPoliciesTab(hotel)
};
const HOTEL_TAB_TITLES = { overview: "Overview", amenities: "Amenities", rooms: "Rooms", reviews: "Reviews", policies: "Policies" };

//Render every section on ONE continuous page — the tabs above just jump-scroll to each anchor
const renderHotelPage = () => {
    const city = currentItinerary.cities[currentHotelCity];
    const hotel = currentHotelOverride || city.hotel;
    hotelModalTitle.textContent = hotel.name;
    hotelModalBody.innerHTML = HOTEL_TABS_ORDER.map(tab => `
        <section class="hotel-section" id="hotel-section-${tab}">
            <h3 class="hotel-section-title">${HOTEL_TAB_TITLES[tab]}</h3>
            ${HOTEL_TAB_RENDERERS[tab](city, hotel)}
        </section>`).join("");
    hydrateHotelGallery(hotelModalBody, city, hotel);
    bindGalleryLightbox(hotelModalBody);
    bindHotelSectionScrollSpy();
    document.querySelector("#choose-room-btn")?.addEventListener("click", () => {
        document.querySelector("#hotel-section-rooms")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    //Browse mode (opened from Change): show a sticky "Select this hotel" action bar
    const selectBar = document.querySelector("#hotel-select-bar");
    if (currentHotelOnSelect) {
        selectBar.classList.add("visible");
        selectBar.querySelector("#hotel-select-bar-btn").onclick = () => currentHotelOnSelect(hotel);
    } else {
        selectBar.classList.remove("visible");
    }
}

//Fill the hotel gallery with photos of THIS hotel (never another property's), different for every hotel
const hydrateHotelGallery = async (root, city, hotel) => {
    const gallery = root.querySelector(".hotel-gallery[data-gallery-queries]");
    if (!gallery) return;
    try {
        const r = await photosFor(hotelSubject(city, hotel), 5);
        fillGallery(gallery, r.urls, r.verified, hotel.name, r);
    } catch { /* keep placeholders */ }
}

//Highlight the tab matching whichever section is currently in view while scrolling
let hotelScrollObserver = null;
const bindHotelSectionScrollSpy = () => {
    hotelScrollObserver?.disconnect();
    const sections = hotelModalBody.querySelectorAll(".hotel-section");
    hotelScrollObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            const tabName = entry.target.id.replace("hotel-section-", "");
            hotelTabs.querySelectorAll(".hotel-tab").forEach(t => t.classList.toggle("active", t.dataset.tab === tabName));
        });
    }, { root: hotelModalBody, rootMargin: "-45% 0px -50% 0px" });
    sections.forEach(s => hotelScrollObserver.observe(s));
}

const openHotelModal = (cityIndex, hotelOverride = null, onSelect = null) => {
    const city = currentItinerary?.cities?.[cityIndex];
    if (!city?.hotel && !hotelOverride) return;
    currentHotelCity = cityIndex;
    currentHotelOverride = hotelOverride;
    currentHotelOnSelect = onSelect;
    const hotel = hotelOverride || city.hotel;
    hotelModalEyebrow.textContent = onSelect ? `Change hotel · ${city.name}` : `Trip plan · ${city.name}`;
    hotelModalTitle.textContent = hotel.name;
    renderHotelPage();
    hotelModal.classList.add("open");
    hotelModal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
}
const closeHotelModal = () => {
    document.activeElement?.blur();
    hotelModal.classList.remove("open");
    hotelModal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    hotelScrollObserver?.disconnect();
    currentHotelOverride = null;
    currentHotelOnSelect = null;
}
hotelModalClose.addEventListener("click", closeHotelModal);
hotelModalBackdrop.addEventListener("click", closeHotelModal);
hotelTabs.querySelectorAll(".hotel-tab").forEach(tab => {
    tab.addEventListener("click", () => {
        document.querySelector(`#hotel-section-${tab.dataset.tab}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
});
document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && hotelModal.classList.contains("open")) closeHotelModal();
});

//===================== Hotel Search modal (Change button on the Stay card) =====================
const hotelSearchModal = document.querySelector("#hotel-search-modal");
const hotelSearchBackdrop = document.querySelector("#hotel-search-backdrop");
const hotelSearchClose = document.querySelector("#hotel-search-close");
const hotelSearchResults = document.querySelector("#hotel-search-results");
let hotelSearchCityIndex = null;
let hotelCandidates = [];
let hotelVisibleCount = 5;
let hotelFilters = { maxBudget: Infinity, minStars: 0, amenities: new Set() };

const AMENITY_ICON_MAP = {
    breakfast: "fa-mug-hot", pool: "fa-person-swimming", wifi: "fa-wifi", gym: "fa-dumbbell",
    spa: "fa-spa", parking: "fa-square-parking", restaurant: "fa-utensils", "business center": "fa-briefcase",
    "front desk": "fa-bell-concierge", concierge: "fa-bell-concierge"
};
const pickAmenityIcons = (list) => {
    const text = (list || []).join(" | ").toLowerCase();
    const found = Object.keys(AMENITY_ICON_MAP).filter(kw => text.includes(kw)).slice(0, 4);
    return found.map(kw => `<span class="amenity-chip"><i class="fa-solid ${AMENITY_ICON_MAP[kw]}"></i>${escapeHtml(kw)}</span>`).join("");
}

//Client-side filtering over the one batch of AI-suggested candidates — no extra API calls needed
const hotelMatchesFilters = (hotel) => {
    const cheapest = (hotel.rooms || []).reduce((min, r) => r.pricePerNightUSD && (!min || r.pricePerNightUSD < min) ? r.pricePerNightUSD : min, null);
    if (cheapest && cheapest > hotelFilters.maxBudget) return false;
    const starRating = Math.round((hotel.rating || 0) / 2);
    if (starRating < hotelFilters.minStars) return false;
    if (hotelFilters.amenities.size) {
        const text = (hotel.amenitiesIncluded || []).join(" ").toLowerCase();
        for (const kw of hotelFilters.amenities) if (!text.includes(kw)) return false;
    }
    return true;
}

const renderHotelCandidateCard = (hotel, index, city) => {
    const cheapestRoom = (hotel.rooms || []).slice().sort((a, b) => (a.pricePerNightUSD || 0) - (b.pricePerNightUSD || 0))[0];
    const stars = Math.max(1, Math.min(5, Math.round((hotel.rating || 8) / 2)));
    const amenityRow = pickAmenityIcons(hotel.amenitiesIncluded);
    return `
    <div class="hotel-candidate-card" data-index="${index}">
        ${subjThumb(hotelSubject(city, hotel), "linear-gradient(135deg,#2a1f16,#5a4636)", "fa-bed", hotel.name, "candidate-thumb")}
        <div class="candidate-body">
            <div class="candidate-top">
                <div>
                    <h3>${escapeHtml(hotel.name)}</h3>
                    <p class="candidate-stars">${"★".repeat(stars)}</p>
                </div>
                ${hotel.rating ? `<div class="candidate-rating">
                    <p class="rating-label">${escapeHtml(hotel.ratingLabel || "Rated")}</p>
                    <p class="rating-reviews">${hotel.reviewCount || 0} reviews</p>
                    <div class="rating-badge">${Number(hotel.rating).toFixed(1)}</div>
                </div>` : ""}
            </div>
            ${amenityRow ? `<div class="candidate-amenity-row">${amenityRow}</div>` : ""}
            ${(hotel.pros?.length) ? `<div class="fit-box compact">
                <p class="fit-title"><i class="fa-solid fa-wand-magic-sparkles"></i>Why it fits your search</p>
                ${hotel.pros.slice(0, 4).map(p => `<p class="fit-row good"><i class="fa-solid fa-check"></i>${escapeHtml(p)}</p>`).join("")}
                ${(hotel.cons || []).slice(0, 2).map(c => `<p class="fit-row bad"><i class="fa-solid fa-xmark"></i>${escapeHtml(c)}</p>`).join("")}
            </div>` : ""}
            <div class="candidate-bottom">
                <div>
                    ${cheapestRoom ? `<p class="candidate-room-type">${escapeHtml(cheapestRoom.type)}</p>` : ""}
                    ${cheapestRoom?.mealsIncluded ? `<p class="candidate-meta"><i class="fa-solid fa-check"></i>Breakfast included</p>` : ""}
                </div>
                <div class="candidate-price-box">
                    ${cheapestRoom ? `<p class="candidate-price">${money(cheapestRoom.pricePerNightUSD)} <span>per night</span></p>` : ""}
                    <button type="button" class="select-hotel-btn" data-select="${index}"><i class="fa-solid fa-plus"></i>Select this hotel</button>
                </div>
            </div>
        </div>
    </div>`;
}

const renderHotelSearchResults = () => {
    const city = currentItinerary.cities[hotelSearchCityIndex];
    const filtered = hotelCandidates.map((h, i) => ({ h, i })).filter(({ h }) => hotelMatchesFilters(h));
    const visible = filtered.slice(0, hotelVisibleCount);
    hotelSearchResults.innerHTML = visible.length
        ? visible.map(({ h, i }) => renderHotelCandidateCard(h, i, city)).join("") +
          (filtered.length > hotelVisibleCount ? `<button type="button" class="show-more-btn" id="hotel-show-more">Show 5 more hotels</button>` : "")
        : `<p class="no-results-text">No hotels match these filters — try loosening them.</p>`;

    hydrateThumbImages(hotelSearchResults);
    hotelSearchResults.querySelectorAll(".hotel-candidate-card").forEach(card => {
        card.addEventListener("click", (e) => {
            if (e.target.closest(".select-hotel-btn")) return;
            const hotel = hotelCandidates[Number(card.dataset.index)];
            openHotelModal(hotelSearchCityIndex, hotel, applyHotelSelection);
        });
    });
    hotelSearchResults.querySelectorAll(".select-hotel-btn").forEach(btn => {
        btn.addEventListener("click", (e) => {
            e.stopPropagation();
            applyHotelSelection(hotelCandidates[Number(btn.dataset.select)]);
        });
    });
    document.querySelector("#hotel-show-more")?.addEventListener("click", () => {
        hotelVisibleCount += 5;
        renderHotelSearchResults();
    });
}

//Replace the city's booked hotel with the chosen candidate, everywhere it's shown
const applyHotelSelection = (hotel) => {
    currentItinerary.cities[hotelSearchCityIndex].hotel = hotel;
    saveItineraryData();
    refreshOverview();
    closeHotelModal();
    closeHotelSearchModal();
}

const openHotelSearchModal = async (cityIndex) => {
    hotelSearchCityIndex = cityIndex;
    hotelVisibleCount = 5;
    hotelFilters = { maxBudget: Infinity, minStars: 0, amenities: new Set() };
    document.querySelectorAll("#hotel-filters input[type=checkbox]").forEach(cb => { cb.checked = false; });
    document.querySelectorAll("#filter-stars .filter-chip").forEach(c => c.classList.remove("active"));
    const budgetInput = document.querySelector("#filter-budget");
    budgetInput.value = budgetInput.max;
    document.querySelector("#filter-budget-val").textContent = `Up to ${money(budgetInput.max)}/night`;

    const city = currentItinerary.cities[cityIndex];
    document.querySelector("#hotel-search-title").textContent = `Change hotel in ${city.name}`;
    hotelSearchResults.innerHTML = `<div class="suggest-loading"><i class="fa-solid fa-circle-notch"></i><p>Finding hotels in ${escapeHtml(city.name)}...</p></div>`;
    hotelSearchModal.classList.add("open");
    hotelSearchModal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";

    try {
        hotelCandidates = await fetchHotelSuggestions(city, city.hotel?.name);
        renderHotelSearchResults();
    } catch (error) {
        hotelSearchResults.innerHTML = `<p class="no-results-text">Couldn't load hotels: ${escapeHtml(error.message)}</p>`;
    }
}
const closeHotelSearchModal = () => {
    document.activeElement?.blur();
    hotelSearchModal.classList.remove("open");
    hotelSearchModal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
}
hotelSearchClose.addEventListener("click", closeHotelSearchModal);
hotelSearchBackdrop.addEventListener("click", closeHotelSearchModal);
document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && hotelSearchModal.classList.contains("open")) closeHotelSearchModal();
});
document.querySelector("#filter-budget").addEventListener("input", (e) => {
    hotelFilters.maxBudget = Number(e.target.value);
    document.querySelector("#filter-budget-val").textContent = `Up to ${money(e.target.value)}/night`;
    hotelVisibleCount = 5;
    renderHotelSearchResults();
});
document.querySelectorAll("#filter-stars .filter-chip").forEach(chip => {
    chip.addEventListener("click", () => {
        const wasActive = chip.classList.contains("active");
        document.querySelectorAll("#filter-stars .filter-chip").forEach(c => c.classList.remove("active"));
        hotelFilters.minStars = wasActive ? 0 : Number(chip.dataset.star);
        if (!wasActive) chip.classList.add("active");
        hotelVisibleCount = 5;
        renderHotelSearchResults();
    });
});
document.querySelectorAll("#hotel-filters .filter-check input").forEach(cb => {
    cb.addEventListener("change", () => {
        if (cb.checked) hotelFilters.amenities.add(cb.value); else hotelFilters.amenities.delete(cb.value);
        hotelVisibleCount = 5;
        renderHotelSearchResults();
    });
});

//===================== Operator info popup (Uber / Green SM / ...) =====================
const operatorModal = document.querySelector("#operator-modal");
const operatorModalBody = document.querySelector("#operator-modal-body");

const openOperatorModal = (operatorName, intro, cityName) => {
    const op = lookupOperator(operatorName, cityName);
    operatorModalBody.innerHTML = `
        <div class="operator-head">
            <span class="operator-logo" style="background:${op.color}">${op.logo ? logoImg(op, op.name, "modal") : ""}<b>${escapeHtml(op.name.charAt(0))}</b></span>
            <div>
                <h3>${escapeHtml(op.name)}</h3>
                <p class="operator-sub">Ride-hailing / taxi service</p>
            </div>
        </div>
        ${intro ? `<p class="operator-intro">${escapeHtml(intro)}</p>` : ""}
        <div class="operator-facts">
            <div class="hotel-fact"><i class="fa-solid fa-globe"></i><div><p class="fact-label">Website</p><p class="fact-val">${escapeHtml(op.website.replace(/^https?:\/\//, ""))}</p></div></div>
            ${op.phone ? `<div class="hotel-fact"><i class="fa-solid fa-phone"></i><div><p class="fact-label">Booking hotline</p><p class="fact-val">${escapeHtml(op.phone)}</p></div></div>` : ""}
        </div>
        <p class="operator-note"><i class="fa-solid fa-circle-info"></i>Rides are booked in the ${escapeHtml(op.name)} app or on its website — prices shown in your itinerary are estimates only.</p>
        <div class="place-detail-actions">
            <a class="book-btn" href="${op.booking}" target="_blank" rel="noopener"><i class="fa-solid fa-car-side"></i>Book a ride</a>
            <a class="view-map-link-btn" href="${op.website}" target="_blank" rel="noopener"><i class="fa-solid fa-arrow-up-right-from-square"></i>Visit website</a>
        </div>`;
    operatorModal.classList.add("open");
    operatorModal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
}
const closeOperatorModal = () => {
    document.activeElement?.blur();
    operatorModal.classList.remove("open");
    operatorModal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
}
document.querySelector("#operator-modal-close").addEventListener("click", closeOperatorModal);
document.querySelector("#operator-modal-backdrop").addEventListener("click", closeOperatorModal);
document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && operatorModal.classList.contains("open")) closeOperatorModal();
});

//===================== Upgrade 14: change flight (alternative airlines + routes, booking on the airline's site) =====================
//Official public websites of well-known airlines (kept here instead of trusting the AI to recall URLs).
//Logos: put img/<airlinename>Logo.png in your img/ folder — name in lowercase letters/digits only,
//e.g. img/vietnamairlinesLogo.png, img/vietjetairLogo.png, img/singaporeairlinesLogo.png (png/jpg/webp/svg all work).
const KNOWN_AIRLINES = [
    { keys: ["vietnam airlines"], name: "Vietnam Airlines", website: "https://www.vietnamairlines.com", color: "#0b5aa6" },
    { keys: ["vietjet", "vietjet air"], name: "VietJet Air", website: "https://www.vietjetair.com", color: "#e8112d" },
    { keys: ["bamboo airways", "bamboo"], name: "Bamboo Airways", website: "https://www.bambooairways.com", color: "#00843d" },
    { keys: ["vietravel airlines"], name: "Vietravel Airlines", website: "https://www.vietravelairlines.com", color: "#f58220" },
    { keys: ["jetstar", "jetstar pacific"], name: "Jetstar", website: "https://www.jetstar.com", color: "#ff5a00" },
    { keys: ["singapore airlines"], name: "Singapore Airlines", website: "https://www.singaporeair.com", color: "#f0a30a" },
    { keys: ["scoot"], name: "Scoot", website: "https://www.flyscoot.com", color: "#ffd100" },
    { keys: ["thai airways", "thai airways international"], name: "Thai Airways", website: "https://www.thaiairways.com", color: "#5b2a86" },
    { keys: ["thai airasia", "airasia"], name: "AirAsia", website: "https://www.airasia.com", color: "#ff0000" },
    { keys: ["malaysia airlines"], name: "Malaysia Airlines", website: "https://www.malaysiaairlines.com", color: "#1d3c8f" },
    { keys: ["garuda indonesia"], name: "Garuda Indonesia", website: "https://www.garuda-indonesia.com", color: "#0b86c4" },
    { keys: ["philippine airlines"], name: "Philippine Airlines", website: "https://www.philippineairlines.com", color: "#0a3d91" },
    { keys: ["cathay pacific"], name: "Cathay Pacific", website: "https://www.cathaypacific.com", color: "#005d63" },
    { keys: ["eva air"], name: "EVA Air", website: "https://www.evaair.com", color: "#00763d" },
    { keys: ["china airlines"], name: "China Airlines", website: "https://www.china-airlines.com", color: "#c8102e" },
    { keys: ["korean air"], name: "Korean Air", website: "https://www.koreanair.com", color: "#00256c" },
    { keys: ["asiana airlines", "asiana"], name: "Asiana Airlines", website: "https://flyasiana.com", color: "#c8102e" },
    { keys: ["japan airlines", "jal"], name: "Japan Airlines", website: "https://www.jal.co.jp/en/", color: "#c8102e" },
    { keys: ["all nippon airways", "ana"], name: "ANA", website: "https://www.ana.co.jp/en/", color: "#13448f" },
    { keys: ["air china"], name: "Air China", website: "https://www.airchina.com", color: "#c8102e" },
    { keys: ["china southern", "china southern airlines"], name: "China Southern Airlines", website: "https://www.csair.com", color: "#0b6cb6" },
    { keys: ["china eastern", "china eastern airlines"], name: "China Eastern Airlines", website: "https://www.ceair.com", color: "#1a4b9b" },
    { keys: ["hainan airlines"], name: "Hainan Airlines", website: "https://www.hainanairlines.com", color: "#c8102e" },
    { keys: ["lao airlines"], name: "Lao Airlines", website: "https://www.laoairlines.com", color: "#b3282d" },
    { keys: ["cambodia angkor air"], name: "Cambodia Angkor Air", website: "https://www.cambodiaangkorair.com", color: "#c8102e" },
    { keys: ["air india"], name: "Air India", website: "https://www.airindia.com", color: "#d71920" },
    { keys: ["indigo"], name: "IndiGo", website: "https://www.goindigo.in", color: "#2b2e8b" },
    { keys: ["emirates"], name: "Emirates", website: "https://www.emirates.com", color: "#d71921" },
    { keys: ["qatar airways"], name: "Qatar Airways", website: "https://www.qatarairways.com", color: "#5c0632" },
    { keys: ["etihad", "etihad airways"], name: "Etihad Airways", website: "https://www.etihad.com", color: "#b08d57" },
    { keys: ["turkish airlines"], name: "Turkish Airlines", website: "https://www.turkishairlines.com", color: "#c8102e" },
    { keys: ["lufthansa"], name: "Lufthansa", website: "https://www.lufthansa.com", color: "#05164d" },
    { keys: ["air france"], name: "Air France", website: "https://www.airfrance.com", color: "#002157" },
    { keys: ["klm", "klm royal dutch airlines"], name: "KLM", website: "https://www.klm.com", color: "#00a1de" },
    { keys: ["british airways"], name: "British Airways", website: "https://www.britishairways.com", color: "#075aaa" },
    { keys: ["iberia"], name: "Iberia", website: "https://www.iberia.com", color: "#d7192d" },
    { keys: ["swiss", "swiss international air lines"], name: "SWISS", website: "https://www.swiss.com", color: "#e30613" },
    { keys: ["finnair"], name: "Finnair", website: "https://www.finnair.com", color: "#0b1560" },
    { keys: ["ryanair"], name: "Ryanair", website: "https://www.ryanair.com", color: "#073590" },
    { keys: ["easyjet"], name: "easyJet", website: "https://www.easyjet.com", color: "#ff6600" },
    { keys: ["delta", "delta air lines"], name: "Delta Air Lines", website: "https://www.delta.com", color: "#c01933" },
    { keys: ["united airlines", "united"], name: "United Airlines", website: "https://www.united.com", color: "#0033a0" },
    { keys: ["american airlines", "american"], name: "American Airlines", website: "https://www.aa.com", color: "#0078d2" },
    { keys: ["southwest airlines", "southwest"], name: "Southwest Airlines", website: "https://www.southwest.com", color: "#304cb2" },
    { keys: ["jetblue", "jetblue airways"], name: "JetBlue", website: "https://www.jetblue.com", color: "#0033a0" },
    { keys: ["alaska airlines"], name: "Alaska Airlines", website: "https://www.alaskaair.com", color: "#01426a" },
    { keys: ["hawaiian airlines"], name: "Hawaiian Airlines", website: "https://www.hawaiianairlines.com", color: "#5b2c83" },
    { keys: ["spirit airlines", "spirit"], name: "Spirit Airlines", website: "https://www.spirit.com", color: "#ffec00" },
    { keys: ["frontier airlines", "frontier"], name: "Frontier Airlines", website: "https://www.flyfrontier.com", color: "#006548" },
    { keys: ["air canada"], name: "Air Canada", website: "https://www.aircanada.com", color: "#f01428" },
    { keys: ["qantas"], name: "Qantas", website: "https://www.qantas.com", color: "#e0001b" },
    { keys: ["air new zealand"], name: "Air New Zealand", website: "https://www.airnewzealand.com", color: "#000000" }
];
const airlineSlug = (name) => String(name || "").toLowerCase().replace(/[^a-z0-9]/g, "");
//Logo file for each airline: put it in img/ as <file>.png (jpg / jpeg / webp / svg also work; <file>Logo.png is accepted too)
const AIRLINE_FILES = {
    "Vietnam Airlines": "vietnamairlines", "VietJet Air": "vietjet", "Bamboo Airways": "bamboo", "Vietravel Airlines": "vietravel", "Jetstar": "jetstar",
    "Delta Air Lines": "delta", "United Airlines": "united", "American Airlines": "american", "Southwest Airlines": "southwest", "JetBlue": "jetblue",
    "Alaska Airlines": "alaska", "Hawaiian Airlines": "hawaiian", "Spirit Airlines": "spirit", "Frontier Airlines": "frontier", "Air Canada": "aircanada",
    "Korean Air": "koreanair", "Asiana Airlines": "asiana", "Singapore Airlines": "singapore", "Cathay Pacific": "cathay", "EVA Air": "eva", "China Airlines": "chinaairlines",
    "ANA": "ana", "Japan Airlines": "jal", "Qatar Airways": "qatar", "Emirates": "emirates", "Turkish Airlines": "turkish", "Philippine Airlines": "philippine", "Thai Airways": "thai"
};
const airlineLogo = (file) => ({ logo: `img/${file}`, logoBases: [`img/${file}`, `img/${file}Logo`] });
//Match an AI-written airline name to the list above (whole words only, so "ana" never matches "banana")
const lookupAirline = (airlineName) => {
    const n = ` ${normName(airlineName)} `;
    const hit = KNOWN_AIRLINES.find(a => a.keys.some(k => n.includes(` ${k} `)));
    if (hit) return { ...hit, ...airlineLogo(AIRLINE_FILES[hit.name] || airlineSlug(hit.name)), known: true };
    const q = encodeURIComponent(`${airlineName} official website book flights`);
    return { name: airlineName || "Airline", website: `https://www.google.com/search?q=${q}`, color: "#2a1f16", ...airlineLogo(airlineSlug(airlineName) || "airline"), known: false };
};
const airlineMark = (al) => `<span class="flight-airline-logo" style="background:${al.color}">${al.logo ? logoImg(al, al.name, "modal") : ""}<b>${escapeHtml(String(al.name || "A").charAt(0))}</b></span>`;

const FLIGHT_OPTIONS_PROMPT = `You are Raoute, an AI trip planner. The traveller wants to change one flight of their trip. Reply ONLY with a single JSON object, no markdown fences, no prose outside the JSON:
{"flights": [{"airline": string, "cabinClass": string, "fromCity": string, "toCity": string, "date": string, "departTime": string, "arriveTime": string, "duration": string, "stops": number, "routeChain": string, "layover": string, "priceUSD": number}]}
Rules:
- Return exactly 8 alternatives for the same route and date, best match first.
- Use REAL airlines that actually fly this route or can connect these two cities. Choose from this list, written EXACTLY like this: Vietnam Airlines, VietJet Air, Bamboo Airways, Vietravel Airlines, Jetstar, Delta Air Lines, United Airlines, American Airlines, Southwest Airlines, JetBlue, Alaska Airlines, Hawaiian Airlines, Spirit Airlines, Frontier Airlines, Air Canada, Korean Air, Asiana Airlines, Singapore Airlines, Cathay Pacific, EVA Air, China Airlines, ANA, Japan Airlines, Qatar Airways, Emirates, Turkish Airlines, Philippine Airlines, Thai Airways. Only if none of them can serve the route, use another real airline by its common name. Use at least 5 different airlines when the route allows it. Never invent an airline.
- Offer different routings: a nonstop only if one genuinely exists, plus 1-stop and, when realistic, 2-stop options through real hubs. "routeChain" uses airport codes like "LAX → ICN → HAN". "layover" briefly describes each connection like "2h 10m in Seoul" ("" for nonstop). "stops" is the number of stops.
- Departure time, arrival time and "duration" must agree with each other, including the time-zone difference. Append " +1" to arriveTime when the flight lands the next day.
- "priceUSD" is a realistic TOTAL price for all travellers in that cabin class. Cheaper carriers and longer routings cost less; vary the prices realistically.
- Use the same "date" and the same time format as the current flight. Do not repeat the current flight. Never include markdown formatting inside string values.`;

const fetchFlightOptions = async (kind, leg) => {
    const travellers = typeof parseTravelerCount === "function" ? parseTravelerCount(currentTripData?.who) : 1;
    const prompt = `Current flight (${kind === "depart" ? "outbound" : "return"}): ${JSON.stringify({ airline: leg.airline, cabinClass: leg.cabinClass, fromCity: leg.fromCity, toCity: leg.toCity, date: leg.date, departTime: leg.departTime, arriveTime: leg.arriveTime, duration: leg.duration, stops: leg.stops, routeChain: leg.routeChain, priceUSD: leg.priceUSD })}
Travellers: ${currentTripData?.who || "not specified"} (${travellers} people)
Trip priorities: ${currentTripData?.what || "not specified"}
Suggest the alternative flights now.`;
    const response = await fetch(RAOUTE_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            systemInstruction: { parts: [{ text: FLIGHT_OPTIONS_PROMPT + RaouteSettings.languageInstruction() }] },
            generationConfig: { responseMimeType: "application/json" }
        })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || `Request failed (${response.status})`);
    const parsed = JSON.parse(data.candidates[0].content.parts[0].text.replace(/```json|```/g, "").trim());
    return (Array.isArray(parsed.flights) ? parsed.flights : [])
        .filter(f => f && f.airline && f.departTime && Number(f.priceUSD) > 0)
        .map(f => ({ ...f, stops: Number(f.stops) || 0, priceUSD: Number(f.priceUSD) }));
};

const clockMin = (t) => { const m = /(\d{1,2}):(\d{2})\s*(am|pm)?/i.exec(String(t || "")); if (!m) return 1e9; let h = +m[1]; const ap = (m[3] || "").toLowerCase(); if (ap === "pm" && h < 12) h += 12; if (ap === "am" && h === 12) h = 0; return h * 60 + (+m[2]); };
const durMin = (d) => { const h = /(\d+)\s*h/i.exec(String(d || "")), m = /(\d+)\s*m/i.exec(String(d || "")); return (h ? +h[1] * 60 : 0) + (m ? +m[1] : 0) || 1e9; };

let flightModal = null, flightKind = null, flightCurrent = null, flightOptions = [], flightSort = "best", flightStops = "any", flightAirline = "all", flightVisible = 6, flightSeq = 0;

const ensureFlightModal = () => {
    if (flightModal) return flightModal;
    flightModal = document.createElement("div");
    flightModal.className = "flight-modal";
    flightModal.setAttribute("aria-hidden", "true");
    flightModal.innerHTML = `
        <div class="flight-modal-backdrop" data-fl="close"></div>
        <div class="flight-modal-panel">
            <header class="day-modal-header">
                <div class="day-modal-heading">
                    <p class="day-modal-eyebrow" id="flight-modal-eyebrow">Trip plan</p>
                    <h2 id="flight-modal-title">Change flight</h2>
                </div>
                <button type="button" class="modal-icon-btn modal-close-btn" data-fl="close" aria-label="Close"><i class="fa-solid fa-xmark"></i></button>
            </header>
            <div class="flight-toolbar" id="flight-toolbar"></div>
            <div class="flight-results" id="flight-results"></div>
        </div>`;
    document.body.appendChild(flightModal);
    flightModal.addEventListener("click", (e) => {
        const a = e.target.closest("[data-fl]");
        if (!a) return;
        const act = a.dataset.fl;
        if (act === "close") return closeFlightModal();
        if (act === "sort") flightSort = a.dataset.v;
        else if (act === "stops") flightStops = a.dataset.v;
        else if (act === "airline") flightAirline = a.dataset.v;
        else if (act === "more") flightVisible += 4;
        else if (act === "select") return applyFlightSelection(flightList()[Number(a.dataset.i)]);
        else if (act === "retry") return openFlightModal(flightKind);
        if (act !== "select") { if (act !== "more") flightVisible = 6; renderFlightModal(); }
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && flightModal.classList.contains("open")) closeFlightModal(); });
    return flightModal;
};
const closeFlightModal = () => {
    flightSeq++;
    flightModal?.classList.remove("open");
    flightModal?.setAttribute("aria-hidden", "true");
    if (!dayModal.classList.contains("open") && !hotelModal.classList.contains("open")) document.body.style.overflow = "";
};

const flightList = () => {
    let list = flightOptions.filter(f =>
        (flightStops === "any" || (flightStops === "0" && f.stops === 0) || (flightStops === "1" && f.stops === 1) || (flightStops === "2" && f.stops >= 2)) &&
        (flightAirline === "all" || normName(f.airline) === flightAirline));
    if (flightSort === "cheap") list = list.slice().sort((a, b) => a.priceUSD - b.priceUSD);
    else if (flightSort === "fast") list = list.slice().sort((a, b) => durMin(a.duration) - durMin(b.duration));
    else if (flightSort === "early") list = list.slice().sort((a, b) => clockMin(a.departTime) - clockMin(b.departTime));
    return list;
};

const renderFlightModal = () => {
    const chip = (act, v, label, on) => `<button type="button" class="filter-chip ${on ? "active" : ""}" data-fl="${act}" data-v="${escapeHtml(v)}">${label}</button>`;
    const airlines = [...new Map(flightOptions.map(f => [normName(f.airline), f.airline])).entries()];
    flightModal.querySelector("#flight-toolbar").innerHTML = `
        <div class="flight-filter-group"><span>Sort</span>${[["best", "Best match"], ["cheap", "Cheapest"], ["fast", "Fastest"], ["early", "Earliest"]].map(([v, l]) => chip("sort", v, l, flightSort === v)).join("")}</div>
        <div class="flight-filter-group"><span>Stops</span>${[["any", "Any"], ["0", "Nonstop"], ["1", "1 stop"], ["2", "2+ stops"]].map(([v, l]) => chip("stops", v, l, flightStops === v)).join("")}</div>
        <div class="flight-filter-group"><span>Airline</span>${chip("airline", "all", "All", flightAirline === "all")}${airlines.map(([k, name]) => chip("airline", k, escapeHtml(name), flightAirline === k)).join("")}</div>`;

    const list = flightList(), shown = list.slice(0, flightVisible);
    const cur = flightCurrent;
    const cards = shown.map((f, i) => {
        const al = lookupAirline(f.airline);
        const diff = Math.round(f.priceUSD - (cur.priceUSD || 0));
        const stopsLabel = f.stops ? `${f.stops} stop${f.stops > 1 ? "s" : ""}` : "Nonstop";
        return `
        <div class="flight-option">
            <div class="fo-airline">${airlineMark(al)}<div><b>${escapeHtml(al.name)}</b><span>${escapeHtml(f.cabinClass || cur.cabinClass || "Economy Class")}</span></div></div>
            <div class="fo-route">
                <div class="fo-point"><p class="fo-time">${escapeHtml(f.departTime)}</p><p class="fo-city">${escapeHtml(f.fromCity || cur.fromCity || "")}</p></div>
                <div class="fo-path"><p>${escapeHtml(f.duration || "")}</p><div class="flight-line"><i class="fa-solid fa-plane"></i></div><p class="${f.stops ? "fo-stops" : "fo-nonstop"}">${stopsLabel}</p></div>
                <div class="fo-point right"><p class="fo-time">${escapeHtml(f.arriveTime || "")}</p><p class="fo-city">${escapeHtml(f.toCity || cur.toCity || "")}</p></div>
            </div>
            <p class="fo-chain">${escapeHtml([f.routeChain, f.layover].filter(Boolean).join(" · "))}</p>
            <div class="fo-side">
                <p class="fo-price">${money(f.priceUSD)} <span>total</span></p>
                <p class="fo-diff ${diff < 0 ? "down" : diff > 0 ? "up" : ""}">${diff === 0 ? "Same price as current" : `${diff < 0 ? "−" : "+"}${money(Math.abs(diff))} vs current`}</p>
                <div class="fo-actions">
                    <button type="button" class="select-hotel-btn" data-fl="select" data-i="${i}"><i class="fa-solid fa-check"></i>Select</button>
                    <a class="fo-book" href="${escapeHtml(al.website)}" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-arrow-up-right-from-square"></i>${al.known ? `Book on ${escapeHtml(al.name)}` : "Find airline site"}</a>
                </div>
            </div>
        </div>`;
    }).join("");
    const currentAl = lookupAirline(cur.airline);
    flightModal.querySelector("#flight-results").innerHTML = `
        <div class="flight-option current">
            <div class="fo-airline">${airlineMark(currentAl)}<div><b>${escapeHtml(currentAl.name)}</b><span>Your current flight</span></div></div>
            <div class="fo-route">
                <div class="fo-point"><p class="fo-time">${escapeHtml(cur.departTime || "")}</p><p class="fo-city">${escapeHtml(cur.fromCity || "")}</p></div>
                <div class="fo-path"><p>${escapeHtml(cur.duration || "")}</p><div class="flight-line"><i class="fa-solid fa-plane"></i></div><p class="${cur.stops ? "fo-stops" : "fo-nonstop"}">${cur.stops ? `${cur.stops} stop${cur.stops > 1 ? "s" : ""}` : "Nonstop"}</p></div>
                <div class="fo-point right"><p class="fo-time">${escapeHtml(cur.arriveTime || "")}</p><p class="fo-city">${escapeHtml(cur.toCity || "")}</p></div>
            </div>
            <p class="fo-chain">${escapeHtml(cur.routeChain || "")}</p>
            <div class="fo-side"><p class="fo-price">${money(cur.priceUSD)} <span>total</span></p><a class="fo-book" href="${escapeHtml(currentAl.website)}" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-arrow-up-right-from-square"></i>${currentAl.known ? `Book on ${escapeHtml(currentAl.name)}` : "Find airline site"}</a></div>
        </div>
        ${cards || `<p class="flight-empty">No flights match these filters.</p>`}
        ${list.length > shown.length ? `<button type="button" class="show-more-btn" data-fl="more">Show more flights</button>` : ""}
        <p class="flight-note"><i class="fa-solid fa-circle-info"></i>Times and prices are AI-made estimates for planning. Final fares, schedules and availability are on the airline’s own website — use “Book on …” to check them.</p>`;
    hydrateFlightLogos();
};
const hydrateFlightLogos = () => { /* logos load through their own <img onerror> fallback chain */ };

const openFlightModal = async (kind) => {
    const leg = currentItinerary?.transport?.[kind];
    if (!leg) return;
    ensureFlightModal();
    flightKind = kind; flightCurrent = leg; flightOptions = []; flightSort = "best"; flightStops = "any"; flightAirline = "all"; flightVisible = 6;
    flightModal.querySelector("#flight-modal-eyebrow").textContent = `Trip plan · ${kind === "depart" ? "Departure" : "Return"}`;
    flightModal.querySelector("#flight-modal-title").textContent = `Change flight: ${leg.fromCity || ""} → ${leg.toCity || ""}`;
    flightModal.querySelector("#flight-toolbar").innerHTML = "";
    flightModal.querySelector("#flight-results").innerHTML = `<div class="suggest-loading"><i class="fa-solid fa-circle-notch"></i><p>Finding flights from ${escapeHtml(leg.fromCity || "")} to ${escapeHtml(leg.toCity || "")}...</p></div>`;
    flightModal.classList.add("open");
    flightModal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    const seq = ++flightSeq;
    try {
        const options = await fetchFlightOptions(kind, leg);
        if (seq !== flightSeq) return;
        if (!options.length) throw new Error("No alternative flights came back.");
        flightOptions = options;
        renderFlightModal();
    } catch (error) {
        if (seq !== flightSeq) return;
        flightModal.querySelector("#flight-results").innerHTML = `<p style="color:#d62939">Couldn't fetch flights: ${escapeHtml(error.message)}</p><button type="button" class="show-more-btn" data-fl="retry">Try again</button>`;
    }
};

//Replace the departure/return flight with the chosen alternative and refresh the page
const applyFlightSelection = (opt) => {
    if (!opt || !flightKind) return;
    const prev = currentItinerary.transport[flightKind] || {};
    currentItinerary.transport[flightKind] = { ...prev, ...opt, fromCity: opt.fromCity || prev.fromCity, toCity: opt.toCity || prev.toCity, date: opt.date || prev.date };
    saveItineraryData();
    closeFlightModal();
    refreshOverview();
};
document.addEventListener("raoute:settings-changed", (e) => { if (e.detail?.type === "currency" && flightModal?.classList.contains("open") && flightOptions.length) renderFlightModal(); });

//===================== Upgrade 18: change the transfer ride company =====================
//Fixed reference data, no AI call (no tokens). Update the numbers here when fares change. Checked 29 Nov 2026:
//  Green SM Car: greensm.com/vn-vi/news/gia-taxi-xanh-sm-bao-nhieu (article dated 06/2023)
//  GrabCar 4-seat: grab.com/vn/transport/car (undated, surge and per-minute fees not included)
//  Uber / Lyft: US averages from getridewise.com rate-card analysis (03/2026, unofficial, per mile)
const RIDE_VN = {
    hanoi:  { greensm: { open: 30500, km: 14700 }, grab: { open: 25000, km: 8500 } },
    hcm:    { greensm: { open: 30500, km: 15200 }, grab: { open: 25000, km: 9000 } },
    danang: { greensm: { open: 30500, km: 15300 }, grab: { open: 22000, km: 11000 } }
};
const KM_PER_MILE = 1.609344;
const RIDE_MARKETS = {
    vn: { options: [{ key: "green sm", id: "greensm", service: "Green SM Car", recommended: true }, { key: "grab", id: "grab", service: "GrabCar 4-seat" }] },
    us: { options: [{ key: "uber", id: "uber", service: "UberX", recommended: true, usdMile: 0.97 }, { key: "lyft", id: "lyft", service: "Lyft Standard", usdMile: 0.92 }] }
};
const RIDE_T = {
    en: { eyebrow: "Trip plan · Transfer", title: "Change ride: {c}", best: "Highly recommend", current: "Current", select: "Select", site: "Website", perKm: "per km", open: "First 2 km: {p}", trip: "10 km ride: about {p}", mile: "About {p} per mile, before base, time and booking fees",
          vnNote: "Reference fares for a small car. Grab also charges for time and raises prices at busy hours; tolls and airport fees are extra. The app shows the real price before you book.",
          vnOther: "No fixed fare for this city, so the range across Hanoi, Ho Chi Minh City and Da Nang is shown.",
          usNote: "US average reference rates; your city can be quite different. The app shows the real price before you book.",
          unknown: "Raoute has no ride comparison for this destination yet. You can check the fare with your current company." , inApp: "Fare shown in the app" },
    vi: { eyebrow: "Kế hoạch chuyến đi · Trung chuyển", title: "Đổi hãng xe: {c}", best: "Highly recommend", current: "Đang chọn", select: "Chọn", site: "Trang web", perKm: "mỗi km", open: "2 km đầu: {p}", trip: "Chuyến 10 km: khoảng {p}", mile: "Khoảng {p} mỗi dặm, chưa gồm giá mở cửa, phí thời gian và phí đặt xe",
          vnNote: "Giá tham khảo cho xe nhỏ. Grab còn tính phí theo thời gian và tăng giá giờ cao điểm; phí cầu đường, sân bay tính riêng. Giá thật hiển thị trên ứng dụng trước khi đặt.",
          vnOther: "Chưa có giá cố định cho thành phố này nên hiển thị khoảng giá của Hà Nội, TP. Hồ Chí Minh và Đà Nẵng.",
          usNote: "Giá tham khảo trung bình tại Mỹ; từng thành phố có thể chênh lệch nhiều. Giá thật hiển thị trên ứng dụng trước khi đặt.",
          unknown: "Raoute chưa có bảng so sánh hãng xe cho điểm đến này. Bạn có thể xem giá ở hãng đang chọn.", inApp: "Xem giá trên ứng dụng" },
    es: { eyebrow: "Plan de viaje · Traslado", title: "Cambiar transporte: {c}", best: "Muy recomendado", current: "Actual", select: "Elegir", site: "Sitio web", perKm: "por km", open: "Primeros 2 km: {p}", trip: "Viaje de 10 km: unos {p}", mile: "Unos {p} por milla, sin tarifa base, tiempo ni cargo de reserva",
          vnNote: "Tarifas de referencia para un coche pequeño. Grab también cobra por tiempo y sube precios en horas punta; peajes y tasas de aeropuerto aparte. La app muestra el precio real antes de reservar.",
          vnOther: "No hay tarifa fija para esta ciudad; se muestra el rango de Hanói, Ciudad Ho Chi Minh y Da Nang.",
          usNote: "Tarifas medias de referencia en EE. UU.; tu ciudad puede variar bastante. La app muestra el precio real antes de reservar.",
          unknown: "Raoute aún no compara transportes en este destino. Consulta la tarifa con tu compañía actual.", inApp: "Tarifa en la app" }
};
const rideText = (k, v = {}) => String((RIDE_T[RaouteSettings.state.lang] || RIDE_T.en)[k]).replace(/\{(\w+)\}/g, (_, x) => v[x]);

//Which country is this city in? Airport code first, then the address / city name.
const VN_AIRPORTS = "HAN SGN DAD CXR PQC HUI DLI HPH VCA VII THD BMV UIH PXU VCL VDH VDO TBB VKG CAH VCS DIN".split(" ");
const US_AIRPORTS = "ATL LAX ORD DFW DEN JFK SFO SEA LAS MCO EWR CLT PHX IAH MIA BOS MSP FLL DTW PHL LGA BWI SLC SAN IAD DCA MDW TPA HNL OGG KOA LIH PDX AUS BNA MSY STL RDU SMF SJC OAK MCI SAT CLE PIT IND CMH CVG JAX RSW EYW ABQ SAF CHS SAV ANC FAI BZN JAC MKE GRR PSP SNA BUR ONT RNO TUS FLG BOI OMA MEM SDF BUF ALB".split(" ");
const VN_NAMES = ["viet nam", "vietnam", "ha noi", "hanoi", "ho chi minh", "saigon", "sai gon", "da nang", "danang", "hoi an", "hue", "da lat", "dalat", "nha trang", "phu quoc", "ha long", "halong", "sa pa", "sapa", "hai phong", "can tho", "vung tau", "quy nhon", "ninh binh", "mui ne", "phan thiet"];
const rideMarket = (city) => {
    const code = String(city.hotel?.nearestAirport || "").trim().toUpperCase();
    if (VN_AIRPORTS.includes(code)) return "vn";
    if (US_AIRPORTS.includes(code)) return "us";
    const address = String(city.hotel?.address || "");
    const text = ` ${normName(`${city.name} ${address}`)} `;
    if (/ (usa|united states) /.test(text) || /,\s*[A-Z]{2}\s+\d{5}/.test(address)) return "us";
    if (VN_NAMES.some(n => text.includes(` ${n} `))) return "vn";
    if (/^(green|xanh) sm$/i.test(String(city.transfer?.operator || "").trim())) return "vn";
    return "";
};
const vnCityKey = (city) => {
    const n = ` ${normName(city.name)} `, code = String(city.hotel?.nearestAirport || "").toUpperCase();
    if (/ (ha noi|hanoi) /.test(n) || code === "HAN") return "hanoi";
    if (/ (ho chi minh|saigon|sai gon|hcmc) /.test(n) || code === "SGN") return "hcm";
    if (/ (da nang|danang) /.test(n)) return "danang";
    return "";
};

//Fare lines for one company, plus a "weight" used to adjust the transfer estimate when the company changes
const rideFare = (market, option, city) => {
    if (market === "us") {
        const cur = RaouteSettings.state.currency;
        const usd = (v) => cur === "VND" ? RaouteSettings.formatMoney(v) : `$${v.toFixed(2)}`;
        return { main: usd(option.usdMile / KM_PER_MILE), details: [rideText("mile", { p: usd(option.usdMile) })], weight: option.usdMile };
    }
    //Fares are published in VND: show them exactly in VND (no rounding to thousands), converted otherwise
    const vnd = (v) => RaouteSettings.state.currency === "VND" ? `${Math.round(v).toLocaleString("vi-VN")} ₫` : RaouteSettings.formatMoneyVND(v);
    const key = vnCityKey(city);
    const rows = key ? [RIDE_VN[key][option.id]] : Object.values(RIDE_VN).map(r => r[option.id]);
    const range = (get) => { const v = rows.map(get), lo = Math.min(...v), hi = Math.max(...v); return lo === hi ? vnd(lo) : `${vnd(lo)} – ${vnd(hi)}`; };
    const ten = (r) => r.open + 8 * r.km;
    return { main: range(r => r.km), details: [rideText("open", { p: range(r => r.open) }), rideText("trip", { p: range(ten) })], weight: rows.reduce((a, r) => a + ten(r), 0) / rows.length };
};
const rideKey = (name) => { const k = String(name || "").trim().toLowerCase(); return k === "xanh sm" ? "green sm" : k; };
const RIDE_INTRO = {
    "green sm": "Green SM (Xanh SM) is a Vietnamese ride-hailing and taxi service that runs electric vehicles.",
    "grab": "Grab is a ride-hailing app widely used across Southeast Asia.",
    "uber": "Uber is an app-based ride-hailing service available across the United States.",
    "lyft": "Lyft is an app-based ride-hailing service in the United States."
};

let rideModal = null, rideCity = -1;
const ensureRideModal = () => {
    if (rideModal) return rideModal;
    rideModal = document.createElement("div");
    rideModal.className = "flight-modal ride-modal";
    rideModal.setAttribute("aria-hidden", "true");
    rideModal.innerHTML = `
        <div class="flight-modal-backdrop" data-ride="close"></div>
        <div class="flight-modal-panel" role="dialog" aria-modal="true" aria-labelledby="ride-modal-title">
            <header class="day-modal-header">
                <div class="day-modal-heading" data-no-i18n>
                    <p class="day-modal-eyebrow" id="ride-modal-eyebrow"></p>
                    <h2 id="ride-modal-title"></h2>
                </div>
                <button type="button" class="modal-icon-btn modal-close-btn" data-ride="close" aria-label="Close"><i class="fa-solid fa-xmark"></i></button>
            </header>
            <div class="flight-results" id="ride-results" data-no-i18n></div>
        </div>`;
    document.body.appendChild(rideModal);
    rideModal.addEventListener("click", (e) => {
        const b = e.target.closest("[data-ride]"); if (!b) return;
        if (b.dataset.ride === "close") closeRideModal();
        else applyRideSelection(b.dataset.key);
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && rideModal.classList.contains("open")) closeRideModal(); });
    return rideModal;
};
const closeRideModal = () => {
    document.activeElement?.blur();
    rideModal?.classList.remove("open");
    rideModal?.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
};
const renderRideModal = () => {
    const city = currentItinerary?.cities?.[rideCity]; if (!city?.transfer) return;
    const market = rideMarket(city), current = rideKey(city.transfer.operator);
    const options = market ? RIDE_MARKETS[market].options : [{ key: current, service: city.transfer.operator }];
    rideModal.querySelector("#ride-modal-eyebrow").textContent = rideText("eyebrow");
    rideModal.querySelector("#ride-modal-title").textContent = rideText("title", { c: city.name });
    const cards = options.map(o => {
        const op = lookupOperator(o.key, city.name), on = o.key === current;
        const fare = market ? rideFare(market, o, city) : null;
        return `
        <div class="ride-option ${on ? "current" : ""}">
            <span class="operator-logo" style="background:${op.color}">${op.logo ? logoImg(op, op.name, "modal") : ""}<b>${escapeHtml(String(op.name || "?").charAt(0))}</b></span>
            <div class="ride-info">
                <h3>${escapeHtml(op.name)}${o.recommended ? `<span class="ride-best"><i class="fa-solid fa-star"></i>${rideText("best")}</span>` : ""}</h3>
                ${market ? `<p>${escapeHtml(o.service)}</p>` : ""}
                ${fare ? fare.details.map(d => `<p>${escapeHtml(d)}</p>`).join("") : ""}
            </div>
            <div class="ride-side">
                <p class="ride-price">${fare ? `<strong>${escapeHtml(fare.main)}</strong> <span>${rideText("perKm")}</span>` : `<span>${rideText("inApp")}</span>`}</p>
                <div class="ride-actions">
                    <a class="fo-book" href="${escapeHtml(op.website)}" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-arrow-up-right-from-square"></i>${rideText("site")}</a>
                    ${on ? `<span class="ride-current"><i class="fa-solid fa-check"></i>${rideText("current")}</span>` : `<button type="button" class="select-hotel-btn" data-ride="select" data-key="${escapeHtml(o.key)}">${rideText("select")}</button>`}
                </div>
            </div>
        </div>`;
    }).join("");
    const note = !market ? rideText("unknown") : market === "us" ? rideText("usNote") : `${vnCityKey(city) ? "" : `${rideText("vnOther")} `}${rideText("vnNote")}`;
    rideModal.querySelector("#ride-results").innerHTML = `${cards}<p class="flight-note"><i class="fa-solid fa-circle-info"></i>${escapeHtml(note)}</p>`;
};
const openRideModal = (index) => {
    if (!currentItinerary?.cities?.[index]?.transfer) return;
    ensureRideModal(); rideCity = index; renderRideModal();
    rideModal.classList.add("open");
    rideModal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    rideModal.querySelector(".modal-close-btn").focus();
};
//Switch company. The transfer price is re-estimated from the first (AI) estimate by the fare ratio, so switching back restores it.
const applyRideSelection = (key) => {
    const city = currentItinerary?.cities?.[rideCity]; if (!city?.transfer) return;
    const t = city.transfer, market = rideMarket(city); if (!market) return;
    const find = (k) => RIDE_MARKETS[market].options.find(o => o.key === k);
    const next = find(key); if (!next) return;
    if (!t.original) t.original = { operator: t.operator, operatorIntro: t.operatorIntro, priceUSD: t.priceUSD };
    const base = t.original, from = find(rideKey(base.operator)), same = rideKey(base.operator) === key;
    t.operator = lookupOperator(key).name;
    t.operatorIntro = same ? base.operatorIntro : RIDE_INTRO[key];
    t.priceUSD = same || !from ? base.priceUSD : Math.max(1, Math.round(base.priceUSD * rideFare(market, next, city).weight / rideFare(market, from, city).weight));
    saveItineraryData();
    closeRideModal();
    refreshOverview();
};
document.addEventListener("raoute:settings-changed", () => { if (rideModal?.classList.contains("open")) renderRideModal(); });

//===================== Main render (Level 1: overview) =====================
const renderItinerary = (itinerary, tripData) => {
    if (!itinerary || !Array.isArray(itinerary.cities) || !itinerary.cities.length) {
        renderEmptyState();
        return;
    }
    currentItinerary = itinerary;
    currentTripData = tripData;
    flatDays = buildFlatDays(itinerary.cities);
    const placeCount = flatDays.reduce((sum, fd) => sum + (fd.day.places?.length || 0), 0);

    renderTripMetaPill(itinerary, tripData);
    const cities = itinerary.cities;
    const transport = itinerary.transport || {};
    itinContainer.innerHTML = `
        ${renderHero(itinerary, placeCount)}
        ${renderRouteBar(itinerary.cities, tripData?.whereFrom)}
        ${renderTripMap(itinerary.cities)}
        ${renderHighlights(flatDays)}
        <div class="trip-transport-timeline">
            ${renderFlightCard(transport.depart, "depart")}
            ${cities.map((city, i) => `${i > 0 ? (transport.interCity?.[i - 1] ? renderInterCityCard(transport.interCity[i - 1]) : "") : ""}${renderCitySection(city, i, flatDays)}`).join("")}
            ${renderFlightCard(transport.return, "return")}
        </div>`;

    //Delete buttons on transport/transfer/stay cards — visual only for now, not persisted
    itinContainer.querySelectorAll("[data-remove-row]").forEach(btn => {
        btn.addEventListener("click", () => btn.closest(".timeline-row")?.remove());
    });
    //Operator chips: open the company-info popup
    itinContainer.querySelectorAll("[data-operator-info]").forEach(chip => {
        chip.addEventListener("click", () => openOperatorModal(chip.dataset.operator, chip.dataset.intro, chip.dataset.city));
    });
    //Flight cards: Change opens the alternative-flights picker
    itinContainer.querySelectorAll("[data-change-flight]").forEach(btn => {
        btn.addEventListener("click", () => openFlightModal(btn.dataset.changeFlight));
    });
    //Transfer cards: Change opens the ride company picker
    itinContainer.querySelectorAll("[data-change-ride]").forEach(btn => {
        btn.addEventListener("click", () => openRideModal(Number(btn.dataset.changeRide)));
    });
    //Stay cards: click anywhere except the Change/Delete buttons to open the full hotel page
    itinContainer.querySelectorAll(".stay-card").forEach(card => {
        card.addEventListener("click", (e) => {
            if (e.target.closest(".card-actions")) return;
            openHotelModal(Number(card.dataset.city));
        });
    });
    itinContainer.querySelectorAll("[data-change-hotel]").forEach(btn => {
        btn.addEventListener("click", (e) => {
            e.stopPropagation();
            openHotelSearchModal(Number(btn.dataset.changeHotel));
        });
    });
    hydrateThumbImages(itinContainer);

    //Route pills: scroll to city section
    itinContainer.querySelectorAll(".route-pill").forEach(pill => {
        pill.addEventListener("click", () => {
            document.getElementById(pill.dataset.scrollTarget)?.scrollIntoView({ behavior: "smooth", block: "start" });
        });
    });
    //Real trip map with a dot for every place
    initTripMap();
    //Day timeline cards: open the day modal
    itinContainer.querySelectorAll(".day-item").forEach(item => {
        item.addEventListener("click", () => openDayModal(Number(item.dataset.flat)));
    });
    //Highlight cards: open the day modal straight to that place's detail
    itinContainer.querySelectorAll(".highlight-card").forEach(card => {
        card.addEventListener("click", () => openDayModal(Number(card.dataset.flat), Number(card.dataset.place)));
    });
}

//Re-render the Level 1 background (place counts, highlights) after an edit, without touching the open modal
const refreshOverview = () => {
    if (currentItinerary) renderItinerary(currentItinerary, currentTripData);
}

//Re-render anything that shows a price or a temperature when the user changes a preference
document.addEventListener("raoute:settings-changed", (e) => {
    const type = e.detail?.type;
    if (!currentItinerary) return;
    if (type === "currency" || type === "temp") refreshOverview();
    if (type === "currency") {
        if (hotelModal.classList.contains("open")) renderHotelPage();
        if (hotelSearchModal.classList.contains("open")) renderHotelSearchResults();
        const budget = document.querySelector("#filter-budget");
        if (budget) document.querySelector("#filter-budget-val").textContent = `Up to ${money(budget.value)}/night`;
    }
});

//Load whatever planning.html handed off
window.addEventListener("DOMContentLoaded", () => {
    const raw = sessionStorage.getItem(ITINERARY_KEY);
    if (!raw) {
        renderEmptyState();
        return;
    }
    try {
        const { itinerary, tripData } = JSON.parse(raw);
        renderItinerary(itinerary, tripData);
    } catch {
        renderEmptyState();
    }
});
//===================== Upgrade 16: save the trip to the account (Google Sheet) =====================
//Needs a signed-in account. Each account keeps at most 3 saved trips (enforced by the server).
const saveTripBtn = document.querySelector("#save-trip-btn");
let cloudSaving = false, cloudTimer = 0, savePhase = "", slowTimer = 0; //savePhase: "" | "saving" | "removing" (set by a tap, never by the silent background sync)
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

//Button states: Save trip -> Saving... -> Saved -> (tap again) Removing... -> Save trip
const refreshSaveBtn = (slow = false) => {
    if (!saveTripBtn) return;
    const A = window.RaouteAuth, saved = !!(currentTripData && currentTripData.savedId && A && A.user());
    const busy = !!savePhase, icon = saveTripBtn.querySelector("i"), label = saveTripBtn.querySelector("span");
    saveTripBtn.classList.toggle("saved", saved && !busy);
    saveTripBtn.classList.toggle("busy", busy);
    saveTripBtn.disabled = busy;
    saveTripBtn.setAttribute("aria-busy", busy ? "true" : "false");
    saveTripBtn.setAttribute("aria-pressed", saved ? "true" : "false");
    if (busy) {
        icon.className = "fa-solid fa-circle-notch fa-spin";
        label.textContent = savePhase === "saving" ? (slow ? "Still saving..." : "Saving...") : (slow ? "Still removing..." : "Removing...");
        saveTripBtn.title = "Working on it. This can take a few seconds.";
    } else {
        icon.className = saved ? "fa-solid fa-bookmark" : "fa-regular fa-bookmark";
        label.textContent = saved ? "Saved" : "Save trip";
        saveTripBtn.title = saved ? "Saved to your account. Tap again to remove it from your saved trips." : "Save this trip to your account";
    }
};
const beginBusy = (phase) => { savePhase = phase; refreshSaveBtn(); clearTimeout(slowTimer); slowTimer = setTimeout(() => refreshSaveBtn(true), 6000); };
const endBusy = () => { savePhase = ""; clearTimeout(slowTimer); refreshSaveBtn(); };
const popSaveBtn = () => { saveTripBtn.classList.remove("pop"); void saveTripBtn.offsetWidth; saveTripBtn.classList.add("pop"); }; //a short "like" bounce

//A small toast with one action (used for "Undo")
const actionToast = (message, actionLabel, onAction) => {
    document.querySelector(".sv-toast")?.remove();
    const el = document.createElement("div");
    el.className = "sv-toast"; el.setAttribute("role", "status");
    el.innerHTML = `<span>${escapeHtml(message)}</span><button type="button">${escapeHtml(actionLabel)}</button>`;
    const close = () => { el.classList.remove("show"); setTimeout(() => el.remove(), 250); };
    el.querySelector("button").addEventListener("click", () => { close(); onAction(); });
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add("show"));
    setTimeout(close, 7000);
};

const writeSessionOnly = () => sessionStorage.setItem(ITINERARY_KEY, JSON.stringify({ itinerary: currentItinerary, tripData: currentTripData }));

const saveTripToAccount = async ({ silent = false } = {}) => {
    const A = window.RaouteAuth;
    if (!A || !currentItinerary) return;
    if (silent && !(currentTripData && currentTripData.savedId)) return; //background sync only follows a trip that is saved right now
    if (!A.backend()) { A.toast("Cloud saving isn't set up yet. See the setup guide."); return; }
    if (!A.user()) { const u = await A.openAuth("in"); if (!u) return; }
    if (cloudSaving || (!silent && savePhase)) return;
    cloudSaving = true;
    if (!silent) beginBusy("saving"); //the button reacts at once, before the server answers
    try {
        const send = (tripId) => A.saveTrip({ tripId, itinerary: currentItinerary, tripData: currentTripData });
        let res;
        try { res = await send(currentTripData.savedId || undefined); }
        catch (e) { if (e.code === "NOT_FOUND" && currentTripData.savedId) { delete currentTripData.savedId; res = await send(undefined); } else throw e; } //saved by another account: save as a new trip
        currentTripData.savedId = res.tripId;
        writeSessionOnly();
        if (!silent) { endBusy(); popSaveBtn(); A.toast(`Trip saved (${res.tripCount}/${res.limit})`); }
        else refreshSaveBtn();
    } catch (e) {
        if (!silent) endBusy();
        if (e.code === "TRIP_LIMIT") {
            const go = await A.dialog({ icon: "fa-folder-open", title: "Your saved trips are full", body: `Each account can keep ${A.limits().trips} itineraries. Delete one in My Trips to save this one.`, primary: "Open My Trips", secondary: "Not now" });
            if (go) window.location.href = "account.html#trips";
        } else if (e.code === "AUTH") { if (!silent) A.toast("Please sign in to save your trip."); }
        else if (!silent) A.toast(e.code === "net" ? "Couldn't reach the server. Try again in a moment." : `Couldn't save: ${e.message}`);
    } finally { cloudSaving = false; }
};

//Tap "Saved" again: the trip leaves your saved trips (this page keeps showing it, and you can undo)
const removeTripFromAccount = async () => {
    const A = window.RaouteAuth, id = currentTripData && currentTripData.savedId;
    if (!A || !id || savePhase) return;
    clearTimeout(cloudTimer); //a pending background sync must not save it again
    beginBusy("removing");
    try {
        for (let waited = 0; cloudSaving && waited < 10000; waited += 150) await sleep(150); //let a sync that is already in flight finish
        try { await A.deleteTrip(id); }
        catch (e) { if (e.code !== "NOT_FOUND") throw e; } //already gone on the server: same result
        delete currentTripData.savedId;
        writeSessionOnly();
        endBusy();
        actionToast("Removed from your saved trips", "Undo", () => saveTripToAccount());
    } catch (e) {
        endBusy();
        A.toast(e.code === "net" ? "Couldn't reach the server. The trip is still saved." : `Couldn't remove it: ${e.message}`);
    }
};

//After edits (change / delete / add a place, new hotel or flight...), keep the saved copy up to date
const scheduleCloudSync = () => { clearTimeout(cloudTimer); cloudTimer = setTimeout(() => saveTripToAccount({ silent: true }), 2500); };
saveTripBtn?.addEventListener("click", () => {
    if (savePhase) return;
    const A = window.RaouteAuth, saved = !!(currentTripData && currentTripData.savedId && A && A.user());
    if (saved) removeTripFromAccount(); else saveTripToAccount();
});
document.addEventListener("raoute:auth", refreshSaveBtn);
window.addEventListener("DOMContentLoaded", () => setTimeout(refreshSaveBtn, 0));