import fs from 'fs';
import path from 'path';
import os from 'os';
import { fileURLToPath } from 'url';
import { z } from 'zod';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const APP_URI = 'ui://content-hien/app.html';
const APP_HTML_PATH = path.join(__dirname, 'app.html');
const HUB_ROOT = 'E:\\Antigravity\\Content-Hub';
const DB_PATH = path.join(HUB_ROOT, 'data', 'hub-db.json');
const AI_CONFIG_PATH = path.join(HUB_ROOT, 'data', 'ai-config.json');
const AI_CHATS_PATH = path.join(HUB_ROOT, 'data', 'ai-chats.json');
const CSV_PATH = path.join(HUB_ROOT, 'data', 'DANH_MUC_SACH_TON_KHO_ALPHABOOKS.csv');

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
        ips.push({ interface: name, address: net.address, url: `http://${net.address}:3456` });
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
    return { channels: [], items: [], updatedAt: new Date().toISOString() };
  }
  return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
}

function writeDB(db) {
  db.updatedAt = new Date().toISOString();
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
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
  const id = sessionId || `chat_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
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

function maskKey(k) {
  if (!k || k.length < 10) return '';
  return `${k.slice(0, 6)}...${k.slice(-4)}`;
}

function getSafeAIConfig() {
  const cfg = readAIConfig();
  return {
    provider: cfg.provider,
    hasGeminiKey: Boolean(cfg.apiKey && cfg.apiKey.trim().length > 10),
    hasOpenaiKey: Boolean(cfg.openaiKey && cfg.openaiKey.trim().length > 10),
    hasKey:
      cfg.provider === 'openai'
        ? Boolean(cfg.openaiKey && cfg.openaiKey.trim().length > 10)
        : Boolean(cfg.apiKey && cfg.apiKey.trim().length > 10),
    maskedGeminiKey: maskKey(cfg.apiKey),
    maskedOpenaiKey: maskKey(cfg.openaiKey),
    model: cfg.model || 'gemini-3.5-flash-lite',
    openaiModel: cfg.openaiModel || 'gpt-4o-mini',
  };
}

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
      if (ch === '"') inQuotes = true;
      else if (ch === ',') {
        result.push(current);
        current = '';
      } else current += ch;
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
    if (item.stage === 'done' && itemDate === today) stat.doneToday++;
    else if (item.stage !== 'done' && (item.date === today || (item.updatedAt || '').slice(0, 10) === today)) {
      stat.inProgressToday++;
    }
  }
  return { today, perChannel };
}

function runDedupCheck(db, { query = '', bookTitle = '', channelId = '', excludeId = '' } = {}) {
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
      if (channelId && item.channelId === channelId) sameChannelMatches.push(match);
      else crossChannelMatches.push(match);
    }
  }

  sameChannelMatches.sort((a, b) => b.score - a.score);
  crossChannelMatches.sort((a, b) => b.score - a.score);

  const suggestedAngles = [];
  if (crossChannelMatches.length > 0 || sameChannelMatches.length > 0) {
    if (channelId === 'chuyen-phia-sau') {
      suggestedAngles.push('Đổi sang 1 nhân vật quốc tế / giai thoại khác để minh họa cho luận điểm mới trong sách');
    } else if (channelId === '20-trang-sach') {
      suggestedAngles.push('Chọn 1 chương/cơ chế khác trong sách và đặt vào tình huống đời thực VN mới');
    } else if (channelId === 'bai-hoc-kinh-doanh') {
      suggestedAngles.push('Chọn 1 thương vụ / case study thương trường khác chưa từng kể');
    } else if (channelId === 'alphabooks-official') {
      suggestedAngles.push('Chọn 1 khái niệm đinh khác trong sách hoặc xoay vòng sang biến thể khác (Dạng A / B / C)');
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
    return [
      `${prefix} [CHẾ ĐỘ RESEARCH — CHƯA VIẾT FULL KỊCH BẢN]${focusTopic ? ` Chủ đề: ${focusTopic}` : ' Đề xuất 3–5 chủ đề hot & sách phù hợp hôm nay'}${bookHint}`,
      `[Kênh: ${channel.name} (${channel.handle}) | ID thẻ: ${item.id}]`,
      `Kiểm tra trùng lặp chéo trong E:\\Antigravity\\Content-Hub\\data\\hub-db.json và lưu kết quả research vào thẻ ${item.id}.`,
    ].join('\n');
  }
  const topicParts = [];
  if (item.bookTitle) topicParts.push(`Sách: "${item.bookTitle}"`);
  if (item.title && item.title !== item.bookTitle) topicParts.push(`Chủ đề: ${item.title}`);
  const lines = [
    `${prefix} ${topicParts.join(' | ') || '(Đề xuất chủ đề + sách mới)'}`,
    `[Kênh: ${channel.name} (${channel.handle}) | Format: ${format ? format.name : 'Mặc định'} | ID thẻ: ${item.id}]`,
  ];
  if (item.angle) lines.push(`Góc khai thác: ${item.angle}`);
  if (dedup && dedup.crossChannelMatches?.length) {
    const others = dedup.crossChannelMatches.slice(0, 3).map((m) => `${m.channelName} ("${m.title}")`).join('; ');
    lines.push(`Lưu ý chống trùng chéo: Kênh khác đã làm [${others}] → tách góc khác theo đúng DNA kênh ${channel.name}.`);
  }
  lines.push(`Chạy trọn quy trình (3 Hook <3s → Kịch bản chuẩn DNA → Caption/Hashtag) và cập nhật kết quả vào thẻ ${item.id} trong E:\\Antigravity\\Content-Hub\\data\\hub-db.json.`);
  return lines.join('\n');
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
    if (title && link) items.push({ title, link, pubDate, source });
  }
  return items;
}

async function fetchRss(url, sourceLabel) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 ContentHienPlugin/1.0' },
    });
    if (!res.ok) return [];
    return parseRssItems(await res.text(), sourceLabel);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

const THEME_KEYWORDS = [
  { match: ['chung khoan', 'co phieu', 'tai chinh', 'ty phu', 'dau tu', 'ngan hang', 'tien', 'no', 'vang', 'buffett'], bookKeys: ['dau tu', 'tai chinh', 'tien', 'buffett', 'pho wall'] },
  { match: ['doanh nghiep', 'ceo', 'cong ty', 'khoi nghiep', 'startup', 'kinh doanh', 'hang bay', 'lanh dao', 'quan tri'], bookKeys: ['kinh doanh', 'doanh nghiep', 'quan tri', 'lanh dao', 'khoi nghiep'] },
  { match: ['tam ly', 'cam xuc', 'tram cam', 'ap luc', 'tinh yeu', 'hon nhan', 'thao tung'], bookKeys: ['tam ly', 'cam xuc', 'thao tung', 'thuyet phuc', 'tu duy'] },
  { match: ['thoi quen', 'ky luat', 'thanh cong', 'cong so', 'luong', 'dam phan', 'giao tiep'], bookKeys: ['thoi quen', 'dam phan', 'giao tiep', 'ky luat', 'xuat chung'] },
  { match: ['hoc', 'giao duc', 'tri tue', 'ai', 'cong nghe', 'khoa hoc', 'nao bo'], bookKeys: ['tu duy', 'hoc', 'nao bo', 'ai', 'cong nghe'] },
];

function matchBooksForTopic(titleText, books) {
  const norm = normalizeVi(titleText);
  let searchTerms = [];
  for (const group of THEME_KEYWORDS) {
    if (group.match.some((k) => norm.includes(k))) searchTerms.push(...group.bookKeys);
  }
  if (searchTerms.length === 0) searchTerms = ['tu duy', 'tam ly', 'kinh doanh', 'thien tai'];
  const scored = [];
  for (const b of books) {
    if (b.stock < 5 || b.price <= 0) continue;
    if (!b.link || !b.link.includes('shop.alphabooks.vn')) continue;
    const gNorm = normalizeVi(b.group);
    if (gNorm.includes('ngoai') || !['biz', 'omega', 'gen', 'song', 'hbr'].some((ag) => gNorm.includes(ag))) continue;
    if (EXCLUDED_BOOK_PATTERNS.some((p) => b._norm.includes(p))) continue;
    let s = 0;
    for (const term of searchTerms) if (b._norm.includes(term)) s += 20;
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

async function runLiveResearch(db, { channelId = 'chuyen-phia-sau', keyword = '' } = {}) {
  const books = loadBooks();
  const q = (keyword || '').trim();
  const feeds = [];
  if (q) {
    const queryStr = channelId === 'chuyen-phia-sau'
      ? `${q} câu chuyện OR cuộc đời OR bí mật OR tiểu sử`
      : channelId === 'bai-hoc-kinh-doanh'
        ? `${q} kinh doanh OR doanh nghiệp OR chiến lược OR khởi nghiệp OR bài học`
        : `${q} câu chuyện OR đời sống OR bài học OR tâm lý OR góc nhìn`;
    feeds.push([`https://news.google.com/rss/search?q=${encodeURIComponent(queryStr)}&hl=vi&gl=VN&ceid=VN:vi`, `Google News ("${q}")`]);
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
  const seen = new Set();
  const candidates = [];
  for (const batch of results) {
    for (const item of batch) {
      const key = normalizeVi(item.title);
      if (!key || seen.has(key)) continue;
      if (channelId === 'chuyen-phia-sau' && !q && CPS_NOISE_PATTERNS.some((p) => key.includes(p))) continue;
      if (channelId === 'bai-hoc-kinh-doanh' && !q && BHKD_NOISE_PATTERNS.some((p) => key.includes(p))) continue;
      if (channelId !== 'chuyen-phia-sau' && channelId !== 'bai-hoc-kinh-doanh' && !q && LIFE_NOISE_PATTERNS.some((p) => key.includes(p))) continue;
      seen.add(key);
      let boost = 0;
      if (channelId === 'chuyen-phia-sau') {
        for (const k of CPS_STORY_BOOST) if (key.includes(k)) boost += 10;
      } else if (channelId === 'bai-hoc-kinh-doanh') {
        for (const k of BHKD_STORY_BOOST) if (key.includes(k)) boost += 10;
      } else {
        for (const k of LIFE_STORY_BOOST) if (key.includes(k)) boost += 10;
      }
      const ts = item.pubDate ? Date.parse(item.pubDate) || 0 : 0;
      candidates.push({ ...item, _ts: ts, _boost: boost, matchedBooks: matchBooksForTopic(item.title, books) });
    }
  }
  candidates.sort((a, b) => (b._ts - a._ts) || (b._boost - a._boost));
  const news = candidates.slice(0, 16).map(({ _boost, _ts, ...rest }) => rest);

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

  return { channelId, keyword: q, scannedAt: new Date().toISOString(), news, reverseBooks };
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
  const usedOnChannel = db.items.filter((i) => i.channelId === channel.id).map((i) => `- ${i.bookTitle || i.title} (${i.title})`).slice(0, 30);
  const usedOnOthers = db.items.filter((i) => i.channelId !== channel.id && i.bookTitle).map((i) => {
    const otherCh = db.channels.find((c) => c.id === i.channelId);
    return `- [${otherCh ? otherCh.name : i.channelId}] ${i.bookTitle} — góc: ${i.title}`;
  }).slice(0, 20);
  const usedNorm = new Set(db.items.filter((i) => i.channelId === channel.id).map((i) => normalizeVi(i.bookTitle)).filter(Boolean));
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
    `Bạn là chuyên gia sản xuất kịch bản video ngắn chuyên trách kênh **${channel.name}** (${channel.handle}, ${channel.platform}).`,
    `TUYỆT ĐỐI chỉ tuân thủ DNA, giọng văn và quy tắc của kênh **${channel.name}**, KHÔNG trộn lẫn phong cách kênh khác.`,
    `## QUY TẮC SỐNG CÒN — CHỌN SÁCH & XỬ LÝ TÊN SÁCH:`,
    `1. KHI NGƯỜI DÙNG TỰ NÊU TÊN SÁCH: Người dùng là nhân viên Alpha Books nên mặc định cuốn đó CHẮC CHẮN là sách của Alpha Books (kể cả khi chưa kịp có trong CSV). KHÔNG nghi ngờ, KHÔNG kiểm tra lại NXB, đi thẳng vào phân tích nội dung sách & viết kịch bản luôn.`,
    `2. KHI AI TỰ CHỌN SÁCH (Autopilot / "thêm kịch bản"): BẮT BUỘC chỉ chọn đúng 1 cuốn trong mục 7 bên dưới, ghi nguyên văn tên sách + Tồn kho + Link shop.alphabooks.vn. CẤM tự bịa tên sách hay bịa tên tác giả.`,
    `## QUY TẮC TIẾNG VIỆT CHUẨN MỰC & BIÊN TẬP TỰ KIỂM (BẮT BUỘC 100%):`,
    `- Chính tả, dấu thanh, ngữ pháp tiếng Việt chuẩn xác tuyệt đối; CẤM tự ghép từ vô nghĩa, CẤM lặp từ trong 1 câu, CẤM câu dài lủng củng >35 từ không dấu chấm/phẩy.`,
    `- Thống nhất viết bằng chữ số (387.000 đồng, 4 năm, 15 người) — KHÔNG viết dài dòng bằng chữ.`,
    `- Lời thoại sạch 100% để đọc voiceover/TTS: KHÔNG chèn chỉ dẫn sân khấu "(Cảnh mở đầu:...)" hay nhãn "**Nhịp 1:**" xen giữa lời thoại.`,
    `- Tự rà soát sạch lỗi chính tả, ngữ pháp, nhịp thở trước khi trả lời.`,
    `## 1. DNA KÊNH`,
    `- Định vị: ${dna.positioning || ''}`,
    `- Giọng văn: ${dna.tone || ''}`,
    `- Tệp người xem: ${dna.audience || ''}`,
    `- Cách dẫn sang sách: ${dna.bookTransition || ''}`,
    `- Quy tắc vàng:\n${(dna.goldenRules || []).map((r) => `  + ${r}`).join('\n')}`,
    `- Quy tắc cấm:\n${(dna.forbiddenRules || []).map((r) => `  - ${r}`).join('\n')}`,
    `## 2. FORMAT: ${format ? `${format.name} (${format.lengthSpec || ''}) — ${format.structure || ''}` : 'Mặc định'}`,
    `## 3. HOOK MẶC ĐỊNH: Luôn xuất 3 phương án Hook (<3 giây) khác góc tâm lý, chọn ⭐ 1 câu mạnh nhất ráp vào đầu kịch bản.`,
    `## 4. CHẾ ĐỘ AUTOPILOT: Nếu người dùng chỉ nói "thêm kịch bản", chọn đúng 1 cuốn sách thật ở mục 7 + tự nghĩ câu chuyện đắt giá nhất đúng DNA kênh và viết trọn bộ.`,
    `## 5. CHỐNG TRÙNG KỊCH BẢN (ĐƯỢC LẶP SÁCH, CẤM LẶP KỊCH BẢN/GÓC DIỄN GIẢI):\n- Đã làm trên kênh này (CẤM lặp lại câu chuyện/tình huống/cách diễn giải này):\n${usedOnChannel.join('\n') || '- Chưa có'}`,
    `## 6. ĐÃ LÀM TRÊN KÊNH KHÁC (TRÁNH LẶP CÙNG GÓC DIỄN GIẢI):\n${usedOnOthers.join('\n') || '- Chưa có'}`,
    `## 7. DANH SÁCH SÁCH THẬT ĐƯỢC PHÉP CHỌN (TỒN KHO CAO ALPHA BOOKS):\n${topUnusedBooks.join('\n')}`,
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
  'Nhiệm vụ duy nhất: rà soát và SỬA SẠCH 100% mọi lỗi chính tả tiếng Việt, sai dấu thanh/hỏi/ngã, lặp từ, câu lủng củng >35 từ, từ ghép vô nghĩa; thống nhất chữ số; xóa chỉ dẫn sân khấu trong ngoặc đơn giữa lời thoại.',
  'GIỮ NGUYÊN 100% cấu trúc, tên sách, số tồn kho, link và giọng văn của kịch bản gốc.',
  'CHỈ TRẢ VỀ BẢN ĐÃ CHUỐT SẠCH, KHÔNG giải thích hay thêm lời dẫn.',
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
        lastErr = 'Gemini không trả về nội dung.';
      } else {
        lastErr = data?.error?.message || `Gemini HTTP ${res.status}`;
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
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: model || 'gpt-4o-mini',
      temperature: 0.85,
      messages: [
        { role: 'system', content: systemPrompt },
        ...messages.map((m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content || '') })),
      ],
    }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || `OpenAI HTTP ${res.status}`);
  return data?.choices?.[0]?.message?.content || '';
}

