const STAGES = [
  { id: 'research', label: '🔍 1. Research' },
  { id: 'idea', label: '💡 2. Chốt Ý tưởng' },
  { id: 'hook', label: '🪝 3. 3 Hook (<3s)' },
  { id: 'script', label: '✍️ 4. Kịch bản' },
  { id: 'caption', label: '🏷️ 5. Chốt Caption' },
  { id: 'done', label: '✅ 6. Hoàn thành' },
];

let state = {
  channels: [],
  items: [],
  kpi: { today: '', perChannel: {} },
  serverInfo: { localhost: '', lanUrls: [], today: '' },
};

let currentView = 'dashboard'; // dashboard | ai-studio | research | all-pipeline | dedup | books | channel:<id>
let researchChannelId = 'chuyen-phia-sau';
let researchKeyword = '';
let researchData = null;
let aiConfig = { provider: 'gemini', hasKey: false, hasGeminiKey: false, hasOpenaiKey: false, maskedGeminiKey: '', maskedOpenaiKey: '', model: 'gemini-2.5-flash', openaiModel: 'gpt-4o-mini' };
let aiChannelId = '20-trang-sach';
let aiFormatId = '';
let aiMessages = [];
let aiSessionId = '';
let aiSessions = [];
let aiSending = false;
let aiShowKeyForm = false;
let currentChannelTab = 'kanban'; // kanban | dna | settings
let pipelineChannelFilter = 'all';
let activeItemId = null;

function esc(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => el.classList.add('hidden'), 2800);
}

async function copyText(text, successMsg = 'Đã sao chép vào clipboard!') {
  try {
    await navigator.clipboard.writeText(text);
    showToast(successMsg);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    showToast(successMsg);
  }
}

async function api(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Lỗi máy chủ');
  return data;
}

async function loadState() {
  state = await api('/api/state');
  try {
    aiConfig = await api('/api/ai/config');
  } catch {}
  try {
    const s = await api('/api/ai/sessions');
    if (s && Array.isArray(s.sessions)) aiSessions = s.sessions;
  } catch {}
  renderSidebar();
  renderMain();
}

function getChannel(id) {
  return state.channels.find((c) => c.id === id);
}

function renderSidebar() {
  const lan = state.serverInfo.lanUrls && state.serverInfo.lanUrls[0];
  document.getElementById('lanUrlText').textContent = lan ? lan.url : state.serverInfo.localhost;
  document.getElementById('todayBadge').textContent = `Hôm nay: ${state.kpi.today || state.serverInfo.today}`;
  document.getElementById('channelCount').textContent = state.channels.length;

  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.view === currentView);
  });

  const list = document.getElementById('channelNavList');
  list.innerHTML = state.channels
    .map((ch) => {
      const k = state.kpi.perChannel[ch.id] || { doneToday: 0, maxTarget: ch.dailyTargetMax || 2 };
      const isPending = ch.status === 'pending_format';
      const isActive = currentView === `channel:${ch.id}`;
      const badgeClass = isPending ? 'pending' : k.doneToday >= (ch.dailyTargetMin || 1) ? 'met' : '';
      const badgeText = isPending ? 'Chưa Format' : `${k.doneToday}/${k.maxTarget}`;
      return `
        <button class="channel-nav-item ${isActive ? 'active' : ''}" data-channel="${esc(ch.id)}">
          <div class="ch-nav-left">
            <span class="ch-dot" style="background:${esc(ch.color || '#3b82f6')}"></span>
            <div style="min-width:0">
              <div class="ch-nav-name">${esc(ch.name)}</div>
              <div class="ch-nav-handle">${esc(ch.handle)} · ${esc(ch.platform)}</div>
            </div>
          </div>
          <span class="ch-nav-badge ${badgeClass}">${badgeText}</span>
        </button>
      `;
    })
    .join('');

  list.querySelectorAll('.channel-nav-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentView = `channel:${btn.dataset.channel}`;
      currentChannelTab = 'kanban';
      renderSidebar();
      renderMain();
    });
  });
}

function renderMain() {
  const container = document.getElementById('mainContent');
  const titleEl = document.getElementById('pageTitle');

  if (currentView === 'dashboard') {
    titleEl.textContent = 'Tổng quan hệ thống sản xuất nội dung';
    renderDashboard(container);
  } else if (currentView === 'ai-studio') {
    titleEl.textContent = '🤖 AI Viết Kịch Bản Trực Tiếp (Ngay Trên Web App)';
    renderAIStudio(container);
  } else if (currentView === 'research') {
    titleEl.textContent = 'Trung tâm Research — Quét tin nóng & Săn sách trực tiếp';
    renderResearchCenter(container);
  } else if (currentView === 'all-pipeline') {
    titleEl.textContent = 'Tất cả luồng việc (Đa kênh)';
    renderAllPipeline(container);
  } else if (currentView === 'dedup') {
    titleEl.textContent = 'Radar kiểm tra trùng lặp chéo';
    renderDedupView(container);
  } else if (currentView === 'books') {
    titleEl.textContent = 'Kho sách tồn kho Alpha Books';
    renderBooksView(container);
  } else if (currentView.startsWith('channel:')) {
    const chId = currentView.replace('channel:', '');
    const ch = getChannel(chId);
    if (!ch) {
      currentView = 'dashboard';
      return renderMain();
    }
    titleEl.textContent = `${ch.name} (${ch.handle})`;
    renderChannelWorkspace(container, ch);
  }
}

