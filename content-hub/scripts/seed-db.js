const fs = require('fs');
const path = require('path');

const DB_PATH = path.join('E:\\Antigravity\\Content-Hub', 'data', 'hub-db.json');

const channels = [
  {
    id: 'chuyen-phia-sau',
    name: 'Chuyện Phía Sau',
    handle: '@chuyenphiasau',
    platform: 'TikTok',
    link: 'https://www.tiktok.com/@chuyenphiasau',
    status: 'ready',
    color: '#4f46e5',
    commandPrefix: '/cps',
    dailyTargetMin: 1,
    dailyTargetMax: 2,
    dna: {
      positioning: 'Nơi tìm thấy những câu chuyện phía sau ánh hào quang — Kể chuyện tiểu sử không lộ mặt (Faceless Micro-Documentary), khai thác góc khuất, nghịch lý, cú ngã hoặc tư duy khác biệt của nhân vật nổi tiếng.',
      tone: 'Trầm tĩnh, khách quan, sâu sắc kiểu phim tài liệu; câu ngắn, nhịp tương phản (ánh sáng – bóng tối, số đông – cá nhân).',
      audience: 'Nam 60% / Nữ 39% · Độ tuổi chính 25–34 (49.7%) & 18–24 (33.5%) · Tìm kiếm chiếm 37.1%.',
      bookTransition: 'Đi đủ 3 bước mềm: Liên hệ mượt từ Insight → Diễn giải sâu cuốn sách (800–1.200 ký tự, bóc tách luận điểm/giá trị thực tiễn) → Câu kết chiêm nghiệm hướng về người xem.',
      goldenRules: [
        'Bắt buộc lấy 1 nhân vật thật cụ thể làm trung tâm; ưu tiên nhân vật & câu chuyện quốc tế.',
        'Độ dài chuẩn 2.400 – 3.200 ký tự; đẩy mạnh dung lượng vào phần diễn giải sâu cuốn sách.',
        'Hook (3–5s đầu) thường GIẤU TÊN nhân vật để tạo Curiosity Gap, rồi mới hé lộ ở câu tiếp theo.',
        'Săn chủ đề 2 chiều (xuôi từ tin nóng / ngược từ sách tồn kho cao trong CSV AlphaBooks).',
        'Mặc định đề xuất 3–4 kịch bản với 3–4 góc tiếp cận khác nhau, xuất văn bản voiceover liền mạch không nhãn [Nhịp]/[Visual].',
        'Kèm 2 phương án Caption là 1 câu triết lý trong ngoặc kép “...” + ~5 hashtag.'
      ],
      forbiddenRules: [
        'Không làm tin tức chung chung thiếu nhân vật cụ thể.',
        'Hạn chế tối đa làm nhân vật Việt Nam trừ khi có yêu cầu riêng.',
        'Không hô hào bán hàng thô ("bấm giỏ hàng mua ngay").',
        'Không viết kiểu tóm tắt Wikipedia khô khan thiếu xung đột tâm lý hay cú lật.'
      ]
    },
    formats: [
      {
        id: 'cps-default',
        name: 'Tiểu sử & Góc khuất (Chuẩn 2.400–3.200 ký tự)',
        command: '/cps',
        lengthSpec: '2.400 – 3.200 ký tự',
        structure: 'Hook giấu tên (3–5s) → 4 nhịp thân bài (Bối cảnh → Bước ngoặt/Góc khuất → Kết quả → Insight) → Liên hệ & Diễn giải sâu sách (800–1.200 ký tự) → Kết bài chiêm nghiệm',
        outputSpec: '3–4 phương án kịch bản liền mạch + 2 Caption ngoặc kép “...” + 5 hashtag'
      }
    ],
    weeklyStats: {
      followers: '8.308',
      views7d: '83.5K',
      newFollowers7d: '+79',
      topVideo: '#1 Richard Feynman / Erich Fromm (18K 7d / 363K tổng)',
      peakHour: '6h – 7h sáng'
    }
  },
  {
    id: '20-trang-sach',
    name: '20 Trang Sách Mỗi Ngày',
    handle: '@20trangsachmoingay',
    platform: 'TikTok',
    link: 'https://www.tiktok.com/@20trangsachmoingay',
    status: 'ready',
    color: '#059669',
    commandPrefix: '/20ts',
    dailyTargetMin: 1,
    dailyTargetMax: 2,
    dna: {
      positioning: 'Chia sẻ bài học tư duy, EQ, giao tiếp, tài chính từ sách thông qua tình huống đời thực Việt Nam sắc gọn, dễ áp dụng ngay.',
      tone: 'Sắc sảo, đời thực, tỉnh táo, đồng cảm, không sến, không giáo điều hay đổ lỗi nhân vật.',
      audience: 'Người xem Nam 64% / Nữ 36% (25–44 tuổi); Follower Nữ 54% (18–34 tuổi). Đỉnh xem 6h–7h sáng.',
      bookTransition: 'Cầu nối 3 nhịp (~15–20s cuối): (1) Gọi đúng 2 nỗi đau âm ỉ → khuyên đọc thẳng cuốn sách → (2) Nêu 3 giá trị làm được ngay (✓) → (3) Chốt cú chuyển hóa trạng thái (Trước → Sau).',
      goldenRules: [
        'Tình huống đời thực Việt Nam có nhân vật đối lập, đối thoại trực tiếp và con số thật.',
        'Chuẩn TTS tiếng Việt sạch 100%: không câu quá 35–40 từ, đặt dấu phẩy đúng nhịp thở, thống nhất viết chữ số.',
        'Chỉ nêu tên sách rõ ở nhịp chốt (~80% thời lượng) để bật bìa tự nhiên.',
        'Tách riêng phiên âm tên tác giả/thuật ngữ nước ngoài xuống mục Ghi chú đọc TTS.',
        'Luôn xuất 3 phương án Hook (<3 giây) và ráp sẵn 1 câu mạnh nhất vào đầu kịch bản.'
      ],
      forbiddenRules: [
        'CẤM dấu gạch ngang dài (—), dấu ngoặc đơn () và ký tự markdown (*, **, #) trong phần Lời thoại TTS.',
        'Không mở bài kiểu nhạt ("Nhiều người nghĩ...", "Trong cuộc sống...", "Hôm nay mình sẽ...").',
        'Không liệt kê mục lục khô khan hay khoe tiểu sử tác giả giữa mạch truyện.',
        'Không trộn format 4 đoạn (short-book-story-script) với format 7 nhịp (book-video-script).'
      ]
    },
    formats: [
      {
        id: '20ts-default',
        name: 'Tình huống Đời thực VN (Mặc định 450–530 từ)',
        command: '/20ts',
        lengthSpec: '450 – 530 từ (~2–2,5 phút)',
        structure: 'Hook <3s → Tình huống 2 nhân vật đối lập + con số thật → Giải mã gọn bằng sách → Mẹo gỡ thực tế → Cầu nối 3 nhịp chốt sách → Câu kết + câu hỏi bình luận',
        outputSpec: '1 kịch bản sắc gọn sạch TTS + Ghi chú dựng hình & đọc TTS + Caption/Hashtag'
      },
      {
        id: '20ts-short',
        name: 'Kể chuyện ngắn 4 đoạn (short-book-story-script)',
        command: '/20ts-ngan',
        lengthSpec: '400 – 500 từ (~1,5–2 phút)',
        structure: '4 đoạn văn xuôi liền mạch: Cảnh đời thực có cú sập → Chuỗi quyết định tưởng hợp lý → Giá trị thực dụng thật của sách + 2–3 câu hỏi tự soi → Khép kín mạch',
        outputSpec: 'Bước 1 đề xuất 3–5 câu chuyện ngắn trước → Bước 2 viết 4 đoạn sạch + 3–5 Caption'
      },
      {
        id: '20ts-7beat',
        name: 'Phân tích chuyên sâu 7 nhịp (book-video-script)',
        command: '/20ts-7nhip',
        lengthSpec: '800 – 1.000 từ (~3,5–5 phút)',
        structure: '7 nhịp: Hook nghịch lý → Xoáy sâu đời thực → Câu hỏi chuyển → Giải mã bằng sách → Phản biện không đổ lỗi → Callback → Câu kết đối xứng',
        outputSpec: '3–5 kịch bản/cuốn, đóng gói chuẩn video_content.md + 3–5 Caption'
      }
    ],
    weeklyStats: {
      followers: '8.882',
      views7d: '50.4K',
      newFollowers7d: '+82',
      topVideo: '#1 EQ xử lý sai lầm (34K 7d / 93K tổng, +136 follower)',
      peakHour: '6h – 7h sáng (người xem) · 0h (follower)'
    }
  },
  {
    id: 'bai-hoc-kinh-doanh',
    name: 'Bài Học Kinh Doanh',
    handle: '@baihockinhdoanh123',
    platform: 'TikTok',
    link: 'https://www.tiktok.com/@baihockinhdoanh123',
    status: 'ready',
    color: '#d97706',
    commandPrefix: '/bhkd',
    dailyTargetMin: 1,
    dailyTargetMax: 2,
    dna: {
      positioning: 'Story-First Business Video Essay — 60–70% drama thương trường có thật / 30–40% bóc lõi tư duy kinh doanh từ sách Alpha Books.',
      tone: 'Điện ảnh (Dark Cinematic / Narrator), kịch tính, mạch văn xuôi giàu nhịp điệu; giữ 100% giọng kể từ đầu tới câu cuối.',
      audience: 'Người quan tâm kinh doanh, tài chính, khởi nghiệp, câu chuyện thương trường và tâm lý doanh nhân.',
      bookTransition: 'Nhịp 5 (70–100%) giữ nguyên giọng kể: Mở tên sách tự nhiên → Bóc lõi tư duy/nghịch lý → Vòng lặp mở hé lộ 2–3 tình tiết hậu trường còn nằm trong sách.',
      goldenRules: [
        'Tỷ lệ vàng 60–70% Drama (~300–350 từ) / 30–40% Lõi sách (~150–200 từ), tổng 450–550 từ (~2,5–3 phút).',
        'Khóa cứng 5 nhịp (Cold Open sinh tử → Ánh hào quang/Bẫy số đông → Cú lật & Thế cô lập → Cao trào & Số liệu thật → Cầu nối tên sách 3 ý).',
        'Bắt buộc nghiên cứu 3 bước trước khi viết: tra tồn kho shop.alphabooks.vn → nghiên cứu bản gốc tiếng Anh → quét tin kinh doanh mới nhất.',
        'Mỗi cuốn sách xuất 3–4 kịch bản theo 4 góc: Case study trong sách / Thương trường kinh điển / Thời sự mới nhất / Phản biện nghịch lý.',
        'Viết thành đoạn văn kể chuyện mượt mà, không ngắt vụn từng cụm 5 chữ.'
      ],
      forbiddenRules: [
        'TUYỆT ĐỐI CẤM chuyển giọng sang review/bán hàng ở cuối ("Đọc cuốn sách này không hề khô khan...", "Hãy tìm đọc ngay...").',
        'TUYỆT ĐỐI CẤM gắn nhãn quảng cáo NXB như "do Alpha Books phát hành" hay "của Alpha Books".',
        'Không mở đầu bằng lời chào hay số liệu vĩ mô khô khan.',
        'Tránh văn mẫu AI kiểu "phía sau từng dòng chữ".'
      ]
    },
    formats: [
      {
        id: 'bhkd-story-first',
        name: 'Story-First 5 Nhịp (kb-sach · 450–550 từ)',
        command: '/bhkd',
        lengthSpec: '450 – 550 từ (~2,5–3 phút)',
        structure: 'Cold Open (0–10%) → Ánh hào quang (10–25%) → Cú lật & Cô lập (25–50%) → Cao trào số liệu thật (50–70%) → Cầu nối sang sách 3 nhịp cùng giọng kể (70–100%)',
        outputSpec: 'Mode 1: 3–5 đề xuất sách còn hàng | Mode 2: 3–4 kịch bản sạch không chú thích máy quay'
      }
    ],
    weeklyStats: null
  },
  {
    id: 'nhasach-alphabooks',
    name: 'Nhà sách Alpha Books',
    handle: '@nhasachalphabooks',
    platform: 'TikTok',
    link: 'https://www.tiktok.com/@nhasachalphabooks',
    status: 'pending_format',
    color: '#0284c7',
    commandPrefix: '/nsab',
    dailyTargetMin: 1,
    dailyTargetMax: 2,
    dna: {
      positioning: 'Kênh TikTok Nhà sách Alpha Books (đang theo dõi chung, chờ thiết lập Format nội dung riêng).',
      tone: '',
      audience: '',
      bookTransition: '',
      goldenRules: [],
      forbiddenRules: []
    },
    formats: [],
    weeklyStats: null
  },
  {
    id: 'alphabooks-official',
    name: 'Alpha Books Official',
    handle: '@alphabooks_official',
    platform: 'TikTok',
    link: 'https://www.tiktok.com/@alphabooks_official',
    status: 'pending_format',
    color: '#7c3aed',
    commandPrefix: '/abo',
    dailyTargetMin: 1,
    dailyTargetMax: 2,
    dna: {
      positioning: 'Kênh chính thức Alpha Books Official (đang theo dõi chung, chờ thiết lập Format nội dung riêng).',
      tone: '',
      audience: '',
      bookTransition: '',
      goldenRules: [],
      forbiddenRules: []
    },
    formats: [],
    weeklyStats: null
  }
];

