---
name: book-video-script
description: Viết, biên tập, rà soát và chuẩn hóa kịch bản video chia sẻ tư duy/bài học từ sách theo công thức 7 nhịp (hook nghịch lý → xoáy sâu đời thực → câu hỏi chuyển → giải mã bằng sách → phản biện không đổ lỗi → quay lại tình huống đầu → câu kết đắt giá), tối ưu cho giọng đọc TTS tiếng Việt và đóng gói đúng format video_content.md cho pipeline Video-AI.
---

# Book Video Script (Series Chia Sẻ Tư Duy Từ Sách)

Dùng skill này khi người dùng muốn:
- Viết mới kịch bản video từ một cuốn sách.
- Rà soát / check format một kịch bản sách có sẵn.
- Chuẩn hóa lời thoại thô thành file `video_content.md` sẵn sàng đưa vào pipeline tạo voice, ảnh và dựng video.

> **Nguyên tắc cốt lõi:** Không tóm tắt sách kiểu mục lục. Luôn mở bằng một **nghịch lý tâm lý hoặc bài toán đời thực**, rồi mới dùng cuốn sách như chìa khóa giải mã.
>
> **Số lượng mặc định mỗi cuốn sách:** Khi người dùng yêu cầu viết kịch bản cho **1 cuốn sách**, luôn viết **3 – 5 kịch bản** khác nhau (mỗi kịch bản khai thác **1 nghịch lý / cơ chế / góc nhìn riêng biệt** trong sách, không viết lại cùng 1 ý). Chỉ viết 1 kịch bản khi người dùng nói rõ muốn đúng 1 kịch bản hoặc đang rà soát/sửa 1 kịch bản có sẵn.

---

## 1. Thông số chuẩn của kịch bản

| Hạng mục | Chuẩn chốt |
|---|---|
| **Độ dài lời thoại** | **800 – 1.000 từ** (~3,5 – 5 phút voiceover tiếng Việt) |
| **Độ dài đoạn** | **1 – 3 câu / đoạn** (câu đinh/twist tách riêng 1 dòng để tạo nhịp nghỉ) |
| **Độ dài câu** | Ưu tiên ngắn–vừa, tránh câu vượt quá **35–40 từ** |
| **Giọng văn** | Sắc sảo, đồng cảm, giàu hình ảnh đời thực, **không phán xét / không đổ lỗi** |
| **Cường độ ngôn ngữ** | Nhấn mạnh từ ngữ có lực ở hook, nút thắt, phản biện và câu kết; giữ phần giải thích rõ ràng, tự nhiên như đang kể chuyện |

---

## 2. Công thức 7 nhịp bắt buộc (Narrative Blueprint)

