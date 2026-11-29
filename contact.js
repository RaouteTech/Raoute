/* Raoute – Upgrade 14: Contact page + support chatbot.
   Flow: greeting -> answers common questions (AI, with a built-in FAQ as backup) -> "any feedback?"
   -> yes: must be signed in (auth.js) -> feedback form -> sent by email to the address below.

   Sending: a static site can't send email by itself, so the form posts to FormSubmit (https://formsubmit.co),
   a free relay. The FIRST message makes FormSubmit email you an activation link — click it once and every
   later message arrives in your inbox. To use your own service instead, set window.RAOUTE_FEEDBACK_ENDPOINT
   in config.js (it receives the same JSON). If sending fails, the visitor's mail app opens with the text pre-filled. */
(() => {
    "use strict";
    const EMAIL = "kara01062009@gmail.com";
    const $ = (s, r = document) => r.querySelector(s);
    const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const lang = () => { try { return (window.RaouteSettings && RaouteSettings.state.lang) || "en"; } catch { return "en"; } };

    /* ------------------------------------------------------------------ texts */
    const T = {
        en: {
            title: "Contact", titleGrad: "us", subtitle: "Get in touch with the right person",
            chatTitle: "Chat with us", chatSub: "Questions about Raoute? Feedback? Our assistant answers instantly, any time.", chatCta: "Start a conversation with us!",
            c1t: "Media / Creator contacts", c1d: "For all press and creator enquiries, please write to Kara, Raoute's founder.",
            c2t: "Partnership contacts", c2d: "Would you like to add your supply to Raoute or build your own travel solution? Let's talk.",
            c3t: "Booking & Trip help", c3d: "For trouble with an itinerary or urgent travel questions. Bookings are completed on the partner's own website, so for payments or tickets please also contact that provider.",
            c4t: "Others", c4d: "For general enquiries, please contact us at",
            s1: "Raoute – Media / Creator", s2: "Raoute – Partnership", s3: "Raoute – Booking & Trip help", s4: "Raoute – General enquiry",
            botName: "Raoute Assistant", botStatus: "AI assistant · replies instantly", botFoot: "AI-assisted answers. For anything important, email us.", placeholder: "Type your question...",
            hello: "Hi! I'm the Raoute assistant. I can answer questions about planning trips, the food tour, accounts and limits. What would you like to know?",
            qs: ["How does Raoute work?", "What is the daily limit?", "How does the food tour work?", "Can I change flights or hotels?", "Is Raoute free?"],
            chipMore: "Ask something else", chipDone: "That's all", askMore: "Sure, what else would you like to know?",
            askFeedback: "Before you go: do you have any feedback or suggestions for Raoute? Ideas, bugs, anything — we read everything.",
            chipYes: "Yes, I have feedback", chipNo: "No, thanks", fbNo: "No problem, thanks for stopping by! You can open this chat again any time.",
            needLogin: "I'd love to hear it! To send feedback you need to be signed in, so we know who it's from and can answer you. It only takes a moment.",
            chipSignin: "Sign in / Create account", noLogin: "You need to sign in to send feedback. Want to try again?",
            authMissing: "Sign-in isn't available right now. Please email us directly at {e}.",
            formIntro: "Great, tell us what's on your mind:", kinds: { idea: "Idea", bug: "Bug", praise: "Praise", other: "Other" }, rate: "Rating (optional)",
            fbPlaceholder: "Write your feedback here (at least 10 characters)...", signedAs: "Signed in as {n} · {e}", send: "Send feedback", sending: "Sending...",
            errShort: "Please write at least 10 characters.", errWait: "You just sent feedback. Please wait a minute before sending another.",
            sent: "Thank you, {name}! Your feedback was sent to the Raoute team.", sentMail: "Your mail app should now be open with your message ready. Just press send. Thank you!",
            thinking: "Sorry, I couldn't reach the assistant just now.", fallback: "I'm not sure about that one. You can write to {e} and Kara will help you personally.",
            openFb: "Of course! Let me open the feedback form for you.", glad: "Glad I could help!"
        },
        vi: {
            title: "Liên hệ", titleGrad: "với chúng tôi", subtitle: "Kết nối đúng người bạn cần gặp",
            chatTitle: "Trò chuyện với chúng tôi", chatSub: "Thắc mắc về Raoute? Muốn góp ý? Trợ lý của chúng tôi trả lời ngay, mọi lúc.", chatCta: "Bắt đầu trò chuyện!",
            c1t: "Báo chí / Nhà sáng tạo nội dung", c1d: "Mọi yêu cầu về báo chí và hợp tác nội dung, vui lòng liên hệ Kara, người sáng lập Raoute.",
            c2t: "Hợp tác kinh doanh", c2d: "Bạn muốn đưa dịch vụ của mình lên Raoute hoặc xây giải pháp du lịch riêng? Hãy trao đổi với chúng tôi.",
            c3t: "Hỗ trợ đặt chỗ & chuyến đi", c3d: "Khi gặp trục trặc với lịch trình hoặc cần hỗ trợ du lịch gấp. Việc đặt chỗ được hoàn tất trên website của đối tác, nên với thanh toán hoặc vé, bạn cũng hãy liên hệ nhà cung cấp đó.",
            c4t: "Khác", c4d: "Với các thắc mắc chung, vui lòng liên hệ qua",
            s1: "Raoute – Báo chí / Nội dung", s2: "Raoute – Hợp tác", s3: "Raoute – Hỗ trợ đặt chỗ & chuyến đi", s4: "Raoute – Thắc mắc chung",
            botName: "Trợ lý Raoute", botStatus: "Trợ lý AI · trả lời ngay", botFoot: "Câu trả lời do AI hỗ trợ. Việc quan trọng, hãy gửi email cho chúng tôi.", placeholder: "Nhập câu hỏi của bạn...",
            hello: "Xin chào! Mình là trợ lý của Raoute. Mình có thể giải đáp về cách lên kế hoạch chuyến đi, food tour, tài khoản và giới hạn sử dụng. Bạn muốn biết điều gì?",
            qs: ["Raoute hoạt động thế nào?", "Giới hạn mỗi ngày là gì?", "Food tour hoạt động ra sao?", "Có đổi được chuyến bay hay khách sạn không?", "Raoute có miễn phí không?"],
            chipMore: "Hỏi điều khác", chipDone: "Hết rồi", askMore: "Được thôi, bạn muốn biết thêm điều gì?",
            askFeedback: "Trước khi bạn đi: bạn có góp ý hay đề xuất nào cho Raoute không? Ý tưởng, lỗi, bất cứ điều gì, chúng tôi đều đọc.",
            chipYes: "Có, mình muốn góp ý", chipNo: "Không, cảm ơn", fbNo: "Không sao, cảm ơn bạn đã ghé qua! Bạn có thể mở lại khung chat này bất cứ lúc nào.",
            needLogin: "Rất mong nhận được góp ý của bạn! Để gửi góp ý, bạn cần đăng nhập để chúng tôi biết là của ai và phản hồi lại. Chỉ mất một chút thời gian thôi.",
            chipSignin: "Đăng nhập / Tạo tài khoản", noLogin: "Bạn cần đăng nhập để gửi góp ý. Thử lại nhé?",
            authMissing: "Hiện chưa thể đăng nhập. Vui lòng gửi email trực tiếp tới {e}.",
            formIntro: "Tuyệt, hãy cho chúng tôi biết bạn nghĩ gì:", kinds: { idea: "Ý tưởng", bug: "Lỗi", praise: "Khen ngợi", other: "Khác" }, rate: "Đánh giá (không bắt buộc)",
            fbPlaceholder: "Viết góp ý của bạn ở đây (ít nhất 10 ký tự)...", signedAs: "Đăng nhập với {n} · {e}", send: "Gửi góp ý", sending: "Đang gửi...",
            errShort: "Vui lòng viết ít nhất 10 ký tự.", errWait: "Bạn vừa gửi góp ý. Vui lòng chờ một phút trước khi gửi tiếp.",
            sent: "Cảm ơn {name}! Góp ý của bạn đã được gửi tới đội ngũ Raoute.", sentMail: "Ứng dụng email của bạn sẽ mở ra với nội dung có sẵn. Chỉ cần bấm gửi. Cảm ơn bạn!",
            thinking: "Xin lỗi, mình chưa kết nối được với trợ lý lúc này.", fallback: "Mình chưa chắc về câu này. Bạn có thể viết cho {e}, Kara sẽ hỗ trợ bạn trực tiếp.",
            openFb: "Tất nhiên rồi! Mình mở khung góp ý cho bạn nhé.", glad: "Rất vui vì đã giúp được bạn!"
        },
        es: {
            title: "Contacta", titleGrad: "con nosotros", subtitle: "Ponte en contacto con la persona adecuada",
            chatTitle: "Chatea con nosotros", chatSub: "¿Dudas sobre Raoute? ¿Comentarios? Nuestro asistente responde al instante, a cualquier hora.", chatCta: "¡Empieza una conversación!",
            c1t: "Prensa / Creadores", c1d: "Para consultas de prensa y creadores, escribe a Kara, fundador de Raoute.",
            c2t: "Alianzas", c2d: "¿Quieres añadir tu oferta a Raoute o crear tu propia solución de viajes? Hablemos.",
            c3t: "Ayuda con reservas y viajes", c3d: "Para problemas con un itinerario o consultas urgentes de viaje. Las reservas se completan en la web del socio, así que para pagos o billetes contacta también con ese proveedor.",
            c4t: "Otros", c4d: "Para consultas generales, escríbenos a",
            s1: "Raoute – Prensa / Creadores", s2: "Raoute – Alianzas", s3: "Raoute – Ayuda con reservas y viajes", s4: "Raoute – Consulta general",
            botName: "Asistente de Raoute", botStatus: "Asistente IA · responde al instante", botFoot: "Respuestas asistidas por IA. Para algo importante, escríbenos.", placeholder: "Escribe tu pregunta...",
            hello: "¡Hola! Soy el asistente de Raoute. Puedo responder sobre cómo planificar viajes, el tour gastronómico, las cuentas y los límites. ¿Qué te gustaría saber?",
            qs: ["¿Cómo funciona Raoute?", "¿Cuál es el límite diario?", "¿Cómo funciona el tour gastronómico?", "¿Puedo cambiar vuelos u hoteles?", "¿Raoute es gratis?"],
            chipMore: "Preguntar otra cosa", chipDone: "Eso es todo", askMore: "Claro, ¿qué más te gustaría saber?",
            askFeedback: "Antes de irte: ¿tienes algún comentario o sugerencia para Raoute? Ideas, errores, lo que sea: lo leemos todo.",
            chipYes: "Sí, tengo comentarios", chipNo: "No, gracias", fbNo: "¡Sin problema, gracias por pasar! Puedes abrir este chat cuando quieras.",
            needLogin: "¡Me encantaría oírlo! Para enviar comentarios debes iniciar sesión, así sabemos de quién es y podemos responderte. Solo toma un momento.",
            chipSignin: "Iniciar sesión / Crear cuenta", noLogin: "Debes iniciar sesión para enviar comentarios. ¿Lo intentas otra vez?",
            authMissing: "El inicio de sesión no está disponible ahora. Escríbenos directamente a {e}.",
            formIntro: "Genial, cuéntanos qué piensas:", kinds: { idea: "Idea", bug: "Error", praise: "Elogio", other: "Otro" }, rate: "Valoración (opcional)",
            fbPlaceholder: "Escribe aquí tus comentarios (mínimo 10 caracteres)...", signedAs: "Sesión iniciada como {n} · {e}", send: "Enviar comentarios", sending: "Enviando...",
            errShort: "Escribe al menos 10 caracteres.", errWait: "Acabas de enviar comentarios. Espera un minuto antes de enviar otros.",
            sent: "¡Gracias, {name}! Tus comentarios se enviaron al equipo de Raoute.", sentMail: "Tu aplicación de correo debería abrirse con el mensaje listo. Solo pulsa enviar. ¡Gracias!",
            thinking: "Lo siento, no pude contactar con el asistente ahora.", fallback: "No estoy seguro de eso. Puedes escribir a {e} y Kara te ayudará personalmente.",
            openFb: "¡Claro! Te abro el formulario de comentarios.", glad: "¡Me alegra haber ayudado!"
        }
    };
    const t = (k, v = {}) => String((T[lang()] || T.en)[k] ?? T.en[k] ?? k).replace(/\{(\w+)\}/g, (_, x) => (v[x] != null ? v[x] : "{" + x + "}"));

    /* What the assistant knows (it must not go beyond this) */
    const KNOWLEDGE = `You are "Raoute Assistant", the support chatbot on the Contact page of Raoute, an AI travel companion web app. Answer using ONLY the facts below. If the answer is not covered, say you are not sure and suggest emailing ${EMAIL}. Never invent features, prices, policies or promises. Keep replies short (2-5 sentences), warm, in plain text (no markdown, no bullet symbols).

FACTS ABOUT RAOUTE
- Raoute turns a normal chat into a real day-by-day itinerary. Open "New Itinerary", then chat: destination, where you travel from, who is coming, dates, and what you are after. The assistant may also ask about the purpose of the trip and how you feel (energy, arrival time, food, budget) to make the plan personal.
- When the 5 checklist items are filled, press "Generate my trip". It builds an hour-by-hour itinerary: flights, a hotel, and each day's timeline with sights, meals, hotel check-in and rest times.
- Editing: on every place you can Change it (AI alternatives for the same time slot), Delete it, or Add Experience. You can also change the hotel (filter by budget, stars, amenities), change flights (other airlines and routes, with a link to book on the airline's own website), see transport company info (e.g. Uber, Grab, Green SM), and press Start journey to navigate stop by stop in Google Maps. A trip map shows a dot for every place by city, day and type.
- Prices, times, opening hours and availability are AI estimates for planning. Raoute does not sell tickets or take payments; booking links go to the partner or official airline website. Always check details before booking.
- Vietnam Food Tour: choose a city (Ho Chi Minh City, Hanoi, Da Nang, Da Lat, Hai Phong, Vung Tau) and number of days to get a morning-to-midnight plan of famous eateries, with a map; drag and drop to rearrange.
- Accounts: sign in with email or Google (free). Each account can create up to ${window.RAOUTE_DAILY_LIMIT || 5} itineraries per day; the limit resets at midnight (local time) and the remaining count is shown next to "Generate my trip". You can chat without an account, but you must sign in to generate a trip. Account data is stored in your browser for now.
- Not available yet (coming soon): saved trips and My Trips / My Bookings across devices, live flight and hotel pricing, more destinations. Raoute works best for destinations in the USA and Vietnam.
- Settings: the language (English, Vietnamese, Spanish), currency, temperature unit, and light/dark mode are in the account menu.
- Contact: email ${EMAIL}. Feedback can be sent through this chat after signing in.
- Raoute cannot handle refunds, payments, bookings or cancellations itself; those go through the provider.

OUTPUT
Reply ONLY with a JSON object: {"reply": string, "intent": "question" | "feedback" | "done"}
- "feedback": the visitor wants to give feedback, a suggestion, an idea, a complaint, or report a bug. Reply with one short line saying you'll open the feedback form (do NOT collect the feedback yourself).
- "done": the visitor has no more questions or says thanks/bye. Reply with one short friendly line.
- otherwise "question".
Reply in the language the visitor writes in.`;

    /* Built-in answers, used only when the AI can't be reached */
    const FAQ = [
        { re: /(daily|limit|per day|5 |five|giới hạn|mỗi ngày|límite|al día)/i, a: { en: "Each account can create up to 5 itineraries per day. The counter resets at midnight and is shown next to the Generate button.", vi: "Mỗi tài khoản được tạo tối đa 5 lịch trình mỗi ngày. Bộ đếm làm mới lúc nửa đêm và hiển thị cạnh nút Generate.", es: "Cada cuenta puede crear hasta 5 itinerarios al día. El contador se reinicia a medianoche y aparece junto al botón Generate." } },
        { re: /(food|tour|ẩm thực|món|gastron|comida)/i, a: { en: "The Vietnam Food Tour lets you pick a city (Ho Chi Minh City, Hanoi, Da Nang, Da Lat, Hai Phong or Vung Tau) and a number of days, then gives you a morning-to-midnight plan of famous eateries you can rearrange by drag and drop.", vi: "Food Tour Việt Nam cho bạn chọn thành phố (TP.HCM, Hà Nội, Đà Nẵng, Đà Lạt, Hải Phòng hoặc Vũng Tàu) và số ngày, rồi đưa ra kế hoạch ăn uống từ sáng đến khuya mà bạn có thể kéo thả để sắp xếp.", es: "El Tour Gastronómico de Vietnam te deja elegir una ciudad (Ho Chi Minh, Hanoi, Da Nang, Da Lat, Hai Phong o Vung Tau) y los días, y te da un plan de comidas de la mañana a la medianoche que puedes reordenar arrastrando." } },
        { re: /(flight|hotel|change|chuyến bay|khách sạn|đổi|vuelo|cambiar)/i, a: { en: "Yes. On your itinerary you can change the hotel, change a flight (other airlines and routes, with a link to book on the airline's website), and change, delete or add places on any day.", vi: "Được. Trong lịch trình bạn có thể đổi khách sạn, đổi chuyến bay (hãng và tuyến khác, kèm liên kết đặt vé trên website của hãng), và đổi, xóa hoặc thêm địa điểm ở bất kỳ ngày nào.", es: "Sí. En tu itinerario puedes cambiar el hotel, cambiar un vuelo (otras aerolíneas y rutas, con enlace para reservar en su web) y cambiar, borrar o añadir lugares cualquier día." } },
        { re: /(free|price|cost|pay|miễn phí|giá|gratis|precio)/i, a: { en: "Raoute is free to use with an account, up to 5 itineraries per day. It doesn't take payments; prices shown are estimates and bookings are completed on partner websites.", vi: "Raoute miễn phí khi dùng với tài khoản, tối đa 5 lịch trình mỗi ngày. Raoute không nhận thanh toán; giá hiển thị chỉ là ước tính và việc đặt chỗ hoàn tất trên website đối tác.", es: "Raoute es gratis con una cuenta, hasta 5 itinerarios al día. No procesa pagos; los precios son estimaciones y las reservas se completan en webs de socios." } },
        { re: /(account|sign|login|log in|đăng nhập|tài khoản|cuenta|sesión)/i, a: { en: "You can sign in with email or Google. You can chat without an account, but you need to be signed in to generate a trip or send feedback.", vi: "Bạn có thể đăng nhập bằng email hoặc Google. Bạn trò chuyện được mà không cần tài khoản, nhưng cần đăng nhập để tạo lịch trình hoặc gửi góp ý.", es: "Puedes iniciar sesión con correo o Google. Puedes chatear sin cuenta, pero necesitas iniciar sesión para generar un viaje o enviar comentarios." } },
        { re: /(how|work|hoạt động|cách|cómo|funciona|start|plan)/i, a: { en: "Open New Itinerary and chat about where you're going, who's coming, when, and what you're after. When the checklist is complete, press Generate my trip to get an hour-by-hour itinerary with flights, a hotel, meals and maps.", vi: "Mở New Itinerary và trò chuyện về nơi bạn đến, ai đi cùng, khi nào và bạn muốn gì. Khi checklist đủ, bấm Generate my trip để nhận lịch trình theo từng giờ kèm chuyến bay, khách sạn, bữa ăn và bản đồ.", es: "Abre New Itinerary y cuéntanos adónde vas, con quién, cuándo y qué buscas. Cuando el checklist esté completo, pulsa Generate my trip para obtener un itinerario hora por hora con vuelos, hotel, comidas y mapas." } }
    ];
    const localIntent = (text) => {
        if (/(feedback|suggest|idea|complain|bug|góp ý|ý kiến|đề xuất|phản hồi|sugerencia|comentario|queja)/i.test(text)) return "feedback";
        if (/^\s*(no|nope|nothing|that'?s all|thanks?|thank you|bye|done|không|hết|cảm ơn|tạm biệt|gracias|nada|adiós)\b/i.test(text)) return "done";
        return "question";
    };

    /* ------------------------------------------------------------------ static page text */
    const applyStatic = () => {
        document.querySelectorAll("[data-t]").forEach(el => { el.textContent = t(el.dataset.t); });
        document.querySelectorAll("[data-tp]").forEach(el => { el.placeholder = t(el.dataset.tp); });
        document.querySelectorAll("[data-mail]").forEach(el => {
            el.textContent = EMAIL;
            el.href = `mailto:${EMAIL}?subject=${encodeURIComponent(t("s" + el.dataset.mail.slice(1, 2)))}`;
        });
        document.title = "Raoute — " + t("title") + (lang() === "en" ? "" : " " + t("titleGrad"));
    };
    document.addEventListener("raoute:settings-changed", (e) => { if (e.detail && e.detail.type === "lang") applyStatic(); });
    applyStatic();

    /* ------------------------------------------------------------------ chat */
    const win = $("#cw"), msgs = $("#cw-msgs"), form = $("#cw-input"), field = $("#cw-text"), launcher = $("#cw-launcher");
    const state = { started: false, busy: false, answered: 0, history: [] };
    const scrollDown = () => { msgs.scrollTop = msgs.scrollHeight; };
    const clearChips = () => msgs.querySelectorAll(".cw-chips").forEach(r => r.remove());
    const nl2br = (s) => esc(s).replace(/\n/g, "<br>");
    const AV = '<span class="cw-av"><i class="fa-solid fa-compass"></i></span>';

    const addBot = (text) => { const el = document.createElement("div"); el.className = "cw-msg bot"; el.innerHTML = `${AV}<div class="cw-bubble">${nl2br(text)}</div>`; msgs.appendChild(el); scrollDown(); return el; };
    const addUser = (text) => { const el = document.createElement("div"); el.className = "cw-msg user"; el.innerHTML = `<div class="cw-bubble">${nl2br(text)}</div>`; msgs.appendChild(el); scrollDown(); };
    const addChips = (items) => {
        const row = document.createElement("div"); row.className = "cw-chips";
        items.forEach(({ id, label }) => {
            const b = document.createElement("button"); b.type = "button"; b.className = "cw-chip"; b.textContent = label;
            b.addEventListener("click", () => { row.remove(); onChip(id, label); });
            row.appendChild(b);
        });
        msgs.appendChild(row); scrollDown();
    };
    let typingEl = null;
    const typing = (on) => {
        if (on && !typingEl) { typingEl = document.createElement("div"); typingEl.className = "cw-msg bot cw-typing"; typingEl.innerHTML = `${AV}<div class="cw-bubble"><i></i><i></i><i></i></div>`; msgs.appendChild(typingEl); scrollDown(); }
        if (!on && typingEl) { typingEl.remove(); typingEl = null; }
    };

    const openChat = () => {
        win.classList.add("open"); win.setAttribute("aria-hidden", "false"); launcher.classList.add("hidden");
        if (!state.started) {
            state.started = true;
            addBot(t("hello"));
            addChips((T[lang()].qs || T.en.qs).map((q, i) => ({ id: "q" + i, label: q })));
        }
        setTimeout(() => field.focus(), 120);
    };
    const closeChat = () => { win.classList.remove("open"); win.setAttribute("aria-hidden", "true"); launcher.classList.remove("hidden"); };
    $("#start-chat").addEventListener("click", openChat);
    launcher.addEventListener("click", openChat);
    $("#cw-close").addEventListener("click", closeChat);
    //Arriving from Settings → Feedback (contact.html?chat=1): open the assistant straight away
    if (new URLSearchParams(window.location.search).get("chat") === "1") { history.replaceState(null, "", window.location.pathname); openChat(); }
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && win.classList.contains("open") && !document.querySelector(".ra-modal.open")) closeChat(); });

    /* --- AI answer (with local backup) --- */
    const aiAnswer = async (text) => {
        state.history.push({ role: "user", parts: [{ text }] });
        let result = null;
        try {
            if (typeof RAOUTE_API_URL === "undefined") throw new Error("no api");
            const res = await fetch(RAOUTE_API_URL, {
                method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    contents: state.history.slice(-10),
                    systemInstruction: { parts: [{ text: KNOWLEDGE + (window.RaouteSettings ? RaouteSettings.languageInstruction() : "") }] },
                    generationConfig: { responseMimeType: "application/json" }
                }),
                signal: (AbortSignal.timeout ? AbortSignal.timeout(25000) : undefined)
            });
            const data = await res.json();
            if (!res.ok) throw new Error("api");
            const parsed = JSON.parse(data.candidates[0].content.parts[0].text.replace(/```json|```/g, "").trim());
            const reply = String(parsed.reply || "").trim();
            if (!reply) throw new Error("empty");
            result = { reply, intent: ["feedback", "done"].includes(parsed.intent) ? parsed.intent : "question" };
        } catch {
            const intent = localIntent(text);
            if (intent === "feedback") result = { reply: t("openFb"), intent };
            else if (intent === "done") result = { reply: t("glad"), intent };
            else {
                const hit = FAQ.find(f => f.re.test(text));
                result = { reply: hit ? (hit.a[lang()] || hit.a.en) : t("fallback", { e: EMAIL }), intent: "question" };
            }
        }
        state.history.push({ role: "model", parts: [{ text: JSON.stringify(result) }] });
        return result;
    };

    const ask = async (text) => {
        if (state.busy) return;
        state.busy = true; clearChips(); typing(true);
        const btn = $(".cw-send-btn", win); btn.disabled = true;
        const res = await aiAnswer(text);
        typing(false); btn.disabled = false; state.busy = false;
        addBot(res.reply);
        if (res.intent === "feedback") return startFeedback();
        if (res.intent === "done") return promptFeedback();
        state.answered++;
        addChips([{ id: "more", label: t("chipMore") }, { id: "done", label: t("chipDone") }]);
    };

    const promptFeedback = () => { addBot(t("askFeedback")); addChips([{ id: "fbyes", label: t("chipYes") }, { id: "fbno", label: t("chipNo") }]); };

    /* --- feedback: sign-in required, then the form --- */
    const currentUser = () => { try { return window.RaouteAuth ? RaouteAuth.user() : null; } catch { return null; } };
    const startFeedback = () => {
        const user = currentUser();
        if (!window.RaouteAuth) { addBot(t("authMissing", { e: EMAIL })); return; }
        if (!user) { addBot(t("needLogin")); addChips([{ id: "signin", label: t("chipSignin") }]); return; }
        showForm(user);
    };
    const doSignin = async () => {
        if (!window.RaouteAuth) return addBot(t("authMissing", { e: EMAIL }));
        const u = await RaouteAuth.openAuth("in");
        if (u) showForm(u);
        else { addBot(t("noLogin")); addChips([{ id: "signin", label: t("chipSignin") }, { id: "fbno", label: t("chipNo") }]); }
    };

    const showForm = (user) => {
        const el = document.createElement("div");
        el.className = "cw-msg bot";
        const kinds = T[lang()].kinds;
        el.innerHTML = `${AV}<div class="cw-bubble cw-formwrap">
            <p>${esc(t("formIntro"))}</p>
            <form class="cw-form" novalidate>
                <div class="cw-kinds">${Object.keys(kinds).map((k, i) => `<button type="button" class="cw-kind ${i === 0 ? "active" : ""}" data-kind="${k}">${esc(kinds[k])}</button>`).join("")}</div>
                <div class="cw-stars"><span>${esc(t("rate"))}</span>${[1, 2, 3, 4, 5].map(n => `<button type="button" class="cw-star" data-star="${n}" aria-label="${n}">★</button>`).join("")}</div>
                <textarea maxlength="1500" placeholder="${esc(t("fbPlaceholder"))}"></textarea>
                <div class="cw-form-foot"><small>${esc(t("signedAs", { n: user.name, e: user.email }))}</small><small class="cw-count">0/1500</small></div>
                <button type="submit" class="cw-submit">${esc(t("send"))}</button>
                <p class="cw-form-msg" role="alert"></p>
            </form></div>`;
        msgs.appendChild(el); scrollDown();
        const f = $(".cw-form", el), ta = $("textarea", f), msg = $(".cw-form-msg", f), submit = $(".cw-submit", f);
        let kind = Object.keys(kinds)[0], stars = 0;
        f.addEventListener("click", (e) => {
            const k = e.target.closest(".cw-kind"), s = e.target.closest(".cw-star");
            if (k) { kind = k.dataset.kind; f.querySelectorAll(".cw-kind").forEach(b => b.classList.toggle("active", b === k)); }
            if (s) { stars = stars === +s.dataset.star ? 0 : +s.dataset.star; f.querySelectorAll(".cw-star").forEach(b => b.classList.toggle("on", +b.dataset.star <= stars)); }
        });
        ta.addEventListener("input", () => { $(".cw-count", f).textContent = `${ta.value.length}/1500`; msg.textContent = ""; });
        f.addEventListener("submit", async (e) => {
            e.preventDefault();
            const text = ta.value.trim();
            if (text.length < 10) { msg.textContent = t("errShort"); return; }
            const last = Number(localStorage.getItem("raoute_fb_last") || 0);
            if (Date.now() - last < 60000) { msg.textContent = t("errWait"); return; }
            const u = currentUser();
            if (!u) { msg.textContent = ""; startFeedback(); return; } //signed out in the meantime
            submit.disabled = true; submit.textContent = t("sending");
            const result = await sendFeedback(u, { kind, stars, text });
            try { localStorage.setItem("raoute_fb_last", String(Date.now())); } catch { /* ignore */ }
            f.querySelectorAll("button, textarea").forEach(x => { x.disabled = true; });
            addBot(result === "sent" ? t("sent", { name: (u.name || "").split(" ")[0] || u.name }) : t("sentMail"));
            addChips([{ id: "more", label: t("chipMore") }]);
        });
        setTimeout(() => ta.focus(), 100);
    };

    const sendFeedback = async (user, data) => {
        if (window.RaouteAuth && RaouteAuth.backend && RaouteAuth.backend()) { //cloud mode: saved in the Feedback tab AND emailed by the Apps Script
            try { await RaouteAuth.sendFeedback({ category: data.kind, rating: data.stars ? data.stars + "/5" : "", message: data.text, page: location.href, lang: lang() }); return "sent"; }
            catch { /* fall back to the email relay below */ }
        }
        const subject = `Raoute feedback · ${data.kind}${data.stars ? " · " + data.stars + "★" : ""} · ${user.name}`;
        const payload = {
            _subject: subject, _template: "table", _captcha: "false", _replyto: user.email,
            name: user.name, email: user.email, category: data.kind, rating: data.stars ? data.stars + "/5" : "not given",
            message: data.text, language: lang(), page: location.href, sent_at: new Date().toISOString()
        };
        const endpoint = window.RAOUTE_FEEDBACK_ENDPOINT || `https://formsubmit.co/ajax/${EMAIL}`;
        try {
            const res = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(payload) });
            const json = await res.json().catch(() => ({}));
            if (res.ok && String(json.success) !== "false") return "sent";
        } catch { /* fall through to the mail app */ }
        const body = `${data.text}\n\n— ${user.name} <${user.email}>\nCategory: ${data.kind}${data.stars ? "\nRating: " + data.stars + "/5" : ""}`;
        window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        return "mail";
    };

    /* --- chips + typed text --- */
    function onChip(id, label) {
        addUser(label);
        if (/^q\d+$/.test(id)) return ask(label);
        if (id === "more") { addBot(t("askMore")); return; }
        if (id === "done") return promptFeedback();
        if (id === "fbyes") return startFeedback();
        if (id === "fbno") { addBot(t("fbNo")); addChips([{ id: "more", label: t("chipMore") }]); return; }
        if (id === "signin") return doSignin();
    }
    form.addEventListener("submit", (e) => {
        e.preventDefault();
        const text = field.value.trim();
        if (!text || state.busy) return;
        field.value = ""; clearChips(); addUser(text); ask(text);
    });
})();