/* ==================== DASHBOARD ==================== */
function renderDashboard(container) {
  const totalChannels = state.channels.length;
  const readyChannels = state.channels.filter((c) => c.status === 'ready').length;
  let totalDoneToday = 0;
  let totalInProgressToday = 0;
  let totalMinTarget = 0;
  let totalMaxTarget = 0;
  state.channels.forEach((ch) => {
    const k = state.kpi.perChannel[ch.id] || { doneToday: 0, inProgressToday: 0 };
    totalDoneToday += k.doneToday;
    totalInProgressToday += k.inProgressToday;
    totalMinTarget += ch.dailyTargetMin || 1;
    totalMaxTarget += ch.dailyTargetMax || 2;
  });

  const channelOptions = state.channels
    .map((c) => `<option value="${esc(c.id)}">${esc(c.name)} (${esc(c.commandPrefix)})</option>`)
    .join('');

  container.innerHTML = `
    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">Kênh đang quản lý</div>
        <div class="kpi-value">${totalChannels}</div>
        <div class="kpi-sub">${readyChannels} kênh sẵn sàng · ${totalChannels - readyChannels} kênh chờ Format</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Hoàn thành hôm nay (Chốt Caption)</div>
        <div class="kpi-value" style="color:${totalDoneToday >= totalMinTarget ? 'var(--success)' : 'var(--primary)'}">${totalDoneToday} / ${totalMinTarget}–${totalMaxTarget}</div>
        <div class="kpi-sub">Chỉ tiêu 1–2 video/ngày cho mỗi kênh</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Đang triển khai hôm nay</div>
        <div class="kpi-value" style="color:var(--warning)">${totalInProgressToday}</div>
        <div class="kpi-sub">Ý tưởng / Hook / Kịch bản chưa chốt Caption</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Tổng kho kịch bản đã lưu</div>
        <div class="kpi-value">${state.items.length}</div>
        <div class="kpi-sub">Tự động quét chống trùng chéo giữa mọi kênh</div>
      </div>
    </div>

    <div class="command-launcher">
      <h3>⚡ Thanh Lệnh Nhanh — Săn Research hoặc Chạy thẳng Kịch bản</h3>
      <p>Chưa có sách/nhân vật? Bấm <strong>🔍 Săn chủ đề (Research)</strong> để hệ thống quét tin nóng + tồn kho đề xuất 3–5 phương án trước. Đã có sách/chủ đề? Bấm <strong>🚀 Viết kịch bản</strong>.</p>
      <div class="cmd-row">
        <select id="dashCmdChannel">${channelOptions}</select>
        <select id="dashCmdFormat"></select>
        <input type="text" id="dashCmdBook" placeholder="Tên sách (để trống nếu muốn Research)..." />
        <input type="text" id="dashCmdTitle" placeholder="Chủ đề / Từ khóa rộng (hoặc để trống)..." />
        <button class="btn btn-research" id="dashCmdResearchBtn" title="Chưa có tên sách/nhân vật — chạy lệnh Research đề xuất 3–5 phương án trước">🔍 Research</button>
        <button class="btn btn-primary" id="dashCmdSubmitBtn">🚀 Viết kịch bản</button>
      </div>
      <div id="dashCmdDedup" class="dedup-live-box hidden" style="margin-top:10px"></div>
    </div>

    <div class="panel">
      <div class="panel-header">
        <div>
          <h2 class="panel-title">Tiến độ từng kênh hôm nay (${esc(state.kpi.today)})</h2>
          <p class="panel-sub">Bấm vào bất kỳ kênh nào để mở luồng sản xuất, xem DNA hoặc sửa Format trực tiếp</p>
        </div>
        <button class="btn btn-secondary btn-sm" id="dashAddChannelBtn">+ Thêm kênh mới</button>
      </div>
      <div class="channel-cards-grid">
        ${state.channels
          .map((ch) => {
            const k = state.kpi.perChannel[ch.id] || { doneToday: 0, inProgressToday: 0, totalItems: 0 };
            const pct = Math.min(100, Math.round((k.doneToday / Math.max(ch.dailyTargetMax || 2, 1)) * 100));
            const isPending = ch.status === 'pending_format';
            const ws = ch.weeklyStats;
            return `
              <div class="ch-card" data-open-channel="${esc(ch.id)}">
                <div class="ch-card-top">
                  <div>
                    <div class="ch-card-title">
                      <span class="ch-dot" style="background:${esc(ch.color)}"></span>
                      <span>${esc(ch.name)}</span>
                    </div>
                    <div class="ch-card-handle">${esc(ch.handle)} · ${esc(ch.platform)} · Lệnh: <code>${esc(ch.commandPrefix)}</code></div>
                  </div>
                  <span class="pill ${isPending ? 'pill-pending' : 'pill-ready'}">${isPending ? 'Chưa có Format' : 'Sẵn sàng'}</span>
                </div>
                <div>
                  <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px">
                    <span>Hôm nay: <strong>${k.doneToday} xong</strong> · ${k.inProgressToday} đang làm</span>
                    <span>KPI: ${ch.dailyTargetMin}–${ch.dailyTargetMax}/ngày</span>
                  </div>
                  <div class="progress-track">
                    <div class="progress-fill" style="width:${pct}%;background:${esc(ch.color)}"></div>
                  </div>
                </div>
                <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--text-muted)">
                  <span>Kho bài: <strong>${k.totalItems}</strong> · Format: <strong>${(ch.formats || []).length}</strong></span>
                  ${ws ? `<span>7d: <strong>${esc(ws.views7d)}</strong> view</span>` : `<span>Chưa kéo số liệu 7d</span>`}
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    </div>

    <div class="panel">
      <div class="panel-header">
        <div>
          <h2 class="panel-title">Báo cáo tổng quan số liệu TikTok gần nhất</h2>
          <p class="panel-sub">Đồng bộ từ BANG_TONG_HOP_KENH_TIKTOK.md (Kỳ 16/12 – 22/12/2026)</p>
        </div>
      </div>
      <div style="overflow-x:auto">
        <table class="data-table">
          <thead>
            <tr>
              <th>Kênh</th>
              <th>Follower</th>
              <th>View 7 ngày</th>
              <th>Follower mới</th>
              <th>Video mạnh nhất tuần</th>
              <th>Giờ vàng đăng bài</th>
            </tr>
          </thead>
          <tbody>
            ${state.channels
              .map((ch) => {
                const ws = ch.weeklyStats;
                return `
                  <tr>
                    <td><strong>${esc(ch.name)}</strong><br/><span style="color:var(--text-muted);font-size:11.5px">${esc(ch.handle)}</span></td>
                    <td>${ws ? esc(ws.followers) : '—'}</td>
                    <td><strong>${ws ? esc(ws.views7d) : '—'}</strong></td>
                    <td>${ws ? esc(ws.newFollowers7d) : '—'}</td>
                    <td>${ws ? esc(ws.topVideo) : '<span style="color:var(--text-muted)">Chưa kéo số liệu</span>'}</td>
                    <td>${ws ? esc(ws.peakHour) : '—'}</td>
                  </tr>
                `;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  // Bind channel cards
  container.querySelectorAll('[data-open-channel]').forEach((card) => {
    card.addEventListener('click', () => {
      currentView = `channel:${card.dataset.openChannel}`;
      currentChannelTab = 'kanban';
      renderSidebar();
      renderMain();
    });
  });

  document.getElementById('dashAddChannelBtn').addEventListener('click', openAddChannelModal);

  // Quick command launcher logic
  const chSelect = document.getElementById('dashCmdChannel');
  const fmtSelect = document.getElementById('dashCmdFormat');
  const bookInput = document.getElementById('dashCmdBook');
  const titleInput = document.getElementById('dashCmdTitle');
  const dedupBox = document.getElementById('dashCmdDedup');

  function syncFormats() {
    const ch = getChannel(chSelect.value);
    const fmts = (ch && ch.formats) || [];
    fmtSelect.innerHTML = fmts.length
      ? fmts.map((f) => `<option value="${esc(f.id)}">${esc(f.name)}</option>`).join('')
      : `<option value="">Mặc định (Chưa có Format)</option>`;
  }
  syncFormats();
  chSelect.addEventListener('change', () => {
    syncFormats();
    runQuickDedup();
  });

  let dedupTimer = null;
  function runQuickDedup() {
    clearTimeout(dedupTimer);
    dedupTimer = setTimeout(async () => {
      const book = bookInput.value.trim();
      const title = titleInput.value.trim();
      if (!book && title.length < 3) {
        dedupBox.classList.add('hidden');
        return;
      }
      const res = await api('/api/dedup-check', {
        method: 'POST',
        body: JSON.stringify({ channelId: chSelect.value, bookTitle: book, query: title }),
      });
      renderDedupAlert(dedupBox, res);
    }, 300);
  }
  bookInput.addEventListener('input', runQuickDedup);
  titleInput.addEventListener('input', runQuickDedup);

  async function submitDashCommand(mode) {
    const channelId = chSelect.value;
    const formatId = fmtSelect.value;
    const bookTitle = bookInput.value.trim();
    const isResearch = mode === 'research';
    const title = titleInput.value.trim() || bookTitle || (isResearch ? 'Research & Săn chủ đề mới' : 'Ý tưởng mới');
    const res = await api('/api/items', {
      method: 'POST',
      body: JSON.stringify({
        channelId,
        formatId,
        bookTitle,
        title,
        mode: isResearch ? 'research' : 'script',
        stage: isResearch ? 'research' : 'idea',
      }),
    });
    await copyText(
      res.item.generatedCommand,
      isResearch
        ? 'Đã tạo thẻ Research & copy sẵn lệnh săn chủ đề cho Antigravity!'
        : 'Đã tạo thẻ Kanban & copy sẵn lệnh viết kịch bản cho Antigravity!'
    );
    bookInput.value = '';
    titleInput.value = '';
    dedupBox.classList.add('hidden');
    await loadState();
    openItemDrawer(res.item.id);
  }

  document.getElementById('dashCmdResearchBtn').addEventListener('click', () => {
    researchChannelId = chSelect.value;
    researchKeyword = titleInput.value.trim() || bookInput.value.trim();
    researchData = null;
    currentView = 'research';
    renderSidebar();
    renderMain();
  });
  document.getElementById('dashCmdSubmitBtn').addEventListener('click', () => submitDashCommand('script'));
}

function renderDedupAlert(el, res) {
  el.classList.remove('hidden', 'dedup-clean', 'dedup-warning', 'dedup-danger');
  if (res.status === 'clean') {
    el.classList.add('dedup-clean');
    el.innerHTML = `✅ <strong>Sạch trùng lặp!</strong> Chưa có kịch bản nào khai thác chủ đề/góc diễn giải này.`;
    return;
  }
  const allMatches = [...(res.sameChannelMatches || []), ...(res.crossChannelMatches || [])];
  const angles = (res.suggestedAngles || []).map((a) => `<li>${esc(a)}</li>`).join('');
  if (res.status === 'danger') {
    el.classList.add('dedup-danger');
    const list = allMatches.map((m) => `<li><strong>[${esc(m.channelName)}]</strong> ${esc(m.title)} (${esc(m.date)}) — ${esc(m.reasons.join(', '))}</li>`).join('');
    el.innerHTML = `⚠️ <strong>Cảnh báo trùng KỊCH BẢN / GÓC DIỄN GIẢI đã triển khai:</strong><ul style="margin:4px 0 4px 18px">${list}</ul>${angles ? `<strong>Đề xuất đổi góc diễn giải mới:</strong><ul style="margin:4px 0 0 18px">${angles}</ul>` : ''}`;
    return;
  }
  el.classList.add('dedup-warning');
  const list = allMatches.map((m) => `<li><strong>[${esc(m.channelName)}]</strong> ${esc(m.title)} (${esc(m.date)})</li>`).join('');
  el.innerHTML = `📚 <strong>Cuốn sách này đã có ${allMatches.length} kịch bản — ĐƯỢC PHÉP làm tiếp cùng cuốn sách</strong>, chỉ cần tránh lặp lại các câu chuyện/góc diễn giải dưới đây:<ul style="margin:4px 0 4px 18px">${list}</ul>${angles ? `<strong>Gợi ý góc mới cho kênh hiện tại:</strong><ul style="margin:4px 0 0 18px">${angles}</ul>` : ''}`;
}

/* ==================== AI STUDIO CHAT ==================== */
function renderAIStudio(container) {
  const ch = getChannel(aiChannelId) || state.channels[0];
  if (ch) aiChannelId = ch.id;
  const fmts = (ch && ch.formats) || [];
  if (!fmts.some((f) => f.id === aiFormatId)) {
    aiFormatId = fmts[0] ? fmts[0].id : '';
  }

  const chOpts = state.channels
    .map((c) => `<option value="${esc(c.id)}" ${c.id === aiChannelId ? 'selected' : ''}>${esc(c.name)} (${esc(c.handle)})</option>`)
    .join('');
  const fmtOpts = fmts.length
    ? fmts.map((f) => `<option value="${esc(f.id)}" ${f.id === aiFormatId ? 'selected' : ''}>${esc(f.name)}</option>`).join('')
    : `<option value="">Mặc định</option>`;

  const showForm = !aiConfig.hasKey || aiShowKeyForm;
  const isOpenAI = aiConfig.provider === 'openai';

  container.innerHTML = `
    <div class="ai-studio-wrap">
      <div class="ai-key-bar">
        ${!showForm
          ? `<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px">
              <div style="display:flex;align-items:center;gap:8px;font-size:13px;flex-wrap:wrap">
                <span class="pill pill-ready">✅ Đang dùng: ${isOpenAI ? 'ChatGPT (OpenAI)' : 'Google Gemini'}</span>
                <span>Key: <code>${esc(isOpenAI ? aiConfig.maskedOpenaiKey : aiConfig.maskedGeminiKey)}</code></span>
                <span class="pill pill-info">🔗 Đồng bộ 2 chiều với Antigravity</span>
              </div>
              <button class="btn btn-secondary btn-sm" id="toggleAiKeyBtn">🔑 Đổi AI (Gemini / ChatGPT)</button>
            </div>`
          : `<div>
              <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;flex-wrap:wrap;gap:8px">
                <div>
                  <strong>🔑 Kết nối AI viết kịch bản trực tiếp trên Web App (Hỗ trợ cả ChatGPT & Gemini)</strong>
                  <div style="font-size:12px;color:var(--text-muted)">
                    Chọn <strong>ChatGPT</strong> (lấy key tại <a href="https://platform.openai.com/api-keys" target="_blank" style="color:var(--primary);font-weight:600">platform.openai.com ↗</a>) hoặc <strong>Google Gemini</strong> (lấy key miễn phí tại <a href="https://aistudio.google.com/apikey" target="_blank" style="color:var(--primary);font-weight:600">aistudio.google.com ↗</a>). Model đã đặt mặc định tối ưu sẵn.
                  </div>
                </div>
                ${aiConfig.hasKey ? `<button class="btn btn-secondary btn-sm" id="cancelAiKeyBtn">Đóng</button>` : ''}
              </div>
              <div style="display:grid;grid-template-columns:190px 1fr auto auto;gap:8px;align-items:center">
                <select id="aiProviderSel" style="padding:8px 10px;border:1px solid var(--border-strong);border-radius:8px;font-size:13px;font-weight:600">
                  <option value="gemini" ${!isOpenAI ? 'selected' : ''}>✨ Google Gemini (Mặc định)</option>
                  <option value="openai" ${isOpenAI ? 'selected' : ''}>💬 ChatGPT (OpenAI)</option>
                </select>
                <input type="password" id="aiKeyInput" placeholder="${isOpenAI ? 'Dán OpenAI API Key (bắt đầu bằng sk-...)' : 'Dán Gemini API Key (bắt đầu bằng AIza...)'}" style="padding:8px 11px;border:1px solid var(--border-strong);border-radius:8px;font-size:13px" />
                <button class="btn btn-secondary btn-sm" id="testAiKeyBtn">⚡ Kiểm tra</button>
                <button class="btn btn-primary btn-sm" id="saveAiKeyBtn">💾 Lưu Key</button>
              </div>
            </div>`}
      </div>

      <div class="ai-chat-layout">
        <aside class="ai-history-panel">
          <div class="ai-history-header">
            <span>🕘 Lịch sử chat (${aiSessions.length})</span>
            <button class="btn btn-secondary btn-sm" id="newAiSessionBtn" style="padding:3px 8px;font-size:11px">+ Mới</button>
          </div>
          <div class="ai-history-list" id="aiHistoryList">
            ${aiSessions.length === 0
              ? `<div style="font-size:12px;color:var(--text-muted);text-align:center;padding:24px 8px">Chưa có lịch sử chat.<br/>Mọi kịch bản bạn hỏi AI sẽ tự động lưu ở đây!</div>`
              : aiSessions
                  .map((s) => {
                    const sCh = getChannel(s.channelId);
                    const dt = (s.updatedAt || '').slice(5, 16).replace('T', ' ');
                    return `
                      <div class="ai-history-item ${s.id === aiSessionId ? 'active' : ''}" data-open-session="${esc(s.id)}">
                        <div class="ai-history-title">${esc(s.title || 'Cuộc trò chuyện')}</div>
                        <div class="ai-history-meta">
                          <span>${esc(sCh ? sCh.name : s.channelId)}</span>
                          <span>${esc(dt)}</span>
                        </div>
                        <button class="ai-history-del" data-del-session="${esc(s.id)}" title="Xóa lịch sử này">✕</button>
                      </div>
                    `;
                  })
                  .join('')}
          </div>
        </aside>

        <div class="ai-chat-card">
        <div class="ai-chat-toolbar">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <span style="font-weight:700;font-size:13px">Kênh đang viết:</span>
            <select id="aiChSel" style="padding:6px 10px;border:1px solid var(--border-strong);border-radius:8px;font-weight:600">${chOpts}</select>
            <select id="aiFmtSel" style="padding:6px 10px;border:1px solid var(--border-strong);border-radius:8px">${fmtOpts}</select>
          </div>
          <div style="display:flex;align-items:center;gap:8px">
            <span class="pill pill-info">Tự nạp DNA + Chống trùng + Kho 3.747 sách</span>
            <button class="btn btn-secondary btn-sm" id="clearAiChatBtn">🗑️ Cuộc chat mới</button>
          </div>
        </div>

        <div class="ai-chat-messages" id="aiChatMessages">
          ${aiMessages.length === 0
            ? `<div style="text-align:center;margin:auto;max-width:520px;color:var(--text-muted)">
                <div style="font-size:32px;margin-bottom:8px">🤖</div>
                <div style="font-weight:700;font-size:15px;color:var(--text);margin-bottom:6px">
                  AI Studio — Kênh ${esc(ch ? ch.name : '')}
                </div>
                <div style="font-size:13px;line-height:1.6">
                  Bạn không cần nghĩ tên sách hay mở Antigravity nữa! Chỉ cần bấm 1 nút gợi ý bên dưới hoặc gõ <strong>"thêm kịch bản"</strong> — AI tự chọn sách tồn kho chưa trùng, tự nghĩ câu chuyện đúng giọng kênh và viết trọn bộ 3 Hook + Kịch bản + Caption ngay tại đây.
                </div>
              </div>`
            : aiMessages
                .map(
                  (m, idx) => `
                <div class="ai-msg ${m.role}">
                  <div>${esc(m.content)}</div>
                  ${m.role === 'assistant'
                    ? `<div class="ai-msg-actions">
                        <button class="btn btn-secondary btn-sm btn-ai-copy" data-idx="${idx}">📋 Copy toàn bộ</button>
                        <button class="btn btn-primary btn-sm btn-ai-save-kanban" data-idx="${idx}" data-stage="script">💾 Lưu vào Kanban (Kịch bản)</button>
                        <button class="btn btn-success btn-sm btn-ai-save-kanban" data-idx="${idx}" data-stage="done">✅ Lưu & Chốt Hoàn thành (+1 KPI)</button>
                      </div>`
                    : ''}
                </div>
              `
                )
                .join('')}
          ${aiSending ? `<div class="ai-msg assistant" style="color:var(--text-muted)">⏳ AI đang chọn sách chưa trùng & viết kịch bản chuẩn DNA kênh ${esc(ch ? ch.name : '')}...</div>` : ''}
        </div>

        <div class="ai-quick-chips">
          <button class="ai-chip" data-prompt="Thêm kịch bản mới (tự chọn 1 cuốn sách tồn kho cao chưa trùng trên kênh này, tự chọn câu chuyện cuốn nhất, viết luôn 3 phương án Hook, kịch bản hoàn chỉnh và Caption/Hashtag)">✨ Thêm kịch bản (AI tự chọn sách & câu chuyện)</button>
          <button class="ai-chip" data-prompt="Đề xuất trước cho tôi 4 ý tưởng câu chuyện từ 1 cuốn sách Alpha Books tồn kho cao chưa làm trên kênh này (chưa viết full)">💡 Đề xuất 4 ý tưởng sách mới</button>
          <button class="ai-chip" data-prompt="Viết lại 3 phương án Hook mở đầu (<3 giây) gắt hơn, tò mò hơn cho kịch bản trên">🪝 Đổi 3 Hook gắt hơn</button>
          <button class="ai-chip" data-prompt="Chốt kịch bản này, viết cho tôi 3 phương án Caption hay nhất và bộ Hashtag chuẩn kênh">🏷️ Chốt Caption & Hashtag</button>
        </div>

        <div class="ai-input-bar">
          <textarea id="aiPromptInput" rows="2" placeholder="Nhập lệnh ngay tại đây (VD: 'thêm kịch bản', 'viết về cuốn Tư duy nhanh và chậm', 'sửa đoạn 2 ngắn lại')... Nhấn Enter để gửi"></textarea>
          <button class="btn btn-primary" id="aiSendBtn" ${aiSending ? 'disabled' : ''}>${aiSending ? 'Đang viết...' : '🚀 Gửi'}</button>
        </div>
        </div>
      </div>
    </div>
  `;

  // Scroll chat to bottom
  const msgBox = document.getElementById('aiChatMessages');
  msgBox.scrollTop = msgBox.scrollHeight;

  // API Key handlers
  const toggleBtn = document.getElementById('toggleAiKeyBtn');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      aiShowKeyForm = true;
      renderMain();
    });
  }
  const cancelBtn = document.getElementById('cancelAiKeyBtn');
  if (cancelBtn) {
    cancelBtn.addEventListener('click', () => {
      aiShowKeyForm = false;
      renderMain();
    });
  }
  const provSel = document.getElementById('aiProviderSel');
  if (provSel) {
    provSel.addEventListener('change', () => {
      const inp = document.getElementById('aiKeyInput');
      if (inp) {
        inp.placeholder = provSel.value === 'openai'
          ? 'Dán OpenAI API Key (bắt đầu bằng sk-...)'
          : 'Dán Gemini API Key (bắt đầu bằng AIza...)';
      }
    });
  }
  const saveKeyBtn = document.getElementById('saveAiKeyBtn');
  if (saveKeyBtn) {
    saveKeyBtn.addEventListener('click', async () => {
      const provider = document.getElementById('aiProviderSel').value;
      const keyVal = document.getElementById('aiKeyInput').value.trim();
      const hasExisting = provider === 'openai' ? aiConfig.hasOpenaiKey : aiConfig.hasGeminiKey;
      if (!keyVal && !hasExisting) {
        return showToast(provider === 'openai' ? 'Vui lòng dán OpenAI (ChatGPT) API Key!' : 'Vui lòng dán Gemini API Key!');
      }
      const payload = { provider };
      if (keyVal) {
        if (provider === 'openai') payload.openaiKey = keyVal;
        else payload.apiKey = keyVal;
      }
      aiConfig = await api('/api/ai/config', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      aiShowKeyForm = false;
      showToast(`Đã lưu kết nối ${provider === 'openai' ? 'ChatGPT (OpenAI)' : 'Google Gemini'} thành công!`);
      renderMain();
    });
  }
  const testKeyBtn = document.getElementById('testAiKeyBtn');
  if (testKeyBtn) {
    testKeyBtn.addEventListener('click', async () => {
      const provider = document.getElementById('aiProviderSel').value;
      const keyVal = document.getElementById('aiKeyInput').value.trim();
      try {
        showToast(`Đang kiểm tra kết nối ${provider === 'openai' ? 'ChatGPT' : 'Gemini'}...`);
        const payload = { provider };
        if (keyVal) {
          if (provider === 'openai') payload.openaiKey = keyVal;
          else payload.apiKey = keyVal;
        }
        const r = await api('/api/ai/test', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast(`✅ Kết nối thành công! (${r.reply.slice(0, 50)})`);
      } catch (e) {
        showToast(`❌ Lỗi kết nối: ${e.message}`);
      }
    });
  }

  // Channel & format switch + history panel bindings
  document.getElementById('aiChSel').addEventListener('change', (e) => {
    aiChannelId = e.target.value;
    aiFormatId = '';
    aiMessages = [];
    aiSessionId = '';
    renderMain();
  });
  document.getElementById('aiFmtSel').addEventListener('change', (e) => {
    aiFormatId = e.target.value;
  });
  const startFreshChat = () => {
    aiMessages = [];
    aiSessionId = '';
    renderMain();
  };
  document.getElementById('clearAiChatBtn').addEventListener('click', startFreshChat);
  document.getElementById('newAiSessionBtn').addEventListener('click', startFreshChat);

  container.querySelectorAll('[data-open-session]').forEach((el) => {
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-del-session]')) return;
      const sess = aiSessions.find((s) => s.id === el.dataset.openSession);
      if (!sess) return;
      aiSessionId = sess.id;
      if (sess.channelId) aiChannelId = sess.channelId;
      if (sess.formatId) aiFormatId = sess.formatId;
      aiMessages = Array.isArray(sess.messages) ? [...sess.messages] : [];
      renderMain();
    });
  });

  container.querySelectorAll('[data-del-session]').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const id = btn.dataset.delSession;
      const r = await api(`/api/ai/sessions/${encodeURIComponent(id)}`, { method: 'DELETE' });
      aiSessions = r.sessions || aiSessions.filter((s) => s.id !== id);
      if (aiSessionId === id) {
        aiSessionId = '';
        aiMessages = [];
      }
      showToast('Đã xóa cuộc trò chuyện khỏi lịch sử');
      renderMain();
    });
  });

  async function sendAIMessage(text) {
    const prompt = (text || '').trim();
    if (!prompt || aiSending) return;
    if (!aiConfig.hasKey) {
      showToast('Hãy dán Gemini API Key ở ô phía trên trước nhé!');
      aiShowKeyForm = true;
      renderMain();
      return;
    }
    aiMessages.push({ role: 'user', content: prompt });
    aiSending = true;
    renderMain();
    try {
      const res = await api('/api/ai/chat', {
        method: 'POST',
        body: JSON.stringify({
          sessionId: aiSessionId,
          channelId: aiChannelId,
          formatId: aiFormatId,
          messages: aiMessages,
        }),
      });
      aiMessages.push({ role: 'assistant', content: res.reply });
      if (res.sessionId) aiSessionId = res.sessionId;
      if (res.session) {
        aiSessions = [res.session, ...aiSessions.filter((s) => s.id !== res.session.id)];
      }
    } catch (err) {
      aiMessages.push({ role: 'assistant', content: `❌ Lỗi gọi AI: ${err.message}` });
    } finally {
      aiSending = false;
      renderMain();
    }
  }

  const input = document.getElementById('aiPromptInput');
  document.getElementById('aiSendBtn').addEventListener('click', () => sendAIMessage(input.value));
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendAIMessage(input.value);
    }
  });

  container.querySelectorAll('.ai-chip').forEach((chip) => {
    chip.addEventListener('click', () => sendAIMessage(chip.dataset.prompt));
  });

  container.querySelectorAll('.btn-ai-copy').forEach((btn) => {
    btn.addEventListener('click', () => {
      const msg = aiMessages[Number(btn.dataset.idx)];
      if (msg) copyText(msg.content, 'Đã copy toàn bộ nội dung AI vừa viết!');
    });
  });

  container.querySelectorAll('.btn-ai-save-kanban').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const msg = aiMessages[Number(btn.dataset.idx)];
      if (!msg) return;
      const stage = btn.dataset.stage || 'script';
      const firstLine = msg.content.split('\n').map((l) => l.replace(/^[#*\-\s]+/, '').trim()).find((l) => l.length > 5) || `Kịch bản ${ch ? ch.name : ''}`;
      const res = await api('/api/items', {
        method: 'POST',
        body: JSON.stringify({
          channelId: aiChannelId,
          formatId: aiFormatId,
          title: firstLine.slice(0, 110),
          script: msg.content,
          stage,
          mode: 'script',
        }),
      });
      showToast(stage === 'done' ? '✅ Đã lưu vào Kanban & cộng +1 KPI hôm nay!' : '💾 Đã lưu kịch bản vào bảng Kanban!');
      await loadState();
      openItemDrawer(res.item.id);
    });
  });
}