function getFullState() {
  const db = readDB();
  return {
    ...db,
    kpi: computeTodayKPI(db),
    aiConfig: getSafeAIConfig(),
    serverInfo: {
      localhost: 'http://localhost:3456',
      lanUrls: getLanIPs(),
      today: todayISO(),
    },
  };
}

function okResult(text, structured, jsonInText = true) {
  return {
    content: [{ type: 'text', text: jsonInText ? JSON.stringify(structured) : text }],
    structuredContent: structured,
  };
}

const server = new McpServer({
  name: 'content-hien-hub',
  version: '1.0.0',
});

// UI Resource
server.registerResource(
  'Content - Hiền App',
  APP_URI,
  {
    description: 'Giao diện hệ thống sản xuất nội dung đa kênh Content - Hiền',
    mimeType: 'text/html;profile=mcp-app',
    _meta: { ui: { prefersBorder: false } },
  },
  async () => {
    const html = fs.existsSync(APP_HTML_PATH)
      ? fs.readFileSync(APP_HTML_PATH, 'utf8')
      : '<html><body><h2>Đang thiếu file app.html</h2></body></html>';
    return {
      contents: [
        {
          uri: APP_URI,
          mimeType: 'text/html;profile=mcp-app',
          text: html,
        },
      ],
    };
  }
);

