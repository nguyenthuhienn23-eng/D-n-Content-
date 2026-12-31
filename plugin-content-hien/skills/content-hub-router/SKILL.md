---
name: content-hub-router
description: >-
  Điều phối sản xuất nội dung đa kênh trong Alpha Content Hub. Tự động định tuyến
  lệnh nhanh (/cps, /20ts, /20ts-ngan, /20ts-7nhip, /bhkd, /kb hoặc mã lệnh kênh mới),
  đọc cấu hình DNA mới nhất từ data/hub-db.json, kiểm tra trùng lặp chéo giữa tất cả các kênh,
  và đồng bộ kịch bản/trạng thái về Web App Content Hub + Lịch sản xuất hằng ngày.
---

# Content Hub Router — Điều Phối Đa Kênh & Chống Trùng Lặp

Kích hoạt skill này mỗi khi người dùng gọi lệnh kênh (`/cps`, `/20ts`, `/20ts-ngan`, `/20ts-7nhip`, `/bhkd`, `/kb`, hoặc tên kênh bất kỳ) hay dán lệnh tạo từ **Web App Content Hub**.

## Quy trình 5 bước chuẩn

### Bước 1: Xác định Kênh & Format (Nạp đúng DNA độc lập)
1. Đọc file `E:\Antigravity\Content-Hub\data\hub-db.json` để lấy thông tin mới nhất của kênh và Format được chọn (ưu tiên cấu hình người dùng đã chỉnh trên Web App).
2. Nạp thêm skill chuyên sâu tương ứng (chỉ nạp đúng kênh đang chạy, không trộn lẫn):
   - `chuyen-phia-sau` → `.agents/skills/trend-hunter/SKILL.md` + `channels/chuyen-phia-sau/FORMAT_CHUYEN_PHIA_SAU.md`
   - `20-trang-sach` (mặc định) → Chuẩn 450–530 từ, tình huống đời thực VN, sạch TTS, cầu nối 3 nhịp chốt sách (trong `data/hub-db.json`)
   - `20-trang-sach` (ngắn 4 đoạn) → `.agents/skills/short-book-story-script/SKILL.md`
   - `20-trang-sach` (7 nhịp) → `.agents/skills/book-video-script/SKILL.md`
   - `bai-hoc-kinh-doanh` → `.agents/skills/kb-sach/SKILL.md`
   - `alphabooks-official` → `skills/alphabooks-official-script/SKILL.md`
   - `fb-tam-ly` → `skills/fb-tam-ly-script/SKILL.md` (Trực diện sắc lạnh, neo sách Alpha Books trên `shop.alphabooks.vn`, 3 dạng 1B/1A/2)
   - Kênh mới / kênh khác → Đọc trực tiếp `dna`, `formats` trong `data/hub-db.json`.
3. Luôn áp dụng thêm `C:\Users\ADMIN\.gemini\config\skills\viral-hook-engine\SKILL.md` để xuất 3 phương án Hook (<3 giây).

### Bước 2: Kiểm tra trùng lặp chéo (Cross-Channel Dedup)
1. Quét mảng `items` trong `E:\Antigravity\Content-Hub\data\hub-db.json` theo:
   - Tên sách (`bookTitle`)
   - Chủ đề / nhân vật (`title`, `angle`, `tags`)
2. Xử lý kết quả:
   - Nếu **trùng trên chính kênh hiện tại**: Báo rõ bài đã làm ngày nào và đề xuất góc khai thác/câu chuyện mới hoàn toàn.
   - Nếu **trùng sách trên kênh khác**: Báo 1 dòng ngắn (*"Lưu ý: Cuốn X đã được làm trên kênh Y theo góc Z → bài này sẽ khai thác góc W riêng cho kênh hiện tại"*).
   - Nếu **chưa trùng**: Xác nhận sạch trùng và đi tiếp.

### Bước 3: Triển khai theo đúng quy trình kênh
- Chạy đúng các bước và quy tắc cấm của kênh/format đã chọn.
- Nếu là lệnh copy từ Web App có kèm `[ID: item_xxx]`, cập nhật trực tiếp vào đúng thẻ `item_xxx` đó.

### Bước 4: Đồng bộ về Web App (`data/hub-db.json`)
- Sau khi hoàn thành bước nào (Ý tưởng / 3 Hook / Kịch bản / Caption), cập nhật trường tương ứng (`stage`, `hooks`, `selectedHook`, `script`, `captions`, `hashtags`, `updatedAt`) vào `E:\Antigravity\Content-Hub\data\hub-db.json` bằng script nhỏ hoặc chỉnh sửa trực tiếp (giữ nguyên chuẩn UTF-8 JSON hợp lệ).

### Bước 5: Đồng bộ Lịch sản xuất hằng ngày
- Cập nhật `E:\Antigravity\00_QUAN_LY_CUA_TOI\LICH_SAN_XUAT_HANG_NGAY.md`:
  - Lên ý tưởng / viết kịch bản (chưa caption) → `⏳ Đang làm (chưa tới bước caption)`
  - Chốt caption / hashtag → `✅ Đã xong` và `+1` vào chỉ tiêu ngày của kênh.
