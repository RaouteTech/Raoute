const FOOD_PROVINCES = [
    // Tier 1 — Major tourism destinations
    { key: "Ho Chi Minh City", vi: "TP. Hồ Chí Minh", es: "Ciudad Ho Chi Minh" },
    { key: "Hanoi",           vi: "Hà Nội",           es: "Hanói" },
    { key: "Da Nang",         vi: "Đà Nẵng",          es: "Da Nang" },
    { key: "Da Lat",          vi: "Đà Lạt",           es: "Da Lat" },

    // Tier 2 — Strong tourism potential
    { key: "Hai Phong",       vi: "Hải Phòng",        es: "Hai Phong" },
    { key: "Vung Tau",       vi: "Vũng Tàu",        es: "Vung Tau" },
];


const FOOD_PLACES = [
    /* ===================== HÀ NỘI ===================== */
    {
        id: "hanoi-pho-ngoc", province: "Hanoi", name: "Phở Ngọc", type: "breakfast",
        dish: "Phở bò gàu, lõi",
        description: { en: "Famous Hanoi pho with crunchy brisket and tender beef cuts in a rich broth.", vi: "Phở bò gàu, lõi nước dùng đậm đà, thịt bò mềm thơm.", es: "Famoso phở de Hanói con falda crujiente y tiernos cortes de ternera en un caldo rico." },
        address: "115C P. Phùng Hưng, Phố cổ Hà Nội, Hoàn Kiếm, Hà Nội",
        tip: { en: "Order crunchy brisket (gàu giòn) for the best experience. It gets crowded quickly.", vi: "Nên gọi gàu giòn ăn cùng dấm tỏi, đi sớm tránh hết bàn.", es: "Pide falda crujiente (gàu giòn) para disfrutar al máximo; se llena rápido." },
        bestTime: "07:00", openFrom: "06:00", openTo: "21:00", rating: 4.3, priceVND: 65000, photo: "img/phongoc.png"
    },
    {
        id: "hanoi-pho-bo-viet-hoa", province: "Hanoi", name: "Phở Bò Việt Hòa", type: "breakfast",
        dish: "Phở bò tái, chín",
        description: { en: "Traditional Old Quarter beef pho featuring a clear, savory broth and tender slices of beef.", vi: "Phở bò truyền thống phố cổ với nước dùng thanh ngọt, đậm đà và thịt bò mềm thơm.", es: "Phở tradicional de ternera del Barrio Antiguo con un caldo claro y sabroso y tiernas láminas de carne." },
        address: "48 P. Hàng Đồng, Phố cổ Hà Nội, Hoàn Kiếm, Hà Nội",
        tip: { en: "Bring cash as it is cash-only, and note the afternoon break between 13:00 and 16:30.", vi: "Quán chỉ nhận tiền mặt và nghỉ trưa từ 13:00 đến 16:30 (hoặc 17:00), nên đi buổi sáng hoặc tối.", es: "Lleva efectivo ya que no aceptan tarjeta y ten en cuenta que cierran por la tarde de 13:00 a 16:30." },
        bestTime: "07:30", openFrom: "06:00", openTo: "21:00", rating: 4.3, priceVND: 50000, photo: "img/phoboviethoa.png"
    },
    {
        id: "hanoi-bun-cha-74-hang-quat", province: "Hanoi", name: "Bún Chả 74 Hàng Quạt", type: "lunch",
        dish: "Bún chả, nem rán",
        description: { en: "Classic charcoal-grilled bun cha hidden in a narrow Old Quarter alley with tender pork patties and sweet-sour dipping sauce.", vi: "Bún chả nướng than hoa trong ngõ nhỏ phố cổ với chả miếng, chả viên thơm mềm và nước chấm chua ngọt vừa miệng.", es: "Clásico bún chả a la brasa en un callejón del Barrio Antiguo con carnes tiernas y salsa agridulce equilibrada." },
        address: "Ngõ 74 P. Hàng Quạt, Phố cổ Hà Nội, Hoàn Kiếm, Hà Nội",
        tip: { en: "Only open for lunch and can sell out early, so arrive before noon and order extra nem ran.", vi: "Quán chỉ bán buổi trưa (10:00–14:00) và dễ hết sớm, nên đi trước 12:00 và gọi thêm nem rán.", es: "Solo abre al mediodía y puede agotarse pronto; ve antes de las 12:00 y pide nem rán extra." },
        bestTime: "11:30", openFrom: "10:00", openTo: "14:00", rating: 4.4, priceVND: 50000, photo: "img/buncha74hangquat.png"
    },
    {
        id: "hanoi-bun-dau-viet", province: "Hanoi", name: "Bún Đậu Việt", type: "lunch",
        dish: "Bún đậu mắm tôm",
        description: { en: "Crispy fried tofu served with vermicelli, fresh herbs, and savory shrimp paste in Hanoi.", vi: "Bún đậu mắm tôm với đậu rán vàng giòn, bún lá, rau thơm và mắm tôm đậm đà.", es: "Tofu frito crujiente servido con fideos de arroz, hierbas frescas y sabrosa pasta de camarones en Hanói." },
        address: "29 Ngõ 29 Hàng Khay, Hoàn Kiếm, Hà Nội",
        tip: { en: "Open daily from 08:00 to 14:00; best visited for lunch before the midday rush.", vi: "Mở cửa 08:00 - 14:00 hàng ngày, nên đi tầm trưa sớm để có chỗ ngồi thoải mái.", es: "Abre todos los días de 08:00 a 14:00; ideal para almorzar antes de las horas pico." },
        bestTime: "11:30", openFrom: "08:00", openTo: "14:00", rating: 3.3, priceVND: 50000, photo: "img/bundauviet.png"
    },
    {
        id: "hanoi-bun-moc-banga", province: "Hanoi", name: "Bún Mọc bà Nga", type: "breakfast",
        dish: "Bún mọc măng gà",
        description: { en: "Hanoi rice vermicelli soup with pork meatballs, fresh chicken, and dried bamboo shoots.", vi: "Bún mọc ăn với gà tươi và măng khô.", es: "Sopa de fideos de arroz de Hanói con albóndigas de cerdo, pollo fresco y brotes de bambú seco." },
        address: "9 P.Nguyễn Chế Nghĩa, Hà Nội",
        tip: { en: "They serve both glass noodles and rice vermicelli; try ordering with chicken.", vi: "Quán có miến, bún, nên gọi cùng thịt gà.", es: "Tienen fideos de cristal y de arroz; prueba a pedirlo con pollo." },
        bestTime: "07:30", openFrom: "07:00", openTo: "14:00", rating: 4.3, priceVND: 60000, photo: "img/bunngocbanga.png"
    },
    {
        id: "hanoi-pho-bo-ba-tuu", province: "Hanoi", name: "Phở Bò Bà Tựu", type: "breakfast",
        dish: "Phở bò tái, gầu, sốt vang",
        description: { en: "Classic Hanoi beef pho with rich broth and tender beef cuts.", vi: "Phở bò Hà Nội đậm đà với nước dùng thơm và thịt bò mềm.", es: "Clásico phở de ternera de Hanói con caldo sabroso y carne tierna." },
        address: "8 P. Hàng Da, Phố cổ Hà Nội, Hoàn Kiếm, Hà Nội",
        tip: { en: "Splits hours into morning and evening sessions; plan around breaks.", vi: "Bán chia 2 khung sáng và chiều tối, nên canh giờ trước khi đi.", es: "Abre por la mañana y por la tarde-noche; revisa los horarios." },
        bestTime: "08:00", openFrom: "06:00", openTo: "22:00", rating: 4.5, priceVND: 65000, photo: "img/phobobatuu.png"
    },
    {
        id: "hanoi-bun-suon-moc-cau-dong", province: "Hanoi", name: "Bún Sườn Mọc", type: "breakfast",
        dish: "Bún sườn mọc, măng",
        description: { en: "Morning Hanoi noodle soup with tender pork ribs, chewy moc meatballs, and bamboo shoots in a clear broth.", vi: "Bún sườn mọc buổi sáng với sườn mềm, mọc giòn, măng và nước dùng thanh ngọt đậm đà.", es: "Sopa matutina de fideos de Hanói con costillas tiernas, albóndigas moc y brotes de bambú en un caldo claro." },
        address: "Ngã 3 Cầu Đông - Nguyễn Thiện Thuật, Hoàn Kiếm, Hà Nội",
        tip: { en: "Opens early at 05:00 and closes around 10:30, so go in the morning before toppings run out.", vi: "Quán mở sớm từ 05:00 đến 10:30 hàng ngày, nên đi buổi sáng sớm để chọn đủ topping.", es: "Abre temprano a las 05:00 y cierra alrededor de las 10:30; ve por la mañana antes de que se agoten los ingredientes." },
        bestTime: "07:30", openFrom: "05:00", openTo: "10:30", rating: 4.3, priceVND: 45000, photo: "img/bunsuonmoc1.png"
    },
    {
        id: "hanoi-bun-cha", province: "Hanoi", name: "Bún Chả que tre", type: "lunch",
        dish: "Bún Chả que tre",
        description: { en: "Traditional Hanoi charcoal-grilled pork skewers served with rice vermicelli and herbs.", vi: "Bún chả kẹp que tre nướng than hoa thơm lừng đậm vị truyền thống.", es: "Cerdo a la parrilla de carbón en brochetas de bambú al estilo tradicional de Hanói, servido con fideos y hierbas." },
        address: "16A P. Nguyễn Khắc Nhu, Ba Đình, Hà Nội",
        tip: { en: "Try the meat wrapped in betel leaves. Get caramel pudding nearby for dessert.", vi: "Nên thử chả cuốn lá xương sông, ăn xong ghé quán caramen ngay cạnh tráng miệng.", es: "Prueba la carne envuelta en hojas de betel. Visita la tienda de flan de caramelo al lado para el postre." },
        bestTime: "11:30", openFrom: "10:30", openTo: "15:00", rating: 4.2, priceVND: 40000, photo: "img/bunchaquetre.png"
    },
    {
        id: "hanoi-bun-ngan-co-lan", province: "Hanoi", name: "Bún Ngan Cô Lan", type: "lunch",
        dish: "Bún ngan trộn, bún ngan nước",
        description: { en: "Hanoi duck vermicelli with tender duck meat, bamboo shoots, and savory broth or mixing sauce.", vi: "Bún ngan Hà Nội với thịt ngan mềm ngọt, măng và nước dùng hoặc nước trộn đậm đà.", es: "Vermicelli de pato de Hanói con carne tierna, brotes de bambú y caldo o salsa sabrosa." },
        address: "36 P. Hàng Da, Phố cổ Hà Nội, Hoàn Kiếm, Hà Nội",
        tip: { en: "Short lunchtime window around 11:00–13:00, so arrive right when it opens.", vi: "Khung bán trưa ngắn khoảng 11:00–13:00, nên đi sớm đúng giờ mở bán.", es: "Horario de almuerzo corto alrededor de las 11:00–13:00; llega temprano." },
        bestTime: "11:30", openFrom: "11:00", openTo: "13:00", rating: 4.0, priceVND: 55000, photo: "img/bunngancolan.png"
    },
    {
        id: "hanoi-pho-ga-ha-hang-hom", province: "Hanoi", name: "Phở Gà Hà", type: "breakfast",
        dish: "Phở gà ta, đùi, lườn",
        description: { en: "Classic Hanoi chicken pho with clear broth and tender free-range chicken.", vi: "Phở gà truyền thống nước dùng thanh, thịt gà ta mềm ngọt.", es: "Clásico phở de pollo de Hanói con caldo claro y pollo tierno." },
        address: "15 P. Hàng Hòm, Phố cổ Hà Nội, Hoàn Kiếm, Hà Nội",
        tip: { en: "Open early to late night; great for breakfast or supper.", vi: "Mở từ sáng đến khuya, tiện ăn sáng hoặc khuya.", es: "Abre de mañana a noche; ideal para desayunar o cenar tarde." },
        bestTime: "08:00", openFrom: "05:00", openTo: "23:30", rating: 4.3, priceVND: 60000, photo: "img/phogaha.png"
    },
    {
        id: "hanoi-cha-ca-lavong", province: "Hanoi", name: "Chả cá lã vọng Thăng Long", type: "lunch",
        dish: "Cá và bao tử",
        description: { en: "Featured in the Michelin guide for two consecutive years.", vi: "Quán 2 năm liên tiếp trong danh sách Michelin", es: "Seleccionado en la guía Michelin durante dos años consecutivos." },
        address: "6B Đường Thành, Hà Nội",
        tip: { en: "Try their signature turmeric-dill grilled fish dish.", vi: "Nên gọi món chả cá lã vọng, signature của quán.", es: "Prueba su plato estrella de pescado a la parrilla con cúrcuma y eneldo." },
        bestTime: "11:30", openFrom: "10:30", openTo: "15:00", rating: 4.2, priceVND: 500000, photo: "img/chacalavong.png"
    },
    {
        id: "hanoi-bun-rieu-hang-bac", province: "Hanoi", name: "Bún Riêu Hàng Bạc", type: "dinner",
        dish: "Bún riêu cua, đậu rán, giò",
        description: { en: "Hanoi crab noodle soup with savory tomato broth, crab paste, and tofu.", vi: "Bún riêu cua Hà Nội với nước dùng chua thanh, riêu cua và đậu rán.", es: "Sopa de fideos con cangrejo de Hanói, caldo de tomate sabroso y tofu." },
        address: "11 P. Hàng Bạc, Phố cổ Hà Nội, Hoàn Kiếm, Hà Nội",
        tip: { en: "Add fresh herbs and lime to balance the rich broth.", vi: "Thêm rau sống và quất để cân bằng vị đậm của nước dùng.", es: "Añade hierbas frescas y lima para equilibrar el caldo." },
        bestTime: "19:00", openFrom: "06:00", openTo: "23:00", rating: 4.7, priceVND: 30000, photo: "img/bunrieuhangbac.png"
    },
    {
        id: "hanoi-mien-tron-muc", province: "Hanoi", name: "Miến trộn mực", type: "lunch",
        dish: "Miến trộn mực",
        description: { en: "Glass noodles mixed with crispy fried dried squid.", vi: "Miến ăn cùng khô mực chiên giòn.", es: "Fideos de cristal mezclados con calamar seco frito crujiente." },
        address: "Ngõ Trung Yên, Hà Nội",
        tip: { en: "You can also try mixing it with flat rice noodles (bánh đa).", vi: "Nên gọi thêm món bánh đa trộn mực.", es: "También puedes pedirlo mezclado con fideos planos de arroz (bánh đa)." },
        bestTime: "12:00", openFrom: "11:00", openTo: "18:00", rating: 4.2, priceVND: 80000, photo: "img/mientronmuc.png"
    },
    {
        id: "hanoi-ca-phe-giang", province: "Hanoi", name: "Cà phê Giảng", type: "cafe",
        dish: "Cà phê Trứng",
        description: { en: "The birthplace of iconic Hanoi egg coffee.", vi: "Nơi khai sinh ra món cà phê trứng nổi tiếng Hà Nội.", es: "La cuna del icónico café de huevo de Hanói." },
        address: "39 Nguyễn Hữu Huân, Hoàn Kiếm, Hà Nội",
        tip: { en: "Try the signature traditional hot egg coffee.", vi: "Nên thử cà phê trứng nóng chuẩn vị truyền thống.", es: "Prueba el café de huevo caliente tradicional de la casa." },
        bestTime: "08:00", openFrom: "07:00", openTo: "22:00", rating: 4.6, priceVND: 35000, photo: "img/cafegiang.png"
    },
    {
        id: "hanoi-ca-phe-thaiyen", province: "Hanoi", name: "Cafe ThaiYen", type: "cafe",
        dish: "Cà phê Sapa / Specialty Coffee",
        description: { en: "A trendy local specialty coffee shop with a cozy vibe and great drinks.", vi: "Quán cà phê gu nhẹ nhàng, không gian chill và nhiều loại thức uống ngon.", es: "Una cafetería de especialidad moderna y local con un ambiente acogedor y excelentes bebidas." },
        address: "182- 184, P. Quán Thánh, Ba Đình, Hà Nội",
        tip: { en: "Try their signature Sapa coffee. Highly recommended for a quiet morning chill.", vi: "Nên thử món Sapa signature, đi buổi sáng sớm ngõ rất chill và thoáng.", es: "Prueba su café Sapa característico. Muy recomendado para una mañana tranquila." },
        bestTime: "09:00", openFrom: "07:30", openTo: "22:00", rating: 4.7, priceVND: 50000, photo: "img/cafethaiyen.png"
    },
    {
        id: "hanoi-xoi-che-ba-thin", province: "Hanoi", name: "Xôi chè Bà Thìn", type: "dessert",
        dish: "Xôi chè truyền thống",
        description: { en: "Famous long-standing traditional dessert shop in Hanoi's Old Quarter.", vi: "Quán xôi chè truyền thống lâu đời nổi tiếng phố cổ Hà Nội.", es: "Famosa y tradicional tienda de postres de larga trayectoria en el casco antiguo de Hanói." },
        address: "1 Phố Bát Đàn, Hà Nội",
        tip: { en: "Try the signature traditional hot sticky rice with sweet soup.", vi: "Nên thử món xôi chè nóng chuẩn vị truyền thống Bà Thìn.", es: "Prueba el tradicional arroz pegajoso caliente con sopa dulce." },
        bestTime: "14:00", openFrom: "07:30", openTo: "23:00", rating: 4.3, priceVND: 25000, photo: "img/xoichebathin.png"
    },
    {
        id: "hanoi-sua-chua-thach-huyenvi", province: "Hanoi", name: "Huyền Vi", type: "dessert",
        dish: "Xôi chè truyền thống",
        description: { en: "Pandan jelly yogurt shop.", vi: "Quán sữa chua thạch lá nếp.", es: "Tienda de yogur con gelatina de pandan." },
        address: "5B P.Đinh Liệt, Hà Nội",
        tip: { en: "Skip the black sticky rice yogurt here.", vi: "Không nên gọi món sữa chua nếp cẩm..", es: "Mejor evita el yogur de arroz glutinoso negro aquí." },
        bestTime: "13:30", openFrom: "08:00", openTo: "22:00", rating: 4.3, priceVND: 25000, photo: "img/suachuathachhuyenvi.png"
    },
    {
        id: "hanoi-hoa-qua-dam", province: "Hanoi", name: "Hồng xoài", type: "dessert",
        dish: "Hoa quả dầm",
        description: { en: "Refreshing mixed seasonal fruits with sweet condensed milk and crushed ice.", vi: "Các loại trái cây tươi ngon mix cùng sữa đặc và đá bào thanh mát.", es: "Frutas mixtas de temporada refrescantes con leche condensada y hielo triturado." },
        address: "31 Hàm Long, Hà Nội",
        tip: { en: "Great refreshing snack for sunny afternoons in the Old Quarter.", vi: "Nên ăn vào tầm chiều nắng nóng, giải nhiệt rất tốt.", es: "Un excelente aperitivo refrescante para las tardes soleadas en el casco antiguo." },
        bestTime: "14:00", openFrom: "09:00", openTo: "19:00", rating: 4.3, priceVND: 30000, photo: "img/hoaquadam.png"
    },
    {
        id: "hanoi-bbdelimanjoo", province: "Hanoi", name: "BB Delimanjoo", type: "dessert",
        dish: "Bánh bắp và bánh cá Croissant",
        description: { en: "Soft, warm bite-sized pastries with rich custard filling and a corn aroma.", vi: "Bánh mềm mịn, nóng hổi thơm mùi bắp với lớp nhân kem béo ngậy.", es: "Pasteles suaves y calientes en miniatura con un rico relleno de crema pastelera y aroma a maíz." },
        address: "7 Quán Thánh, Ba Đình, Hà Nội",
        tip: { en: "Best enjoyed fresh and warm right after purchase.", vi: "Nên ăn ngay lúc bánh vừa ra lò nóng hổi.", es: "Se disfruta mejor fresco y caliente recién salido del horno." },
        bestTime: "16:00", openFrom: "08:30", openTo: "22:00", rating: 4.4, priceVND: 35000, photo: "img/bbdelimanjoo.png"
    },
    {
        id: "hanoi-bunchagamcau", province: "Hanoi", name: "Bún chả Gầm Cầu", type: "lunch",
        dish: "Bún chả nọng heo nướng",
        description: { en: "Grilled pork jowl bún chả served in warm fish sauce.", vi: "Bún chả cùng nước mắm ấm nóng, ăn với nọng heo béo ngậy.", es: "Bún chả con papada de cerdo a la parrilla servido en salsa de pescado templada." },
        address: "P.Gầm Cầu, Hà Nội",
        tip: { en: "Go early to avoid long waits.", vi: "Nên đi sớm.", es: "Es recomendable ir temprano." },
        bestTime: "12:00", openFrom: "08:00", openTo: "16:00", rating: 4.4, priceVND: 35000, photo: "img/bunchagamcau.png"
    },
    {
        id: "hanoi-bunrieu-haibeo", province: "Hanoi", name: "Bún riêu Hải Béo", type: "lunch",
        dish: "Bún riêu vịt lộn",
        description: { en: "Popular local crab noodle soup eatery.", vi: "Quán ăn nổi tiếng địa phương.", es: "Popular restaurante local de sopa de fideos con cangrejo." },
        address: "15 Hàng Chĩnh, Hà Nội",
        tip: { en: "Try their signature crab noodle soup with fertilized duck egg.", vi: "Nên thử bún riêu kết hợp trứng vịt lộn.", es: "Prueba su sopa de fideos con cangrejo y huevo de pato fertilizado." },
        bestTime: "12:00", openFrom: "08:00", openTo: "16:00", rating: 4.4, priceVND: 45000, photo: "img/bunrieuhaibeo.png"
    },
    {
        id: "hanoi-suon-nguong-atoong", province: "Hanoi", name: "Sườn nướng A Tòong", type: "dinner",
        dish: "Sườn nướng và các món ăn vặt",
        description: { en: "Savory marinated grilled pork ribs along with various appealing snacks.", vi: "Sườn nướng tẩm ướp đậm đà, thơm phức cùng nhiều món ăn vặt hấp dẫn.", es: "Costillas de cerdo a la parrilla marinadas con especias sabrosas, junto con varios aperitivos atractivos." },
        address: "Phố Trần Tế Xương, Ba Đình, Hà Nội",
        tip: { en: "Ideal for evening hangouts with friends by Trúc Bạch Lake.", vi: "Thích hợp ngồi lai rai buổi tối ven hồ Trúc Bạch cùng bạn bè.", es: "Ideal para pasar la tarde con amigos junto al lago Trúc Bạch." },
        bestTime: "18:30", openFrom: "18:00", openTo: "23:00", rating: 4.3, priceVND: 80000, photo: "img/suonnuongatoong.png"
    },
    {
        id: "hanoi-pho-cuon-hungben", province: "Hanoi", name: "Phở cuốn Hưng Bền", type: "dinner",
        dish: "Các món phở chiên giòn, xào, cuốn",
        description: { en: "Classic Hanoi fresh pho rolls with beef and herbs, plus crispy deep-fried pho squares.", vi: "Phở cuốn thanh mát chấm nước mắm chua ngọt và phở chiên phồng giòn rụm.", es: "Rollitos frescos de pho clásicos de Hanói con ternera y hierbas, además de cuadrados de pho frito crujiente." },
        address: "118 Trần Vũ, Trúc Bạch, Ba Đình, Hà Nội",
        tip: { en: "Order both fresh pho rolls and deep-fried crispy pho squares with pickled kohlrabi.", vi: "Gọi kết hợp 1 đĩa phở cuốn và 1 đĩa phở chiên phồng ăn kèm su hào ngâm chua.", es: "Pide tanto los rollitos frescos como el pho frito crujiente con colinabo encurtido." },
        bestTime: "19:30", openFrom: "09:00", openTo: "22:00", rating: 4.4, priceVND: 70000, photo: "img/phocuonhungben.png"
    },
    {
        id: "hanoi-oc-le-la", province: "Hanoi", name: "Ốc Lê La", type: "dinner",
        dish: "Các món ốc và đồ nhậu",
        description: { en: "Diverse snail dishes at reasonable prices.", vi: "Quán ốc đa dạng, giá cả hợp lí.", es: "Variedad de platos de caracoles a precios razonables." },
        address: "67 Ngô Thị Nhậm, Hà Nội",
        tip: { en: "Order stir-fried water spinach, pickled baby eggplants, and apple snails.", vi: "Nên gọi rau muống xào, cà pháo ngâm, ốc bươu.", es: "Pide espinacas de agua salteadas, berenjenas encurtidas y caracoles manzana." },
        bestTime: "18:30", openFrom: "10:00", openTo: "22:30", rating: 4.4, priceVND: 140000, photo: "img/oclela.png"
    },
    {
        id: "hanoi-com-trangnhi", province: "Hanoi", name: "Trang Nhi Quán", type: "late-night",
        dish: "Các món chim quay lai rai buổi đêm",
        description: { en: "Crispy roasted birds with tender meat, ideal for late-night Old Quarter snacks.", vi: "Các món chim quay da giòn thịt mềm, lý tưởng lai rai ăn đêm phố cổ.", es: "Aves asadas crujientes con carne tierna, ideales para un tentempié nocturno en el casco antiguo." },
        address: "11 Phố Tống Duy Tân, Hà Nội",
        tip: { en: "A famous late-night food spot on Tống Duy Tân food street.", vi: "Địa điểm ăn đêm nổi tiếng khu phố ẩm thực Tống Duy Tân.", es: "Un famoso lugar de comida nocturna en la calle gastronómica Tống Duy Tân." },
        bestTime: "21:30", openFrom: "18:00", openTo: "23:00", rating: 4.2, priceVND: 90000, photo: "img/comtrangnhi.png"
    },
    {
        id: "hanoi-banh-mi-dan-to", province: "Hanoi", name: "Bánh mì Dân Tổ", type: "late-night",
        dish: "Bánh mì nhân xào thập cẩm",
        description: { en: "Only truly delicious when you are already hungry^^", vi: "Chỉ ngon khi bạn đã đói^^", es: "Solo está realmente delicioso cuando ya tienes hambre^^" },
        address: "32 Trần Nhật Duật, Hà Nội",
        tip: { en: "Great for late-night cravings with a bustling vibe; delivery apps available.", vi: "Phù hợp ăn khuya, không khí nhộn nhịp, có app gọi món online.", es: "Ideal para los antojos nocturnos en un ambiente animado; disponible en apps de entrega." },
        bestTime: "23:00", openFrom: "18:00", openTo: "6:00", rating: 4.2, priceVND: 25000, photo: "img/banhmidanto.png"
    },
    {
        id: "hanoi-pho-bo-lam", province: "Hanoi", name: "Lâm Phở Bò", type: "breakfast",
        dish: "Phở bò gàu, lõi",
        description: { en: "A long-standing beef pho spot in Hanoi's Old Quarter.", vi: "Quán phở bò lâu đời ở phố cổ Hà Nội.", es: "Un antiguo restaurante de pho de ternera en el casco antiguo de Hanói." },
        address: "48 Hàng Vải, Hà Nội",
        tip: { en: "Sells out early; the tender fillet/shank cut (lõi) is a must-try.", vi: "Quán thường hết sớm, nhất định phải thử phở lõi", es: "Se agota temprano; el corte de ternera tierno (lõi) es una parada obligatoria." },
        bestTime: "07:00", openFrom: "06:00", openTo: "10:00", rating: 4.3, priceVND: 60000, photo: "img/phobolam.png"
    },
    {
        id: "hanoi-chao-suon-sun-loi", province: "Hanoi", name: "Cháo sườn sụn-Bà Lợi còng", type: "second breakfast",
        dish: "Cháo sườn",
        description: { en: "Smooth rice porridge with crunchy pork cartilage ribs.", vi: "Cháo sườn sánh mịn với sườn sụn giòn ngon.", es: "Gachas de arroz suaves con costillas de cartílago de cerdo crujientes." },
        address: "39 Hàng Điếu, Hà Nội",
        tip: { en: "Order the full portion with porridge, pork floss, fried dough sticks, and ribs.", vi: "Nên gọi phần đầy đủ cháo, chà bông, quẩy, sườn", es: "Pide la porción completa con gachas, hilo de cerdo, porras fritas y costillas." },
        bestTime: "9:00", openFrom: "7:00", openTo: "12:00", rating: 4.2, priceVND: 25000, photo: "img/chaosuonsunbaloicong.png"
    },
    {
        id: "hanoi-my-ga-tan-thuy-lien-hang-bo", province: "Hanoi", name: "Mỳ Gà Tần Thùy Liên", type: "late-night",
        dish: "Mỳ gà tần, ngải cứu, trứng non",
        description: { en: "Herbal braised chicken noodles with mugwort and savory broth.", vi: "Mỳ gà tần thuốc bắc, ngải cứu đậm đà cho bữa khuya phố cổ.", es: "Fideos con pollo estofado a las hierbas y artemisa para la noche." },
        address: "24 P. Hàng Bồ, Phố cổ Hà Nội, Hoàn Kiếm, Hà Nội",
        tip: { en: "Open late until 23:30; ideal for a warm late-night bite.", vi: "Mở muộn tới 23:30, hợp cho bữa khuya quanh Hàng Bồ.", es: "Abre hasta las 23:30; ideal para comer tarde por la noche." },
        bestTime: "22:00", openFrom: "17:30", openTo: "23:30", rating: 4.1, priceVND: 55000, photo: "img/mygatanthuylien.png"
    },
    {
        id: "hanoi-xoi-che-ba-thin-hang-bo", province: "Hanoi", name: "Xôi Chè Bà Thìn", type: "late-night",
        dish: "Xôi chè, chè bà cốt, chè đỗ đen",
        description: { en: "Classic Hanoi sweet soup and sticky rice spot for late evening treats.", vi: "Quán xôi chè truyền thống hợp cho món ngọt buổi tối và ăn khuya.", es: "Clásico local de xôi y chè de Hanói ideal para un dulce nocturno." },
        address: "95 P. Hàng Bồ, Phố cổ Hà Nội, Hoàn Kiếm, Hà Nội",
        tip: { en: "Open until 23:00; great for a sweet late-night stop.", vi: "Mở tới 23:00, hợp ghé ăn ngọt khuya quanh phố cổ.", es: "Abre hasta las 23:00; ideal para una parada dulce por la noche." },
        bestTime: "21:30", openFrom: "08:15", openTo: "23:00", rating: 4.2, priceVND: 25000, photo: "img/xoichebathin1.png"
    },
    {
        id: "hanoi-tiem-com-mot-ngay-moi-ma-may", province: "Hanoi", name: "Tiệm Cơm Một Ngày Mới", type: "dinner",
        dish: "Cơm rang dưa bò, thịt kho, canh cua",
        description: { en: "Old Quarter rice eatery serving homestyle Vietnamese dishes in a cozy space.", vi: "Quán cơm gia đình phố cổ với nhiều món mặn, canh và cơm rang đậm vị.", es: "Comedor del Barrio Antiguo con platos caseros vietnamitas y variedad de acompañamientos." },
        address: "72 P. Mã Mây, Phố cổ Hà Nội, Hoàn Kiếm, Hà Nội",
        tip: { en: "Great spot for dinner in the Old Quarter; goes well with stir-fried greens and soup.", vi: "Hợp cho bữa tối phố cổ, nên gọi thêm rau xào và canh cho tròn vị.", es: "Buena opción para cenar en el Barrio Antiguo; acompáñalo con verduras y sopa." },
        bestTime: "19:30", openFrom: "10:00", openTo: "22:30", rating: 4.3, priceVND: 80000, photo: "img/tiemcommotngaymoi.png"
    },
    {
        id: "hanoi-ca-phe-blackbird", province: "Hanoi", name: "Blackbird Coffee", type: "cafe",
        dish: "Cà phê Trứng",
        description: { en: "Quiet and elegant ambiance.", vi: "Không gian yên tĩnh, sang trọng.", es: "Un ambiente tranquilo y elegante." },
        address: "5 Phố Chân Cầm/ 63B Phố Lãn Ông, Hà Nội",
        tip: { en: "Sip egg coffee alongside sweet young green rice (xôi cốm).", vi: "Nhâm nhi tách cà phê trứng cùng với xôi cốm", es: "Disfruta de un café de huevo acompañado de arroz verde dulce (xôi cốm)." },
        bestTime: "8:00", openFrom: "6:30", openTo: "22:00", rating: 4.7, priceVND: 65000, photo: "img/blackbirdcoffee.png"
    },

    /* ===================== Đà Lạt ===================== */
    {
        id: "dalat-banh-can-cohue", province: "Da Lat", name: "Bánh Căn Huệ", type: "breakfast",
        dish: "Bánh nóng giòn, nhân thịt, tôm, mực, hải sản",
        description: { en: "Crispy hot mini pancakes filled with pork, shrimp, squid, and seafood, highly popular locally.", vi: "Bánh căn nóng giòn nhân thịt, tôm, mực và hải sản, quán nổi tiếng ở địa phương.", es: "Mini tortitas calientes y crujientes rellenas de carne, camarones, calamares y mariscos, muy populares a nivel local." },
        address: "101/3 Hai Bà Trưng, Đà Lạt",
        tip: { en: "Go early and order gradually to keep them hot and crispy.", vi: "Nên đi sớm, gọi từng món để giữ được độ nóng giòn.", es: "Ve temprano y pide poco a poco para mantenerlas calientes y crujientes." },
        bestTime: "07:30", openFrom: "06:30", openTo: "20:00", rating: 4.2, priceVND: 40000, photo: "img/banhcanhue.png"
    },
    {
        id: "dalat-banh-can-cochin", province: "Da Lat", name: "Bánh Căn cô Chín", type: "breakfast",
        dish: "Bánh căn trứng cút, trứng gà, trứng vịt",
        description: { en: "Famous local eatery specializing in mini pancakes.", vi: "Quán ăn nổi tiếng địa phương.", es: "Famoso restaurante local especializado en mini tortitas." },
        address: "2/35 Phạm Ngũ Lão, phường 3, Đà Lạt",
        tip: { en: "The shop closes early at 15:00 on Sundays.", vi: "Quán sẽ đóng cửa sớm vào 15:00 Chủ Nhật", es: "El local cierra temprano a las 15:00 los domingos." },
        bestTime: "07:00", openFrom: "06:30", openTo: "18:30", rating: 4.2, priceVND: 30000, photo: "img/banhcancochin.png"
    },
    {
        id: "dalat-mi-quang-anhanh", province: "Da Lat", name: "Anh Anh", type: "breakfast",
        dish: "Mì Quảng-Bún bò Huế",
        description: { en: "Famous local eatery serving regional noodles.", vi: "Quán ăn nổi tiếng địa phương.", es: "Famoso restaurante local que sirve fideos regionales." },
        address: "70B Phan Đình Phùng, phường 2, Đà Lạt",
        tip: { en: "You should order the Mi Quang (turmeric noodles).", vi: "Nên gọi mỳ Quảng", es: "Deberías pedir los fideos Mì Quảng." },
        bestTime: "07:00", openFrom: "13:00", openTo: "18:30", rating: 4.2, priceVND: 50000, photo: "img/miquanganhanh.png"
    },
    {
        id: "dalat-cai-coc-me", province: "Da Lat", name: "Cái cốc mẻ", type: "cafe",
        dish: "Cà phê và các món bánh ngọt",
        description: { en: "Garden cafe featuring a nostalgic, cozy bar counter, coffee, and pastries.", vi: "Quán đồ uống không gian sân vườn kết hợp với quầy pha chế hoài cổ, ấm áp.", es: "Cafetería de jardín con una barra acogedora y nostálgica, café y repostería." },
        address: "15 Ngô Huy Diễn, Đà Lạt",
        tip: { en: "Try the wine flan paired with almond miso coffee.", vi: "Nên thử món Flan rượu, uống cùng với cốc Cà phê Miso Hạnh nhân.", es: "Prueba el flan de vino acompañado de un café de miso con almendras." },
        bestTime: "08:30", openFrom: "08:00", openTo: "22:00", rating: 4.2, priceVND: 40000, photo: "img/caicocme.png"
    },
    {
        id: "dalat-banh-uot-long-ga", province: "Da Lat", name: "Bánh ướt lòng gà Hằng", type: "lunch",
        dish: "Bánh ướt lòng gà",
        description: { en: "Wet rice paper rolls with chicken and offal, a signature Da Lat breakfast/lunch dish.", vi: "Bánh ướt lòng gà, món ăn sáng đặc trưng của Đà Lạt.", es: "Rollitos de arroz húmedo con pollo y entrañas, un plato emblemático de Da Lat." },
        address: "39 Đồng Tâm, Đà Lạt",
        tip: { en: "Best to go in the morning before they sell out.", vi: "Nên đi buổi sáng, trước khi quán hết.", es: "Es mejor ir por la mañana antes de que se agote." },
        bestTime: "11:30", openFrom: "06:00", openTo: "14:00", rating: 4.2, priceVND: 35000, photo: "img/banhuotlonggahang.png"
    },
    {
        id: "dalat-nha-hang-hoanglan", province: "Da Lat", name: "Hoàng Lan", type: "lunch",
        dish: "Các món lẩu",
        description: { en: "Light broth served with fresh vegetables, meat, fish, and squid.", vi: "Nước lẩu thanh đạm ăn với nhiều loại rau cùng thịt, cá, mực tươi", es: "Caldo ligero servido con verduras frescas, carne, pescado y calamares." },
        address: "86-88 Nguyễn Lương Bằng, Đà Lạt",
        tip: { en: "Must try the Ta Pin Lu hotpot.", vi: "Nên thử món Tả Pín Lù", es: "Debes probar el hotpot Ta Pin Lu." },
        bestTime: "12:00", openFrom: "11:00", openTo: "20:00", rating: 4.2, priceVND: 550000, photo: "img/tapinluhoanglan.png"
    },
    {
        id: "dalat-quan-thaitai", province: "Da Lat", name: "Quán ăn Thái Tài", type: "lunch",
        dish: "Gà nướng",
        description: { en: "Long-standing local family eatery.", vi: "Quán ăn gia đình địa phương lâu đời", es: "Restaurante familiar local de larga trayectoria." },
        address: "8/2A Lê Quý Đôn, Đà Lạt",
        tip: { en: "Order grilled chicken and frog, paired with chili salt rice.", vi: "Nên gọi gà và ếch nướng, ăn cùng cơm muối ớt", es: "Pide pollo y rana a la parrilla, acompañados de arroz con sal y chile." },
        bestTime: "12:00", openFrom: "11:00", openTo: "15:00", rating: 4.2, priceVND: 200000, photo: "img/quananthaitai.png"
    },
    {
        id: "dalat-miyaen", province: "Da Lat", name: "Miyaen", type: "cafe",
        dish: "Matcha và bánh ngọt",
        description: { en: "Minimalist and elegant Vietnamese-Japanese tea house serving matcha and sweets.", vi: "Quán trà đạo phong cách Việt-Nhật tinh giản, sang trọng.", es: "Casa de té vietnamita-japonesa minimalista y elegante que sirve matcha y dulces." },
        address: "67 Trương Công Định, Đà Lạt",
        tip: { en: "Order matcha drinks served with roasted rice milk.", vi: "Nên gọi các món matcha có kèm sữa gạo rang.", es: "Pide las bebidas de matcha acompañadas de leche de arroz tostado." },
        bestTime: "14:30", openFrom: "09:00", openTo: "21:00", rating: 4.2, priceVND: 68000, photo: "img/miyaendalat.png"
    },
    {
        id: "dalat-hoang-hon-chieu-coffee", province: "Da Lat", name: "Hoàng Hôn Chiều", type: "cafe",
        dish: "Matcha và bánh ngọt",
        description: { en: "Great coffee with a scenic view of the Da Lat valley.", vi: "Cà phê ngon, view thung lũng Đà Lạt.", es: "Buen café con vistas panorámicas al valle de Da Lat." },
        address: "Dốc số 9, Trại Mát, Đà Lạt",
        tip: { en: "Beautiful view, ideal for relaxing and overlooking the valley farms.", vi: "Quán có view đẹp, thích hợp thư giãn, ngắm trang trại dưới thung lũng.", es: "Hermosa vista, ideal para relajarse y contemplar las granjas en el valle." },
        bestTime: "8:30", openFrom: "05:00", openTo: "20:00", rating: 4.1, priceVND: 75000, photo: "img/hoanghonchieucoffee.png"
    },
    {
        id: "dalat-khoai-lang-nuong", province: "Da Lat", name: "Khoai Lang Nướng", type: "dinner",
        dish: "Các loại đồ nướng",
        description: { en: "Open-air grill concept, perfect for Da Lat's chilly weather.", vi: "Không gian nướng mở, thích hợp với thời tiết se se lạnh của Đà Lạt.", es: "Concepto de parrilla al aire libre, ideal para el clima fresco de Da Lat." },
        address: "70 Pasteur, Đà Lạt",
        tip: { en: "Prioritize the beef and grilled fish dishes.", vi: "Nên ưu tiên các món bò và cá nướng.", es: "Prioriza los platos de ternera y pescado a la parrilla." },
        bestTime: "18:30", openFrom: "17:00", openTo: "23:00", rating: 4.2, priceVND: 200000, photo: "img/khoailangnuong.png"
    },
    {
        id: "dalat-goc", province: "Da Lat", name: "Gốc 33", type: "dinner",
        dish: "Ốc nhồi thịt-Lẩu đuôi bò",
        description: { en: "Spacious restaurant, great for families.", vi: "Quán rộng rãi, phù hợp đi gia đình", es: "Restaurante espacioso, ideal para ir en familia." },
        address: "175 Hai Bà Trưng, Đà Lạt",
        tip: { en: "The original stuffed snail restaurant in Da Lat.", vi: "Quán ốc bươu nhồi thịt gốc ở Đà Lạt", es: "El restaurante original de caracoles rellenos de carne en Da Lat." },
        bestTime: "19:00", openFrom: "10:00", openTo: "22:00", rating: 4.2, priceVND: 160000, photo: "img/ocbuunhoithitgoc.png"
    },
    {
        id: "dalat-banh-trang-nuong-cohiep", province: "Da Lat", name: "Bánh tráng nướng Cô Hiệp", type: "earlyevening",
        dish: "Bánh tráng nướng",
        description: { en: "Hot and crispy grilled rice paper.", vi: "Bánh tráng nướng nóng, giòn.", es: "Papel de arroz a la parrilla caliente y crujiente." },
        address: "337 Hai Bà Trưng, Đà Lạt",
        tip: { en: "Order extra grilled meat skewers; order early as waiting time can be long.", vi: "Nên gọi thêm xiên thịt nướng, bánh tráng dẻo, gọi sớm vì chờ khá lâu.", es: "Pide brochetas de carne a la parrilla adicionales; pide temprano ya que la espera puede ser larga." },
        bestTime: "16:30", openFrom: "14:30", openTo: "23:00", rating: 4.2, priceVND: 20000, photo: "img/banhtrangnuongcohiep.png"
    },
    {
        id: "dalat-bong-lan-trung-nuong-kimi", province: "Da Lat", name: "Bông lan trứng nướng Kimi", type: "dessert",
        dish: "Bánh bông lan phô mai, chà bông, trứng muối",
        description: { en: "Small stall baking fresh sponge cakes with cheese, pork floss, and salted egg right in the evening.", vi: "Quầy bánh nhỏ, bánh mới, ra lò ngay trong tối.", es: "Pequeño puesto que hornea bizcochos frescos con queso, hilo de cerdo y huevo salado por la noche." },
        address: "21 Nguyễn Văn Trỗi, Đà Lạt",
        tip: { en: "Go early as there might be a queue.", vi: "Nên đến sớm vì có thể sẽ xếp hàng", es: "Ve temprano ya que es posible que tengas que hacer fila." },
        bestTime: "20:00", openFrom: "17:00", openTo: "23:00", rating: 4.2, priceVND: 30000, photo: "img/bonglantrungnuongkimi.png"
    },
    {
        id: "dalat-bun-bo-ha", province: "Da Lat", name: "Bún bò Hà", type: "breakfast",
        dish: "Bún bò kiểu Huế",
        description: { en: "Hue-style beef noodle soup with clear, lightly sweet broth, served with shredded lettuce.", vi: "Bún bò với nước dùng trong, ngọt thanh ăn cùng với xà lách bào sợi.", es: "Sopa de fideos de ternera al estilo Huế con caldo claro y ligeramente dulce, servida con lechuga rallada." },
        address: "52 Thi Sách, Đà Lạt",
        tip: { en: "It often sells out early.", vi: "Quán thường hay hết sớm", es: "Suele agotarse temprano." },
        bestTime: "07:00", openFrom: "06:00", openTo: "12:00", rating: 4.2, priceVND: 30000, photo: "img/bunboha.png"
    },
    {
        id: "dalat-mien-ga-79", province: "Da Lat", name: "Miến Gà 79", type: "late-night",
        dish: "Miến gà-Gà trộn",
        description: { en: "Chewy glass noodles, light sweet broth, and fresh chicken.", vi: "Miến dai, nước dùng ngọt thanh, thịt gà tươi", es: "Fideos de cristal masticables, caldo ligero y dulce, y pollo fresco." },
        address: "124 3 tháng 2, Đà Lạt",
        tip: { en: "You should also order the shredded chicken salad (gỏi).", vi: "Nên gọi thêm món gỏi", es: "También deberías pedir la ensalada de pollo desmenuzado (gỏi)." },
        bestTime: "21:00", openFrom: "19:00", openTo: "4:00", rating: 4.2, priceVND: 60000, photo: "img/mienga79.png"
    },

    /* ===================== ĐÀ NẴNG ===================== */
    {
        id: "danang-mi-quang-nhung", province: "Da Nang", name: "Mì Quảng Nhung", type: "breakfast",
        dish: "Mì Quảng",
        description: { en: "Turmeric noodles in a well-balanced, flavorful, and quality broth.", vi: "Nước dùng vừa vặn, chất lượng", es: "Fideos de cúrcuma con un caldo bien equilibrado, sabroso y de gran calidad." },
        address: "135 Nguyễn Tất Thành, Hải Châu, Đà Nẵng",
        tip: { en: "Go early because dishes sell out quickly.", vi: "Nên đi sớm vì quán hết món nhanh", es: "Ve temprano porque los platos se agotan rápidamente." },
        bestTime: "6:30", openFrom: "5:00", openTo: "9:00", rating: 4.3, priceVND: 35000, photo: "img/miquangnhung.png"
    },
    {
        id: "danang-com-ga-tutai", province: "Da Nang", name: "Cơm gà Tú Tài", type: "lunch",
        dish: "Cơm gà Hội An",
        description: { en: "Tender, sweet chicken prepared in Hoi An style.", vi: "Gà dai, ngọt, được nấu theo phong cách Hội An", es: "Pollo tierno y dulce preparado al estilo de Hoi An." },
        address: "62 Hải Phòng, Hải Châu, Đà Nẵng",
        tip: { en: "Enjoy with the restaurant's special chili sauce and dipping sauce.", vi: "Ăn kèm với tương ớt vầ nước chấm của quán", es: "Disfrútalo con la salsa de chile y la salsa especial de la casa." },
        bestTime: "11:30", openFrom: "9:00", openTo: "15:00", rating: 4.3, priceVND: 50000, photo: "img/comgatutai.png"
    },
    {
        id: "danang-banh-xeo-batuyet", province: "Da Nang", name: "Bánh xèo Bà Tuyết", type: "dinner",
        dish: "Bánh xèo",
        description: { en: "Hot and crispy pancakes with generous filling, served with rich liver dipping sauce.", vi: "Bánh xèo nóng giòn, nhân đầy đặn, ăn cùng với nước chấm gan", es: "Crepes crujientes y calientes con relleno generoso, servidas con una rica salsa de hígado." },
        address: "25/16 Trần Quốc Toản, Hải Châu, Đà Nẵng",
        tip: { en: "The pancakes are quite large; you can also order grilled pork wrapped in betel leaves.", vi: "Có thể gọi thêm thịt nướng lá lốt, bánh xèo khá to", es: "Las crepes son bastante grandes; también puedes pedir cerdo a la parrilla en hojas de betel." },
        bestTime: "18:30", openFrom: "9:00", openTo: "15:00", rating: 4.3, priceVND: 55000, photo: "img/banhxeobatuyet.png"
    },
    {
        id: "danang-banh-canh-ruong", province: "Da Nang", name: "Bánh canh Ruộng", type: "breakfast",
        dish: "Bánh canh",
        description: { en: "Simple, light, and comforting noodle soup flavor.", vi: "Hương vị đơn giản, thanh đạm", es: "Sabor de sopa de fideos sencillo, ligero y reconfortante." },
        address: "20 Hà Thị Thân, An Hải, Đà Nẵng",
        tip: { en: "Ideal for breakfast.", vi: "Thích hợp cho bữa sáng", es: "Ideal para el desayuno." },
        bestTime: "7:00", openFrom: "9:00", openTo: "15:00", rating: 4.3, priceVND: 25000, photo: "img/banhcanhruong.png"
    },
    {
        id: "danang-bun-batoai", province: "Da Nang", name: "Bún Bà Toải", type: "dinner",
        dish: "Bún riêu/cá",
        description: { en: "Popular local noodle eatery.", vi: "Quán bún nổi tiếng địa phương.", es: "Popular restaurante local de fideos." },
        address: "793 Trần Cao Vân, Hải Châu, Đà Nẵng",
        tip: { en: "Try their crab noodle soup, quail eggs, and fish.", vi: "Nên thử món bún riêu, trứng và cá.", es: "Prueba su sopa de fideos con cangrejo, huevos de codorniz y pescado." },
        bestTime: "18:30", openFrom: "15:00", openTo: "23:00", rating: 4.3, priceVND: 40000, photo: "img/bunbatoai.png"
    },
    {
        id: "danang-bun-cha-ca-balu", province: "Da Nang", name: "Bún chả cá Bà Lữ", type: "dinner",
        dish: "Bún chả cá",
        description: { en: "Fish cake noodle soup served with plenty of dried bamboo shoots and fresh herbs.", vi: "Bún chả cá với nhiều măng khô, rau sống.", es: "Sopa de fideos con pastel de pescado servida con abundantes brotes de bambú seco y hierbas frescas." },
        address: "346 Lê Quảng Chí, Hoà Xuân, Đà Nẵng",
        bestTime: "18:30", openFrom: "15:00", openTo: "23:00", rating: 4.3, priceVND: 45000, photo: "img/bunchacabalu.png"
    },
    {
        id: "danang-dua-ben-tre196", province: "Da Nang", name: "Dừa bến tre 196", type: "cafe",
        dish: "Kem trái dừa",
        description: { en: "Refreshing coconut ice cream and flan served inside a fresh coconut.", vi: "Kem dừa cùng bánh Flan trong trái dừa mát lạnh.", es: "Helado refrescante de coco y flan servidos dentro de un coco fresco." },
        address: "196 Bạch Đằng, Hải Châu, Đà Nẵng",
        tip: { en: "Great view overlooking the Han River and Dragon Bridge.", vi: "Quán có view đẹp, nhìn ra sông Hàn, cầu Rồng", es: "Gran vista con vistas al río Han y al Puente del Dragón." },
        bestTime: "19:30", openFrom: "13:00", openTo: "24:00", rating: 4.1, priceVND: 55000, photo: "img/kemduabentre196.png"
    },
    {
        id: "danang-quan-xo", province: "Da Nang", name: "Quán Xô", type: "late-dinner",
        dish: "Xôi chiên, cơm chiên, bún, mì",
        description: { en: "Casual sidewalk eatery with comfort foods.", vi: "Quán vỉa hè với các mòn bình dân.", es: "Restaurante callejero informal con comida reconfortante." },
        address: "185 Hùng Vương, Hải Châu, Đà Nẵng",
        tip: { en: "Great for late-night casual hangouts.", vi: "Thích hợp lai rai đêm khuyu.", es: "Ideal para reuniones nocturnas informales." },
        bestTime: "21:30", openFrom: "13:00", openTo: "24:00", rating: 4.1, priceVND: 75000, photo: "img/quanxo.png"
    },
    {
        id: "danang-mi-quang-ba-mua", province: "Da Nang", name: "Mì Quảng Bà Mua", type: "breakfast",
        dish: "Mì Quảng",
        description: { en: "Turmeric noodles with a rich, flavorful broth.", vi: "Mì Quảng nghệ, nước nhưn đậm đà.", es: "Fideos de cúrcuma con un caldo rico y sabroso." },
        address: "19 Trần Bình Trọng, Hải Châu, Đà Nẵng",
        bestTime: "07:30", openFrom: "06:00", openTo: "21:00", rating: 4.3, priceVND: 50000
    },
    {
        id: "danang-bun-cha-ca-109", province: "Da Nang", name: "Bún chả cá 109", type: "restaurant",
        dish: "Bún chả cá",
        description: { en: "Fish-cake noodle soup with a sweet, clear broth.", vi: "Bún chả cá nước dùng ngọt thanh.", es: "Sopa de fideos con pastel de pescado y un caldo dulce y claro." },
        address: "109 Nguyễn Chí Thanh, Hải Châu, Đà Nẵng",
        bestTime: "12:00", openFrom: "06:00", openTo: "20:00", rating: 4.2, priceVND: 40000
    },
    {
        id: "danang-banh-xeo-ba-duong", province: "Da Nang", name: "Bánh xèo Bà Dưỡng", type: "restaurant",
        dish: "Bánh xèo, nem lụi",
        description: { en: "Crispy pancakes served with grilled pork skewers.", vi: "Bánh xèo giòn, nem lụi ăn cùng rau sống.", es: "Crepes crujientes servidas con brochetas de cerdo a la parrilla." },
        address: "K280/23 Hoàng Diệu, Hải Châu, Đà Nẵng",
        bestTime: "18:30", openFrom: "09:00", openTo: "21:00", rating: 4.3, priceVND: 90000
    },


    /* ===================== TP. HỒ CHÍ MINH ===================== */
    {
        id: "hcm-banh-mi-chao", province: "Ho Chi Minh City", name: "Bánh mì chảo", type: "breakfast",
        dish: "Bánh mì chảo",
        description: { en: "Sizzling pan-fried bread with canned fish, pate, sausage, and luncheon meat.", vi: "Bánh mì chảo ăn cùng cá hộp, pate, xúc xích và thịt hộp.", es: "Pan sartenado crujiente con pescado en lata, paté, salchicha y carne en conserva." },
        address: "93 Calmette, TP. Hồ Chí Minh",
        bestTime: "7:00", openFrom: "5:30", openTo: "10:00", rating: 4.3, priceVND: 45000, photo: "img/banhmichao.png"
    },
    {
        id: "hcm-banh-trang-tom-coloan", province: "Ho Chi Minh City", name: "Bánh tráng tôm cô Loan", type: "snacks",
        dish: "Bánh mì chảo",
        description: { en: "Watch out for counterfeit/imitation shops.", vi: "Cẩn thận có nhiều quán nhái.", es: "Cuidado con los puestos imitadores o falsificados." },
        address: "243/2c Phan Đình Phùng, TP. Hồ Chí Minh",
        bestTime: "7:30", openFrom: "5:30", openTo: "10:00", rating: 4.3, priceVND: 20000, photo: "img/banhtrancuoncoloan.png"
    },
    {
        id: "hcm-ca-phe-vot", province: "Ho Chi Minh City", name: "Cà Phê Vợt", type: "cafe",
        dish: "Cà phê vợt",
        description: { en: "Traditional coffee brewed using a cloth strainer (sock/net).", vi: "Cà phê dược pha trong cây vợt.", es: "Café tradicional preparado utilizando un colador de tela (filtro de red)." },
        address: "330/2 Phan Đình Phùng, TP. Hồ Chí Minh",
        bestTime: "7:30", openFrom: "5:30", openTo: "10:00", rating: 4.3, priceVND: 16000, photo: "img/caphevot.png"
    },
    {
        id: "hcm-bot-chien-dat-thanh", province: "Ho Chi Minh City", name: "Bột chiên Đạt Thành", type: "snacks",
        dish: "Bột chiên",
        description: { en: "Crispy fried rice flour cakes with eggs.", vi: "Bột bánh được chiên giòn.", es: "Pasteles de harina de arroz fritos y crujientes con huevo." },
        address: "227 Võ Văn tần, TP. Hồ Chí Minh",
        bestTime: "14:00", openFrom: "13:30", openTo: "20:00", rating: 4.3, priceVND: 25000, photo: "img/botchiendatthanh.png"
    },
    {
        id: "hcm-chocoline", province: "Ho Chi Minh City", name: "Bột chiên Đạt Thành", type: "snacks",
        dish: "Chocolate tươi",
        description: { en: "Fresh artisan chocolate in a cozy, air-conditioned space.", vi: "Socola tươi, không gian nhẹ nhàng, có điều hoà.", es: "Chocolate fresco y artesanal en un espacio acogedor y con aire acondicionado." },
        address: "47 Lương Hữu Khánh, TP. Hồ Chí Minh",
        bestTime: "15:00", openFrom: "13:30", openTo: "20:00", rating: 4.4, priceVND: 25000, photo: "img/chocoline.png"
    },
    {
        id: "hcm-haiky", province: "Ho Chi Minh City", name: "Hải Ký", type: "dinner",
        dish: "Cơm chiên trứng phủ, bún gạo xào",
        description: { en: "Egg-covered fried rice with shrimp.", vi: "Cơm chiên trứng phủ tôm.", es: "Arroz frito cubierto con huevo y camarones." },
        address: "173 Nguyễn Thị Định, TP. Hồ Chí Minh",
        tip: { en: "Should also order the fried pork belly with garlic fish sauce.", vi: "Nên gọi cùng món thịt ba rọi chiên mắm tỏi.", es: "También deberías pedir la panceta de cerdo frita con salsa de pescado y ajo." },
        bestTime: "19:00", openFrom: "15:00", openTo: "23:00", rating: 4.3, priceVND: 60000, photo: "img/haiky.png"
    },
    {
        id: "hcm-bo-vien-xuanky", province: "Ho Chi Minh City", name: "Hủ tiếu bò viên Xuân Kỳ", type: "dinner",
        dish: "Hủ tiếu bò viên",
        description: { en: "Chewy clear noodles served with beef meatballs and crispy pork fat bits.", vi: "Hủ tiếu dai, ăn cùng với bò viên và tóp mỡ báo ngậy.", es: "Fideos transparentes masticables servidos con albóndigas de ternera y trozos crujientes de grasa de cerdo." },
        address: "3 Tô Ngọc Vân, TP. Hồ Chí Minh",
        bestTime: "19:00", openFrom: "14:00", openTo: "21:30", rating: 4.1, priceVND: 60000, photo: "img/bovienxuanky.png"
    },
    {
        id: "hcm-chan-ga-quai-thu", province: "Ho Chi Minh City", name: "Chân gà quái thú", type: "snacks",
        dish: "Hủ tiếu bò viên",
        description: { en: "Fried chicken feet with butter and fish sauce, served with butter-toasted bread.", vi: "Chân gà chiên mắm bơ ăn cùng bánh mì nướng sốt bơ.", es: "Patas de pollo fritas con mantequilla y salsa de pescado, servidas con pan tostado con mantequilla." },
        tip: { en: "Order via TikTok channel 'Chân gà quái thú'.", vi: "Đặt qua kênh tiktok Chân gà quái thú.", es: "Pide a través del canal de TikTok 'Chân gà quái thú'." },
        address: "Chỉ đặt mang về qua kênh Tiktok",
        bestTime: "20:00", openFrom: "14:00", openTo: "21:30", rating: 4.5, priceVND: 60000, photo: "img/changaquaithu.png"
    },
    {
        id: "hcm-lau-bo-atien", province: "Ho Chi Minh City", name: "Lẩu bò A.Tiến", type: "dinner",
        dish: "Hủ tiếu bò viên",
        description: { en: "Affordable and budget-friendly fermented fish sauce beef hotpot.", vi: "Quán lẩu bò mắm nêm, bình dân, rẻ.", es: "Hotpot de ternera económico y popular con salsa de pescado fermentada." },
        address: "Đường Tăng Nhơn Phú, TP. Hồ Chí Minh",
        bestTime: "18:30", openFrom: "6:00", openTo: "23:30", rating: 4.5, priceVND: 100000, photo: "img/lauboatien.png"
    },
];