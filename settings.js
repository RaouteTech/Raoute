/* settings.js — language / currency / temperature preferences, shared by every page.
   - Language (English / Tiếng Việt / Español): translates the interface in place, and tells the AI
     which language to write trip content in.
   - Currency (USD / VND / EUR): all prices are stored in USD and converted for display.
   - Temperature (°C / °F).
   Choices persist in localStorage. Other scripts use window.RaouteSettings. */
(() => {
    "use strict";
    const root = typeof window !== "undefined" ? window : globalThis;
    const hasDOM = typeof document !== "undefined";

    //-------------------------------------------------- state
    const STORE = { lang: "raoute_lang", currency: "raoute_currency", temp: "raoute_temp", rates: "raoute_rates" };
    const LANGS = {
        en: { name: "English", locale: "en-US", aiName: "English" },
        vi: { name: "Tiếng Việt", locale: "vi-VN", aiName: "Vietnamese" },
        es: { name: "Español", locale: "es-ES", aiName: "Spanish" }
    };
    const CURRENCIES = {
        USD: { symbol: "$", name: "US dollar" },
        VND: { symbol: "₫", name: "Vietnamese dong" },
        EUR: { symbol: "€", name: "Euro" }
    };
    //Used only when the live rate can't be fetched (approximate: EUR/VND was ~30,000 in mid-2026)
    const FALLBACK_RATES = { USD: 1, VND: 26000, EUR: 0.865 };

    const safeGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
    const safeSet = (k, v) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } };

    const state = {
        lang: LANGS[safeGet(STORE.lang)] ? safeGet(STORE.lang) : "en",
        currency: CURRENCIES[safeGet(STORE.currency)] ? safeGet(STORE.currency) : "USD",
        temp: safeGet(STORE.temp) === "F" ? "F" : "C"
    };
    let rates = { ...FALLBACK_RATES };

    const emit = (type) => {
        if (hasDOM) document.dispatchEvent(new CustomEvent("raoute:settings-changed", { detail: { type, state: { ...state } } }));
    };

    //-------------------------------------------------- dictionary  [English, Tiếng Việt, Español]
    const ROWS = [
["Destinations","Điểm đến","Destinos"],
["Occasions","Dịp đặc biệt","Ocasiones"],
["My Trips","Chuyến đi của tôi","Mis viajes"],
["My Bookings","Chỗ tui đã đặt","Mis reservas"],
["New Itinerary","Khám phá thôi","Nuevo itinerario"],
["Account menu","Tài khoản","Menú de la cuenta"],
["Guest traveler","Khách du lịch","Viajero invitado"],
["Sign in to save trips across devices","Đăng nhập để lưu chuyến đi trên mọi thiết bị","Inicia sesión para guardar tus viajes en todos tus dispositivos"],
["Soon","Sắp có","Pronto"],
["My Profile","Hồ sơ của tôi","Mi perfil"],
["Settings","Cài đặt","Ajustes"],
["Dark mode","Chế độ tối","Modo oscuro"],
["Light mode","Chế độ sáng","Modo claro"],
["Currency","Tiền tệ","Moneda"],
["Language","Ngôn ngữ","Idioma"],
["Temperature","Nhiệt độ","Temperatura"],
["About","Giới thiệu","Acerca de"],
["Contact","Liên hệ","Contacto"],
["Terms of service","Điều khoản dịch vụ","Términos del servicio"],
["Sign in","Đăng nhập","Iniciar sesión"],
["FIND THE PERFECT ITINERARY FOR YOU","TÌM LỊCH TRÌNH HOÀN HẢO DÀNH CHO BẠN","ENCUENTRA EL ITINERARIO PERFECTO PARA TI"],
["DISCUSS WITH US NOW!","CHO RAOUTE BIẾT THÊM VỀ BẠN NHA!","¡HABLA CON NOSOTROS AHORA!"],
["Create a 7-day California itinerary for a birthday getaway.","Tạo lịch trình California 7 ngày cho kỳ nghỉ sinh nhật.","Crea un itinerario de 7 días por California para una escapada de cumpleaños."],
["Best 7-day beach vacation itinerary for Miami","Lịch trình nghỉ biển 7 ngày tuyệt nhất ở Miami","El mejor itinerario de 7 días de playa en Miami"],
["Best way to explore New York City without missing top sights","Cách khám phá New York hiệu quả mà không bỏ lỡ điểm nổi bật","La mejor forma de recorrer Nueva York sin perderte los lugares imprescindibles"],
["Washington in 6 days: food, culture & bucket-list stops","Washington trong 6 ngày: ẩm thực, văn hóa & những điểm phải đến","Washington en 6 días: gastronomía, cultura y paradas imprescindibles"],
["4 days in Colorado: Rocky Mountain lakes & alpine hikes","4 ngày ở Colorado: hồ Rocky Mountain & đường mòn núi cao","4 días en Colorado: lagos de las Rocosas y rutas alpinas"],
["4 days in Nevada: Las Vegas strip & desert park drives","4 ngày ở Nevada: Las Vegas Strip & những cung đường sa mạc","4 días en Nevada: Las Vegas Strip y rutas por parques del desierto"],
["Arizona 5 days: Grand Canyon & Sedona red rocks","Arizona 5 ngày: Grand Canyon & đá đỏ Sedona","Arizona en 5 días: Gran Cañón y rocas rojas de Sedona"],
["Intinerary Adapts to You","Lịch trình thích ứng theo bạn","El itinerario se adapta a ti"],
["Itinerary Adapts to You","Lịch trình thích ứng theo bạn","El itinerario se adapta a ti"],
["Pacific Coast Highway & Ocean Sunset Drive","Pacific Coast Highway & hoàng hôn trên biển","Pacific Coast Highway y atardeceres frente al océano"],
["Made for Kara","Dành riêng cho Kara","Hecho para Kara"],
["Miami Beach Vibe & Key West Escape","Biển Miami & chuyến thoát ly Key West","Ambiente de Miami Beach y escapada a Key West"],
["Lights & Grand Canyon Helicopter Tour","Ánh đèn Vegas & tour trực thăng Grand Canyon","Luces de Las Vegas y tour en helicóptero por el Gran Cañón"],
["Skyline, Central Park & Broadway Nights","Đường chân trời, Central Park & đêm Broadway","Skyline, Central Park y noches de Broadway"],
["Live Music & Riverwalk","Nhạc sống & dạo bộ ven sông","Música en vivo y paseo junto al río"],
["Desert Arts & Hot Air Balloon Ride","Nghệ thuật sa mạc & khinh khí cầu","Arte del desierto y paseo en globo aerostático"],
["Historic Monuments & Smithsonian Museum Tour","Di tích lịch sử & tham quan bảo tàng Smithsonian","Monumentos históricos y recorrido por los museos Smithsonian"],
["Oahu Island Hopping & Volcanic Beach Getaway","Khám phá đảo Oahu & bãi biển núi lửa","Recorrido por Oahu y escapada a playas volcánicas"],
["avannah Southern Charm & Historic Streets","Savannah: nét duyên miền Nam & phố cổ lịch sử","Savannah: encanto sureño y calles históricas"],
["Savannah Southern Charm & Historic Streets","Savannah: nét duyên miền Nam & phố cổ lịch sử","Savannah: encanto sureño y calles históricas"],
["Find your next trip","Tìm chuyến đi tiếp theo của bạn","Encuentra tu próximo viaje"],
["Top picks","Nổi bật","Los mejores"],
["West","Miền Tây","Oeste"],["East","Miền Đông","Este"],["South","Miền Nam","Sur"],["Midwest","Trung Tây","Medio Oeste"],
["Coast, wine & sunshine","Bờ biển, rượu vang & nắng vàng","Costa, vino y sol"],
["Hawaii","Hawaii","Hawái"],
["Islands, volcanoes & beaches","Đảo, núi lửa & bãi biển","Islas, volcanes y playas"],
["New York","New York","Nueva York"],
["Skyline, culture & nightlife","Đường chân trời, văn hóa & cuộc sống về đêm","Skyline, cultura y vida nocturna"],
["Beaches, theme parks & nightlife","Bãi biển, công viên giải trí & cuộc sống về đêm","Playas, parques temáticos y vida nocturna"],
["Live music, BBQ & big skies","Nhạc sống, BBQ & bầu trời rộng lớn","Música en vivo, barbacoa y cielos inmensos"],
["Mountains, lakes & hikes","Núi, hồ & đường mòn đi bộ","Montañas, lagos y senderismo"],
["Desert, canyons & red rocks","Sa mạc, hẻm núi & đá đỏ","Desierto, cañones y rocas rojas"],
["Neon lights & desert parks","Đèn neon & công viên sa mạc","Luces de neón y parques del desierto"],
["Washington DC","Washington DC","Washington D. C."],
["History, monuments & museums","Lịch sử, di tích & bảo tàng","Historia, monumentos y museos"],
["Louisiana","Louisiana","Luisiana"],
["Jazz, food & French charm","Jazz, ẩm thực & nét quyến rũ kiểu Pháp","Jazz, comida y encanto francés"],
["Skyline, deep-dish & lakefront","Đường chân trời, pizza deep-dish & bờ hồ","Skyline, pizza deep-dish y frente al lago"],
["Michigan","Michigan","Míchigan"],
["Great Lakes & fall color","Ngũ Đại Hồ & sắc thu","Grandes Lagos y colores de otoño"],
["Celebrations","Lễ kỷ niệm","Celebraciones"],["Family","Gia đình","Familia"],["Couples","Cặp đôi","Parejas"],
["Food & culture","Ẩm thực & văn hóa","Gastronomía y cultura"],["Adventure","Phiêu lưu","Aventura"],
["Nashville Bachelorette Weekend","Cuối tuần tiệc độc thân ở Nashville","Fin de semana de despedida de soltera en Nashville"],
["Celebration","Lễ kỷ niệm","Celebración"],
["New Orleans Mardi Gras Escape","Lễ hội Mardi Gras ở New Orleans","Escapada al Mardi Gras de Nueva Orleans"],
["Orlando Family Theme Park Week","Tuần công viên giải trí gia đình ở Orlando","Semana de parques temáticos en familia en Orlando"],
["Family trip","Chuyến đi gia đình","Viaje en familia"],
["Yellowstone Family Road Trip","Road trip gia đình đến Yellowstone","Viaje por carretera en familia a Yellowstone"],
["Napa Valley Couples Getaway","Kỳ nghỉ cặp đôi ở Thung lũng Napa","Escapada en pareja al Valle de Napa"],
["Romantic","Lãng mạn","Romántico"],
["Charleston Romantic Anniversary","Kỷ niệm lãng mạn ở Charleston","Aniversario romántico en Charleston"],
["Austin Food & Music Weekend","Cuối tuần ẩm thực & âm nhạc ở Austin","Fin de semana de comida y música en Austin"],
["Santa Fe Arts & Cuisine Trip","Chuyến đi nghệ thuật & ẩm thực Santa Fe","Viaje de arte y gastronomía a Santa Fe"],
["Moab Canyon Adventure","Phiêu lưu hẻm núi Moab","Aventura en los cañones de Moab"],
["Grand Teton Backcountry Adventure","Phiêu lưu vùng hoang dã Grand Teton","Aventura en la naturaleza salvaje de Grand Teton"],
["Help me plan a budget-friendly itinerary to Michigan","Giúp tôi lên lịch trình tiết kiệm đến Michigan","Ayúdame a planear un itinerario económico a Míchigan"],
["*Raoute may make mistakes, double-check important information.","*Raoute có thể mắc lỗi, hãy kiểm tra lại các thông tin quan trọng.","*Raoute puede cometer errores; verifica la información importante."],
["Company","Công ty","Empresa"],["Home","Trang chủ","Inicio"],["FAQ","Câu hỏi thường gặp","Preguntas frecuentes"],["Press","Báo chí","Prensa"],
["Product","Sản phẩm","Producto"],["AI Trip Planner","Trợ lý lên lịch trình AI","Planificador de viajes con IA"],
["Legal","Pháp lý","Legal"],["Privacy","Quyền riêng tư","Privacidad"],["Terms","Điều khoản","Términos"],
["Imprint","Thông tin pháp nhân","Aviso legal"],["Cookie settings","Cài đặt cookie","Ajustes de cookies"],
["Top States","Các bang hàng đầu","Estados principales"],["All States","Tất cả các bang","Todos los estados"],
["Plan","Lập kế hoạch","Planificar"],
["Couples Trip Planner","Lên lịch trình cho cặp đôi","Planificador de viajes en pareja"],
["Family Trip Planner","Lên lịch trình cho gia đình","Planificador de viajes en familia"],
["Product by RaTech","Sản phẩm của RaTech","Producto de RaTech"],
["© 2026 Raoute. All rights reserved.","© 2026 Raoute. Bảo lưu mọi quyền.","© 2026 Raoute. Todos los derechos reservados."],
["Scroll to top","Lên đầu trang","Subir al inicio"],
["Raoute — About","Raoute — Giới thiệu","Raoute — Acerca de"],
["About Raoute","Giới thiệu về Raoute","Acerca de Raoute"],
["Your AI travel companion,","Người bạn đồng hành du lịch AI của bạn,","Tu compañero de viaje con IA,"],
["just getting started","vừa mới bắt đầu","apenas empezando"],
["Chat with Raoute","Trò chuyện với Raoute","Chatea con Raoute"],
["This is Raoute's very first day online.","Hôm nay là ngày đầu tiên Raoute lên sóng.","Hoy es el primer día de Raoute en línea."],
["How it works today","Cách hoạt động hiện nay","Cómo funciona hoy"],
["Plan by chatting","Lên kế hoạch bằng trò chuyện","Planifica conversando"],
["A full day-by-day itinerary","Lịch trình đầy đủ theo từng ngày","Un itinerario completo día a día"],
["Interactive maps, place by place","Bản đồ tương tác, từng địa điểm một","Mapas interactivos, lugar por lugar"],
["Edit anything, anytime","Chỉnh sửa mọi thứ, bất cứ lúc nào","Edita lo que quieras, cuando quieras"],
["Who Raoute is for","Raoute dành cho ai","Para quién es Raoute"],
["Families","Gia đình","Familias"],
["Balance sightseeing with downtime, at a pace that works for kids.","Cân bằng giữa tham quan và nghỉ ngơi, với nhịp độ phù hợp cho trẻ em.","Equilibra turismo y descanso, a un ritmo que funcione para los niños."],
["Romantic stops and shared moments, built around what you both enjoy.","Những điểm dừng lãng mạn và khoảnh khắc chung, xây dựng quanh điều cả hai cùng yêu thích.","Paradas románticas y momentos compartidos, pensados en lo que ambos disfrutan."],
["Solo travellers","Du khách một mình","Viajeros en solitario"],
["A flexible plan you can lean on, or wander away from.","Một kế hoạch linh hoạt để bạn dựa vào, hoặc tự do đi chệch khỏi nó.","Un plan flexible en el que apoyarte o del que alejarte."],
["Friend groups","Nhóm bạn bè","Grupos de amigos"],
["One shared itinerary everyone can see, instead of ten group-chat links.","Một lịch trình chung mà ai cũng xem được, thay vì mười đường dẫn trong nhóm chat.","Un itinerario compartido que todos pueden ver, en lugar de diez enlaces en el chat grupal."],
["Road trippers","Người mê road trip","Amantes de los viajes por carretera"],
["Multi-city trips across the US, mapped out leg by leg.","Chuyến đi nhiều thành phố khắp nước Mỹ, vạch rõ từng chặng.","Viajes por varias ciudades de EE. UU., trazados tramo a tramo."],
["What's next","Sắp tới","Lo que viene"],
["Available now","Đã có","Disponible ahora"],
["AI chat trip planning","Lên lịch trình bằng chat AI","Planificación de viajes con chat de IA"],
["Day-by-day itinerary builder","Tạo lịch trình theo từng ngày","Creador de itinerarios día a día"],
["Interactive per-day maps","Bản đồ tương tác theo từng ngày","Mapas interactivos por día"],
["Change / delete / add places","Đổi / xóa / thêm địa điểm","Cambiar / eliminar / añadir lugares"],
["Booking.com & TripAdvisor search links","Liên kết tìm kiếm Booking.com & TripAdvisor","Enlaces de búsqueda de Booking.com y TripAdvisor"],
["Light & dark theme","Giao diện sáng & tối","Tema claro y oscuro"],
["Language, currency & temperature settings","Cài đặt ngôn ngữ, tiền tệ & nhiệt độ","Ajustes de idioma, moneda y temperatura"],
["Coming soon","Sắp ra mắt","Próximamente"],
["Accounts & saved trips","Tài khoản & chuyến đi đã lưu","Cuentas y viajes guardados"],
["Live flight & hotel pricing","Giá vé máy bay & khách sạn trực tiếp","Precios de vuelos y hoteles en tiempo real"],
["Destinations beyond the US","Điểm đến ngoài nước Mỹ","Destinos fuera de EE. UU."],
["Let's plan together.","Cùng lên kế hoạch nhé.","Planifiquemos juntos."],
["Tell me where you're headed, and I'll take it from there.","Hãy cho tôi biết bạn muốn đi đâu, phần còn lại cứ để tôi lo.","Dime a dónde vas y yo me encargo del resto."],
["Raoute — Plan Your Trip","Raoute — Lên kế hoạch chuyến đi","Raoute — Planifica tu viaje"],
["Raoute — Your Itinerary","Raoute — Lịch trình của bạn","Raoute — Tu itinerario"],
["Ask anything...","Hỏi bất cứ điều gì...","Pregunta lo que quieras..."],
["AI-assisted travel service. Check important info.","Dịch vụ du lịch có hỗ trợ AI. Hãy kiểm tra thông tin quan trọng.","Servicio de viajes asistido por IA. Verifica la información importante."],
["Trip checklist","Danh sách chuyến đi","Lista del viaje"],
["Let's shape your trip","Cùng định hình chuyến đi của bạn","Demos forma a tu viaje"],
["Your trip is taking shape","Chuyến đi của bạn đang thành hình","Tu viaje va tomando forma"],
["Your trip is ready to build","Chuyến đi của bạn sẵn sàng để tạo","Tu viaje está listo para crearse"],
["Where to","Đi đâu","A dónde"],
["I'll ask where you'd like to go","Tôi sẽ hỏi bạn muốn đi đâu","Te preguntaré a dónde quieres ir"],
["Where from","Đi từ đâu","Desde dónde"],
["I'll ask where you're setting off from","Tôi sẽ hỏi bạn khởi hành từ đâu","Te preguntaré desde dónde sales"],
["Who's coming","Ai sẽ đi cùng","Quién viene"],
["I'll ask who you're travelling with","Tôi sẽ hỏi bạn đi cùng ai","Te preguntaré con quién viajas"],
["When you'd go","Khi nào đi","Cuándo irías"],
["I'll ask when you'd like to travel","Tôi sẽ hỏi bạn muốn đi khi nào","Te preguntaré cuándo quieres viajar"],
["What you're after","Bạn tìm kiếm điều gì","Qué estás buscando"],
["I'll ask what would make this trip yours","Tôi sẽ hỏi điều gì làm chuyến đi này thật sự của bạn","Te preguntaré qué haría este viaje tuyo"],
["Generate my trip","Tạo chuyến đi của tôi","Generar mi viaje"],
["Building your trip...","Đang tạo chuyến đi của bạn...","Creando tu viaje..."],
["Building your day-by-day itinerary...","Đang tạo lịch trình theo từng ngày...","Creando tu itinerario día a día..."],
["Everything's captured — generate your full day-by-day itinerary now.","Đã đủ thông tin — hãy tạo lịch trình đầy đủ theo từng ngày ngay.","Todo listo: genera ahora tu itinerario completo día a día."],
["Answer the 5 questions on the left and I'll build your full itinerary.","Hãy trả lời 5 câu hỏi bên trái và tôi sẽ tạo lịch trình đầy đủ cho bạn.","Responde las 5 preguntas de la izquierda y crearé tu itinerario completo."],
["Just a sec...","Chờ chút nhé...","Un momento..."],
["Hi, I'm Raoute — where would you like to go?","Xin chào, tôi là Raoute — bạn muốn đi đâu?","Hola, soy Raoute: ¿a dónde te gustaría ir?"],
["Keep chatting","Tiếp tục trò chuyện","Seguir chateando"],
["Loading your itinerary...","Đang tải lịch trình của bạn...","Cargando tu itinerario..."],
["Day title","Tiêu đề ngày","Título del día"],
["Previous day","Ngày trước","Día anterior"],["Next day","Ngày sau","Día siguiente"],
["Close","Đóng","Cerrar"],
["Open in Google Maps","Mở trong Google Maps","Abrir en Google Maps"],
["Full trip route","Toàn bộ lộ trình","Ruta completa del viaje"],
["Trip plan","Kế hoạch chuyến đi","Plan del viaje"],
["Hotel name","Tên khách sạn","Nombre del hotel"],
["Overview","Tổng quan","Resumen"],["Amenities","Tiện nghi","Servicios"],["Rooms","Phòng","Habitaciones"],
["Reviews","Đánh giá","Reseñas"],["Policies","Chính sách","Políticas"],
["Ready to book this stay instead?","Sẵn sàng chọn nơi lưu trú này thay thế?","¿Listo para elegir este alojamiento en su lugar?"],
["Select this hotel","Chọn khách sạn này","Elegir este hotel"],
["Change hotel","Đổi khách sạn","Cambiar hotel"],
["Nightly budget","Ngân sách mỗi đêm","Presupuesto por noche"],
["Star rating","Hạng sao","Categoría de estrellas"],
["Free breakfast","Bữa sáng miễn phí","Desayuno gratis"],["Pool","Hồ bơi","Piscina"],
["Free WiFi","WiFi miễn phí","WiFi gratis"],["Gym","Phòng gym","Gimnasio"],
["Getting around","Di chuyển","Cómo moverse"],
["Transport company","Hãng vận chuyển","Empresa de transporte"],
["Previous photo","Ảnh trước","Foto anterior"],["Next photo","Ảnh sau","Foto siguiente"],
["Depart","Khởi hành","Salida"],["Return","Chuyến về","Regreso"],["Arrive","Đến nơi","Llegada"],
["Transfer","Đưa đón","Traslado"],["Stay","Lưu trú","Alojamiento"],["Itinerary","Lịch trình","Itinerario"],
["Economy Class","Hạng phổ thông","Clase turista"],["Nonstop","Bay thẳng","Directo"],["total","tổng","total"],
["per person","mỗi người","por persona"],["from","từ","desde"],["/ night","/ đêm","/ noche"],["per night","mỗi đêm","por noche"],
["Change","Đổi","Cambiar"],
["Attraction","Điểm tham quan","Atracción"],["Restaurant","Nhà hàng","Restaurante"],["Hotel","Khách sạn","Hotel"],["Place","Địa điểm","Lugar"],
["Trip highlights","Điểm nổi bật của chuyến đi","Lo más destacado del viaje"],
["View full map","Xem toàn bộ bản đồ","Ver mapa completo"],
["Add Experience","Thêm trải nghiệm","Añadir experiencia"],["Add to Trip","Thêm vào chuyến đi","Añadir al viaje"],
["Added to Trip","Đã thêm vào chuyến đi","Añadido al viaje"],["Replace","Thay thế","Reemplazar"],
["Change Place","Đổi địa điểm","Cambiar lugar"],
["No places listed for this day.","Chưa có địa điểm nào cho ngày này.","No hay lugares para este día."],
["Attraction Search","Tìm điểm tham quan","Buscar atracciones"],
["Must-see, food, museums...","Điểm phải đến, ẩm thực, bảo tàng...","Imprescindibles, comida, museos..."],
["AI-suggested places for this day — add as many as you like, or use Change to swap one out.","Các địa điểm AI gợi ý cho ngày này — thêm bao nhiêu tùy thích, hoặc dùng Đổi để thay một nơi.","Lugares sugeridos por la IA para este día: añade los que quieras o usa Cambiar para reemplazar uno."],
["Good to know","Cần biết","Conviene saber"],["Customer reviews","Đánh giá của khách","Opiniones de clientes"],
["Frequently asked questions","Câu hỏi thường gặp","Preguntas frecuentes"],
["Book on Booking.com","Đặt trên Booking.com","Reservar en Booking.com"],["Find on TripAdvisor","Tìm trên TripAdvisor","Buscar en TripAdvisor"],
["Choose your room","Chọn phòng của bạn","Elige tu habitación"],
["Why it fits your search","Vì sao phù hợp với bạn","Por qué encaja con tu búsqueda"],
["Nearest airport","Sân bay gần nhất","Aeropuerto más cercano"],["Languages spoken","Ngôn ngữ sử dụng","Idiomas hablados"],
["Property style","Phong cách chỗ ở","Estilo del alojamiento"],
["What this place offers","Nơi này có gì","Qué ofrece este lugar"],["Not available","Không có","No disponible"],
["No amenity details available.","Chưa có thông tin tiện nghi.","No hay información de servicios."],
["No room options available.","Chưa có lựa chọn phòng.","No hay opciones de habitación."],
["No reviews available.","Chưa có đánh giá.","No hay reseñas."],
["Best fit for your group","Phù hợp nhất với nhóm của bạn","La mejor opción para tu grupo"],
["Breakfast included","Đã gồm bữa sáng","Desayuno incluido"],["No meals included","Không gồm bữa ăn","Sin comidas incluidas"],
["Free cancellation","Hủy miễn phí","Cancelación gratuita"],["Non-refundable","Không hoàn tiền","No reembolsable"],
["Reserve","Đặt phòng","Reservar"],
["Contact & location","Liên hệ & vị trí","Contacto y ubicación"],["The fine print","Điều khoản chi tiết","Letra pequeña"],
["Phone","Điện thoại","Teléfono"],["Website","Trang web","Sitio web"],["Address","Địa chỉ","Dirección"],
["Show 5 more hotels","Hiện thêm 5 khách sạn","Mostrar 5 hoteles más"],
["No hotels match these filters — try loosening them.","Không có khách sạn nào khớp bộ lọc — hãy nới lỏng bộ lọc.","Ningún hotel coincide con estos filtros: prueba a ampliarlos."],
["Company info","Thông tin hãng","Info de la empresa"],["Ride-hailing / taxi service","Dịch vụ gọi xe / taxi","Servicio de transporte / taxi"],
["Booking hotline","Tổng đài đặt xe","Línea de reservas"],["Book a ride","Đặt xe","Reservar un viaje"],["Visit website","Truy cập trang web","Visitar sitio web"],
["We couldn't find a trip to show. Head back and finish chatting with Raoute to generate one.","Chúng tôi không tìm thấy chuyến đi để hiển thị. Hãy quay lại và trò chuyện với Raoute để tạo một chuyến đi.","No encontramos ningún viaje que mostrar. Vuelve y termina de chatear con Raoute para crear uno."],
["Back to planning","Quay lại lập kế hoạch","Volver a planificar"],
["Your Raoute itinerary","Lịch trình Raoute của bạn","Tu itinerario de Raoute"],
["Choose a Currency","Chọn tiền tệ","Elige una moneda"],["Choose language","Chọn ngôn ngữ","Elige idioma"],
["US dollar","Đô la Mỹ","Dólar estadounidense"],["Vietnamese dong","Đồng Việt Nam","Dong vietnamita"],["Euro","Euro","Euro"],
["Exchange rates are approximate and for reference only.","Tỷ giá chỉ mang tính tham khảo, không chính xác tuyệt đối.","Los tipos de cambio son aproximados y solo de referencia."],
["Temperature unit","Đơn vị nhiệt độ","Unidad de temperatura"],["Preferences","Tùy chọn","Preferencias"],
["where you'd like to go","bạn muốn đi đâu","a dónde te gustaría ir"],
["where you're setting off from","bạn khởi hành từ đâu","desde dónde sales"],
["who's coming","ai sẽ đi cùng","quién viene"],
["when you'd go","khi nào bạn đi","cuándo irías"],
["what you're after","bạn đang tìm kiếm điều gì","qué estás buscando"],
["Hi, I'm Raoute. I'm an AI trip planner built to turn \"we should go somewhere\" into a real, day-by-day itinerary — through a normal conversation, not a form. Tell me where you'd like to go, who's coming, and what you're after, and I'll build the trip with you.",
 "Xin chào, tôi là Raoute. Tôi là trợ lý lên lịch trình du lịch AI, giúp biến câu \"mình nên đi đâu đó nhỉ\" thành một lịch trình chi tiết từng ngày — qua một cuộc trò chuyện bình thường, không phải một biểu mẫu. Hãy cho tôi biết bạn muốn đi đâu, ai sẽ đi cùng và bạn đang tìm kiếm điều gì, rồi tôi sẽ cùng bạn xây dựng chuyến đi.",
 "Hola, soy Raoute. Soy un planificador de viajes con IA creado para convertir el \"deberíamos ir a algún sitio\" en un itinerario real, día a día, a través de una conversación normal y no de un formulario. Dime a dónde quieres ir, quién te acompaña y qué estás buscando, y construiré el viaje contigo."],
["No manufactured stats, no \"million trips planned\" — you're genuinely among the first people to try this. Expect a few rough edges, and expect things to move fast from here.",
 "Không có số liệu thổi phồng, không có \"hàng triệu chuyến đi đã được lên kế hoạch\" — bạn thực sự là một trong những người đầu tiên dùng thử. Hãy chuẩn bị tinh thần cho vài điểm chưa hoàn hảo, và cũng hãy mong đợi mọi thứ sẽ tiến nhanh từ đây.",
 "Sin cifras inventadas, sin \"millones de viajes planificados\": eres realmente de las primeras personas en probar esto. Espera algunos detalles por pulir y espera que todo avance rápido a partir de ahora."],
["Raoute asks about your destination, where you're coming from, who's travelling, your dates, and the vibe you're after — then keeps the conversation going until it has what it needs.",
 "Raoute hỏi về điểm đến, nơi bạn xuất phát, ai sẽ đi cùng, ngày đi và phong cách bạn mong muốn — rồi tiếp tục trò chuyện cho đến khi có đủ thông tin cần thiết.",
 "Raoute te pregunta por tu destino, desde dónde sales, quién viaja, tus fechas y el ambiente que buscas, y sigue conversando hasta tener lo que necesita."],
["Once the checklist is complete, Raoute builds a structured trip: a summary, a place to stay, and a themed plan for every day, ready to open and explore.",
 "Khi danh sách kiểm tra hoàn tất, Raoute tạo một chuyến đi có cấu trúc: phần tóm tắt, nơi lưu trú và kế hoạch theo chủ đề cho từng ngày, sẵn sàng để mở ra khám phá.",
 "Cuando la lista está completa, Raoute crea un viaje estructurado: un resumen, un lugar donde alojarte y un plan temático para cada día, listo para abrir y explorar."],
["Open any day to see its stops on a real embedded map, with ratings, hours, addresses, and a quick tip for each one — no extra tab-juggling.",
 "Mở bất kỳ ngày nào để xem các điểm dừng trên bản đồ thật, kèm đánh giá, giờ mở cửa, địa chỉ và một mẹo nhỏ cho từng nơi — không cần mở thêm tab.",
 "Abre cualquier día para ver sus paradas en un mapa real, con valoraciones, horarios, direcciones y un consejo rápido para cada una, sin tener que abrir otras pestañas."],
["Not feeling a stop? Hit Change for AI-picked alternatives, delete it outright, or add new experiences to any day — your itinerary updates instantly.",
 "Không ưng một điểm dừng? Bấm Đổi để xem các lựa chọn thay thế do AI chọn, xóa hẳn, hoặc thêm trải nghiệm mới vào bất kỳ ngày nào — lịch trình cập nhật ngay lập tức.",
 "¿No te convence una parada? Pulsa Cambiar para ver alternativas elegidas por la IA, elimínala o añade nuevas experiencias a cualquier día: tu itinerario se actualiza al instante."],
["Raoute is deliberately simple right now. Here's what's genuinely built today, and what's still on the way.",
 "Hiện tại Raoute được giữ ở mức đơn giản có chủ ý. Dưới đây là những gì thật sự đã hoàn thiện, và những gì vẫn đang trên đường tới.",
 "Por ahora Raoute es sencillo a propósito. Esto es lo que ya está realmente construido y lo que aún está en camino."],
["Wonderful","Tuyệt vời","Maravilloso"],["Excellent","Xuất sắc","Excelente"],["Very Good","Rất tốt","Muy bueno"],
["Good","Tốt","Bueno"],["Exceptional","Đặc biệt xuất sắc","Excepcional"],["Superb","Tuyệt hảo","Magnífico"],
["Premium Economy","Phổ thông đặc biệt","Turista premium"],["Business Class","Hạng thương gia","Clase business"],
["First Class","Hạng nhất","Primera clase"],
["Explore Vietnam Your Way", "Khám phá Việt Nam theo cách của bạn", "Explora Vietnam a tu manera"],
["Pine Hills, Flower Gardens & Cozy Cafés", "Đồi thông, vườn hoa & quán cà phê ấm cúng", "Colinas de pinos, jardines de flores y cafés acogedores"],
["Dragon Bridge, Marble Mountains & My Khe Beach", "Cầu Rồng, Ngũ Hành Sơn & biển Mỹ Khê", "Puente del Dragón, Montañas de Mármol y playa de My Khe"],
["Overnight Cruise & Limestone Karst Kayaking", "Du thuyền qua đêm & chèo kayak giữa núi đá vôi", "Crucero con noche a bordo y kayak entre karsts de caliza"],
["Old Quarter Street Food, Temples & Egg Coffee", "Ẩm thực phố cổ, đền chùa & cà phê trứng", "Comida callejera del Barrio Antiguo, templos y café con huevo"],
["Street Food, War History & Mekong Delta Day Trip", "Ẩm thực đường phố, lịch sử & một ngày miền Tây", "Comida callejera, historia y excursión al delta del Mekong"],
["Lantern Nights, Tailor Shops & Cooking Classes", "Đêm đèn lồng, tiệm may đo & lớp học nấu ăn", "Noches de farolillos, sastrerías y clases de cocina"],
["Imperial Citadel, Royal Tombs & Perfume River", "Hoàng thành, lăng tẩm & sông Hương", "Ciudad Imperial, tumbas reales y el río de los Perfumes"],
["Island Hopping, Snorkeling & Mud Baths", "Du ngoạn đảo, lặn ngắm san hô & tắm bùn", "Excursión entre islas, snorkel y baños de barro"],
["Island Beaches, Night Market & Sunset Sail", "Bãi biển đảo, chợ đêm & du thuyền ngắm hoàng hôn", "Playas de la isla, mercado nocturno y paseo en velero al atardecer"],
["Food Tour", "Tour ẩm thực", "Ruta gastronómica"],
["Vietnam only", "Chỉ có ở Việt Nam", "Solo en Vietnam"],
["Vietnam Food Tour", "Tour ẩm thực Việt Nam", "Ruta gastronómica por Vietnam"],
["From the first bowl of breakfast to the last late-night snack — only famous eateries.", "Từ tô phở bữa sáng đến món ăn khuya cuối cùng — chỉ những quán ăn nổi tiếng.", "Del primer desayuno al último tentempié nocturno: solo locales famosos."],
["Breakfast to midnight — a day-by-day plan of famous eateries you can rearrange with drag and drop.", "Từ bữa sáng đến nửa đêm — kế hoạch từng ngày với các quán ăn nổi tiếng, bạn có thể kéo thả để sắp xếp lại.", "Del desayuno a la medianoche: un plan día a día de locales famosos que puedes reorganizar arrastrando y soltando."],
["Plan a food tour", "Lên lịch tour ẩm thực", "Planificar una ruta gastronómica"],
["Vietnam food tour planner", "Công cụ lên tour ẩm thực Việt Nam", "Planificador de rutas gastronómicas por Vietnam"],
["Raoute — Food Tour", "Raoute — Tour ẩm thực", "Raoute — Ruta gastronómica"],
["Choose a province or city", "Chọn tỉnh hoặc thành phố", "Elige una provincia o ciudad"],
["Search a province or city", "Tìm tỉnh hoặc thành phố", "Busca una provincia o ciudad"],
["How many days?", "Đi mấy ngày?", "¿Cuántos días?"],
["Fewer days", "Ít ngày hơn", "Menos días"],
["More days", "Nhiều ngày hơn", "Más días"],
["Create my food tour", "Tạo tour ẩm thực của tôi", "Crear mi ruta gastronómica"],
["Please choose a province or city.", "Vui lòng chọn một tỉnh hoặc thành phố.", "Elige una provincia o ciudad."],
["New food tour", "Tour ẩm thực mới", "Nueva ruta gastronómica"],
["Opening hours can change — please double-check before you go.", "Giờ mở cửa có thể thay đổi — hãy kiểm tra lại trước khi đi.", "Los horarios pueden cambiar: compruébalos antes de ir."],
["Estimated spend per person", "Chi phí ước tính mỗi người", "Gasto estimado por persona"],
["Day route", "Lộ trình trong ngày", "Ruta del día"],
["Show day route", "Xem lộ trình cả ngày", "Ver la ruta del día"],
["Map", "Bản đồ", "Mapa"],
["Find a food spot", "Tìm quán ăn", "Busca un local"],
["Search by dish, place or street...", "Tìm theo món, quán hoặc tên đường...", "Busca por plato, local o calle..."],
["Search", "Tìm kiếm", "Buscar"],
["Add more", "Thêm quán", "Añadir más"],
["Recommended for you", "Gợi ý cho bạn", "Recomendado para ti"],
["Type a dish or place name to search our list.", "Nhập tên món hoặc quán để tìm trong danh sách của chúng tôi.", "Escribe un plato o el nombre de un local para buscar en nuestra lista."],
["No matches. Try another dish or place name.", "Không có kết quả. Hãy thử món hoặc quán khác.", "Sin resultados. Prueba con otro plato o local."],
["You've already added every place we have for this city.", "Bạn đã thêm tất cả các quán chúng tôi có ở thành phố này.", "Ya has añadido todos los locales que tenemos para esta ciudad."],
["No alternatives left for this city.", "Không còn lựa chọn thay thế nào ở thành phố này.", "No quedan alternativas en esta ciudad."],
["AI recommendations are unavailable right now — showing our top matches instead.", "Hiện chưa thể dùng gợi ý AI — đang hiển thị các lựa chọn phù hợp nhất.", "Las recomendaciones de IA no están disponibles ahora: mostramos nuestras mejores opciones."],
["Asking Raoute for recommendations...", "Đang nhờ Raoute gợi ý...", "Pidiendo recomendaciones a Raoute..."],
["Add", "Thêm", "Añadir"],
["Use this", "Chọn quán này", "Usar este"],
["Move", "Di chuyển", "Mover"],
["Remove", "Xóa", "Eliminar"],
["Cancel", "Hủy", "Cancelar"],
["Back to search", "Quay lại tìm kiếm", "Volver a la búsqueda"],
["Drop a place here", "Thả quán vào đây", "Suelta un local aquí"],
["Place here", "Đặt vào đây", "Colocar aquí"],
["May be closed at this time", "Có thể đóng cửa vào giờ này", "Puede estar cerrado a esta hora"],
["Breakfast", "Bữa sáng", "Desayuno"],
["Coffee & second breakfast", "Cà phê & bữa sáng muộn", "Café y segundo desayuno"],
["Morning snacks", "Ăn vặt buổi sáng", "Tentempiés de la mañana"],
["Lunch", "Bữa trưa", "Almuerzo"],
["Afternoon treats", "Món ăn nhẹ buổi chiều", "Caprichos de la tarde"],
["Early evening bites", "Ăn nhẹ đầu tối", "Bocados de media tarde"],
["Dinner", "Bữa tối", "Cena"],
["Evening drinks & snacks", "Đồ uống & ăn vặt buổi tối", "Bebidas y aperitivos nocturnos"],
["Late night", "Ăn khuya", "Noche tardía"],
["Street food", "Đồ ăn đường phố", "Comida callejera"],
["Cafe", "Quán cà phê", "Cafetería"],
["Dessert", "Tráng miệng", "Postre"],
["Drinks", "Đồ uống", "Bebidas"],
["Fits this time slot.", "Hợp với khung giờ này.", "Encaja en este horario."],
["Adds variety to your day.", "Thêm sự đa dạng cho ngày của bạn.", "Añade variedad a tu día."],
["A highly rated pick.", "Một lựa chọn được đánh giá cao.", "Una opción muy bien valorada."],
["Eat your way through", "Ăn thả ga khắp", "Come por todo"],
["Vietnam", "Việt Nam", "Vietnam"],
["Pick a city, choose your days, and get a morning-to-midnight plan of famous eateries — then drag, swap and make it yours.", "Đi du lịch Việt Nam mà chưa biết ăn gì á hả? Hay là dân địa phương mà vẫn không biết quán nào ngon? Đừng lo nha, đã có Raoute lo rồi nè!", "Elige una ciudad y los días, y recibe un plan de la mañana a la medianoche con locales famosos; luego arrastra, cambia y hazlo tuyo."],
["Start planning", "Bắt đầu lên kế hoạch", "Empezar a planificar"],
["See must-try dishes", "Xem món phải thử", "Ver platos imprescindibles"],
["9 time slots, sunrise to midnight", "9 khung giờ, từ bình minh đến nửa đêm", "9 franjas, del amanecer a medianoche"],
["Drag & drop to rearrange", "Kéo thả để sắp xếp", "Arrastra y suelta para reorganizar"],
["Smart recommendations", "Gợi ý thông minh", "Recomendaciones inteligentes"],
["Tap a city — the number shows how many places we have there.", "Chạm vào một thành phố — con số là số quán chúng tôi có ở đó.", "Toca una ciudad: el número indica cuántos locales tenemos allí."],
["Must-try dishes", "Món ngon phải thử", "Platos imprescindibles"],
["Real flavours from across Vietnam — pick a city above to find where to eat them.", "Hương vị thật từ khắp Việt Nam — chọn một thành phố ở trên để biết ăn ở đâu.", "Sabores reales de todo Vietnam: elige una ciudad arriba para saber dónde probarlos."],
    ];
    const norm = (s) => String(s).replace(/\s+/g, " ").trim();
    const DICT = { vi: new Map(), es: new Map() };
    ROWS.forEach(([en, vi, es]) => { DICT.vi.set(norm(en), vi); DICT.es.set(norm(en), es); });

    //Patterns for strings with numbers / names inside. $1.. are the captured groups.
    const P = (re, vi, es) => ({ re, vi, es });
    const PATTERNS = [
        P(/^Day (\d+)$/, "Ngày $1", "Día $1"),
        P(/^Back to Day (\d+)$/, "Quay lại Ngày $1", "Volver al día $1"),
        P(/^(\d+) experiences?$/, "$1 trải nghiệm", "$1 experiencias"),
        P(/^(\d+) nights?$/, "$1 đêm", "$1 noches"),
        P(/^(\d+) nights? total$/, "tổng $1 đêm", "$1 noches en total"),
        P(/^(\d+)× rooms?$/, "$1× phòng", "$1× hab."),
        P(/^([\d.,]+) reviews$/, "$1 đánh giá", "$1 reseñas"),
        P(/^\(([\d.,]+) reviews\)$/, "($1 đánh giá)", "($1 reseñas)"),
        P(/^Based on ([\d.,]+) reviews$/, "Dựa trên $1 đánh giá", "Según $1 reseñas"),
        P(/^Priced for (\d+) travellers?$/, "Giá cho $1 du khách", "Precio para $1 viajeros"),
        P(/^Travel time: (.+)$/, "Thời gian di chuyển: $1", "Tiempo de viaje: $1"),
        P(/^(\d+) [Dd]ays?$/, "$1 ngày", "$1 días"),
        P(/^(\d+) cit(?:y|ies)$/, "$1 thành phố", "$1 ciudades"),
        P(/^(\d+) places$/, "$1 địa điểm", "$1 lugares"),
        P(/^(\d+) hotels?$/, "$1 khách sạn", "$1 hoteles"),
        P(/^(\d+) stops?$/, "$1 điểm dừng", "$1 paradas"),
        P(/^Sleeps (\d+)$/, "Sức chứa $1", "Capacidad: $1"),
        P(/^via (.+)$/, "qua $1", "vía $1"),
        P(/^(\d) of 5 captured$/, "Đã ghi nhận $1/5", "$1 de 5 registrados"),
        P(/^Up to (.+)\/night$/, "Tối đa $1/đêm", "Hasta $1/noche"),
        P(/^Finding places in (.+)\.\.\.$/, "Đang tìm địa điểm ở $1...", "Buscando lugares en $1..."),
        P(/^Finding hotels in (.+)\.\.\.$/, "Đang tìm khách sạn ở $1...", "Buscando hoteles en $1..."),
        P(/^Change hotel in (.+)$/, "Đổi khách sạn ở $1", "Cambiar hotel en $1"),
        P(/^Replace "(.+)"$/, "Thay thế \"$1\"", "Reemplazar \"$1\""),
        P(/^Answer the (\d+) remaining questions on the left and I'll build your full itinerary\.$/,
          "Hãy trả lời $1 câu hỏi còn lại bên trái và tôi sẽ tạo lịch trình đầy đủ cho bạn.",
          "Responde las $1 preguntas restantes de la izquierda y crearé tu itinerario completo."),
        P(/^Replace: (.*)$/, "Thay thế: $1", "Reemplazar: $1"),
        P(/^Choose a time slot for (.*)$/, "Chọn khung giờ cho $1", "Elige un horario para $1"),
        P(/^No places have been added for (.+) yet\.$/, "Chưa có quán nào được thêm cho $1.", "Aún no se han añadido locales para $1."),
        P(/^Couldn't build the itinerary: (.*)$/, "Không thể tạo lịch trình: $1", "No se pudo crear el itinerario: $1"),
        P(/^Couldn't fetch suggestions: (.*)$/, "Không thể lấy gợi ý: $1", "No se pudieron obtener sugerencias: $1"),
        P(/^Couldn't load hotels: (.*)$/, "Không thể tải khách sạn: $1", "No se pudieron cargar los hoteles: $1"),
        P(/^Rides are booked in the (.+) app or on its website — prices shown in your itinerary are estimates only\.$/,
          "Bạn đặt xe trong ứng dụng $1 hoặc trên trang web của hãng — giá hiển thị trong lịch trình chỉ là ước tính.",
          "Los viajes se reservan en la app de $1 o en su sitio web; los precios del itinerario son solo estimaciones.")
    ];

    const applyPattern = (core, lang) => {
        for (const p of PATTERNS) {
            if (p.re.test(core)) return core.replace(p.re, p[lang]);
        }
        return undefined;
    };

    //"Just one more thing — tell me <field> and I can build it." — the field itself is in the dictionary
    const FIELD_MSG = /^Just one more thing — tell me (.+) and I can build it\.$/;
    const translateCore = (core, lang, noDot) => {
        const exact = DICT[lang].get(core);
        if (exact !== undefined) return exact;
        const piece = applyPattern(core, lang);
        if (piece !== undefined) return piece;
        const fm = core.match(FIELD_MSG);
        if (fm) {
            const inner = DICT[lang].get(fm[1]) || fm[1];
            return lang === "vi"
                ? `Chỉ còn một điều nữa — hãy cho tôi biết ${inner} và tôi có thể tạo chuyến đi.`
                : `Solo una cosa más: cuéntame ${inner} y podré crearlo.`;
        }
        if (noDot) return undefined;
        //Strings made of " · "-separated fields, e.g. "Day 1 · Dec 1 ·", "Texas · Day 2 · Add Experience"
        const startsDot = /^· /.test(core), endsDot = / ·$/.test(core);
        const body = core.replace(/^· /, "").replace(/ ·$/, "");
        const parts = body.split(" · ");
        if (parts.length < 2 && !startsDot && !endsDot) return undefined;
        let changed = false;
        const out = parts.map(part => {
            const t = translateCore(part, lang, true);
            if (t !== undefined) { changed = true; return t; }
            return part;
        });
        if (!changed) return undefined;
        return (startsDot ? "· " : "") + out.join(" · ") + (endsDot ? " ·" : "");
    };

    const translate = (text, lang = state.lang) => {
        if (lang === "en" || !text) return text;
        const m = String(text).match(/^(\s*)([\s\S]*?)(\s*)$/);
        const core = norm(m[2]);
        if (!core) return text;
        const out = translateCore(core, lang, false);
        return out === undefined ? text : m[1] + out + m[3];
    };

    //-------------------------------------------------- money / temperature / AI language
    const formatMoney = (usd, currency = state.currency) => {
        const rate = rates[currency] ?? 1;
        let v = Number(usd || 0) * rate;
        v = currency === "VND" ? Math.round(v / 1000) * 1000 : Math.round(v);
        try {
            return new Intl.NumberFormat(LANGS[state.lang].locale, {
                style: "currency", currency, currencyDisplay: "narrowSymbol",
                maximumFractionDigits: 0, minimumFractionDigits: 0
            }).format(v);
        } catch {
            return `${CURRENCIES[currency].symbol}${v.toLocaleString()}`;
        }
    };
    //Prices that are naturally in VND (street food etc.): shown in the chosen currency, with cents when small
    const formatMoneyVND = (vnd, currency = state.currency) => {
        const n = Number(vnd || 0);
        const v = currency === "VND" ? Math.round(n / 1000) * 1000 : (n / rates.VND) * (rates[currency] ?? 1);
        const digits = currency !== "VND" && v < 100 ? 2 : 0;
        try {
            return new Intl.NumberFormat(LANGS[state.lang].locale, {
                style: "currency", currency, currencyDisplay: "narrowSymbol",
                minimumFractionDigits: digits, maximumFractionDigits: digits
            }).format(v);
        } catch {
            return `${CURRENCIES[currency].symbol}${v.toLocaleString()}`;
        }
    };
    const formatTemp = (celsius) => {
        const c = Number(celsius);
        return state.temp === "F" ? `${Math.round(c * 9 / 5 + 32)}°F` : `${Math.round(c)}°C`;
    };
    //Appended to every AI system prompt so generated trip content comes back in the chosen language
    const languageInstruction = () => state.lang === "en" ? "" : `

LANGUAGE: Write every human-readable string value in ${LANGS[state.lang].aiName} — titles, summaries, descriptions, tips, pros and cons, FAQ questions and answers, amenities, policies, room type names, dates (e.g. day and month names) and chat replies. Keep every JSON key exactly as specified, and keep fixed/enumerated values exactly in English as listed in the schema (for example "category", "tag", "weatherIcon", "mode"). Keep brand names such as "Uber", "Green SM" and "Grab" unchanged, and keep real place names in their usual local form.`;

    //-------------------------------------------------- live exchange rates (free, no key) with fallback
    const loadRates = async () => {
        if (typeof fetch === "undefined") return;
        try {
            const cached = JSON.parse(safeGet(STORE.rates) || "null");
            if (cached && Date.now() - cached.t < 12 * 3600 * 1000 && cached.r?.VND && cached.r?.EUR) { rates = cached.r; return; }
            const ctrl = new AbortController();
            const timer = setTimeout(() => ctrl.abort(), 6000);
            const res = await fetch("https://open.er-api.com/v6/latest/USD", { signal: ctrl.signal });
            clearTimeout(timer);
            const data = await res.json();
            if (data?.rates?.VND && data?.rates?.EUR) {
                rates = { USD: 1, VND: data.rates.VND, EUR: data.rates.EUR };
                safeSet(STORE.rates, JSON.stringify({ t: Date.now(), r: rates }));
                if (state.currency !== "USD") emit("currency");
            }
        } catch { /* keep fallback rates */ }
    };

    //-------------------------------------------------- setters
    const setLang = (lang) => {
        if (!LANGS[lang] || lang === state.lang) return;
        state.lang = lang; safeSet(STORE.lang, lang);
        if (hasDOM) applyAll();
        emit("lang");
    };
    const setCurrency = (cur) => {
        if (!CURRENCIES[cur] || cur === state.currency) return;
        state.currency = cur; safeSet(STORE.currency, cur);
        if (hasDOM) refreshControls();
        emit("currency");
    };
    const setTemp = (unit) => {
        const u = unit === "F" ? "F" : "C";
        if (u === state.temp) return;
        state.temp = u; safeSet(STORE.temp, u);
        if (hasDOM) refreshControls();
        emit("temp");
    };

    const api = {
        get state() { return { ...state }; },
        LANGS, CURRENCIES,
        translate, formatMoney, formatMoneyVND, formatTemp, languageInstruction,
        setLang, setCurrency, setTemp,
        refresh: () => { if (hasDOM) refreshControls(); }
    };
    root.RaouteSettings = api;
    if (typeof module !== "undefined" && module.exports) module.exports = { ...api, _setRates: (r) => { rates = r; }, _state: state };
    if (!hasDOM) return;

    //-------------------------------------------------- DOM translation engine
    const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "IFRAME", "CODE"]);
    const isSkipped = (node) => {
        for (let el = node.parentElement; el; el = el.parentElement) {
            if (SKIP_TAGS.has(el.tagName) || el.hasAttribute("data-no-i18n") || el.classList.contains("user-message")) return true;
        }
        return false;
    };
    //Each text node remembers its original (English) text, so switching language can always start from it
    const syncText = (node) => {
        if (isSkipped(node)) return;
        const untouched = node.__i18nOut !== undefined && node.nodeValue === node.__i18nOut;
        const src = untouched ? node.__i18nSrc : node.nodeValue;
        const out = translate(src);
        node.__i18nSrc = src; node.__i18nOut = out;
        if (node.nodeValue !== out) node.nodeValue = out;
    };
    const ATTRS = ["placeholder", "title", "aria-label", "alt"];
    const attrStore = new WeakMap();
    const syncAttr = (el, name) => {
        const rec = attrStore.get(el) || {};
        const cur = el.getAttribute(name);
        const src = (rec[name] && cur === rec[name].out) ? rec[name].src : cur;
        const out = translate(src);
        rec[name] = { src, out }; attrStore.set(el, rec);
        if (cur !== out) el.setAttribute(name, out);
    };
    const walk = (rootNode) => {
        if (rootNode.nodeType === 3) { syncText(rootNode); return; }
        if (rootNode.nodeType !== 1 || SKIP_TAGS.has(rootNode.tagName)) return;
        const tw = document.createTreeWalker(rootNode, NodeFilter.SHOW_TEXT);
        const nodes = [];
        let n;
        while ((n = tw.nextNode())) nodes.push(n);
        nodes.forEach(syncText);
        const els = [rootNode, ...rootNode.querySelectorAll("[placeholder],[title],[aria-label],[alt]")];
        els.forEach(el => ATTRS.forEach(a => { if (el.hasAttribute(a) && !isSkipped(el)) syncAttr(el, a); }));
    };
    let titleSrc = null;
    const applyAll = () => {
        document.documentElement.lang = state.lang;
        if (titleSrc === null || document.title !== translate(titleSrc)) titleSrc = document.title;
        document.title = translate(titleSrc);
        walk(document.body);
        refreshControls();
    };
    const observer = new MutationObserver((records) => {
        for (const r of records) {
            if (r.type === "characterData") syncText(r.target);
            else r.addedNodes.forEach(walk);
        }
    });

    //-------------------------------------------------- the control + the two pickers
    const FLAGS = {
        en: `<svg viewBox="0 0 28 28" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="28" height="28" fill="#fff"/><g fill="#d22f3b"><rect width="28" height="2.2"/><rect y="4.3" width="28" height="2.2"/><rect y="8.6" width="28" height="2.2"/><rect y="12.9" width="28" height="2.2"/><rect y="17.2" width="28" height="2.2"/><rect y="21.5" width="28" height="2.2"/><rect y="25.8" width="28" height="2.2"/></g><rect width="13" height="15.1" fill="#3c3b6e"/><g fill="#fff"><circle cx="3" cy="3" r=".9"/><circle cx="7" cy="3" r=".9"/><circle cx="11" cy="3" r=".9"/><circle cx="5" cy="6.5" r=".9"/><circle cx="9" cy="6.5" r=".9"/><circle cx="3" cy="10" r=".9"/><circle cx="7" cy="10" r=".9"/><circle cx="11" cy="10" r=".9"/><circle cx="5" cy="13.2" r=".9"/><circle cx="9" cy="13.2" r=".9"/></g></svg>`,
        vi: `<svg viewBox="0 0 28 28" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="28" height="28" fill="#da251d"/><polygon fill="#ffeb00" points="14,5.5 16.4,11.6 23,12 17.9,16.2 19.6,22.6 14,19 8.4,22.6 10.1,16.2 5,12 11.6,11.6"/></svg>`,
        es: `<svg viewBox="0 0 28 28" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="28" height="28" fill="#c60b1e"/><rect y="7" width="28" height="14" fill="#ffc400"/></svg>`
    };
    const flagSpan = (code) => `<span class="flag-icon">${FLAGS[code]}</span>`;

    const controlHTML = () => `
        <div class="settings-control" role="group" data-settings-control>
            <button type="button" class="settings-cell" data-open-currency title="Currency"><span data-currency-symbol>$</span></button>
            <button type="button" class="settings-cell" data-open-language title="Language"><span data-language-flag></span></button>
            <button type="button" class="settings-cell" data-toggle-temp title="Temperature unit"><span data-temp-label>°C</span></button>
        </div>`;

    const modalHTML = () => `
        <div class="settings-modal" id="currency-modal" aria-hidden="true">
            <div class="settings-backdrop" data-close-settings></div>
            <div class="settings-panel" role="dialog" aria-modal="true">
                <button type="button" class="settings-close" data-close-settings aria-label="Close"><i class="fa-solid fa-xmark"></i></button>
                <h3>Choose a Currency</h3>
                <div class="settings-grid">
                    ${Object.entries(CURRENCIES).map(([code, c]) => `
                    <button type="button" class="settings-option" data-currency="${code}">
                        <span class="opt-name">${c.name}</span>
                        <span class="opt-sub" data-no-i18n>${c.symbol} - ${code}</span>
                    </button>`).join("")}
                </div>
                <p class="settings-note">Exchange rates are approximate and for reference only.</p>
            </div>
        </div>
        <div class="settings-modal" id="language-modal" aria-hidden="true">
            <div class="settings-backdrop" data-close-settings></div>
            <div class="settings-panel" role="dialog" aria-modal="true">
                <button type="button" class="settings-close" data-close-settings aria-label="Close"><i class="fa-solid fa-xmark"></i></button>
                <h3>Choose language</h3>
                <div class="settings-grid">
                    ${Object.entries(LANGS).map(([code, l]) => `
                    <button type="button" class="settings-option lang-option" data-lang="${code}">
                        ${flagSpan(code)}<span class="opt-name" data-no-i18n>${l.name}</span>
                    </button>`).join("")}
                </div>
            </div>
        </div>`;

    const refreshControls = () => {
        document.querySelectorAll("[data-currency-symbol]").forEach(el => { el.textContent = CURRENCIES[state.currency].symbol; });
        document.querySelectorAll("[data-language-flag]").forEach(el => { el.innerHTML = flagSpan(state.lang); });
        document.querySelectorAll("[data-temp-label]").forEach(el => { el.textContent = `°${state.temp}`; });
        document.querySelectorAll("[data-currency-label]").forEach(el => { el.textContent = state.currency; });
        document.querySelectorAll("[data-language-label]").forEach(el => { el.textContent = LANGS[state.lang].name; });
        document.querySelectorAll("[data-currency]").forEach(el => el.classList.toggle("selected", el.dataset.currency === state.currency));
        document.querySelectorAll("[data-lang]").forEach(el => el.classList.toggle("selected", el.dataset.lang === state.lang));
    };

    const openModal = (id) => {
        const m = document.getElementById(id);
        if (!m) return;
        refreshControls();
        m.classList.add("open"); m.setAttribute("aria-hidden", "false");
        document.body.style.overflow = "hidden";
    };
    const closeModals = () => {
        document.activeElement?.blur();
        document.querySelectorAll(".settings-modal.open").forEach(m => { m.classList.remove("open"); m.setAttribute("aria-hidden", "true"); });
        document.body.style.overflow = "";
    };
    const closeAccountMenu = () => {
        document.getElementById("account-dropdown")?.classList.remove("open");
        document.getElementById("account-dropdown-backdrop")?.classList.remove("open");
    };

    document.addEventListener("click", (e) => {
        const t = e.target;
        if (t.closest("[data-open-currency]")) { closeAccountMenu(); openModal("currency-modal"); return; }
        if (t.closest("[data-open-language]")) { closeAccountMenu(); openModal("language-modal"); return; }
        if (t.closest("[data-toggle-temp]")) { closeAccountMenu(); setTemp(state.temp === "C" ? "F" : "C"); return; }
        if (t.closest("[data-close-settings]")) { closeModals(); return; }
        const cur = t.closest("[data-currency]");
        if (cur) { setCurrency(cur.dataset.currency); closeModals(); return; }
        const lang = t.closest("[data-lang]");
        if (lang) { setLang(lang.dataset.lang); closeModals(); }
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModals(); });

    const init = () => {
        //Shared look (font, logo, buttons): pull in theme.css when the page doesn't link it yet
        if (!document.querySelector('link[href$="theme.css"]')) {
            const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "theme.css"; document.head.appendChild(l);
        }
        //Put the compact control into whichever header this page has
        const host = document.querySelector(".itin-header-actions, .chat-panel-header-actions, .topnav-actions");
        if (host) host.insertAdjacentHTML("afterbegin", controlHTML());
        document.body.insertAdjacentHTML("beforeend", modalHTML());
        applyAll();
        observer.observe(document.body, { childList: true, characterData: true, subtree: true });
        loadRates();
    };
    init();
})();