/* ==================== LIVE RESEARCH CENTER ==================== */
function renderResearchCenter(container) {
  const chOpts = state.channels
    .map((c) => `<option value="${esc(c.id)}" ${c.id === researchChannelId ? 'selected' : ''}>${esc(c.name)} (${esc(c.handle)})</option>`)
    .join('');

  container.innerHTML = `
    <div class="command-launcher" style="background:linear-gradient(135deg,#A4C3A2 0%,#D7F9FA 100%);border-color:#8EB28D">
      <h3>🔎 Trung tâm Research Trực Tiếp Ngay Trên Web (Quét tin nóng + Săn ngược sách tồn kho)</h3>
      <p>Chọn kênh và bấm <strong>Quét ngay</strong> — Web App tự kéo tin thời sự mới nhất từ báo mạng/Google News và tự ghép sẵn sách Alpha Books còn tồn kho cao, không cần nhập tên sách trước!</p>
      <div class="cmd-row" style="grid-template-columns:230px 1fr auto auto">
        <select id="resChannelSel">${chOpts}</select>
        <input type="text" id="resKeywordInput" value="${esc(researchKeyword)}" placeholder="Để trống để quét tin nóng mặc định theo gu kênh, hoặc gõ từ khóa (VD: AI, Warren Buffett, lương, nợ)..." />
        <button class="btn btn-research" id="runLiveResearchBtn">🔍 Quét ngay trên Web</button>
        <button class="btn btn-secondary" id="copyAiResearchCmdBtn">📋 Tạo lệnh Research sâu (AI)</button>
      </div>
    </div>

    <div id="researchResultsArea">
      <div class="panel" style="text-align:center;padding:32px;color:var(--text-muted)">
        Đang quét tin nóng & đối chiếu kho sách Alpha Books...
      </div>
    </div>
  `;

  const chSel = document.getElementById('resChannelSel');
  const kwInput = document.getElementById('resKeywordInput');
  const area = document.getElementById('researchResultsArea');

  async function executeScan() {
    researchChannelId = chSel.value;
    researchKeyword = kwInput.value.trim();
    area.innerHTML = `<div class="panel" style="text-align:center;padding:32px;color:var(--text-muted)">⏳ Đang quét báo mạng, Google News & lọc sách tồn kho chưa trùng...</div>`;
    try {
      researchData = await api('/api/research', {
        method: 'POST',
        body: JSON.stringify({ channelId: researchChannelId, keyword: researchKeyword }),
      });
      renderResearchResults(area, researchData);
    } catch (err) {
      area.innerHTML = `<div class="panel" style="color:var(--danger)">Không quét được tin tức: ${esc(err.message)}</div>`;
    }
  }

  document.getElementById('runLiveResearchBtn').addEventListener('click', executeScan);
  kwInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') executeScan();
  });

  document.getElementById('copyAiResearchCmdBtn').addEventListener('click', async () => {
    const ch = getChannel(chSel.value);
    const fmtId = (ch && ch.formats && ch.formats[0] && ch.formats[0].id) || '';
    const kw = kwInput.value.trim();
    const res = await api('/api/items', {
      method: 'POST',
      body: JSON.stringify({
        channelId: chSel.value,
        formatId: fmtId,
        title: kw ? `Research: ${kw}` : `Research & Săn chủ đề — ${ch ? ch.name : ''}`,
        mode: 'research',
        stage: 'research',
      }),
    });
    await copyText(res.item.generatedCommand, 'Đã tạo thẻ Research & copy sẵn lệnh cho Antigravity!');
    await loadState();
    openItemDrawer(res.item.id);
  });

  if (researchData && researchData.channelId === researchChannelId && researchData.keyword === researchKeyword) {
    renderResearchResults(area, researchData);
  } else {
    executeScan();
  }
}

