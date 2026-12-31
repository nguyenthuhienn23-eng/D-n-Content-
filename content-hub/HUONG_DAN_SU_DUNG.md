# HƯỚNG DẪN SỬ DỤNG CHI TIẾT — ALPHA CONTENT HUB

Tài liệu hướng dẫn từng bước cách vận hành **Hệ thống Sản xuất Nội dung Đa kênh (Alpha Content Hub)** kết hợp giữa **1 dự án Antigravity trung tâm** (`E:\Antigravity\Content-Hub`) và **Web App quản lý trực quan** (`http://localhost:3456`).

---

## PHẦN 1: KHỞI ĐỘNG MỖI SÁNG (10 GIÂY)

1. **Bật Web App:**
   - Vào thư mục `E:\Antigravity\Content-Hub` và bấm đúp file **`MO_CONTENT_HUB.bat`**.
   - Một cửa sổ màu đen sẽ hiện lên và tự mở trình duyệt tại `http://localhost:3456`.
   - **Lưu ý:** Cứ thu nhỏ cửa sổ màu đen đó xuống thanh taskbar (không bấm dấu `X` tắt đi vì tắt là Web App ngừng chạy).
2. **Mở đúng 1 dự án Antigravity duy nhất:**
   - Mở thư mục **`E:\Antigravity\Content-Hub`** làm workspace trong Antigravity.
   - Từ giờ bạn làm kịch bản cho **tất cả các kênh** ngay trong 1 cửa sổ này, không cần mở từng thư mục dự án riêng nữa.
3. **Gửi link cho sếp xem (nếu cần):**
   - Nhìn góc trên bên trái Web App mục **Link mở trên máy sếp (LAN)** (ví dụ `http://192.168.14.79:3456`), bấm nút 📋 để copy gửi cho sếp. Máy sếp chỉ cần cùng mạng Wi-Fi/LAN công ty là mở trình duyệt xem trực tiếp được.

---

## PHẦN 2: 4 TÌNH HUỐNG LÀM KỊCH BẢN HẰNG NGÀY

### Tình huống A — Chưa nghĩ ra chủ đề/sách, muốn AI tự chọn hết (Nhanh nhất)
Bạn không cần mở báo đọc tin hay nghĩ tên sách. Chỉ cần nhắn đúng **1 câu ngắn** trong dự án `E:\Antigravity\Content-Hub`:
- `thêm kịch bản chuyện phía sau`
- `thêm kịch bản 20 trang sách`
- `thêm kịch bản bài học kinh doanh`

**Hệ thống sẽ tự làm trọn gói:**
1. Quét lịch sử toàn bộ các kênh để tránh trùng lặp.
2. Tự chọn 1 cuốn sách tồn kho cao của Alpha Books + câu chuyện/nhân vật cuốn nhất đúng gu kênh.
3. Xuất **3 phương án Hook (<3 giây)** + **Kịch bản hoàn chỉnh** đúng giọng văn & độ dài kênh.
4. Tự đẩy thẻ bài mới lên Web App (bấm **`🔄 Làm mới dữ liệu`** trên Web App là thấy ngay).

---

### Tình huống B — Đã có sẵn tên sách hoặc chủ đề muốn làm
Nhắn theo cú pháp lệnh tắt của từng kênh:

| Kênh | Cú pháp mẫu | Đặc trưng tự động áp dụng |
| :--- | :--- | :--- |
| **Chuyện Phía Sau** | `/cps Warren Buffett` hoặc `/cps [tên sách]` | Tiểu sử nhân vật quốc tế, 2.400–3.200 ký tự, Hook giấu tên, diễn giải sách sâu |
| **20 Trang Sách (Mặc định)** | `/20ts Tâm lý học về tiền` | 450–530 từ, tình huống VN 2 nhân vật, sạch TTS 100%, cầu nối 3 nhịp |
| **20 Trang Sách (Ngắn 4 đoạn)** | `/20ts-ngan Thiên nga đen` | 400–500 từ, 4 đoạn văn xuôi liền mạch, đề xuất 3–5 câu chuyện trước |
| **20 Trang Sách (Sâu 7 nhịp)** | `/20ts-7nhip Sức mạnh của thói quen` | 800–1.000 từ, 7 nhịp chuyên sâu, đóng gói `video_content.md` |
| **Bài Học Kinh Doanh** | `/bhkd [tên sách hoặc vụ việc]` | 60–70% drama thương trường + 30–40% lõi sách, 5 nhịp điện ảnh, cấm giọng bán hàng |

---

### Tình huống C — Muốn tự săn tin nóng hoặc chọn sách trên Web App trước
1. **Săn tin nóng + Tự ghép sách:** Bấm **`🔎 Trung tâm Research`** ở thanh bên trái → chọn kênh → bấm **`🔍 Quét ngay trên Web`**.
   - Phần trên là **tin nóng mới nhất** kèm 2 cuốn sách Alpha Books tự ghép.
   - Phần dưới là **top sách tồn kho cao chưa từng làm trên kênh đó**.
   - Ưng tin/sách nào, bấm **`➕ Đưa vào luồng & Sinh lệnh`** → Web App tự tạo thẻ Kanban và copy sẵn câu lệnh → bạn dán (`Ctrl + V`) sang Antigravity là xong.
