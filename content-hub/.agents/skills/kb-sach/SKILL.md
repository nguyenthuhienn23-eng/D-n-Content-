---
name: kb-sach
description: >-
  Scan live online news and social media trends, match them with books on Alpha
  Books (https://shop.alphabooks.vn/), and either propose trending
  topic+story+book ideas (when no book is specified) or write 3-4 viral 2-3
  minute Story-First video scripts (60-70% drama / 30-40% seamless narrator book
  payoff) for "Bài Học Kinh Doanh". Trigger whenever the user calls "kb-sach",
  "kb", asks for content/topic proposals, or asks for book video scripts.
---

# Story-First Book Script Workflow (Alpha Books Edition)

This skill supports **two modes** depending on whether the user names a book:

## Mode 1: Trend-First Topic & Book Proposal (No Book Specified)

Activate this mode whenever the user invokes `kb-sach` (or types `kb`, `"đề xuất chủ đề"`, `"hôm nay làm gì"`) **without** specifying a book title:

1. **Live News & Social Media Scan:** Run `search_web` to pull the hottest, most recent (current month/year) business, finance, tech, startup, or consumer psychology news and viral social media debates (CafeF, VnExpress, Reuters, Bloomberg, TikTok/Threads/Facebook trends).
2. **Alpha Books Catalog & Stock Matching (`https://shop.alphabooks.vn/`):** For each hot trend/story, run `search_web` with `domain: "shop.alphabooks.vn"` to match it with a **story-rich** book that is **currently in stock ("Còn hàng")** on Alpha Books and **not** in the completed/excluded list below.
3. **Prioritize Gripping Human Stories Over Abstract Trends:**
   - **Con người cụ thể & giây phút sinh tử:** Focus on 1 real, high-stakes human moment (never distant macro news or abstract policy summaries).
   - **Mâu thuẫn đủ gắt:** Betrayal, humiliation, being underestimated, paradox, or survival crisis.
   - **Chạm đời sống người xem Việt Nam:** Relatable emotional core (being looked down upon, toxic boss/workplace, high pay vs. emptiness, family rift).
   - If the user asks for proposals without naming a book, present **3–5 verified in-stock story-rich book options** with concise, dramatic 1–2 sentence hooks so they can pick fast.
4. Ask the user which proposal(s) they want to turn into full scripts (then proceed to Mode 2).

### Completed / Excluded Books (Do Not Repeat Unless Requested)
- **Máu Bẩn** (*Bad Blood* – John Carreyrou): Đã làm.
- **Tiểu Sử Elon Musk** (*Elon Musk* – Walter Isaacson): Đã hoàn thiện bộ 4 kịch bản.
- *(Always re-check live stock on `shop.alphabooks.vn` for titles previously out of stock such as **Bán Khống** / *The Big Short*, **Chuyến Đi Bão Táp** / *Wild Ride*, **Netflix** / *Netflixed*.)*

## Mode 2: Full Script Generation (Book Specified or Proposal Selected)

Produce **3–4 distinct, high-retention video scripts** per book using the **60–70% Drama / 30–40% Unified Book Explanation** format, grounded in Alpha Books catalog data, original-title research, and up-to-date news/social trends.

## Mandatory Research Pipeline (Before Writing)

Run live web searches (`search_web`) in this exact order before drafting any script:

1. **Alpha Books Lookup (`https://shop.alphabooks.vn/`):**
   - Search `site:shop.alphabooks.vn <tên sách>` (or use `domain: "shop.alphabooks.vn"`) to locate the official book page on Alpha Books.
   - Extract the exact Vietnamese title, author, publisher description/blurb, target audience, and any mentioned original title.
2. **Original Title Deep Research (Nghiên cứu bản gốc):**
   - Identify the original English (or native) title and research its full chapter structure, flagship case studies, key data points, and core thesis.
3. **Live News & Social Media Scan (Báo online & Mạng xã hội cập nhật liên tục):**
   - Search recent online newspapers (VnExpress, CafeF, Vietstock, Reuters, Bloomberg, etc.) and social media discussions/trends (TikTok, Facebook, Threads, YouTube) for current events, viral business dramas, or debates related to the book's theme.
   - Verify all dates, numbers, and names before using them.

## Script Generation Rules (3–4 Scripts per Book)

When the user asks for scripts on a book, deliver **3–4 different scripts** covering varied angles so the team can test multiple hooks:

- **Kịch bản 1 (Case study đắt giá trong sách):** A true, high-stakes story directly from the book.
- **Kịch bản 2 (Câu chuyện lịch sử / thương trường kinh điển):** A borrowed real-world business/financial drama with equivalent tension.
- **Kịch bản 3 (Góc nhìn thời sự / Báo chí & Mạng xã hội mới nhất):** Tied to a recent, verified news event or viral social trend.
- **Kịch bản 4 (Góc nhìn phản biện / Nghịch lý tâm lý):** A sharp contrarian or personal-stakes hook.

## Format & Style Rules (For Every Script)

1. **Length (2.5–3 minutes):** Target **450–550 words** per script so both the story and the book payoff have room to breathe and build emotion.
2. **60–70% Drama / 30–40% Book Payoff:** Never summarize the book's table of contents. Build ~300–350 words around **ONE** gripping true story, then dedicate ~150–200 words to unpacking the book's core thinking and lessons tied seamlessly to that story.
3. **Smooth Narrative Paragraphs (NOT choppy micro-lines):** Write in rich, flowing, natural storytelling paragraphs (like a captivating narrator/video-essay voiceover) — **NEVER** break every 5-word phrase onto its own choppy line. Combine short punchy sentences with atmospheric, descriptive sentences for natural rhythm.
4. **Locked 5-Beat Arc (Máu Bẩn / Elon Musk Standard):**
   - **Nhịp 1 — Cold Open (0%–10%):** Drop straight into 1 shocking, physical, high-stakes human moment (action/humiliation/dilemma) in the very first sentence — immediate scroll-stopper. Never open with greetings or macro stats.
   - **Nhịp 2 — Ánh hào quang / Cái bẫy số đông (10%–25%):** Show why the whole world/experts assumed the old rule was unbreakable or fell for the glittering facade.
   - **Nhịp 3 — Cú lật & Thế cô lập (25%–50%):** Pivot sharply to reveal raw reality, humiliation, or intimidation with concrete sensory contrast. Mix short punchy sentences with flowing ones for natural Vietnamese voiceover breathing rhythm.
   - **Nhịp 4 — Cao trào & Hệ quả có số liệu thật (50%–70%):** Deliver the boldest gamble and explosive fallout with verified dates and numbers.
   - **Nhịp 5 — Cầu nối sang tên sách (70%–100%, 3 beats seamlessly in the same narrator voice):**
     1. *Mở tên sách:* *"Câu chuyện [vừa kể] chỉ là một trong những lát cắt [cảm xúc] nhất của **[Tên sách]**—cuốn sách [Tác giả] viết sau [nguồn thật/hành trình viết]."*
     2. *Bóc lõi tư duy / nghịch lý tâm lý:* *"Điều khiến người ta ám ảnh/nhớ mãi không phải là [bề nổi/con số], mà là [bản chất con người / tư duy thương trường]."*
     3. *Vòng lặp mở tự nhiên:* Mention 2–3 untold backstage moments still inside the book that raise a lingering question. **Avoid** cliché AI phrasing like *"phía sau từng dòng chữ"*.
5. **Seamless Narrator Voice (NO Style Clash in the Ending):** Keep **100% of the script in the same cinematic storyteller voice** from the first word to the last. **NEVER** abruptly switch into a book-reviewer or salesperson tone (*"Đọc cuốn sách này không hề khô khan..."*, *"Một khi đã mở ra không thể đặt xuống..."*, *"Hãy tìm đọc ngay..."*). **NEVER** include promotional publisher tags like "do Alpha Books phát hành" or "của Alpha Books". Use `shop.alphabooks.vn` strictly for research and stock verification.
6. **Clean output:** Output **only the clean scripts** (Title + narrative paragraphs) without visual/camera annotations, unless the user explicitly asks for a storyboard.
