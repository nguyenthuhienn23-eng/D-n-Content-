const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { URL } = require('url');

const PORT = process.env.PORT ? Number(process.env.PORT) : 3456;
const HUB_ROOT = path.resolve(__dirname, '..');
const DB_PATH = path.join(HUB_ROOT, 'data', 'hub-db.json');
const AI_CONFIG_PATH = path.join(HUB_ROOT, 'data', 'ai-config.json');
const AI_CHATS_PATH = path.join(HUB_ROOT, 'data', 'ai-chats.json');
const CSV_PATH = path.join(HUB_ROOT, 'data', 'DANH_MUC_SACH_TON_KHO_ALPHABOOKS.csv');
const PUBLIC_DIR = path.join(__dirname, 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

function todayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getLanIPs() {
  const nets = os.networkInterfaces();
  const ips = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal && !net.address.startsWith('169.254.')) {
        ips.push({ interface: name, address: net.address, url: `http://${net.address}:${PORT}` });
      }
    }
  }
  return ips;
}

function normalizeVi(str) {
  if (!str) return '';
  return String(str)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const STOPWORDS = new Set([
  'cua', 'va', 'la', 'trong', 'cho', 'voi', 'mot', 'nhung', 'cac', 'khi', 'tu', 'den',
  've', 'bi', 'duoc', 'khong', 'co', 'nguoi', 'sach', 'bai', 'hoc', 'cau', 'chuyen',
  'the', 'and', 'for', 'with', 'how', 'you', 'nhu', 'tai', 'sao', 'lam', 'gi', 'hay',
]);

function extractKeywords(str) {
  return normalizeVi(str)
    .split(' ')
    .filter((w) => w.length >= 2 && !STOPWORDS.has(w));
}

function readDB() {
  if (!fs.existsSync(DB_PATH)) {
    return { channels: [], items: [], weeklySummary: {}, updatedAt: new Date().toISOString() };
  }
  const raw = fs.readFileSync(DB_PATH, 'utf8');
  return JSON.parse(raw);
}

function writeDB(db) {
  db.updatedAt = new Date().toISOString();
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
}

// Parse CSV with quoted fields
let booksCache = null;
function parseCSVLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        result.push(current);
        current = '';
      } else {
        current += ch;
      }
    }
  }
  result.push(current);
  return result;
}

function loadBooks() {
  if (booksCache) return booksCache;
  if (!fs.existsSync(CSV_PATH)) return [];
  const raw = fs.readFileSync(CSV_PATH, 'utf8');
  const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length <= 1) return [];
  const books = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCSVLine(lines[i]);
    if (cols.length < 4) continue;
    const stock = parseInt(cols[3], 10) || 0;
    const price = parseInt(cols[4], 10) || 0;
    const title = (cols[1] || '').trim();
    const group = (cols[2] || '').trim();
    const link = (cols[5] || '').trim();
    if (!title) continue;
    books.push({
      code: (cols[0] || '').trim(),
      title,
      group,
      stock,
      price,
      link,
      _norm: normalizeVi(`${title} ${group} ${cols[0]}`),
    });
  }
  booksCache = books;
  return books;
}

function runDedupCheck(db, { query = '', bookTitle = '', channelId = '', excludeId = '' }) {
  const normBook = normalizeVi(bookTitle);
  const normQuery = normalizeVi(query);
  const queryKws = extractKeywords(`${bookTitle} ${query}`);
  const channelMap = new Map(db.channels.map((c) => [c.id, c]));

  const sameChannelMatches = [];
  const crossChannelMatches = [];

  for (const item of db.items) {
    if (excludeId && item.id === excludeId) continue;
    const itemBook = normalizeVi(item.bookTitle);
    const itemText = normalizeVi(`${item.title} ${item.bookTitle} ${item.angle}`);
    const itemKws = new Set(extractKeywords(`${item.title} ${item.bookTitle} ${item.angle}`));

    let score = 0;
    let sameBookOnly = false;
    const reasons = [];

    if (normBook && itemBook && (itemBook.includes(normBook) || normBook.includes(itemBook))) {
      score += 40;
      sameBookOnly = true;
      reasons.push('Cùng cuốn sách (được phép làm góc mới)');
    }

    if (normQuery && normQuery.length >= 4 && itemText.includes(normQuery)) {
      score += 65;
      sameBookOnly = false;
      reasons.push('Trùng tình huống / chủ đề kịch bản');
    }

    if (queryKws.length > 0) {
      const overlap = queryKws.filter((k) => itemKws.has(k));
      const ratio = overlap.length / Math.max(queryKws.length, 1);
      if (overlap.length >= 2 && ratio >= 0.45) {
        score += Math.round(ratio * 55);
        sameBookOnly = false;
        reasons.push(`Trùng ý/từ khóa kịch bản: ${overlap.slice(0, 4).join(', ')}`);
      }
    }

    if (score >= 35) {
      const ch = channelMap.get(item.channelId);
      const match = {
        itemId: item.id,
        title: item.title,
        bookTitle: item.bookTitle,
        angle: item.angle,
        stage: item.stage,
        date: item.date || item.createdAt?.slice(0, 10) || '',
        channelId: item.channelId,
        channelName: ch ? ch.name : item.channelId,
        channelHandle: ch ? ch.handle : '',
        score: Math.min(score, 100),
        sameBookOnly,
        reasons,
      };
      if (channelId && item.channelId === channelId) {
        sameChannelMatches.push(match);
      } else {
        crossChannelMatches.push(match);
      }
    }
  }

  sameChannelMatches.sort((a, b) => b.score - a.score);
  crossChannelMatches.sort((a, b) => b.score - a.score);

  const suggestedAngles = [];
  if (crossChannelMatches.length > 0 || sameChannelMatches.length > 0) {
    if (channelId === 'chuyen-phia-sau') {
      suggestedAngles.push('Đổi sang 1 nhân vật quốc tế / giai thoại / cú lật hoàn toàn khác để minh họa cho luận điểm mới trong sách');
    } else if (channelId === '20-trang-sach') {
      suggestedAngles.push('Chọn 1 chương/cơ chế khác trong sách và đặt vào tình huống đời thực VN mới (nhân vật & con số khác)');
    } else if (channelId === 'bai-hoc-kinh-doanh') {
      suggestedAngles.push('Chọn 1 thương vụ / case study thương trường khác chưa từng kể để bóc 1 bài học khác của cuốn sách');
    } else if (channelId === 'alphabooks-official') {
      suggestedAngles.push('Đổi sang 1 khái niệm đinh khác trong sách hoặc xoay vòng sang biến thể khác (Dạng A / B / C)');
    } else if (channelId === 'fb-tam-ly') {
      suggestedAngles.push('Đổi sang 1 dấu hiệu đọc vị / đòn phòng vệ tâm lý / lời thoại mẫu khác gắn với cuốn sách neo Alpha Books (Dạng 1B / 1A / 2)');
    } else if (targetCh) {
      suggestedAngles.push(`Chọn 1 chương/khái niệm/câu chuyện mới hoàn toàn trong sách, không lặp lại góc diễn giải đã làm`);
    }
  }

  const hasScriptOverlap = [...sameChannelMatches, ...crossChannelMatches].some((m) => !m.sameBookOnly);
  let status = 'clean';
  if (hasScriptOverlap) status = 'danger';
  else if (sameChannelMatches.length > 0 || crossChannelMatches.length > 0) status = 'warning';

  return {
    status,
    sameChannelMatches: sameChannelMatches.slice(0, 8),
    crossChannelMatches: crossChannelMatches.slice(0, 8),
    suggestedAngles,
  };
}

