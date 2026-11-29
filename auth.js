/* Raoute – Upgrade 11: accounts (email / Google) + daily itinerary limit.
   Shared by every page: just add  <script src="auth.js"></script>  after settings.js.

   TWO MODES
     - Cloud mode (when RAOUTE_BACKEND_URL is set in config.js): accounts, profile, preferences, saved trips and the
       daily limit live in a Google Sheet through the Apps Script in Code.gs (limits enforced on the server).
     - Local mode (no backend): accounts stay in this browser only, as before.

   Public API (window.RaouteAuth):
     user()            -> { email, name, picture, provider } | null
     openAuth(mode)    -> Promise<user|null>      mode: "in" | "up"
     signOut()
     usage()           -> { used, limit, remaining, resetsInMs }
     gate()            -> Promise<boolean>        login + limit check (+ "last trip" confirm). Call BEFORE building a trip.
     consumeTrip()                                 call AFTER a trip was built successfully
   Cloud mode only:  backend()  profile()  updateProfile(patch)  remember(prefs, homeCity)  saveTrip({tripId,itinerary,tripData})
                     listTrips()  getTrip(id)  deleteTrip(id)  sendFeedback(obj)  deleteAccount(email)  limits()  refresh()
   Events: document "raoute:auth" (login / logout / usage change)

   Config (optional, in config.js):
     window.RAOUTE_GOOGLE_CLIENT_ID = "xxxx.apps.googleusercontent.com";   // enables "Continue with Google"
     window.RAOUTE_DAILY_LIMIT = 5;

   IMPORTANT: there is no server yet, so accounts and the counter live in this browser's localStorage.
   Passwords are salted + hashed (PBKDF2), but a user can still clear storage to reset the counter.
   To enforce the limit for real, move user()/usage()/consumeTrip() to a backend (Firebase, Supabase...). */