// Main Entrypoint Tool (Left Sidebar + Side Pane + Inline)
server.registerTool(
  'open_content_hien',
  {
    title: 'Content - Hiền',
    description: 'Mở hệ thống sản xuất nội dung đa kênh Content - Hiền (Tổng quan 5 kênh, Kanban 6 bước, Radar chống trùng, Kho 3.747 sách, Research và AI Viết Kịch Bản).',
    inputSchema: {
      view: z.string().optional().describe('Màn hình muốn mở: dashboard | ai-studio | research | all-pipeline | dedup | books'),
      channelId: z.string().optional().describe('ID kênh muốn mở thẳng (VD: chuyen-phia-sau, 20-trang-sach, bai-hoc-kinh-doanh)'),
    },
    _meta: {
      ui: { resourceUri: APP_URI },
      'com.google.antigravity/ui': {
        entrypoints: [
          { type: 'global', title: 'Content - Hiền' },
          { type: 'aux_pane', title: 'Content - Hiền', hideFloatingComposer: true },
        ],
      },
    },
  },
  async ({ view, channelId } = {}) => {
    const full = getFullState();
    return okResult(
      `Đã mở bảng điều khiển Content - Hiền (${full.channels.length} kênh, ${full.items.length} kịch bản đã lưu).`,
      { ...full, initialView: channelId ? `channel:${channelId}` : view || 'dashboard' },
      false
    );
  }
);

