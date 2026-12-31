# Dự Án Content — Alpha Content Hub (`Content - Hiền`)

Hệ thống sản xuất nội dung đa kênh (TikTok & Facebook Reels) cho 6 kênh nội dung sách & tâm lý của Alpha Books, bao gồm Web App nội bộ, Plugin/MCP App tích hợp Antigravity, bộ Skill chuẩn hóa DNA từng kênh và tài liệu báo cáo.

## Cấu trúc thư mục

- `content-hub/` — Web App nội bộ (`http://localhost:3456`), dữ liệu kênh (`data/hub-db.json`), kho 3.757 sách tồn kho (`data/DANH_MUC_SACH_TON_KHO_ALPHABOOKS.csv`), quy tắc `AGENTS.md` và hướng dẫn sử dụng.
- `plugin-content-hien/` — Plugin & MCP App tích hợp trực tiếp vào Antigravity (`skills/`, `rules/`, `server/`, `ui-src/`).
- `bao-cao/` — Báo cáo Kỳ khởi đầu (18–30/12/2026) và Báo cáo Kiểm toán Hệ thống.

## 6 Kênh đang quản lý

1. **Chuyện Phía Sau** (`@chuyenphiasau`) — `/cps`
2. **20 Trang Sách Mỗi Ngày** (`@20trangsachmoingay`) — `/20ts`, `/20ts-ngan`, `/20ts-7nhip`
3. **Bài Học Kinh Doanh** (`@baihockinhdoanh123`) — `/bhkd`, `/kb`
4. **Nhà sách Alpha Books** (`@nhasachalphabooks`) — `/nsab`
5. **Alpha Books Official** (`@alphabooks_official`) — `/abo`, `/abo-b`, `/abo-c`
6. **FB Tâm Lý** (`Facebook Reels & TikTok`) — `/fbtamly`, `/fbtamly-1a`, `/fbtamly-2`

## Khởi chạy nhanh (Local)

1. Tạo file `content-hub/data/ai-config.json` từ mẫu `content-hub/data/ai-config.example.json` và dán Gemini/OpenAI API Key của bạn (file này đã được chặn trong `.gitignore` để không bao giờ lộ lên GitHub).
2. Chạy `content-hub/MO_CONTENT_HUB.bat` hoặc:
   ```bash
   cd content-hub/webapp
   node server.js
   ```
3. Mở trình duyệt tại `http://localhost:3456`.
