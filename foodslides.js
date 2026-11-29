/* =====================================================================================
   foodslides.js — PHOTOS for the Food Tour landing page (hero slider, dish cards, city tiles).
   Purely decorative: your real food places live in foodplaces.js. Edit freely.

   Every photo is a REAL photograph:
     • img: "img/xxx.jpg"  → a photo from YOUR img/ folder (used first).
     • q:   "search words" → a real photo looked up on Pexels (optional).
   If a file is missing or a lookup fails, that slide is simply skipped (nothing breaks).

   CROPPING: photos are cropped to fill their frame. `pos` chooses which part stays visible, as
   "x% y%" — e.g. "50% 30%" keeps the upper-middle of the picture (good for tall landmarks),
   "50% 70%" keeps the lower part (good for a bowl on a table). Default is the centre.

   Text fields can be a plain string or { en, vi, es }.
   ===================================================================================== */

/* ---- Hero slider: 10 Vietnamese dishes shown one after another.
   Put your photos in the img/ folder with EXACTLY these file names (e.g. img/pho.jpg).
   A slide whose file is missing is skipped, so you can add photos gradually.
   Speed: SLIDE_MS in foodtour.js (milliseconds per slide). ---- */
const FOOD_HERO_SLIDES = [
    { img: "img/pho.jpg", pos: "50% 55%", tag: "Hà Nội", title: "Phở bò",
      sub: { en: "Beef noodle soup", vi: "Tô phở mở đầu một ngày Việt Nam", es: "El bol que abre el día en Vietnam" } },
    { img: "img/buncha.jpg", pos: "50% 55%", tag: "Hà Nội", title: "Bún chả",
      sub: { en: "Grilled pork & noodles", vi: "Thịt nướng than hoa, bún tươi, nước chấm chua ngọt", es: "Cerdo a la parrilla, fideos frescos y salsa agridulce" } },
    { img: "img/caphetrung.jpg", pos: "50% 55%", tag: "Hà Nội", title: "Cà phê trứng",
      sub: { en: "Velvety, sweet and surprisingly addictive", vi: "Béo mịn, ngọt dịu và dễ gây nghiện", es: "Cremoso, dulce y adictivo" } },
    { img: "img/bunbohue.jpg", pos: "50% 55%", tag: "Huế", title: "Bún bò Huế",
      sub: { en: "Spicy lemongrass beef noodle soup", vi: "Bún bò cay thơm sả, đậm vị cố đô", es: "Sopa picante de ternera con citronela" } },
    { img: "img/caolau.jpg", pos: "50% 55%", tag: "Hội An", title: "Cao lầu",
      sub: { en: "Hội An's signature noodles", vi: "Món mì đặc sản chỉ có ở Hội An", es: "Los fideos típicos de Hội An" } },
    { img: "img/miquang.jpg", pos: "50% 55%", tag: "Đà Nẵng", title: "Mì Quảng",
      sub: { en: "Turmeric noodles, central style", vi: "Mì nghệ đậm vị miền Trung", es: "Fideos de cúrcuma al estilo del centro" } },
    { img: "img/banhxeo.jpg", pos: "50% 55%", tag: "Miền Trung", title: "Bánh xèo",
      sub: { en: "Crispy sizzling pancake", vi: "Bánh xèo giòn rụm, cuốn rau sống", es: "Crepe crujiente con hierbas frescas" } },
    { img: "img/banhmi.jpg", pos: "50% 55%", tag: "Sài Gòn", title: "Bánh mì",
      sub: { en: "Crisp, warm and ready in a minute", vi: "Giòn, nóng và xong trong một phút", es: "Crujiente, caliente y listo en un minuto" } },
    { img: "img/hutieu.jpg", pos: "50% 55%", tag: "Sài Gòn", title: "Hủ tiếu",
      sub: { en: "Pork & seafood noodle soup", vi: "Hủ tiếu nước lèo ngọt thanh", es: "Sopa de fideos con cerdo y marisco" } },
    { img: "img/goicuon.jpg", pos: "50% 55%", tag: "Sài Gòn", title: "Gỏi cuốn",
      sub: { en: "Fresh, light and made for dipping", vi: "Tươi, nhẹ và chấm đúng điệu", es: "Frescos, ligeros y para mojar" } }
];

