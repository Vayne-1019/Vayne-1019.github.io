/**
 * AI BoneAge 會議紀錄日曆平台 - 主應用程式邏輯
 */
(function () {
  'use strict';

  const STORAGE_KEY = 'ai_boneage_meetings_v1';
  const SETTINGS_KEY = 'ai_boneage_settings_v2';

  const state = {
    meetings: [],
    settings: { theme: 'light', iframeDark: false },
    currentYear: new Date().getFullYear(),
    currentMonth: new Date().getMonth() + 1, // 1-12
    activeView: 'calendar', // 'calendar' | 'list' | 'todos'
    searchQuery: '',
    activeTag: 'ALL',
    todoFilter: 'ALL', // 'ALL' | 'OPEN' | 'DONE'
    stagingFiles: [],
    activeMeetingId: null,
    uploadPresetDate: null
  };

  const IFRAME_DARK_CSS = `
    <style id="platform-dark-reader">
      @media screen {
        html, body { background: #0B1120 !important; color: #E2E8F0 !important; }
        .container, main, article { background: #111827 !important; color: #E2E8F0 !important; box-shadow: 0 8px 32px rgba(0,0,0,0.45) !important; border: 1px solid rgba(148,163,184,0.16) !important; }
        .header { border-bottom-color: #38BDF8 !important; }
        h1, h2, h3, .header h1, .section h2 { color: #38BDF8 !important; border-color: #38BDF8 !important; }
        p, li, td { color: #CBD5E1 !important; }
        table, th, td { border-color: rgba(148,163,184,0.22) !important; }
        th { background: #1E3A5F !important; color: #F8FAFC !important; }
        tr:nth-child(even) td { background: rgba(255,255,255,0.025) !important; }
        .tag { background: rgba(56,189,248,0.16) !important; color: #7DD3FC !important; }
        .note { background: rgba(245,158,11,0.12) !important; border-left-color: #FBBF24 !important; color: #FDE68A !important; }
        strong { color: #F8FAFC !important; }
      }
    </style>`;

  function applyTheme() {
    const theme = state.settings.theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', theme);
    const btn = $('btn-toggle-theme');
    if (btn) {
      btn.textContent = theme === 'dark' ? '☀️' : '🌙';
      btn.title = theme === 'dark' ? '切換為淺色主題' : '切換為深色主題';
    }
  }

  function buildIframeHtml(htmlContent) {
    if (!state.settings.iframeDark || state.settings.theme === 'light') {
      return htmlContent;
    }
    if (/<\/head>/i.test(htmlContent)) {
      return htmlContent.replace(/<\/head>/i, `${IFRAME_DARK_CSS}</head>`);
    }
    return `${IFRAME_DARK_CSS}${htmlContent}`;
  }

  function updateIframeDarkToggleUI() {
    const btn = $('btn-iframe-dark-toggle');
    if (!btn) return;
    const isDarkActive = state.settings.iframeDark && state.settings.theme !== 'light';
    btn.textContent = isDarkActive ? '🌙 深色閱讀：開' : '📄 原稿白底模式';
  }

  // ==================== DOM Helpers ====================
  const $ = (id) => document.getElementById(id);
  const esc = (s) => window.MeetingParser.escapeHtml(s);

  let toastTimer = null;
  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
  }

  // ==================== Persistence ====================
  function loadState() {
    try {
      const savedSettings = localStorage.getItem(SETTINGS_KEY);
      if (savedSettings) {
        state.settings = { ...state.settings, ...JSON.parse(savedSettings) };
      }
    } catch (e) {
      console.warn('無法讀取設定:', e);
    }

    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          state.meetings = parsed;
          return;
        }
      }
    } catch (e) {
      console.warn('無法讀取會議資料:', e);
    }

    // 初次開啟：自動載入專案資料夾預載的會議紀錄
    seedInitialMeetings();
  }

  function seedInitialMeetings() {
    const rawList = window.INITIAL_RAW_FILES || [];
    state.meetings = rawList.map(item =>
      window.MeetingParser.parseMeetingHtml(item.htmlContent, item.fileName, item.date)
    );
    saveMeetings();
  }

  function saveMeetings() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.meetings));
    } catch (e) {
      showToast('⚠️ 瀏覽器儲存空間不足，建議先匯出 JSON 備份');
    }
  }

  function saveSettings() {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings));
    } catch (e) {
      console.warn(e);
    }
  }

  // ==================== Filtering ====================
  function getFilteredMeetings() {
    const q = state.searchQuery.trim().toLowerCase();
    return state.meetings.filter(m => {
      if (state.activeTag !== 'ALL' && !(m.tags || []).includes(state.activeTag)) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        m.aiTitle,
        m.fullTitle,
        m.date,
        m.fileName,
        (m.tags || []).join(' '),
        (m.summaryPoints || []).join(' '),
        (m.plainText || '')
      ].join(' ').toLowerCase();
      return haystack.includes(q);
    });
  }

  function getMonthMeetings(list = state.meetings) {
    const prefix = `${state.currentYear}-${String(state.currentMonth).padStart(2, '0')}`;
    return list.filter(m => (m.date || '').startsWith(prefix));
  }

  // ==================== Rendering ====================
  function renderAll() {
    renderMonthHeader();
    renderKPIs();
    renderTagFilterBar();
    renderViewTabs();

    $('view-calendar').classList.toggle('hidden', state.activeView !== 'calendar');
    $('view-list').classList.toggle('hidden', state.activeView !== 'list');
    $('view-todos').classList.toggle('hidden', state.activeView !== 'todos');

    if (state.activeView === 'calendar') renderCalendar();
    if (state.activeView === 'list') renderListView();
    if (state.activeView === 'todos') renderTodoView();
  }

  function renderMonthHeader() {
    $('month-label').textContent = `${state.currentYear} 年 ${state.currentMonth} 月`;
  }

  function renderViewTabs() {
    document.querySelectorAll('.view-tab').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.view === state.activeView);
    });

    const openTodos = state.meetings.reduce(
      (sum, m) => sum + (m.actionItems || []).filter(t => !t.done).length,
      0
    );
    $('tab-todo-count').textContent = openTodos;
    $('tab-list-count').textContent = state.meetings.length;
  }

  function renderKPIs() {
    const monthMeetings = getMonthMeetings(state.meetings);
    const monthTodos = monthMeetings.flatMap(m => m.actionItems || []);
    const doneTodos = monthTodos.filter(t => t.done).length;
    const openTodos = monthTodos.length - doneTodos;
    const tagSet = new Set(monthMeetings.flatMap(m => m.tags || []));

    $('kpi-month-meetings').textContent = monthMeetings.length;
    $('kpi-month-meetings-sub').textContent = `全平台累計 ${state.meetings.length} 場`;

    $('kpi-open-todos').textContent = openTodos;
    $('kpi-open-todos-sub').textContent = monthTodos.length
      ? `本月共 ${monthTodos.length} 項交辦/待辦`
      : '本月尚無待辦項目';

    const pct = monthTodos.length ? Math.round((doneTodos / monthTodos.length) * 100) : 0;
    $('kpi-done-rate').textContent = `${pct}%`;
    $('kpi-done-rate-sub').textContent = `已完成 ${doneTodos} / ${monthTodos.length} 項`;

    $('kpi-topics').textContent = tagSet.size;
    $('kpi-topics-sub').textContent = tagSet.size
      ? Array.from(tagSet).slice(0, 3).join('・')
      : '尚無標籤';
  }

  function renderTagFilterBar() {
    const tagCounts = new Map();
    state.meetings.forEach(m => {
      (m.tags || []).forEach(t => tagCounts.set(t, (tagCounts.get(t) || 0) + 1));
    });

    const container = $('tag-filter-bar');
    const chips = [
      `<span class="filter-label">標籤篩選：</span>`,
      `<button class="tag-chip ${state.activeTag === 'ALL' ? 'active' : ''}" data-tag="ALL">全部 (${state.meetings.length})</button>`
    ];

    Array.from(tagCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .forEach(([tag, count]) => {
        chips.push(
          `<button class="tag-chip ${state.activeTag === tag ? 'active' : ''}" data-tag="${esc(tag)}">${esc(tag)} (${count})</button>`
        );
      });

    container.innerHTML = chips.join('');
    container.querySelectorAll('.tag-chip').forEach(btn => {
      btn.addEventListener('click', () => {
        state.activeTag = btn.dataset.tag;
        renderAll();
      });
    });
  }

  function renderCalendar() {
    const grid = $('calendar-grid');
    const year = state.currentYear;
    const month = state.currentMonth; // 1-12

    const firstDay = new Date(year, month - 1, 1);
    const startWeekday = firstDay.getDay(); // 0=Sun
    const daysInMonth = new Date(year, month, 0).getDate();
    const prevMonthDays = new Date(year, month - 1, 0).getDate();

    const filtered = getFilteredMeetings();
    const byDate = new Map();
    filtered.forEach(m => {
      if (!byDate.has(m.date)) byDate.set(m.date, []);
      byDate.get(m.date).push(m);
    });

    const today = new Date();
    const todayISO = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

    const totalCells = Math.ceil((startWeekday + daysInMonth) / 7) * 7;
    const cellsHtml = [];

    for (let i = 0; i < totalCells; i++) {
      let cellYear = year;
      let cellMonth = month;
      let dayNum;
      let isOtherMonth = false;

      if (i < startWeekday) {
        dayNum = prevMonthDays - startWeekday + 1 + i;
        cellMonth = month - 1;
        if (cellMonth < 1) { cellMonth = 12; cellYear--; }
        isOtherMonth = true;
      } else if (i >= startWeekday + daysInMonth) {
        dayNum = i - (startWeekday + daysInMonth) + 1;
        cellMonth = month + 1;
        if (cellMonth > 12) { cellMonth = 1; cellYear++; }
        isOtherMonth = true;
      } else {
        dayNum = i - startWeekday + 1;
      }

      const iso = `${cellYear}-${String(cellMonth).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
      const isToday = iso === todayISO;
      const dayMeetings = byDate.get(iso) || [];

      const pillsHtml = dayMeetings.map(m => {
        const openTodos = (m.actionItems || []).filter(t => !t.done).length;
        const aiBadge = m.aiSource === 'gemini' ? '✨ AI' : 'AI 摘要';
        return `
          <button class="cal-event-pill" data-meeting-id="${esc(m.id)}"
            style="--event-color: ${esc(m.color || '#0F4C81')}"
            title="${esc(m.fullTitle)}&#10;點擊查看完整會議紀錄">
            <div class="cal-event-title">${esc(m.aiTitle)}</div>
            <div class="cal-event-meta">
              <span class="ai-pill-tag">${aiBadge}</span>
              ${openTodos > 0 ? `<span>待辦 ${openTodos}</span>` : `<span>${esc((m.tags || [])[0] || '')}</span>`}
            </div>
          </button>
        `;
      }).join('');

      cellsHtml.push(`
        <div class="cal-cell ${isOtherMonth ? 'other-month' : ''} ${isToday ? 'is-today' : ''}" data-date="${iso}">
          <div class="cal-cell-header">
            <span class="cal-day-num">${dayNum}</span>
            <button class="cal-add-btn" data-add-date="${iso}" title="新增 ${iso} 的會議紀錄">＋</button>
          </div>
          <div class="cal-events">
            ${pillsHtml}
          </div>
        </div>
      `);
    }

    grid.innerHTML = cellsHtml.join('');

    grid.querySelectorAll('.cal-event-pill').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openDetailModal(btn.dataset.meetingId);
      });
    });

    grid.querySelectorAll('.cal-add-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openUploadModal(btn.dataset.addDate);
      });
    });
  }

  function renderListView() {
    const container = $('list-container');
    const filtered = getFilteredMeetings().sort((a, b) => b.date.localeCompare(a.date));

    if (!filtered.length) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">📭</div>
          <h3>目前沒有符合條件的會議紀錄</h3>
          <p>點擊右上角「＋ 批次上傳會議紀錄」即可快速匯入 HTML 或文字檔。</p>
        </div>`;
      return;
    }

    container.innerHTML = filtered.map(m => {
      const openTodos = (m.actionItems || []).filter(t => !t.done).length;
      const summaryHtml = (m.summaryPoints || []).slice(0, 3).map(s => `<li>${esc(s)}</li>`).join('');
      const tagsHtml = (m.tags || []).map(t => `<span class="tag-badge">${esc(t)}</span>`).join('');
      return `
        <article class="meeting-card" data-meeting-id="${esc(m.id)}" style="--event-color: ${esc(m.color || '#0F4C81')}">
          <div class="meeting-card-top">
            <div>
              <span class="meeting-card-date">📅 ${esc(m.date)}</span>
              <h3 class="meeting-card-title">${esc(m.aiTitle)}</h3>
              <p class="meeting-card-subtitle">${esc(m.fullTitle)}</p>
            </div>
            <span class="ai-pill-tag">${m.aiSource === 'gemini' ? '✨ Gemini AI 摘要' : '🤖 智慧摘要'}</span>
          </div>
          ${summaryHtml ? `<ul class="meeting-card-summary">${summaryHtml}</ul>` : ''}
          <div class="meeting-card-footer">
            <div class="tag-list">${tagsHtml}</div>
            <span style="font-size:12.5px; color: var(--text-secondary);">
              原始檔：${esc(m.fileName)} · 待辦 ${openTodos} 項進行中
            </span>
          </div>
        </article>
      `;
    }).join('');

    container.querySelectorAll('.meeting-card').forEach(card => {
      card.addEventListener('click', () => openDetailModal(card.dataset.meetingId));
    });
  }

  function renderTodoView() {
    const tbody = $('todo-tbody');
    const allTodos = [];

    getFilteredMeetings()
      .sort((a, b) => b.date.localeCompare(a.date))
      .forEach(m => {
        (m.actionItems || []).forEach(todo => {
          allTodos.push({ ...todo, meetingId: m.id, meetingDate: m.date, meetingTitle: m.aiTitle });
        });
      });

    const visible = allTodos.filter(t => {
      if (state.todoFilter === 'OPEN') return !t.done;
      if (state.todoFilter === 'DONE') return t.done;
      return true;
    });

    document.querySelectorAll('.todo-filter-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.filter === state.todoFilter);
    });

    if (!visible.length) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" style="text-align:center; padding: 36px; color: var(--text-secondary);">
            目前沒有符合篩選條件的待辦事項。
          </td>
        </tr>`;
      return;
    }

    tbody.innerHTML = visible.map(t => {
      const statusClass = t.done ? 'done' : (/進行中/.test(t.status) ? 'progress' : 'pending');
      const statusLabel = t.done ? '已完成' : (t.status || '待執行');
      return `
        <tr class="${t.done ? 'is-done' : ''}">
          <td style="width:40px; text-align:center;">
            <input type="checkbox" class="todo-checkbox" data-meeting-id="${esc(t.meetingId)}" data-todo-id="${esc(t.id)}" ${t.done ? 'checked' : ''}>
          </td>
          <td class="todo-title-text" style="font-weight:600;">${esc(t.title)}</td>
          <td>${esc(t.owner || '待指派')}</td>
          <td>${esc(t.dueDate || '待確認')}</td>
          <td><span class="status-pill ${statusClass}">${esc(statusLabel)}</span></td>
          <td>
            <button class="btn btn-ghost btn-sm" data-open-meeting="${esc(t.meetingId)}">
              ${esc(t.meetingDate)} ${esc(t.meetingTitle.slice(0, 10))}
            </button>
          </td>
        </tr>
      `;
    }).join('');

    tbody.querySelectorAll('.todo-checkbox').forEach(cb => {
      cb.addEventListener('change', () => {
        toggleTodo(cb.dataset.meetingId, cb.dataset.todoId, cb.checked);
      });
    });

    tbody.querySelectorAll('[data-open-meeting]').forEach(btn => {
      btn.addEventListener('click', () => openDetailModal(btn.dataset.openMeeting));
    });
  }

  function toggleTodo(meetingId, todoId, isDone) {
    const meeting = state.meetings.find(m => m.id === meetingId);
    if (!meeting) return;
    const item = (meeting.actionItems || []).find(t => t.id === todoId);
    if (!item) return;
    item.done = isDone;
    item.status = isDone ? '已完成' : '進行中';
    saveMeetings();
    renderAll();
    if (state.activeMeetingId === meetingId) {
      renderDetailSidebar(meeting);
    }
  }

  // ==================== Detail Modal ====================
  function openDetailModal(meetingId) {
    const meeting = state.meetings.find(m => m.id === meetingId);
    if (!meeting) return;
    state.activeMeetingId = meetingId;

    $('detail-modal-title').textContent = meeting.aiTitle;
    $('detail-modal-date').textContent = `${meeting.date} · ${meeting.fileName}`;

    renderDetailSidebar(meeting);

    const iframe = $('detail-iframe');
    iframe.srcdoc = buildIframeHtml(meeting.htmlContent);
    updateIframeDarkToggleUI();
    $('detail-file-label').textContent = `原始 HTML 預覽：${meeting.fileName}`;

    $('detail-modal').classList.add('open');
  }

  function renderDetailSidebar(meeting) {
    $('detail-edit-title').value = meeting.aiTitle;
    $('detail-edit-date').value = meeting.date;

    $('detail-tags').innerHTML = (meeting.tags || [])
      .map(t => `<span class="tag-badge">${esc(t)}</span>`)
      .join('');

    const summaryEl = $('detail-summary-list');
    if ((meeting.summaryPoints || []).length) {
      summaryEl.innerHTML = meeting.summaryPoints.map(p => `<li>${esc(p)}</li>`).join('');
    } else {
      summaryEl.innerHTML = `<li style="color:var(--text-muted)">尚無重點摘要</li>`;
    }

    const todoWrap = $('detail-todo-list');
    if ((meeting.actionItems || []).length) {
      todoWrap.innerHTML = meeting.actionItems.map(t => `
        <label class="detail-todo-item ${t.done ? 'done' : ''}">
          <input type="checkbox" class="todo-checkbox" data-todo-id="${esc(t.id)}" ${t.done ? 'checked' : ''}>
          <div>
            <div style="font-weight:600; color:var(--text-primary);">${esc(t.title)}</div>
            <div style="font-size:11.5px; color:var(--text-secondary); margin-top:2px;">
              負責人：${esc(t.owner || '待指派')} · 預計：${esc(t.dueDate || '待確認')}
            </div>
          </div>
        </label>
      `).join('');

      todoWrap.querySelectorAll('.todo-checkbox').forEach(cb => {
        cb.addEventListener('change', () => toggleTodo(meeting.id, cb.dataset.todoId, cb.checked));
      });
    } else {
      todoWrap.innerHTML = `<div style="font-size:12.5px; color:var(--text-muted);">未偵測到待辦清單</div>`;
    }

    const pendingSection = $('detail-pending-section');
    if ((meeting.pendingNotes || []).length) {
      pendingSection.classList.remove('hidden');
      $('detail-pending-text').innerHTML = meeting.pendingNotes.map(n => `<p style="margin:0 0 6px;">${esc(n)}</p>`).join('');
    } else {
      pendingSection.classList.add('hidden');
    }
  }

  function closeDetailModal() {
    $('detail-modal').classList.remove('open');
    state.activeMeetingId = null;
  }

  // ==================== Batch Upload Modal ====================
  function openUploadModal(presetDate = null) {
    state.uploadPresetDate = presetDate;
    state.stagingFiles = [];
    $('paste-date').value = presetDate || `${state.currentYear}-${String(state.currentMonth).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}`;
    $('paste-title').value = '';
    $('paste-content').value = '';
    switchUploadTab('files');
    renderStagingTable();
    $('upload-modal').classList.add('open');
  }

  function closeUploadModal() {
    $('upload-modal').classList.remove('open');
    state.stagingFiles = [];
    state.uploadPresetDate = null;
  }

  function switchUploadTab(tab) {
    $('upload-tab-files').classList.toggle('btn-primary', tab === 'files');
    $('upload-tab-paste').classList.toggle('btn-primary', tab === 'paste');
    $('upload-panel-files').classList.toggle('hidden', tab !== 'files');
    $('upload-panel-paste').classList.toggle('hidden', tab !== 'paste');
  }

  function handleIncomingFiles(fileList) {
    const allowed = Array.from(fileList).filter(f => /\.(html?|txt)$/i.test(f.name));
    if (!allowed.length) {
      showToast('請選擇 .html、.htm 或 .txt 格式的會議紀錄檔案');
      return;
    }

    let loaded = 0;
    allowed.forEach(file => {
      const reader = new FileReader();
      reader.onload = () => {
        const raw = String(reader.result || '');
        const parsed = window.MeetingParser.parseMeetingHtml(raw, file.name, state.uploadPresetDate);
        state.stagingFiles.push(parsed);
        loaded++;
        if (loaded === allowed.length) {
          renderStagingTable();
          showToast(`已解析 ${allowed.length} 份會議紀錄，請確認日期與 AI 標題後匯入`);
        }
      };
      reader.readAsText(file, 'UTF-8');
    });
  }

  function renderStagingTable() {
    const wrap = $('staging-wrap');
    const tbody = $('staging-tbody');
    const confirmBtn = $('btn-confirm-upload');

    if (!state.stagingFiles.length) {
      wrap.classList.add('hidden');
      confirmBtn.disabled = true;
      confirmBtn.textContent = '確認匯入';
      return;
    }

    wrap.classList.remove('hidden');
    confirmBtn.disabled = false;
    confirmBtn.textContent = `確認全部匯入 (${state.stagingFiles.length} 筆)`;

    tbody.innerHTML = state.stagingFiles.map((item, idx) => `
      <tr>
        <td style="max-width:150px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="${esc(item.fileName)}">
          <strong>${esc(item.fileName)}</strong>
          <div style="font-size:11px; color:var(--text-muted);">待辦 ${(item.actionItems || []).length} 項</div>
        </td>
        <td style="width:145px;">
          <input type="date" class="staging-input" data-stage-idx="${idx}" data-field="date" value="${esc(item.date)}">
        </td>
        <td>
          <input type="text" class="staging-input" data-stage-idx="${idx}" data-field="aiTitle" value="${esc(item.aiTitle)}" placeholder="日曆顯示的 AI 摘要標題">
        </td>
        <td style="width:90px; text-align:right;">
          <button class="btn btn-ghost btn-sm" data-remove-stage="${idx}" title="移除">✕</button>
        </td>
      </tr>
    `).join('');

    tbody.querySelectorAll('.staging-input').forEach(inp => {
      inp.addEventListener('change', () => {
        const idx = Number(inp.dataset.stageIdx);
        const field = inp.dataset.field;
        if (state.stagingFiles[idx]) {
          state.stagingFiles[idx][field] = inp.value;
        }
      });
    });

    tbody.querySelectorAll('[data-remove-stage]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.stagingFiles.splice(Number(btn.dataset.removeStage), 1);
        renderStagingTable();
      });
    });
  }

  function confirmStagingImport() {
    if (!state.stagingFiles.length) return;

    const importedCount = state.stagingFiles.length;
    const firstDate = state.stagingFiles[0].date;

    state.meetings = [...state.stagingFiles, ...state.meetings];
    saveMeetings();

    // 自動跳轉到第一筆匯入檔案的月份
    if (firstDate && /^\d{4}-\d{2}/.test(firstDate)) {
      const [y, m] = firstDate.split('-').map(Number);
      state.currentYear = y;
      state.currentMonth = m;
    }

    closeUploadModal();
    renderAll();
    showToast(`✅ 成功匯入 ${importedCount} 份會議紀錄到日曆！`);
  }

  function handlePasteSubmit() {
    const raw = $('paste-content').value.trim();
    if (!raw) {
      showToast('請貼上會議紀錄的 HTML 或文字內容');
      return;
    }
    const date = $('paste-date').value || null;
    const customTitle = $('paste-title').value.trim();
    const parsed = window.MeetingParser.parseMeetingHtml(raw, `${date || '新增'}_會議紀錄.html`, date);
    if (customTitle) parsed.aiTitle = customTitle;

    state.meetings.unshift(parsed);
    saveMeetings();

    if (parsed.date && /^\d{4}-\d{2}/.test(parsed.date)) {
      const [y, m] = parsed.date.split('-').map(Number);
      state.currentYear = y;
      state.currentMonth = m;
    }

    closeUploadModal();
    renderAll();
    showToast('✅ 已新增會議紀錄到日曆！');
  }

  // ==================== Monthly Digest Modal ====================
  function openDigestModal() {
    const ym = `${state.currentYear} 年 ${state.currentMonth} 月`;
    $('digest-modal-title').textContent = `📊 ${ym} 工作與會議總覽`;

    const monthMeetings = getMonthMeetings(state.meetings).sort((a, b) => a.date.localeCompare(b.date));
    const allTodos = monthMeetings.flatMap(m => m.actionItems || []);
    const doneCount = allTodos.filter(t => t.done).length;
    const pct = allTodos.length ? Math.round((doneCount / allTodos.length) * 100) : 0;
    const decisions = monthMeetings.flatMap(m => (m.decisions || []).map(d => ({ date: m.date, text: d })));
    const pending = monthMeetings.flatMap(m => (m.pendingNotes || []).map(n => ({ date: m.date, text: n })));

    const body = $('digest-modal-body');
    if (!monthMeetings.length) {
      body.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">🗓️</div>
          <h3>${ym} 尚無會議紀錄</h3>
          <p>上傳會議紀錄後，這裡會自動為您彙整本月完成項目、決議與待辦進度。</p>
        </div>`;
    } else {
      body.innerHTML = `
        <div style="margin-bottom:16px; background:var(--brand-soft); border:1px solid var(--brand-border); border-radius:12px; padding:14px 16px;">
          <div style="display:flex; justify-content:space-between; align-items:center; font-size:13.5px; font-weight:700; color:var(--brand);">
            <span>本月待辦完成進度：${doneCount} / ${allTodos.length} 項</span>
            <span>${pct}%</span>
          </div>
          <div class="progress-bar-track">
            <div class="progress-bar-fill" style="width:${pct}%"></div>
          </div>
        </div>

        <div class="digest-grid">
          <div class="digest-box">
            <h4>🗓️ 本月會議脈絡 (${monthMeetings.length} 場)</h4>
            <ul>
              ${monthMeetings.map(m => `<li><strong>${esc(m.date.slice(5))}</strong>｜${esc(m.aiTitle)}</li>`).join('')}
            </ul>
          </div>
          <div class="digest-box">
            <h4>✅ 重要決議事項 (${decisions.length} 項)</h4>
            ${decisions.length
              ? `<ul>${decisions.map(d => `<li><span style="color:var(--text-muted)">[${esc(d.date.slice(5))}]</span> ${esc(d.text)}</li>`).join('')}</ul>`
              : `<p style="font-size:13px; color:var(--text-muted); margin:0;">本月無特別標註之決議項目</p>`}
          </div>
        </div>

        ${pending.length ? `
          <div class="digest-box" style="background:#FFFBEB; border-color:#FDE68A;">
            <h4 style="color:#B45309;">⚠️ 待確認事項彙整</h4>
            <ul>${pending.map(p => `<li><strong>[${esc(p.date.slice(5))}]</strong> ${esc(p.text)}</li>`).join('')}</ul>
          </div>
        ` : ''}
      `;
    }

    $('digest-modal').classList.add('open');
  }

  // ==================== Backup Modal ====================
  function openSettingsModal() {
    $('settings-modal').classList.add('open');
  }

  function exportBackupJson() {
    const blob = new Blob([JSON.stringify(state.meetings, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `會議紀錄備份_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('💾 已下載 JSON 備份檔');
  }

  function importBackupJson(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result || '[]'));
        if (!Array.isArray(data)) throw new Error('格式不正確');
        state.meetings = data;
        saveMeetings();
        renderAll();
        $('settings-modal').classList.remove('open');
        showToast(`✅ 已成功還原 ${data.length} 筆會議紀錄！`);
      } catch (err) {
        showToast('❌ 匯入失敗：請確認為本平台匯出的 JSON 備份檔');
      }
    };
    reader.readAsText(file, 'UTF-8');
  }

  // ==================== Event Wiring ====================
  function bindEvents() {
    // Search
    const searchInput = $('search-input');
    const searchClear = $('search-clear');
    searchInput.addEventListener('input', () => {
      state.searchQuery = searchInput.value;
      searchClear.classList.toggle('visible', !!state.searchQuery);
      renderAll();
    });
    searchClear.addEventListener('click', () => {
      state.searchQuery = '';
      searchInput.value = '';
      searchClear.classList.remove('visible');
      renderAll();
    });

    // View Tabs
    document.querySelectorAll('.view-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        state.activeView = btn.dataset.view;
        renderAll();
      });
    });

    // Month Navigation
    $('btn-prev-month').addEventListener('click', () => {
      state.currentMonth--;
      if (state.currentMonth < 1) { state.currentMonth = 12; state.currentYear--; }
      renderAll();
    });
    $('btn-next-month').addEventListener('click', () => {
      state.currentMonth++;
      if (state.currentMonth > 12) { state.currentMonth = 1; state.currentYear++; }
      renderAll();
    });
    $('btn-today').addEventListener('click', () => {
      const now = new Date();
      state.currentYear = now.getFullYear();
      state.currentMonth = now.getMonth() + 1;
      renderAll();
    });

    // KPI shortcuts
    $('kpi-card-todos').addEventListener('click', () => {
      state.activeView = 'todos';
      renderAll();
    });
    $('kpi-card-digest').addEventListener('click', openDigestModal);

    // Topbar buttons
    $('btn-toggle-theme').addEventListener('click', () => {
      state.settings.theme = state.settings.theme === 'dark' ? 'light' : 'dark';
      state.settings.iframeDark = state.settings.theme === 'dark';
      saveSettings();
      applyTheme();
      if (state.activeMeetingId) {
        const m = state.meetings.find(x => x.id === state.activeMeetingId);
        if (m) {
          $('detail-iframe').srcdoc = buildIframeHtml(m.htmlContent);
          updateIframeDarkToggleUI();
        }
      }
    });
    $('btn-iframe-dark-toggle').addEventListener('click', () => {
      state.settings.iframeDark = !state.settings.iframeDark;
      saveSettings();
      const m = state.meetings.find(x => x.id === state.activeMeetingId);
      if (m) $('detail-iframe').srcdoc = buildIframeHtml(m.htmlContent);
      updateIframeDarkToggleUI();
    });
    $('btn-open-upload').addEventListener('click', () => openUploadModal(null));
    $('btn-open-digest').addEventListener('click', openDigestModal);
    $('btn-open-settings').addEventListener('click', openSettingsModal);

    // Upload Modal
    $('btn-close-upload').addEventListener('click', closeUploadModal);
    $('btn-cancel-upload').addEventListener('click', closeUploadModal);
    $('upload-tab-files').addEventListener('click', () => switchUploadTab('files'));
    $('upload-tab-paste').addEventListener('click', () => switchUploadTab('paste'));

    const dropzone = $('upload-dropzone');
    const fileInput = $('file-input-multi');
    const folderInput = $('file-input-folder');

    $('btn-pick-files').addEventListener('click', (e) => { e.stopPropagation(); fileInput.click(); });
    $('btn-pick-folder').addEventListener('click', (e) => { e.stopPropagation(); folderInput.click(); });
    dropzone.addEventListener('click', () => fileInput.click());

    fileInput.addEventListener('change', () => {
      if (fileInput.files.length) handleIncomingFiles(fileInput.files);
      fileInput.value = '';
    });
    folderInput.addEventListener('change', () => {
      if (folderInput.files.length) handleIncomingFiles(folderInput.files);
      folderInput.value = '';
    });

    ['dragenter', 'dragover'].forEach(ev => {
      dropzone.addEventListener(ev, (e) => {
        e.preventDefault();
        dropzone.classList.add('dragover');
      });
    });
    ['dragleave', 'drop'].forEach(ev => {
      dropzone.addEventListener(ev, (e) => {
        e.preventDefault();
        dropzone.classList.remove('dragover');
      });
    });
    dropzone.addEventListener('drop', (e) => {
      if (e.dataTransfer?.files?.length) handleIncomingFiles(e.dataTransfer.files);
    });

    $('btn-confirm-upload').addEventListener('click', confirmStagingImport);
    $('btn-submit-paste').addEventListener('click', handlePasteSubmit);

    // Detail Modal
    $('btn-close-detail').addEventListener('click', closeDetailModal);
    $('btn-save-detail-meta').addEventListener('click', () => {
      const m = state.meetings.find(x => x.id === state.activeMeetingId);
      if (!m) return;
      m.aiTitle = $('detail-edit-title').value.trim() || m.aiTitle;
      m.date = $('detail-edit-date').value || m.date;
      saveMeetings();
      $('detail-modal-title').textContent = m.aiTitle;
      $('detail-modal-date').textContent = `${m.date} · ${m.fileName}`;
      renderAll();
      showToast('✅ 已更新會議標題與日期');
    });

    $('btn-detail-print').addEventListener('click', () => {
      const iframe = $('detail-iframe');
      if (iframe.contentWindow) {
        iframe.contentWindow.focus();
        iframe.contentWindow.print();
      }
    });

    $('btn-detail-download').addEventListener('click', () => {
      const m = state.meetings.find(x => x.id === state.activeMeetingId);
      if (!m) return;
      const blob = new Blob([m.htmlContent], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = m.fileName.replace(/\.txt$/i, '.html');
      a.click();
      URL.revokeObjectURL(url);
    });

    $('btn-detail-delete').addEventListener('click', () => {
      const m = state.meetings.find(x => x.id === state.activeMeetingId);
      if (!m) return;
      if (!confirm(`確定要刪除「${m.aiTitle} (${m.date})」這筆會議紀錄嗎？`)) return;
      state.meetings = state.meetings.filter(x => x.id !== m.id);
      saveMeetings();
      closeDetailModal();
      renderAll();
      showToast('🗑️ 已刪除會議紀錄');
    });

    // Todo Filter buttons
    document.querySelectorAll('.todo-filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.todoFilter = btn.dataset.filter;
        renderTodoView();
      });
    });

    // Digest Modal
    $('btn-close-digest').addEventListener('click', () => $('digest-modal').classList.remove('open'));
    $('btn-copy-digest').addEventListener('click', async () => {
      const md = window.MeetingParser.buildMonthlyDigestMarkdown(
        state.currentYear,
        state.currentMonth,
        getMonthMeetings(state.meetings)
      );
      try {
        await navigator.clipboard.writeText(md);
        showToast('📋 已複製本月總結 Markdown，可直接貼到 LINE 或 Email！');
      } catch {
        showToast('⚠️ 無法存取剪貼簿，請手動選取文字複製');
      }
    });

    // Backup Modal
    $('btn-close-settings').addEventListener('click', () => $('settings-modal').classList.remove('open'));
    $('btn-export-json').addEventListener('click', exportBackupJson);
    $('btn-import-json').addEventListener('click', () => $('input-import-json').click());
    $('input-import-json').addEventListener('change', (e) => {
      if (e.target.files?.[0]) importBackupJson(e.target.files[0]);
      e.target.value = '';
    });
    $('btn-reset-demo').addEventListener('click', () => {
      if (!confirm('確定要重設並重新載入專案資料夾的預設會議紀錄嗎？')) return;
      seedInitialMeetings();
      renderAll();
      $('settings-modal').classList.remove('open');
      showToast('🔄 已重新載入預設會議紀錄');
    });

    // Backdrop click & Escape key to close modals
    document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) backdrop.classList.remove('open');
      });
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-backdrop.open').forEach(m => m.classList.remove('open'));
      }
    });
  }

  // ==================== Init ====================
  document.addEventListener('DOMContentLoaded', () => {
    loadState();
    applyTheme();

    // 若當月沒有資料但平台有會議紀錄，自動切到最新一筆會議的月份
    const hasCurrentMonth = getMonthMeetings(state.meetings).length > 0;
    if (!hasCurrentMonth && state.meetings.length > 0) {
      const latest = [...state.meetings].sort((a, b) => b.date.localeCompare(a.date))[0];
      if (latest?.date && /^\d{4}-\d{2}/.test(latest.date)) {
        const [y, m] = latest.date.split('-').map(Number);
        state.currentYear = y;
        state.currentMonth = m;
      }
    }

    bindEvents();
    renderAll();
  });
})();
