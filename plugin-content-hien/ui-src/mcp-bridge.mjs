import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from '@modelcontextprotocol/ext-apps';

const app = new App({ name: 'Content - Hiền', version: '1.0.0' }, {});

let initialToolData = null;
let onInitialDataCallback = null;

function applyThemeFromContext(ctx) {
  if (!ctx) return;
  if (ctx.theme) applyDocumentTheme(ctx.theme);
  if (ctx.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
}

function extractPayload(res) {
  if (res && res.structuredContent && typeof res.structuredContent === 'object' && Object.keys(res.structuredContent).length > 0) {
    return res.structuredContent;
  }
  const textBlock = res && Array.isArray(res.content)
    ? res.content.find((c) => c && c.type === 'text' && typeof c.text === 'string')
    : null;
  if (textBlock) {
    try {
      return JSON.parse(textBlock.text);
    } catch {}
  }
  return {};
}

app.onhostcontextchanged = (ctx) => applyThemeFromContext(ctx);
app.ontoolresult = (result) => {
  const payload = extractPayload(result);
  if (payload && Array.isArray(payload.channels)) {
    initialToolData = payload;
    if (onInitialDataCallback) onInitialDataCallback(initialToolData);
  }
};

const connectedPromise = app.connect().then(() => {
  applyThemeFromContext(app.getHostContext());
  return app;
});

async function callTool(name, args = {}) {
  await connectedPromise;
  const res = await app.callServerTool({ name, arguments: args });
  if (res?.isError) {
    const errText = res?.content?.map((c) => c.text || '').join('\n') || 'Lỗi công cụ MCP';
    throw new Error(errText);
  }
  return extractPayload(res);
}

async function mcpApi(url, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const body = options.body ? JSON.parse(options.body) : {};
  const parsed = new URL(url, 'http://localhost');
  const p = parsed.pathname;

  if (p === '/api/state' && method === 'GET') {
    return callTool('hub_get_state', {});
  }
  if (p === '/api/ai/config' && method === 'GET') {
    return callTool('hub_ai_config', { action: 'get' });
  }
  if (p === '/api/ai/config' && method === 'POST') {
    return callTool('hub_ai_config', { action: 'set', ...body });
  }
  if (p === '/api/ai/test' && method === 'POST') {
    return callTool('hub_ai_test', body);
  }
  if (p === '/api/ai/chat' && method === 'POST') {
    return callTool('hub_ai_chat', body);
  }
  if (p === '/api/ai/sessions' && method === 'GET') {
    return callTool('hub_ai_sessions', { action: 'list' });
  }
  if (p.startsWith('/api/ai/sessions/') && method === 'DELETE') {
    const id = decodeURIComponent(p.replace('/api/ai/sessions/', ''));
    return callTool('hub_ai_sessions', { action: 'delete', id });
  }
  if (p === '/api/books' && method === 'GET') {
    return callTool('hub_search_books', {
      q: parsed.searchParams.get('q') || '',
      limit: Number(parsed.searchParams.get('limit') || 40),
    });
  }
  if (p === '/api/dedup-check' && method === 'POST') {
    return callTool('hub_dedup_check', body);
  }
  if (p === '/api/research' && method === 'POST') {
    return callTool('hub_live_research', body);
  }
  if (p === '/api/channels' && method === 'POST') {
    return callTool('hub_save_channel', body);
  }
  if (p.startsWith('/api/channels/') && method === 'PUT') {
    const id = decodeURIComponent(p.replace('/api/channels/', ''));
    return callTool('hub_save_channel', { ...body, id });
  }
  if (p === '/api/items' && method === 'POST') {
    return callTool('hub_save_item', body);
  }
  if (p.startsWith('/api/items/') && method === 'PUT') {
    const id = decodeURIComponent(p.replace('/api/items/', ''));
    return callTool('hub_save_item', { ...body, id });
  }
  if (p.startsWith('/api/items/') && method === 'DELETE') {
    const id = decodeURIComponent(p.replace('/api/items/', ''));
    return callTool('hub_delete_item', { id });
  }
  throw new Error(`Unsupported MCP route: ${method} ${p}`);
}

window.__mcpBridge = {
  ready: connectedPromise,
  api: mcpApi,
  getInitialData: () => initialToolData,
  onInitialData: (cb) => {
    onInitialDataCallback = cb;
    if (initialToolData) cb(initialToolData);
  },
  canSendMessage: () => Boolean(app.getHostCapabilities()?.message),
  sendToChat: async (text) => {
    await connectedPromise;
    await app.sendMessage({ role: 'user', content: [{ type: 'text', text }] });
  },
  openLink: async (url) => {
    await connectedPromise;
    if (app.getHostCapabilities()?.openLinks) {
      await app.openLink({ url });
    } else {
      window.open(url, '_blank');
    }
  },
};

// Intercept external <a target="_blank"> clicks to use app.openLink inside MCP iframe
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href]');
  if (!a) return;
  const href = a.getAttribute('href') || '';
  if (href.startsWith('http://') || href.startsWith('https://')) {
    e.preventDefault();
    window.__mcpBridge.openLink(href);
  }
});