const items = [
  // Today's active item (29/12/2026) from LICH_SAN_XUAT_HANG_NGAY.md
  {
    id: 'item_bhkd_acv_20261229',
    channelId: 'bai-hoc-kinh-doanh',
    formatId: 'bhkd-story-first',
    formatName: 'Story-First 5 Nhịp (kb-sach · 450–550 từ)',
    title: '5 hãng bay nợ ACV 5.172 tỷ & bài học mô hình kinh doanh',
    bookTitle: 'Tạo Lập Mô Hình Doanh Nghiệp Bất Bại (Alexander Osterwalder)',
    bookLink: 'https://shop.alphabooks.vn/',
    angle: 'Thời sự hàng không VN — Dark Cinematic (Loại 2)',
    stage: 'script',
    date: '2026-12-29',
    completedDate: '',
    hooks: [],
    selectedHook: '',
    script: '',
    captions: [],
    hashtags: '#baihockinhdoanh #mohinhkinhdoanh #alphabooks',
    notes: 'Đang làm (chưa tới bước chốt caption) — đồng bộ từ LICH_SAN_XUAT_HANG_NGAY.md',
    createdAt: '2026-12-29T13:40:00.000Z',
    updatedAt: '2026-12-29T13:40:00.000Z',
    generatedCommand: '/bhkd Sách: "Tạo Lập Mô Hình Doanh Nghiệp Bất Bại" | Chủ đề: 5 hãng bay nợ ACV 5.172 tỷ\n[Kênh: Bài Học Kinh Doanh (@baihockinhdoanh123) | ID thẻ Web App: item_bhkd_acv_20261229]\nHoàn thiện bước chốt Caption & Hashtag và cập nhật về hub-db.json.'
  },
  // Completed history for Bài học Kinh doanh (from kb-sach excluded list)
  {
    id: 'item_bhkd_mauban',
    channelId: 'bai-hoc-kinh-doanh',
    formatId: 'bhkd-story-first',
    formatName: 'Story-First 5 Nhịp (kb-sach · 450–550 từ)',
    title: 'Bê bối Theranos & cú lừa tỷ đô Phố Wall',
    bookTitle: 'Máu Bẩn (Bad Blood – John Carreyrou)',
    bookLink: 'https://shop.alphabooks.vn/',
    angle: 'Drama thương trường & cú lật tẩy gian lận y tế',
    stage: 'done',
    date: '2026-12-20',
    completedDate: '2026-12-20',
    hooks: [],
    selectedHook: '',
    script: '',
    captions: [],
    hashtags: '#mauban #badblood #baihockinhdoanh',
    notes: 'Đã hoàn thành (nhập từ danh sách đã làm trong kb-sach)',
    createdAt: '2026-12-20T09:00:00.000Z',
    updatedAt: '2026-12-20T09:00:00.000Z',
    generatedCommand: '/bhkd Sách: "Máu Bẩn"'
  },
  {
    id: 'item_bhkd_elonmusk',
    channelId: 'bai-hoc-kinh-doanh',
    formatId: 'bhkd-story-first',
    formatName: 'Story-First 5 Nhịp (kb-sach · 450–550 từ)',
    title: 'Bộ 4 kịch bản Tiểu Sử Elon Musk',
    bookTitle: 'Tiểu Sử Elon Musk (Walter Isaacson)',
    bookLink: 'https://shop.alphabooks.vn/',
    angle: '4 góc khai thác thương trường & canh bạc sinh tử',
    stage: 'done',
    date: '2026-12-22',
    completedDate: '2026-12-22',
    hooks: [],
    selectedHook: '',
    script: '',
    captions: [],
    hashtags: '#elonmusk #baihockinhdoanh',
    notes: 'Đã hoàn thiện bộ 4 kịch bản (nhập từ kb-sach)',
    createdAt: '2026-12-22T09:00:00.000Z',
    updatedAt: '2026-12-22T09:00:00.000Z',
    generatedCommand: '/bhkd Sách: "Tiểu Sử Elon Musk"'
  },
  // Chuyện Phía Sau history (Gold Standard + Top Video)
  {
    id: 'item_cps_buffett',
    channelId: 'chuyen-phia-sau',
    formatId: 'cps-default',
    formatName: 'Tiểu sử & Góc khuất (Chuẩn 2.400–3.200 ký tự)',
    title: 'Di chúc 160 tỷ đô của Warren Buffett — Không để tiền mặt cho CEO kế nhiệm',
    bookTitle: 'Phương Pháp Đầu Tư Warren Buffett (Robert G. Hagstrom)',
    bookLink: 'https://shop.alphabooks.vn/',
    angle: 'Góc khuất di chúc & sự tương phản cách đối xử với nhân viên trụ sở Omaha',
    stage: 'done',
    date: '2026-12-24',
    completedDate: '2026-12-24',
    hooks: [
      'Sở hữu gần 160 tỷ đô la, nhưng vị tỷ phú này chỉ để lại cho mỗi người con 20 triệu đô… và không để lại một đồng tiền mặt nào cho người kế nhiệm.'
    ],
    selectedHook: 'Sở hữu gần 160 tỷ đô la, nhưng vị tỷ phú này chỉ để lại cho mỗi người con 20 triệu đô… và không để lại một đồng tiền mặt nào cho người kế nhiệm.',
    script: 'Sở hữu gần 160 tỷ đô la, nhưng vị tỷ phú này chỉ để lại cho mỗi người con 20 triệu đô… và không để lại một đồng tiền mặt nào cho người kế nhiệm.\n\nNgười đàn ông đó chính là Warren Buffett. Ngày 1 tháng 12 năm 2026, huyền thoại đầu tư qua đời ở tuổi 96 tại Omaha. Gần hai tuần sau, bản di chúc của ông được công bố và khiến cả Phố Wall phải lặng người...',
    captions: ['“Tiền bạc có thể đổi chủ chỉ sau một nhịp biến động, nhưng hệ thống tư duy đúng đắn mới là di sản ở lại.”'],
    hashtags: '#warrenbuffett #phuongphapdautuwarrenbuffett #truyencamhung #noluc #xuhuong',
    notes: 'Mẫu Gold Standard của kênh Chuyện Phía Sau',
    createdAt: '2026-12-24T09:00:00.000Z',
    updatedAt: '2026-12-24T09:00:00.000Z',
    generatedCommand: '/cps Sách: "Phương Pháp Đầu Tư Warren Buffett" | Chủ đề: Di chúc Warren Buffett'
  },
  {
    id: 'item_cps_feynman',
    channelId: 'chuyen-phia-sau',
    formatId: 'cps-default',
    formatName: 'Tiểu sử & Góc khuất (Chuẩn 2.400–3.200 ký tự)',
    title: 'Richard Feynman & Tình yêu trưởng thành',
    bookTitle: 'Nghệ Thuật Yêu (The Art of Loving – Erich Fromm)',
    bookLink: 'https://shop.alphabooks.vn/',
    angle: 'Giai thoại thiên tài vật lý nối sang triết lý tình yêu trưởng thành (Top #1 tuần: 363K view)',
    stage: 'done',
    date: '2026-12-18',
    completedDate: '2026-12-18',
    hooks: [],
    selectedHook: '',
    script: '',
    captions: [],
    hashtags: '#richardfeynman #erichfromm #nghethuatyeu #truyencamhung',
    notes: 'Top 1 tuần 16–22/12: 18K view 7d / 363K tổng, 3.966 lượt lưu',
    createdAt: '2026-12-18T09:00:00.000Z',
    updatedAt: '2026-12-18T09:00:00.000Z',
    generatedCommand: '/cps Richard Feynman / Erich Fromm'
  }
];

