/* Raoute – Upgrade 16: Account settings page.
   Currency / Language / Temperature reuse the pickers in settings.js (data-open-currency, data-open-language, data-toggle-temp).
   Feedback opens the Contact assistant (contact.html?chat=1). User ID is display-only. */
(() => {
    "use strict";
    const $ = (s) => document.querySelector(s);
    const lang = () => { try { return (window.RaouteSettings && RaouteSettings.state.lang) || "en"; } catch { return "en"; } };

    const T = {
        en: { title: "Account settings", anon: "Anonymous", login: "Log in", logout: "Sign out", currency: "Currency", language: "Language", temperature: "Temperature",
              feedback: "Feedback", feedbackSub: "Help make Raoute better", contact: "Contact us", contactSub: "Chat with us or get in touch",
              privacy: "Privacy policy", privacySub: "How we handle your data", uid: "User ID", celsius: "Celsius (°C)", fahrenheit: "Fahrenheit (°F)" },
        vi: { title: "Cài đặt tài khoản", anon: "Ẩn danh", login: "Đăng nhập", logout: "Đăng xuất", currency: "Tiền tệ", language: "Ngôn ngữ", temperature: "Nhiệt độ",
              feedback: "Góp ý", feedbackSub: "Giúp Raoute tốt hơn", contact: "Liên hệ", contactSub: "Trò chuyện hoặc liên hệ với chúng tôi",
              privacy: "Chính sách quyền riêng tư", privacySub: "Cách chúng tôi xử lý dữ liệu của bạn", uid: "Mã người dùng", celsius: "Độ C (°C)", fahrenheit: "Độ F (°F)" },
        es: { title: "Ajustes de la cuenta", anon: "Anónimo", login: "Iniciar sesión", logout: "Cerrar sesión", currency: "Moneda", language: "Idioma", temperature: "Temperatura",
              feedback: "Comentarios", feedbackSub: "Ayúdanos a mejorar Raoute", contact: "Contacto", contactSub: "Chatea con nosotros o escríbenos",
              privacy: "Política de privacidad", privacySub: "Cómo tratamos tus datos", uid: "ID de usuario", celsius: "Celsius (°C)", fahrenheit: "Fahrenheit (°F)" }
    };
    const t = (k) => (T[lang()] || T.en)[k] || T.en[k] || k;

    //User ID: the cloud account id when signed in to the backend, otherwise a random ID kept in this browser
    const UID_KEY = "raoute_uid_v1";
    const localId = () => {
        try {
            let id = localStorage.getItem(UID_KEY);
            if (!id) {
                const bytes = crypto.getRandomValues(new Uint8Array(12));
                id = Array.from(bytes, b => "abcdefghijklmnopqrstuvwxyz0123456789"[b % 36]).join("");
                localStorage.setItem(UID_KEY, id);
            }
            return id;
        } catch { return "—"; }
    };
    const currentUser = () => { try { return window.RaouteAuth ? RaouteAuth.user() : null; } catch { return null; } };

    const renderUser = () => {
        const u = currentUser();
        const avatar = $("#set-avatar"), name = $("#set-name"), email = $("#set-email"), btn = $("#set-auth-btn");
        if (u) {
            avatar.textContent = "";
            if (u.picture) { const img = document.createElement("img"); img.src = u.picture; img.alt = ""; img.referrerPolicy = "no-referrer"; avatar.appendChild(img); }
            else avatar.textContent = (u.name || u.email || "?").trim().charAt(0);
            name.textContent = u.name || u.email; email.textContent = u.name ? u.email : "";
            btn.querySelector("i").className = "fa-solid fa-right-from-bracket"; btn.querySelector("span").textContent = t("logout");
        } else {
            avatar.innerHTML = '<i class="fa-regular fa-user"></i>';
            name.textContent = t("anon"); email.textContent = "";
            btn.querySelector("i").className = "fa-solid fa-right-to-bracket"; btn.querySelector("span").textContent = t("login");
        }
        $("#val-uid").textContent = (u && u.id) || localId();
    };

    const renderPrefs = () => {
        document.querySelectorAll("[data-t]").forEach(el => { el.textContent = t(el.dataset.t); });
        const st = window.RaouteSettings ? RaouteSettings.state : { currency: "USD", lang: "en", temp: "C" };
        const cur = window.RaouteSettings ? RaouteSettings.CURRENCIES[st.currency] : null;
        const lg = window.RaouteSettings ? RaouteSettings.LANGS[st.lang] : null;
        $("#val-currency").textContent = cur ? `${cur.name} (${st.currency})` : st.currency;
        $("#val-language").textContent = lg ? lg.name : st.lang;
        $("#val-temp").textContent = st.temp === "F" ? t("fahrenheit") : t("celsius");
        document.title = "Raoute — " + t("title");
        renderUser();
    };

    $("#set-auth-btn").addEventListener("click", () => {
        if (!window.RaouteAuth) return;
        if (currentUser()) RaouteAuth.signOut(); else RaouteAuth.openAuth("in");
    });
    document.addEventListener("raoute:settings-changed", renderPrefs);
    document.addEventListener("raoute:auth", renderUser);
    renderPrefs();
})();