1. **Nhịp 1 — Hook nghịch lý / Tình huống đánh trúng tâm lý** *(1 đoạn nén chặt, 3–4 câu — ưu tiên tuyệt đối vì hook quyết định người xem có ở lại hay không)*
   - **Cấm mở kiểu nhạt/giới thiệu:** không dùng *"Nhiều người nghĩ..."*, *"Trong cuộc sống..."*, *"Hôm nay mình sẽ..."*.
   - **Cấm lặp khuôn câu giữa các kịch bản của cùng 1 cuốn sách:** tuyệt đối KHÔNG dùng đi dùng lại cùng 1 vỏ câu (ví dụ lặp 3–4 lần kiểu *"Bạn... Người A thì bị..., còn người B thì được... Nghịch lý ở chỗ..."*).
   - **Câu 1 phải dừng ngón tay ngay trong 2 giây đầu:** đứng một mình vẫn đủ sức gây nhói, gây tò mò hoặc bẻ nhận thức — ưu tiên xoay vòng nhiều kiểu hook mạnh khác nhau:
     - *Tuyên ngôn lật kèo:* đập thẳng vào nỗi sợ/sự thật phũ phàng (ví dụ: *"Nếu 1 thực tập sinh có thể làm thay hết việc bạn đang tự hào..."*).
     - *Cơ chế ngầm / mặt tối:* gọi tên thứ âm thầm điều khiển mình (ví dụ: *"Cách êm ái nhất để đánh cắp tương lai của một người không phải là..., mà là..."*).
     - *Bắt quả tang hành vi:* mô tả đúng phản xạ vô thức người xem vừa làm hôm nay.
     - *Lật định nghĩa / cái bẫy ngược đời:* biến khái niệm quen thuộc thành cú tát nhẹ (ví dụ: *"Có một kiểu tăng ca không bao giờ được tính lương..."*).
   - **Áp dụng cấu trúc nén chặt 3 tầng:**
     1. **Câu 1 (Tuyên ngôn gây sốc hoặc tình thế nghịch lý cụ thể):** có con số/hình ảnh rõ, đập thẳng vào nhận thức (ví dụ: *"Bạn mất 5 năm để leo lên một vị trí mà nhiều người ao ước, nhưng chính bạn lại muốn thoát khỏi nó."* hoặc *"Cách đáng sợ nhất để biến một người thành con rối không phải là khiến họ sợ bạn, mà là khiến họ biết ơn bạn."*).
     2. **Câu 2–3 (Căng thẳng / Hai vế đối lập / Cái giá phải trả):** đẩy mâu thuẫn hoặc hậu quả sát cạnh nhau để tăng lực kéo.
     3. **Câu chốt Hook (Cú bẻ góc xã hội hoặc cảm giác trớ trêu):** khiến người xem nhói hoặc bật ngửa ngay trước khi kéo vào Nhịp 2.
   - Không mở bằng tên sách hay câu giới thiệu chủ đề chung chung.
   - **Nguyên tắc khớp trục bắt buộc (Hook–Body Lock):** Hook mở ra nỗi đau / nhân vật / hình ảnh nào (ví dụ *thực tập sinh thay thế*, *tăng ca lúc 10 giờ đêm*, *chờ thang máy 15 giây*) thì **Nhịp 2, Nhịp 3, Nhịp 4, Nhịp 6 và Nhịp 7 phải xoay quanh đúng bài toán đó**. Tuyệt đối cấm kiểu *"hook 1 kiểu, thân bài 1 kiểu"* (ghép hook sốc về sự nghiệp vào một thân bài chung chung về tắt thông báo).
   - Khi giao bộ 3–5 kịch bản, nếu người dùng đặc biệt chú trọng hook, hãy chuẩn bị sẵn **2 phương án hook (A/B)** khác kiểu đập tâm lý cho mỗi kịch bản để chọn/test.

2. **Nhịp 2 — Xoáy sâu trải nghiệm đời thực** *(1–2 đoạn ngắn gọn, tránh lan man)*
   - Cô đọng diễn biến tâm lý ngoài đời để kéo nhanh sang câu hỏi chuyển và giới thiệu sách (không kéo dài thành nhiều ví dụ rời rạc).
   - Chốt nhịp bằng **1 câu đơn đắt giá** tạo điểm nhấn cảm xúc.

3. **Nhịp 3 — Câu hỏi chuyển (Tension Bridge)** *(1 đoạn)*
   - Đặt đúng **1 câu hỏi mở** nối trực tiếp cảm xúc vừa tạo sang phần giải mã.
   - Ví dụ mẫu: *"Nếu ngay từ đầu, bạn đã lựa chọn sai con đường thì sao?"* / *"Tại sao một ân huệ nhỏ lại có thể tạo ra sức ép tâm lý lớn đến vậy?"*

4. **Nhịp 4 — Giải mã bằng sách & cơ chế** *(6–10 đoạn)*
   - Giới thiệu tự nhiên tên sách + tác giả.
   - Đi sâu vào **1 cơ chế lõi** (hoặc 1 cơ chế chính + 1 kỹ thuật/góc nhìn mở rộng).
   - Chỉ ra vì sao cơ chế đó vừa hữu ích vừa có thể trở thành điểm yếu/nghịch lý trong đời thực.