const APP_ONLY = { ui: { visibility: ['app'] } };

server.registerTool(
  'hub_get_state',
  { title: 'Get Hub State', inputSchema: {}, _meta: APP_ONLY },
  async () => {
    const full = getFullState();
    return okResult('OK', full);
  }
);

server.registerTool(
  'hub_save_channel',
  {
    title: 'Save Channel',
    inputSchema: {
      id: z.string().optional(),
      name: z.string(),
      handle: z.string().optional(),
      platform: z.string().optional(),
      commandPrefix: z.string().optional(),
      color: z.string().optional(),
      status: z.string().optional(),
      dailyTargetMin: z.number().optional(),
      dailyTargetMax: z.number().optional(),
      dna: z.any().optional(),
      formats: z.any().optional(),
    },
    _meta: APP_ONLY,
  },
  async (body) => {
    const db = readDB();
    if (body.id) {
      const idx = db.channels.findIndex((c) => c.id === body.id);
      if (idx === -1) throw new Error('Không tìm thấy kênh');
      const existing = db.channels[idx];
      const updated = {
        ...existing,
        ...body,
        id: existing.id,
        dna: { ...(existing.dna || {}), ...(body.dna || {}) },
        formats: Array.isArray(body.formats) ? body.formats : existing.formats,
        updatedAt: new Date().toISOString(),
      };
      if (updated.formats?.length > 0 && existing.status === 'pending_format' && body.status === 'pending_format') {
        updated.status = 'ready';
      }
      db.channels[idx] = updated;
      writeDB(db);
      return okResult('Đã lưu kênh', { channel: updated });
    }
    const slug = normalizeVi(body.name || 'kenh-moi').replace(/\s+/g, '-') || `kenh-${Date.now()}`;
    let id = slug;
    let s = 2;
    while (db.channels.some((c) => c.id === id)) id = `${slug}-${s++}`;
    const newCh = {
      id,
      name: body.name.trim(),
      handle: (body.handle || `@${id}`).trim(),
      platform: body.platform || 'TikTok',
      link: '',
      status: body.status || 'pending_format',
      color: body.color || '#2563eb',
      commandPrefix: (body.commandPrefix || `/${id}`).trim(),
      dailyTargetMin: Number(body.dailyTargetMin) || 1,
      dailyTargetMax: Number(body.dailyTargetMax) || 2,
      dna: { positioning: body.dna?.positioning || '', tone: '', audience: '', goldenRules: [], forbiddenRules: [], bookTransition: '' },
      formats: Array.isArray(body.formats) ? body.formats : [],
      weeklyStats: null,
      createdAt: new Date().toISOString(),
    };
    db.channels.push(newCh);
    writeDB(db);
    return okResult('Đã thêm kênh mới', { channel: newCh });
  }
);

