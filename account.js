/* Raoute – Upgrade 17: My account.
   One page, read top to bottom: who you are, saved trips, what Raoute knows about you, how complete the profile is,
   "About you" cards (tap one, answer in a few words), instructions for Raoute's AI, usage and data.
   Everything is read from / written to the Google Sheet through RaouteAuth (auth.js, cloud mode). */
(() => {
    "use strict";
    const $ = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => [...r.querySelectorAll(s)];
    const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const A = () => window.RaouteAuth;
    const AIP = () => window.RaouteAIPrompt;
    const lang = () => { try { return (window.RaouteSettings && RaouteSettings.state.lang) || "en"; } catch { return "en"; } };
    const ITINERARY_KEY = "raoute_itinerary";

    /* ------------------------------------------------------------------ texts: [English, Vietnamese, Spanish] */
    const S = {
        signin: ["Sign in / Create account", "Đăng nhập / Tạo tài khoản", "Iniciar sesión / Crear cuenta"],
        signout: ["Sign out", "Đăng xuất", "Cerrar sesión"],
        guestTitle: ["Sign in to see your account", "Đăng nhập để xem tài khoản", "Inicia sesión para ver tu cuenta"],
        guestText: ["Save up to 3 itineraries, keep your travel preferences, and let Raoute's AI plan around you.", "Lưu tối đa 3 lịch trình, giữ lại sở thích du lịch và để AI của Raoute lên kế hoạch riêng cho bạn.", "Guarda hasta 3 itinerarios, conserva tus preferencias y deja que la IA de Raoute planifique a tu medida."],
        noCloudTitle: ["Cloud storage isn't set up yet", "Chưa thiết lập lưu trữ đám mây", "El almacenamiento en la nube aún no está configurado"],
        noCloudText: ["Saved trips and profiles need the Google Sheet backend. The site owner can follow the setup guide and add RAOUTE_BACKEND_URL to config.js.", "Lịch trình và hồ sơ đã lưu cần backend Google Sheet. Chủ trang có thể làm theo hướng dẫn và thêm RAOUTE_BACKEND_URL vào config.js.", "Los viajes y perfiles guardados necesitan el backend de Google Sheets. El dueño del sitio puede añadir RAOUTE_BACKEND_URL en config.js."],
        changePhoto: ["Change photo", "Đổi ảnh", "Cambiar foto"], removePhoto: ["Remove photo", "Gỡ ảnh", "Quitar foto"], photoRemoved: ["Profile photo removed", "Đã gỡ ảnh đại diện", "Foto de perfil eliminada"],
        editName: ["Edit name", "Sửa tên", "Editar nombre"], addBio: ["Add a few words about you", "Thêm vài dòng về bạn", "Añade unas palabras sobre ti"],
        statTrips: ["saved trips", "chuyến đã lưu", "viajes guardados"], statToday: ["built today", "đã tạo hôm nay", "creados hoy"], statPrefs: ["preferences", "sở thích", "preferencias"], statDays: ["days on Raoute", "ngày dùng Raoute", "días en Raoute"],
        tripsTitle: ["Saved trips", "Lịch trình đã lưu", "Viajes guardados"],
        tripsNote: ["Each account keeps up to 3 itineraries. Edits you make to a saved trip are kept in sync automatically.", "Mỗi tài khoản lưu tối đa 3 lịch trình. Chỉnh sửa trên lịch trình đã lưu được đồng bộ tự động.", "Cada cuenta guarda hasta 3 itinerarios. Los cambios en un viaje guardado se sincronizan solos."],
        loading: ["Loading your trips...", "Đang tải các chuyến đi của bạn...", "Cargando tus viajes..."], open: ["Open", "Mở", "Abrir"], opening: ["Opening...", "Đang mở...", "Abriendo..."], del: ["Delete", "Xóa", "Borrar"],
        days: ["{n} days", "{n} ngày", "{n} días"], day: ["1 day", "1 ngày", "1 día"], updated: ["Updated {d}", "Cập nhật {d}", "Actualizado {d}"],
        emptySlot: ["Free slot · plan a new trip", "Còn trống · lên kế hoạch chuyến mới", "Espacio libre · planifica un viaje nuevo"], loadErr: ["Couldn't load your trips. Please try again.", "Không tải được các chuyến đi. Vui lòng thử lại.", "No se pudieron cargar tus viajes. Inténtalo de nuevo."],
        delTripTitle: ["Delete this trip?", "Xóa chuyến đi này?", "¿Borrar este viaje?"], delTripBody: ["“{t}” will be removed from your account. This can't be undone.", "“{t}” sẽ bị xóa khỏi tài khoản của bạn. Không thể hoàn tác.", "«{t}» se eliminará de tu cuenta. No se puede deshacer."], cancel: ["Cancel", "Hủy", "Cancelar"],
        knowTitle: ["What Raoute knows about you", "Raoute biết gì về bạn", "Lo que Raoute sabe de ti"], knowSub: ["What Raoute's AI reads when it plans a trip for you.", "Những gì AI của Raoute đọc khi lên kế hoạch cho bạn.", "Lo que la IA de Raoute lee al planificar tu viaje."],
        seeAll: ["See everything", "Xem tất cả", "Ver todo"], hideAll: ["Hide details", "Ẩn chi tiết", "Ocultar detalles"], knowEmpty: ["Nothing yet. Answer a few cards below and Raoute will plan around you.", "Chưa có gì. Hãy trả lời vài thẻ bên dưới để Raoute lên kế hoạch riêng cho bạn.", "Todavía nada. Responde algunas tarjetas y Raoute planificará a tu medida."],
        learned: ["Learned from your chats", "Học từ các cuộc trò chuyện", "Aprendido de tus chats"], instrOn: ["Your instructions", "Hướng dẫn của bạn", "Tus instrucciones"],
        compTitle: ["Profile completeness", "Mức hoàn thiện hồ sơ", "Perfil completado"], compNext: ["Next: {x}", "Tiếp theo: {x}", "Siguiente: {x}"], compDone: ["All set. Raoute has what it needs to plan around you.", "Xong rồi. Raoute đã có đủ thông tin để lên kế hoạch riêng cho bạn.", "Todo listo. Raoute tiene lo necesario para planificar a tu medida."],
        aboutTitle: ["About you", "Về bạn", "Sobre ti"], aboutSub: ["The more you share, the sharper Raoute's plans get.", "Bạn chia sẻ càng nhiều, kế hoạch của Raoute càng sát ý bạn.", "Cuanto más compartas, más afinados serán los planes de Raoute."],
        cardsTitle: ["Tell us about you", "Hãy cho chúng tôi biết về bạn", "Cuéntanos sobre ti"], cardsSub: ["Tap a card and answer in a few words. Skip anything; each one just makes your plans sharper.", "Chạm vào một thẻ và trả lời vài từ. Bỏ qua cũng được; mỗi câu trả lời giúp kế hoạch sát ý bạn hơn.", "Toca una tarjeta y responde en pocas palabras. Puedes saltarte lo que quieras."],
        fHome: ["Hometown", "Quê nhà", "Ciudad de origen"], fWith: ["I usually travel with", "Tôi thường đi cùng", "Suelo viajar con"], fInterests: ["I'm into", "Tôi thích", "Me interesa"], fPace: ["My travel pace", "Nhịp độ chuyến đi", "Mi ritmo de viaje"], fBudget: ["My budget style", "Ngân sách của tôi", "Mi presupuesto"],
        fDiet: ["Food & dietary needs", "Ăn uống & chế độ ăn", "Comida y dieta"], fBirth: ["Year I was born", "Năm sinh", "Año de nacimiento"], fGender: ["Gender", "Giới tính", "Género"], fPhone: ["Phone", "Số điện thoại", "Teléfono"], fBio: ["About me", "Về tôi", "Sobre mí"], fNews: ["Email updates", "Email cập nhật", "Novedades por correo"], fName: ["Name", "Tên", "Nombre"], fAI: ["Instructions for the AI", "Hướng dẫn cho AI", "Instrucciones para la IA"],
        mName: ["What should we call you?", "Chúng tôi nên gọi bạn là gì?", "¿Cómo te llamamos?"], mHome: ["Where is home?", "Nhà bạn ở đâu?", "¿Dónde está tu hogar?"], mWith: ["Who do you usually travel with?", "Bạn thường đi cùng ai?", "¿Con quién sueles viajar?"], mInterests: ["What do you enjoy on a trip?", "Bạn thích gì khi đi du lịch?", "¿Qué disfrutas en un viaje?"], mPace: ["What pace suits you?", "Nhịp độ nào hợp với bạn?", "¿Qué ritmo te va mejor?"], mBudget: ["What is your budget style?", "Bạn chi tiêu theo kiểu nào?", "¿Cuál es tu estilo de presupuesto?"],
        mDiet: ["Any food or dietary needs?", "Bạn có nhu cầu ăn uống đặc biệt không?", "¿Alguna necesidad de comida o dieta?"], mBirth: ["What year were you born?", "Bạn sinh năm nào?", "¿En qué año naciste?"], mGender: ["Gender", "Giới tính", "Género"], mPhone: ["Phone number", "Số điện thoại", "Número de teléfono"], mBio: ["A few words about you", "Vài dòng về bạn", "Unas palabras sobre ti"], mNews: ["Email updates", "Email cập nhật", "Novedades por correo"],
        pickAll: ["Pick all that apply.", "Chọn tất cả những gì phù hợp.", "Elige todo lo que aplique."], pickOne: ["Pick one.", "Chọn một.", "Elige una."], ownWords: ["Or write your own…", "Hoặc tự viết…", "O escribe lo tuyo…"], moreOwn: ["Add more, separated by commas…", "Thêm mục khác, cách nhau bằng dấu phẩy…", "Añade más, separados por comas…"],
        city: ["City", "Thành phố", "Ciudad"], country: ["Country", "Quốc gia", "País"], optional: ["Optional.", "Tùy chọn.", "Opcional."], newsText: ["Send me occasional travel tips and Raoute news by email.", "Gửi cho mình mẹo du lịch và tin tức về Raoute qua email.", "Envíame consejos de viaje y novedades de Raoute por correo."],
        save: ["Save", "Lưu", "Guardar"], saving: ["Saving...", "Đang lưu...", "Guardando..."], saved: ["Saved", "Đã lưu", "Guardado"], saveErr: ["Couldn't save. Please try again.", "Không lưu được. Vui lòng thử lại.", "No se pudo guardar. Inténtalo de nuevo."], close: ["Close", "Đóng", "Cerrar"], edit: ["Edit", "Sửa", "Editar"], clear: ["Clear", "Xóa hết", "Borrar"],
        gFemale: ["Female", "Nữ", "Mujer"], gMale: ["Male", "Nam", "Hombre"], gOther: ["Other", "Khác", "Otro"], gPrefer: ["Prefer not to say", "Không muốn nêu", "Prefiero no decirlo"], on: ["On", "Bật", "Activado"],
        aiTitle: ["Instructions for Raoute's AI", "Hướng dẫn cho AI của Raoute", "Instrucciones para la IA de Raoute"], aiSub: ["Tell Raoute how you like your trips planned. It reads this every time it builds a plan, for example “I don't fly red-eye.”", "Hãy cho Raoute biết bạn muốn kế hoạch chuyến đi như thế nào. AI đọc phần này mỗi khi lên kế hoạch, ví dụ “Tôi không đi chuyến bay đêm”.", "Cuéntale a Raoute cómo quieres tus viajes. La IA lo lee cada vez que planifica, por ejemplo «No vuelo de madrugada»."],
        aiSample: ["Sample", "Mẫu", "Ejemplo"], aiMine: ["Yours", "Của bạn", "Tuyo"], aiSampleNote: ["This sample is a starting point for everyone, and Raoute already follows it. Edit it to match how you like to travel.", "Đây là đoạn mẫu chung cho mọi người và Raoute đã làm theo. Hãy sửa lại cho đúng cách bạn thích đi.", "Este ejemplo es un punto de partida para todos y Raoute ya lo sigue. Edítalo a tu manera."], aiMineNote: ["Only you can see this. Raoute's AI reads it whenever you plan a trip while signed in.", "Chỉ mình bạn xem được. AI của Raoute đọc nó mỗi khi bạn lên kế hoạch lúc đã đăng nhập.", "Solo tú lo ves. La IA de Raoute lo lee cuando planificas con sesión iniciada."], aiEmptyBox: ["No instructions. Raoute will plan in its usual style.", "Chưa có hướng dẫn. Raoute sẽ lên kế hoạch theo cách thông thường.", "Sin instrucciones. Raoute planificará a su manera."],
        aiPlaceholder: ["For example: I don't fly red-eye. I travel with a toddler, so keep days short and include a nap break.", "Ví dụ: Tôi không đi chuyến bay đêm. Tôi đi cùng em bé nên hãy giữ ngày đi ngắn và có giờ nghỉ trưa.", "Por ejemplo: No vuelo de madrugada. Viajo con un bebé, así que días cortos y con siesta."], aiReset: ["Reset to sample", "Đặt lại về mẫu", "Volver al ejemplo"], aiSavedToast: ["Instructions saved", "Đã lưu hướng dẫn", "Instrucciones guardadas"],
        accTitle: ["Usage & data", "Sử dụng & dữ liệu", "Uso y datos"], memberSince: ["Member since", "Tham gia từ", "Miembro desde"], method: ["Sign-in method", "Cách đăng nhập", "Método de acceso"], tripsSaved: ["Trips saved", "Chuyến đi đã lưu", "Viajes guardados"], itinToday: ["Itineraries built today", "Lịch trình đã tạo hôm nay", "Itinerarios creados hoy"], resets: ["Daily limit resets in", "Giới hạn ngày làm mới sau", "El límite diario se reinicia en"], password: ["Email & password", "Email & mật khẩu", "Correo y contraseña"], google: ["Google", "Google", "Google"],
        delAccTitle: ["Delete my account", "Xóa tài khoản của tôi", "Eliminar mi cuenta"], delText: ["This permanently removes your profile, preferences and saved trips from Raoute. It can't be undone. Type your email to confirm.", "Thao tác này xóa vĩnh viễn hồ sơ, sở thích và các lịch trình đã lưu khỏi Raoute và không thể hoàn tác. Nhập email của bạn để xác nhận.", "Esto elimina de forma permanente tu perfil, preferencias y viajes guardados. No se puede deshacer. Escribe tu correo para confirmar."], delBtn: ["Delete everything", "Xóa tất cả", "Eliminar todo"], delWrong: ["That doesn't match your email.", "Email không khớp.", "No coincide con tu correo."], delDone: ["Your account was deleted.", "Tài khoản của bạn đã được xóa.", "Tu cuenta fue eliminada."],
        privacyNote: ["Your data is private. Raoute only fills empty fields from your chats and never overwrites what you write here.", "Dữ liệu của bạn là riêng tư. Raoute chỉ điền vào ô còn trống từ các cuộc trò chuyện và không bao giờ ghi đè những gì bạn viết ở đây.", "Tus datos son privados. Raoute solo rellena huecos desde tus chats y nunca sobrescribe lo que escribes aquí."]
    };
    const LI = () => ({ en: 0, vi: 1, es: 2 }[lang()] || 0);
    const t = (k, v = {}) => String((S[k] || [k])[LI()] ?? (S[k] || [k])[0]).replace(/\{(\w+)\}/g, (_, x) => (v[x] != null ? v[x] : "{" + x + "}"));

    //Stored values stay in English (that is what the planner and the old profile already use); only the labels are translated
    const OPTS = {
        interests: { en: ["Food", "Culture", "Nature", "Adventure", "Beaches", "Nightlife", "Shopping", "Wellness", "Family fun", "Photography", "History", "Road trips"],
                     vi: ["Ẩm thực", "Văn hóa", "Thiên nhiên", "Mạo hiểm", "Biển", "Cuộc sống về đêm", "Mua sắm", "Thư giãn", "Vui chơi gia đình", "Chụp ảnh", "Lịch sử", "Phượt"],
                     es: ["Gastronomía", "Cultura", "Naturaleza", "Aventura", "Playas", "Vida nocturna", "Compras", "Bienestar", "Diversión en familia", "Fotografía", "Historia", "Viajes por carretera"] },
        pace: { en: ["Relaxed", "Balanced", "Packed"], vi: ["Thong thả", "Cân bằng", "Dày đặc"], es: ["Tranquilo", "Equilibrado", "Intenso"] },
        budget: { en: ["Budget", "Mid-range", "Splurge"], vi: ["Tiết kiệm", "Tầm trung", "Thoải mái chi"], es: ["Económico", "Gama media", "Sin límites"] },
        travelsWith: { en: ["Solo", "Couple", "Family", "Friends"], vi: ["Một mình", "Cặp đôi", "Gia đình", "Bạn bè"], es: ["Solo", "En pareja", "En familia", "Con amigos"] }
    };
    const optLabel = (group, val) => { const en = OPTS[group].en, i = en.findIndex(o => o.toLowerCase() === String(val).toLowerCase()); return i >= 0 ? (OPTS[group][lang()] || en)[i] : String(val); };
    const GENDERS = [["female", "gFemale"], ["male", "gMale"], ["other", "gOther"], ["prefer_not", "gPrefer"]];

    const fmtDur = (ms) => { const m = Math.max(1, Math.ceil(ms / 60000)); const h = Math.floor(m / 60); return h ? `${h}h ${String(m % 60).padStart(2, "0")}m` : `${m}m`; };
    const fmtDate = (iso) => { try { return new Date(iso).toLocaleDateString(lang() === "vi" ? "vi-VN" : lang() === "es" ? "es-ES" : "en-US", { day: "numeric", month: "short", year: "numeric" }); } catch { return ""; } };

    /* ------------------------------------------------------------------ profile fields (the "About you" cards) */
    const FIELDS = [
        { id: "home", icon: "fa-location-dot", label: "fHome", title: "mHome" },
        { id: "travelsWith", icon: "fa-user-group", label: "fWith", title: "mWith", kind: "single", pref: true },
        { id: "interests", icon: "fa-heart", label: "fInterests", title: "mInterests", kind: "multi", pref: true },
        { id: "pace", icon: "fa-gauge-high", label: "fPace", title: "mPace", kind: "single", pref: true },
        { id: "budget", icon: "fa-wallet", label: "fBudget", title: "mBudget", kind: "single", pref: true },
        { id: "dietary", icon: "fa-utensils", label: "fDiet", title: "mDiet", kind: "text", pref: true, max: 200 },
        { id: "birthYear", icon: "fa-cake-candles", label: "fBirth", title: "mBirth", kind: "year" },
        { id: "gender", icon: "fa-venus-mars", label: "fGender", title: "mGender", kind: "gender" },
        { id: "phone", icon: "fa-phone", label: "fPhone", title: "mPhone", kind: "tel" },
        { id: "bio", icon: "fa-pen-nib", label: "fBio", title: "mBio", kind: "textarea", max: 400 },
        { id: "newsletter", icon: "fa-envelope", label: "fNews", title: "mNews", kind: "toggle" }
    ];
    const profile = () => { const a = A(); return (a && (a.profile() || a.user())) || {}; };
    const prefs = (p = profile()) => p.preferences || {};
    const valueOf = (f, p = profile()) => {
        const pr = prefs(p);
        switch (f.id) {
            case "home": return [p.homeCity, p.country].filter(Boolean).join(", ");
            case "interests": return (Array.isArray(pr.interests) ? pr.interests : []).map(v => optLabel("interests", v)).join(", ");
            case "travelsWith": case "pace": case "budget": return pr[f.id] ? optLabel(f.id, pr[f.id]) : "";
            case "dietary": return pr.dietary || "";
            case "gender": { const g = GENDERS.find(x => x[0] === p.gender); return g ? t(g[1]) : ""; }
            case "newsletter": return p.newsletter ? t("on") : "";
            default: return p[f.id] || "";
        }
    };

    /* ------------------------------------------------------------------ small modal (Layla-style dialog) */
    let lastOpener = null;
    const openModal = ({ title, hint, body, save, extraFoot }) => {
        closeModal();
        const wrap = document.createElement("div");
        wrap.className = "ac-modal"; wrap.setAttribute("role", "dialog"); wrap.setAttribute("aria-modal", "true"); wrap.setAttribute("aria-label", title);
        wrap.innerHTML = `<div class="ac-modal-card"><button type="button" class="ac-modal-x" aria-label="${esc(t("close"))}"><i class="fa-solid fa-xmark"></i></button>
            <h3>${esc(title)}</h3>${hint ? `<p class="ac-modal-hint">${esc(hint)}</p>` : ""}<div class="ac-modal-body"></div>
            <p class="ac-modal-msg" role="alert"></p>
            <div class="ac-modal-foot"><span class="ac-modal-extra"></span><button type="button" class="ac-btn ghost" data-cancel>${esc(t("cancel"))}</button><button type="button" class="ac-btn primary" data-save>${esc(t("save"))}</button></div></div>`;
        $(".ac-modal-body", wrap).appendChild(body);
        if (extraFoot) $(".ac-modal-extra", wrap).appendChild(extraFoot);
        const msg = $(".ac-modal-msg", wrap), saveBtn = $("[data-save]", wrap);
        lastOpener = document.activeElement;
        const doSave = async () => {
            saveBtn.disabled = true; saveBtn.innerHTML = `<i class="fa-solid fa-circle-notch fa-spin"></i> ${esc(t("saving"))}`; msg.textContent = "";
            try { await save(); closeModal(); }
            catch (e) { msg.textContent = (e && e.userMessage) || t("saveErr"); saveBtn.disabled = false; saveBtn.textContent = t("save"); }
        };
        saveBtn.addEventListener("click", doSave);
        $("[data-cancel]", wrap).addEventListener("click", closeModal);
        $(".ac-modal-x", wrap).addEventListener("click", closeModal);
        wrap.addEventListener("mousedown", (e) => { if (e.target === wrap) closeModal(); });
        wrap.addEventListener("keydown", (e) => {
            if (e.key === "Escape") closeModal();
            if (e.key === "Enter" && e.target.tagName === "INPUT") { e.preventDefault(); doSave(); }
            if (e.key === "Tab") { const f = $$("button, input, textarea, select", wrap).filter(x => !x.disabled); if (!f.length) return; const first = f[0], last = f[f.length - 1]; if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); } }
        });
        document.body.appendChild(wrap); document.body.classList.add("ac-modal-open");
        requestAnimationFrame(() => { wrap.classList.add("show"); const first = $("input, textarea, .ac-pick", wrap); if (first) first.focus(); });
    };
    const closeModal = () => {
        const w = $(".ac-modal"); if (!w) return;
        w.remove(); document.body.classList.remove("ac-modal-open");
        if (lastOpener && lastOpener.focus) { try { lastOpener.focus(); } catch { /* gone */ } }
    };

    const chipBox = (group, selected, multi) => {
        const box = document.createElement("div"); box.className = "ac-picks";
        const draw = () => {
            box.innerHTML = OPTS[group].en.map((val, i) => `<button type="button" class="ac-pick${selected.some(s => s.toLowerCase() === val.toLowerCase()) ? " on" : ""}" aria-pressed="${selected.some(s => s.toLowerCase() === val.toLowerCase())}" data-val="${esc(val)}">${esc((OPTS[group][lang()] || OPTS[group].en)[i])}</button>`).join("");
        };
        box.addEventListener("click", (e) => {
            const b = e.target.closest(".ac-pick"); if (!b) return;
            const v = b.dataset.val, i = selected.findIndex(s => s.toLowerCase() === v.toLowerCase());
            if (multi) { if (i >= 0) selected.splice(i, 1); else if (selected.length < 14) selected.push(v); }
            else { const was = i >= 0; selected.length = 0; if (!was) selected.push(v); }
            draw();
        });
        draw(); return box;
    };
    const el = (html) => { const d = document.createElement("div"); d.innerHTML = html; return d; };

    //A patch that changes one preference and keeps the others (empty values are removed)
    const prefPatch = (key, value) => {
        const next = { ...prefs() };
        if (value === "" || value == null || (Array.isArray(value) && !value.length)) delete next[key]; else next[key] = value;
        return { preferences: next };
    };
    const update = async (patch) => { await A().updateProfile(patch); };

    const editField = (f, opener) => {
        const p = profile(), pr = prefs(p);
        if (f.id === "newsletter") {
            const body = el(`<label class="ac-switch"><input type="checkbox" ${p.newsletter ? "checked" : ""}><span class="ac-switch-ui"></span><span>${esc(t("newsText"))}</span></label>`);
            return openModal({ title: t(f.title), body, save: () => update({ newsletter: $("input", body).checked }) });
        }
        if (f.kind === "single" || f.kind === "multi") {
            const multi = f.kind === "multi";
            const cur = multi ? (Array.isArray(pr[f.id]) ? pr[f.id].slice() : []) : (pr[f.id] ? [pr[f.id]] : []);
            const known = OPTS[f.id].en.map(v => v.toLowerCase());
            const custom = cur.filter(v => !known.includes(String(v).toLowerCase()));          // a value in the person's (or the AI's) own words
            const selected = cur.filter(v => known.includes(String(v).toLowerCase()));
            const body = document.createElement("div");
            body.appendChild(chipBox(f.id, selected, multi));
            const own = el(`<input type="text" class="ac-input" maxlength="${multi ? 120 : 60}" placeholder="${esc(multi ? t("moreOwn") : t("ownWords"))}" value="${esc(custom.join(", "))}">`);
            body.appendChild(own);
            return openModal({ title: t(f.title), hint: multi ? t("pickAll") : t("pickOne"), body, save: () => {
                const typed = $("input", own).value.split(",").map(s => s.trim()).filter(Boolean);
                const value = multi ? selected.concat(typed).slice(0, 14) : (typed[0] || selected[0] || "");
                return update(prefPatch(f.id, value));
            } });
        }
        if (f.id === "home") {
            const body = el(`<div class="ac-two"><label>${esc(t("city"))}<input type="text" class="ac-input" name="homeCity" maxlength="80" value="${esc(p.homeCity || "")}" placeholder="Da Nang"></label><label>${esc(t("country"))}<input type="text" class="ac-input" name="country" maxlength="80" value="${esc(p.country || "")}" placeholder="Vietnam"></label></div>`);
            return openModal({ title: t(f.title), body, save: () => update({ homeCity: $("[name=homeCity]", body).value.trim(), country: $("[name=country]", body).value.trim() }) });
        }
        if (f.kind === "gender") {
            const selected = p.gender ? [p.gender] : [];
            const box = document.createElement("div"); box.className = "ac-picks";
            const draw = () => { box.innerHTML = GENDERS.map(([v, k]) => `<button type="button" class="ac-pick${selected[0] === v ? " on" : ""}" aria-pressed="${selected[0] === v}" data-val="${v}">${esc(t(k))}</button>`).join(""); };
            box.addEventListener("click", (e) => { const b = e.target.closest(".ac-pick"); if (!b) return; const v = b.dataset.val, was = selected[0] === v; selected.length = 0; if (!was) selected.push(v); draw(); });
            draw();
            return openModal({ title: t(f.title), hint: t("optional"), body: box, save: () => update({ gender: selected[0] || "" }) });
        }
        const isArea = f.kind === "textarea";
        const type = f.kind === "tel" ? "tel" : "text";
        const cur = f.pref ? (pr[f.id] || "") : (p[f.id] || "");
        const body = el(isArea
            ? `<textarea class="ac-input" rows="4" maxlength="${f.max}">${esc(cur)}</textarea>`
            : `<input type="${type}" class="ac-input" ${f.kind === "year" ? 'inputmode="numeric" maxlength="4" placeholder="1998"' : `maxlength="${f.max || 40}"`} value="${esc(cur)}">`);
        return openModal({ title: t(f.title), hint: f.id === "bio" || f.id === "birthYear" || f.id === "phone" ? t("optional") : "", body, save: () => {
            const v = $("input, textarea", body).value.trim();
            if (f.kind === "year" && v && !/^(19|20)\d{2}$/.test(v)) { const e = new Error("year"); e.userMessage = "1900 – " + new Date().getFullYear(); throw e; }
            return update(f.pref ? prefPatch(f.id, v) : { [f.id]: v });
        } });
    };
    const editName = () => {
        const body = el(`<input type="text" class="ac-input" maxlength="60" value="${esc(profile().name || "")}">`);
        openModal({ title: t("mName"), body, save: () => { const v = $("input", body).value.trim(); if (!v) { const e = new Error("empty"); e.userMessage = t("saveErr"); throw e; } return update({ name: v }); } });
    };
    const editAI = () => {
        const p = profile(), ai = AIP(); if (!ai) return;
        const body = document.createElement("div");
        body.innerHTML = `<textarea class="ac-input ac-ai-input" rows="9" maxlength="${ai.MAX}" placeholder="${esc(t("aiPlaceholder"))}"></textarea><p class="ac-count-line"><span data-n>0</span>/${ai.MAX}</p>`;
        const ta = $("textarea", body), n = $("[data-n]", body);
        ta.value = ai.resolve(p); n.textContent = ta.value.length;
        ta.addEventListener("input", () => { n.textContent = ta.value.length; });
        const extra = document.createElement("span");
        extra.innerHTML = `<button type="button" class="ac-link" data-reset>${esc(t("aiReset"))}</button><button type="button" class="ac-link" data-clear>${esc(t("clear"))}</button>`;
        $("[data-reset]", extra).addEventListener("click", () => { ta.value = ai.SAMPLE; n.textContent = ta.value.length; ta.focus(); });
        $("[data-clear]", extra).addEventListener("click", () => { ta.value = ""; n.textContent = "0"; ta.focus(); });
        openModal({ title: t("aiTitle"), hint: t("aiSub"), body, extraFoot: extra, save: async () => {
            const text = ta.value.trim().slice(0, ai.MAX);
            if (text === ai.SAMPLE.trim() && ai.isSample(p)) return;                       // nothing changed
            const stored = text === "" ? ai.NONE : text;
            await update(prefPatch("aiPrompt", stored));
            ai.remember(profile(), stored);
            A().toast(t("aiSavedToast"));
        } });
    };

    /* ------------------------------------------------------------------ render: the profile */
    const renderHead = () => {
        const a = A(), p = profile(), u = a.usage(), pr = prefs(p);
        $("#acc-name").textContent = p.name || "";
        $("#ac-edit-name").setAttribute("aria-label", t("editName")); $("#ac-edit-name").title = t("editName");
        $("#acc-meta").textContent = [p.email || (a.user() || {}).email, [p.homeCity, p.country].filter(Boolean).join(", ")].filter(Boolean).join("  ·  ");
        const bio = $("#acc-bio");
        bio.innerHTML = p.bio ? esc(p.bio) : `<button type="button" class="ac-link" data-open="bio">${esc(t("addBio"))}</button>`;
        bio.classList.toggle("empty", !p.bio);
        const prefCount = ["interests", "pace", "budget", "travelsWith", "dietary"].filter(k => Array.isArray(pr[k]) ? pr[k].length : pr[k]).length;
        const days = p.createdAt ? Math.max(1, Math.floor((Date.now() - new Date(p.createdAt).getTime()) / 864e5) + 1) : "—";
        $("#ac-stats").innerHTML = [[a.tripCount(), "statTrips"], [`${u.used}/${u.limit}`, "statToday"], [prefCount, "statPrefs"], [days, "statDays"]]
            .map(([n, k]) => `<li><b>${esc(n)}</b><span>${esc(t(k))}</span></li>`).join("");
        $("#ac-photo-change").innerHTML = `<i class="fa-solid fa-camera"></i> ${esc(t("changePhoto"))}`;
        $("#ac-photo-remove").innerHTML = `<i class="fa-solid fa-trash-can"></i> ${esc(t("removePhoto"))}`;
        syncPhotoButtons();
    };
    const syncPhotoButtons = () => { const b = $("#ac-photo-remove"); if (b) b.hidden = !(window.RaouteAvatar && RaouteAvatar.isCustom()); };

    let knowOpen = false;
    const renderKnow = () => {
        const p = profile(), pr = prefs(p), ai = AIP();
        const rows = FIELDS.filter(f => f.id !== "newsletter" && f.id !== "phone" && f.id !== "birthYear" && f.id !== "gender" && f.id !== "bio").map(f => [t(f.label), valueOf(f, p)]).filter(r => r[1]);
        const learned = [pr.food && [t("fDiet"), pr.food], pr.notes && [t("learned"), pr.notes]].filter(Boolean);
        const custom = ai ? ai.resolve(p) : "";
        if (custom) rows.push([t("instrOn"), custom.length > 140 ? custom.slice(0, 140) + "…" : custom]);
        const chips = rows.slice(0, 6).map(r => `<li>${esc(r[1].length > 40 ? r[1].slice(0, 40) + "…" : r[1])}</li>`).join("");
        $("#ac-know").innerHTML = `
            <div class="ac-know-top">
                <span class="ac-know-ico"><i class="fa-regular fa-lightbulb"></i></span>
                <div><h2>${esc(t("knowTitle"))}</h2><p>${esc(t("knowSub"))}</p></div>
                <button type="button" class="ac-btn ghost" id="know-toggle" aria-expanded="${knowOpen}">${esc(knowOpen ? t("hideAll") : t("seeAll"))}</button>
            </div>
            ${rows.length ? `<ul class="ac-know-chips">${chips}</ul>` : `<p class="ac-know-empty">${esc(t("knowEmpty"))}</p>`}
            <dl class="ac-know-all"${knowOpen ? "" : " hidden"}>${rows.concat(learned).map(r => `<div><dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd></div>`).join("")}</dl>`;
    };

    const renderComplete = () => {
        const p = profile(), ai = AIP();
        const checks = [["name", !!p.name, "fName"], ["home", !!valueOf(FIELDS[0], p), "fHome"], ["travelsWith", !!valueOf(FIELDS[1], p), "fWith"], ["interests", !!valueOf(FIELDS[2], p), "fInterests"], ["pace", !!valueOf(FIELDS[3], p), "fPace"], ["budget", !!valueOf(FIELDS[4], p), "fBudget"], ["dietary", !!valueOf(FIELDS[5], p), "fDiet"], ["bio", !!p.bio, "fBio"], ["ai", !!(ai && !ai.isSample(p)), "fAI"]];
        const done = checks.filter(c => c[1]).length, pct = Math.round(done / checks.length * 100);
        const segs = Array.from({ length: 5 }, (_, i) => Math.max(0, Math.min(1, pct / 20 - i)));
        const next = checks.find(c => !c[1]);
        $("#ac-complete").innerHTML = `
            <div class="ac-comp-top"><span>${esc(t("compTitle"))}: <b>${pct}%</b></span></div>
            <div class="ac-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}">${segs.map(s => `<i><u style="width:${Math.round(s * 100)}%"></u></i>`).join("")}</div>
            ${next ? `<button type="button" class="ac-next" data-open="${next[0] === "name" ? "name" : next[0]}"><i class="fa-regular fa-comment-dots"></i><span>${esc(t("compNext", { x: t(next[2]) }))}</span><i class="fa-solid fa-chevron-right"></i></button>` : `<p class="ac-next done"><i class="fa-solid fa-circle-check"></i><span>${esc(t("compDone"))}</span></p>`}`;
    };

    const renderFields = () => {
        const p = profile();
        $("#ac-fields").innerHTML = FIELDS.map(f => { const v = valueOf(f, p); return `<button type="button" class="ac-row" data-open="${f.id}"><i class="fa-solid ${f.icon} ac-row-ico"></i><span class="ac-row-main"><span class="ac-row-label${v ? " set" : ""}">${esc(t(f.label))}</span>${v ? `<span class="ac-row-val">${esc(v)}</span>` : ""}</span><i class="fa-solid fa-chevron-right ac-row-go"></i></button>`; }).join("");
    };

    const renderAI = () => {
        const ai = AIP(); if (!ai) return;
        const p = profile(), sample = ai.isSample(p), text = ai.resolve(p);
        $("#ai-box").innerHTML = text ? `<span class="ac-tag${sample ? "" : " mine"}">${esc(sample ? t("aiSample") : t("aiMine"))}</span>${esc(text)}` : `<span class="ac-ai-empty">${esc(t("aiEmptyBox"))}</span>`;
        $("#ai-note").textContent = sample ? t("aiSampleNote") : t("aiMineNote");
    };

    const renderStats = () => {
        const a = A(), p = a.profile() || {}, u = a.usage();
        $("#acc-stats").innerHTML = `
            <div class="ac-stat"><span>${esc(t("memberSince"))}</span><b>${esc(fmtDate(p.createdAt) || "—")}</b></div>
            <div class="ac-stat"><span>${esc(t("method"))}</span><b>${esc(p.provider === "google" ? t("google") : t("password"))}</b></div>
            <div class="ac-stat"><span>${esc(t("tripsSaved"))}</span><b>${a.tripCount()}/${a.limits().trips}</b></div>
            <div class="ac-stat"><span>${esc(t("itinToday"))}</span><b>${u.used}/${u.limit}</b></div>
            <div class="ac-stat"><span>${esc(t("resets"))}</span><b>${esc(fmtDur(u.resetsInMs))}</b></div>`;
    };
    const renderProfile = () => { renderHead(); renderKnow(); renderComplete(); renderFields(); renderAI(); renderStats(); };

    /* ------------------------------------------------------------------ trip cover photos
       1) the home page's own photo of that place  2) saved from an earlier visit  3) Pexels (if PEXELS_API_KEY is in config.js)
       4) Wikipedia  5) Wikimedia Commons. No AI call. The coloured icon only stays if every source fails. */
    //[file in img/, names that mean this place]  — add a line here when you add a photo to the home page
    const HOME_PHOTOS = [
        ["dalat", "da lat", "dalat"], ["danang", "da nang", "danang"], ["halongbay", "ha long", "halong"], ["hanoi", "ha noi", "hanoi"],
        ["hochiminhcity", "ho chi minh", "hcmc", "saigon", "sai gon"], ["hoian", "hoi an"], ["hue", "hue"], ["nhatrang", "nha trang"], ["phuquocisland", "phu quoc"],
        ["california", "california"], ["florida", "florida", "miami", "key west"], ["nevada", "nevada", "las vegas"], ["newyork", "new york", "nyc"],
        ["texas", "texas"], ["newmexico", "new mexico"], ["washingtondc", "washington dc", "washington d c"], ["hawai", "hawaii", "oahu", "honolulu"], ["georgia", "savannah", "georgia"],
        ["find-colorado", "colorado"], ["find-arizona", "arizona"], ["find-louisiana", "louisiana"], ["find-illinois", "illinois", "chicago"], ["find-michigan", "michigan"],
        ["find-nashville-bachelorette", "nashville"], ["find-neworleans-mardigras", "new orleans"], ["find-orlando-family", "orlando"], ["find-yellowstone-family", "yellowstone"],
        ["find-napa-couples", "napa"], ["find-charleston-romantic", "charleston"], ["find-austin-food", "austin"], ["find-santafe-food", "santa fe"], ["find-moab-adventure", "moab"], ["find-tetons-adventure", "grand teton", "tetons"]
    ];
    const plain = (v) => String(v || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/[^a-z0-9]+/g, " ").trim();
    //The place named first wins ("Austin, Texas" -> Austin)
    const homePhotos = (text) => {
        const t = ` ${plain(text)} `;
        return HOME_PHOTOS.map(([file, ...names]) => ({ file, at: Math.min(...names.map(n => { const i = t.indexOf(` ${n} `); return i < 0 ? Infinity : i; })) }))
            .filter(h => h.at < Infinity).sort((a, b) => a.at - b.at).map(h => `img/${h.file}.jpg`);
    };
    //"Kyoto and Osaka, Japan" -> "Kyoto"; without a destination, read it from the title ("... in Lisbon")
    const placeName = (tr) => {
        const d = String(tr.destination || "").split(/,|;|\/|&|→|\+| and | và | y /i)[0].trim();
        return d || (/(?:\bin|\bto|\btại|\ben)\s+(.+)$/i.exec(String(tr.title || "")) || [])[1] || String(tr.title || "").trim();
    };

    const NOT_PHOTO = /flag|map|locator|logo|seal|coat.?of.?arms|emblem|icon|symbol|diagram|chart|banner|signature|montage|collage|\.svg/i;
    const getJson = async (url, options) => { const r = await fetch(url, options); if (!r.ok) throw new Error(String(r.status)); return r.json(); };
    const pexels = async (q) => {
        const key = (typeof PEXELS_API_KEY !== "undefined" && PEXELS_API_KEY) || window.PEXELS_API_KEY || "";
        if (!key) return [];
        const d = await getJson(`https://api.pexels.com/v1/search?orientation=landscape&per_page=3&query=${encodeURIComponent(`${q} travel landmark`)}`, { headers: { Authorization: key } });
        return (d.photos || []).map(p => p.src && (p.src.medium || p.src.large)).filter(Boolean);
    };
    const wikiQuery = (host, params) => getJson(`https://${host}/w/api.php?origin=*&format=json&action=query&${params}`);
    const byRank = (d) => Object.values((d.query && d.query.pages) || {}).sort((a, b) => (a.index || 0) - (b.index || 0));
    const wikipedia = async (q) => {
        const pages = byRank(await wikiQuery("en.wikipedia.org", `generator=search&gsrlimit=3&gsrsearch=${encodeURIComponent(q)}&prop=pageimages&piprop=thumbnail%7Cname&pithumbsize=600`));
        const named = pages.filter(p => { const a = plain(p.title), b = plain(q); return a.includes(b) || b.includes(a); });
        const leads = (named.length ? named : pages.slice(0, 1)).filter(p => p.thumbnail && !NOT_PHOTO.test(p.pageimage || p.thumbnail.source)).map(p => p.thumbnail.source);
        if (leads.length || !pages.length) return leads;
        //The lead picture is a flag or map: take a photograph from inside the article
        const inside = byRank(await wikiQuery("en.wikipedia.org", `generator=images&gimlimit=40&titles=${encodeURIComponent((named[0] || pages[0]).title)}&prop=imageinfo&iiprop=url%7Cmime%7Csize&iiurlwidth=600`));
        return photoFiles(inside);
    };
    const photoFiles = (pages) => pages.filter(p => { const i = p.imageinfo && p.imageinfo[0]; return i && i.mime === "image/jpeg" && i.width >= 600 && i.width > i.height && !NOT_PHOTO.test(p.title); })
        .map(p => p.imageinfo[0].thumburl || p.imageinfo[0].url).slice(0, 4);
    const commons = async (q) => photoFiles(byRank(await wikiQuery("commons.wikimedia.org", `generator=search&gsrnamespace=6&gsrlimit=15&gsrsearch=${encodeURIComponent(`${q} landscape`)}&prop=imageinfo&iiprop=url%7Cmime%7Csize&iiurlwidth=600`)));

    const COVER_KEY = "raoute_trip_covers_v1";
    const covers = () => { try { return JSON.parse(localStorage.getItem(COVER_KEY) || "{}") || {}; } catch { return {}; } };
    const saveCover = (k, url) => { try { const all = covers(); all[k] = url; localStorage.setItem(COVER_KEY, JSON.stringify(all)); } catch { /* storage full or blocked */ } };
    const canLoad = (url) => new Promise(resolve => {
        const img = new Image(), timer = setTimeout(() => resolve(false), 8000);
        img.onload = () => { clearTimeout(timer); resolve(true); }; img.onerror = () => { clearTimeout(timer); resolve(false); };
        img.src = url;
    });
    const firstThatLoads = async (urls) => { for (const u of urls) if (await canLoad(u)) return u; return ""; };
    const findCover = async (tr) => {
        const fromDestination = homePhotos(tr.destination);
        let url = await firstThatLoads(fromDestination.length ? fromDestination : homePhotos(tr.title));
        if (url) return url;
        const name = placeName(tr), k = plain(name) || String(name).toLowerCase();
        if (!k) return "";
        url = await firstThatLoads([covers()[k]].filter(Boolean));
        if (url) return url;
        const queries = [...new Set([name, String(tr.destination || "").trim()].filter(Boolean))];
        for (const source of [pexels, wikipedia, commons]) {
            for (const q of queries) {
                try { url = await firstThatLoads(await source(q)); } catch { url = ""; }   //a source that fails is skipped
                if (url) { saveCover(k, url); return url; }
            }
        }
        return "";
    };
    //Swap each coloured icon for the photo as soon as one is ready
    const showCovers = (trips) => {
        $$("#trip-grid .ac-trip-ico").forEach(async (box, i) => {
            const url = await findCover(trips[i]);
            if (!url || !box.isConnected) return;
            const img = document.createElement("img"); img.alt = ""; img.src = url;
            box.replaceChildren(img); box.classList.add("has-photo");
        });
    };

    /* ------------------------------------------------------------------ saved trips */
    const GRADS = ["linear-gradient(135deg,#ff8a1f,#e23a5c)", "linear-gradient(135deg,#12b5a6,#0f6b6b)", "linear-gradient(135deg,#2a1f16,#6b4a38)"];
    let tripsToken = 0;
    const loadTrips = async () => {
        const a = A(), grid = $("#trip-grid"), token = ++tripsToken;
        grid.innerHTML = `<p class="ac-trips-msg"><i class="fa-solid fa-circle-notch fa-spin"></i> ${esc(t("loading"))}</p>`;
        try {
            const trips = await a.listTrips();
            if (token !== tripsToken) return;
            const max = a.limits().trips;
            $("#trip-count").textContent = `${trips.length}/${max}`;
            const rows = trips.map((tr, i) => `
                <article class="ac-trip">
                    <span class="ac-trip-ico" style="background:${GRADS[i % GRADS.length]}"><i class="fa-solid fa-suitcase-rolling"></i></span>
                    <div class="ac-trip-info"><h3>${esc(tr.title)}</h3><p>${esc([tr.destination, tr.days === 1 ? t("day") : t("days", { n: tr.days || "?" }), t("updated", { d: fmtDate(tr.updatedAt) })].filter(Boolean).join("  ·  "))}</p></div>
                    <div class="ac-trip-actions">
                        <button type="button" class="ac-btn primary" data-open-trip="${esc(tr.tripId)}"><i class="fa-solid fa-arrow-up-right-from-square"></i><span>${esc(t("open"))}</span></button>
                        <button type="button" class="ac-btn ghost icon" data-del="${esc(tr.tripId)}" data-title="${esc(tr.title)}" aria-label="${esc(t("del"))}"><i class="fa-solid fa-trash"></i></button>
                    </div>
                </article>`);
            for (let i = trips.length; i < max; i++) rows.push(`<a class="ac-trip empty" href="planning.html"><i class="fa-solid fa-plus"></i><span>${esc(t("emptySlot"))}</span></a>`);
            grid.innerHTML = rows.join("");
            showCovers(trips);
        } catch { if (token === tripsToken) grid.innerHTML = `<p class="ac-trips-msg">${esc(t("loadErr"))}</p>`; }
    };
    $("#trip-grid").addEventListener("click", async (e) => {
        const a = A(), openBtn = e.target.closest("[data-open-trip]"), delBtn = e.target.closest("[data-del]");
        if (openBtn) {
            const label = $("span", openBtn); openBtn.disabled = true; label.textContent = t("opening");
            try {
                const tr = await a.getTrip(openBtn.dataset.openTrip);
                sessionStorage.setItem(ITINERARY_KEY, JSON.stringify({ itinerary: tr.itinerary, tripData: { ...tr.tripData, savedId: tr.tripId } }));
                window.location.href = "itinerary.html";
            } catch { openBtn.disabled = false; label.textContent = t("open"); a.toast(t("loadErr")); }
        }
        if (delBtn) {
            const ok = await a.dialog({ icon: "fa-trash", title: t("delTripTitle"), body: t("delTripBody", { t: delBtn.dataset.title }), primary: t("del"), secondary: t("cancel") });
            if (!ok) return;
            try {
                await a.deleteTrip(delBtn.dataset.del);
                try { const raw = JSON.parse(sessionStorage.getItem(ITINERARY_KEY) || "null"); if (raw && raw.tripData && raw.tripData.savedId === delBtn.dataset.del) { delete raw.tripData.savedId; sessionStorage.setItem(ITINERARY_KEY, JSON.stringify(raw)); } } catch { /* nothing open */ }
                loadTrips();
            } catch { a.toast(t("loadErr")); }
        }
    });

    /* ------------------------------------------------------------------ clicks */
    document.addEventListener("click", (e) => {
        const open = e.target.closest("[data-open]");
        if (open && $("#acc-app").contains(open)) {
            const id = open.dataset.open;
            if (id === "name") return editName();
            if (id === "ai") return editAI();
            const f = FIELDS.find(x => x.id === id); if (f) editField(f, open);
        }
        if (e.target.closest("#know-toggle")) { knowOpen = !knowOpen; renderKnow(); }
        if (e.target.closest("#ac-edit-name")) editName();
        if (e.target.closest("#ai-edit")) editAI();
        if (e.target.closest("#ac-photo-change")) { const av = $("#acc-avatar"); if (av) av.click(); }
        if (e.target.closest("#ac-photo-remove")) { if (window.RaouteAvatar) { RaouteAvatar.clear(); A().toast(t("photoRemoved")); } }
    });
    $("#del-btn").addEventListener("click", async () => {
        const a = A(), msg = $("#del-msg"), email = $("#del-email").value.trim().toLowerCase();
        msg.className = "ac-msg err";
        if (email !== String((a.profile() || a.user()).email).toLowerCase()) { msg.textContent = t("delWrong"); return; }
        $("#del-btn").disabled = true;
        try { await a.deleteAccount(email); a.toast(t("delDone")); } catch { msg.textContent = t("saveErr"); }
        $("#del-btn").disabled = false;
    });
    $("#acc-signin").addEventListener("click", () => { A() && A().openAuth("in"); });
    $("#acc-signout").addEventListener("click", () => { A() && A().signOut(); });

    /* ------------------------------------------------------------------ guest / app switch, boot */
    const applyStatic = () => {
        $$("[data-t]").forEach(n => { n.textContent = t(n.dataset.t); });
        document.title = "Raoute — " + (lang() === "vi" ? "Tài khoản của tôi" : lang() === "es" ? "Mi cuenta" : "My account");
    };
    let scrolled = false;
    const goHash = () => { const id = (location.hash || "").slice(1); const target = id && document.getElementById(id); if (target && !$("#acc-app").hidden) target.scrollIntoView({ block: "start" }); };
    window.addEventListener("hashchange", goHash);
    const render = () => {
        const a = A(), guest = $("#acc-guest"), app = $("#acc-app");
        if (!a) return;
        if (!a.backend()) {            // the site owner has not connected the backend yet
            guest.hidden = false; app.hidden = true;
            $("#acc-guest-title").textContent = t("noCloudTitle"); $("#acc-guest-text").textContent = t("noCloudText"); $("#acc-signin").hidden = true;
            return;
        }
        if (!a.user()) {                // signed out
            guest.hidden = false; app.hidden = true;
            $("#acc-guest-title").textContent = t("guestTitle"); $("#acc-guest-text").textContent = t("guestText"); $("#acc-signin").hidden = false;
            return;
        }
        guest.hidden = true; app.hidden = false;   // signed in: the sign-in card is gone for good
        renderProfile(); loadTrips();
        if (!scrolled) { scrolled = true; requestAnimationFrame(goHash); }
    };
    document.addEventListener("raoute:settings-changed", (e) => { if (e.detail && e.detail.type === "lang") { applyStatic(); render(); } });
    document.addEventListener("raoute:avatar", syncPhotoButtons);
    let lastUser = null;
    document.addEventListener("raoute:auth", (e) => {
        const a = A(), type = e.detail && e.detail.type;
        if (type === "trips") { if (!a.user()) return; renderHead(); renderStats(); loadTrips(); return; }
        if (type === "usage") { if (a.user()) { renderHead(); renderStats(); } return; }
        const who = a.user() ? a.user().email : null;
        if (type === "profile") { if (a.user()) renderProfile(); return; }
        if (who !== lastUser || type === "logout" || type === "login") { lastUser = who; render(); }
        else if (a.user()) { renderHead(); renderStats(); }
    });
    applyStatic();
    const start = () => { lastUser = A() && A().user() ? A().user().email : null; render(); if (A() && A().backend()) A().refresh(); };
    if (document.readyState === "complete") start(); else window.addEventListener("load", start);
})();