// Auto-import real scripts from E:\Antigravity\20 trang sách\scripts\*
const scripts20Dir = 'E:\\Antigravity\\20 trang sách\\scripts';
if (fs.existsSync(scripts20Dir)) {
  const folders = fs.readdirSync(scripts20Dir, { withFileTypes: true }).filter((d) => d.isDirectory());
  const bookMap = [
    ['ban-co-the-dam-phan', 'Bạn Có Thể Đàm Phán Bất Cứ Điều Gì'],
    ['dung-bao-gio-chia-doi-loi-ich', 'Đừng Bao Giờ Chia Đôi Lợi Ích'],
    ['lam-ra-lam-choi-ra-choi', 'Làm Ra Làm Chơi Ra Chơi'],
    ['nghe-thuat-dam-phan-dinh-cao', 'Nghệ Thuật Đàm Phán Đỉnh Cao'],
    ['nghe-thuat-pr-ban-than', 'Nghệ Thuật PR Bản Thân'],
    ['nhung-don-tam-ly-trong-thuyet-phuc', 'Những Đòn Tâm Lý Trong Thuyết Phục'],
    ['nhung-ke-xuat-chung', 'Những Kẻ Xuất Chúng'],
    ['phi-ly-tri', 'Phi Lý Trí'],
    ['suc-manh-cua-thoi-quen', 'Sức Mạnh Của Thói Quen'],
    ['tam-ly-hoc-thanh-cong', 'Tâm Lý Học Thành Công'],
    ['tam-ly-hoc-ve-tien', 'Tâm Lý Học Về Tiền'],
    ['thien-nga-den', 'Thiên Nga Đen'],
    ['tu-duy-nhanh-va-cham', 'Tư Duy Nhanh Và Chậm'],
  ];

  folders.forEach((f, idx) => {
    const slug = f.name;
    let matchedBook = '';
    for (const [prefix, name] of bookMap) {
      if (slug.startsWith(prefix)) {
        matchedBook = name;
        break;
      }
    }
    const readableTitle = slug.replace(/-/g, ' ');
    let scriptSnippet = '';
    const vcPath = path.join(scripts20Dir, slug, 'video_content.md');
    if (fs.existsSync(vcPath)) {
      const content = fs.readFileSync(vcPath, 'utf8');
      scriptSnippet = content.slice(0, 1800);
    }

    items.push({
      id: `item_20ts_imp_${idx + 1}`,
      channelId: '20-trang-sach',
      formatId: '20ts-default',
      formatName: 'Tình huống Đời thực VN (Mặc định 450–530 từ)',
      title: matchedBook ? `${matchedBook} — ${slug.replace(/^[^-]+-[^-]+-/, '').replace(/-/g, ' ')}` : readableTitle,
      bookTitle: matchedBook,
      bookLink: 'https://shop.alphabooks.vn/',
      angle: `Nhập tự động từ thư mục 20 trang sách/scripts/${slug}`,
      stage: 'done',
      date: '2026-12-25',
      completedDate: '2026-12-25',
      hooks: [],
      selectedHook: '',
      script: scriptSnippet,
      captions: [],
      hashtags: '#20trangsachmoingay #sachhay #alphabooks',
      notes: `Nguồn gốc: E:\\Antigravity\\20 trang sách\\scripts\\${slug}`,
      createdAt: '2026-12-25T10:00:00.000Z',
      updatedAt: '2026-12-25T10:00:00.000Z',
      generatedCommand: `/20ts Sách: "${matchedBook || readableTitle}"`
    });
  });
}

const db = {
  version: 1,
  updatedAt: new Date().toISOString(),
  channels,
  items,
};

fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
console.log(`Seeded hub-db.json with ${channels.length} channels and ${items.length} items.`);