5. **Nhịp 5 — Phản biện / Không đổ lỗi & Mở rộng giá trị sách** *(3–5 đoạn)*
   - Đặt một câu hỏi phản biện hoặc giới hạn cực đoan để giữ góc nhìn công bằng (ví dụ: không phải thay đổi là thiếu kiên định; không phải không bao giờ nhận lòng tốt).
   - Tóm gọn giá trị thực tế mà cuốn sách giúp người đọc nhìn ra (không biến thành đoạn liệt kê mục lục quá dài).

6. **Nhịp 6 — Quay lại tình huống ban đầu (Callback)** *(2–3 đoạn)*
   - Dùng cụm chuyển rõ ràng (*"Quay trở lại với..."*).
   - Đưa ra một câu hỏi tự soi hoặc hướng hành động thực tế, nhẹ nhàng, không giáo điều.

7. **Nhịp 7 — Câu kết đắt giá (Punchline)** *(1–2 đoạn)*
   - Câu đối xứng, dễ nhớ, khép lại đúng nghịch lý đã mở ở Nhịp 1.

---

## 3. Quy tắc viết Voiceover, Dấu chấm/Dấu phẩy & Tối ưu TTS tiếng Việt (Bắt buộc tự kiểm trước khi xuất)

- **Tách đoạn cho nhịp thở:** Câu chuyển ý và câu đinh luôn tách thành đoạn riêng.
- **Cắt câu dài (tối đa 35–40 từ/câu):** Bất kỳ câu nào trên **35–40 từ** hoặc có từ 3 mệnh đề trở lên bắt buộc tách bằng dấu chấm (`.`) thành 2–3 câu ngắn.
- **Cấm dấu gạch ngang dài (`—`) và ngoặc đơn trong lời thoại TTS:** Thay bằng dấu phẩy (`,`) hoặc tách câu bằng dấu chấm (`.`) để giọng đọc tự nhiên, không bị khựng hay đọc lỗi.
- **Lời thoại thuần sạch 100%:** Không chèn ký tự markdown (`*`, `**`, `_`, `#`) bên trong phần lời thoại để người dùng copy thẳng sang công cụ TTS không bị dính ký tự lạ.
- **Dấu phẩy đúng nhịp hơi nói tiếng Việt:** Luôn đặt dấu phẩy sau trạng ngữ mở đầu (`Trước đó,`, `Nửa năm đầu,`, `Đọc xong,`), quanh cụm đồng vị giải thích (`Trang, người có thâm niên hơn,`), và trước từ xưng hô cuối câu thoại (`..., anh ạ.`).
- **Thống nhất cách viết số:** Chọn **1 kiểu duy nhất** bằng chữ số cho toàn bộ kịch bản (`1`, `2`, `12 triệu`, `26 triệu`) — không trộn lẫn với viết chữ.
- **Tránh lặp khuôn câu đinh:** Không lặp lại nguyên văn một cấu trúc nhấn mạnh ở 2 đoạn khác nhau trong cùng một bài.
- **Tên riêng & thuật ngữ tiếng Anh:** Hạn chế nhồi nhiều cụm tiếng Anh liên tiếp trong lời thoại; luôn tách phiên âm đọc xuống mục `## Ghi chú đọc TTS`.
- **Loại bỏ từ nối kiểu giáo trình:** Tránh `Trước hết,`, `Thứ hai là,`, `Tóm lại,`, `Thông qua những nghiên cứu...` khi có thể nói tự nhiên hơn.

---

## 4. Format chuẩn `video_content.md`

Khi xuất bản hoàn chỉnh (hoặc khi chuẩn hóa từ lời thoại thô), dùng đúng khung markdown sau để tương thích với pipeline Video-AI (`knowledge-share-video-content`):

