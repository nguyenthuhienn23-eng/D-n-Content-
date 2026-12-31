import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import * as esbuild from 'esbuild';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PLUGIN_ROOT = path.resolve(__dirname, '..');
const WEBAPP_PUBLIC = 'E:\\Antigravity\\Content-Hub\\webapp\\public';

// 1. Bundle mcp-bridge.mjs with @modelcontextprotocol/ext-apps into a single IIFE
const buildRes = await esbuild.build({
  entryPoints: [path.join(PLUGIN_ROOT, 'ui-src', 'mcp-bridge.mjs')],
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: 'es2022',
  minify: true,
  write: false,
});
const bridgeJs = buildRes.outputFiles[0].text;

// 2. Read existing HTML, CSS, JS from Content-Hub webapp
const rawHtml = fs.readFileSync(path.join(WEBAPP_PUBLIC, 'index.html'), 'utf8');
const rawCss = fs.readFileSync(path.join(WEBAPP_PUBLIC, 'styles.css'), 'utf8');
let rawJs = fs.readFileSync(path.join(WEBAPP_PUBLIC, 'app.js'), 'utf8');

// 3. Patch api() and loadState() in app.js to route through window.__mcpBridge.api()
rawJs = rawJs.replace(
  /async function api\(url, options = \{\}\) \{[\s\S]*?return data;\r?\n\}/,
  `async function api(url, options = {}) {
  return window.__mcpBridge.api(url, options);
}`
);

rawJs = rawJs.replace(
  /async function loadState\(\) \{[\s\S]*?renderMain\(\);\r?\n\}/,
  `async function loadState() {
  const fresh = await api('/api/state');
  if (fresh && Array.isArray(fresh.channels)) {
    state = fresh;
    if (fresh.aiConfig) aiConfig = fresh.aiConfig;
  } else {
    const init = window.__mcpBridge.getInitialData();
    if (init && Array.isArray(init.channels)) {
      state = init;
      if (init.aiConfig) aiConfig = init.aiConfig;
    }
  }
  try {
    const cfg = await api('/api/ai/config');
    if (cfg && typeof cfg.hasKey === 'boolean') aiConfig = cfg;
  } catch {}
  try {
    const s = await api('/api/ai/sessions');
    if (s && Array.isArray(s.sessions)) aiSessions = s.sessions;
  } catch {}
  renderSidebar();
  renderMain();
}`
);

// 4. Patch boot sequence to wait for MCP bridge connection & accept initial tool data
rawJs = rawJs.replace(
  /\/\/ Boot\nloadState\(\)\.catch\([\s\S]*?\}\);/,
  `// Boot via MCP App Bridge
window.__mcpBridge.ready
  .then(() => {
    window.__mcpBridge.onInitialData((data) => {
      if (data && data.channels) {
        state = data;
        if (data.aiConfig) aiConfig = data.aiConfig;
        if (data.initialView && currentView === 'dashboard') currentView = data.initialView;
        renderSidebar();
        renderMain();
      }
    });
    return loadState();
  })
  .catch((err) => {
    console.error(err);
    showToast('Không thể kết nối máy chủ Content - Hiền: ' + err.message);
  });`
);

// 5. Add "Gửi thẳng sang Chat Antigravity" button in Item Drawer when running in aux_pane
rawJs = rawJs.replace(
  `<button class="btn btn-secondary btn-sm" id="copyItemCmdBtn">📋 Copy lệnh</button>`,
  `<div style="display:flex;gap:6px">
          \${window.__mcpBridge && window.__mcpBridge.canSendMessage() ? '<button class="btn btn-primary btn-sm" id="sendItemToChatBtn">🚀 Gửi thẳng sang Chat Antigravity</button>' : ''}
          <button class="btn btn-secondary btn-sm" id="copyItemCmdBtn">📋 Copy lệnh</button>
        </div>`
);

rawJs = rawJs.replace(
  `document.getElementById('copyItemCmdBtn').addEventListener('click', () =>`,
  `const sendChatBtn = document.getElementById('sendItemToChatBtn');
  if (sendChatBtn) {
    sendChatBtn.addEventListener('click', async () => {
      const cmd = document.getElementById('drawerCmdBox').textContent;
      await window.__mcpBridge.sendToChat(cmd);
      showToast('🚀 Đã gửi thẳng lệnh sang khung chat Antigravity!');
    });
  }
  document.getElementById('copyItemCmdBtn').addEventListener('click', () =>`
);

// 6. Assemble single self-contained HTML document (escape </script> safely)
const safeBridgeJs = bridgeJs.replace(/<\/script>/gi, '<\\/script>');
const safeAppJs = rawJs.replace(/<\/script>/gi, '<\\/script>');

let finalHtml = rawHtml
  .replace('<link rel="stylesheet" href="/styles.css" />', () => `<style>\n${rawCss}\n</style>`)
  .replace(
    '<script src="/app.js"></script>',
    () => `<script>\n${safeBridgeJs}\n</script>\n<script>\n${safeAppJs}\n</script>`
  );

const outPath = path.join(PLUGIN_ROOT, 'server', 'app.html');
fs.writeFileSync(outPath, finalHtml, 'utf8');
const kb = (Buffer.byteLength(finalHtml, 'utf8') / 1024).toFixed(1);
console.log(`Built self-contained MCP App HTML: ${outPath} (${kb} KB)`);