(function () {
    "use strict";
    const LS = { users: "raoute_users_v1", session: "raoute_session_v1", usage: "raoute_usage_v1" };
    const LIMIT = Math.max(1, parseInt(window.RAOUTE_DAILY_LIMIT, 10) || 5);
    const rd = (k, f) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? f : v; } catch { return f; } };
    const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage full / blocked */ } };
    const $ = (s, r = document) => r.querySelector(s);
    const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const lang = () => { try { return (window.RaouteSettings && RaouteSettings.state.lang) || "en"; } catch { return "en"; } };

    /* ------------------------------------------------------------------ strings */
    const T = {
        en: {
            welcome: "Welcome to Raoute", welcomeUp: "Create your account", welcomeSub: "Save your trips and plan with your own AI travel companion.",
            tabIn: "Sign in", tabUp: "Create account", google: "Continue with Google", or: "or with email",
            name: "Your name", email: "Email", password: "Password", passHint: "At least 8 characters",
            btnIn: "Sign in", btnUp: "Create my account", forgot: "Forgot password?", forgotSoon: "Password reset is coming soon.",
            noteLimit: "Every account can build up to {l} itineraries per day.",
            errName: "Please tell us your name.", errEmail: "Enter a valid email address.", errPass: "Use at least 8 characters.",
            errExists: "An account with this email already exists. Try signing in.", errBad: "Incorrect email or password.",
            errGoogleCfg: "Google sign-in isn’t set up yet (add RAOUTE_GOOGLE_CLIENT_ID in config.js).", errGoogle: "Google sign-in didn’t complete. Please try again.",
            errCrypto: "Your browser blocks secure sign-in here. Open the site over https or localhost.",
            errLocked: "Too many attempts. Please try again in 10 minutes.",
            newsOpt: "Send me occasional travel tips and Raoute news (optional).", errNet: "Couldn’t reach the server. Check your connection and try again. (Site owner: the backend is not reachable, see the setup guide, section \"CORS error\".)",
            b1: "Itineraries saved to your account", b2: "Personal name & profile", b3: "{l} trips a day, free",
            weak: "Weak", ok: "Okay", strong: "Strong", show: "Show password", hide: "Hide password", close: "Close",
            left: "{n} of {l} trips left today", leftOne: "1 of {l} trips left today", guestPill: "Sign in to build trips · {l} per day",
            signIn: "Sign in", signOut: "Sign out", tripsToday: "Trips today",
            limitTitle: "Daily limit reached", limitBody: "You’ve built all {l} itineraries for today. Your limit resets at midnight — in {t}.", gotIt: "Got it",
            lastTitle: "This is your last trip today", lastBody: "Building this itinerary uses your last trip of the day. The limit resets at midnight.", cont: "Build it", cancel: "Not now",
            created: "Trip built · {n} left today", createdZero: "Trip built · that was your last one today",
            hello: "Welcome back, {name}!", hi: "Welcome, {name}!", out: "You’re signed out.", reason: "Sign in to build your itinerary"
        },
        vi: {
            welcome: "Chào mừng đến với Raoute", welcomeUp: "Tạo tài khoản của bạn", welcomeSub: "Lưu chuyến đi và lên kế hoạch cùng trợ lý du lịch AI của riêng bạn.",
            tabIn: "Đăng nhập", tabUp: "Tạo tài khoản", google: "Tiếp tục với Google", or: "hoặc dùng email",
            name: "Tên của bạn", email: "Email", password: "Mật khẩu", passHint: "Ít nhất 8 ký tự",
            btnIn: "Đăng nhập", btnUp: "Tạo tài khoản", forgot: "Quên mật khẩu?", forgotSoon: "Tính năng đặt lại mật khẩu sắp ra mắt.",
            noteLimit: "Mỗi tài khoản được tạo tối đa {l} lịch trình mỗi ngày.",
            errName: "Vui lòng cho chúng tôi biết tên của bạn.", errEmail: "Hãy nhập email hợp lệ.", errPass: "Dùng ít nhất 8 ký tự.",
            errExists: "Email này đã có tài khoản. Hãy thử đăng nhập.", errBad: "Email hoặc mật khẩu không đúng.",
            errGoogleCfg: "Đăng nhập Google chưa được cấu hình (thêm RAOUTE_GOOGLE_CLIENT_ID vào config.js).", errGoogle: "Đăng nhập Google chưa hoàn tất. Vui lòng thử lại.",
            errCrypto: "Trình duyệt chặn đăng nhập bảo mật tại đây. Hãy mở trang qua https hoặc localhost.",
            errLocked: "Quá nhiều lần thử. Vui lòng thử lại sau 10 phút.",
            newsOpt: "Gửi cho mình mẹo du lịch và tin tức về Raoute (không bắt buộc).", errNet: "Không kết nối được máy chủ. Hãy kiểm tra mạng và thử lại. (Chủ trang: backend chưa truy cập được, xem phần \"Lỗi CORS\" trong hướng dẫn.)",
            b1: "Lịch trình được lưu vào tài khoản", b2: "Tên và hồ sơ cá nhân", b3: "{l} chuyến đi mỗi ngày, miễn phí",
            weak: "Yếu", ok: "Khá", strong: "Mạnh", show: "Hiện mật khẩu", hide: "Ẩn mật khẩu", close: "Đóng",
            left: "Còn {n}/{l} lượt tạo hôm nay", leftOne: "Còn 1/{l} lượt tạo hôm nay", guestPill: "Đăng nhập để tạo lịch trình · {l} lượt/ngày",
            signIn: "Đăng nhập", signOut: "Đăng xuất", tripsToday: "Lượt tạo hôm nay",
            limitTitle: "Đã hết lượt hôm nay", limitBody: "Bạn đã tạo đủ {l} lịch trình trong hôm nay. Giới hạn sẽ làm mới lúc nửa đêm — còn {t}.", gotIt: "Đã hiểu",
            lastTitle: "Đây là lượt cuối cùng hôm nay", lastBody: "Tạo lịch trình này sẽ dùng lượt cuối của bạn trong ngày. Giới hạn làm mới lúc nửa đêm.", cont: "Tạo ngay", cancel: "Để sau",
            created: "Đã tạo lịch trình · còn {n} lượt hôm nay", createdZero: "Đã tạo lịch trình · đó là lượt cuối hôm nay",
            hello: "Chào mừng trở lại, {name}!", hi: "Chào mừng, {name}!", out: "Bạn đã đăng xuất.", reason: "Đăng nhập để tạo lịch trình của bạn"
        },
        es: {
            welcome: "Te damos la bienvenida a Raoute", welcomeUp: "Crea tu cuenta", welcomeSub: "Guarda tus viajes y planifica con tu propio compañero de viaje con IA.",
            tabIn: "Iniciar sesión", tabUp: "Crear cuenta", google: "Continuar con Google", or: "o con tu correo",
            name: "Tu nombre", email: "Correo electrónico", password: "Contraseña", passHint: "Al menos 8 caracteres",
            btnIn: "Iniciar sesión", btnUp: "Crear mi cuenta", forgot: "¿Olvidaste tu contraseña?", forgotSoon: "El restablecimiento de contraseña llegará pronto.",
            noteLimit: "Cada cuenta puede crear hasta {l} itinerarios al día.",
            errName: "Dinos cómo te llamas.", errEmail: "Introduce un correo válido.", errPass: "Usa al menos 8 caracteres.",
            errExists: "Ya existe una cuenta con este correo. Prueba a iniciar sesión.", errBad: "Correo o contraseña incorrectos.",
            errGoogleCfg: "El acceso con Google aún no está configurado (añade RAOUTE_GOOGLE_CLIENT_ID en config.js).", errGoogle: "No se completó el acceso con Google. Inténtalo de nuevo.",
            errCrypto: "Tu navegador bloquea el acceso seguro aquí. Abre el sitio por https o localhost.",
            errLocked: "Demasiados intentos. Inténtalo de nuevo en 10 minutos.",
            newsOpt: "Envíame consejos de viaje y novedades de Raoute (opcional).", errNet: "No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo. (Dueño del sitio: el backend no responde, mira la sección \"Error CORS\" de la guía.)",
            b1: "Itinerarios guardados en tu cuenta", b2: "Nombre y perfil personal", b3: "{l} viajes al día, gratis",
            weak: "Débil", ok: "Aceptable", strong: "Fuerte", show: "Mostrar contraseña", hide: "Ocultar contraseña", close: "Cerrar",
            left: "Te quedan {n} de {l} viajes hoy", leftOne: "Te queda 1 de {l} viajes hoy", guestPill: "Inicia sesión para crear viajes · {l} al día",
            signIn: "Iniciar sesión", signOut: "Cerrar sesión", tripsToday: "Viajes de hoy",
            limitTitle: "Límite diario alcanzado", limitBody: "Has creado los {l} itinerarios de hoy. El límite se restablece a medianoche — en {t}.", gotIt: "Entendido",
            lastTitle: "Este es tu último viaje de hoy", lastBody: "Crear este itinerario usa tu último viaje del día. El límite se restablece a medianoche.", cont: "Crearlo", cancel: "Ahora no",
            created: "Viaje creado · te quedan {n} hoy", createdZero: "Viaje creado · era tu último de hoy",
            hello: "¡Te damos otra vez la bienvenida, {name}!", hi: "¡Bienvenido/a, {name}!", out: "Has cerrado sesión.", reason: "Inicia sesión para crear tu itinerario"
        }
    };
    const t = (k, v = {}) => String((T[lang()] || T.en)[k] ?? T.en[k] ?? k).replace(/\{(\w+)\}/g, (_, x) => (v[x] != null ? v[x] : "{" + x + "}"));


    /* ------------------------------------------------------------------ cloud mode (Google Sheet via Apps Script) */
    LS.token = "raoute_token_v1"; LS.srv = "raoute_srv_v1";
    const backendUrl = () => String((typeof RAOUTE_BACKEND_URL !== "undefined" && RAOUTE_BACKEND_URL) || window.RAOUTE_BACKEND_URL || "").trim();
    const getToken = () => { try { return localStorage.getItem(LS.token) || ""; } catch { return ""; } };
    let srv = rd(LS.srv, null); // { user, usage, tripCount, limits } as last reported by the server
    const saveSrv = () => wr(LS.srv, srv);
    const codeErr = (code, message) => Object.assign(new Error(message || code), { code });
    const limitNow = () => (srv && srv.limits && srv.limits.daily) || LIMIT;
    //Console help for the site owner when the Apps Script can't be reached (a CORS error in the console almost always means one of these)
    let warnedBackend = false;
    const URL_SHAPE = /^https:\/\/script\.google\.com\/(?:a\/macros\/[^/]+|macros)\/s\/[A-Za-z0-9_.\-]+\/exec$/;
    const warnBackend = (why) => {
        if (warnedBackend) return; warnedBackend = true;
        console.warn(`[Raoute] Could not reach the backend (${why}).\nURL in config.js: ${backendUrl()}\n` +
            `1) Open that URL in a new tab. You should see {"ok":true,"service":"raoute",...}.\n` +
            `2) Google sign-in page / "Page not found" / error page instead? In Apps Script open Deploy > Manage deployments > pencil icon > Who has access: "Anyone", Execute as: "Me" > Version: "New version" > Deploy.\n` +
            `3) The URL must be the WEB APP URL from the Deploy dialog: https://script.google.com/macros/s/<deployment id>/exec  (not a /dev test URL, not an API key).\n` +
            `4) Authorise the script first: run the setup function once in the editor. After every change to Code.gs, deploy a NEW version.\n` +
            `5) Run RaouteAuth.diagnose() in this console for an automatic check.`);
    };
    const diagnose = async () => {
        const url = backendUrl(), r = { url, looksLikeWebAppUrl: URL_SHAPE.test(url) };
        if (!url) { console.log("[Raoute] No RAOUTE_BACKEND_URL in config.js: running in local mode."); return r; }
        try {
            const res = await fetch(url);
            r.httpStatus = res.status;
            const text = await res.text();
            try { r.reply = JSON.parse(text); r.working = !!r.reply.ok; } catch { r.working = false; r.note = "The URL answered with a web page, not JSON (usually: access is not 'Anyone', or this is not the Web app URL)."; }
        } catch (e) { r.working = false; r.note = "The browser was blocked (CORS) or offline: the deployment is not public, not deployed, or the URL is wrong."; }
        console.log("[Raoute] backend check", r);
        if (!r.working) warnedBackend = false, warnBackend("diagnose");
        return r;
    };
    const call = async (action, body = {}) => {
        let data;
        try {
            //text/plain keeps this a "simple" request, so the browser needs no CORS preflight (Apps Script can't answer one)
            //Besides the action, tell the server a few harmless facts (time zone, device, settings) so it can record them on the account
            const st = (window.RaouteSettings && RaouteSettings.state) || {};
            const facts = { lang: lang(), timezone: (Intl.DateTimeFormat().resolvedOptions() || {}).timeZone || "", device: String(navigator.userAgent || "").slice(0, 160), currency: st.currency || "", tempUnit: st.temp || "" };
            const res = await fetch(backendUrl(), { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action, token: getToken(), ...facts, ...body }) });
            data = await res.json();
        } catch { warnBackend("network / CORS error"); throw codeErr("net", "Network error"); }
        if (!data.ok) { if (data.error === "AUTH" && getToken()) dropSession(); throw codeErr(data.error, data.message); }
        return data;
    };
    const applyMe = (d) => {
        srv = { user: d.user || (srv && srv.user), usage: d.usage ? { ...d.usage, at: Date.now() } : (srv && srv.usage), tripCount: d.tripCount != null ? d.tripCount : (srv && srv.tripCount) || 0, limits: d.limits || (srv && srv.limits) };
        if (d.token) { try { localStorage.setItem(LS.token, d.token); } catch { /* ignore */ } }
        saveSrv();
    };
    const dropSession = () => { try { localStorage.removeItem(LS.token); localStorage.removeItem(LS.srv); } catch { /* ignore */ } srv = null; syncUI(); emit("logout"); };
    const refreshMe = async () => {
        if (!backendUrl() || !getToken()) return;
        try { applyMe(await call("me")); syncUI(); emit("sync"); } catch { /* offline: keep the cached copy */ }
    };
    const needCloud = () => {
        if (!backendUrl()) throw codeErr("NO_BACKEND", "Cloud saving is not set up");
        if (!getToken()) throw codeErr("AUTH", "Please sign in");
    };

    /* ------------------------------------------------------------------ accounts */
    const users = () => rd(LS.users, {});
    const toPublic = (u) => u && ({ email: u.email, name: u.name, picture: u.picture || "", provider: u.provider });
    const user = () => {
        if (backendUrl()) return srv && srv.user && getToken() ? { id: srv.user.id, email: srv.user.email, name: srv.user.name, picture: srv.user.picture || "", provider: srv.user.provider } : null;
        const s = rd(LS.session, null); return s ? toPublic(users()[s.email]) : null;
    };
    const b64 = (u8) => btoa(String.fromCharCode(...u8));
    const unb64 = (s) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
    async function hashPw(pw, saltB64) {
        if (!(window.crypto && crypto.subtle)) throw new Error("crypto");
        const salt = saltB64 ? unb64(saltB64) : crypto.getRandomValues(new Uint8Array(16));
        const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveBits"]);
        const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" }, key, 256);
        return { salt: b64(salt), hash: b64(new Uint8Array(bits)) };
    }
    const emit = (type) => document.dispatchEvent(new CustomEvent("raoute:auth", { detail: { type, user: user(), usage: usage() } }));
    const startSession = (email) => { wr(LS.session, { email }); };

    async function signUp(name, email, pw, newsletter) {
        if (backendUrl()) { applyMe(await call("register", { name, email, password: pw, newsletter: !!newsletter })); return; }
        const all = users();
        if (all[email]) throw new Error("exists");
        const h = await hashPw(pw);
        all[email] = { email, name, provider: "password", salt: h.salt, hash: h.hash, created: Date.now() };
        wr(LS.users, all); startSession(email);
    }
    async function signIn(email, pw) {
        if (backendUrl()) { applyMe(await call("login", { email, password: pw })); return; }
        const u = users()[email];
        if (!u || !u.hash) throw new Error("bad");
        const h = await hashPw(pw, u.salt);
        if (h.hash !== u.hash) throw new Error("bad");
        startSession(email);
    }
    function upsertGoogle(p) {
        const email = String(p.email || "").toLowerCase();
        if (!email) throw new Error("google");
        const all = users();
        const prev = all[email];
        all[email] = { ...(prev || {}), email, name: (prev && prev.name) || p.name || email.split("@")[0], picture: p.picture || (prev && prev.picture) || "", provider: prev ? prev.provider : "google", created: (prev && prev.created) || Date.now() };
        wr(LS.users, all); startSession(email);
        return !!prev;
    }

    /* Google Identity Services (popup flow so the button can match Raoute's design) */
    let gsiPromise = null;
    const loadGsi = () => gsiPromise || (gsiPromise = new Promise((res, rej) => {
        if (window.google && google.accounts && google.accounts.oauth2) return res();
        const s = document.createElement("script"); s.src = "https://accounts.google.com/gsi/client"; s.async = true;
        s.onload = () => res(); s.onerror = () => { gsiPromise = null; rej(new Error("google")); };
        document.head.appendChild(s);
    }));
    function googleProfile() {
        return new Promise((res, rej) => {
            const client = google.accounts.oauth2.initTokenClient({
                client_id: window.RAOUTE_GOOGLE_CLIENT_ID, scope: "openid email profile",
                callback: async (r) => {
                    if (r.error) return rej(new Error("google"));
                    try { res({ ...(await (await fetch("https://www.googleapis.com/oauth2/v3/userinfo", { headers: { Authorization: "Bearer " + r.access_token } })).json()), __at: r.access_token }); }
                    catch (e) { rej(new Error("google")); }
                },
                error_callback: () => rej(new Error("google"))
            });
            client.requestAccessToken();
        });
    }

    /* ------------------------------------------------------------------ daily usage (per account, resets at local midnight) */
    const today = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
    const msToMidnight = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1) - n; };
    const fmtDur = (ms) => { const m = Math.max(1, Math.ceil(ms / 60000)); const h = Math.floor(m / 60); return h ? h + "h " + String(m % 60).padStart(2, "0") + "m" : m + "m"; };
    function usage() {
        const u = user();
        if (backendUrl()) {
            const lim = limitNow(), base = srv && srv.usage;
            if (!u || !base) return { used: 0, limit: lim, remaining: lim, resetsInMs: msToMidnight() };
            const left = base.resetsInMs - (Date.now() - base.at);
            if (left <= 0) return { used: 0, limit: lim, remaining: lim, resetsInMs: msToMidnight() }; //a new day has started
            return { used: base.used, limit: lim, remaining: Math.max(0, lim - base.used), resetsInMs: left };
        }
        const rec = u ? (rd(LS.usage, {})[u.email] || null) : null;
        const used = rec && rec.date === today() ? rec.count : 0;
        return { used, limit: LIMIT, remaining: Math.max(0, LIMIT - used), resetsInMs: msToMidnight() };
    }
    function consumeTrip() {
        const u = user(); if (!u) return;
        if (backendUrl()) { //count it on the server; update the screen straight away
            if (srv && srv.usage) { srv.usage.used = Math.min(limitNow(), srv.usage.used + 1); saveSrv(); }
            const left = usage().remaining;
            toast(left > 0 ? t("created", { n: left }) : t("createdZero"));
            emit("usage"); syncUI();
            call("consume").then(d => { applyMe(d); syncUI(); }).catch(() => refreshMe());
            return;
        }
        const all = rd(LS.usage, {});
        const cur = all[u.email] && all[u.email].date === today() ? all[u.email].count : 0;
        all[u.email] = { date: today(), count: cur + 1 };
        wr(LS.usage, all);
        const left = usage().remaining;
        toast(left > 0 ? t("created", { n: left }) : t("createdZero"));
        emit("usage");
    }

    /* ------------------------------------------------------------------ styles */
    const css = `
.ra-modal{position:fixed;inset:0;z-index:9600;display:none;align-items:center;justify-content:center;padding:16px;font-family:"Plus Jakarta Sans",system-ui,sans-serif}
.ra-modal.open{display:flex}
.ra-backdrop{position:absolute;inset:0;background:rgba(15,8,4,.55);backdrop-filter:blur(6px);animation:raFade .25s ease}
.ra-panel{position:relative;display:grid;grid-template-columns:.86fr 1.14fr;width:min(860px,100%);max-height:calc(100vh - 32px);overflow:hidden;border-radius:28px;background:var(--primary-color,#fff);color:var(--text-color,#222);box-shadow:0 40px 90px rgba(0,0,0,.45);animation:raPop .32s cubic-bezier(.2,.9,.3,1.2)}
.ra-panel.ra-small{display:block;width:min(430px,100%);padding:34px 30px 26px;text-align:center}
.ra-art{position:relative;overflow:hidden;padding:38px 30px;color:#fff;display:flex;flex-direction:column;justify-content:flex-end;gap:18px;background:radial-gradient(circle at 85% 0%,rgba(255,255,255,.2),transparent 45%),linear-gradient(150deg,#ff8a1f 0%,#ff4d6d 62%,#e23a8a 100%)}
.ra-art h3{font-size:1.5rem;font-weight:800;line-height:1.2;letter-spacing:-.02em}
.ra-art ul{list-style:none;display:flex;flex-direction:column;gap:12px;padding:0;margin:0}
.ra-art li{display:flex;align-items:center;gap:12px;font-size:.9rem;font-weight:600}
.ra-art li i{display:grid;place-items:center;flex:none;width:32px;height:32px;border-radius:50%;background:rgba(255,255,255,.22);font-size:.8rem}
.ra-orb{position:absolute;border-radius:50%;background:rgba(255,255,255,.14);animation:raFloat 7s ease-in-out infinite}
.ra-orb.a{width:150px;height:150px;top:-40px;left:-40px}.ra-orb.b{width:90px;height:90px;top:70px;right:26px;animation-delay:-2s}.ra-orb.c{width:60px;height:60px;top:160px;left:34px;animation-delay:-4s}
.ra-plane{position:absolute;top:34px;left:50%;font-size:2.4rem;opacity:.9;animation:raFly 5s ease-in-out infinite}
.ra-form{padding:34px 34px 26px;overflow-y:auto}
.ra-close{position:absolute;top:14px;right:14px;z-index:2;width:36px;height:36px;border:none;border-radius:50%;background:var(--secondary-color,#eee);color:var(--text-color,#222);cursor:pointer;transition:background .2s}
.ra-close:hover{background:var(--secondary-hover-color,#ddd)}
.ra-form h2{font-size:1.5rem;font-weight:800;letter-spacing:-.02em;margin:0 0 4px}
.ra-sub{font-size:.88rem;color:var(--subheading-color,#777);margin:0 0 18px;line-height:1.5}
.ra-tabs{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:4px;border-radius:999px;background:var(--secondary-color,#eee);margin-bottom:18px}
.ra-tab{border:none;border-radius:999px;padding:10px;font:700 .85rem inherit;font-family:inherit;background:none;color:var(--subheading-color,#777);cursor:pointer;transition:.2s}
.ra-tab.active{background:var(--primary-color,#fff);color:var(--text-color,#222);box-shadow:0 3px 10px rgba(60,40,20,.14)}
.ra-google{width:100%;display:flex;align-items:center;justify-content:center;gap:10px;padding:12px;border-radius:999px;border:1.5px solid var(--secondary-hover-color,#ddd);background:var(--primary-color,#fff);color:var(--text-color,#222);font:700 .92rem inherit;font-family:inherit;cursor:pointer;transition:.2s}
.ra-google:hover{background:var(--secondary-color,#f5f5f5);transform:translateY(-1px)}
.ra-google svg{width:18px;height:18px}
.ra-or{display:flex;align-items:center;gap:12px;margin:16px 0;font-size:.76rem;color:var(--subheading-color,#777)}
.ra-or::before,.ra-or::after{content:"";flex:1;height:1px;background:var(--secondary-hover-color,#ddd)}
.ra-field{position:relative;margin-bottom:12px}
.ra-field label{display:block;font-size:.76rem;font-weight:700;margin:0 0 5px 4px;color:var(--subheading-color,#777)}
.ra-field input{width:100%;padding:13px 16px;border-radius:14px;border:1.5px solid transparent;background:var(--secondary-color,#f3f3f3);color:var(--text-color,#222);font:500 .92rem inherit;font-family:inherit;outline:none;transition:.2s}
.ra-field input:focus{border-color:#ff4d6d;background:var(--primary-color,#fff);box-shadow:0 0 0 4px rgba(255,77,109,.14)}
.ra-field.err input{border-color:#e5374f}
.ra-eye{position:absolute;right:8px;bottom:6px;width:34px;height:34px;border:none;border-radius:50%;background:none;color:var(--subheading-color,#777);cursor:pointer}
.ra-strength{display:flex;gap:5px;margin:7px 4px 0;align-items:center}
.ra-strength i{flex:1;height:4px;border-radius:3px;background:var(--secondary-hover-color,#ddd);transition:.25s;font-style:normal}
.ra-strength span{font-size:.72rem;font-weight:700;color:var(--subheading-color,#777);min-width:46px;text-align:right}
.ra-hint{font-size:.74rem;color:var(--subheading-color,#777);margin:5px 4px 0}
.ra-msg{min-height:18px;margin:2px 4px 8px;font-size:.8rem;font-weight:600;color:#e5374f}
.ra-submit{width:100%;padding:14px;border:none;border-radius:999px;background:linear-gradient(135deg,#ff8a1f,#ff4d6d);color:#fff;font:800 .95rem inherit;font-family:inherit;cursor:pointer;box-shadow:0 12px 26px rgba(255,77,109,.36);transition:.2s}
.ra-submit:hover:not(:disabled){transform:translateY(-2px);filter:brightness(1.06)}
.ra-submit:disabled{opacity:.65;cursor:wait}
.ra-link{display:block;margin:12px auto 0;border:none;background:none;color:var(--subheading-color,#777);font:600 .8rem inherit;font-family:inherit;cursor:pointer}
.ra-link:hover{color:#ff4d6d}
.ra-check{display:flex;align-items:flex-start;gap:9px;margin:2px 4px 10px;font-size:.78rem;line-height:1.45;color:var(--subheading-color);cursor:pointer}.ra-check input{margin-top:2px;accent-color:#ff4d6d;width:16px;height:16px;flex:none}
.ra-note{display:flex;gap:9px;align-items:flex-start;margin-top:16px;padding:12px 14px;border-radius:14px;background:var(--secondary-color,#f3f3f3);font-size:.78rem;line-height:1.5;color:var(--subheading-color,#777)}
.ra-note i{color:#ff7a1a;margin-top:2px}
.ra-ico{display:grid;place-items:center;width:62px;height:62px;margin:0 auto 14px;border-radius:50%;font-size:1.5rem;color:#fff;background:linear-gradient(135deg,#ff8a1f,#ff4d6d);box-shadow:0 12px 26px rgba(255,77,109,.35)}
.ra-small h3{font-size:1.2rem;font-weight:800;margin:0 0 8px}
.ra-small p{font-size:.9rem;line-height:1.6;color:var(--subheading-color,#777);margin:0 0 20px}
.ra-btn-row{display:flex;gap:10px}
.ra-btn-row button{flex:1;padding:12px;border-radius:999px;font:800 .9rem inherit;font-family:inherit;cursor:pointer;border:1.5px solid var(--secondary-hover-color,#ddd);background:none;color:var(--text-color,#222)}
.ra-btn-row button.primary{border:none;color:#fff;background:linear-gradient(135deg,#ff8a1f,#ff4d6d);box-shadow:0 10px 22px rgba(255,77,109,.32)}
.ra-toast{position:fixed;left:50%;bottom:26px;z-index:9700;transform:translate(-50%,20px);opacity:0;display:flex;align-items:center;gap:10px;padding:12px 18px;border-radius:999px;background:#1f1612;color:#fff;font:600 .86rem "Plus Jakarta Sans",system-ui,sans-serif;box-shadow:0 14px 34px rgba(0,0,0,.35);transition:.3s;pointer-events:none;max-width:calc(100vw - 24px)}
.ra-toast.show{transform:translate(-50%,0);opacity:1}
.ra-toast i{color:#ffc22e}
.ra-quota{display:flex;align-items:center;justify-content:center;gap:10px;margin:0 0 12px;padding:9px 14px;border-radius:999px;background:#fff1e0;color:#8a4a12;font:700 .8rem "Plus Jakarta Sans",system-ui,sans-serif;cursor:default}
.ra-quota.guest{cursor:pointer}.ra-quota.guest:hover{background:#ffe3c4}
.ra-quota.low{background:#ffe5e8;color:#b32039}
.ra-pips{display:flex;gap:4px}.ra-pips b{width:9px;height:9px;border-radius:50%;background:rgba(138,74,18,.22)}.ra-pips b.on{background:#ff7a1a}.ra-quota.low .ra-pips b.on{background:#e5374f}
.ra-ini,.ra-pic{display:grid;place-items:center;width:33px;height:33px;border-radius:50%;background:linear-gradient(135deg,#ff8a1f,#ff4d6d);color:#fff;font:800 .85rem "Plus Jakarta Sans",system-ui,sans-serif;object-fit:cover;text-transform:uppercase}
.avatar-lg .ra-ini,.avatar-lg .ra-pic{width:100%;height:100%;font-size:1rem}
.account-avatar .ra-ini,.account-avatar .ra-pic{width:33px;height:33px}
.ra-usage-row{margin:2px 4px 8px;padding:10px 12px;border-radius:12px;background:var(--secondary-color,#f3f3f3);font-size:.78rem;color:var(--text-color,#222)}
.ra-usage-row[hidden]{display:none}
.ra-usage-row div{display:flex;justify-content:space-between;font-weight:700;margin-bottom:7px}
.ra-bar{height:5px;border-radius:4px;background:var(--secondary-hover-color,#ddd);overflow:hidden}
.ra-bar i{display:block;height:100%;border-radius:4px;background:linear-gradient(90deg,#ff8a1f,#ff4d6d);transition:width .4s}
@keyframes raFade{from{opacity:0}to{opacity:1}}
@keyframes raPop{from{opacity:0;transform:translateY(18px) scale(.96)}to{opacity:1;transform:none}}
@keyframes raFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-14px)}}
@keyframes raFly{0%,100%{transform:translate(-50%,0) rotate(-8deg)}50%{transform:translate(-20%,-12px) rotate(4deg)}}
@media(max-width:720px){.ra-panel{grid-template-columns:1fr}.ra-art{display:none}.ra-form{padding:30px 22px 22px}}
@media(prefers-reduced-motion:reduce){.ra-panel,.ra-orb,.ra-plane,.ra-backdrop{animation:none}}`;
    const styleEl = document.createElement("style"); styleEl.textContent = css; document.head.appendChild(styleEl);

    /* ------------------------------------------------------------------ toast */
    let toastEl = null, toastTimer = 0;
    function toast(msg) {
        if (!toastEl) { toastEl = document.createElement("div"); toastEl.className = "ra-toast"; toastEl.setAttribute("data-no-i18n", ""); toastEl.setAttribute("role", "status"); document.body.appendChild(toastEl); }
        toastEl.innerHTML = '<i class="fa-solid fa-circle-check"></i><span>' + esc(msg) + "</span>";
        requestAnimationFrame(() => toastEl.classList.add("show"));
        clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove("show"), 3400);
    }

    /* ------------------------------------------------------------------ auth modal */
    const GOOGLE_SVG = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z"/><path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-2.9-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.4 0 20.100 0 24s.9 7.600 2.600 10.800l7.900-6.100z"/><path fill="#34A853" d="M24 48c6.500 0 11.900-2.100 15.900-5.800l-7.400-5.700c-2.100 1.400-4.800 2.300-8.500 2.300-6.300 0-11.600-4.100-13.500-9.800l-7.900 6.100C6.500 42.600 14.600 48 24 48z"/></svg>';
    let modal = null, pending = null, mode = "in", busy = false;

    function ensureModal() {
        if (modal) return modal;
        modal = document.createElement("div"); modal.className = "ra-modal"; modal.setAttribute("data-no-i18n", "");
        modal.setAttribute("role", "dialog"); modal.setAttribute("aria-modal", "true");
        document.body.appendChild(modal);
        modal.addEventListener("click", onModalClick);
        modal.addEventListener("submit", onSubmit);
        modal.addEventListener("input", onInput);
        return modal;
    }
    const open = () => { modal.classList.add("open"); document.documentElement.style.overflow = "hidden"; };
    function closeModal(result) {
        if (!modal) return;
        modal.classList.remove("open"); document.documentElement.style.overflow = "";
        const p = pending; pending = null; if (p) p(result == null ? null : result);
    }

    function authHTML(opts) {
        const up = mode === "up";
        return `
        <div class="ra-backdrop" data-ra="close"></div>
        <div class="ra-panel">
            <button class="ra-close" data-ra="close" aria-label="${esc(t("close"))}"><i class="fa-solid fa-xmark"></i></button>
            <aside class="ra-art" aria-hidden="true">
                <span class="ra-orb a"></span><span class="ra-orb b"></span><span class="ra-orb c"></span>
                <i class="ra-plane fa-solid fa-paper-plane"></i>
                <h3>${esc(t("welcomeSub"))}</h3>
                <ul>
                    <li><i class="fa-solid fa-route"></i>${esc(t("b1"))}</li>
                    <li><i class="fa-solid fa-user"></i>${esc(t("b2"))}</li>
                    <li><i class="fa-solid fa-wand-magic-sparkles"></i>${esc(t("b3", { l: limitNow() }))}</li>
                </ul>
            </aside>
            <div class="ra-form">
                <h2>${esc(up ? t("welcomeUp") : t("welcome"))}</h2>
                <p class="ra-sub">${esc(opts && opts.reason ? t("reason") : t("welcomeSub"))}</p>
                <div class="ra-tabs" role="tablist">
                    <button type="button" class="ra-tab ${up ? "" : "active"}" data-ra="mode-in" role="tab">${esc(t("tabIn"))}</button>
                    <button type="button" class="ra-tab ${up ? "active" : ""}" data-ra="mode-up" role="tab">${esc(t("tabUp"))}</button>
                </div>
                <button type="button" class="ra-google" data-ra="google">${GOOGLE_SVG}<span>${esc(t("google"))}</span></button>
                <div class="ra-or">${esc(t("or"))}</div>
                <form novalidate autocomplete="on">
                    ${up ? `<div class="ra-field"><label for="ra-name">${esc(t("name"))}</label><input id="ra-name" name="name" type="text" autocomplete="name" maxlength="60"></div>` : ""}
                    <div class="ra-field"><label for="ra-email">${esc(t("email"))}</label><input id="ra-email" name="email" type="email" autocomplete="email" inputmode="email"></div>
                    <div class="ra-field"><label for="ra-pass">${esc(t("password"))}</label><input id="ra-pass" name="password" type="password" autocomplete="${up ? "new-password" : "current-password"}">
                        <button type="button" class="ra-eye" data-ra="eye" aria-label="${esc(t("show"))}"><i class="fa-solid fa-eye"></i></button>
                        ${up ? `<div class="ra-strength"><i></i><i></i><i></i><span id="ra-strength-label"></span></div><p class="ra-hint">${esc(t("passHint"))}</p>` : ""}
                    </div>
                    ${up ? `<label class="ra-check"><input type="checkbox" id="ra-news"><span>${esc(t("newsOpt"))}</span></label>` : ""}
                    <p class="ra-msg" id="ra-msg" role="alert"></p>
                    <button class="ra-submit" type="submit">${esc(up ? t("btnUp") : t("btnIn"))}</button>
                    ${up ? "" : `<button type="button" class="ra-link" data-ra="forgot">${esc(t("forgot"))}</button>`}
                </form>
                <div class="ra-note"><i class="fa-solid fa-circle-info"></i><span>${esc(t("noteLimit", { l: limitNow() }))}</span></div>
            </div>
        </div>`;
    }

    function openAuth(m, opts) {
        ensureModal();
        if (pending) pending(null);
        mode = m === "up" ? "up" : "in"; modal.__opts = opts || {};
        modal.innerHTML = authHTML(modal.__opts); open();
        if (window.RAOUTE_GOOGLE_CLIENT_ID) loadGsi().catch(() => {}); // preload so the popup opens inside the click
        setTimeout(() => { const f = $(mode === "up" ? "#ra-name" : "#ra-email", modal); f && f.focus(); }, 60);
        return new Promise(res => { pending = res; });
    }
    const setMsg = (s) => { const m = $("#ra-msg", modal); if (m) m.textContent = s || ""; };
    const markErr = (id, on = true) => { const f = $("#" + id, modal); f && f.closest(".ra-field").classList.toggle("err", on); };

    function strengthOf(p) {
        let s = 0; if (p.length >= 8) s++; if (p.length >= 12 && /[a-z]/.test(p) && /[A-Z]/.test(p)) s++; if (/\d/.test(p) && /[^A-Za-z0-9]|[A-Z]/.test(p)) s++;
        return p.length < 8 ? Math.min(s, 1) : Math.max(s, 1);
    }
    function onInput(e) {
        if (e.target.closest(".ra-field")) { e.target.closest(".ra-field").classList.remove("err"); setMsg(""); }
        if (e.target.id === "ra-pass" && mode === "up") {
            const s = e.target.value ? strengthOf(e.target.value) : 0;
            const colors = ["", "#e5374f", "#ffb020", "#12b5a6"];
            modal.querySelectorAll(".ra-strength i").forEach((b, i) => { b.style.background = i < s ? colors[s] : ""; });
            const l = $("#ra-strength-label", modal); if (l) l.textContent = s ? t(["", "weak", "ok", "strong"][s]) : "";
        }
    }

    async function onModalClick(e) {
        const a = e.target.closest("[data-ra]"); if (!a) return;
        const act = a.dataset.ra;
        if (act === "close") return closeModal(null);
        if (act === "mode-in" || act === "mode-up") { mode = act === "mode-up" ? "up" : "in"; modal.innerHTML = authHTML(modal.__opts); return; }
        if (act === "forgot") return toast(t("forgotSoon"));
        if (act === "eye") {
            const i = $("#ra-pass", modal), show = i.type === "password";
            i.type = show ? "text" : "password";
            a.innerHTML = `<i class="fa-solid ${show ? "fa-eye-slash" : "fa-eye"}"></i>`; a.setAttribute("aria-label", t(show ? "hide" : "show")); return;
        }
        if (act === "google") {
            if (busy) return;
            if (!window.RAOUTE_GOOGLE_CLIENT_ID) return setMsg(t("errGoogleCfg"));
            busy = true; setMsg("");
            try {
                await loadGsi();
                const p = await googleProfile();
                let existed;
                if (backendUrl()) { const d = await call("google", { accessToken: p.__at }); applyMe(d); existed = !d.created; }
                else existed = upsertGoogle(p);
                finishLogin(existed);
            } catch (err) { setMsg(t("errGoogle")); }
            busy = false;
        }
    }

    async function onSubmit(e) {
        e.preventDefault(); if (busy) return;
        const up = mode === "up";
        const name = up ? ($("#ra-name", modal).value || "").trim() : "";
        const email = ($("#ra-email", modal).value || "").trim().toLowerCase();
        const pw = $("#ra-pass", modal).value || "";
        ["ra-name", "ra-email", "ra-pass"].forEach(id => markErr(id, false));
        if (up && name.length < 1) { markErr("ra-name"); return setMsg(t("errName")); }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { markErr("ra-email"); return setMsg(t("errEmail")); }
        if (pw.length < 8) { markErr("ra-pass"); return setMsg(up ? t("errPass") : t("errBad")); }
        const btn = $(".ra-submit", modal); busy = true; btn.disabled = true; setMsg("");
        try {
            if (up) await signUp(name, email, pw, !!($("#ra-news", modal) && $("#ra-news", modal).checked)); else await signIn(email, pw);
            finishLogin(!up);
        } catch (err) {
            const m = err.code ? ({ EXISTS: "exists", LOCKED: "locked", net: "net" }[err.code] || "bad") : err.message;
            setMsg(m === "exists" ? t("errExists") : m === "crypto" ? t("errCrypto") : m === "locked" ? t("errLocked") : m === "net" ? t("errNet") : t("errBad"));
            if (m === "exists") markErr("ra-email");
            btn.disabled = false;
        }
        busy = false;
    }
    function finishLogin(returning) {
        const u = user();
        syncUI(); emit("login");
        toast(t(returning ? "hello" : "hi", { name: (u.name || "").split(" ")[0] || u.name }));
        closeModal(u);
    }

    /* ------------------------------------------------------------------ small dialogs (limit reached / last trip) */
    function dialog({ icon, title, body, primary, secondary }) {
        ensureModal();
        if (pending) pending(null);
        modal.innerHTML = `<div class="ra-backdrop" data-ra="dlg-no"></div><div class="ra-panel ra-small">
            <div class="ra-ico"><i class="fa-solid ${icon}"></i></div><h3>${esc(title)}</h3><p>${esc(body)}</p>
            <div class="ra-btn-row">${secondary ? `<button type="button" data-ra="dlg-no">${esc(secondary)}</button>` : ""}<button type="button" class="primary" data-ra="dlg-yes">${esc(primary)}</button></div></div>`;
        open();
        $("[data-ra=dlg-yes]", modal).focus();
        return new Promise(res => {
            const handler = (e) => {
                const a = e.target.closest("[data-ra]"); if (!a || !/^dlg-/.test(a.dataset.ra)) return;
                modal.removeEventListener("click", handler); pending = null;
                modal.classList.remove("open"); document.documentElement.style.overflow = "";
                res(a.dataset.ra === "dlg-yes");
            };
            modal.addEventListener("click", handler);
            pending = () => { modal.removeEventListener("click", handler); res(false); };
        });
    }

    /* The one call a page makes before building an itinerary */
    async function gate() {
        if (!user()) { const u = await openAuth("up", { reason: true }); if (!u) return false; }
        if (backendUrl()) { try { const d = await call("usage"); srv.usage = { ...d.usage, at: Date.now() }; saveSrv(); syncUI(); } catch (e) { if (e.code === "AUTH") return gate(); } }
        const u = usage();
        if (u.remaining <= 0) { await dialog({ icon: "fa-hourglass-half", title: t("limitTitle"), body: t("limitBody", { l: limitNow(), t: fmtDur(u.resetsInMs) }), primary: t("gotIt") }); return false; }
        if (u.remaining === 1) return dialog({ icon: "fa-bolt", title: t("lastTitle"), body: t("lastBody"), primary: t("cont"), secondary: t("cancel") });
        return true;
    }

    /* ------------------------------------------------------------------ page integration: avatar, menu, quota pill */
    const orig = new WeakMap();
    function setAvatar(el, u) {
        if (!el) return;
        if (!orig.has(el)) orig.set(el, el.innerHTML);
        if (!u) { el.innerHTML = orig.get(el); return; }
        el.innerHTML = u.picture
            ? `<img class="ra-pic" src="${esc(u.picture)}" alt="" referrerpolicy="no-referrer" data-no-i18n>`
            : `<span class="ra-ini" data-no-i18n>${esc((u.name || u.email || "?").trim().charAt(0))}</span>`;
    }
    function syncMenu() {
        const u = user(), use = usage();
        setAvatar($("#account-avatar-btn"), u); setAvatar($(".account-dropdown-header .avatar-lg"), u);
        const name = $(".account-dropdown-header .who .name"), sub = $(".account-dropdown-header .who .sub");
        [[name, u && u.name, "Guest traveler"], [sub, u && u.email, "Sign in to save trips across devices"]].forEach(([el, val, fallback]) => {
            if (!el) return;
            if (val) { el.setAttribute("data-no-i18n", ""); el.textContent = val; }
            else if (el.hasAttribute("data-no-i18n")) { el.removeAttribute("data-no-i18n"); el.textContent = fallback; }
        });
        const header = $(".account-dropdown-header");
        let row = $("[data-ra-usage]");
        if (header && !row) { row = document.createElement("div"); row.className = "ra-usage-row"; row.setAttribute("data-ra-usage", ""); row.setAttribute("data-no-i18n", ""); header.insertAdjacentElement("afterend", row); }
        if (row) {
            row.hidden = !u;
            row.innerHTML = `<div><span>${esc(t("tripsToday"))}</span><span>${use.used}/${use.limit}</span></div><div class="ra-bar"><i style="width:${Math.min(100, use.used / use.limit * 100)}%"></i></div>`;
        }
        const item = $(".account-dropdown .dropdown-item.accent");
        if (item) {
            item.removeAttribute("data-soon"); item.setAttribute("data-ra-auth", ""); item.setAttribute("href", "#");
            item.innerHTML = `<i class="fa-solid ${u ? "fa-right-from-bracket" : "fa-right-to-bracket"}"></i><span data-no-i18n>${esc(u ? t("signOut") : t("signIn"))}</span>`;
        }
    }
    function syncQuota() {
        const btn = $("#generate-trip-btn"); if (!btn) return;
        let pill = $("[data-ra-quota]");
        if (!pill) { pill = document.createElement("div"); pill.setAttribute("data-ra-quota", ""); pill.setAttribute("data-no-i18n", ""); btn.insertAdjacentElement("beforebegin", pill); }
        const u = user(), use = usage();
        if (!u) { pill.className = "ra-quota guest"; pill.innerHTML = `<i class="fa-solid fa-user-lock"></i><span>${esc(t("guestPill", { l: limitNow() }))}</span>`; pill.onclick = () => openAuth("in", { reason: true }); return; }
        pill.onclick = null;
        pill.className = "ra-quota" + (use.remaining <= 1 ? " low" : "");
        const pips = Array.from({ length: use.limit }, (_, i) => `<b class="${i < use.remaining ? "on" : ""}"></b>`).join("");
        pill.innerHTML = `<div class="ra-pips">${pips}</div><span>${esc(use.remaining === 1 ? t("leftOne", { l: limitNow() }) : t("left", { n: use.remaining, l: LIMIT }))}</span>`;
    }
    function syncUI() { syncMenu(); syncQuota(); }

    document.addEventListener("click", (e) => {
        const a = e.target.closest("[data-ra-auth]"); if (!a) return;
        e.preventDefault();
        $("#account-dropdown") && $("#account-dropdown").classList.remove("open");
        $("#account-dropdown-backdrop") && $("#account-dropdown-backdrop").classList.remove("open");
        if (user()) signOut(); else openAuth("in");
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && modal && modal.classList.contains("open")) closeModal(null); });
    let settingsTimer = 0;
    document.addEventListener("raoute:settings-changed", (e) => {
        const type = e.detail && e.detail.type;
        if (!["lang", "currency", "temp"].includes(type) || !backendUrl() || !getToken()) return;
        clearTimeout(settingsTimer);
        settingsTimer = setTimeout(() => {
            const st = (window.RaouteSettings && RaouteSettings.state) || {};
            call("profile", { profile: { lang: st.lang, currency: st.currency, tempUnit: st.temp } }).then(d => { if (srv) { srv.user = d.user; saveSrv(); } }).catch(() => {});
        }, 2000);
    });
    document.addEventListener("raoute:settings-changed", (e) => {
        if (e.detail && e.detail.type === "lang") { syncUI(); if (modal && modal.classList.contains("open") && $(".ra-form", modal) && !busy) { modal.innerHTML = authHTML(modal.__opts); } }
    });
    window.addEventListener("storage", (e) => {
        if (e.key === LS.srv) srv = rd(LS.srv, null);
        if ([LS.session, LS.usage, LS.srv, LS.token].includes(e.key)) { syncUI(); emit("sync"); }
    });

    function signOut() {
        if (backendUrl() && getToken()) call("logout").catch(() => {});
        try { localStorage.removeItem(LS.session); localStorage.removeItem(LS.token); localStorage.removeItem(LS.srv); } catch { /* ignore */ }
        srv = null; syncUI(); emit("logout"); toast(t("out"));
    }

    const cloud = {
        backend: () => !!backendUrl(),
        profile: () => (srv && srv.user) || null,
        limits: () => ({ daily: limitNow(), trips: (srv && srv.limits && srv.limits.trips) || 3 }),
        tripCount: () => (srv && srv.tripCount) || 0,
        refresh: refreshMe,
        diagnose,
        toast, dialog,
        async updateProfile(patch) { needCloud(); const d = await call("profile", { profile: patch }); srv.user = d.user; saveSrv(); syncUI(); emit("profile"); return d.user; },
        async remember(prefs, homeCity) { if (!backendUrl() || !getToken()) return null; const d = await call("remember", { prefs, homeCity }); if (srv) { srv.user = d.user; saveSrv(); } return d.user; },
        async saveTrip(payload) { needCloud(); const d = await call("tripSave", payload); srv.tripCount = d.tripCount; saveSrv(); emit("trips"); return d; },
        async listTrips() { needCloud(); return (await call("tripList")).trips; },
        async getTrip(id) { needCloud(); return call("tripGet", { tripId: id }); },
        async deleteTrip(id) { needCloud(); const d = await call("tripDelete", { tripId: id }); srv.tripCount = d.tripCount; saveSrv(); emit("trips"); return d; },
        async sendFeedback(payload) { needCloud(); return call("feedback", payload); },
        async deleteAccount(confirmEmail) { needCloud(); await call("deleteAccount", { confirm: confirmEmail }); dropSession(); }
    };
    window.RaouteAuth = { user, openAuth, signOut, usage, gate, consumeTrip, limit: LIMIT, ...cloud };

    const boot = () => {
        if (backendUrl() && !URL_SHAPE.test(backendUrl())) console.warn(`[Raoute] RAOUTE_BACKEND_URL doesn't look like a Web app URL (expected https://script.google.com/macros/s/<id>/exec): ${backendUrl()}`);
        syncUI(); setInterval(syncQuota, 60000);
        refreshMe(); //cloud mode: confirm the saved login and fetch today's usage
        document.addEventListener("visibilitychange", () => { if (!document.hidden) refreshMe(); });
    };
    document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", boot) : boot();
})();