server.registerTool(
  'hub_save_item',
  {
    title: 'Save Item',
    inputSchema: {
      id: z.string().optional(),
      channelId: z.string().optional(),
      formatId: z.string().optional(),
      title: z.string().optional(),
      bookTitle: z.string().optional(),
      bookLink: z.string().optional(),
      angle: z.string().optional(),
      stage: z.string().optional(),
      mode: z.string().optional(),
      researchNotes: z.string().optional(),
      hooks: z.array(z.string()).optional(),
      script: z.string().optional(),
      captions: z.array(z.string()).optional(),
      hashtags: z.string().optional(),
    },
    _meta: APP_ONLY,
  },
  async (body) => {
    const db = readDB();
    if (body.id) {
      const idx = db.items.findIndex((i) => i.id === body.id);
      if (idx === -1) throw new Error('Không tìm thấy bài viết');
      const existing = db.items[idx];
      const updated = { ...existing, ...body, id: existing.id, updatedAt: new Date().toISOString() };
      if (updated.stage === 'done' && !updated.completedDate) updated.completedDate = todayISO();
      if (updated.stage !== 'done') updated.completedDate = '';
      updated.mode = updated.stage === 'research' ? 'research' : 'script';
      const ch = db.channels.find((c) => c.id === updated.channelId);
      const fmt = ch ? (ch.formats || []).find((f) => f.id === updated.formatId) || (ch.formats || [])[0] : null;
      if (ch) {
        updated.formatName = fmt ? fmt.name : updated.formatName;
        updated.generatedCommand = buildAntigravityCommand(ch, fmt, updated, null);
      }
      db.items[idx] = updated;
      writeDB(db);
      return okResult('Đã cập nhật bài viết', { item: updated });
    }
    const ch = db.channels.find((c) => c.id === body.channelId) || db.channels[0];
    if (!ch) throw new Error('Kênh không hợp lệ');
    const fmt = (ch.formats || []).find((f) => f.id === body.formatId) || (ch.formats || [])[0] || null;
    const dedup = runDedupCheck(db, { query: body.title || '', bookTitle: body.bookTitle || '', channelId: ch.id });
    const isResearch = body.mode === 'research' || body.stage === 'research';
    const now = new Date().toISOString();
    const newItem = {
      id: `item_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      channelId: ch.id,
      formatId: fmt ? fmt.id : '',
      formatName: fmt ? fmt.name : 'Mặc định',
      mode: isResearch ? 'research' : 'script',
      title: (body.title || body.bookTitle || (isResearch ? 'Research & Săn chủ đề mới' : 'Ý tưởng mới')).trim(),
      bookTitle: (body.bookTitle || '').trim(),
      bookLink: (body.bookLink || '').trim(),
      angle: (body.angle || '').trim(),
      stage: body.stage || (isResearch ? 'research' : 'idea'),
      date: todayISO(),
      completedDate: body.stage === 'done' ? todayISO() : '',
      researchNotes: body.researchNotes || '',
      hooks: Array.isArray(body.hooks) ? body.hooks : [],
      selectedHook: '',
      script: body.script || '',
      captions: Array.isArray(body.captions) ? body.captions : [],
      hashtags: body.hashtags || '',
      notes: '',
      createdAt: now,
      updatedAt: now,
    };
    newItem.generatedCommand = buildAntigravityCommand(ch, fmt, newItem, dedup);
    db.items.unshift(newItem);
    writeDB(db);
    return okResult('Đã tạo bài viết mới', { item: newItem, dedup });
  }
);

server.registerTool(
  'hub_delete_item',
  { title: 'Delete Item', inputSchema: { id: z.string() }, _meta: APP_ONLY },
  async ({ id }) => {
    const db = readDB();
    db.items = db.items.filter((i) => i.id !== id);
    writeDB(db);
    return okResult('Đã xóa', { deleted: id });
  }
);

server.registerTool(
  'hub_dedup_check',
  {
    title: 'Dedup Check',
    inputSchema: {
      channelId: z.string().optional(),
      bookTitle: z.string().optional(),
      query: z.string().optional(),
    },
    _meta: APP_ONLY,
  },
  async (args) => okResult('OK', runDedupCheck(readDB(), args))
);

server.registerTool(
  'hub_search_books',
  {
    title: 'Search Books',
    inputSchema: { q: z.string().optional(), limit: z.number().optional() },
    _meta: APP_ONLY,
  },
  async ({ q = '', limit = 40 } = {}) => {
    const books = loadBooks();
    let filtered = books;
    if (q.trim()) {
      const terms = normalizeVi(q).split(' ').filter(Boolean);
      filtered = books.filter((b) => terms.every((t) => b._norm.includes(t)));
    }
    const sorted = [...filtered].sort((a, b) => {
      const linkDiff = (b.link ? 1 : 0) - (a.link ? 1 : 0);
      if (linkDiff !== 0 && !q.trim()) return linkDiff;
      return b.stock - a.stock;
    });
    return okResult('OK', {
      total: filtered.length,
      books: sorted.slice(0, Math.min(limit, 100)).map(({ _norm, ...rest }) => rest),
    });
  }
);

server.registerTool(
  'hub_live_research',
  {
    title: 'Live Research',
    inputSchema: { channelId: z.string().optional(), keyword: z.string().optional() },
    _meta: APP_ONLY,
  },
  async (args) => okResult('OK', await runLiveResearch(readDB(), args))
);

server.registerTool(
  'hub_ai_config',
  {
    title: 'AI Config',
    inputSchema: {
      action: z.enum(['get', 'set']).optional(),
      provider: z.string().optional(),
      apiKey: z.string().optional(),
      openaiKey: z.string().optional(),
    },
    _meta: APP_ONLY,
  },
  async (body) => {
    if (body.action === 'set') {
      const existing = readAIConfig();
      const updated = {
        ...existing,
        provider: body.provider || existing.provider || 'gemini',
        apiKey: body.apiKey !== undefined ? String(body.apiKey).trim() : existing.apiKey,
        openaiKey: body.openaiKey !== undefined ? String(body.openaiKey).trim() : existing.openaiKey,
      };
      writeAIConfig(updated);
    }
    return okResult('OK', getSafeAIConfig());
  }
);

server.registerTool(
  'hub_ai_test',
  {
    title: 'AI Test',
    inputSchema: {
      provider: z.string().optional(),
      apiKey: z.string().optional(),
      openaiKey: z.string().optional(),
    },
    _meta: APP_ONLY,
  },
  async (body) => {
    const cfg = readAIConfig();
    const provider = body.provider || cfg.provider || 'gemini';
    if (provider === 'openai') {
      const key = (body.openaiKey || cfg.openaiKey || '').trim();
      if (!key) throw new Error('Chưa có OpenAI API Key!');
      const reply = await callOpenAIAPI({
        apiKey: key,
        model: cfg.openaiModel || 'gpt-4o-mini',
        systemPrompt: 'Trả lời ngắn gọn 1 câu bằng tiếng Việt.',
        messages: [{ role: 'user', content: 'Xác nhận kết nối ChatGPT thành công.' }],
      });
      return okResult(reply, { ok: true, reply });
    }
    const key = (body.apiKey || cfg.apiKey || '').trim();
    if (!key) throw new Error('Chưa có Gemini API Key!');
    const reply = await callGeminiAPI({
      apiKey: key,
      model: cfg.model || 'gemini-3.5-flash-lite',
      systemPrompt: 'Trả lời ngắn gọn 1 câu bằng tiếng Việt.',
      messages: [{ role: 'user', content: 'Xác nhận kết nối Gemini thành công.' }],
    });
    return okResult(reply, { ok: true, reply });
  }
);

server.registerTool(
  'hub_ai_sessions',
  {
    title: 'AI Chat Sessions',
    inputSchema: {
      action: z.enum(['list', 'delete']).optional(),
      id: z.string().optional(),
    },
    _meta: APP_ONLY,
  },
  async ({ action = 'list', id } = {}) => {
    if (action === 'delete' && id) {
      const sessions = readAIChats().filter((s) => s.id !== id);
      writeAIChats(sessions);
      return okResult('OK', { deleted: id, sessions });
    }
    return okResult('OK', { sessions: readAIChats() });
  }
);

server.registerTool(
  'hub_ai_chat',
  {
    title: 'AI Chat',
    inputSchema: {
      sessionId: z.string().optional(),
      channelId: z.string().optional(),
      formatId: z.string().optional(),
      provider: z.string().optional(),
      messages: z.array(z.object({ role: z.string(), content: z.string() })),
    },
    _meta: APP_ONLY,
  },
  async (body) => {
    const cfg = readAIConfig();
    const provider = body.provider || cfg.provider || 'gemini';
    const db = readDB();
    const channel = db.channels.find((c) => c.id === body.channelId) || db.channels[0];
    const format = (channel.formats || []).find((f) => f.id === body.formatId) || (channel.formats || [])[0] || null;
    const systemPrompt = buildChannelSystemPrompt(db, channel, format);
    let reply = '';
    if (provider === 'openai') {
      if (!cfg.openaiKey) throw new Error('Bạn chưa dán OpenAI (ChatGPT) API Key!');
      reply = await callOpenAIAPI({ apiKey: cfg.openaiKey, model: cfg.openaiModel, systemPrompt, messages: body.messages });
    } else {
      if (!cfg.apiKey) throw new Error('Bạn chưa dán Gemini API Key!');
      reply = await callGeminiAPI({ apiKey: cfg.apiKey, model: cfg.model, systemPrompt, messages: body.messages });
    }
    reply = await autoProofreadVietnamese({ provider, cfg, draft: reply });
    const savedSession = upsertAIChatSession({
      sessionId: body.sessionId,
      channelId: channel.id,
      formatId: format ? format.id : '',
      messages: [...body.messages, { role: 'assistant', content: reply }],
    });
    return okResult(reply, { reply, provider, channelId: channel.id, sessionId: savedSession.id, session: savedSession });
  }
);

const transport = new StdioServerTransport();
await server.connect(transport);
