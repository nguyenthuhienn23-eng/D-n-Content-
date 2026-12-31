const fs = require('fs');
const path = require('path');

const SRC = 'C:/Users/ADMIN/.gemini/antigravity/brain/49c8cbd0-4742-4359-834e-8f351ec8f755/.system_generated/logs/transcript_full.jsonl';
const OUT_DIR = 'E:/Antigravity/Content-Hub/lich-su-xay-dung-he-thong';
fs.mkdirSync(OUT_DIR, { recursive: true });

const lines = fs.readFileSync(SRC, 'utf8').split(/\r?\n/).filter(Boolean);
const md = [
  '# Lịch sử Hội thoại Xây dựng Hệ thống Content - Hiền',
  '',
  '- **Mã cuộc hội thoại gốc:** `49c8cbd0-4742-4359-834e-8f351ec8f755`',
  '- **Thời gian:** 29/12/2026 – 31/12/2026',
  '- **Thư mục hệ thống:** `E:\\Antigravity\\Content-Hub`',
  '- **Plugin Antigravity:** `C:\\Users\\ADMIN\\.gemini\\config\\plugins\\content-hien`',
  '',
  '---',
  '',
];

let turn = 0;
let replies = 0;

for (const line of lines) {
  let obj;
  try {
    obj = JSON.parse(line);
  } catch {
    continue;
  }

  if (obj.type === 'USER_INPUT' && obj.source === 'USER_EXPLICIT' && typeof obj.content === 'string') {
    const m = obj.content.match(/<USER_REQUEST>([\s\S]*?)<\/USER_REQUEST>/);
    const reqText = (m ? m[1] : obj.content).trim();
    const hasImg = obj.content.includes('The user has uploaded');
    if (!reqText && !hasImg) continue;
    turn++;
    const ts = obj.created_at ? obj.created_at.slice(0, 16).replace('T', ' ') + ' UTC' : '';
    md.push(`## Lượt ${turn} — Bạn hỏi${ts ? ` (${ts})` : ''}`);
    md.push('');
    if (reqText) md.push(reqText);
    if (hasImg) md.push('*(Có đính kèm ảnh chụp màn hình)*');
    md.push('');
  } else if (obj.type === 'PLANNER_RESPONSE' && typeof obj.content === 'string' && obj.content.trim()) {
    replies++;
    md.push('### Trợ lý trả lời');
    md.push('');
    md.push(obj.content.trim());
    md.push('');
    md.push('---');
    md.push('');
  }
}

const outPath = path.join(OUT_DIR, 'LICH_SU_HOI_THOAI_DAY_DU.md');
fs.writeFileSync(outPath, md.join('\n'), 'utf8');
console.log(`Exported ${turn} user turns and ${replies} assistant replies -> ${outPath}`);
