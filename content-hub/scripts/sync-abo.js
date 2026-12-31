const fs = require('fs');
const p = 'E:/Antigravity/Content-Hub/data/hub-db.json';
const db = JSON.parse(fs.readFileSync(p, 'utf8'));
const idx = db.channels.findIndex((c) => c.id === 'alphabooks-official');
if (idx === -1) throw new Error('alphabooks-official not found');

db.channels[idx] = {
  ...db.channels[idx],
  name: 'Alpha Books Official',
  handle: '@alphabooks_official',
  platform: 'TikTok & FB Reels',
  link: 'https://www.tiktok.com/@alphabooks_official',
  status: 'ready',
  color: '#5D7B6F',
  commandPrefix: '/abo',
  dailyTargetMin: 1,
  dailyTargetMax: 2,
  dna: {
    positioning: 'Kênh chính chủ của Nhà xuất bản Alpha Books (TikTok & Facebook Reels) — không drama giật gân, không dạy đời, không hô hào bán hàng chợ búa.',
    tone: 'Brand Voice trí thức, điềm tĩnh, mạch lạc, đáng tin cậy nhưng gần gũi đời thực. Xưng hô chuẩn: "bạn" và "chúng ta".',
    audience: 'Độc giả Alpha Books, người đi làm, sinh viên, quản lý, nhà đầu tư tìm góc nhìn tri thức sắc gọn (<= 1p15–1p20 ở tốc độ 1.1x).',
    bookTransition: 'Nhịp 3 nối mượt từ bối cảnh đời thực sang tên sách & tác giả → Nhịp 4 giải mã 1 khái niệm đinh + cú nhấn phản tư → Nhịp 5 định vị đối tượng + bằng chứng uy tín thật → Nhịp 6 chốt bằng câu chiêm nghiệm "Bởi..." hoặc "Hãy nhớ rằng..." (kèm Soft/Direct CTA tùy mục tiêu).',
    goldenRules: [
      'Độ dài khóa cứng 220 – 295 từ (tuyệt đối không quá 305 từ để video @1.1x luôn gọn <= 1p15–1p20).',
      'Xưng hô bắt buộc dùng "bạn" và "chúng ta" (không dùng mình, tui, anh em, các bạn ơi).',
      'Luôn xuất 3 phương án Hook (<3 giây) giữ đúng giọng điềm tĩnh trí thức + ráp sẵn ⭐ 1 câu mạnh nhất.',
      'Viết bằng hình ảnh & tình huống thật, dùng cấu trúc đối lập/tương phản, giải thích TẠI SAO thay vì liệt kê mục lục.',
      'Đan xen câu ngắn 5–10 từ tạo nhịp thở (Spoken Rhythm) và 1–2 câu hỏi dẫn dắt tự nhiên.',
      'Câu kết phải đọng (Quotable), mở bằng "Bởi..." hoặc "Hãy nhớ rằng...".',
      'Xuất dạng văn xuôi chia đoạn ngắn (1–3 câu/đoạn) sạch sẽ để đọc voiceover ngay.'
    ],
    forbiddenRules: [
      'CẤM viết vượt quá 305 từ.',
      'CẤM mở đầu sáo rỗng ("Bạn có bao giờ tự hỏi...", "Hôm nay mình sẽ review...", "Đừng lướt qua video này...").',
      'CẤM liệt kê công dụng khô khan kiểu mục lục hoặc tóm tắt lan man cả cuốn sách.',
      'CẤM bịa đặt giải thưởng, số lần tái bản hay thông tin chưa xác thực về sách.',
      'CẤM lai giọng drama giật gân của các kênh khác.'
    ]
  },
  formats: [
    {
      id: 'abo-dang-a',
      name: 'Dạng A — Góc nhìn đời thực / Phá ngộ nhận (220–260 từ)',
      command: '/abo',
      lengthSpec: '220 – 260 từ (~58s–1p08s @1.1x)',
      structure: 'Hook đời thực/phủ định → Bối cảnh quen thuộc → Tên sách & 1 khái niệm đinh → Cú nhấn phản tư → Đối tượng phù hợp → Câu kết "Bởi..."',
      outputSpec: '3 phương án Hook (<3s) + Kịch bản văn xuôi chia đoạn ngắn sạch sẽ (Editorial)'
    },
    {
      id: 'abo-dang-b',
      name: 'Dạng B — Case study / Bóc tách tầng sâu (260–295 từ)',
      command: '/abo-b',
      lengthSpec: '260 – 295 từ (~1p08s–1p18s @1.1x)',
      structure: 'Hook nghịch lý/cảm xúc → Case study nhân vật hoặc bóc tách 3 lớp tư duy → Câu hỏi tự vấn → Đối tượng + Social proof thật → Kết "Bởi..." / "Hãy nhớ rằng..." (+ Soft CTA)',
      outputSpec: '3 phương án Hook (<3s) + Kịch bản văn xuôi chia đoạn ngắn + Soft CTA'
    },
    {
      id: 'abo-dang-c',
      name: 'Dạng C — Trailer / 3 bài học chuyển đổi (220–265 từ)',
      command: '/abo-c',
      lengthSpec: '220 – 265 từ (~58s–1p10s @1.1x)',
      structure: 'Hook trực diện giá trị sách → Giới thiệu sách & tác giả sớm → 3 bài học đánh số (Đầu tiên / Thứ hai / Cuối cùng) → Đối tượng + Giải thưởng thật → Direct CTA đặt mua',
      outputSpec: '3 phương án Hook (<3s) + Kịch bản Trailer chuyển đổi giỏ hàng'
    }
  ],
  updatedAt: new Date().toISOString()
};

db.updatedAt = new Date().toISOString();
fs.writeFileSync(p, JSON.stringify(db, null, 2), 'utf8');
console.log('Synced alphabooks-official OK -> status:', db.channels[idx].status, '| formats:', db.channels[idx].formats.length);