function renderResearchResults(area, data) {
  const ch = getChannel(data.channelId);
  area.innerHTML = `
    <div class="panel">
      <div class="panel-header">
        <div>
          <h3 class="panel-title">🔥 Chiều xuôi: Tin nóng & Sự kiện mới nhất (${data.news.length} tin) — tự ghép sách Alpha Books</h3>
          <p class="panel-sub">Đang lọc theo gu kênh <strong>${esc(ch ? ch.name : data.channelId)}</strong> · Bấm "➕ Đưa vào luồng" ở bất kỳ tin nào bạn thấy cuốn!</p>
        </div>
      </div>
      ${data.news.length === 0
        ? `<p style="color:var(--text-muted)">Không tìm thấy tin mới khớp từ khóa. Thử đổi từ khóa khác hoặc dùng Chiều ngược bên dưới.</p>`
        : `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(360px,1fr));gap:12px">
            ${data.news
              .map(
                (n, idx) => `
              <div class="format-edit-card" style="margin:0;display:flex;flex-direction:column;justify-content:space-between;gap:8px;background:#fff">
                <div>
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:11.5px;color:var(--text-muted);margin-bottom:4px;flex-wrap:wrap">
                    <span class="pill pill-info">${esc(n.source)}</span>
                    <span>${n.pubDate ? `🕒 ${new Date(n.pubDate).toLocaleDateString('vi-VN')}` : ''} · <a href="${esc(n.link)}" target="_blank" style="color:var(--primary);text-decoration:none">Đọc bài gốc ↗</a></span>
                  </div>
                  <div style="font-weight:700;font-size:13.5px;color:var(--text);margin-bottom:6px">${esc(n.title)}</div>
                  ${n.matchedBooks && n.matchedBooks.length
                    ? `<div style="font-size:12px;background:#f8fafc;border:1px solid var(--border);border-radius:8px;padding:7px 9px">
                        <div style="font-weight:600;color:#334155;margin-bottom:3px">📚 Sách Alpha Books ghép tự động:</div>
                        ${n.matchedBooks
                          .map(
                            (b) => `<div style="margin-bottom:2px">• <strong>${esc(b.title)}</strong> <span style="color:var(--success)">(Tồn: ${b.stock})</span></div>`
                          )
                          .join('')}
                      </div>`
                    : ''}
                </div>
                <div style="display:flex;justify-content:flex-end;gap:6px;padding-top:4px">
                  <button class="btn btn-primary btn-sm btn-pick-news" data-news-idx="${idx}">➕ Đưa vào luồng & Sinh lệnh</button>
                </div>
              </div>
            `
              )
              .join('')}
          </div>`}
    </div>

    <div class="panel">
      <div class="panel-header">
        <div>
          <h3 class="panel-title">📚 Chiều ngược: Sách tồn kho cao CHƯA LÀM trên kênh ${esc(ch ? ch.name : '')} (${data.reverseBooks.length} cuốn)</h3>
          <p class="panel-sub">Đã tự động loại trừ các cuốn sách đã nằm trong lịch sử kênh này để chống trùng lặp</p>
        </div>
      </div>
      <div style="overflow-x:auto">
        <table class="data-table">
          <thead>
            <tr><th>Tên sách</th><th>Nhóm</th><th>Tồn kho</th><th>Giá</th><th>Thao tác</th></tr>
          </thead>
          <tbody>
            ${data.reverseBooks
              .map(
                (b, idx) => `
              <tr>
                <td>
                  <strong>${esc(b.title)}</strong>
                  ${b.link ? `<br/><a href="${esc(b.link)}" target="_blank" style="font-size:11.5px;color:var(--primary)">shop.alphabooks.vn ↗</a>` : ''}
                </td>
                <td>${esc(b.group)}</td>
                <td><strong>${b.stock}</strong></td>
                <td>${b.price ? `${b.price.toLocaleString('vi-VN')}đ` : '—'}</td>
                <td><button class="btn btn-secondary btn-sm btn-pick-rev-book" data-book-idx="${idx}">➕ Chọn làm kịch bản</button></td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  area.querySelectorAll('.btn-pick-news').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const n = data.news[Number(btn.dataset.newsIdx)];
      const topBook = (n.matchedBooks && n.matchedBooks[0]) || null;
      const fmtId = (ch && ch.formats && ch.formats[0] && ch.formats[0].id) || '';
      const res = await api('/api/items', {
        method: 'POST',
        body: JSON.stringify({
          channelId: data.channelId,
          formatId: fmtId,
          title: n.title,
          bookTitle: topBook ? topBook.title : '',
          bookLink: topBook ? topBook.link : '',
          researchNotes: `Nguồn tin: ${n.source}\nLink bài gốc: ${n.link}\nSách gợi ý: ${topBook ? `${topBook.title} (Tồn: ${topBook.stock})` : 'Chưa ghép'}`,
          mode: 'script',
          stage: 'idea',
        }),
      });
      await copyText(res.item.generatedCommand, 'Đã đưa tin nóng + sách vào luồng & copy sẵn lệnh Antigravity!');
      await loadState();
      openItemDrawer(res.item.id);
    });
  });

  area.querySelectorAll('.btn-pick-rev-book').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const b = data.reverseBooks[Number(btn.dataset.bookIdx)];
      const fmtId = (ch && ch.formats && ch.formats[0] && ch.formats[0].id) || '';
      const res = await api('/api/items', {
        method: 'POST',
        body: JSON.stringify({
          channelId: data.channelId,
          formatId: fmtId,
          title: `Săn câu chuyện từ sách: ${b.title}`,
          bookTitle: b.title,
          bookLink: b.link || '',
          researchNotes: `Chọn theo Chiều ngược (Sách tồn kho cao chưa làm trên kênh)\nTồn kho: ${b.stock} | Giá: ${b.price}đ\nLink: ${b.link || '—'}`,
          mode: 'research',
          stage: 'research',
        }),
      });
      await copyText(res.item.generatedCommand, 'Đã tạo thẻ Research từ sách tồn kho & copy sẵn lệnh!');
      await loadState();
      openItemDrawer(res.item.id);
    });
  });
}

