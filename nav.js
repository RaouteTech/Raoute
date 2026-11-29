//Theme: LIGHT by default on every page. Dark only after the visitor chooses it (saved as "dark_mode").
(() => {
    try { document.body.classList.toggle("light-theme", localStorage.getItem("themeColor") !== "dark_mode"); } catch { document.body.classList.add("light-theme"); }
})();
(() => {
    const avatarBtn = document.querySelector("#account-avatar-btn");
    const dropdown = document.querySelector("#account-dropdown");
    const backdrop = document.querySelector("#account-dropdown-backdrop");
    if (!avatarBtn || !dropdown) return;

    const openDropdown = () => {
        dropdown.classList.add("open");
        backdrop?.classList.add("open");
        avatarBtn.setAttribute("aria-expanded", "true");
    };
    const closeDropdown = () => {
        dropdown.classList.remove("open");
        backdrop?.classList.remove("open");
        avatarBtn.setAttribute("aria-expanded", "false");
    };

    avatarBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        dropdown.classList.contains("open") ? closeDropdown() : openDropdown();
    });
    backdrop?.addEventListener("click", closeDropdown);
    document.addEventListener("click", (e) => {
        if (dropdown.classList.contains("open") && !dropdown.contains(e.target) && e.target !== avatarBtn) closeDropdown();
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeDropdown(); });

    //Theme toggle row inside the dropdown — kept in sync with any page-level sun/moon icon
    const dropdownThemeBtn = document.querySelector("#dropdown-theme-toggle");
    const syncThemeLabel = () => {
        if (!dropdownThemeBtn) return;
        const isLight = document.body.classList.contains("light-theme");
        dropdownThemeBtn.querySelector("i").className = `fa-solid ${isLight ? "fa-sun" : "fa-moon"}`;
        dropdownThemeBtn.querySelector("span").textContent = isLight ? "Light mode" : "Dark mode";
    };
    dropdownThemeBtn?.addEventListener("click", () => {
        const isLight = document.body.classList.toggle("light-theme");
        localStorage.setItem("themeColor", isLight ? "light_mode" : "dark_mode");
        const pageToggle = document.querySelector("#theme-toggle-btn");
        if (pageToggle) pageToggle.classList.replace(isLight ? "fa-moon" : "fa-sun", isLight ? "fa-sun" : "fa-moon");
        syncThemeLabel();
    });
    syncThemeLabel();

    //Placeholder items — no backend yet, so clicking just does nothing (visually marked "Soon")
    document.querySelectorAll("[data-soon]").forEach(item => {
        item.addEventListener("click", (e) => e.preventDefault());
    });
})();