function buildAntigravityCommand(channel, format, item, dedup) {
  const prefix = (format && format.command) || channel.commandPrefix || `/${channel.id}`;
  const isResearchMode = item.mode === 'research' || item.stage === 'research';

  if (isResearchMode) {
    const focusTopic = item.title && item.title !== 'Research & Săn chủ đề mới' ? item.title : '';
    const bookHint = item.bookTitle ? ` | Gợi ý sách: "${item.bookTitle}"` : '';
    const lines = [
      `${prefix} [CHẾ ĐỘ RESEARCH — CHƯA VIẾT FULL KỊCH BẢN]${focusTopic ? ` Chủ đề/Hướng quan tâm: ${focusTopic}` : ' Đề xuất 3–5 chủ đề hot & sách phù hợp hôm nay'}${bookHint}`,
      `[Kênh: ${channel.name} (${channel.handle}) | Format: ${format ? format.name : 'Mặc định'} | ID thẻ Web App: ${item.id}]`,
    ];
    if (channel.id === 'chuyen-phia-sau') {
      lines.push(`Yêu cầu Research: Chạy skill trend-hunter (quét báo mạng & MXH mới nhất hoặc quét ngược từ CSV tồn kho cao bằng search_books.ps1), lọc nhân vật thật quốc tế có cú lật/góc khuất mạnh, kiểm chứng nguồn và đề xuất 3–5 phương án kèm sách tồn kho.`);
    } else if (channel.id === 'bai-hoc-kinh-doanh') {
      lines.push(`Yêu cầu Research: Chạy kb-sach Mode 1 — quét tin kinh doanh/tài chính mới nhất, đối chiếu sách còn hàng trên shop.alphabooks.vn, lọc câu chuyện thương trường kịch tính và đề xuất 3–5 phương án sách + góc drama.`);
    } else if (channel.id === '20-trang-sach') {
      lines.push(`Yêu cầu Research: Chọn cuốn sách Alpha Books chưa trùng trong kho lịch sử và đề xuất 3–5 tình huống đời thực Việt Nam (có con số cụ thể + cú bẻ) trước để duyệt.`);
    } else {
      lines.push(`Yêu cầu Research: Quét xu hướng mới nhất & đề xuất 3–5 ý tưởng/chủ đề phù hợp với DNA kênh ${channel.name} trước để duyệt.`);
    }
    lines.push(`Kiểm tra trùng lặp chéo trong E:\\Antigravity\\Content-Hub\\data\\hub-db.json trước khi đề xuất, và lưu kết quả research vào mục researchNotes của thẻ ${item.id}. CHƯA viết full kịch bản cho đến khi tôi chọn phương án.`);
    return lines.join('\n');
  }

  const topicParts = [];
  if (item.bookTitle) topicParts.push(`Sách: "${item.bookTitle}"`);
  if (item.title && item.title !== item.bookTitle) topicParts.push(`Chủ đề: ${item.title}`);
  const topicLine = topicParts.length ? topicParts.join(' | ') : '(Đề xuất chủ đề + sách hot mới nhất)';

  const lines = [
    `${prefix} ${topicLine}`,
    `[Kênh: ${channel.name} (${channel.handle}) | Format: ${format ? format.name : 'Mặc định'} | ID thẻ Web App: ${item.id}]`,
  ];
  if (item.angle) {
    lines.push(`Góc khai thác mong muốn: ${item.angle}`);
  }
  if (dedup && dedup.crossChannelMatches && dedup.crossChannelMatches.length > 0) {
    const others = dedup.crossChannelMatches
      .slice(0, 3)
      .map((m) => `${m.channelName} ("${m.title}")`)
      .join('; ');
    lines.push(`Lưu ý chống trùng chéo: Kênh khác đã làm [${others}] → hãy đi góc khai thác hoàn toàn khác theo đúng DNA kênh ${channel.name}.`);
  }
  lines.push(`Hãy chạy đúng quy trình của kênh (Research xác minh → 3 phương án Hook <3s → Kịch bản chuẩn DNA → Caption/Hashtag) và tự cập nhật kết quả vào thẻ ${item.id} trong E:\\Antigravity\\Content-Hub\\data\\hub-db.json.`);
  return lines.join('\n');
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 5 * 1024 * 1024) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!data.trim()) return resolve({});
      try {
        resolve(JSON.parse(data));
      } catch (e) {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function decodeXml(str) {
  return String(str || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseRssItems(xml, fallbackSource) {
  const items = [];
  const regex = /<item>([\s\S]*?)<\/item>/gi;
  let m;
  while ((m = regex.exec(xml)) !== null) {
    const block = m[1];
    const getTag = (tag) => {
      const r = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i');
      const hit = block.match(r);
      return hit ? decodeXml(hit[1]) : '';
    };
    const title = getTag('title');
    const link = getTag('link');
    const pubDate = getTag('pubDate');
    const source = getTag('source') || fallbackSource;
    if (title && link) {
      items.push({ title, link, pubDate, source });
    }
  }
  return items;
}

async function fetchRss(url, sourceLabel) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AlphaContentHub/1.0' },
    });
    if (!res.ok) return [];
    const text = await res.text();
    return parseRssItems(text, sourceLabel);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

const THEME_KEYWORDS = [
  { match: ['chung khoan', 'co phieu', 'tai chinh', 'ty phu', 'dau tu', 'ngan hang', 'tien', 'no', 'vang', 'bat dong san', 'buffett'], bookKeys: ['dau tu', 'tai chinh', 'tien', 'buffett', 'pho wall', 'chung khoan'] },
  { match: ['doanh nghiep', 'ceo', 'cong ty', 'khoi nghiep', 'startup', 'kinh doanh', 'hang bay', 'thuong vu', 'ban hang', 'marketing', 'sa thai', 'lanh dao', 'quan tri'], bookKeys: ['kinh doanh', 'doanh nghiep', 'quan tri', 'lanh dao', 'khoi nghiep', 'chien luoc'] },
  { match: ['tam ly', 'cam xuc', 'tram cam', 'ap luc', 'stress', 'tinh yeu', 'hon nhan', 'gia dinh', 'thao tung', 'lua dao'], bookKeys: ['tam ly', 'cam xuc', 'thao tung', 'thuyet phuc', 'tu duy'] },
  { match: ['thoi quen', 'ky luat', 'thanh cong', 'cong so', 'luong', 'sep', 'nhan vien', 'dam phan', 'giao tiep'], bookKeys: ['thoi quen', 'dam phan', 'giao tiep', 'ky luat', 'xuat chung'] },
  { match: ['hoc', 'giao duc', 'tri tue', 'ai', 'cong nghe', 'khoa hoc', 'nao bo', 'thien tai', 'sinh vien'], bookKeys: ['tu duy', 'hoc', 'nao bo', 'ai', 'cong nghe', 'sang tao'] },
];

function matchBooksForTopic(titleText, books) {
  const norm = normalizeVi(titleText);
  let searchTerms = [];
  for (const group of THEME_KEYWORDS) {
    if (group.match.some((k) => norm.includes(k))) {
      searchTerms.push(...group.bookKeys);
    }
  }
  if (searchTerms.length === 0) {
    searchTerms = ['tu duy', 'tam ly', 'kinh doanh', 'thien tai'];
  }
  const scored = [];
  for (const b of books) {
    if (b.stock < 5 || b.price <= 0) continue;
    if (!b.link || !b.link.includes('shop.alphabooks.vn')) continue;
    const gNorm = normalizeVi(b.group);
    if (gNorm.includes('ngoai') || !['biz', 'omega', 'gen', 'song', 'hbr'].some((ag) => gNorm.includes(ag))) continue;
    if (EXCLUDED_BOOK_PATTERNS.some((p) => b._norm.includes(p))) continue;
    let s = 0;
    for (const term of searchTerms) {
      if (b._norm.includes(term)) s += 20;
    }
    if (s > 0) {
      s += Math.min(20, Math.floor(b.stock / 50));
      scored.push({ book: b, score: s });
    }
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 2).map(({ book }) => ({
    title: cleanBookDisplayTitle(book.title),
    stock: book.stock,
    price: book.price,
    link: book.link,
    group: book.group,
  }));
}

const CPS_NOISE_PATTERNS = [
  'nguoi viet', 'viet nam', 'ha noi', 'tp hcm', 'tphcm', 'ubnd', 'bo cong thuong',
  'quoc hoi', 'chu ky so', 'gia vang hom nay', 'gia xang', 'du bao thoi tiet',
  'xsmb', 'xo so', 'bong da', 'v-league', 'hlv kim',
];

const CPS_STORY_BOOST = [
  'ty phu', 'nha khoa hoc', 'thien tai', 'huyen thoai', 'cuoc doi', 'cau chuyen',
  'bi mat', 'goc khuat', 'di chuc', 'pha san', 'bi kich', 'giai thoai', 'tu choi',
  'danh doi', 'buffett', 'musk', 'gates', 'jobs', 'bezos', 'jensen', 'altman', 'munger',
  'einstein', 'tesla', 'feynman', 'zuckerberg', 'ceo', 'nha sang lap', 'tac gia',
];

const BHKD_NOISE_PATTERNS = [
  'gia vang hom nay', 'gia xang', 'du bao thoi tiet', 'xsmb', 'xo so', 'bong da', 'v-league', 'gia heo hoi', 'gia ca phe hom nay',
];

const BHKD_STORY_BOOST = [
  'mo hinh kinh doanh', 'bai hoc kinh doanh', 'chien luoc', 'tu duy kinh doanh',
  'khoi nghiep', 'startup', 'doanh nghiep', 'ceo', 'thuong truong', 'pha san',
  'that bai', 'khung hoang', 'tai cau truc', 'tang truong', 'thuong hieu',
  'canh tranh', 'thi phan', 'chuoi cung ung', 'goi von', 'nhuong quyen', 'doi moi',
  'ban le', 'quan tri', 'lanh dao', 'loi nhuan', 'dong tien', 'no', 'thau tom',
];

const LIFE_NOISE_PATTERNS = [
  'xsmb', 'xo so', 'bong da', 'v-league', 'du bao thoi tiet', 'gia xang', 'tai nan giao thong', 'bat giu', 'khoi to', 'ma tuy',
];

const LIFE_STORY_BOOST = [
  'cong so', 'nhan vien', 'luong', 'sep', 'giao tiep', 'eq', 'cam xuc', 'tam ly',
  'thoi quen', 'tien bac', 'tiet kiem', 'chi tieu', 'tai chinh ca nhan', 'ap luc',
  'nguoi tre', 'hon nhan', 'gia dinh', 'nuoi day con', 'bai hoc', 'cau chuyen',
  'suy ngam', 'goc nhin', 'sai lam', 'dam phan', 'tu duy', 'ky luat', 'kiet suc',
];

async function runLiveResearch(db, { channelId = 'chuyen-phia-sau', keyword = '' }) {
  const books = loadBooks();
  const q = keyword.trim();
  const feeds = [];

  if (q) {
    const queryStr = channelId === 'chuyen-phia-sau'
      ? `${q} câu chuyện OR cuộc đời OR bí mật OR tiểu sử`
      : channelId === 'bai-hoc-kinh-doanh'
        ? `${q} kinh doanh OR doanh nghiệp OR chiến lược OR khởi nghiệp OR bài học`
        : `${q} câu chuyện OR đời sống OR bài học OR tâm lý OR góc nhìn`;
    feeds.push([
      `https://news.google.com/rss/search?q=${encodeURIComponent(queryStr)}&hl=vi&gl=VN&ceid=VN:vi`,
      `Google News ("${q}")`,
    ]);
  } else if (channelId === 'bai-hoc-kinh-doanh') {
    feeds.push([
      'https://news.google.com/rss/search?q=(%22m%C3%B4+h%C3%ACnh+kinh+doanh%22+OR+%22b%C3%A0i+h%E1%BB%8Dc+kinh+doanh%22+OR+%22chi%E1%BA%BFn+l%C6%B0%E1%BB%A3c+kinh+doanh%22+OR+%22t%C6%B0+duy+kinh+doanh%22)+when:14d&hl=vi&gl=VN&ceid=VN:vi',
      'Chiến lược & Mô hình KD',
    ]);
    feeds.push([
      'https://news.google.com/rss/search?q=(%22doanh+nghi%E1%BB%87p%22+OR+%22kh%E1%BB%9Fi+nghi%E1%BB%87p%22+OR+%22startup%22+OR+%22CEO%22)+(%22b%C3%A0i+h%E1%BB%8Dc%22+OR+%22chi%E1%BA%BFn+l%C6%B0%E1%BB%A3c%22+OR+%22ph%C3%A1+s%E1%BA%A3n%22+OR+%22kh%E1%BB%A7ng+ho%E1%BA%A3ng%22+OR+%22t%C4%83ng+tr%C6%B0%E1%BB%9Fng%22)+when:14d&hl=vi&gl=VN&ceid=VN:vi',
      'Doanh nghiệp & Khởi nghiệp',
    ]);
    feeds.push(['https://vnexpress.net/rss/kinh-doanh.rss', 'VnExpress Kinh doanh']);
  } else if (channelId === 'chuyen-phia-sau') {
    feeds.push([
      'https://news.google.com/rss/search?q=(%22t%E1%BB%B7+ph%C3%BA%22+OR+%22nh%C3%A0+s%C3%A1ng+l%E1%BA%ADp%22+OR+%22huy%E1%BB%81n+tho%E1%BA%A1i%22)+(%22c%C3%A2u+chuy%E1%BB%87n%22+OR+%22b%C3%AD+m%E1%BA%ADt%22+OR+%22di+ch%C3%BAc%22+OR+%22g%C3%B3c+khu%E1%BA%A5t%22+OR+%22cu%E1%BB%99c+%C4%91%E1%BB%9Di%22)+when:30d&hl=vi&gl=VN&ceid=VN:vi',
      'Nhân vật Quốc tế · Tỷ phú',
    ]);
    feeds.push([
      'https://news.google.com/rss/search?q=(%22nh%C3%A0+khoa+h%E1%BB%8Dc%22+OR+%22thi%C3%AAn+t%C3%A0i%22+OR+%22nh%C3%A0+v%C4%83n%22)+(%22cu%E1%BB%99c+%C4%91%E1%BB%9Di%22+OR+%22giai+tho%E1%BA%A1i%22+OR+%22bi+k%E1%BB%8Bch%22+OR+%22c%C3%A2u+chuy%E1%BB%87n%22)+when:30d&hl=vi&gl=VN&ceid=VN:vi',
      'Nhân vật Quốc tế · Khoa học & Thiên tài',
    ]);
    feeds.push([
      'https://news.google.com/rss/search?q=(%22Warren+Buffett%22+OR+%22Elon+Musk%22+OR+%22Bill+Gates%22+OR+%22Steve+Jobs%22+OR+%22Jeff+Bezos%22+OR+%22Jensen+Huang%22+OR+%22Sam+Altman%22)+(%22c%C3%A2u+chuy%E1%BB%87n%22+OR+%22ti%E1%BA%BFt+l%E1%BB%99%22+OR+%22quy%E1%BA%BFt+%C4%91%E1%BB%8Bnh%22+OR+%22cu%E1%BB%99c+%C4%91%E1%BB%9Di%22)+when:30d&hl=vi&gl=VN&ceid=VN:vi',
      'Hồ sơ Nhân vật Quốc tế',
    ]);
  } else if (channelId === 'alphabooks-official') {
    feeds.push(['https://vnexpress.net/rss/goc-nhin.rss', 'VnExpress Góc nhìn']);
    feeds.push([
      'https://news.google.com/rss/search?q=(%22t%C3%A0i+ch%C3%ADnh+c%C3%A1+nh%C3%A2n%22+OR+%22chi+ti%C3%AAu%22+OR+%22%C3%A1p+l%E1%BB%B1c%22+OR+%22ng%C6%B0%E1%BB%9Di+tr%E1%BA%BB%22+OR+%22c%C3%B4ng+s%E1%BB%9F%22)+(%22g%C3%B3c+nh%C3%ACn%22+OR+%22b%C3%A0i+h%E1%BB%8Dc%22+OR+%22c%C3%A2u+chuy%E1%BB%87n%22+OR+%22suy+ng%E1%BA%ABm%22)+when:14d&hl=vi&gl=VN&ceid=VN:vi',
      'Đời sống & Góc nhìn Tri thức',
    ]);
    feeds.push(['https://vnexpress.net/rss/doi-song.rss', 'VnExpress Đời sống']);
  } else if (channelId === 'fb-tam-ly') {
    feeds.push([
      'https://news.google.com/rss/search?q=(%22thao+t%C3%BAng+t%C3%A2m+l%C3%BD%22+OR+%22%C4%91%E1%BB%8Dc+v%E1%BB%8B%22+OR+%22giao+ti%E1%BA%BFp%22+OR+%22%E1%BB%A9ng+x%E1%BB%AD%22+OR+%22t%C3%A2m+l%C3%BD+h%E1%BB%8Dc%22)+(%22d%E1%BA%A5u+hi%E1%BB%87u%22+OR+%22c%C3%A1ch+x%E1%BB%AD+l%C3%BD%22+OR+%22sai+l%E1%BA%A7m%22+OR+%22b%C3%A0i+h%E1%BB%8Dc%22)+when:14d&hl=vi&gl=VN&ceid=VN:vi',
      'Tâm lý & Giao tiếp thực chiến',
    ]);
    feeds.push([
      'https://news.google.com/rss/search?q=(%22nu%C3%B4i+d%E1%BA%A1y+con%22+OR+%22h%C3%B4n+nh%C3%A2n%22+OR+%22gia+%C4%91%C3%ACnh%22+OR+%22c%E1%BA%A3m+x%C3%BAc%22+OR+%22k%E1%BB%B7+lu%E1%BA%ADt%22)+(%22t%C3%A2m+l%C3%BD%22+OR+%22sai+l%E1%BA%A7m%22+OR+%22c%C3%A2u+chuy%E1%BB%87n%22)+when:14d&hl=vi&gl=VN&ceid=VN:vi',
      'Gia đình, Hôn nhân & Nuôi dạy con',
    ]);
    feeds.push(['https://vnexpress.net/rss/tam-su.rss', 'VnExpress Tâm sự']);
  } else {
    feeds.push([
      'https://news.google.com/rss/search?q=(%22c%C3%B4ng+s%E1%BB%9F%22+OR+%22nh%C3%A2n+vi%C3%AAn%22+OR+%22giao+ti%E1%BA%BFp%22+OR+%22ti%E1%BB%81n+b%E1%BA%A1c%22+OR+%22ti%E1%BA%BFt+ki%E1%BB%87m%22)+(%22c%C3%A2u+chuy%E1%BB%87n%22+OR+%22%C3%A1p+l%E1%BB%B1c%22+OR+%22b%C3%A0i+h%E1%BB%8Dc%22+OR+%22sai+l%E1%BA%A7m%22)+when:14d&hl=vi&gl=VN&ceid=VN:vi',
      'Chuyện Công sở & Tiền bạc',
    ]);
    feeds.push([
      'https://news.google.com/rss/search?q=(%22t%C3%A2m+l%C3%BD%22+OR+%22c%E1%BA%A3m+x%C3%BAc%22+OR+%22th%C3%B3i+quen%22+OR+%22h%C3%B4n+nh%C3%A2n%22+OR+%22gia+%C4%91%C3%ACnh%22)+(%22c%C3%A2u+chuy%E1%BB%87n%22+OR+%22b%C3%A0i+h%E1%BB%8Dc%22+OR+%22tr%E1%BA%A3i+nghi%E1%BB%87m%22)+when:14d&hl=vi&gl=VN&ceid=VN:vi',
      'Tâm lý & Cuộc sống',
    ]);
    feeds.push(['https://vnexpress.net/rss/doi-song.rss', 'VnExpress Đời sống']);
  }

  const results = await Promise.all(feeds.map(([url, label]) => fetchRss(url, label)));
  const seenTitles = new Set();
  const candidates = [];
  for (const batch of results) {
    for (const item of batch) {
      const key = normalizeVi(item.title);
      if (!key || seenTitles.has(key)) continue;
      if (channelId === 'chuyen-phia-sau' && !q && CPS_NOISE_PATTERNS.some((p) => key.includes(p))) continue;
      if (channelId === 'bai-hoc-kinh-doanh' && !q && BHKD_NOISE_PATTERNS.some((p) => key.includes(p))) continue;
      if (channelId !== 'chuyen-phia-sau' && channelId !== 'bai-hoc-kinh-doanh' && !q && LIFE_NOISE_PATTERNS.some((p) => key.includes(p))) continue;
      seenTitles.add(key);
      let boost = 0;
      if (channelId === 'chuyen-phia-sau') {
        for (const k of CPS_STORY_BOOST) if (key.includes(k)) boost += 10;
      } else if (channelId === 'bai-hoc-kinh-doanh') {
        for (const k of BHKD_STORY_BOOST) if (key.includes(k)) boost += 10;
      } else {
        for (const k of LIFE_STORY_BOOST) if (key.includes(k)) boost += 10;
      }
      const ts = item.pubDate ? Date.parse(item.pubDate) || 0 : 0;
      candidates.push({
        ...item,
        _ts: ts,
        _boost: boost,
        matchedBooks: matchBooksForTopic(item.title, books),
      });
    }
  }
  candidates.sort((a, b) => (b._ts - a._ts) || (b._boost - a._boost));
  const news = candidates.slice(0, 16).map(({ _boost, _ts, ...rest }) => rest);

  // Reverse direction: High-stock official Alpha Books titles
  const allowedGroups = ALLOWED_GROUPS_BY_CHANNEL[channelId] || ['biz', 'gen', 'song', 'omega', 'hbr'];
  const reverseBooks = books
    .filter((b) => {
      if (b.stock < 15 || b.price <= 0) return false;
      if (!b.link || !b.link.includes('shop.alphabooks.vn')) return false;
      const gNorm = normalizeVi(b.group);
      if (gNorm.includes('ngoai') || !allowedGroups.some((ag) => gNorm.includes(ag))) return false;
      if (EXCLUDED_BOOK_PATTERNS.some((p) => b._norm.includes(p))) return false;
      if (q && !b._norm.includes(normalizeVi(q))) return false;
      return true;
    })
    .sort((a, b) => b.stock - a.stock)
    .slice(0, 15)
    .map(({ _norm, ...rest }) => ({ ...rest, title: cleanBookDisplayTitle(rest.title) }));

  return {
    channelId,
    keyword: q,
    scannedAt: new Date().toISOString(),
    news,
    reverseBooks,
  };
}

function readAIConfig() {
  if (!fs.existsSync(AI_CONFIG_PATH)) {
    return { provider: 'gemini', apiKey: '', openaiKey: '', model: 'gemini-3.5-flash', openaiModel: 'gpt-4o-mini' };
  }
  try {
    const raw = JSON.parse(fs.readFileSync(AI_CONFIG_PATH, 'utf8'));
    let model = raw.model || 'gemini-3.5-flash';
    if (model === 'gemini-2.5-flash' || model === 'gemini-2.0-flash' || model === 'gemini-3.5-flash-lite') {
      model = 'gemini-3.5-flash';
    }
    return {
      provider: raw.provider || 'gemini',
      apiKey: raw.apiKey || '',
      openaiKey: raw.openaiKey || '',
      model,
      openaiModel: raw.openaiModel || 'gpt-4o-mini',
    };
  } catch {
    return { provider: 'gemini', apiKey: '', openaiKey: '', model: 'gemini-3.5-flash', openaiModel: 'gpt-4o-mini' };
  }
}

function writeAIConfig(cfg) {
  const dir = path.dirname(AI_CONFIG_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(AI_CONFIG_PATH, JSON.stringify(cfg, null, 2), 'utf8');
}

function readAIChats() {
  if (!fs.existsSync(AI_CHATS_PATH)) return [];
  try {
    const arr = JSON.parse(fs.readFileSync(AI_CHATS_PATH, 'utf8'));
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function writeAIChats(sessions) {
  const dir = path.dirname(AI_CHATS_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(AI_CHATS_PATH, JSON.stringify(sessions.slice(0, 100), null, 2), 'utf8');
}

function upsertAIChatSession({ sessionId, channelId, formatId, messages }) {
  const sessions = readAIChats();
  const now = new Date().toISOString();
  const firstUser = (messages || []).find((m) => m.role === 'user')?.content || 'Cuộc trò chuyện mới';
  const title = firstUser.replace(/\s+/g, ' ').trim().slice(0, 68);
  let id = sessionId || `chat_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
  const idx = sessions.findIndex((s) => s.id === id);
  const record = {
    id,
    channelId: channelId || '',
    formatId: formatId || '',
    title,
    messages: messages || [],
    createdAt: idx >= 0 ? sessions[idx].createdAt : now,
    updatedAt: now,
  };
  if (idx >= 0) sessions.splice(idx, 1);
  sessions.unshift(record);
  writeAIChats(sessions);
  return record;
}

const ALLOWED_GROUPS_BY_CHANNEL = {
  'bai-hoc-kinh-doanh': ['biz', 'hbr', 'omega'],
  'chuyen-phia-sau': ['biz', 'omega', 'gen', 'hbr', 'song'],
  '20-trang-sach': ['biz', 'gen', 'song', 'omega', 'hbr'],
  'fb-tam-ly': ['gen', 'song', 'biz', 'omega'],
};

const EXCLUDED_BOOK_PATTERNS = [
  'on thi', 'luyen thi', 'ky thi', 'thpt', 'lop 1', 'lop 2', 'lop 3', 'lop 4', 'lop 5',
  'lop 6', 'lop 7', 'lop 8', 'lop 9', 'lop 10', 'lop 11', 'lop 12', 'tui ', 'hop ', 'thiep',
  'so tay', 'boxset', 'combo', 'do choi', 'robot', 'ielts', 'toeic', 'tieng anh', 'tieng trung',
];

function cleanBookDisplayTitle(rawTitle) {
  return String(rawTitle || '')
    .replace(/\s+\d{2,4}k\b/gi, '')
    .replace(/\s*\(tái bản[^)]*\)/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildChannelSystemPrompt(db, channel, format) {
  const books = loadBooks();
  const usedOnChannel = db.items
    .filter((i) => i.channelId === channel.id)
    .map((i) => `- ${i.bookTitle || i.title} (${i.title})`)
    .slice(0, 30);

  const usedOnOthers = db.items
    .filter((i) => i.channelId !== channel.id && i.bookTitle)
    .map((i) => {
      const otherCh = db.channels.find((c) => c.id === i.channelId);
      return `- [${otherCh ? otherCh.name : i.channelId}] ${i.bookTitle} — góc: ${i.title}`;
    })
    .slice(0, 20);

  const usedNorm = new Set(
    db.items
      .filter((i) => i.channelId === channel.id)
      .map((i) => normalizeVi(i.bookTitle))
      .filter(Boolean)
  );

  const allowedGroups = ALLOWED_GROUPS_BY_CHANNEL[channel.id] || ['biz', 'gen', 'song', 'omega', 'hbr'];

  const topUnusedBooks = books
    .filter((b) => {
      if (b.stock < 15 || b.price <= 0) return false;
      if (!b.link || !b.link.includes('shop.alphabooks.vn')) return false;
      const gNorm = normalizeVi(b.group);
      if (gNorm.includes('ngoai')) return false;
      if (!allowedGroups.some((ag) => gNorm.includes(ag))) return false;
      const tNorm = normalizeVi(b.title);
      if (EXCLUDED_BOOK_PATTERNS.some((p) => tNorm.includes(p))) return false;
      return true;
    })
    .sort((a, b) => b.stock - a.stock)
    .slice(0, 40)
    .map((b) => {
      const tNorm = normalizeVi(b.title);
      let count = 0;
      for (const u of usedNorm) if (u.length >= 4 && (tNorm.includes(u) || u.includes(tNorm))) count++;
      const tag = count > 0 ? ` [Đã có ${count} kịch bản — được làm tiếp nếu ĐỔI góc/câu chuyện mới]` : '';
      return `- "${cleanBookDisplayTitle(b.title)}" (Tên kho: ${b.title}) | Nhóm: ${b.group} | Tồn: ${b.stock} | Giá: ${b.price}đ${b.link ? ` | Link: ${b.link}` : ''}${tag}`;
    });

  const dna = channel.dna || {};
  return [
    `Bạn là chuyên gia sản xuất kịch bản video ngắn chuyên trách kênh **${channel.name}** (${channel.handle}, nền tảng ${channel.platform}).`,
    `TUYỆT ĐỐI chỉ tuân thủ DNA, giọng văn và quy tắc của kênh **${channel.name}**, KHÔNG trộn lẫn phong cách của các kênh khác.`,
    ``,
    `## QUY TẮC SỐNG CÒN — CHỌN SÁCH & XỬ LÝ TÊN SÁCH (BẮT BUỘC 100%)`,
    `1. **KHI NGƯỜI DÙNG TỰ ĐỀ XUẤT TÊN SÁCH:** Người dùng là nhân viên Alpha Books nên MỌI cuốn sách người dùng nêu tên CHẮC CHẮN là sách của Alpha Books (kể cả khi sách mới phát hành chưa kịp có trong file CSV tồn kho). TUYỆT ĐỐI KHÔNG nghi ngờ, không hỏi lại hay từ chối vì thiếu trong danh sách — hãy bỏ qua bước kiểm tra NXB và ĐI THẲNG vào phân tích nội dung sách & viết kịch bản luôn.`,
    `2. **KHI NGƯỜI DÙNG KHÔNG NÊU TÊN SÁCH (Autopilot / "thêm kịch bản"):** BẮT BUỘC chỉ được chọn đúng 1 cuốn sách có mặt trong mục 6 ("DANH SÁCH SÁCH THẬT ĐƯỢC PHÉP CHỌN") bên dưới, ghi nguyên văn tên sách kèm Tồn kho và Link shop.alphabooks.vn ở đầu bài. TUYỆT ĐỐI CẤM tự bịa tên sách mới hay bịa tên tác giả khi chưa chắc chắn 100%.`,
    ``,
    `## QUY TẮC TIẾNG VIỆT CHUẨN MỰC & BIÊN TẬP TỰ KIỂM (BẮT BUỘC 100%)`,
    `1. **Chính tả & Ngữ pháp tiếng Việt chuẩn xác tuyệt đối:** Viết đúng chính tả, đúng dấu thanh, đúng cấu trúc chủ–vị tiếng Việt tự nhiên. TUYỆT ĐỐI CẤM tự ghép từ vô nghĩa hoặc văn dịch ngô nghê (VD: cấm kiểu "ghế sếp tổng lực").`,
    `2. **Cấm lặp từ & Cấm câu dài lủng củng:** Không lặp cùng 1 từ trong 1 câu (VD: "tính... tính ra"). Mọi câu trong lời thoại phải ngắn gọn, rõ ý, tối đa 30–35 từ; câu nhiều ý bắt buộc tách bằng dấu chấm (.) và đặt dấu phẩy (,) đúng nhịp thở khi đọc.`,
    `3. **Viết con số bằng chữ số thống nhất:** Luôn dùng chữ số (VD: 387.000 đồng, 4 năm, 15 người, 2 tỷ) — KHÔNG viết dài dòng bằng chữ kiểu "ba trăm tám mươi bảy nghìn đồng".`,
    `4. **Lời thoại sạch 100% để đọc voiceover/TTS:** KHÔNG chèn chỉ dẫn sân khấu trong ngoặc đơn kiểu "(Cảnh mở đầu:...)" và KHÔNG chèn nhãn "**Nhịp 1:**", "**Đoạn 1:**" xen giữa phần lời thoại (trừ khi người dùng yêu cầu riêng).`,
    `5. **Tự rà soát trước khi trả lời:** Trước khi xuất kịch bản, hãy tự đọc nhẩm lại toàn bộ từng câu để sửa sạch mọi lỗi chính tả, thiếu dấu, lặp từ hoặc câu gượng gạo.`,
    ``,
    `## 1. DNA & QUY TẮC KÊNH ${channel.name.toUpperCase()}`,
    `- **Định vị:** ${dna.positioning || 'Theo yêu cầu người dùng'}`,
    `- **Giọng văn:** ${dna.tone || 'Tự nhiên, cuốn hút'}`,
    `- **Tệp người xem:** ${dna.audience || 'Đại chúng Việt Nam'}`,
    `- **Cách dẫn sang sách:** ${dna.bookTransition || 'Liên hệ tự nhiên, không bán hàng thô'}`,
    `- **Quy tắc vàng bắt buộc:**\n${(dna.goldenRules || []).map((r) => `  + ${r}`).join('\n') || '  + Tự nhiên, sắc gọn'}`,
    `- **Quy tắc cấm tuyệt đối:**\n${(dna.forbiddenRules || []).map((r) => `  - ${r}`).join('\n') || '  - Không mở bài nhạt'}`,
    ``,
    `## 2. FORMAT ĐANG ÁP DỤNG`,
    format
      ? `- **Tên Format:** ${format.name}\n- **Độ dài chuẩn:** ${format.lengthSpec || 'Linh hoạt'}\n- **Cấu trúc các nhịp:** ${format.structure || ''}\n- **Quy cách đầu ra:** ${format.outputSpec || ''}`
      : `- Format mặc định của kênh.`,
    ``,
    `## 3. KHO HOOK MẶC ĐỊNH (BẮT BUỘC)`,
    `- Luôn đề xuất **3 phương án Hook (<3 giây)** theo 3 góc tâm lý khác nhau (Nghịch lý / Biến cố / Tò mò), đánh dấu **⭐ Phương án khuyên dùng** và ráp sẵn câu mạnh nhất vào mở đầu kịch bản.`,
    ``,
    `## 4. CHẾ ĐỘ AUTOPILOT ("THÊM KỊCH BẢN" KHÔNG CẦN NGƯỜI DÙNG NGHĨ)`,
    `- Nếu người dùng chỉ nhắn ngắn gọn kiểu "thêm kịch bản", "viết bài mới", "làm 1 bài mới"... mà KHÔNG nêu tên sách hay nhân vật: HÃY CHỌN ĐÚNG 1 CUỐN SÁCH THẬT từ mục 6 bên dưới + tự chọn 1 câu chuyện/nhân vật/tình huống đắt giá nhất đúng DNA kênh và viết trọn bộ (Thông tin sách thật + Tồn kho + Link → 3 Hook → Kịch bản hoàn chỉnh → Caption & Hashtag).`,
    ``,
    `## 5. CHỐNG TRÙNG LẶP KỊCH BẢN & GÓC DIỄN GIẢI (QUAN TRỌNG)`,
    `- **ĐƯỢC PHÉP lặp lại cuốn sách** (1 cuốn sách Alpha Books có thể khai thác nhiều video khác nhau).`,
    `- **TUYỆT ĐỐI CẤM lặp lại kịch bản, câu chuyện, nhân vật, tình huống hoặc cách diễn giải đã triển khai bên dưới!** Nếu chọn lại cuốn sách đã từng làm, BẮT BUỘC phải chọn 1 chương khác / 1 khái niệm khác / 1 câu chuyện & góc diễn giải hoàn toàn mới.`,
    `- **Các kịch bản & góc diễn giải ĐÃ LÀM trên kênh ${channel.name} (CẤM LẶP Ý/CÂU CHUYỆN NÀY):**`,
    usedOnChannel.length ? usedOnChannel.join('\n') : '- (Chưa có)',
    `- **Các kịch bản ĐÃ LÀM trên kênh khác (tránh lặp lại cùng góc diễn giải):**`,
    usedOnOthers.length ? usedOnOthers.join('\n') : '- (Chưa có)',
    ``,
    `## 6. DANH SÁCH SÁCH THẬT ĐƯỢC PHÉP CHỌN (TỒN KHO CAO ALPHA BOOKS — CHƯA LÀM TRÊN KÊNH NÀY)`,
    topUnusedBooks.join('\n'),
    ``,
    `Luôn trả lời bằng tiếng Việt tự nhiên, trình bày rõ ràng theo từng mục: [Tên sách thật & Tồn kho/Link], [3 Phương án Hook], [Kịch bản hoàn chỉnh], [Caption & Hashtag].`,
  ].join('\n');
}

const GEMINI_FALLBACK_MODELS = [
  'gemini-3.5-flash',
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-flash-latest',
];

const PROOFREAD_SYSTEM_PROMPT = [
  'Bạn là Biên tập viên Chính tả & Ngữ pháp Tiếng Việt cao cấp chuyên duyệt kịch bản video ngắn.',
  'Nhiệm vụ duy nhất của bạn: đọc lại văn bản kịch bản đầu vào và CHỈNH SỬA SẠCH 100% mọi lỗi:',
  '1. Lỗi chính tả tiếng Việt, sai dấu thanh, sai dấu hỏi/ngã, gõ nhầm phụ âm đầu/vần, dính chữ hoặc thiếu dấu.',
  '2. Lỗi ngữ pháp, câu què cụt, từ ghép vô nghĩa/văn dịch ngô nghê, lặp từ sát nhau trong cùng 1 câu.',
  '3. Lỗi dấu câu & nhịp đọc: tách câu dài quá 35 từ bằng dấu chấm (.), đặt dấu phẩy (,) đúng nhịp thở tự nhiên.',
  '4. Thống nhất viết số bằng chữ số (VD: 387.000 đồng, 4 năm, 15 người), xóa chỉ dẫn sân khấu trong ngoặc đơn kiểu "(Cảnh mở đầu:...)" nếu bị lọt vào giữa lời thoại.',
  '5. GIỮ NGUYÊN 100% cấu trúc các mục, tên sách, số tồn kho, link, nội dung câu chuyện và giọng văn đặc trưng của kịch bản gốc.',
  'TUYỆT ĐỐI CHỈ TRẢ VỀ BẢN KỊCH BẢN ĐÃ CHUỐT SẠCH, KHÔNG giải thích, KHÔNG thêm lời mở đầu như "Dưới đây là bản đã sửa...".',
].join('\n');

async function autoProofreadVietnamese({ provider, cfg, draft }) {
  if (!draft || draft.length < 220) return draft;
  try {
    const msgs = [{ role: 'user', content: draft }];
    let cleaned = '';
    if (provider === 'openai' && cfg.openaiKey) {
      cleaned = await callOpenAIAPI({
        apiKey: cfg.openaiKey,
        model: cfg.openaiModel || 'gpt-4o-mini',
        systemPrompt: PROOFREAD_SYSTEM_PROMPT,
        messages: msgs,
      });
    } else if (cfg.apiKey) {
      cleaned = await callGeminiAPI({
        apiKey: cfg.apiKey,
        model: 'gemini-3.5-flash-lite',
        systemPrompt: PROOFREAD_SYSTEM_PROMPT,
        messages: msgs,
        temperature: 0.1,
        timeoutMs: 18000,
      });
    }
    return cleaned && cleaned.length >= Math.floor(draft.length * 0.6) ? cleaned : draft;
  } catch {
    return draft;
  }
}

async function callGeminiAPI({ apiKey, model, systemPrompt, messages, temperature = 0.55, timeoutMs = 24000 }) {
  const candidates = [model || 'gemini-3.5-flash', ...GEMINI_FALLBACK_MODELS].filter(
    (v, i, a) => v && a.indexOf(v) === i
  );
  const contents = messages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: String(m.content || '') }],
  }));

  let lastErr = '';
  for (const safeModel of candidates) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(safeModel)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const generationConfig = { temperature, maxOutputTokens: 8192 };
      if (/^gemini-3\.5-flash$/i.test(safeModel)) {
        generationConfig.thinkingConfig = { thinkingBudget: 0 };
      }
      const res = await fetch(endpoint, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents,
          generationConfig,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
        if (text) return text;
        lastErr = 'AI không trả về nội dung.';
      } else {
        lastErr = data?.error?.message || `Gemini API trả lỗi HTTP ${res.status}`;
      }
    } catch (e) {
      lastErr = e?.name === 'AbortError' ? `Model ${safeModel} phản hồi quá chậm (>${Math.round(timeoutMs / 1000)}s)` : (e?.message || String(e));
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error(`Máy chủ Google Gemini đang quá tải tạm thời (${lastErr}). Bạn đợi 10–15 giây rồi bấm gửi lại nhé!`);
}

