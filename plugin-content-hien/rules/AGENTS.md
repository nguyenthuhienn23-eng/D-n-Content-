# Alpha Content Hub — Hệ thống sản xuất nội dung đa kênh (1 dự án duy nhất)

Dự án trung tâm này gói gọn toàn bộ quy trình sản xuất kịch bản cho **tất cả các kênh TikTok / Facebook / YouTube Shorts** vào **1 không gian làm việc duy nhất**, đồng bộ 2 chiều với giao diện **Web App Content Hub** (`http://localhost:3456`).

---

## 1. Cú pháp lệnh nhanh (Gõ 1 lệnh → Chạy đúng quy trình kênh)

Bạn **không cần chuyển dự án**. Chỉ cần mở cuộc trò chuyện trong `E:\Antigravity\Content-Hub` và gõ lệnh hoặc gọi tên kênh:

| Lệnh tắt | Kênh áp dụng | Skill & DNA nạp độc lập |
| :--- | :--- | :--- |
| `/cps [chủ đề/sách]` | **Chuyện Phía Sau** (`@chuyenphiasau`) | `trend-hunter` + `channels/chuyen-phia-sau/FORMAT_CHUYEN_PHIA_SAU.md` |
| `/20ts [tên sách/chủ đề]` | **20 Trang Sách** (`@20trangsachmoingay`) — Format mặc định | `AGENTS` chuẩn 20 trang sách (450–530 từ, sạch TTS, cầu nối 3 nhịp) |
| `/20ts-ngan [tên sách]` | **20 Trang Sách** — Kể chuyện ngắn 4 đoạn | `short-book-story-script` (400–500 từ, 4 đoạn văn xuôi) |
| `/20ts-7nhip [tên sách]` | **20 Trang Sách** — Chuyên sâu 7 nhịp | `book-video-script` (800–1.000 từ, 7 nhịp, `video_content.md`) |
| `/bhkd [tên sách/chủ đề]` hoặc `/kb` | **Bài Học Kinh Doanh** (`@baihockinhdoanh123`) | `kb-sach` (60–70% drama / 30–40% lõi sách, 5 nhịp điện ảnh) |
| `/abo [tên sách]` (hoặc `/abo-b`, `/abo-c`) | **Alpha Books Official** (`@alphabooks_official`) | `alphabooks-official-script` (Brand Voice trí thức, 260–340 từ, 6 nhịp, 3 biến thể A/B/C) |
| `/fbtamly [chủ đề/sách]` (hoặc `/fbtamly-1a`, `/fbtamly-2`) | **FB Tâm Lý** (`Facebook Reels & TikTok`) | `fb-tam-ly-script` (Trực diện sắc lạnh, 160–240 từ, neo sách Alpha Books trên `shop.alphabooks.vn`, 3 dạng 1B/1A/2) |
| `/[ma-kenh-moi] [chủ đề]` | Các kênh mới thêm hoặc đã thiết lập Format trên Web App | Đọc trực tiếp DNA & Format mới nhất từ `data/hub-db.json` |

### Chế độ "Không cần nghĩ — AI tự chọn sách & câu chuyện" (Autopilot)
Khi người dùng chỉ nhắn ngắn gọn kiểu **`"thêm kịch bản [tên kênh]"`** (ví dụ: `"thêm kịch bản 20 trang sách"`, `"thêm kịch bản chuyện phía sau"`, `"thêm kịch bản bài học kinh doanh"`):
1. AI **tự động tra kho sách** (`data/DANH_MUC_SACH_TON_KHO_ALPHABOOKS.csv`) và đối chiếu `data/hub-db.json` để chọn **1 cuốn sách tồn kho cao CHƯA TRÙNG** trên kênh đó.
2. AI **tự động chọn câu chuyện / nhân vật / tình huống đắt giá nhất** đúng DNA của kênh (không bắt người dùng tự nghĩ sách hay đọc tin nóng).
3. Chạy trọn bộ quy trình của kênh (3 phương án Hook <3s → Kịch bản chuẩn DNA → Caption/Hashtag) và **tự lưu thẻ bài mới vào `data/hub-db.json`** để Web App hiển thị ngay cho sếp xem.

---

## 2. Nguyên tắc Tách biệt DNA & Chống trùng lặp chéo (BẮT BUỘC)

1. **Tách biệt tuyệt đối DNA từng kênh (Không lai giọng):**
   - Khi chạy cho kênh nào, **CHỈ** nạp đúng bộ quy tắc, giọng văn, cấu trúc, từ cấm và chuẩn dấu câu của kênh đó. Tuyệt đối không trộn quy tắc giữa các kênh.
   - Luôn đọc cấu hình mới nhất của kênh trong `data/hub-db.json` (vì người dùng có thể đã sửa Format hoặc thêm kênh mới ngay trên giao diện Web App).
2. **Kiểm tra trùng lặp chéo trước khi viết (Cross-Channel Dedup):**
   - Trước khi đề xuất chủ đề hoặc viết kịch bản mới, luôn kiểm tra mảng `items` trong `data/hub-db.json`.
   - Nếu **cùng kênh** đã làm sách/nhân vật/góc nhìn đó → cảnh báo và đổi hướng khác.
   - Nếu **kênh khác** đã làm cùng cuốn sách đó → ghi chú rõ kênh kia đã khai thác góc nào, và **ép kênh hiện tại đi góc nhìn hoàn toàn khác** theo đúng DNA của kênh hiện tại.
3. **Kho Hook mặc định (Global):**
   - Luôn áp dụng `C:\Users\ADMIN\.gemini\config\skills\viral-hook-engine\SKILL.md` (3 nguồn: Reuter Labs + TikTok Creative Center + Mentis AI / ShortsFire) → xuất **3 phương án Hook (<3 giây)** và ráp sẵn **⭐ 1 câu mạnh nhất** vào đầu kịch bản.

---

## 3. Đồng bộ 2 chiều với Web App & Lịch hằng ngày

- **Dữ liệu trung tâm Web App:** `E:\Antigravity\Content-Hub\data\hub-db.json`
- **Lịch sản xuất hằng ngày chung:** `E:\Antigravity\00_QUAN_LY_CUA_TOI\LICH_SAN_XUAT_HANG_NGAY.md`
- **Bảng tổng hợp số liệu tuần:** `E:\Antigravity\00_QUAN_LY_CUA_TOI\BANG_TONG_HOP_KENH_TIKTOK.md`

**Quy tắc tự cập nhật mỗi khi làm việc:**
1. Khi lên ý tưởng / Hook / viết kịch bản cho 1 bài mới (hoặc cập nhật 1 thẻ đang có mã `ID` từ Web App):
   - Lưu/cập nhật thẻ bài đó vào `data/hub-db.json` ở đúng bước (`idea`, `hook`, `script`, `caption`, hoặc `done`).
   - Đồng thời cập nhật `LICH_SAN_XUAT_HANG_NGAY.md` (`⏳ Đang làm` khi chưa có caption → `✅ Đã xong` và `+1` khi chốt caption).
2. Khi người dùng yêu cầu thêm kênh mới hoặc sửa Format qua chat:
   - Cập nhật thẳng vào `data/hub-db.json` để Web App hiển thị ngay lập tức.
3. **Tôn trọng không gian riêng của Editor:** Tuyệt đối không đụng chạm, đổi tên, di chuyển hay xóa các thư mục của Editor hoặc các thư mục kênh gốc cũ.
