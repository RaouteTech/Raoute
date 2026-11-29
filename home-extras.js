//===== Trip finder: tab + pill filtering =====
document.querySelectorAll(".finder-tab").forEach(tab => {
    tab.addEventListener("click", () => {
        document.querySelectorAll(".finder-tab").forEach(t => t.classList.remove("active"));
        tab.classList.add("active");
        document.querySelectorAll(".finder-pane").forEach(pane => {
            pane.classList.toggle("active", pane.dataset.pane === tab.dataset.tab);
        });
    });
});

document.querySelectorAll(".finder-pane").forEach(pane => {
    const pills = pane.querySelectorAll(".finder-pill");
    const cards = pane.querySelectorAll(".finder-card");
    const applyFilter = (filter) => {
        cards.forEach(card => {
            const tags = (card.dataset.filter || "").split(" ");
            card.classList.toggle("hidden", !tags.includes(filter));
        });
    };
    pills.forEach(pill => {
        pill.addEventListener("click", () => {
            pills.forEach(p => p.classList.remove("active"));
            pill.classList.add("active");
            applyFilter(pill.dataset.filter);
        });
    });
    //Apply whichever pill starts active
    const initialPill = pane.querySelector(".finder-pill.active");
    if (initialPill) applyFilter(initialPill.dataset.filter);
});

//===== Top-nav "Destinations" / "Occasions": smooth glide (no page reload), the right tab, and a highlighted menu item =====
(() => {
    const finder = document.querySelector("#trip-finder");
    if (!finder) return;
    const links = {
        destinations: document.querySelector('.topnav-links a[href*="tab=destinations"]'),
        occasions: document.querySelector('.topnav-links a[href*="tab=occasions"]')
    };
    const activeTab = () => (document.querySelector(".finder-tab.active") || {}).dataset?.tab || "destinations";
    let inView = false;
    //The menu item lights up (like "Food Tour" does) while this section is on screen, for whichever tab is open
    const mark = () => Object.entries(links).forEach(([name, a]) => a && a.classList.toggle("active", inView && activeTab() === name));
    const go = (name) => {
        document.querySelector(`.finder-tab[data-tab="${name}"]`)?.click(); //the tab buttons are wired above, so this really switches the tab
        const calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
        finder.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
        inView = true; mark();
    };
    Object.entries(links).forEach(([name, a]) => a && a.addEventListener("click", (e) => { e.preventDefault(); go(name); }));
    document.querySelectorAll(".finder-tab").forEach(t => t.addEventListener("click", mark));
    if ("IntersectionObserver" in window) {
        new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; mark(); }, { rootMargin: "-20% 0px -55% 0px" }).observe(finder);
    }
    //Arriving from another page (?tab=...): the home page fades in at the top, then glides down to the right tab
    const wanted = new URLSearchParams(window.location.search).get("tab");
    if (wanted && links[wanted]) {
        history.replaceState(null, "", window.location.pathname); //so a refresh doesn't repeat the glide
        setTimeout(() => go(wanted), 900);
    }
})();

//===== Scroll-to-top button (the scrollable region is .container, not the window) =====
const scrollContainer = document.querySelector(".container");
const scrollTopBtn = document.querySelector("#scroll-top-btn");
if (scrollContainer && scrollTopBtn) {
    scrollContainer.addEventListener("scroll", () => {
        scrollTopBtn.classList.toggle("visible", scrollContainer.scrollTop > 400);
    });
    scrollTopBtn.addEventListener("click", () => {
        scrollContainer.scrollTo({ top: 0, behavior: "smooth" });
    });
}

//===== Search box: the placeholder types out the suggestion cards one by one, slowly =====
(() => {
    const input = document.querySelector(".prompt-input");
    if (!input || !document.querySelector(".suggestions-item")) return;
    const TYPE_MS = 48, DELETE_MS = 22, HOLD_MS = 2400, GAP_MS = 350;
    const reduceMotion = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    //Read the cards each time, so the text follows the page language and any card edits
    const tips = () => [...document.querySelectorAll(".suggestions-item .text")].map(p => p.textContent.trim()).filter(Boolean);
    const busy = () => document.activeElement === input || input.value !== "";
    let idx = 0;
    //Never set an empty placeholder: the send button relies on :placeholder-shown
    const show = (text, n) => { input.placeholder = text.slice(0, Math.max(1, n)); };

    const run = (phase, pos) => {
        const list = tips();
        if (!list.length) return setTimeout(() => run("type", 0), 1000);
        const text = list[idx % list.length];
        if (busy()) { //while the visitor types or focuses the box, keep one full suggestion visible
            show(text, text.length);
            return setTimeout(() => run("type", 0), 500);
        }
        if (reduceMotion) { show(text, text.length); idx++; return setTimeout(() => run("type", 0), 3500); }
        if (phase === "type") {
            show(text, pos);
            if (pos >= text.length) return setTimeout(() => run("delete", text.length), HOLD_MS);
            return setTimeout(() => run("type", pos + 1), TYPE_MS);
        }
        show(text, pos); //delete
        if (pos <= 1) { idx++; return setTimeout(() => run("type", 1), GAP_MS); }
        return setTimeout(() => run("delete", pos - 1), DELETE_MS);
    };
    run("type", 1);
})();