```markdown
# <Tiêu đề video>

## Thông tin sách
- **Tên sách:** <Tên tiếng Việt (Tên gốc nếu có)>
- **Tác giả:** <Tên tác giả>
- **Cơ chế / luận điểm lõi:** <1–2 dòng>

## Mục tiêu video
<Người xem sẽ hiểu ra hoặc nhìn lại điều gì sau khi xem xong>

## Câu mở đầu
<Nguyên văn Nhịp 1>

## Voiceover hoàn chỉnh
<Toàn bộ lời thoại theo đúng 7 nhịp, đã rà soát TTS>

## Câu hỏi phụ cần trả lời
- <Câu hỏi 1>
- <Câu hỏi 2>
- <Câu hỏi 3>

## Cấu trúc triển khai
1. **Hook nghịch lý:** ...
2. **Xoáy sâu đời thực:** ...
3. **Câu hỏi chuyển:** ...
4. **Giải mã bằng sách & cơ chế:** ...
5. **Phản biện / không đổ lỗi:** ...
6. **Callback tình huống đầu:** ...
7. **Câu kết đắt giá:** ...

## Scene gợi ý

| # | Vai trò | Nội dung nói | Visual 3D isometric gợi ý | Quy tắc ảnh |
|---|---|---|---|---|
| 1 | Hook | ... | ... | 1:1 transparent PNG, không chữ, không số, không nhãn, không logo |

## Ghi chú style
- Ảnh AI tạo ra: `1:1 transparent PNG`, phong cách `3D isometric, bo tròn mềm mại`.
- Canvas video cuối: `9:16`.
- Không chữ, không số, không nhãn, không ký tự tiếng Việt/Latin, không watermark, không logo trong ảnh sinh bởi AI (chữ và số thêm ở bước dựng/phụ đề).

## Caption gợi ý (3–5 phương án)
- **Caption 1 (Bám sát hook):** ...
- **Caption 2 (Tò mò / câu hỏi):** ...
- **Caption 3 (Chạm nỗi đau / bài học):** ...
- **Caption 4 (Nhấn tên sách & tác giả):** ...
- **Caption 5 (Ngắn gọn, sắc bén):** ...
```

> **Bắt buộc khi trả kịch bản hoàn chỉnh:** luôn kèm **3–5 caption** bám sát đúng nghịch lý, câu đinh trong kịch bản và nêu rõ tên sách / tác giả phù hợp để đăng bài (TikTok / Reels / Shorts / Facebook).

---

## 5. Checklist kiểm duyệt trước khi bàn giao

Khi **check format** hoặc **hoàn thiện** một kịch bản, luôn kiểm tra đủ các mục:

- [ ] Nếu người dùng yêu cầu viết kịch bản cho **1 cuốn sách** (không giới hạn số lượng), đã tạo đủ **3 – 5 kịch bản** với các góc nhìn / cơ chế khác nhau chưa?
- [ ] Đủ **7 nhịp** theo đúng trình tự kể chuyện?
- [ ] Độ dài nằm trong vùng **800 – 1.000 từ** (hoặc có ghi chú rõ nếu ngắn/dài hơn)?
- [ ] Câu mở đầu tạo nghịch lý/mâu thuẫn rõ, không đổ lỗi cho người xem?
- [ ] Có câu đơn đắt giá tách dòng ở **Nhịp 2** và câu kết đối xứng ở **Nhịp 7**?
- [ ] Không có câu dài quá **35–40 từ** gây hụt hơi TTS?
- [ ] Không lặp khuôn câu đinh trong cùng một kịch bản?
- [ ] Thống nhất cách viết số trong toàn bài & xử lý mượt tên riêng/thuật ngữ tiếng Anh cho TTS?
- [ ] Đã kèm **3–5 caption** bám sát nội dung kịch bản và tên sách?
- [ ] Nếu đóng gói `video_content.md`, đã đủ các mục chuẩn và rule ảnh `1:1 transparent PNG, không chữ, không số, không nhãn, không logo`?

---

## 6. Cổng duyệt Voiceover (Approval Gate)

Nếu kịch bản đi tiếp vào pipeline tạo video (`TTS`, tạo ảnh AI, dựng scene, render):
1. Dừng sau khi hoàn thiện `## Voiceover hoàn chỉnh`.
2. Gửi nguyên văn lời thoại cho người dùng duyệt.
3. Chỉ sau khi người dùng xác nhận duyệt mới chuyển sang bước tạo voice, tạo ảnh hoặc render.