/* ---- "Must-try dishes" cards ---- */
const FOOD_DISHES = [
    { name: "Phở bò", img: "img/pho.jpg", city: "Hà Nội", q: "pho bo Vietnamese beef noodle soup", sub: { en: "Beef noodle soup", vi: "Phở bò Hà Nội", es: "Sopa de fideos con ternera" } },
    { name: "Bún chả", img: "img/buncha.jpg", city: "Hà Nội", q: "bun cha Hanoi grilled pork noodles", sub: { en: "Grilled pork & noodles", vi: "Bún chả nướng than", es: "Cerdo a la parrilla con fideos" } },
    { img: "img/caphetrung.jpg", name: { en: "Egg coffee", vi: "Cà phê trứng", es: "Café con huevo" }, city: "Hà Nội", q: "Vietnamese egg coffee", sub: { en: "Whipped egg, strong coffee", vi: "Trứng đánh bông, cà phê đậm", es: "Huevo batido y café intenso" } },
    { name: "Bánh mì", img: "img/banhmi.jpg", city: "Sài Gòn", q: "banh mi Vietnamese sandwich", sub: { en: "The Vietnamese baguette", vi: "Ổ bánh mì giòn rụm", es: "La baguette vietnamita" } },
    { name: "Hủ tiếu", img: "img/hutieu.jpg", city: "Sài Gòn", q: "hu tieu Vietnamese noodle soup", sub: { en: "Pork & seafood noodle soup", vi: "Hủ tiếu nước lèo ngọt", es: "Sopa de fideos con cerdo y marisco" } },
    { name: "Gỏi cuốn", img: "img/goicuon.jpg", city: "Sài Gòn", q: "goi cuon fresh spring rolls", sub: { en: "Fresh spring rolls", vi: "Gỏi cuốn tôm thịt", es: "Rollitos frescos" } },
    { name: "Cao lầu", img: "img/caolau.jpg", city: "Hội An", q: "cao lau Hoi An noodles", sub: { en: "Hội An's signature noodles", vi: "Món mì đặc sản Hội An", es: "Los fideos típicos de Hội An" } },
    { name: "Mì Quảng", img: "img/miquang.jpg", city: "Đà Nẵng", q: "mi quang turmeric noodles", sub: { en: "Turmeric noodles", vi: "Mì nghệ đậm vị miền Trung", es: "Fideos de cúrcuma" } },
    { name: "Bún bò Huế", img: "img/bunbohue.jpg", city: "Huế", q: "bun bo Hue spicy beef noodle soup", sub: { en: "Spicy beef noodle soup", vi: "Bún bò cay thơm sả", es: "Sopa picante de ternera" } },
    { name: "Bánh xèo", img: "img/banhxeo.jpg", city: "Miền Trung", q: "banh xeo Vietnamese crispy pancake", sub: { en: "Crispy sizzling pancake", vi: "Bánh xèo giòn rụm", es: "Crepe crujiente" } }
];

/* ---- The 8 food-tour cities: card photo, text and signature dishes ----
   KEY must equal the `key` in FOOD_PROVINCES (foodplaces.js).
   PHOTOS: these are SEPARATE from the destinations photos. Put them in the folder  img/food/
     photo: "img/food/hanoi.jpg"        → the card on the city picker (looks best portrait, about 3:4, ≥ 800×1066 px)
     cover: "img/food/hanoi-cover.jpg"  → OPTIONAL wide banner on the tour page (about 16:6, ≥ 1600 px wide).
                                           Leave the cover line out and the card photo is used there too.
   A missing file never breaks the page: the card just shows its coloured gradient.
   region : "north" | "central" | "south"  (used by the North / Central / South filter)
   tagline: one short line. dishes: up to 3 are shown on the card (all are shown in the spotlight).
   Text can be a plain string or { en, vi, es }. */
