# Tóm tắt Hệ thống Content - Hiền (Bản bàn giao cho Dự án Content)

Tài liệu này giúp bất kỳ cuộc trò chuyện mới nào trong **Dự án Content** nắm trọn toàn bộ hệ thống **Content - Hiền** trong 30 giây.

## 1. Đường dẫn cốt lõi
- **Thư mục trung tâm & Web App:** `E:\Antigravity\Content-Hub`
  - Khởi động Web App 1-click: `E:\Antigravity\Content-Hub\MO_CONTENT_HUB.bat` (`http://localhost:3456` & LAN `http://192.168.14.79:3456`)
  - Dữ liệu trung tâm đồng bộ 2 chiều: `E:\Antigravity\Content-Hub\data\hub-db.json`
  - Lịch sử chat AI: `E:\Antigravity\Content-Hub\data\ai-chats.json`
  - Cấu hình Gemini / ChatGPT API Key (cục bộ): `E:\Antigravity\Content-Hub\data\ai-config.json`
  - Kho 3.747 đầu sách Alpha Books: `E:\Antigravity\Content-Hub\data\DANH_MUC_SACH_TON_KHO_ALPHABOOKS.csv`
- **Plugin hiện thanh bên trái Antigravity:** `C:\Users\ADMIN\.gemini\config\plugins\content-hien`
  - MCP App Server: `server/mcp-server.mjs` + Giao diện đóng gói: `server/app.html`
  - Script build lại giao diện Plugin sau khi sửa Web App: `node "C:\Users\ADMIN\.gemini\config\plugins\content-hien\scripts\build-app-html.mjs"`
- **Lịch sử hội thoại đầy đủ lúc xây dựng hệ thống:** `LICH_SU_HOI_THOAI_DAY_DU.md` (cùng thư mục này).

## 2. 5 kênh đang quản lý (4 kênh sẵn sàng, 1 kênh chờ Format)
1. **Chuyện Phía Sau** (`@chuyenphiasau`) — `/cps` · Tiểu sử nhân vật quốc tế, 2.400–3.200 ký tự, Hook giấu tên, diễn giải sách sâu.
2. **20 Trang Sách Mỗi Ngày** (`@20trangsachmoingay`) — `/20ts`, `/20ts-ngan`, `/20ts-7nhip` · Tình huống đời thực VN, sạch TTS 100%, cầu nối 3 nhịp chốt sách.
3. **Bài Học Kinh Doanh** (`@baihockinhdoanh123`) — `/bhkd` · 60–70% drama thương trường + 30–40% lõi sách, 5 nhịp điện ảnh, cấm giọng bán hàng & cấm gắn nhãn Alpha Books.
4. **Alpha Books Official** (`@alphabooks_official`) — `/abo`, `/abo-b`, `/abo-c` · Brand Voice trí thức điềm tĩnh, xưng hô "bạn / chúng ta", 220–295 từ (≤ 1p15–1p20 @1.1x), 3 biến thể A/B/C (đồng bộ từ `E:\FB - TIKTOK ALPHA BOOKS`).
5. **Nhà sách Alpha Books** (`@nhasachalphabooks`) — Đang chờ thiết lập Format.

## 3. Các quy tắc vận hành đã chốt
- **Giao diện:** Bảng màu xanh rêu – kem ấm (`#5D7B6F`, `#A4C3A2`, `#B0D4B8`, `#EAE7D6`, `#D7F9FA`), không dùng trắng tinh chói mắt.
- **Quy tắc chọn sách & chống trùng:**
  - Khi người dùng tự nêu tên sách → mặc định 100% là sách Alpha Books, bỏ qua bước nghi ngờ NXB và đi thẳng vào tìm hiểu & viết.
  - Khi AI tự chọn sách (Autopilot) → chỉ chọn từ sách chính hãng Alpha Books (`BIZ`, `HBR`, `OMEGA`, `Gen`, `Sống`, có link `shop.alphabooks.vn`, tồn kho ≥ 15), cấm bịa tên sách.
  - **Được phép lặp lại cùng 1 cuốn sách**, chỉ **CẤM lặp lại kịch bản / câu chuyện / góc diễn giải đã làm**.
- **Tự động sửa chính tả & ngữ pháp 2 vòng:** Mọi kịch bản viết trong `🤖 AI Viết Kịch Bản` tự động chạy qua vòng Biên tập viên Tiếng Việt (`temperature: 0.1`) trước khi trả về màn hình, dùng chữ số thống nhất, sạch lỗi chính tả/TTS.
- **Research trực tiếp theo gu từng kênh (giới hạn 14–30 ngày mới nhất + hiện ngày đăng):**
  - Chuyện Phía Sau: nhân vật quốc tế có câu chuyện/góc khuất.
  - Bài Học Kinh Doanh: kinh doanh, doanh nghiệp, khởi nghiệp, mô hình & chiến lược kinh doanh.
  - 20 Trang Sách & Alpha Books Official: câu chuyện đời sống, công sở, tài chính cá nhân, tâm lý, VnExpress Góc nhìn.
- **Tôn trọng không gian riêng của Editor:** Tuyệt đối không đụng chạm, đổi tên, di chuyển hay xóa các thư mục của Editor.