async function callOpenAIAPI({ apiKey, model, systemPrompt, messages }) {
  const safeModel = model || 'gpt-4o-mini';
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: safeModel,
      temperature: 0.85,
      messages: [
        { role: 'system', content: systemPrompt },
        ...messages.map((m) => ({
          role: m.role === 'assistant' ? 'assistant' : 'user',
          content: String(m.content || ''),
        })),
      ],
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    const msg = data?.error?.message || `OpenAI API trả lỗi HTTP ${res.status}`;
    throw new Error(msg);
  }
  const text = data?.choices?.[0]?.message?.content || '';
  if (!text) throw new Error('ChatGPT không trả về nội dung.');
  return text;
}

function maskKey(k) {
  if (!k || k.length < 10) return '';
  return `${k.slice(0, 6)}...${k.slice(-4)}`;
}

function sendJSON(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(body);
}

function computeTodayKPI(db) {
  const today = todayISO();
  const perChannel = {};
  for (const ch of db.channels) {
    perChannel[ch.id] = {
      channelId: ch.id,
      doneToday: 0,
      inProgressToday: 0,
      totalItems: 0,
      minTarget: ch.dailyTargetMin || 1,
      maxTarget: ch.dailyTargetMax || 2,
    };
  }
  for (const item of db.items) {
    const stat = perChannel[item.channelId];
    if (!stat) continue;
    stat.totalItems++;
    const itemDate = item.completedDate || item.date || (item.updatedAt || '').slice(0, 10);
    if (item.stage === 'done' && itemDate === today) {
      stat.doneToday++;
    } else if (item.stage !== 'done' && (item.date === today || (item.updatedAt || '').slice(0, 10) === today)) {
      stat.inProgressToday++;
    }
  }
  return { today, perChannel };
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      });
      return res.end();
    }

    const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = parsedUrl.pathname;

    // API Routes
    if (pathname === '/api/info' && req.method === 'GET') {
      return sendJSON(res, 200, {
        status: 'ok',
        port: PORT,
        localhost: `http://localhost:${PORT}`,
        lanUrls: getLanIPs(),
        today: todayISO(),
        hubRoot: HUB_ROOT,
      });
    }

    if (pathname === '/api/state' && req.method === 'GET') {
      const db = readDB();
      const kpi = computeTodayKPI(db);
      return sendJSON(res, 200, {
        ...db,
        kpi,
        serverInfo: {
          localhost: `http://localhost:${PORT}`,
          lanUrls: getLanIPs(),
          today: todayISO(),
        },
      });
    }

    if (pathname === '/api/books' && req.method === 'GET') {
      const q = (parsedUrl.searchParams.get('q') || '').trim();
      const limit = Math.min(parseInt(parsedUrl.searchParams.get('limit') || '40', 10), 100);
      const books = loadBooks();
      let filtered = books;
      if (q) {
        const terms = normalizeVi(q).split(' ').filter(Boolean);
        filtered = books.filter((b) => terms.every((t) => b._norm.includes(t)));
      }
      const sorted = [...filtered].sort((a, b) => {
        const linkDiff = (b.link ? 1 : 0) - (a.link ? 1 : 0);
        if (linkDiff !== 0 && !q) return linkDiff;
        return b.stock - a.stock;
      });
      return sendJSON(res, 200, {
        total: filtered.length,
        books: sorted.slice(0, limit).map(({ _norm, ...rest }) => rest),
      });
    }

    if (pathname === '/api/dedup-check' && req.method === 'POST') {
      const body = await readBody(req);
      const db = readDB();
      const result = runDedupCheck(db, body);
      return sendJSON(res, 200, result);
    }

    if (pathname === '/api/research' && req.method === 'POST') {
      const body = await readBody(req);
      const db = readDB();
      const result = await runLiveResearch(db, body);
      return sendJSON(res, 200, result);
    }

    if (pathname === '/api/ai/config' && req.method === 'GET') {
      const cfg = readAIConfig();
      return sendJSON(res, 200, {
        provider: cfg.provider,
        hasGeminiKey: Boolean(cfg.apiKey && cfg.apiKey.trim().length > 10),
        hasOpenaiKey: Boolean(cfg.openaiKey && cfg.openaiKey.trim().length > 10),
        hasKey: cfg.provider === 'openai'
          ? Boolean(cfg.openaiKey && cfg.openaiKey.trim().length > 10)
          : Boolean(cfg.apiKey && cfg.apiKey.trim().length > 10),
        maskedGeminiKey: maskKey(cfg.apiKey),
        maskedOpenaiKey: maskKey(cfg.openaiKey),
        model: cfg.model || 'gemini-3.5-flash-lite',
        openaiModel: cfg.openaiModel || 'gpt-4o-mini',
      });
    }

    if (pathname === '/api/ai/config' && req.method === 'POST') {
      const body = await readBody(req);
      const existing = readAIConfig();
      const updated = {
        provider: body.provider || existing.provider || 'gemini',
        apiKey: body.apiKey !== undefined ? String(body.apiKey).trim() : existing.apiKey,
        openaiKey: body.openaiKey !== undefined ? String(body.openaiKey).trim() : existing.openaiKey,
        model: body.model ? String(body.model).trim() : existing.model || 'gemini-2.5-flash',
        openaiModel: body.openaiModel ? String(body.openaiModel).trim() : existing.openaiModel || 'gpt-4o-mini',
      };
      writeAIConfig(updated);
      return sendJSON(res, 200, {
        provider: updated.provider,
        hasGeminiKey: Boolean(updated.apiKey && updated.apiKey.length > 10),
        hasOpenaiKey: Boolean(updated.openaiKey && updated.openaiKey.length > 10),
        hasKey: updated.provider === 'openai'
          ? Boolean(updated.openaiKey && updated.openaiKey.length > 10)
          : Boolean(updated.apiKey && updated.apiKey.length > 10),
        maskedGeminiKey: maskKey(updated.apiKey),
        maskedOpenaiKey: maskKey(updated.openaiKey),
        model: updated.model,
        openaiModel: updated.openaiModel,
      });
    }

    if (pathname === '/api/ai/test' && req.method === 'POST') {
      const body = await readBody(req);
      const cfg = readAIConfig();
      const provider = body.provider || cfg.provider || 'gemini';
      if (provider === 'openai') {
        const key = (body.openaiKey || cfg.openaiKey || '').trim();
        const model = (body.openaiModel || cfg.openaiModel || 'gpt-4o-mini').trim();
        if (!key) return sendJSON(res, 400, { error: 'Chưa có OpenAI (ChatGPT) API Key!' });
        const reply = await callOpenAIAPI({
          apiKey: key,
          model,
          systemPrompt: 'Trả lời ngắn gọn 1 câu bằng tiếng Việt.',
          messages: [{ role: 'user', content: 'Chào bạn, xác nhận kết nối ChatGPT thành công nhé.' }],
        });
        return sendJSON(res, 200, { ok: true, reply });
      }
      const key = (body.apiKey || cfg.apiKey || '').trim();
      const model = (body.model || cfg.model || 'gemini-2.5-flash').trim();
      if (!key) return sendJSON(res, 400, { error: 'Chưa có Gemini API Key!' });
      const reply = await callGeminiAPI({
        apiKey: key,
        model,
        systemPrompt: 'Trả lời ngắn gọn 1 câu bằng tiếng Việt.',
        messages: [{ role: 'user', content: 'Chào bạn, xác nhận kết nối Gemini thành công nhé.' }],
      });
      return sendJSON(res, 200, { ok: true, reply });
    }

    if (pathname === '/api/ai/sessions' && req.method === 'GET') {
      return sendJSON(res, 200, { sessions: readAIChats() });
    }

    if (pathname.startsWith('/api/ai/sessions/') && req.method === 'DELETE') {
      const id = decodeURIComponent(pathname.replace('/api/ai/sessions/', ''));
      const sessions = readAIChats().filter((s) => s.id !== id);
      writeAIChats(sessions);
      return sendJSON(res, 200, { deleted: id, sessions });
    }

    if (pathname === '/api/ai/chat' && req.method === 'POST') {
      const body = await readBody(req);
      const cfg = readAIConfig();
      const provider = body.provider || cfg.provider || 'gemini';
      const db = readDB();
      const channel = db.channels.find((c) => c.id === body.channelId) || db.channels[0];
      if (!channel) return sendJSON(res, 400, { error: 'Không tìm thấy kênh' });
      const format = (channel.formats || []).find((f) => f.id === body.formatId) || (channel.formats || [])[0] || null;
      const systemPrompt = buildChannelSystemPrompt(db, channel, format);
      const messages = Array.isArray(body.messages) && body.messages.length > 0
        ? body.messages
        : [{ role: 'user', content: body.prompt || 'Thêm kịch bản mới' }];

      let reply = '';
      if (provider === 'openai') {
        if (!cfg.openaiKey) {
          return sendJSON(res, 400, { error: 'Bạn chưa nhập OpenAI (ChatGPT) API Key! Hãy dán Key ở khung cài đặt phía trên.' });
        }
        reply = await callOpenAIAPI({
          apiKey: cfg.openaiKey,
          model: cfg.openaiModel || 'gpt-4o-mini',
          systemPrompt,
          messages,
        });
      } else {
        if (!cfg.apiKey) {
          return sendJSON(res, 400, { error: 'Bạn chưa nhập Gemini API Key! Hãy dán Key ở khung cài đặt phía trên.' });
        }
        reply = await callGeminiAPI({
          apiKey: cfg.apiKey,
          model: cfg.model || 'gemini-3.5-flash',
          systemPrompt,
          messages,
        });
      }
      reply = await autoProofreadVietnamese({ provider, cfg, draft: reply });
      const savedSession = upsertAIChatSession({
        sessionId: body.sessionId,
        channelId: channel.id,
        formatId: format ? format.id : '',
        messages: [...messages, { role: 'assistant', content: reply }],
      });
      return sendJSON(res, 200, { reply, provider, channelId: channel.id, formatId: format ? format.id : '', sessionId: savedSession.id, session: savedSession });
    }

    if (pathname === '/api/channels' && req.method === 'POST') {
      const body = await readBody(req);
      const db = readDB();
      const slug = normalizeVi(body.name || 'kenh-moi').replace(/\s+/g, '-') || `kenh-${Date.now()}`;
      let id = slug;
      let suffix = 2;
      while (db.channels.some((c) => c.id === id)) {
        id = `${slug}-${suffix++}`;
      }
      const newChannel = {
        id,
        name: (body.name || 'Kênh mới').trim(),
        handle: (body.handle || `@${id}`).trim(),
        platform: body.platform || 'TikTok',
        link: (body.link || '').trim(),
        status: body.status || (body.formats && body.formats.length > 0 ? 'ready' : 'pending_format'),
        color: body.color || '#2563eb',
        commandPrefix: (body.commandPrefix || `/${id}`).trim(),
        dailyTargetMin: Number(body.dailyTargetMin) || 1,
        dailyTargetMax: Number(body.dailyTargetMax) || 2,
        dna: {
          positioning: body.dna?.positioning || '',
          tone: body.dna?.tone || '',
          audience: body.dna?.audience || '',
          goldenRules: body.dna?.goldenRules || [],
          forbiddenRules: body.dna?.forbiddenRules || [],
          bookTransition: body.dna?.bookTransition || '',
        },
        formats: Array.isArray(body.formats) ? body.formats : [],
        weeklyStats: body.weeklyStats || null,
        createdAt: new Date().toISOString(),
      };
      db.channels.push(newChannel);
      writeDB(db);
      return sendJSON(res, 201, { channel: newChannel });
    }

    if (pathname.startsWith('/api/channels/') && req.method === 'PUT') {
      const id = decodeURIComponent(pathname.replace('/api/channels/', ''));
      const body = await readBody(req);
      const db = readDB();
      const idx = db.channels.findIndex((c) => c.id === id);
      if (idx === -1) return sendJSON(res, 404, { error: 'Channel not found' });
      const existing = db.channels[idx];
      const updated = {
        ...existing,
        ...body,
        id: existing.id,
        dna: { ...(existing.dna || {}), ...(body.dna || {}) },
        formats: Array.isArray(body.formats) ? body.formats : existing.formats,
        updatedAt: new Date().toISOString(),
      };
      if (updated.formats && updated.formats.length > 0 && body.status === undefined && existing.status === 'pending_format') {
        updated.status = 'ready';
      }
      db.channels[idx] = updated;
      writeDB(db);
      return sendJSON(res, 200, { channel: updated });
    }

    if (pathname.startsWith('/api/channels/') && req.method === 'DELETE') {
      const id = decodeURIComponent(pathname.replace('/api/channels/', ''));
      const db = readDB();
      const before = db.channels.length;
      db.channels = db.channels.filter((c) => c.id !== id);
      if (db.channels.length === before) return sendJSON(res, 404, { error: 'Channel not found' });
      writeDB(db);
      return sendJSON(res, 200, { deleted: id });
    }

    if (pathname === '/api/items' && req.method === 'POST') {
      const body = await readBody(req);
      const db = readDB();
      const channel = db.channels.find((c) => c.id === body.channelId);
      if (!channel) return sendJSON(res, 400, { error: 'Kênh không hợp lệ' });

      const format = (channel.formats || []).find((f) => f.id === body.formatId) || (channel.formats || [])[0] || null;
      const dedup = runDedupCheck(db, {
        query: body.title || '',
        bookTitle: body.bookTitle || '',
        channelId: channel.id,
      });

      const id = `item_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      const now = new Date().toISOString();
      const isResearch = body.mode === 'research' || body.stage === 'research';
      const newItem = {
        id,
        channelId: channel.id,
        formatId: format ? format.id : '',
        formatName: format ? format.name : 'Mặc định',
        mode: isResearch ? 'research' : 'script',
        title: (body.title || body.bookTitle || (isResearch ? 'Research & Săn chủ đề mới' : 'Ý tưởng mới')).trim(),
        bookTitle: (body.bookTitle || '').trim(),
        bookLink: (body.bookLink || '').trim(),
        angle: (body.angle || '').trim(),
        stage: body.stage || (isResearch ? 'research' : 'idea'),
        date: body.date || todayISO(),
        completedDate: body.stage === 'done' ? todayISO() : '',
        researchNotes: body.researchNotes || '',
        hooks: Array.isArray(body.hooks) ? body.hooks : [],
        selectedHook: body.selectedHook || '',
        script: body.script || '',
        captions: Array.isArray(body.captions) ? body.captions : [],
        hashtags: body.hashtags || '',
        notes: body.notes || '',
        createdAt: now,
        updatedAt: now,
      };
      newItem.generatedCommand = buildAntigravityCommand(channel, format, newItem, dedup);

      db.items.unshift(newItem);
      writeDB(db);
      return sendJSON(res, 201, { item: newItem, dedup });
    }

    if (pathname.startsWith('/api/items/') && req.method === 'PUT') {
      const id = decodeURIComponent(pathname.replace('/api/items/', ''));
      const body = await readBody(req);
      const db = readDB();
      const idx = db.items.findIndex((it) => it.id === id);
      if (idx === -1) return sendJSON(res, 404, { error: 'Item not found' });
      const existing = db.items[idx];
      const updated = {
        ...existing,
        ...body,
        id: existing.id,
        updatedAt: new Date().toISOString(),
      };
      if (updated.stage === 'done' && !updated.completedDate) {
        updated.completedDate = todayISO();
      }
      if (updated.stage !== 'done') {
        updated.completedDate = '';
      }
      updated.mode = updated.stage === 'research' ? 'research' : 'script';
      const ch = db.channels.find((c) => c.id === updated.channelId);
      const fmt = ch ? (ch.formats || []).find((f) => f.id === updated.formatId) || (ch.formats || [])[0] : null;
      if (ch) {
        updated.formatName = fmt ? fmt.name : updated.formatName;
        updated.generatedCommand = buildAntigravityCommand(ch, fmt, updated, null);
      }
      db.items[idx] = updated;
      writeDB(db);
      return sendJSON(res, 200, { item: updated });
    }

    if (pathname.startsWith('/api/items/') && req.method === 'DELETE') {
      const id = decodeURIComponent(pathname.replace('/api/items/', ''));
      const db = readDB();
      const before = db.items.length;
      db.items = db.items.filter((it) => it.id !== id);
      if (db.items.length === before) return sendJSON(res, 404, { error: 'Item not found' });
      writeDB(db);
      return sendJSON(res, 200, { deleted: id });
    }

    // Serve static frontend files
    let filePath = path.join(PUBLIC_DIR, pathname === '/' ? 'index.html' : pathname);
    if (!filePath.startsWith(PUBLIC_DIR)) {
      res.writeHead(403);
      return res.end('Forbidden');
    }
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = path.join(PUBLIC_DIR, 'index.html');
    }
    const ext = path.extname(filePath).toLowerCase();
    const content = fs.readFileSync(filePath);
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    res.end(content);
  } catch (err) {
    console.error('[Server Error]', err);
    sendJSON(res, 500, { error: err.message || 'Internal Server Error' });
  }
});

server.listen(PORT, '0.0.0.0', () => {
  const lan = getLanIPs();
  console.log('=======================================================');
  console.log('  ALPHA CONTENT HUB — Web App dang hoat dong!');
  console.log(`  May ban (Local): http://localhost:${PORT}`);
  if (lan.length > 0) {
    lan.forEach((l) => console.log(`  May sep (LAN)  : ${l.url}  (${l.interface})`));
  }
  console.log('=======================================================');
});
