/**
 * 會議紀錄解析器與本地智慧摘要引擎
 * 100% 離線本機解析（不呼叫任何外部 API、不消耗 Token）：
 * 自動從上傳的 HTML / 文字檔萃取日期、精簡日曆標題、重點摘要、決議與待辦事項。
 */
(function (global) {
  'use strict';

  const GENERIC_TITLES = new Set([
    '正式會議紀錄',
    '會議紀錄',
    '會議記錄',
    'meeting minutes',
    'meeting notes',
    'document',
    'untitled',
    '未命名'
  ]);

  const TAG_KEYWORDS = [
    { label: 'AI功能局', patterns: ['AI功能局', '教育局', '校園AI', '公文'] },
    { label: '童年漾診所', patterns: ['童年漾', '診所', '新竹院區', '新竹診所', '兒童成長'] },
    { label: '教育訓練', patterns: ['教育訓練', '新進人員', '新進同仁', '說明會'] },
    { label: '系統與AI', patterns: ['EIP', 'LINE OA', 'AI工具', 'AI化', '網站', '系統'] },
    { label: '營運策略', patterns: ['上市上櫃', '海外市場', '營運方向', '美國', '日本'] },
    { label: '產品開發', patterns: ['開發', '規格', '架構', '上線', '測試', 'Bug', '模型', 'BoneAge', '骨齡'] },
    { label: '業務行銷', patterns: ['新客', '舊客', '行銷', '拜訪', '業務', '提案', '客戶'] },
    { label: '行政人資', patterns: ['獎金', '制度', '權限', '行政', '人資'] }
  ];

  const CATEGORY_COLORS = [
    '#0F4C81', // Classic Navy
    '#0D9488', // Teal
    '#4F46E5', // Indigo
    '#D97706', // Amber
    '#E11D48', // Rose
    '#059669'  // Emerald
  ];

  function generateId(prefix = 'mtg') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function formatDateISO(year, month, day) {
    const y = Number(year);
    const m = Number(month);
    const d = Number(day);
    if (m < 1 || m > 12 || d < 1 || d > 31) return null;
    const dt = new Date(y, m - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null;
    return `${y}-${pad2(m)}-${pad2(d)}`;
  }

  /**
   * 從檔名或內文自動偵測會議日期
   */
  function detectDate(fileName = '', textContent = '', fallbackDate = null) {
    const now = new Date();
    const currentYear = now.getFullYear();

    const candidates = [fileName, textContent.slice(0, 600)];
    for (const source of candidates) {
      if (!source) continue;

      // 1. YYYY-MM-DD / YYYY/MM/DD / YYYY.MM.DD
      let m = source.match(/(20\d{2})[-/.年](\d{1,2})[-/.月](\d{1,2})/);
      if (m) {
        const iso = formatDateISO(m[1], m[2], m[3]);
        if (iso) return iso;
      }

      // 2. YYYYMMDD (e.g. 20261214)
      m = source.match(/(20\d{2})(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])/);
      if (m) {
        const iso = formatDateISO(m[1], m[2], m[3]);
        if (iso) return iso;
      }

      // 3. MMDD at start or surrounded by non-digits (e.g. 1214會議記錄.txt)
      m = source.match(/(?:^|\D)(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])(?:\D|$)/);
      if (m) {
        const iso = formatDateISO(currentYear, m[1], m[2]);
        if (iso) return iso;
      }

      // 4. M月D日 or M/D or M-D
      m = source.match(/(?:^|\D)(\d{1,2})[月/-](\d{1,2})日?(?:\D|$)/);
      if (m) {
        const iso = formatDateISO(currentYear, m[1], m[2]);
        if (iso) return iso;
      }
    }

    if (fallbackDate) return fallbackDate;
    return `${currentYear}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
  }

  /**
   * 檢查字串是否為 HTML；若為純文字則自動包裝成優雅的 HTML 格式
   */
  function ensureHtmlContent(rawText, fileName = '') {
    const trimmed = (rawText || '').trim();
    if (/<html[\s>]|<!doctype\s+html|<body[\s>]|<div[\s>]|<h[1-3][\s>]|<table[\s>]/i.test(trimmed)) {
      return trimmed;
    }

    const baseName = fileName.replace(/\.[^.]+$/, '') || '會議紀錄';
    const lines = trimmed.split(/\r?\n/);
    const bodyHtml = lines
      .map(line => {
        const esc = escapeHtml(line);
        if (!esc.trim()) return '<br>';
        if (/^#{1,3}\s+/.test(line)) {
          return `<h2>${escapeHtml(line.replace(/^#{1,3}\s+/, ''))}</h2>`;
        }
        if (/^[-*•]\s+/.test(line)) {
          return `<li>${escapeHtml(line.replace(/^[-*•]\s+/, ''))}</li>`;
        }
        return `<p>${esc}</p>`;
      })
      .join('\n');

    return `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="UTF-8">
<title>${escapeHtml(baseName)}</title>
<style>
  body { font-family: "Microsoft JhengHei", "Noto Sans TC", sans-serif; background: #f8fafc; color: #1e293b; margin: 0; padding: 32px; line-height: 1.8; }
  .container { max-width: 960px; margin: auto; background: #fff; padding: 36px; border-radius: 12px; box-shadow: 0 2px 16px rgba(15,23,42,.06); }
  h1 { color: #0F4C81; border-bottom: 3px solid #0F4C81; padding-bottom: 12px; margin-top: 0; }
  h2 { color: #0F4C81; border-left: 4px solid #0F4C81; padding-left: 10px; margin-top: 24px; }
  p { margin: 8px 0; }
  li { margin: 4px 0 4px 20px; }
</style>
</head>
<body>
  <div class="container">
    <h1>${escapeHtml(baseName)}</h1>
    ${bodyHtml}
  </div>
</body>
</html>`;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function cleanText(str) {
    return String(str || '').replace(/\s+/g, ' ').trim();
  }

  /**
   * 將長會議主題精簡為適合放在日曆格子上的「AI 摘要標題」
   */
  function condenseTitle(fullTopic, fileName = '') {
    let t = cleanText(fullTopic)
      .replace(/[。．.！!？?]+$/g, '')
      .replace(/^(會議主題|主題|標題)[:：\s]*/i, '')
      .trim();

    if (!t || GENERIC_TITLES.has(t.toLowerCase())) {
      const fromFile = cleanText(fileName.replace(/\.[^.]+$/, '').replace(/^\d{4,8}[-_\s]*/, ''));
      t = fromFile || '專案會議紀錄';
    }

    // 針對中文長標題做語意精簡（保留核心詞組，長度控制在 ~16 字以內）
    if (t.length > 18) {
      // 若有「暨」「與」「及」「—」「：」等連接詞，取核心前後段精簡組合
      const parts = t.split(/[暨與及—：:｜|]/).map(s => s.trim()).filter(Boolean);
      if (parts.length >= 2) {
        const p1 = parts[0].replace(/人員/g, '').replace(/說明會?$/g, '');
        const p2 = parts[1].split(/[、,，]/)[0].replace(/公司/g, '');
        const combined = `${p1}・${p2}`;
        if (combined.length <= 18) return combined;
        return combined.slice(0, 17) + '…';
      }
      return t.slice(0, 16) + '…';
    }
    return t;
  }

  /**
   * 解析 HTML 會議紀錄並自動產出結構化資料與 AI 摘要
   */
  function parseMeetingHtml(rawContent, fileName = '', overrideDate = null) {
    const htmlContent = ensureHtmlContent(rawContent, fileName);
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlContent, 'text/html');

    // 移除 style/script 以利純文字擷取
    const clone = doc.body ? doc.body.cloneNode(true) : document.createElement('div');
    clone.querySelectorAll('script, style').forEach(el => el.remove());
    const plainText = cleanText(clone.textContent || '');

    // 1. 偵測日期
    const date = overrideDate || detectDate(fileName, plainText);

    // 2. 偵測完整主題 (fullTitle) 與精簡日曆標題 (aiTitle)
    let fullTitle = '';
    const headerP = doc.querySelector('.header p, header p');
    const h1 = doc.querySelector('h1');
    const docTitle = doc.querySelector('title');

    // 優先檢查「會議主題」區塊
    const headings = Array.from(doc.querySelectorAll('h2, h3'));
    for (const h of headings) {
      if (/會議主題|主題|議題/i.test(h.textContent)) {
        const nextP = h.nextElementSibling;
        if (nextP && cleanText(nextP.textContent)) {
          fullTitle = cleanText(nextP.textContent);
          break;
        }
      }
    }

    if (!fullTitle && headerP && cleanText(headerP.textContent)) {
      fullTitle = cleanText(headerP.textContent);
    }
    if (!fullTitle && h1 && !GENERIC_TITLES.has(cleanText(h1.textContent).toLowerCase())) {
      fullTitle = cleanText(h1.textContent);
    }
    if (!fullTitle && docTitle && !GENERIC_TITLES.has(cleanText(docTitle.textContent).toLowerCase())) {
      fullTitle = cleanText(docTitle.textContent);
    }
    if (!fullTitle) {
      fullTitle = cleanText(fileName.replace(/\.[^.]+$/, '')) || '會議紀錄';
    }

    const aiTitle = condenseTitle(fullTitle, fileName);

    // 3. 萃取重點摘要 (summaryPoints)
    const summaryPoints = [];
    const sections = Array.from(doc.querySelectorAll('.section, section'));
    const findSectionByTitle = (regex) => {
      for (const sec of sections) {
        const h = sec.querySelector('h2, h3');
        if (h && regex.test(h.textContent)) return sec;
      }
      // fallback: look for heading without .section wrapper
      for (const h of headings) {
        if (regex.test(h.textContent)) return h.parentElement;
      }
      return null;
    };

    const summarySec = findSectionByTitle(/重點摘要|摘要|重點|討論內容|概要/i);
    if (summarySec) {
      const subHeadings = Array.from(summarySec.querySelectorAll('h3'));
      if (subHeadings.length > 0) {
        subHeadings.forEach(sh => {
          const title = cleanText(sh.textContent);
          const nextUl = sh.nextElementSibling;
          if (nextUl && nextUl.tagName === 'UL') {
            const firstItems = Array.from(nextUl.querySelectorAll('li'))
              .slice(0, 2)
              .map(li => cleanText(li.textContent).replace(/[。．.]$/, ''));
            if (firstItems.length) {
              summaryPoints.push(`${title}：${firstItems.join('；')}`);
            }
          }
        });
      } else {
        Array.from(summarySec.querySelectorAll('li, p'))
          .slice(0, 5)
          .forEach(el => {
            const txt = cleanText(el.textContent);
            if (txt && txt !== fullTitle) summaryPoints.push(txt);
          });
      }
    }

    if (summaryPoints.length === 0) {
      Array.from(doc.querySelectorAll('li'))
        .slice(0, 4)
        .forEach(li => {
          const txt = cleanText(li.textContent);
          if (txt.length > 4) summaryPoints.push(txt);
        });
    }

    // 4. 萃取決議事項 (decisions)
    const decisions = [];
    const decisionSec = findSectionByTitle(/決議|結論|共識/i);
    if (decisionSec) {
      Array.from(decisionSec.querySelectorAll('li')).forEach(li => {
        const txt = cleanText(li.textContent);
        if (txt) decisions.push(txt);
      });
    }

    // 5. 萃取待辦事項 (actionItems) — 整合「後續待辦事項」與「負責人及預計完成日期」表格
    const actionMap = new Map();
    const tables = Array.from(doc.querySelectorAll('table'));

    tables.forEach(table => {
      const headers = Array.from(table.querySelectorAll('th')).map(th => cleanText(th.textContent));
      const rows = Array.from(table.querySelectorAll('tbody tr'));
      const isTodoTable = headers.some(h => /項目|待辦|任務|事項/i.test(h));
      const hasOwner = headers.some(h => /負責|承辦|窗口/i.test(h));
      const hasStatus = headers.some(h => /狀態|進度/i.test(h));
      const hasDue = headers.some(h => /日期|期限|完成/i.test(h));

      if (isTodoTable && (hasOwner || hasStatus || hasDue)) {
        rows.forEach(tr => {
          const cells = Array.from(tr.querySelectorAll('td')).map(td => cleanText(td.textContent));
          if (!cells.length || !cells[0]) return;

          const itemTitle = cells[0];
          const normalizedKey = itemTitle.replace(/^[全學]校/, '學校').slice(0, 6);

          let status = '待執行';
          let owner = '';
          let dueDate = '';

          headers.forEach((h, idx) => {
            const val = cells[idx] || '';
            if (/狀態|進度/i.test(h)) status = val || '待執行';
            if (/負責|承辦|窗口/i.test(h)) owner = val;
            if (/日期|期限|完成/i.test(h)) dueDate = val;
          });

          if (actionMap.has(normalizedKey)) {
            const existing = actionMap.get(normalizedKey);
            if (owner) existing.owner = owner;
            if (dueDate) existing.dueDate = dueDate;
            if (hasStatus && status) existing.status = status;
          } else {
            actionMap.set(normalizedKey, {
              id: generateId('todo'),
              title: itemTitle,
              owner: owner || '待指派',
              dueDate: dueDate || '待確認',
              status,
              done: /已完成|完成|done/i.test(status)
            });
          }
        });
      }
    });

    // 若沒有待辦表格，嘗試從「主管交辦」或「待辦」區塊的清單萃取
    if (actionMap.size === 0) {
      const assignSec = findSectionByTitle(/交辦|待辦|Action|To-?Do/i);
      if (assignSec) {
        Array.from(assignSec.querySelectorAll('li')).slice(0, 8).forEach(li => {
          const txt = cleanText(li.textContent);
          if (txt) {
            actionMap.set(txt, {
              id: generateId('todo'),
              title: txt,
              owner: '待指派',
              dueDate: '待確認',
              status: '待執行',
              done: false
            });
          }
        });
      }
    }

    const actionItems = Array.from(actionMap.values());

    // 6. 萃取待確認備註 (.note)
    const pendingNotes = Array.from(doc.querySelectorAll('.note'))
      .map(el => cleanText(el.textContent).replace(/^待確認事項[:：\s]*/, ''))
      .filter(Boolean);

    // 7. 自動標籤分類 (tags)
    const tags = [];
    TAG_KEYWORDS.forEach(group => {
      if (group.patterns.some(p => plainText.includes(p))) {
        tags.push(group.label);
      }
    });
    if (tags.length === 0) tags.push('一般會議');

    // 8. 分配代表色
    const colorIdx = Math.abs(
      Array.from(tags[0]).reduce((acc, ch) => acc + ch.charCodeAt(0), 0)
    ) % CATEGORY_COLORS.length;

    return {
      id: generateId('mtg'),
      fileName: fileName || `${date}_會議紀錄.html`,
      date,
      aiTitle,
      fullTitle,
      summaryPoints,
      decisions,
      actionItems,
      pendingNotes,
      tags: tags.slice(0, 4),
      color: CATEGORY_COLORS[colorIdx],
      htmlContent,
      plainText,
      aiSource: 'local', // 'local' | 'gemini'
      createdAt: new Date().toISOString()
    };
  }

  /**
   * 產生本月工作總結 (Markdown 格式，可一鍵複製貼到 LINE / Email)
   */
  function buildMonthlyDigestMarkdown(year, month, meetings) {
    const ym = `${year} 年 ${month} 月`;
    const sorted = [...meetings].sort((a, b) => a.date.localeCompare(b.date));
    const allTodos = sorted.flatMap(m => (m.actionItems || []).map(t => ({ ...t, meetingDate: m.date, meetingTitle: m.aiTitle })));
    const doneCount = allTodos.filter(t => t.done).length;
    const allDecisions = sorted.flatMap(m => (m.decisions || []).map(d => ({ text: d, date: m.date })));

    const lines = [
      `# ${ym} 會議紀錄與工作總覽`,
      `- **會議場次**：共 ${sorted.length} 場`,
      `- **待辦完成進度**：${doneCount} / ${allTodos.length} 項`,
      ``,
      `## 一、本月會議脈絡`,
      ...sorted.map(m => `- **${m.date}**｜${m.aiTitle}（${(m.tags || []).join('、')}）`),
      ``
    ];

    if (allDecisions.length) {
      lines.push(`## 二、重要決議事項`);
      allDecisions.forEach(d => lines.push(`- [${d.date.slice(5)}] ${d.text}`));
      lines.push(``);
    }

    if (allTodos.length) {
      lines.push(`## 三、待辦與追蹤事項`);
      allTodos.forEach(t => {
        const mark = t.done ? 'x' : ' ';
        lines.push(`- [${mark}] ${t.title}（負責人：${t.owner}｜預計：${t.dueDate}）`);
      });
    }

    return lines.join('\n');
  }

  global.MeetingParser = {
    generateId,
    detectDate,
    parseMeetingHtml,
    buildMonthlyDigestMarkdown,
    escapeHtml
  };
})(window);