/* ==================== ALL PIPELINE ==================== */
function renderAllPipeline(container) {
  const pills = [
    `<button class="filter-pill ${pipelineChannelFilter === 'all' ? 'active' : ''}" data-filter="all">Tất cả kênh (${state.items.length})</button>`,
    ...state.channels.map((c) => {
      const count = state.items.filter((i) => i.channelId === c.id).length;
      return `<button class="filter-pill ${pipelineChannelFilter === c.id ? 'active' : ''}" data-filter="${esc(c.id)}">${esc(c.name)} (${count})</button>`;
    }),
  ].join('');

  const filteredItems = pipelineChannelFilter === 'all'
    ? state.items
    : state.items.filter((i) => i.channelId === pipelineChannelFilter);

  container.innerHTML = `
    <div class="filter-pills">${pills}</div>
    ${renderKanbanHTML(filteredItems, true)}
  `;

  container.querySelectorAll('.filter-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      pipelineChannelFilter = btn.dataset.filter;
      renderMain();
    });
  });
  bindKanbanEvents(container);
}

/* ==================== CHANNEL WORKSPACE ==================== */
function renderChannelWorkspace(container, ch) {
  const chItems = state.items.filter((i) => i.channelId === ch.id);
  const k = state.kpi.perChannel[ch.id] || { doneToday: 0, inProgressToday: 0 };

  container.innerHTML = `
    <div class="panel" style="margin-bottom:16px;border-left:5px solid ${esc(ch.color)}">
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px">
        <div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <h2 style="margin:0;font-size:17px">${esc(ch.name)}</h2>
            <span class="pill ${ch.status === 'ready' ? 'pill-ready' : 'pill-pending'}">${ch.status === 'ready' ? 'Sẵn sàng sản xuất' : 'Chưa thiết lập Format'}</span>
            <span class="pill pill-info">Lệnh nhanh: ${esc(ch.commandPrefix)}</span>
            <span class="pill" style="background:#f1f5f9;color:#334155">${esc(ch.platform)} · ${esc(ch.handle)}</span>
          </div>
          <p class="panel-sub" style="margin-top:6px">${esc(ch.dna?.positioning || 'Kênh chưa thiết lập định vị — bấm sang tab "Cài đặt Kênh & Format" để bổ sung ngay.')}</p>
        </div>
        <div style="display:flex;gap:8px;align-items:center">
          <div style="text-align:right;margin-right:8px">
            <div style="font-size:11.5px;color:var(--text-muted)">Tiến độ hôm nay</div>
            <div style="font-size:16px;font-weight:800">${k.doneToday} / ${ch.dailyTargetMin}–${ch.dailyTargetMax} video</div>
          </div>
          ${ch.status === 'pending_format'
            ? `<button class="btn btn-primary" id="setupFormatNowBtn">+ Thiết lập Format ngay</button>`
            : `<button class="btn btn-research" id="researchForChannelBtn">🔍 Research</button>
               <button class="btn btn-secondary" id="createForChannelBtn">+ Thêm thẻ kế hoạch</button>
               <button class="btn btn-primary" id="aiWriteForChannelBtn">🤖 Viết bằng AI</button>`}
        </div>
      </div>
    </div>

    <div class="tabs">
      <button class="tab-btn ${currentChannelTab === 'kanban' ? 'active' : ''}" data-tab="kanban">🗂️ Luồng sản xuất (${chItems.length})</button>
      <button class="tab-btn ${currentChannelTab === 'dna' ? 'active' : ''}" data-tab="dna">🧬 Quy trình & DNA kênh</button>
      <button class="tab-btn ${currentChannelTab === 'settings' ? 'active' : ''}" data-tab="settings">⚙️ Cài đặt Kênh & Format</button>
    </div>

    <div id="channelTabBody"></div>
  `;

  container.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentChannelTab = btn.dataset.tab;
      renderMain();
    });
  });

  const setupBtn = document.getElementById('setupFormatNowBtn');
  if (setupBtn) {
    setupBtn.addEventListener('click', () => {
      currentChannelTab = 'settings';
      renderMain();
    });
  }

  const researchBtn = document.getElementById('researchForChannelBtn');
  if (researchBtn) {
    researchBtn.addEventListener('click', () => {
      researchChannelId = ch.id;
      researchKeyword = '';
      researchData = null;
      currentView = 'research';
      renderSidebar();
      renderMain();
    });
  }

  const aiWriteBtn = document.getElementById('aiWriteForChannelBtn');
  if (aiWriteBtn) {
    aiWriteBtn.addEventListener('click', () => {
      aiChannelId = ch.id;
      aiFormatId = (ch.formats && ch.formats[0] && ch.formats[0].id) || '';
      aiMessages = [];
      currentView = 'ai-studio';
      renderSidebar();
      renderMain();
    });
  }

  const createBtn = document.getElementById('createForChannelBtn');
  if (createBtn) {
    createBtn.addEventListener('click', () => openCreateModal(ch.id));
  }

  const body = document.getElementById('channelTabBody');
  if (currentChannelTab === 'kanban') {
    body.innerHTML = renderKanbanHTML(chItems, false);
    bindKanbanEvents(body);
  } else if (currentChannelTab === 'dna') {
    renderChannelDNA(body, ch);
  } else if (currentChannelTab === 'settings') {
    renderChannelSettings(body, ch);
  }
}

