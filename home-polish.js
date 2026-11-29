/* home-polish.js — Raoute home page, redesign pass 1.
   1) Moves the existing prompt bar (same nodes, so script.js and home-extras.js keep working) into the hero.
   2) Docks it to the bottom edge once the hero has scrolled away, so you can always start a chat.
   3) Makes the three hero photos open the planner, using the same hand-off key as script.js. */
(() => {
    "use strict";
    const slot = document.getElementById("hp-prompt-slot");
    const bar = document.querySelector(".prompt-container");
    if (slot && bar) {
        slot.appendChild(bar);
        bar.classList.add("hp-moved");
        let slotHeight = 0;
        const measure = () => {
            if (!bar.classList.contains("hp-docked")) slotHeight = bar.offsetHeight;
            slot.style.minHeight = slotHeight + "px"; //keeps the hero from jumping when the bar docks
        };
        measure();
        window.addEventListener("resize", measure);
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
        if ("IntersectionObserver" in window) {
            new IntersectionObserver(([entry]) => bar.classList.toggle("hp-docked", !entry.isIntersecting), { threshold: 0 }).observe(slot);
        }
    }

    const HANDOFF_KEY = "raoute_initial_query"; //same key script.js writes and planning.js reads
    document.querySelectorAll(".hp-tile").forEach(tile => {
        const img = tile.querySelector("img");
        if (img) img.addEventListener("error", () => img.remove()); //a missing photo leaves the colour block, not a broken icon
        tile.addEventListener("click", () => {
            try { sessionStorage.setItem(HANDOFF_KEY, JSON.stringify({ query: tile.dataset.query || "", destination: tile.dataset.destination || "", file: {} })); } catch { /* storage blocked */ }
            window.location.href = "planning.html";
        });
    });
})();