//===== Recommended cards: endless marquee (US row drifts right, Vietnam row drifts left) =====
//Each row is duplicated behind itself, so when the last card has passed, the first one follows right behind it:
//one seamless loop. It pauses while you hover / touch / scroll the row, and when it's off screen.
(() => {
    const lists = [...document.querySelectorAll("ul.recommended")];
    if (!lists.length) return;
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const SPEED = 26; //pixels per second (lower = slower)
    //Row 1 ("Itinerary Adapts to You", USA) moves left, row 2 ("Explore Vietnam") moves right
    const DIRECTIONS = [-1, +1]; //+1: cards travel to the right, -1: to the left

    //The cloned cards must exist BEFORE script.js runs, because script.js attaches the click handlers
    //(this file is loaded first), so a clone opens the planner exactly like the original does.
    const rows = lists.map((ul, i) => {
        const originals = [...ul.querySelectorAll(":scope > .recommended-items")];
        if (originals.length < 2) return null;
        const addSet = () => originals.forEach(li => {
            const clone = li.cloneNode(true);
            clone.classList.add("is-clone");
            clone.setAttribute("aria-hidden", "true");
            ul.appendChild(clone);
        });
        addSet();
        return { ul, originals, addSet, dir: DIRECTIONS[i % DIRECTIONS.length], setW: 0, pos: 0, hover: false, userUntil: 0, visible: true };
    }).filter(Boolean);

    const measure = (row) => {
        const first = row.originals[0], clone = row.ul.querySelector(":scope > .is-clone");
        const w = clone.offsetLeft - first.offsetLeft; //width of one full set of cards, gaps included
        if (w <= 0) return false;
        row.setW = w;
        //Make sure there is always enough content on both sides, even on very wide screens
        const need = Math.ceil(Math.max(window.screen.width || 0, window.innerWidth) / w) + 1;
        let sets = row.ul.querySelectorAll(":scope > .is-clone").length / row.originals.length;
        while (sets < need) { row.addSet(); sets++; }
        return true;
    };

    const wrap = (row, pos) => {
        if (pos >= row.setW) return pos - row.setW;
        if (pos <= 0) return pos + row.setW;
        return pos;
    };

    let last = 0, running = false;
    const frame = (now) => {
        const dt = Math.min((now - last) / 1000, 0.1); last = now;
        rows.forEach(row => {
            if (!row.setW) return;
            if (row.hover || now < row.userUntil || !row.visible) { row.pos = wrap(row, row.ul.scrollLeft || row.pos); return; }
            //cards move right  = scrollLeft decreases; cards move left = scrollLeft increases
            row.pos = wrap(row, row.pos - row.dir * SPEED * dt);
            row.ul.scrollLeft = row.pos;
        });
        requestAnimationFrame(frame);
    };

    const start = () => {
        if (running) return;
        running = true;
        rows.forEach(row => {
            if (!measure(row)) return;
            row.pos = row.dir > 0 ? row.setW : 0; //moving right needs room on the left to start with
            row.ul.scrollLeft = row.pos;
            const touch = () => { row.userUntil = performance.now() + 2500; };
            row.ul.addEventListener("mouseenter", () => { row.hover = true; });
            row.ul.addEventListener("mouseleave", () => { row.hover = false; row.pos = row.ul.scrollLeft; });
            ["touchstart", "wheel", "pointerdown", "focusin"].forEach(ev => row.ul.addEventListener(ev, touch, { passive: true }));
            if ("IntersectionObserver" in window) new IntersectionObserver(([e]) => { row.visible = e.isIntersecting; }, { threshold: 0.05 }).observe(row.ul);
        });
        let resizeTimer = 0;
        window.addEventListener("resize", () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => rows.forEach(measure), 250); });
        requestAnimationFrame((t) => { last = t; frame(t); });
    };
    //Wait for layout (styles + card sizes) before measuring one set of cards
    if (document.readyState === "complete") start(); else window.addEventListener("load", start);
})();