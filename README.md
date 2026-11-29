# Raoute

Website lập kế hoạch du lịch với AI, kèm Food Tour Việt Nam. Viết bằng HTML, CSS và JavaScript thuần: không framework, không bước build.

## Tính năng

- **Lập lịch trình bằng AI:** trò chuyện để nêu điểm đến, điểm đi, người đi cùng, thời gian và sở thích; nhận lịch trình theo ngày.
- **Chỉnh lịch trình:** đổi hoặc thêm địa điểm, chuyến bay, khách sạn, hãng xe đưa đón; xem trên bản đồ.
- **Food Tour Việt Nam:** chọn tỉnh thành, xếp lịch ăn uống, xem quán trên bản đồ.
- **Start journey:** đi lần lượt từng điểm dừng bằng chỉ đường của Google Maps.
- **Tài khoản:** đăng ký bằng email hoặc Google, hồ sơ cá nhân, lưu tối đa 3 chuyến đi, giới hạn 5 lịch trình mỗi ngày (giá trị mặc định).
- **Tuỳ chỉnh:** tiếng Anh, Việt, Tây Ban Nha; USD, VND, EUR; °C hoặc °F; giao diện sáng và tối.
- **Trang thông tin:** About, Contact (có chatbot hỗ trợ), FAQ, Privacy policy, Imprint, Terms of service.

## Cấu trúc thư mục

Mọi file nằm ở thư mục gốc, ảnh nằm trong `img/`.

| Trang | File |
|---|---|
| Trang chủ | `index.html`, `script.js`, `home-extras.js`, `home-extras.css`, `home-polish.js`, `home-polish.css` |
| Lập kế hoạch | `planning.html`, `planning.js`, `planning.css` |
| Lịch trình | `itinerary.html`, `itinerary.js`, `itinerary.css`, `journey.js` |
| Food Tour | `foodtour.html`, `foodtour.js`, `foodtour.css`, `foodplaces.js` (dữ liệu quán), `foodslides.js` (ảnh trang đầu), `journey.js` |
| Tài khoản | `account.html`, `account.js`, `account.css`, `account-v2.css` |
| Cài đặt | `usersettings.html`, `usersettings.js`, `usersettings.css` |
| About | `about.html`, `about.css` |
| Contact | `contact.html`, `contact.js`, `contact.css` |
| FAQ, Privacy, Imprint | `faq.html`, `privacy.html`, `imprint.html`, `privacy.css` |
| Terms of service | `terms.html` |

File dùng chung:

| File | Vai trò |
|---|---|
| `nav.js`, `nav.css` | Thanh điều hướng, menu tài khoản, giao diện sáng/tối |
| `settings.js`, `settings.css` | Ngôn ngữ, tiền tệ, nhiệt độ |
| `auth.js` | Đăng nhập, giới hạn lượt dùng, gọi backend |
| `profile-ui.js` | Logo chữ và ảnh đại diện |
| `style.css`, `theme.css`, `pages-polish.css` | Giao diện chung |
| `site.webmanifest` | Biểu tượng và thông tin ứng dụng web |
| `config.example.js` | Mẫu cấu hình |
| `config.js` | Cấu hình thật, tự tạo, không đưa lên Git |

## Chạy thử trên máy

1. Tạo file cấu hình:

   ```bash
   cp config.example.js config.js        # Windows: copy config.example.js config.js
   ```

2. Điền giá trị vào `config.js` (xem phần Cấu hình).
3. Mở một máy chủ tĩnh tại thư mục dự án:

   ```bash
   python -m http.server 5500
   ```

4. Truy cập `http://localhost:5500`.

Không mở trực tiếp file HTML bằng cách nhấp đúp: đăng nhập cần `https` hoặc `localhost`.

## Cấu hình

| Biến | Bắt buộc | Dùng cho |
|---|---|---|
| `RAOUTE_API_URL` | Có, cho tính năng AI | Lịch trình, gợi ý, chatbot (định dạng Gemini `generateContent`) |
| `RAOUTE_BACKEND_URL` | Không | Tài khoản đám mây, hồ sơ, chuyến đi đã lưu |
| `window.RAOUTE_GOOGLE_CLIENT_ID` | Không | Đăng nhập Google |
| `PEXELS_API_KEY` | Không | Ảnh địa điểm |
| `GOOGLE_PLACES_API_KEY` | Không | Ảnh và toạ độ chính xác |
| `CARTO_API_KEY` | Không | Nền bản đồ |
| `window.RAOUTE_FEEDBACK_ENDPOINT` | Không | Nơi nhận góp ý |
| `window.RAOUTE_DAILY_LIMIT` | Không | Giới hạn mỗi ngày khi không có backend |

Mọi khoá trong `config.js` đều hiển thị với người truy cập web. Hãy giới hạn khoá theo tên miền và đặt hạn mức. Muốn giấu hẳn khoá AI, trỏ `RAOUTE_API_URL` tới một proxy phía máy chủ.

### Backend (tuỳ chọn)

Chế độ đám mây dùng Google Sheet và Google Apps Script. Web app cần triển khai với **Execute as: Me** và **Who has access: Anyone**. Mở URL `/exec` trên trình duyệt phải thấy JSON bắt đầu bằng `{"ok":true,"service":"raoute"`. Sau mỗi lần sửa mã, triển khai một phiên bản mới. Kiểm tra từ web bằng lệnh `RaouteAuth.diagnose()` trong console.

Mã nguồn Apps Script chưa nằm trong kho mã này.

Không có backend, tài khoản và bộ đếm lượt chỉ lưu trong trình duyệt của từng người.

## Triển khai lên Vercel

Dự án là trang tĩnh: **Framework Preset: Other**, không có lệnh build.

### Cách 1: Vercel CLI (đơn giản nhất)

```bash
npm i -g vercel
vercel          # bản xem thử
vercel --prod   # bản chính thức
```

CLI tải lên các file trong thư mục trên máy bạn, gồm cả `config.js`. Không thêm `config.js` vào `.vercelignore`. Sau khi deploy, mở `https://TEN-MIEN/config.js` để chắc file đã có.

### Cách 2: Kết nối kho Git

`config.js` bị `.gitignore` loại ra nên **sẽ không có trên web**, và tính năng AI không hoạt động. Cần thêm một bước build sinh `config.js` từ biến môi trường của Vercel, hoặc dùng Cách 1.

Nếu `config.js` từng được commit, gỡ nó khỏi Git bằng `git rm --cached config.js` và tạo khoá mới, vì khoá cũ vẫn còn trong lịch sử.

### Kiểm tra sau khi deploy

- [ ] Tạo thử một lịch trình.
- [ ] Mở Food Tour, bản đồ hiện đúng.
- [ ] Đăng ký, đăng nhập, lưu và mở lại một chuyến đi.
- [ ] Đăng nhập Google (đã thêm tên miền vào Authorized JavaScript origins).
- [ ] Giới hạn khoá API theo tên miền mới.
- [ ] Gửi một góp ý thử; lần đầu FormSubmit gửi email kích hoạt.
- [ ] Tên file ảnh trong `img/` khớp chữ hoa/thường (máy chủ phân biệt).

## Dịch vụ bên ngoài

Gemini (hoặc proxy của bạn), Google Apps Script, Google Identity, Google Places, Google Maps, Pexels, Wikipedia và Wikimedia Commons, r.jina.ai, CARTO, OpenStreetMap (Nominatim), Photon, open.er-api.com (tỷ giá), FormSubmit, Leaflet, Font Awesome, Google Fonts.