function renderKanbanHTML(items, showChannelBadge) {
  return `
    <div class="kanban-board">
      ${STAGES.map((st) => {
        const colItems = items.filter((i) => i.stage === st.id);
        return `
          <div class="kanban-col" data-stage="${st.id}">
            <div class="kanban-col-header">
              <span>${st.label}</span>
              <span class="kanban-count">${colItems.length}</span>
            </div>
            ${colItems.length === 0
              ? `<div style="font-size:12px;color:#94a3b8;text-align:center;padding:24px 8px">Chưa có bài ở bước này</div>`
              : colItems
                  .map((it) => {
                    const ch = getChannel(it.channelId);
                    return `
                      <div class="k-card" data-item-id="${esc(it.id)}">
                        <div class="k-card-top">
                          ${showChannelBadge && ch
                            ? `<span class="k-ch-tag" style="background:${esc(ch.color)}">${esc(ch.name)}</span>`
                            : `<span style="font-size:11px;color:var(--primary);font-weight:600">${esc(it.formatName || 'Mặc định')}</span>`}
                          <span style="font-size:11px;color:var(--text-muted)">${esc(it.date || '')}</span>
                        </div>
                        <div class="k-card-title">${esc(it.title)}</div>
                        ${it.bookTitle ? `<div class="k-card-book">📖 ${esc(it.bookTitle)}</div>` : ''}
                        <div class="k-card-footer">
                          <span>${it.script ? `${countWords(it.script)} từ` : 'Chưa có lời thoại'}</span>
                          <span>${(it.captions && it.captions.length) ? `🏷️ ${it.captions.length} caption` : 'Mở chi tiết →'}</span>
                        </div>
                      </div>
                    `;
                  })
                  .join('')}
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function bindKanbanEvents(root) {
  root.querySelectorAll('.k-card').forEach((card) => {
    card.addEventListener('click', () => openItemDrawer(card.dataset.itemId));
  });
}

function renderChannelDNA(container, ch) {
  const formats = ch.formats || [];
  container.innerHTML = `
    <div class="panel">
      <h3 class="panel-title" style="margin-bottom:10px">Luồng quy trình chuẩn của kênh ${esc(ch.name)}</h3>
      <div class="flow-diagram">
        <div class="flow-step"><div class="flow-step-num">BƯỚC 1</div><div class="flow-step-title">🔍 Research & Săn chủ đề</div><div class="flow-step-desc">Quét tin nóng, tra tồn kho sách, nghiên cứu bản gốc & đề xuất 3–5 phương án</div></div>
        <div class="flow-step"><div class="flow-step-num">BƯỚC 2</div><div class="flow-step-title">💡 Chốt Ý tưởng & Chống trùng</div><div class="flow-step-desc">Chọn phương án duyệt & kiểm tra trùng chéo giữa tất cả các kênh</div></div>
        <div class="flow-step"><div class="flow-step-num">BƯỚC 3</div><div class="flow-step-title">🪝 Sinh 3 Hook (&lt;3 giây)</div><div class="flow-step-desc">Áp dụng Kho Hook 3 nguồn, chọn 1 câu mạnh nhất</div></div>
        <div class="flow-step"><div class="flow-step-num">BƯỚC 4</div><div class="flow-step-title">✍️ Viết Kịch bản chuẩn DNA</div><div class="flow-step-desc">Chỉ nạp quy tắc riêng kênh ${esc(ch.name)}, không lai giọng</div></div>
        <div class="flow-step"><div class="flow-step-num">BƯỚC 5</div><div class="flow-step-title">🏷️ Rà soát & Chốt Caption</div><div class="flow-step-desc">Kiểm lỗi TTS/độ dài, tạo Caption + Hashtag</div></div>
        <div class="flow-step"><div class="flow-step-num">BƯỚC 6</div><div class="flow-step-title">✅ Hoàn thành (+1 KPI)</div><div class="flow-step-desc">Tự cộng KPI ngày & lưu kho chống trùng</div></div>
      </div>
    </div>

    <div class="form-grid-2">
      <div class="panel">
        <h3 class="panel-title" style="margin-bottom:10px">🧬 DNA & Giọng văn kênh</h3>
        <p><strong>Định vị:</strong> ${esc(ch.dna?.positioning || '—')}</p>
        <p><strong>Giọng văn (Tone):</strong> ${esc(ch.dna?.tone || '—')}</p>
        <p><strong>Tệp người xem:</strong> ${esc(ch.dna?.audience || '—')}</p>
        <p><strong>Cách dẫn sang sách:</strong> ${esc(ch.dna?.bookTransition || '—')}</p>
      </div>
      <div class="panel">
        <h3 class="panel-title" style="margin-bottom:10px">✅ Quy tắc vàng & ⛔ Quy tắc cấm</h3>
        <div style="margin-bottom:10px">
          <strong style="color:var(--success)">Bắt buộc làm:</strong>
          <ul style="margin:4px 0 0 18px">
            ${(ch.dna?.goldenRules || []).length
              ? ch.dna.goldenRules.map((r) => `<li>${esc(r)}</li>`).join('')
              : '<li>Chưa thiết lập</li>'}
          </ul>
        </div>
        <div>
          <strong style="color:var(--danger)">Tuyệt đối cấm:</strong>
          <ul style="margin:4px 0 0 18px">
            ${(ch.dna?.forbiddenRules || []).length
              ? ch.dna.forbiddenRules.map((r) => `<li>${esc(r)}</li>`).join('')
              : '<li>Chưa thiết lập</li>'}
          </ul>
        </div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-header">
        <h3 class="panel-title">📋 Các Format đang có của kênh (${formats.length})</h3>
        <button class="btn btn-secondary btn-sm" id="gotoEditFormatsBtn">✏️ Sửa / Thêm Format</button>
      </div>
      ${formats.length === 0
        ? `<p style="color:var(--text-muted)">Kênh này chưa có Format nào. Bấm "Sửa / Thêm Format" để thiết lập ngay trên Web App.</p>`
        : formats
            .map(
              (f) => `
            <div class="format-edit-card">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
                <strong>${esc(f.name)}</strong>
                <span class="pill pill-info">Lệnh: ${esc(f.command)} · Độ dài: ${esc(f.lengthSpec || 'Linh hoạt')}</span>
              </div>
              <div style="font-size:13px;color:#334155;margin-bottom:4px"><strong>Cấu trúc:</strong> ${esc(f.structure || '—')}</div>
              <div style="font-size:12.5px;color:var(--text-muted)"><strong>Đầu ra:</strong> ${esc(f.outputSpec || '—')}</div>
            </div>
          `
            )
            .join('')}
    </div>
  `;

  document.getElementById('gotoEditFormatsBtn').addEventListener('click', () => {
    currentChannelTab = 'settings';
    renderMain();
  });
}

function renderChannelSettings(container, ch) {
  let workingFormats = JSON.parse(JSON.stringify(ch.formats || []));

  function renderForm() {
    container.innerHTML = `
      <div class="panel">
        <div class="panel-header">
          <div>
            <h3 class="panel-title">⚙️ Chỉnh sửa trực tiếp Kênh & Format (Lưu ngay không cần sửa file ngoài)</h3>
            <p class="panel-sub">Mọi thay đổi được lưu vào hub-db.json và áp dụng ngay cho các kịch bản tiếp theo</p>
          </div>
          <button class="btn btn-primary" id="saveChannelSettingsBtn">💾 Lưu cấu hình kênh</button>
        </div>

        <div class="form-grid-3">
          <div class="form-group"><label>Tên kênh</label><input id="setChName" value="${esc(ch.name)}" /></div>
          <div class="form-group"><label>Handle</label><input id="setChHandle" value="${esc(ch.handle)}" /></div>
          <div class="form-group"><label>Lệnh tắt nhanh</label><input id="setChCmd" value="${esc(ch.commandPrefix)}" /></div>
        </div>
        <div class="form-grid-3">
          <div class="form-group">
            <label>Nền tảng</label>
            <select id="setChPlatform">
              <option value="TikTok" ${ch.platform === 'TikTok' ? 'selected' : ''}>TikTok</option>
              <option value="Facebook" ${ch.platform === 'Facebook' ? 'selected' : ''}>Facebook</option>
              <option value="YouTube Shorts" ${ch.platform === 'YouTube Shorts' ? 'selected' : ''}>YouTube Shorts</option>
            </select>
          </div>
          <div class="form-group">
            <label>Trạng thái</label>
            <select id="setChStatus">
              <option value="ready" ${ch.status === 'ready' ? 'selected' : ''}>Sẵn sàng sản xuất</option>
              <option value="pending_format" ${ch.status === 'pending_format' ? 'selected' : ''}>Chưa thiết lập Format</option>
            </select>
          </div>
          <div class="form-group"><label>KPI ngày (Min – Max)</label>
            <div style="display:flex;gap:8px">
              <input type="number" id="setChMin" value="${ch.dailyTargetMin || 1}" min="0" />
              <input type="number" id="setChMax" value="${ch.dailyTargetMax || 2}" min="1" />
            </div>
          </div>
        </div>

        <div class="form-group"><label>Định vị kênh</label><input id="setDnaPos" value="${esc(ch.dna?.positioning || '')}" /></div>
        <div class="form-grid-2">
          <div class="form-group"><label>Giọng văn (Tone & Voice)</label><textarea id="setDnaTone" rows="2">${esc(ch.dna?.tone || '')}</textarea></div>
          <div class="form-group"><label>Tệp người xem mục tiêu</label><textarea id="setDnaAud" rows="2">${esc(ch.dna?.audience || '')}</textarea></div>
        </div>
        <div class="form-group"><label>Quy tắc dẫn sang sách / chốt bài</label><textarea id="setDnaBook" rows="2">${esc(ch.dna?.bookTransition || '')}</textarea></div>
        <div class="form-grid-2">
          <div class="form-group"><label>Quy tắc vàng (mỗi dòng 1 ý)</label><textarea id="setDnaGolden" rows="4">${esc((ch.dna?.goldenRules || []).join('\n'))}</textarea></div>
          <div class="form-group"><label>Quy tắc cấm (mỗi dòng 1 ý)</label><textarea id="setDnaForbidden" rows="4">${esc((ch.dna?.forbiddenRules || []).join('\n'))}</textarea></div>
        </div>

        <hr style="border:none;border-top:1px solid var(--border);margin:18px 0" />
        <div class="panel-header">
          <h3 class="panel-title">📋 Danh sách Format của kênh (${workingFormats.length})</h3>
          <button class="btn btn-secondary btn-sm" id="addFormatBtn">+ Thêm Format mới</button>
        </div>

        <div id="formatsEditorList">
          ${workingFormats
            .map(
              (f, idx) => `
            <div class="format-edit-card" data-fmt-idx="${idx}">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
                <strong>Format #${idx + 1}</strong>
                <button class="btn btn-danger-ghost btn-del-fmt" data-idx="${idx}">Xóa Format</button>
              </div>
              <div class="form-grid-3">
                <div class="form-group"><label>Tên Format</label><input class="fmt-name" value="${esc(f.name)}" /></div>
                <div class="form-group"><label>Lệnh tắt</label><input class="fmt-cmd" value="${esc(f.command)}" /></div>
                <div class="form-group"><label>Độ dài chuẩn</label><input class="fmt-len" value="${esc(f.lengthSpec || '')}" /></div>
              </div>
              <div class="form-group"><label>Cấu trúc các nhịp</label><textarea class="fmt-struct" rows="2">${esc(f.structure || '')}</textarea></div>
              <div class="form-group" style="margin-bottom:0"><label>Quy cách đầu ra & Caption</label><input class="fmt-out" value="${esc(f.outputSpec || '')}" /></div>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    `;

    function captureFormatsFromDOM() {
      const cards = container.querySelectorAll('.format-edit-card');
      workingFormats = Array.from(cards).map((card, i) => ({
        id: workingFormats[i]?.id || `fmt_${Date.now()}_${i}`,
        name: card.querySelector('.fmt-name').value.trim() || `Format ${i + 1}`,
        command: card.querySelector('.fmt-cmd').value.trim() || ch.commandPrefix,
        lengthSpec: card.querySelector('.fmt-len').value.trim(),
        structure: card.querySelector('.fmt-struct').value.trim(),
        outputSpec: card.querySelector('.fmt-out').value.trim(),
      }));
    }

    document.getElementById('addFormatBtn').addEventListener('click', () => {
      captureFormatsFromDOM();
      workingFormats.push({
        id: `fmt_${Date.now()}`,
        name: 'Format mới',
        command: ch.commandPrefix,
        lengthSpec: '450 – 550 từ',
        structure: 'Hook (<3s) → Nội dung chính → Liên hệ sách → Kết bài',
        outputSpec: 'Lời thoại liền mạch + 3 Caption gợi ý',
      });
      renderForm();
    });

    container.querySelectorAll('.btn-del-fmt').forEach((btn) => {
      btn.addEventListener('click', () => {
        captureFormatsFromDOM();
        workingFormats.splice(Number(btn.dataset.idx), 1);
        renderForm();
      });
    });

    document.getElementById('saveChannelSettingsBtn').addEventListener('click', async () => {
      captureFormatsFromDOM();
      const payload = {
        name: document.getElementById('setChName').value.trim(),
        handle: document.getElementById('setChHandle').value.trim(),
        commandPrefix: document.getElementById('setChCmd').value.trim(),
        platform: document.getElementById('setChPlatform').value,
        status: workingFormats.length > 0 && document.getElementById('setChStatus').value === 'pending_format'
          ? 'ready'
          : document.getElementById('setChStatus').value,
        dailyTargetMin: Number(document.getElementById('setChMin').value) || 1,
        dailyTargetMax: Number(document.getElementById('setChMax').value) || 2,
        dna: {
          positioning: document.getElementById('setDnaPos').value.trim(),
          tone: document.getElementById('setDnaTone').value.trim(),
          audience: document.getElementById('setDnaAud').value.trim(),
          bookTransition: document.getElementById('setDnaBook').value.trim(),
          goldenRules: document.getElementById('setDnaGolden').value.split('\n').map((s) => s.trim()).filter(Boolean),
          forbiddenRules: document.getElementById('setDnaForbidden').value.split('\n').map((s) => s.trim()).filter(Boolean),
        },
        formats: workingFormats,
      };
      await api(`/api/channels/${encodeURIComponent(ch.id)}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      showToast('Đã lưu cấu hình kênh & đồng bộ với Antigravity!');
      await loadState();
    });
  }

  renderForm();
}