const FOOD_PROVINCE_INFO = {
    "Ho Chi Minh City": {
        region: "south", photo: "img/hochiminhfoodtourpreview.jpg",   // preview: card on the province-picker screen
        banner: "img/hochiminhfoodtourbanner.jpg",   // banner: wide image at the top of the tour page (~1600x600)
        tagline: { en: "Busy, bold and open late: street food on every corner", vi: "Sôi động, đậm vị, ăn từ sáng đến khuya", es: "Animada, intensa y abierta hasta tarde" },
        dishes: ["Bánh mì", "Cơm tấm", "Hủ tiếu"]
    },
    "Hanoi": {
        region: "north", photo: "img/hanoifoodtourpreview.jpg",   // preview: card on the province-picker screen
        banner: "img/hanoifoodtourbanner.jpg",   // banner: wide image at the top of the tour page (~1600x600)
        tagline: { en: "Old Quarter classics, from pho at dawn to egg coffee", vi: "Hương vị phố cổ, từ phở sáng sớm đến cà phê trứng", es: "Clásicos del Barrio Antiguo, del phở al café con huevo" },
        dishes: ["Phở", "Bún chả", { en: "Egg coffee", vi: "Cà phê trứng", es: "Café con huevo" }]
    },
    "Da Nang": {
        region: "central", photo: "img/danangfoodtourpreview.jpg",   // preview: card on the province-picker screen
        banner: "img/danangfoodtourbanner.jpg",   // banner: wide image at the top of the tour page (~1600x600)
        tagline: { en: "Seaside city with noodles, seafood and crispy pancakes", vi: "Thành phố biển với mì Quảng, hải sản và bánh xèo", es: "Ciudad costera de fideos, marisco y crepes crujientes" },
        dishes: ["Mì Quảng", "Bánh xèo", "Bún chả cá"]
    },
    "Da Lat": {
        region: "central", photo: "img/dalatfoodtourpreview.jpg",   // preview: card on the province-picker screen
        banner: "img/dalatfoodtourbanner.jpg",   // banner: wide image at the top of the tour page (~1600x600)
        tagline: { en: "Cool highland mornings, cosy cafés and warm street snacks", vi: "Sáng se lạnh, quán cà phê ấm cúng và món vặt nóng hổi", es: "Mañanas frescas, cafés acogedores y snacks calientes" },
        dishes: ["Bánh ướt lòng gà", { en: "Cafés", vi: "Cà phê", es: "Cafés" }]
    },
    "Hai Phong": {
        region: "north", photo: "img/haiphongfoodtourpreview.jpg",   // preview: card on the province-picker screen
        banner: "img/haiphongfoodtourbanner.jpg",   // banner: wide image at the top of the tour page (~1600x600)
        tagline: { en: "Northern port city known for crab noodles and street snacks", vi: "Thành phố cảng nổi tiếng với bánh đa cua và món ăn vặt", es: "Ciudad portuaria famosa por los fideos de cangrejo" },
        dishes: ["Bánh đa cua", "Nem cua bể"]
    },
    "Vung Tau": {
        region: "south", photo: "img/vungtaufoodtourpreview.jpg",   // preview: card on the province-picker screen
        banner: "img/vungtaufoodtourbanner.jpg",   // banner: wide image at the top of the tour page (~1600x600)
        tagline: { en: "Beach town for seafood and sizzling bánh khọt", vi: "Thành phố biển của hải sản và bánh khọt giòn rụm", es: "Ciudad playera de marisco y bánh khọt" },
        dishes: ["Bánh khọt", "Hải sản",]
    }
};