2. **Tìm đích danh 1 cuốn trong 3.747 sách tồn kho:** Bấm **`📚 Kho sách Alpha Books`** → gõ từ khóa tìm sách → bấm **`+ Tạo bài`**.

---

### Tình huống D — Biên tập, soát TTS & Chốt Caption (+1 KPI ngày)
- Khi muốn sửa kịch bản, nhắn trực tiếp trong Antigravity (VD: *"đổi hook 2 gắt hơn"*, *"rút ngắn đoạn 2"*).
- Khi chốt kịch bản, nhắn: **"Chốt bài này, viết caption & hashtag"**.
  - AI sẽ xuất Caption/Hashtag, tự chuyển thẻ bài trên Web App sang cột **`✅ 6. Hoàn thành`** và tự cộng **`+1`** vào KPI ngày trên cả Web App lẫn file `LICH_SAN_XUAT_HANG_NGAY.md`.
- Trên Web App, bấm vào bất kỳ thẻ bài nào để:
  - Xem **bộ đếm từ / ký tự** và **thanh soát lỗi TTS tự động** (tự báo nếu lỡ dính dấu `—`, ngoặc đơn `()`, ký tự `*#`, hoặc câu dài >38 từ).
  - Bấm **`📋 Copy lời thoại sạch`** để dán thẳng sang công cụ đọc giọng TTS.
  - Bấm **`📋 Copy Caption`** để đăng TikTok.

---

## PHẦN 3: THÊM KÊNH MỚI & SỬA FORMAT NGAY TRÊN WEB APP

### 1. Thêm kênh mới (TikTok / Facebook / YouTube)
1. Nhìn cột menu bên trái, bấm nút **`+ Thêm kênh`**.
2. Điền tên kênh, `@handle`, nền tảng, lệnh tắt (VD: `/fb-alpha`), KPI/ngày → bấm **`💾 Lưu kênh mới`**.
3. Kênh mới xuất hiện ngay trên thanh bên trái.

### 2. Sửa hình thức content / Thiết lập Format cho 2 kênh chờ (`@nhasachalphabooks`, `@alphabooks_official`)
1. Bấm vào tên kênh ở thanh bên trái.
2. Chuyển sang tab **`⚙️ Cài đặt Kênh & Format`**.
3. Chỉnh trực tiếp định vị, giọng văn, quy tắc vàng, quy tắc cấm.
4. Bấm **`+ Thêm Format mới`** (1 kênh có thể có nhiều Format) → điền tên Format, lệnh tắt, độ dài, cấu trúc các nhịp → bấm **`💾 Lưu cấu hình kênh`**.
5. Mọi thay đổi tự lưu vào `data/hub-db.json` và có hiệu lực ngay cho các kịch bản tiếp theo (không ảnh hưởng kịch bản cũ, không lẫn sang kênh khác).

---

## PHẦN 4: CÁCH DEMO CHO SẾP XEM TRONG 2 PHÚT

Khi báo cáo sếp, bạn chỉ cần mở 4 màn hình theo đúng thứ tự sau:
1. **`📊 Tổng quan hệ thống`**: Cho sếp thấy đủ **5 kênh**, KPI ngày hôm nay, tổng kho kịch bản và bảng số liệu tuần.
2. **`🗂️ Tất cả luồng việc`**: Cho sếp thấy mọi bài viết của tất cả các kênh đều đi qua **1 quy trình 6 bước thống nhất** (`Research → Chốt Ý tưởng → 3 Hook → Kịch bản → Chốt Caption → Hoàn thành`).
3. **Bấm vào 1 kênh → tab `🧬 Quy trình & DNA kênh`**: Cho sếp thấy mỗi kênh có **giọng văn & quy tắc cấm tách biệt hoàn toàn** nên không bị lai giọng.
4. **`🛡️ Radar chống trùng lặp`**: Gõ thử `"Sức mạnh của thói quen"` rồi bấm quét → cho sếp thấy hệ thống **tự phát hiện trùng lặp chéo** giữa các kênh và tự gợi ý cách tách góc khai thác.

---

## PHẦN 5: XỬ LÝ NHANH LỖI THƯỜNG GẶP

- **Mở `http://localhost:3456` báo không kết nối được:** Bấm đúp lại file `MO_CONTENT_HUB.bat` (có thể trước đó bạn đã tắt cửa sổ đen chạy nền).
- **Vừa chạy xong trong Antigravity nhưng trên Web App chưa hiện thẻ mới:** Bấm nút **`🔄 Làm mới dữ liệu`** ở góc trên bên phải (hoặc bấm `F5`).
- **Máy sếp mở link LAN không vào được:** Kiểm tra xem 2 máy có chung mạng Wi-Fi/LAN công ty không; nếu chung mạng mà vẫn bị chặn thì báo Antigravity mở cổng `3456` trên Windows Firewall là vào được ngay.