/* ==================== DEDUP RADAR ==================== */
function renderDedupView(container) {
  const chOpts = `<option value="">Tất cả các kênh</option>` +
    state.channels.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');

  container.innerHTML = `
    <div class="panel">
      <h2 class="panel-title">🛡️ Radar Kiểm Tra Trùng Lặp Chéo Toàn Hệ Thống</h2>
      <p class="panel-sub" style="margin-bottom:14px">Nhập tên sách, tên nhân vật hoặc chủ đề dự định làm — hệ thống sẽ quét lịch sử của TẤT CẢ các kênh và gợi ý cách tách góc khai thác.</p>
      <div class="form-grid-3">
        <div class="form-group">
          <label>Dự định làm cho kênh</label>
          <select id="radarChannel">${chOpts}</select>
        </div>
        <div class="form-group">
          <label>Tên sách</label>
          <input id="radarBook" placeholder="VD: Sức mạnh của thói quen, Máu bẩn..." />
        </div>
        <div class="form-group">
          <label>Từ khóa chủ đề / nhân vật</label>
          <input id="radarQuery" placeholder="VD: Warren Buffett, đàm phán, lương..." />
        </div>
      </div>
      <button class="btn btn-primary" id="radarScanBtn">🔍 Quét trùng lặp ngay</button>
      <div id="radarResult" class="dedup-live-box hidden" style="margin-top:16px"></div>
    </div>

    <div class="panel">
      <h3 class="panel-title" style="margin-bottom:10px">Chỉ mục toàn bộ sách & chủ đề đã lên kế hoạch (${state.items.length} bài)</h3>
      <div style="overflow-x:auto">
        <table class="data-table">
          <thead>
            <tr><th>Kênh</th><th>Tên sách</th><th>Chủ đề / Tiêu đề bài</th><th>Bước</th><th>Ngày</th></tr>
          </thead>
          <tbody>
            ${state.items
              .map((it) => {
                const ch = getChannel(it.channelId);
                const st = STAGES.find((s) => s.id === it.stage);
                return `
                  <tr style="cursor:pointer" data-open-item="${esc(it.id)}">
                    <td><span class="k-ch-tag" style="background:${esc(ch?.color || '#64748b')}">${esc(ch?.name || it.channelId)}</span></td>
                    <td><strong>${esc(it.bookTitle || '—')}</strong></td>
                    <td>${esc(it.title)}</td>
                    <td>${st ? st.label : esc(it.stage)}</td>
                    <td>${esc(it.date || '')}</td>
                  </tr>
                `;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  async function doScan() {
    const res = await api('/api/dedup-check', {
      method: 'POST',
      body: JSON.stringify({
        channelId: document.getElementById('radarChannel').value,
        bookTitle: document.getElementById('radarBook').value.trim(),
        query: document.getElementById('radarQuery').value.trim(),
      }),
    });
    renderDedupAlert(document.getElementById('radarResult'), res);
  }

  document.getElementById('radarScanBtn').addEventListener('click', doScan);
  container.querySelectorAll('[data-open-item]').forEach((row) => {
    row.addEventListener('click', () => openItemDrawer(row.dataset.openItem));
  });
}

/* ==================== BOOKS INVENTORY ==================== */
function renderBooksView(container) {
  container.innerHTML = `
    <div class="panel">
      <div class="panel-header">
        <div>
          <h2 class="panel-title">📚 Kho sách tồn kho Alpha Books (Tra cứu trực tiếp)</h2>
          <p class="panel-sub">Đọc từ DANH_MUC_SACH_TON_KHO_ALPHABOOKS.csv — bấm "Tạo bài" để đẩy thẳng sách vào luồng sản xuất</p>
        </div>
      </div>
      <div style="display:flex;gap:10px;margin-bottom:14px">
        <input id="bookSearchInput" style="flex:1;padding:9px 12px;border:1px solid var(--border-strong);border-radius:8px" placeholder="Nhập tên sách, tác giả hoặc nhóm sách (VD: Buffett, tâm lý, thói quen, đàm phán)..." />
        <button class="btn btn-primary" id="bookSearchBtn">Tìm sách</button>
      </div>
      <div id="bookResultsMeta" style="font-size:12px;color:var(--text-muted);margin-bottom:8px"></div>
      <div style="overflow-x:auto">
        <table class="data-table">
          <thead>
            <tr><th>Tên sách</th><th>Nhóm</th><th>Tồn kho</th><th>Giá bán</th><th>Thao tác</th></tr>
          </thead>
          <tbody id="booksTableBody">
            <tr><td colspan="5">Đang tải danh mục sách...</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  `;

  async function searchBooks(q = '') {
    const data = await api(`/api/books?q=${encodeURIComponent(q)}&limit=40`);
    document.getElementById('bookResultsMeta').textContent = `Tìm thấy ${data.total} đầu sách (hiển thị top ${data.books.length} tồn kho cao nhất)`;
    const tbody = document.getElementById('booksTableBody');
    tbody.innerHTML = data.books
      .map(
        (b) => `
        <tr>
          <td>
            <strong>${esc(b.title)}</strong>
            ${b.link ? `<br/><a href="${esc(b.link)}" target="_blank" style="font-size:11.5px;color:var(--primary)">Mở trên shop.alphabooks.vn ↗</a>` : ''}
          </td>
          <td>${esc(b.group)}</td>
          <td><strong>${b.stock}</strong></td>
          <td>${b.price ? `${b.price.toLocaleString('vi-VN')}đ` : '—'}</td>
          <td>
            <button class="btn btn-secondary btn-sm btn-use-book" data-title="${esc(b.title)}" data-link="${esc(b.link)}">+ Tạo bài</button>
          </td>
        </tr>
      `
      )
      .join('');

    tbody.querySelectorAll('.btn-use-book').forEach((btn) => {
      btn.addEventListener('click', () => {
        openCreateModal(state.channels[0]?.id || '', btn.dataset.title);
      });
    });
  }

  const input = document.getElementById('bookSearchInput');
  document.getElementById('bookSearchBtn').addEventListener('click', () => searchBooks(input.value.trim()));
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') searchBooks(input.value.trim());
  });
  searchBooks('');
}

/* ==================== ITEM DETAIL DRAWER ==================== */
function countWords(text) {
  if (!text || !text.trim()) return 0;
  return text.trim().split(/\s+/).length;
}

function checkTTSQuality(text) {
  const issues = [];
  if (!text) return issues;
  if (text.includes('—') || text.includes('–')) issues.push('Có dấu gạch ngang dài (—)');
  if (/[()]/.test(text)) issues.push('Có dấu ngoặc đơn ()');
  if (/[*#]/.test(text)) issues.push('Có ký tự markdown (* hoặc #)');
  const longSents = text
    .split(/[.!?。\n]+/)
    .map((s) => s.trim())
    .filter((s) => countWords(s) > 38);
  if (longSents.length > 0) issues.push(`${longSents.length} câu dài >38 từ`);
  return issues;
}

function openItemDrawer(itemId) {
  const item = state.items.find((i) => i.id === itemId);
  if (!item) return;
  activeItemId = itemId;
  const ch = getChannel(item.channelId);

  const badge = document.getElementById('drawerChannelBadge');
  badge.textContent = ch ? `${ch.name} (${ch.handle})` : item.channelId;
  badge.style.background = ch ? ch.color : '#334155';
  document.getElementById('drawerTitle').textContent = item.title;

  const body = document.getElementById('drawerBody');
  const fmtOpts = ((ch && ch.formats) || [])
    .map((f) => `<option value="${esc(f.id)}" ${f.id === item.formatId ? 'selected' : ''}>${esc(f.name)}</option>`)
    .join('') || `<option value="">Mặc định</option>`;

  body.innerHTML = `
    <div style="margin-bottom:6px;font-size:12px;font-weight:600;color:var(--text-muted)">Trạng thái quy trình (bấm để chuyển bước):</div>
    <div class="stage-stepper" id="drawerStepper">
      ${STAGES.map((st) => `<button type="button" class="stage-btn ${st.id === item.stage ? 'active' : ''}" data-stage="${st.id}">${st.label}</button>`).join('')}
    </div>

    <div class="form-group">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px">
        <label style="margin:0">⚡ Câu lệnh Antigravity chuẩn (dán vào dự án Content-Hub)</label>
        <button class="btn btn-secondary btn-sm" id="copyItemCmdBtn">📋 Copy lệnh</button>
      </div>
      <div class="cmd-preview-box" id="drawerCmdBox">${esc(item.generatedCommand || '')}</div>
    </div>

    <div class="form-grid-2">
      <div class="form-group"><label>Tiêu đề / Chủ đề bài</label><input id="edTitle" value="${esc(item.title)}" /></div>
      <div class="form-group"><label>Format áp dụng</label><select id="edFormat">${fmtOpts}</select></div>
    </div>
    <div class="form-grid-2">
      <div class="form-group"><label>Tên sách</label><input id="edBook" value="${esc(item.bookTitle || '')}" /></div>
      <div class="form-group"><label>Góc khai thác</label><input id="edAngle" value="${esc(item.angle || '')}" /></div>
    </div>

    <div class="form-group">
      <label>🔍 Hồ sơ Research, nguồn xác minh & 3–5 phương án đề xuất</label>
      <textarea id="edResearch" rows="4" placeholder="Lưu link báo, số liệu kiểm chứng, 3–5 phương án AI đề xuất trước khi chốt 1 chủ đề viết kịch bản...">${esc(item.researchNotes || '')}</textarea>
    </div>

    <div class="form-group">
      <label>🪝 3 Phương án Hook (&lt;3 giây — mỗi dòng 1 phương án)</label>
      <textarea id="edHooks" rows="3" placeholder="1. ...\n2. ...\n3. ...">${esc((item.hooks || []).join('\n'))}</textarea>
    </div>

    <div class="form-group">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px">
        <label style="margin:0">✍️ Lời thoại / Kịch bản hoàn chỉnh</label>
        <button class="btn btn-secondary btn-sm" id="copyScriptBtn">📋 Copy lời thoại sạch</button>
      </div>
      <textarea id="edScript" rows="9" placeholder="Dán hoặc chỉnh sửa lời thoại tại đây...">${esc(item.script || '')}</textarea>
      <div class="tts-bar" id="ttsCheckBar"></div>
    </div>

    <div class="form-group">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px">
        <label style="margin:0">🏷️ Caption gợi ý (mỗi dòng 1 phương án)</label>
        <button class="btn btn-secondary btn-sm" id="copyCaptionBtn">📋 Copy Caption</button>
      </div>
      <textarea id="edCaptions" rows="3" placeholder="Caption 1...\nCaption 2...">${esc((item.captions || []).join('\n'))}</textarea>
    </div>

    <div class="form-grid-2">
      <div class="form-group"><label>Hashtag</label><input id="edHashtags" value="${esc(item.hashtags || '')}" placeholder="#sachhay #alphabooks ..." /></div>
      <div class="form-group"><label>Link sách (AlphaBooks)</label><input id="edBookLink" value="${esc(item.bookLink || '')}" placeholder="https://shop.alphabooks.vn/..." /></div>
    </div>
  `;

  let selectedStage = item.stage;
  body.querySelectorAll('.stage-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedStage = btn.dataset.stage;
      body.querySelectorAll('.stage-btn').forEach((b) => b.classList.toggle('active', b.dataset.stage === selectedStage));
    });
  });

  function updateScriptMetrics() {
    const txt = document.getElementById('edScript').value;
    const words = countWords(txt);
    const chars = txt.length;
    const issues = checkTTSQuality(txt);
    const bar = document.getElementById('ttsCheckBar');
    bar.innerHTML = `
      <span><strong>${words}</strong> từ · <strong>${chars}</strong> ký tự</span>
      <span style="color:${issues.length ? 'var(--warning)' : 'var(--success)'};font-weight:600">
        ${issues.length ? `⚠️ Soát TTS: ${issues.join(' · ')}` : '✅ Sạch lỗi TTS'}
      </span>
    `;
  }
  updateScriptMetrics();
  document.getElementById('edScript').addEventListener('input', updateScriptMetrics);

  document.getElementById('copyItemCmdBtn').addEventListener('click', () =>
    copyText(document.getElementById('drawerCmdBox').textContent, 'Đã copy lệnh Antigravity!')
  );
  document.getElementById('copyScriptBtn').addEventListener('click', () =>
    copyText(document.getElementById('edScript').value, 'Đã copy lời thoại sạch!')
  );
  document.getElementById('copyCaptionBtn').addEventListener('click', () =>
    copyText(`${document.getElementById('edCaptions').value}\n${document.getElementById('edHashtags').value}`.trim(), 'Đã copy Caption & Hashtag!')
  );

  document.getElementById('saveItemBtn').onclick = async () => {
    const payload = {
      stage: selectedStage,
      title: document.getElementById('edTitle').value.trim(),
      formatId: document.getElementById('edFormat').value,
      bookTitle: document.getElementById('edBook').value.trim(),
      angle: document.getElementById('edAngle').value.trim(),
      researchNotes: document.getElementById('edResearch').value,
      hooks: document.getElementById('edHooks').value.split('\n').map((s) => s.trim()).filter(Boolean),
      script: document.getElementById('edScript').value,
      captions: document.getElementById('edCaptions').value.split('\n').map((s) => s.trim()).filter(Boolean),
      hashtags: document.getElementById('edHashtags').value.trim(),
      bookLink: document.getElementById('edBookLink').value.trim(),
    };
    await api(`/api/items/${encodeURIComponent(itemId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    showToast('Đã lưu thay đổi bài viết!');
    closeDrawer();
    await loadState();
  };

  document.getElementById('deleteItemBtn').onclick = async () => {
    if (!confirm('Bạn có chắc muốn xóa bài này khỏi luồng công việc không?')) return;
    await api(`/api/items/${encodeURIComponent(itemId)}`, { method: 'DELETE' });
    showToast('Đã xóa bài viết');
    closeDrawer();
    await loadState();
  };

  document.getElementById('drawerBackdrop').classList.remove('hidden');
  document.getElementById('itemDrawer').classList.remove('hidden');
}

function closeDrawer() {
  activeItemId = null;
  document.getElementById('drawerBackdrop').classList.add('hidden');
  document.getElementById('itemDrawer').classList.add('hidden');
}

/* ==================== MODALS ==================== */
function openCreateModal(preselectChannelId = '', prefillBook = '') {
  const chSel = document.getElementById('newItemChannel');
  const fmtSel = document.getElementById('newItemFormat');
  chSel.innerHTML = state.channels
    .map((c) => `<option value="${esc(c.id)}" ${c.id === preselectChannelId ? 'selected' : ''}>${esc(c.name)} (${esc(c.handle)})</option>`)
    .join('');

  function refreshFmts() {
    const ch = getChannel(chSel.value);
    const fmts = (ch && ch.formats) || [];
    fmtSel.innerHTML = fmts.length
      ? fmts.map((f) => `<option value="${esc(f.id)}">${esc(f.name)} (${esc(f.command)})</option>`).join('')
      : `<option value="">Mặc định</option>`;
  }
  refreshFmts();
  chSel.onchange = () => {
    refreshFmts();
    runModalDedup();
  };

  document.getElementById('newItemBook').value = prefillBook;
  document.getElementById('newItemTitle').value = '';
  document.getElementById('newItemAngle').value = '';
  document.getElementById('liveDedupBox').classList.add('hidden');

  if (prefillBook) runModalDedup();
  document.getElementById('createModalBackdrop').classList.remove('hidden');
}

let modalDedupTimer = null;
function runModalDedup() {
  clearTimeout(modalDedupTimer);
  modalDedupTimer = setTimeout(async () => {
    const bookTitle = document.getElementById('newItemBook').value.trim();
    const query = document.getElementById('newItemTitle').value.trim();
    const channelId = document.getElementById('newItemChannel').value;
    const box = document.getElementById('liveDedupBox');
    if (!bookTitle && query.length < 3) {
      box.classList.add('hidden');
      return;
    }
    const res = await api('/api/dedup-check', {
      method: 'POST',
      body: JSON.stringify({ channelId, bookTitle, query }),
    });
    renderDedupAlert(box, res);
  }, 280);
}

function closeCreateModal() {
  document.getElementById('createModalBackdrop').classList.add('hidden');
}

function openAddChannelModal() {
  document.getElementById('addChName').value = '';
  document.getElementById('addChHandle').value = '';
  document.getElementById('addChCmd').value = '';
  document.getElementById('addChPositioning').value = '';
  document.getElementById('addChannelModalBackdrop').classList.remove('hidden');
}

function closeAddChannelModal() {
  document.getElementById('addChannelModalBackdrop').classList.add('hidden');
}

/* ==================== GLOBAL BINDINGS ==================== */
document.querySelectorAll('.nav-item').forEach((btn) => {
  btn.addEventListener('click', () => {
    currentView = btn.dataset.view;
    renderSidebar();
    renderMain();
  });
});

document.getElementById('copyLanBtn').addEventListener('click', () => {
  copyText(document.getElementById('lanUrlText').textContent, 'Đã copy link LAN gửi cho sếp!');
});

document.getElementById('refreshBtn').addEventListener('click', async () => {
  await loadState();
  showToast('Đã đồng bộ dữ liệu mới nhất!');
});

document.getElementById('quickCreateTopBtn').addEventListener('click', () => {
  const preCh = currentView.startsWith('channel:') ? currentView.replace('channel:', '') : state.channels[0]?.id || '';
  openCreateModal(preCh);
});

document.getElementById('closeDrawerBtn').addEventListener('click', closeDrawer);
document.getElementById('closeDrawerBtn2').addEventListener('click', closeDrawer);
document.getElementById('drawerBackdrop').addEventListener('click', closeDrawer);

document.getElementById('closeCreateModalBtn').addEventListener('click', closeCreateModal);
document.getElementById('cancelCreateModalBtn').addEventListener('click', closeCreateModal);
document.getElementById('newItemBook').addEventListener('input', runModalDedup);
document.getElementById('newItemTitle').addEventListener('input', runModalDedup);

document.getElementById('submitCreateItemBtn').addEventListener('click', async () => {
  const channelId = document.getElementById('newItemChannel').value;
  const formatId = document.getElementById('newItemFormat').value;
  const bookTitle = document.getElementById('newItemBook').value.trim();
  const title = document.getElementById('newItemTitle').value.trim() || bookTitle;
  const angle = document.getElementById('newItemAngle').value.trim();
  if (!title) return showToast('Vui lòng nhập chủ đề hoặc tên sách!');

  const res = await api('/api/items', {
    method: 'POST',
    body: JSON.stringify({ channelId, formatId, bookTitle, title, angle, stage: 'idea' }),
  });
  closeCreateModal();
  await copyText(res.item.generatedCommand, 'Đã tạo thẻ mới & copy sẵn lệnh Antigravity!');
  await loadState();
  openItemDrawer(res.item.id);
});

document.getElementById('openAddChannelBtn').addEventListener('click', openAddChannelModal);
document.getElementById('closeAddChannelModalBtn').addEventListener('click', closeAddChannelModal);
document.getElementById('cancelAddChannelModalBtn').addEventListener('click', closeAddChannelModal);

document.getElementById('submitAddChannelBtn').addEventListener('click', async () => {
  const name = document.getElementById('addChName').value.trim();
  if (!name) return showToast('Vui lòng nhập tên kênh!');
  const payload = {
    name,
    handle: document.getElementById('addChHandle').value.trim(),
    platform: document.getElementById('addChPlatform').value,
    commandPrefix: document.getElementById('addChCmd').value.trim(),
    color: document.getElementById('addChColor').value,
    dailyTargetMin: Number(document.getElementById('addChMin').value) || 1,
    dailyTargetMax: Number(document.getElementById('addChMax').value) || 2,
    status: document.getElementById('addChStatus').value,
    dna: { positioning: document.getElementById('addChPositioning').value.trim() },
    formats: [],
  };
  const res = await api('/api/channels', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  closeAddChannelModal();
  showToast(`Đã thêm kênh "${res.channel.name}"!`);
  currentView = `channel:${res.channel.id}`;
  currentChannelTab = 'settings';
  await loadState();
});

// Boot
loadState().catch((err) => {
  console.error(err);
  showToast('Không thể kết nối máy chủ Content Hub');
});
