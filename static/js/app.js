/* HelpDesk L1 — логика панели оператора.
   Никаких зависимостей: чистый JS. Запуск — открыть index.html в браузере. */
(function () {
  "use strict";

  const DATA = window.DATA;
  const categories = DATA.categories;
  const employees = DATA.employees;
  const articles = DATA.articles;
  const initialQueue = DATA.initialQueue;
  const initialHistory = DATA.initialHistory;
  const workplaces = DATA.workplaces || [];

  const LS_KEY = "helpdesk_l1_state_v1";

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  const employeeById = new Map(employees.map((e) => [e.id, e]));
  const articleById = new Map(articles.map((a) => [a.id, a]));
  const workplaceById = new Map(workplaces.map((w) => [w.id, w]));

  /* ---------------- Утилиты ---------------- */

  const ESC_MAP = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, (ch) => ESC_MAP[ch]);
  }

  function initials(name) {
    return String(name || "")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w.charAt(0).toUpperCase())
      .join("");
  }

  function hueFor(str) {
    let hash = 0;
    for (let i = 0; i < String(str).length; i++) {
      hash = (hash * 31 + String(str).charCodeAt(i)) >>> 0;
    }
    return 188 + (hash % 118);
  }

  function avatar(emp, cls) {
    return '<div class="avatar ' + (cls || "") + '" style="--h:' + hueFor(emp.name) + '">' + esc(initials(emp.name)) + "</div>";
  }

  function employeeForCall(call) {
    return call && call.employeeId ? employeeById.get(call.employeeId) || null : null;
  }

  function workplaceForCall(call, emp) {
    if (!call) return null;
    if (call.workplaceOverride) return call.workplaceOverride;
    if (call.workplaceId) return workplaceById.get(call.workplaceId) || null;
    if (call.workplaceMissing) return null;
    if (emp) {
      return workplaceById.get("wp-" + emp.id) || {
        id: "wp-emp-" + emp.id,
        pc: emp.pc,
        ip: emp.ip,
        os: emp.os,
        room: emp.room,
        company: emp.company
      };
    }
    return null;
  }

  function callReady(call) {
    return !!(call && call.employeeId && !call.workplaceMissing);
  }

  function callEmployeeName(call) {
    const emp = employeeForCall(call);
    return emp ? emp.name : "Номер не определён";
  }

  function workplaceShort(wp) {
    return wp ? wp.pc + " · " + wp.ip : "Рабочее место не определено";
  }

  function employeeOptionsHTML(selectedId) {
    const groups = new Map();
    employees
      .slice()
      .sort((a, b) => a.name.localeCompare(b.name, "ru"))
      .forEach(function (emp) {
        if (!groups.has(emp.company)) groups.set(emp.company, []);
        groups.get(emp.company).push(emp);
      });
    let html = '<option value="">Выберите сотрудника из AD…</option>';
    groups.forEach(function (list, company) {
      html += '<optgroup label="' + esc(company) + '">';
      list.forEach(function (emp) {
        html += '<option value="' + esc(emp.id) + '"' + (emp.id === selectedId ? " selected" : "") + ">" +
          esc(emp.name) + " · " + esc(emp.position) + "</option>";
      });
      html += "</optgroup>";
    });
    return html;
  }

  function workplaceOptionsHTML(selectedId) {
    let html = '<option value="">Выберите рабочее место из GLPI…</option>';
    workplaces.forEach(function (wp) {
      html += '<option value="' + esc(wp.id) + '"' + (wp.id === selectedId ? " selected" : "") + ">" +
        esc(wp.pc + " · " + wp.ip + " · каб. " + wp.room) + "</option>";
    });
    return html;
  }

  function itiliumStatus(record) {
    return record.itiliumStatus || (record.result === "resolved" ? "closed" : "open");
  }

  function nextTicketNumber() {
    let max = 24856978;
    state.history.forEach(function (record) {
      const digits = String(record.ticket || "").replace(/\D/g, "");
      if (digits.length >= 9) max = Math.max(max, Number(digits.slice(1)));
    });
    return "SD0" + String(max + 1);
  }

  const pad = (n) => String(n).padStart(2, "0");

  function fmtTimer(seconds) {
    const total = Math.max(0, Math.floor(seconds || 0));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    return h > 0 ? h + ":" + pad(m) + ":" + pad(s) : pad(m) + ":" + pad(s);
  }

  function fmtWait(ms) {
    return fmtTimer(Math.floor(Math.max(0, ms) / 1000));
  }

  function fmtShortDateTime(ts) {
    const d = new Date(ts);
    const now = new Date();
    const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const time = pad(d.getHours()) + ":" + pad(d.getMinutes());
    if (sameDay(d, now)) return "Сегодня, " + time;
    if (sameDay(d, yesterday)) return "Вчера, " + time;
    return pad(d.getDate()) + "." + pad(d.getMonth() + 1) + "." + d.getFullYear() + ", " + time;
  }

  function fmtFullDateTime(ts) {
    const d = new Date(ts);
    return pad(d.getDate()) + "." + pad(d.getMonth() + 1) + "." + d.getFullYear() + ", " + pad(d.getHours()) + ":" + pad(d.getMinutes());
  }

  function startOfToday() {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }

  function plural(n, one, few, many) {
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return one;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return few;
    return many;
  }

  /* ---------------- Иконки ---------------- */

  function svg(paths, extra) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"' + (extra || "") + ">" + paths + "</svg>";
  }

  const ICONS = {
    queue: svg('<path d="M16 2v6h6"/><path d="m14 8 8-8"/><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z"/>'),
    headset: svg('<path d="M4 13a8 8 0 0 1 16 0"/><path d="M4 13v3a2 2 0 0 0 2 2h1v-5H6a2 2 0 0 0-2 2Z"/><path d="M20 13v3a2 2 0 0 1-2 2h-1v-5h1a2 2 0 0 1 2 2Z"/><path d="M17 18v1a2 2 0 0 1-2 2h-3"/>'),
    history: svg('<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 3v6h6"/><path d="M12 7v5l3 2"/>'),
    book: svg('<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/>'),
    user: svg('<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>'),
    monitor: svg('<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>'),
    check: svg('<path d="M20 6 9 17l-5-5"/>'),
    checkCircle: svg('<circle cx="12" cy="12" r="9"/><path d="m8.5 12.2 2.4 2.4 4.6-5"/>'),
    copy: svg('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>'),
    search: svg('<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>'),
    x: svg('<path d="M18 6 6 18M6 6l12 12"/>'),
    chevron: svg('<path d="m6 9 6 6 6-6"/>'),
    clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    transfer: svg('<path d="M4 7h13"/><path d="m14 4 3 3-3 3"/><path d="M20 17H7"/><path d="m10 14-3 3 3 3"/>'),
    endCall: svg('<path d="M10.7 14.7a16 16 0 0 0 3.6 2.2"/><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-5.9-5.8"/><path d="M2.1 4.2A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9"/><path d="m2 2 20 20"/>'),
    phone: svg('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z"/>'),
    note: svg('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>'),
    alert: svg('<path d="M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17h.01"/>'),
    xCircle: svg('<circle cx="12" cy="12" r="9"/><path d="m15 9-6 6M9 9l6 6"/>'),
    arrowRight: svg('<path d="M5 12h14M13 6l6 6-6 6"/>'),
    lightbulb: svg('<path d="M9 18h6M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.4 1 2.3h6c0-.9.4-1.8 1-2.3A7 7 0 0 0 12 2Z"/>'),
    inbox: svg('<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5.1 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.7 4H7.3a2 2 0 0 0-1.8 1.1Z"/>'),
    network: svg('<rect x="2" y="3" width="6" height="5" rx="1"/><rect x="16" y="3" width="6" height="5" rx="1"/><rect x="9" y="16" width="6" height="5" rx="1"/><path d="M5 8v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8M12 14v2"/>'),
    shield: svg('<path d="M12 2 4 5v6c0 5 3.4 8.6 8 11 4.6-2.4 8-6 8-11V5l-8-3Z"/><path d="m8.8 12 2.2 2.2 4.3-4.6"/>'),
    wifi: svg('<path d="M5 12.5a10 10 0 0 1 14 0"/><path d="M8.5 16a5 5 0 0 1 7 0"/><path d="M12 19.5h.01"/>'),
    dialpad: svg('<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 8h.01M12 8h.01M16 8h.01M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01"/>'),
    dashboard: svg('<path d="M3 3v18h18"/><path d="m7 14 4-4 3 3 5-6"/>'),
    users: svg('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9"/><path d="M16 3.1a4 4 0 0 1 0 7.8"/>'),
    pause: svg('<circle cx="12" cy="12" r="9"/><path d="M10 9v6M14 9v6"/>'),
    play: svg('<circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4V8Z"/>'),
    phoneOut: svg('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z"/><path d="M15 4h6M18 1v6"/>'),
    star: svg('<path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6-5.4-2.9-5.4 2.9 1-6L3.2 9.4l6.1-.9L12 3Z"/>')
  };

  /* ---------------- Состояние ---------------- */

  function loadSaved() {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : null;
    } catch (err) {
      return null;
    }
  }

  const saved = loadSaved();
  const savedPanel = saved && (saved.panel === "duty" || saved.panel === "manager") ? saved.panel : "operator";
  const savedTheme = saved && saved.theme === "light" ? "light" : "dark";
  const savedSimulation = saved && typeof saved.simulation === "boolean" ? saved.simulation : true;

  function seedDutyEvents() {
    const now = Date.now();
    return [
      { id: "ev-1", at: now - 2 * 60 * 1000, kind: "online", title: "Елена Титова вышла на линию", note: "1 линия · готова к звонкам" },
      { id: "ev-2", at: now - 5 * 60 * 1000, kind: "call", title: "Павел Ермаков принял входящий", note: "Почта — внешние адреса" },
      { id: "ev-3", at: now - 12 * 60 * 1000, kind: "pause", title: "Пауза: Ольга Ким", note: "Обед" },
      { id: "ev-4", at: now - 18 * 60 * 1000, kind: "call", title: "Марина Белова приняла входящий", note: "1С — файл лицензии" }
    ];
  }

  const state = {
    panel: savedPanel,
    theme: savedTheme,
    view: savedPanel === "duty" ? "duty" : savedPanel === "manager" ? "dashboard" : "queue",
    queue: initialQueue.map((c) => Object.assign({}, c)),
    history:
      saved && Array.isArray(saved.history) && saved.history.length
        ? saved.history
        : initialHistory.map((h) => Object.assign({}, h)),
    selectedId: null,
    active: null,
    status: "ready",
    simulation: savedSimulation,
    sound: true,
    expandedHistoryId: null,
    historyQuery: "",
    historyFilter: "all",
    kbQuery: "",
    kbCategory: "Все",
    kbViews: saved && saved.kbViews ? saved.kbViews : {},
    dutyOperators: (DATA.operators || []).map(function (op) {
      return Object.assign({}, op, { current: op.current ? Object.assign({}, op.current) : null });
    }),
    dutyEvents: seedDutyEvents(),
    requests: (DATA.requests || []).map(function (r) { return Object.assign({}, r); }),
    reqFilter: "all",
    pauseTargetId: null,
    pauseReason: "",
    analyticsPeriod: "today",
    dialNumber: "",
    modal: null,
    articleId: null,
    endResult: null,
    endComment: "",
    transferTo: null,
    transferCallId: null,
    editWorkplace: false,
    editPc: "",
    editIp: "",
    toasts: []
  };

  function persist() {
    try {
      localStorage.setItem(
        LS_KEY,
        JSON.stringify({
          history: state.history,
          kbViews: state.kbViews,
          theme: state.theme,
          panel: state.panel,
           simulation: state.simulation
        })
      );
    } catch (err) {
      /* localStorage может быть недоступен — работаем без сохранения */
    }
  }

  const TRANSFER_TARGETS = [
    { id: "l2-net", name: "Л2 · Сеть и VPN", person: "Дмитрий Орлов", hint: "VPN, маршрутизация, доступ в интернет" },
    { id: "l2-1c", name: "Л2 · 1С", person: "Марина Белова", hint: "1С, лицензии, обмены и обновления" },
    { id: "l2-hw", name: "Л2 · Оборудование", person: "Сергей Гусев", hint: "Печать, рабочие станции, периферия" },
    { id: "l2-sec", name: "Л2 · Информационная безопасность", person: "Ольга Ким", hint: "Доступы, инциденты ИБ, сертификаты" }
  ];

  const NOTE_TEMPLATES = [
    "Проверил подключение к сети",
    "Попросил перезагрузить компьютер",
    "Сбросил пароль после верификации",
    "Передал на вторую линию",
    "Абонент подтвердил, что проблема решена"
  ];

  const STATUS_MAP = {
    ready: { text: "Готова к звонкам", cls: "" },
    break: { text: "Перерыв", cls: "break" },
    dnd: { text: "Не беспокоить", cls: "dnd" }
  };

  const OP_STATUS = {
    online: { label: "На линии", cls: "online" },
    busy: { label: "На звонке", cls: "busy" },
    pause: { label: "Пауза", cls: "pause" },
    offline: { label: "Не на линии", cls: "offline" }
  };

  const PANEL_TITLES = {
    operator: "панель оператора",
    duty: "панель дежурного",
    manager: "панель руководителя"
  };

  const PAUSE_REASONS = ["Обед", "Перерыв 15 минут", "Технические работы", "Обучение", "Совещание"];

  const DIAL_KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"];

  /* ---------------- Тосты ---------------- */

  let toastSeq = 0;

  function addToast(opts) {
    const id = "t" + ++toastSeq;
    state.toasts.push({
      id: id,
      kind: opts.kind || "info",
      title: opts.title || "",
      text: opts.text || "",
      callId: opts.callId || null
    });
    renderToasts();
    window.setTimeout(function () {
      dismissToast(id);
    }, opts.duration || 6500);
  }

  function dismissToast(id) {
    const before = state.toasts.length;
    state.toasts = state.toasts.filter((t) => t.id !== id);
    if (state.toasts.length !== before) renderToasts();
  }

  function toastIcon(kind) {
    if (kind === "incoming") return ICONS.phone;
    if (kind === "success") return ICONS.checkCircle;
    if (kind === "warn") return ICONS.alert;
    return ICONS.lightbulb;
  }

  function renderToasts() {
    const root = $("#toasts");
    if (!root) return;
    root.innerHTML = state.toasts
      .map(function (t) {
        return (
          '<div class="toast ' + t.kind + '">' +
          '<div class="t-icon">' + toastIcon(t.kind) + "</div>" +
          '<div class="t-main"><strong>' + esc(t.title) + "</strong><span>" + esc(t.text) + "</span></div>" +
          '<div class="t-actions">' +
          (t.callId
            ? '<button class="t-btn" data-action="toast-go" data-call="' + esc(t.callId) + '" data-toast="' + t.id + '">Показать</button>'
            : "") +
          '<button class="t-dismiss" data-action="dismiss-toast" data-toast="' + t.id + '" aria-label="Закрыть">' + ICONS.x + "</button>" +
          "</div></div>"
        );
      })
      .join("");
  }

  /* ---------------- Звук ---------------- */

  let audioCtx = null;

  function playRing() {
    if (!state.sound) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audioCtx = audioCtx || new Ctx();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const now = audioCtx.currentTime;
      [0, 0.3].forEach(function (offset, index) {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.value = index === 0 ? 880 : 660;
        gain.gain.setValueAtTime(0.0001, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.1, now + offset + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.22);
        osc.connect(gain).connect(audioCtx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.26);
      });
    } catch (err) {
      /* звук недоступен до первого действия пользователя — молча игнорируем */
    }
  }

  /* ---------------- Подбор базы знаний ---------------- */

  function stripHtml(html) {
    return String(html || "").replace(/<[^>]*>/g, " ");
  }

  function articleViews(article) {
    return article.views + (state.kbViews[article.id] || 0);
  }

  function searchArticles(query) {
    const q = String(query || "").trim().toLowerCase();
    if (!q) return articles.slice();
    const words = q.split(/\s+/).filter(Boolean);
    const scored = [];
    articles.forEach(function (article) {
      const title = article.title.toLowerCase();
      const tags = article.tags.join(" ").toLowerCase();
      const hay = (
        article.title + " " + article.summary + " " + article.category + " " +
        article.tags.join(" ") + " " + article.keywords + " " + stripHtml(article.body)
      ).toLowerCase();
      if (!words.every((w) => hay.indexOf(w) !== -1)) return;
      let score = 0;
      words.forEach(function (w) {
        if (title.indexOf(w) !== -1) score += 5;
        if (tags.indexOf(w) !== -1) score += 2;
        if (article.category.toLowerCase().indexOf(w) !== -1) score += 2;
      });
      scored.push({ article: article, score: score });
    });
    scored.sort((a, b) => b.score - a.score);
    return scored.map((s) => s.article);
  }

  function popularArticles(limit) {
    return articles
      .slice()
      .sort((a, b) => articleViews(b) - articleViews(a))
      .slice(0, limit || 3);
  }

  /* ---------------- Рендер: каркас ---------------- */

  function navButton(view, icon, label, badge) {
    return (
      '<button class="nav-item ' + (state.view === view ? "active" : "") + '" data-action="nav" data-view="' + view + '" title="' + label + '" aria-label="' + label + '">' +
      icon +
      '<span class="nav-label">' + label + "</span>" +
      (badge || "") +
      "</button>"
    );
  }

  function navActionButton(action, icon, label) {
    return (
      '<button class="nav-item" data-action="' + action + '" title="' + label + '" aria-label="' + label + '">' +
      icon +
      '<span class="nav-label">' + label + "</span>" +
      "</button>"
    );
  }

  function renderNav() {
    const root = $("#nav");
    if (!root) return;
    const queueBadge = '<span class="nav-badge' + (state.queue.length ? "" : " quiet") + '">' + state.queue.length + "</span>";
    const callBadge = state.active ? '<span class="nav-badge live">LIVE</span>' : "";
    const opsOnline = state.dutyOperators.filter((o) => o.status === "online" || o.status === "busy").length;
    const opsBadge = '<span class="nav-badge">' + opsOnline + "/" + state.dutyOperators.length + "</span>";
    const reqOpen = (state.requests || []).filter(function (r) { return !r.assignee && r.state !== "done"; }).length;
    const reqBadge = reqOpen ? '<span class="nav-badge">' + reqOpen + "</span>" : "";

    let html = "";

    if (state.panel === "duty") {
      html =
        '<div class="nav-section-label">Дежурство</div>' +
        navButton("duty", ICONS.users, "Обзор смены", opsBadge) +
        navButton("queue", ICONS.queue, "Очередь звонков", queueBadge) +
        '<div class="nav-section-label">Справка</div>' +
        navButton("history", ICONS.history, "История обращений", "") +
        navButton("kb", ICONS.book, "База знаний", "");
    } else if (state.panel === "manager") {
      html =
        '<div class="nav-section-label">Аналитика</div>' +
        navButton("dashboard", ICONS.dashboard, "Дашборд", "") +
        '<div class="nav-section-label">Справка</div>' +
        navButton("history", ICONS.history, "История обращений", "");
    } else {
      html =
        '<div class="nav-section-label">Линия</div>' +
        navButton("queue", ICONS.queue, "Очередь звонков", queueBadge) +
        navButton("call", ICONS.headset, "Активный звонок", callBadge) +
        navActionButton("open-dial", ICONS.dialpad, "Набрать номер") +
        '<div class="nav-section-label">Работа</div>' +
        navButton("requests", ICONS.inbox, "Обращения", reqBadge) +
        '<div class="nav-section-label">Справка</div>' +
        navButton("history", ICONS.history, "История обращений", "") +
        navButton("kb", ICONS.book, "База знаний", "");
    }

    root.innerHTML = html;
  }

  function applyTheme() {
    const light = state.theme === "light";
    document.documentElement.setAttribute("data-theme", light ? "light" : "dark");
    const btn = $("#theme-toggle");
    if (btn) {
      btn.classList.toggle("light", light);
      btn.setAttribute("aria-label", light ? "Включить тёмную тему" : "Включить светлую тему");
      btn.title = light ? "Тёмная тема" : "Светлая тема";
    }
  }

  function renderChrome() {
    const status = state.active ? { text: "На линии", cls: "busy" } : STATUS_MAP[state.status] || STATUS_MAP.ready;
    const statusEl = $("#operator-status-text");
    if (statusEl) {
      statusEl.textContent = status.text;
      statusEl.className = status.cls;
    }
    const select = $("#status-select");
    if (select && select.value !== state.status) select.value = state.status;

    const panelSelect = $("#panel-select");
    if (panelSelect && panelSelect.value !== state.panel) panelSelect.value = state.panel;
    if (panelSelect) {
      panelSelect.disabled = !!state.active;
      panelSelect.title = state.active ? "Завершите активный звонок, чтобы сменить панель" : "Выбор панели";
    }

    const live = $("#live-indicator");
    const liveLabel = $("#live-label");
    if (live && liveLabel) {
      live.classList.toggle("paused", !state.simulation);
      liveLabel.textContent = state.simulation ? "Автоприём включён" : "Автоприём на паузе";
      live.title = state.simulation ? "Входящие приходят автоматически. Нажмите, чтобы поставить на паузу" : "Автоприём на паузе. Нажмите, чтобы включить";
    }

    const soundBtn = $("#sound-toggle");
    if (soundBtn) {
      soundBtn.classList.toggle("muted", !state.sound);
      soundBtn.setAttribute("aria-label", state.sound ? "Выключить звук" : "Включить звук");
      soundBtn.title = state.sound ? "Звук включён" : "Звук выключен";
    }

    document.title =
      (state.queue.length ? "(" + state.queue.length + ") " : "") +
      "Техническая поддержка ЭН+ Диджитал — " +
      (PANEL_TITLES[state.panel] || PANEL_TITLES.operator);
  }

  function renderStats() {
    const today = state.history.filter((h) => h.startedAt >= startOfToday());
    const taken = today.filter((h) => h.result !== "missed").length;
    const resolved = today.filter((h) => h.result === "resolved").length;
    const withDuration = today.filter((h) => h.duration > 0);
    const avg = withDuration.length
      ? Math.round(withDuration.reduce((sum, h) => sum + h.duration, 0) / withDuration.length)
      : 0;

    const takenEl = $("#stat-taken");
    const resolvedEl = $("#stat-resolved");
    const avgEl = $("#stat-avg");
    if (takenEl) takenEl.textContent = taken;
    if (resolvedEl) resolvedEl.textContent = resolved;
    if (avgEl) avgEl.textContent = avg ? fmtTimer(avg) : "—";
  }

  /* ---------------- Рендер: очередь ---------------- */

  function sortedQueue() {
    return state.queue.slice().sort(function (a, b) {
      return a.waitingSince - b.waitingSince;
    });
  }

  function queueItemHTML(call) {
    const emp = employeeForCall(call);
    const wp = workplaceForCall(call, emp);
    const selected = state.selectedId === call.id;
    const waitSec = Math.floor((Date.now() - call.waitingSince) / 1000);
    const late = waitSec > 600;
    const title = emp ? emp.name : "Номер не определён";
    const subtitle = emp ? emp.position + " · " + emp.company : call.phone;

    return (
      '<button class="queue-item' + (selected ? " selected" : "") + (emp ? "" : " unknown") + '" data-action="select-call" data-id="' + esc(call.id) + '">' +
      '<div class="qi-top">' +
      (emp ? avatar(emp) : '<div class="avatar avatar-unknown" aria-hidden="true">?</div>') +
      '<div class="qi-name"><strong>' + esc(title) + "</strong><span>" + esc(subtitle) + "</span></div>" +
      '<span class="qi-wait' + (late ? " late" : "") + '" data-since="' + call.waitingSince + '">' + fmtWait(Date.now() - call.waitingSince) + "</span>" +
      "</div>" +
      '<div class="qi-meta">' +
      (emp ? "" : '<span class="chip mono">' + esc(call.phone) + "</span>") +
      '<span class="chip mono' + (wp ? "" : " warn-chip") + '">' + (wp ? esc(wp.pc) : "GLPI · не определено") + "</span>" +
      (emp && emp.vip ? '<span class="tag vip">VIP</span>' : "") +
      (call.attempts > 1 ? '<span class="tag repeat">Повторно</span>' : "") +
      '<span class="qi-source ' + (emp ? "ok" : "warn") + '">' + (emp ? ICONS.checkCircle : ICONS.alert) + (emp ? "AD · определён" : "AD · нужен выбор") + "</span>" +
      "</div></button>"
    );
  }

  function kvRow(label, value, mono) {
    return (
      '<div class="kv"><span>' + esc(label) + "</span><strong" + (mono ? ' class="mono"' : "") + ">" + value + "</strong></div>"
    );
  }

  function copyButton(value, label) {
    return (
      '<span class="copyable">' + value +
      '<button class="copy-btn" data-action="copy" data-copy="' + esc(value) + '" data-label="' + esc(label) + '" title="Скопировать" aria-label="Скопировать ' + esc(label) + '">' + ICONS.copy + "</button></span>"
    );
  }

  function ticketsHTML(emp, limit) {
    if (!emp) {
      return '<div class="kb-empty">Сначала выберите абонента — обращения подтянутся из 1С:ITILIUM.</div>';
    }
    const tickets = (emp.tickets || []).slice(0, limit || 3);
    if (!tickets.length) {
      return '<div class="kb-empty">Обращений не было — первичный контакт</div>';
    }
    return (
      '<div class="ticket-list">' +
      tickets
        .map(function (t) {
          const open = t.state === "open";
          return (
            '<div class="ticket ' + (open ? "open" : "closed") + '">' +
            '<div class="ticket-main">' +
            '<div class="ticket-line"><span class="ticket-no">' + esc(t.number) + "</span><span>" + esc(t.date) + "</span></div>" +
            "<strong>" + esc(t.topic) + "</strong>" +
            "</div>" +
            '<span class="tag ' + (open ? "open" : "closed") + '">' + (open ? "Открыто" : "Закрыто") + "</span>" +
            "</div>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  function kbMiniHTML(article) {
    return (
      '<button class="kb-mini" data-action="open-article" data-id="' + esc(article.id) + '">' +
      '<span class="kb-mini-icon">' + ICONS.book + "</span>" +
      '<span class="kb-mini-main"><strong>' + esc(article.title) + "</strong><span>" + esc(article.category) + " · обновлено " + esc(article.updated) + "</span></span>" +
      '<span class="go">' + ICONS.arrowRight + "</span></button>"
    );
  }

  function identifyBannerHTML(call, emp) {
    const wp = workplaceForCall(call, emp);
    const ok = !!emp && !!wp;
    let text;
    if (ok) {
      text = "Абонент определён автоматически: внутренний " + esc(emp.ext) + " → Active Directory · " + esc(emp.pc) + " · " + esc(emp.ip) + '. <span>Совпадение 100%</span>';
    } else if (!emp) {
      text = "Номер не определён. Выберите сотрудника из Active Directory, чтобы открыть карточку абонента.";
    } else {
      text = "Рабочее место не определено автоматически. Укажите его из GLPI — данные подтянутся в карточку.";
    }
    return (
      '<div class="identify' + (ok ? "" : " warn-identify") + '">' + (ok ? ICONS.shield : ICONS.alert) +
      "<div>" + text + "</div></div>"
    );
  }

  function employeeCardHTML(call, emp) {
    if (!emp) {
      return (
        '<section class="card"><div class="card-title">' + ICONS.user + "Абонент" +
        '<span class="spacer"></span><span class="chip warn-chip">AD</span></div>' +
        '<div class="field-block"><label class="field-label" for="ad-employee-select">Сотрудник по Active Directory</label>' +
        '<select class="input select-input" id="ad-employee-select">' + employeeOptionsHTML("") + "</select></div>" +
        '<div class="hint-inline">Выберите компанию и сотрудника — ФИО, телефон и подразделение подтянутся из AD.</div>' +
        kvRow("Входящий номер", esc(call.phone), true) +
        kvRow("Определение", "Номер не найден в AD", true) +
        "</section>"
      );
    }
    return (
      '<section class="card"><div class="card-title">' + ICONS.user + "Абонент" +
      '<span class="spacer"></span><span class="chip">AD</span></div>' +
      kvRow("Телефон", esc(emp.phone)) +
      kvRow("Добавочный", esc(emp.ext), true) +
      kvRow("E-mail", esc(emp.email)) +
      kvRow("Компания", esc(emp.company)) +
      kvRow("Должность", esc(emp.position)) +
      kvRow("Отдел", esc(emp.department)) +
      kvRow("Кабинет", esc(emp.room)) +
      "</section>"
    );
  }

  function workplaceCardHTML(call, emp) {
    const wp = workplaceForCall(call, emp);
    if (!wp) {
      return (
        '<section class="card"><div class="card-title">' + ICONS.monitor + "Рабочее место" +
        '<span class="spacer"></span><span class="chip warn-chip">GLPI</span></div>' +
        '<div class="field-block"><label class="field-label" for="glpi-workplace-select">Рабочее место из GLPI</label>' +
        '<select class="input select-input" id="glpi-workplace-select">' + workplaceOptionsHTML(call.workplaceId) + "</select></div>" +
        '<div class="hint-inline">Список активов загружен из GLPI. Выберите компьютер абонента.</div>' +
        (emp ? kvRow("Закреплено за сотрудником", esc(emp.pc) + " · " + esc(emp.ip), true) : "") +
        "</section>"
      );
    }
    return (
      '<section class="card"><div class="card-title">' + ICONS.monitor + "Рабочее место" +
      '<span class="spacer"></span><span class="chip">GLPI</span></div>' +
      kvRow("Компьютер", esc(wp.pc), true) +
      kvRow("IP-адрес", copyButton(esc(wp.ip), "IP-адрес"), true) +
      kvRow("Операционная система", esc(wp.os)) +
      kvRow("Кабинет", esc(wp.room || "—")) +
      kvRow("Компания", esc(wp.company || (emp ? emp.company : "—"))) +
      kvRow("Источник данных", "GLPI · CMDB", true) +
      "</section>"
    );
  }

  function detailHTML(call) {
    const emp = employeeForCall(call);
    const related = popularArticles(3);

    return (
      '<div class="detail-head">' +
      (emp ? avatar(emp, "avatar-lg") : '<div class="avatar avatar-lg avatar-unknown" aria-hidden="true">?</div>') +
      '<div class="detail-title"><h2>' + esc(emp ? emp.name : "Номер не определён") + "</h2>" +
      '<div class="role">' + (emp ? esc(emp.position) + " · " + esc(emp.company) : "Входящий номер " + esc(call.phone)) + "</div>" +
      '<div class="detail-badges">' +
      (emp && emp.vip ? '<span class="tag vip">VIP-абонент</span>' : "") +
      (call.attempts > 1 ? '<span class="tag repeat">Повторное обращение</span>' : "") +
      '<span class="chip mono">' + esc(call.phone) + "</span>" +
      '<span class="chip">' + esc(call.channel) + "</span>" +
      '<span class="chip">Ожидает ' + fmtWait(Date.now() - call.waitingSince) + "</span>" +
      "</div></div>" +
      '<button class="btn primary big" data-action="connect" data-id="' + esc(call.id) + '">' + ICONS.phone + "Подключиться</button>" +
      "</div>" +

      identifyBannerHTML(call, emp) +

      '<div class="detail-grid">' +
      employeeCardHTML(call, emp) +
      workplaceCardHTML(call, emp) +

      '<section class="card"><div class="card-title">' + ICONS.history + "История обращений" +
      '<span class="spacer"></span><span class="chip">1С:ITILIUM</span></div>' + ticketsHTML(emp, 3) + "</section>" +

      '<section class="card"><div class="card-title">' + ICONS.book + "Популярные статьи<span class=\"spacer\"></span>" +
      '<button class="btn ghost small" data-action="nav" data-view="kb">Все статьи</button></div>' +
      '<div class="kb-mini-list">' + related.map(kbMiniHTML).join("") + "</div></section>" +

      "</div>"
    );
  }

  function queueIdleHTML() {
    return (
      '<div class="queue-idle">' +
      '<span class="queue-idle-orb">' + ICONS.inbox + "</span>" +
      "<strong>Очередь пуста</strong>" +
      "<span>Новые входящие появятся здесь автоматически.</span>" +
      '<span class="queue-idle-state"><i></i>Линия на связи</span>' +
      "</div>"
    );
  }

  function idleDetailHTML() {
    const now = new Date();
    const time = pad(now.getHours()) + ":" + pad(now.getMinutes());
    return (
      '<div class="idle-panel">' +
      '<span class="idle-orb">' + ICONS.headset + "</span>" +
      "<h2>На линии тихо</h2>" +
      "<p>Очередь пуста, активных звонков нет. Самое время проверить базу знаний или историю обращений.</p>" +
      '<div class="idle-actions">' +
      '<button class="btn" data-action="nav" data-view="kb">' + ICONS.book + "База знаний</button>" +
      '<button class="btn" data-action="nav" data-view="history">' + ICONS.history + "История</button>" +
      "</div>" +
      '<div class="idle-facts">' +
      "<div><span>Смена</span><strong>08:00 — 17:00</strong></div>" +
      "<div><span>Статус</span><strong>Готова к звонкам</strong></div>" +
      '<div><span>Сейчас</span><strong id="idle-clock">' + time + "</strong></div>" +
      "</div>" +
      "</div>"
    );
  }

  function viewQueue() {
    const queue = sortedQueue();
    let selected = queue.find((c) => c.id === state.selectedId) || queue[0] || null;
    if (selected && selected.id !== state.selectedId) state.selectedId = selected.id;
    if (!selected && state.selectedId) state.selectedId = null;

    const listHTML = queue.length ? queue.map(queueItemHTML).join("") : queueIdleHTML();

    return (
      '<section class="view view-queue">' +
      '<div class="page-head"><div><h1>Очередь звонков</h1>' +
      '<p class="sub">' + (queue.length ? "Ожидают ответа: " + queue.length : "Активных звонков нет — линия свободна") + "</p></div>" +
      '<div class="head-actions"><span class="line-pill"><i></i>' + (state.simulation ? "Автоприём включён" : "Автоприём на паузе") + "</span></div></div>" +
      '<div class="queue-layout">' +
      '<div class="queue-panel"><div class="queue-toolbar"><span class="count">' +
      (queue.length ? "В очереди <strong>" + queue.length + "</strong>" : "Свободно") +
      "</span></div>" +
      '<div class="queue-list">' + listHTML + "</div></div>" +
      '<div class="detail">' + (selected ? detailHTML(selected) : idleDetailHTML()) + "</div>" +
      "</div></section>"
    );
  }

  /* ---------------- Рендер: активный звонок ---------------- */

  function usedKbHTML() {
    if (!state.active) return "";
    const used = state.active.usedArticles.map((id) => articleById.get(id)).filter(Boolean);
    if (!used.length) return "";
    return used
      .map(function (a) {
        return '<button class="used-chip" data-action="open-article" data-id="' + esc(a.id) + '" title="Открыть статью">' + ICONS.check + esc(a.title) + "</button>";
      })
      .join("");
  }

  function kbHitsHTML() {
    if (!state.active) return "";
    const query = state.kbQuery.trim();
    const results = query ? searchArticles(query) : popularArticles(6);
    if (!results.length) {
      return '<div class="kb-empty">Ничего не найдено. Попробуйте другие слова или передайте звонок на Л2.</div>';
    }
    return results
      .slice(0, 6)
      .map(function (a) {
        const isUsed = state.active.usedArticles.indexOf(a.id) !== -1;
        return (
          '<div class="kb-hit">' +
          '<div class="kb-hit-head"><button class="kb-hit-title" data-action="open-article" data-id="' + esc(a.id) + '">' + esc(a.title) + "</button>" +
          (isUsed ? '<span class="tag resolved">Использовано</span>' : '<span class="chip">' + esc(a.category) + "</span>") +
          "</div>" +
          "<p>" + esc(a.summary) + "</p>" +
          '<div class="kb-hit-actions">' +
          '<button class="btn small" data-action="open-article" data-id="' + esc(a.id) + '">Открыть</button>' +
          '<button class="btn small success" data-action="use-article" data-id="' + esc(a.id) + '"' + (isUsed ? " disabled" : "") + ">" + ICONS.check + (isUsed ? "Добавлено" : "Использовать") + "</button>" +
          "</div></div>"
        );
      })
      .join("");
  }

  function refreshCallKb() {
    const hits = $("#kb-hits");
    if (hits) hits.innerHTML = kbHitsHTML();
    const used = $("#used-kb");
    if (used) used.innerHTML = usedKbHTML();
  }

  function viewCall() {
    if (!state.active) {
      return (
        '<section class="view">' +
        '<div class="page-head"><div><h1>Активный звонок</h1><p class="sub">Здесь появится карточка разговора</p></div></div>' +
        '<div class="empty">' + ICONS.headset + "<strong>Нет активного звонка</strong><span>Выберите абонента в очереди и нажмите «Подключиться».</span>" +
        '<button class="btn primary" data-action="nav" data-view="queue">' + ICONS.queue + "Перейти в очередь</button></div>" +
        "</section>"
      );
    }

    const active = state.active;
    const call = active.call;
    const emp = employeeForCall(call);
    const wp = workplaceForCall(call, emp);
    const outgoing = call.direction === "outgoing";
    const displayName = emp ? emp.name : "Номер не определён";

    return (
      '<section class="view view-call">' +
      '<div class="call-banner' + (outgoing ? " outgoing" : "") + '">' +
      '<div class="call-live"><span class="pulse"></span>' + (outgoing ? "Исходящий звонок" : "Звонок активен") + "</div>" +
      '<div class="call-timer" id="call-timer">' + fmtTimer((Date.now() - active.startedAt) / 1000) + "</div>" +
      '<div class="call-subject"><strong>' + esc(displayName) + "</strong><span>" + (outgoing ? "Исходящий вызов · " : "") + (emp ? esc(emp.position) + " · " : "") + esc(call.phone) + "</span></div>" +
      '<div class="call-actions-top"><button class="btn" data-action="transfer-call">' + ICONS.transfer + "Перевести</button>" +
      '<button class="btn danger" data-action="end-call">' + ICONS.endCall + "Завершить</button></div>" +
      "</div>" +

      '<div class="call-layout">' +

      '<div class="call-col">' +

      '<div class="caller-strip">' + (emp ? avatar(emp, "avatar-lg") : '<div class="avatar avatar-lg avatar-unknown">?</div>') +
      '<div class="who"><strong>' + esc(displayName) + "</strong><span>" + (emp ? esc(emp.position) + (outgoing ? " · " + esc(call.phone) : " · " + esc(emp.company)) : esc(call.phone)) + "</span></div>" +
      '<div class="chips"><span class="tag ' + (outgoing ? "outgoing" : "incoming") + '">' + (outgoing ? "Исходящий" : "Входящий") + "</span>" +
      '<span class="chip mono">' + (wp ? esc(wp.pc) : "GLPI · не указано") + "</span>" +
      '<span class="chip mono">' + (wp ? esc(wp.ip) : "IP не указан") + "</span>" +
      (emp && emp.vip ? '<span class="tag vip">VIP</span>' : "") + "</div></div>" +

      '<section class="card"><div class="card-title">' + ICONS.note + "Заметки по звонку</div>" +
      '<textarea class="notes-area" id="call-notes" placeholder="Что проверили, что сделали, что сказал абонент…">' + esc(active.notes) + "</textarea>" +
      '<div class="templates">' + NOTE_TEMPLATES.map(function (t) {
        return '<button class="template-chip" data-action="template" data-text="' + esc(t) + '">+ ' + esc(t) + "</button>";
      }).join("") + "</div></section>" +

      '<section class="card"><div class="card-title">' + ICONS.history + "История обращений" +
      '<span class="spacer"></span><span class="chip">1С:ITILIUM</span></div>' + ticketsHTML(emp, 3) + "</section>" +

      "</div>" +

      '<div class="call-col">' +
      ( (!emp || call.workplaceMissing) ? identifyBannerHTML(call, emp) : "" ) +
      ( !emp ? employeeCardHTML(call, emp) : "" ) +
      ( call.workplaceMissing ? workplaceCardHTML(call, emp) : "" ) +
      ( emp
        ? '<section class="card"><div class="card-title">' + ICONS.shield + "Данные абонента" +
          (wp && !state.editWorkplace ? '<span class="spacer"></span><button class="btn ghost small" data-action="edit-workplace">' + ICONS.monitor + "Изменить ПК/IP</button>" : '<span class="spacer"></span>') +
          "</div>" +
          kvRow("Телефон", esc(emp.phone)) +
          kvRow("Компания", esc(emp.company)) +
          kvRow("Отдел", esc(emp.department)) +
          (state.editWorkplace
            ? '<div class="edit-wp">' +
              '<label class="field-label" for="edit-pc">Имя ПК</label>' +
              '<input class="input" id="edit-pc" type="text" value="' + esc(state.editPc || (wp ? wp.pc : "")) + '" autocomplete="off" />' +
              '<label class="field-label" for="edit-ip">IP-адрес</label>' +
              '<input class="input" id="edit-ip" type="text" value="' + esc(state.editIp || (wp ? wp.ip : "")) + '" autocomplete="off" />' +
              '<div class="edit-wp-actions">' +
              '<button class="btn ghost small" data-action="cancel-edit-workplace">Отмена</button>' +
              '<button class="btn primary small" data-action="save-workplace">Сохранить</button>' +
              "</div></div>"
            : kvRow("Рабочее место", wp ? esc(wp.pc) : "не указано", true) +
              kvRow("IP-адрес", wp ? copyButton(esc(wp.ip), "IP-адрес") : "—", true) +
              (wp ? '<div class="wp-actions"><button class="btn ghost small" data-action="remote-connect">' + ICONS.monitor + "Удалённое подключение</button></div>" : "")
          ) +
          "</section>"
        : "" ) +

      '<section class="card"><div class="card-title">' + ICONS.book + "База знаний<span class=\"spacer\"></span>" +
      '<button class="btn ghost small" data-action="nav" data-view="kb">Открыть раздел</button></div>' +
      '<div class="kb-search">' + ICONS.search +
      '<input class="input" id="kb-search" type="search" placeholder="Поиск: VPN, 1С, принтер, пароль…" value="' + esc(state.kbQuery) + '" autocomplete="off" />' +
      "</div>" +
      '<div class="used-kb" id="used-kb">' + usedKbHTML() + "</div>" +
      '<div class="kb-hits" id="kb-hits">' + kbHitsHTML() + "</div></section>" +

      "</div></div>" +
      "</section>"
    );
  }

  /* ---------------- Рендер: история ---------------- */

  function filteredHistory() {
    const q = state.historyQuery.trim().toLowerCase();
    return state.history
      .filter(function (h) {
        if (state.historyFilter !== "all" && itiliumStatus(h) !== state.historyFilter) return false;
        if (!q) return true;
        const emp = employeeById.get(h.employeeId);
        const hay = [
          h.ticket,
          emp ? emp.name : h.employeeName || "",
          emp ? emp.company : h.company || "",
          emp ? emp.pc : "",
          h.reason,
          h.category,
          h.notes,
          h.phone
        ]
          .join(" ")
          .toLowerCase();
        return hay.indexOf(q) !== -1;
      })
      .sort(function (a, b) {
        return b.startedAt - a.startedAt;
      });
  }

  const RESULT_LABELS = { resolved: "Решено", escalated: "Эскалация", missed: "Пропущен", transferred: "Переведён" };

  function historyRowHTML(record) {
    const emp = employeeById.get(record.employeeId);
    const empName = emp ? emp.name : record.employeeName || "Неизвестный абонент";
    const empCompany = emp ? emp.company : record.company || "";
    const expanded = state.expandedHistoryId === record.id;
    const used = (record.kbUsed || []).map((id) => articleById.get(id)).filter(Boolean);
    const outgoing = record.direction === "outgoing";
    const status = itiliumStatus(record);
    const open = status === "open";

    return (
      '<div class="history-item' + (expanded ? " open" : "") + " status-" + status + '">' +
      '<button class="history-row" data-action="toggle-history" data-id="' + esc(record.id) + '" aria-expanded="' + expanded + '">' +
      '<span class="ticket-no mono">' + esc(record.ticket || "—") + "</span>" +
      '<span class="when">' + esc(fmtShortDateTime(record.startedAt)) + "</span>" +
      '<span class="who"><strong>' + esc(empName) + "</strong><span>" + (outgoing ? "Исходящий · " : "") + esc(empCompany) + "</span></span>" +
      '<span class="topic">' + esc(record.reason || "—") + "</span>" +
      '<span class="result"><span class="tag ' + (open ? "open" : "closed") + '">' + (open ? "Открыто" : "Закрыто") + "</span></span>" +
      '<span class="chev">' + ICONS.chevron + "</span>" +
      "</button>" +
      (expanded
        ? '<div class="history-detail">' +
          "<div><h4>Комментарий оператора</h4><p>" + (record.notes ? esc(record.notes) : "Комментарий не добавлен.") + "</p>" +
          '<div class="meta-line"><span class="tag ' + (outgoing ? "outgoing" : "incoming") + '">' + (outgoing ? "Исходящий" : "Входящий") + "</span>" +
          '<span class="chip">' + esc(record.category) + "</span><span class=\"chip mono\">" + esc(record.phone) + "</span>" +
          '<span class="chip">Оператор: ' + esc(record.operator) + "</span>" +
          '<span class="chip">Длительность: ' + (record.duration ? fmtTimer(record.duration) : "—") + "</span></div></div>" +
          "<div><h4>Использована база знаний</h4>" +
          (used.length
            ? '<div class="kb-mini-list">' + used.map(kbMiniHTML).join("") + "</div>"
            : '<p style="color:var(--muted-2)">Статьи не использовались.</p>') +
          "</div></div>"
        : "") +
      "</div>"
    );
  }

  function historyRowsHTML() {
    const rows = filteredHistory();
    if (!rows.length) {
      return '<div class="empty">' + ICONS.history + "<strong>Ничего не найдено</strong><span>Измените фильтр или поисковый запрос.</span></div>";
    }
    return rows.map(historyRowHTML).join("");
  }

  function viewHistory() {
    const total = state.history.length;
    const filters = [
      { id: "all", label: "Все" },
      { id: "open", label: "Открытые" },
      { id: "closed", label: "Закрытые" }
    ];

    return (
      '<section class="view view-history">' +
      '<div class="page-head"><div><h1>История обращений</h1><p class="sub">1С:ITILIUM · последние обращения: ' + total + "</p></div></div>" +
      '<div class="toolbar">' +
      '<div class="search">' + ICONS.search +
      '<input class="input" id="history-search" type="search" placeholder="Поиск по номеру SD, абоненту, компании, теме…" value="' + esc(state.historyQuery) + '" autocomplete="off" /></div>' +
      '<div class="filters">' + filters.map(function (f) {
        return '<button class="filter-chip' + (state.historyFilter === f.id ? " active" : "") + '" data-action="history-filter" data-filter="' + f.id + '">' + f.label + "</button>";
      }).join("") + "</div></div>" +
      '<div class="history-head"><span>Номер</span><span>Дата</span><span>Абонент</span><span>Кратко</span><span>Статус</span><span></span></div>' +
      '<div class="history-list" id="history-list">' + historyRowsHTML() + "</div>" +
      "</section>"
    );
  }

  /* ---------------- Рендер: база знаний ---------------- */

  function kbFiltered() {
    let list = articles.slice();
    if (state.kbCategory !== "Все") {
      list = list.filter((a) => a.category === state.kbCategory);
    }
    if (state.kbQuery.trim()) {
      const matched = new Set(searchArticles(state.kbQuery).map((a) => a.id));
      list = list.filter((a) => matched.has(a.id));
    }
    return list;
  }

  function kbCardsHTML() {
    const list = kbFiltered();
    if (!list.length) {
      return '<div class="empty" style="grid-column:1/-1">' + ICONS.search + "<strong>Статьи не найдены</strong><span>Попробуйте другой запрос или выберите другую категорию.</span></div>";
    }
    return list
      .map(function (a) {
        return (
          '<button class="kb-card" data-action="open-article" data-id="' + esc(a.id) + '">' +
          '<span class="cat">' + esc(a.category) + "</span>" +
          "<h3>" + esc(a.title) + "</h3>" +
          "<p>" + esc(a.summary) + "</p>" +
          '<span class="foot"><span class="tags">' + a.tags.slice(0, 3).map((t) => "<span>" + esc(t) + "</span>").join("") + "</span>" +
          "<span>" + articleViews(a) + " просм. · " + esc(a.updated) + "</span></span>" +
          "</button>"
        );
      })
      .join("");
  }

  function viewKb() {
    const cats = ["Все"].concat(categories);
    return (
      '<section class="view">' +
      '<div class="page-head"><div><h1>База знаний</h1><p class="sub">Инструкции и решения для первой линии поддержки</p></div></div>' +
      '<div class="kb-hero"><div class="kb-search">' + ICONS.search +
      '<input class="input" id="kb-page-search" type="search" placeholder="Найти инструкцию: VPN, Exchange, 1С, принтер…" value="' + esc(state.kbQuery) + '" autocomplete="off" /></div>' +
      '<div class="kb-cats">' + cats.map(function (cat) {
        return '<button class="filter-chip' + (state.kbCategory === cat ? " active" : "") + '" data-action="kb-cat" data-cat="' + esc(cat) + '">' + esc(cat) + "</button>";
      }).join("") + "</div></div>" +
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;color:var(--muted);font-size:12px">' +
      '<span id="kb-count">' + kbFiltered().length + " " + plural(kbFiltered().length, "статья", "статьи", "статей") + "</span>" +
      '<span>Всего в базе: ' + articles.length + "</span></div>" +
      '<div class="kb-grid" id="kb-grid">' + kbCardsHTML() + "</div>" +
      "</section>"
    );
  }

  function refreshKbGrid() {
    const grid = $("#kb-grid");
    if (grid) grid.innerHTML = kbCardsHTML();
    const count = $("#kb-count");
    if (count) {
      const n = kbFiltered().length;
      count.textContent = n + " " + plural(n, "статья", "статьи", "статей");
    }
  }

  /* ---------------- Рендер: панель дежурного ---------------- */

  function kpiCard(label, value, foot, icon, extraClass) {
    return (
      '<div class="kpi ' + (extraClass || "") + '">' +
      (icon ? '<span class="kpi-icon">' + icon + "</span>" : "") +
      '<span class="kpi-label">' + esc(label) + "</span>" +
      '<span class="kpi-value">' + value + "</span>" +
      (foot ? '<span class="kpi-foot">' + foot + "</span>" : "") +
      "</div>"
    );
  }

  function factRow(label, value) {
    return '<div class="fact"><span>' + esc(label) + "</span><strong>" + value + "</strong></div>";
  }

  function dutyMetrics() {
    const ops = state.dutyOperators;
    const onLine = ops.filter((o) => o.status === "online" || o.status === "busy").length;
    const free = ops.filter((o) => o.status === "online").length;
    const busy = ops.filter((o) => o.status === "busy").length;
    const paused = ops.filter((o) => o.status === "pause").length;
    const offline = ops.filter((o) => o.status === "offline").length;
    const waits = state.queue.map((c) => Math.max(0, Math.floor((Date.now() - c.waitingSince) / 1000)));
    const avgWait = waits.length ? Math.round(waits.reduce((a, b) => a + b, 0) / waits.length) : 0;
    return { total: ops.length, onLine: onLine, free: free, busy: busy, paused: paused, offline: offline, avgWait: avgWait };
  }

  function operatorRowHTML(op) {
    const st = OP_STATUS[op.status] || OP_STATUS.offline;
    const current = op.current;
    const canPause = op.status === "online";
    const canResume = op.status === "pause" || op.status === "offline";
    const pauseTitle = op.status === "busy" ? "Сначала завершите текущий звонок" : "Поставить на паузу";
    return (
      '<div class="op-row' + (op.self ? " is-self" : "") + '">' +
      avatar({ name: op.name }) +
      '<div class="op-main">' +
      '<div class="op-name">' + esc(op.name) + (op.self ? '<span class="tag normal">Вы</span>' : "") + "</div>" +
      '<div class="op-sub"><span class="status-dot ' + st.cls + '"></span>' + esc(st.label) +
      " · " + esc(op.line) +
      (op.status === "pause" && op.statusReason ? " · " + esc(op.statusReason) : "") +
      (op.status !== "offline" ? ' · <span class="op-since" data-since="' + op.statusSince + '">' + fmtTimer((Date.now() - op.statusSince) / 1000) + "</span>" : "") +
      "</div>" +
      (current
        ? '<div class="op-call">' + (current.direction === "outgoing" ? ICONS.phoneOut : ICONS.phone) +
          esc(current.caller) + " · " + esc(current.topic) + ' · <span data-since="' + current.startedAt + '">' + fmtTimer((Date.now() - current.startedAt) / 1000) + "</span></div>"
        : "") +
      "</div>" +
      '<div class="op-meta"><strong>' + op.callsToday + "</strong><small>звонков</small>" +
      '<span class="op-rating">' + ICONS.star + esc(Number(op.rating).toFixed(1)) + "</span></div>" +
      '<div class="op-actions">' +
      (canPause ? '<button class="btn small" data-action="pause-op" data-id="' + esc(op.id) + '" title="' + pauseTitle + '">' + ICONS.pause + "Пауза</button>" : "") +
      (canResume ? '<button class="btn small success" data-action="resume-op" data-id="' + esc(op.id) + '">' + ICONS.play + "На линию</button>" : "") +
      (op.status === "busy" ? '<button class="btn small" disabled title="Оператор на звонке">' + ICONS.pause + "Занят</button>" : "") +
      "</div></div>"
    );
  }

  function dutyQueueHTML() {
    const queue = sortedQueue().slice(0, 4);
    if (!queue.length) {
      return '<div class="kb-empty">Очередь пуста — линия свободна.</div>';
    }
    return queue
      .map(function (call) {
        const emp = employeeForCall(call);
        return (
          '<button class="snap-row" data-action="duty-open-call" data-id="' + esc(call.id) + '">' +
          '<span class="snap-main"><strong>' + esc(emp ? emp.name : "Номер не определён") + "</strong>" +
          "<span>" + esc(emp ? emp.company : call.phone) + "</span></span>" +
          '<span class="snap-wait" data-since="' + call.waitingSince + '">' + fmtWait(Date.now() - call.waitingSince) + "</span>" +
          "</button>"
        );
      })
      .join("");
  }

  function dutyEventHTML(ev) {
    const icon = ev.kind === "pause" ? ICONS.pause : ev.kind === "online" ? ICONS.play : ev.kind === "call" ? ICONS.phone : ICONS.lightbulb;
    return (
      '<div class="event">' +
      '<span class="event-icon ' + esc(ev.kind) + '">' + icon + "</span>" +
      '<div class="event-main"><strong>' + esc(ev.title) + "</strong><span>" + esc(ev.note || "") + " · " + esc(fmtShortDateTime(ev.at)) + "</span></div>" +
      "</div>"
    );
  }

  function viewDuty() {
    const m = dutyMetrics();
    const ops = state.dutyOperators.slice().sort(function (a, b) {
      if (a.self !== b.self) return a.self ? -1 : 1;
      const weight = { online: 0, busy: 1, pause: 2, offline: 3 };
      return (weight[a.status] == null ? 3 : weight[a.status]) - (weight[b.status] == null ? 3 : weight[b.status]);
    });
    const events = state.dutyEvents.slice(0, 12);
    const avgWaitText = m.avgWait ? fmtTimer(m.avgWait) : "—";

    return (
      '<section class="view">' +
      '<div class="page-head"><div><h1>Панель дежурного</h1>' +
      '<p class="sub">Смена 08:00 — 17:00 · на линии ' + m.onLine + " из " + m.total + " операторов · очередь " + state.queue.length + "</p></div>" +
      '<div class="head-actions"><span class="line-pill"><i></i>' + (state.simulation ? "Автоприём включён" : "Автоприём на паузе") + "</span></div></div>" +

      '<div class="kpi-grid">' +
      kpiCard("На линии", m.onLine + " / " + m.total, "включая звонки", ICONS.users, "accent") +
      kpiCard("Свободны", m.free, "готовы принять", ICONS.checkCircle) +
      kpiCard("На звонке", m.busy, "активные разговоры", ICONS.headset) +
      kpiCard("На паузе", m.paused, "временные перерывы", ICONS.pause, "violet") +
      kpiCard("Не на линии", m.offline, "нет на смене", ICONS.xCircle) +
      kpiCard("Среднее ожидание", avgWaitText, "по текущей очереди", ICONS.clock) +
      "</div>" +

      '<div class="duty-grid">' +
      '<section class="card"><div class="card-title">' + ICONS.users + "Операторы линии" +
      '<span class="spacer"></span><span class="chip">' + m.onLine + " на линии · " + m.paused + " на паузе</span></div>" +
      '<div class="op-list">' + ops.map(operatorRowHTML).join("") + "</div></section>" +

      '<div class="duty-side">' +
      '<section class="card"><div class="card-title">' + ICONS.queue + "Снимок очереди" +
      '<span class="spacer"></span><span class="chip">' + state.queue.length + " " + plural(state.queue.length, "звонок", "звонка", "звонков") + "</span></div>" +
      '<div class="snap-list">' + dutyQueueHTML() + "</div>" +
      '<div class="duty-note">Нажмите на обращение, чтобы открыть его в панели оператора.</div></section>' +

      '<section class="card"><div class="card-title">' + ICONS.clock + "Журнал событий" +
      '<span class="spacer"></span><span class="chip">' + events.length + "</span></div>" +
      '<div class="event-list">' + events.map(dutyEventHTML).join("") + "</div></section>" +
      "</div></div>" +

      '<section class="card"><div class="card-title">' + ICONS.shield + "Расширенная информация по смене</div>" +
      '<div class="facts">' +
      factRow("Дежурный", esc("Анна Соколова")) +
      factRow("Очередь сейчас", state.queue.length + " " + plural(state.queue.length, "обращение", "обращения", "обращений")) +
      factRow("Среднее ожидание", avgWaitText) +
      factRow("Доступность линии", Math.round((m.onLine / m.total) * 100) + "%") +
      factRow("Паузы", m.paused ? m.paused + " оператор(а)" : "нет") +
      factRow("Последнее событие", events[0] ? esc(events[0].title) : "—") +
      factRow("Режим", state.simulation ? "Автоприём включён" : "Автоприём на паузе") +
      "</div></section>" +
      "</section>"
    );
  }

  /* ---------------- Рендер: панель руководителя ---------------- */

  function analyticsRows() {
    const days = state.analyticsPeriod === "today" ? 1 : state.analyticsPeriod === "week" ? 7 : 30;
    return DATA.analyticsDaily.slice(-days);
  }

  function weightedAverage(rows, key, weightKey) {
    let total = 0;
    let weight = 0;
    rows.forEach(function (r) {
      const w = weightKey ? r[weightKey] : 1;
      total += r[key] * w;
      weight += w;
    });
    return weight ? total / weight : 0;
  }

  function dashboardMetrics() {
    const rows = analyticsRows();
    const incoming = rows.reduce((s, r) => s + r.incoming, 0);
    const outgoing = rows.reduce((s, r) => s + r.outgoing, 0);
    const abandoned = rows.reduce((s, r) => s + r.abandoned, 0);
    const ratingsWeight = state.dutyOperators.reduce((s, o) => s + (o.ratings || 0), 0);
    const ratingAvg = ratingsWeight
      ? state.dutyOperators.reduce((s, o) => s + o.rating * (o.ratings || 0), 0) / ratingsWeight
      : 0;
    return {
      rows: rows,
      incoming: incoming,
      outgoing: outgoing,
      avgWaitSec: weightedAverage(rows, "avgWaitSec", "incoming"),
      avgTalkInSec: weightedAverage(rows, "avgTalkInSec", "incoming"),
      avgTalkOutSec: weightedAverage(rows, "avgTalkOutSec", "outgoing"),
      slaPct: weightedAverage(rows, "slaPct", "incoming"),
      abandoned: abandoned,
      ratingAvg: ratingAvg
    };
  }

  function dashboardChartHTML() {
    const isToday = state.analyticsPeriod === "today";
    let data;
    if (isToday) {
      data = DATA.analyticsHourly.map(function (h) {
        return { incoming: h.incoming, outgoing: h.outgoing, label: h.label + ":00" };
      });
    } else {
      data = analyticsRows().map(function (r) {
        const d = new Date(r.date);
        return { incoming: r.incoming, outgoing: r.outgoing, label: pad(d.getDate()) + "." + pad(d.getMonth() + 1) };
      });
    }
    const max = Math.max.apply(null, data.map((d) => Math.max(d.incoming, d.outgoing)).concat([1]));
    return (
      '<div class="chart">' +
      data
        .map(function (d, i) {
          const showLabel = isToday || data.length <= 7 || i % 5 === 0 || i === data.length - 1;
          return (
            '<div class="chart-col" title="' + esc(d.label) + ": входящих " + d.incoming + ", исходящих " + d.outgoing + '">' +
            '<div class="chart-bars">' +
            '<span class="chart-bar in" style="height:' + Math.max(2, Math.round((d.incoming / max) * 100)) + '%"></span>' +
            '<span class="chart-bar out" style="height:' + Math.max(2, Math.round((d.outgoing / max) * 100)) + '%"></span>' +
            "</div>" +
            '<span class="chart-label">' + (showLabel ? esc(d.label) : "&nbsp;") + "</span>" +
            "</div>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  function ratingRowsHTML() {
    return state.dutyOperators
      .slice()
      .sort((a, b) => b.rating - a.rating)
      .map(function (op) {
        const pct = Math.max(0, Math.min(100, Math.round((op.rating / 5) * 100)));
        return (
          '<div class="rating-row">' +
          avatar({ name: op.name }) +
          '<div class="who"><strong>' + esc(op.name) + "</strong>" +
          "<span>" + esc(op.line) + " · " + op.ratings + " " + plural(op.ratings, "оценка", "оценки", "оценок") + "</span>" +
          '<div class="rating-bar"><span style="width:' + pct + '%"></span></div></div>' +
          '<span class="rating-score">' + esc(Number(op.rating).toFixed(1)) + "</span>" +
          "</div>"
        );
      })
      .join("");
  }

  function viewDashboard() {
    const m = dashboardMetrics();
    const periods = [
      { id: "today", label: "Сегодня" },
      { id: "week", label: "7 дней" },
      { id: "month", label: "30 дней" }
    ];
    const periodLabel = state.analyticsPeriod === "today" ? "за сегодня" : state.analyticsPeriod === "week" ? "за 7 дней" : "за 30 дней";

    return (
      '<section class="view">' +
      '<div class="page-head"><div><h1>Панель руководителя</h1>' +
      '<p class="sub">Сводка по линии поддержки ' + periodLabel + " · данные обновляются автоматически</p></div>" +
      '<div class="head-actions filters">' +
      periods
        .map(function (p) {
          return '<button class="filter-chip' + (state.analyticsPeriod === p.id ? " active" : "") + '" data-action="analytics-period" data-period="' + p.id + '">' + p.label + "</button>";
        })
        .join("") +
      "</div></div>" +

      '<div class="kpi-grid kpi-grid-6">' +
      kpiCard("Входящие", m.incoming, periodLabel, ICONS.phone, "accent") +
      kpiCard("Исходящие", m.outgoing, periodLabel, ICONS.phoneOut, "violet") +
      kpiCard("Среднее ожидание", fmtTimer(Math.round(m.avgWaitSec)), "до ответа оператора", ICONS.clock) +
      kpiCard("Средний разговор · вх.", fmtTimer(Math.round(m.avgTalkInSec)), "входящие звонки", ICONS.headset) +
      kpiCard("Средний разговор · исх.", fmtTimer(Math.round(m.avgTalkOutSec)), "исходящие звонки", ICONS.phoneOut) +
      kpiCard("Средняя оценка", esc(m.ratingAvg.toFixed(2)) + " / 5", "по всем операторам", ICONS.star, "gold") +
      "</div>" +

      '<div class="dash-grid">' +
      '<section class="card"><div class="card-title">' + ICONS.dashboard + "Динамика звонков" +
      '<span class="spacer"></span><span class="legend"><span class="legend-item"><i class="dot in"></i>Входящие</span><span class="legend-item"><i class="dot out"></i>Исходящие</span></span></div>' +
      dashboardChartHTML() +
      '<div class="facts facts-4">' +
      factRow("Пропущено", m.abandoned) +
      factRow("SLA", Math.round(m.slaPct) + "%") +
      factRow("Всего звонков", m.incoming + m.outgoing) +
      factRow("Доля исходящих", Math.round((m.outgoing / Math.max(1, m.incoming + m.outgoing)) * 100) + "%") +
      "</div></section>" +

      '<section class="card"><div class="card-title">' + ICONS.star + "Оценки операторов" +
      '<span class="spacer"></span><span class="chip">средняя ' + esc(m.ratingAvg.toFixed(2)) + "</span></div>" +
      '<div class="rating-list">' + ratingRowsHTML() + "</div></section>" +
      "</div>" +

      '<div class="dash-grid dash-grid-bottom">' +
      '<section class="card"><div class="card-title">' + ICONS.clock + "Показатели периода</div>" +
      '<div class="facts">' +
      factRow("Период", state.analyticsPeriod === "today" ? "Сегодня" : state.analyticsPeriod === "week" ? "Последние 7 дней" : "Последние 30 дней") +
      factRow("Входящие", m.incoming + " " + plural(m.incoming, "звонок", "звонка", "звонков")) +
      factRow("Исходящие", m.outgoing + " " + plural(m.outgoing, "звонок", "звонка", "звонков")) +
      factRow("Среднее ожидание", fmtTimer(Math.round(m.avgWaitSec))) +
      factRow("Средний разговор входящий", fmtTimer(Math.round(m.avgTalkInSec))) +
      factRow("Средний разговор исходящий", fmtTimer(Math.round(m.avgTalkOutSec))) +
      factRow("Пропущенные", m.abandoned + " " + plural(m.abandoned, "звонок", "звонка", "звонков")) +
      factRow("SLA ответа", Math.round(m.slaPct) + "%") +
      "</div></section>" +

      '<section class="card rating-hero"><div class="card-title">' + ICONS.star + "Средняя оценка по всем операторам</div>" +
      '<div class="rating-big">' + esc(m.ratingAvg.toFixed(2)) + '<span>/ 5</span></div>' +
      '<div class="rating-scale">' +
      Array.from({ length: 5 })
        .map(function (_, i) {
          const active = m.ratingAvg >= i + 1 ? " active" : m.ratingAvg > i ? " half" : "";
          return '<span class="scale-star' + active + '">' + ICONS.star + "</span>";
        })
        .join("") +
      "</div>" +
      '<p class="rating-caption">Оценка складывается из оценок абонентов после завершения звонка. Учитываются все операторы линии.</p>' +
      '<div class="facts facts-2">' +
      factRow("Оценок всего", state.dutyOperators.reduce((s, o) => s + (o.ratings || 0), 0)) +
      factRow("Операторов", state.dutyOperators.length) +
      "</div></section>" +
      "</div>" +
      "</section>"
    );
  }

  /* ---------------- Рендер: модальные окна ---------------- */

  function closeModal() {
    state.modal = null;
    state.articleId = null;
    state.endResult = null;
    state.endComment = "";
    state.transferTo = null;
    state.transferCallId = null;
    state.pauseTargetId = null;
    state.pauseReason = "";
    state.dialNumber = "";
    renderModal();
  }

  function modalShell(title, sub, body, foot, wide) {
    return (
      '<div class="modal-backdrop">' +
      '<div class="modal" role="dialog" aria-modal="true" aria-label="' + esc(title) + '"' + (wide ? ' style="width:min(780px,100%)"' : "") + ">" +
      '<div class="modal-head"><div class="modal-title"><h2>' + esc(title) + "</h2>" +
      (sub ? '<div class="modal-sub">' + sub + "</div>" : "") +
      "</div>" +
      '<button class="modal-close" data-action="close-modal" aria-label="Закрыть">' + ICONS.x + "</button></div>" +
      '<div class="modal-body">' + body + "</div>" +
      '<div class="modal-foot">' + foot + "</div>" +
      "</div></div>"
    );
  }

  function articleModalHTML() {
    const article = articleById.get(state.articleId);
    if (!article) return "";
    const isUsed = !!(state.active && state.active.usedArticles.indexOf(article.id) !== -1);

    const body =
      '<div class="article-meta"><span class="chip">' + esc(article.category) + "</span>" +
      '<span class="chip">Обновлено ' + esc(article.updated) + "</span>" +
      '<span class="chip">' + articleViews(article) + " просмотров</span>" +
      article.tags.map((t) => '<span class="chip">#' + esc(t) + "</span>").join("") +
      "</div>" +
      '<div class="article-body">' + article.body + "</div>";

    const foot =
      (state.active
        ? '<button class="btn success" data-action="use-article" data-id="' + esc(article.id) + '"' + (isUsed ? " disabled" : "") + ">" + ICONS.check + (isUsed ? "Уже использовано" : "Использовать в звонке") + "</button>"
        : "") +
      '<button class="btn" data-action="close-modal">Закрыть</button>';

    return modalShell(article.title, esc(article.summary), body, foot, true);
  }

  function endModalHTML() {
    if (!state.active) return "";
    const call = state.active.call;
    const emp = employeeById.get(call.employeeId);
    const duration = Math.floor((Date.now() - state.active.startedAt) / 1000);
    const incoming = call.direction !== "outgoing";

    const results = [
      { id: "resolved", icon: ICONS.checkCircle, title: "Решено", hint: "Проблема устранена" },
      { id: "escalated", icon: ICONS.alert, title: "Эскалация", hint: "Передать на Л2" }
    ];
    if (!incoming) {
      results.push({ id: "missed", icon: ICONS.xCircle, title: "Пропущен", hint: "Абонент не ответил" });
    }

    const body =
      '<div class="duration-note">' + ICONS.clock + "Длительность разговора: <strong>" + fmtTimer(duration) + "</strong></div>" +
      '<span class="field-label">Результат обращения</span>' +
      '<div class="results">' + results.map(function (r) {
        return '<button class="result-btn ' + r.id + (state.endResult === r.id ? " active" : "") + '" data-action="choose-result" data-result="' + r.id + '">' +
          '<span class="rb-icon">' + r.icon + "</span>" +
          '<span class="rb-text"><strong>' + r.title + "</strong><small>" + r.hint + "</small></span></button>";
      }).join("") + "</div>" +
      '<label class="field-label" for="end-comment">Комментарий для истории</label>' +
      '<textarea class="notes-area" id="end-comment" placeholder="Что сделали и чем закончилось…">' + esc(state.endComment) + "</textarea>";

    const foot =
      '<button class="btn ghost" data-action="close-modal">Отмена</button>' +
      '<button class="btn primary" data-action="confirm-end"' + (state.endResult ? "" : " disabled") + ">Завершить и сохранить</button>";

    return modalShell("Завершить звонок", esc(emp ? emp.name + " · " + emp.company : "Абонент"), body, foot);
  }

  function transferModalHTML() {
    let call = state.active ? state.active.call : null;
    if (!call && state.transferCallId) {
      call = state.queue.find((c) => c.id === state.transferCallId) || null;
    }
    if (!call) return "";
    const emp = employeeById.get(call.employeeId);

    const colleagues = (state.dutyOperators || []).filter(function (o) {
      return !o.self && String(o.line || "").indexOf("1 линия") === 0;
    });

    const hasSelection = !!(state.transferTo || (state.transferNumber && String(state.transferNumber).trim()));

    const body =
      '<span class="field-label">Коллеги первой линии</span>' +
      '<div class="transfer-list">' + colleagues.map(function (o) {
        const status = (OP_STATUS[o.status] || OP_STATUS.offline).label;
        const selected = state.transferTo === "op:" + o.id;
        return '<button class="transfer-option' + (selected ? " active" : "") + '" data-action="choose-transfer" data-target="' + esc("op:" + o.id) + '">' +
          '<span class="avatar" style="--h:' + hueFor(o.name) + '">' + esc(initials(o.name)) + "</span>" +
          '<span class="tm"><strong>' + esc(o.name) + "</strong><span>" + esc(o.line) + " · " + esc(status) + "</span></span>" +
          (selected ? ICONS.checkCircle : ICONS.arrowRight) +
          "</button>";
      }).join("") + "</div>" +
      '<div class="transfer-or">или наберите номер</div>' +
      '<label class="field-label" for="transfer-number">Произвольный номер</label>' +
      '<input class="input" id="transfer-number" type="tel" placeholder="+7 (___) ___-__-__" value="' + esc(state.transferNumber || "") + '" autocomplete="off" />';

    const foot =
      '<button class="btn ghost" data-action="close-modal">Отмена</button>' +
      '<button class="btn primary" data-action="confirm-transfer"' + (hasSelection ? "" : " disabled") + ">" + ICONS.transfer + "Перевести</button>";

    return modalShell("Перевести звонок", esc(emp ? emp.name + " · " + emp.company : "Абонент"), body, foot);
  }

  function pauseModalHTML() {
    const op = state.dutyOperators.find((o) => o.id === state.pauseTargetId);
    if (!op) return "";
    const isPreset = PAUSE_REASONS.indexOf(state.pauseReason) !== -1;
    const body =
      '<div class="pause-op">' + avatar({ name: op.name }) +
      '<div><strong>' + esc(op.name) + "</strong><span>" + esc(op.line) + " · " + esc((OP_STATUS[op.status] || OP_STATUS.offline).label) + "</span></div></div>" +
      '<span class="field-label">Причина паузы</span>' +
      '<div class="pause-list">' +
      PAUSE_REASONS.map(function (reason) {
        return '<button class="pause-option' + (state.pauseReason === reason ? " active" : "") + '" data-action="choose-pause" data-reason="' + esc(reason) + '">' +
          ICONS.pause + esc(reason) + "</button>";
      }).join("") +
      "</div>" +
      '<label class="field-label" for="pause-custom">Своя причина</label>' +
      '<input class="input" id="pause-custom" type="text" maxlength="80" placeholder="Например: разбор инцидента" value="' + (isPreset ? "" : esc(state.pauseReason)) + '" autocomplete="off" />';

    const foot =
      '<button class="btn ghost" data-action="close-modal">Отмена</button>' +
      '<button class="btn primary" data-action="confirm-pause"' + (state.pauseReason.trim() ? "" : " disabled") + ">" + ICONS.pause + "Поставить на паузу</button>";

    return modalShell("Пауза оператора", esc(op.name + " · " + op.line), body, foot);
  }

  function normalizeDigits(value) {
    return String(value == null ? "" : value).replace(/\D/g, "");
  }

  function findEmployeesByNumber(value) {
    const digits = normalizeDigits(value);
    if (digits.length < 2) return [];
    const found = [];
    employees.forEach(function (emp) {
      const phone = normalizeDigits(emp.phone);
      const ext = normalizeDigits(emp.ext);
      if (ext && ext === digits) {
        found.push(emp);
        return;
      }
      if (phone && (phone.endsWith(digits) || phone.indexOf(digits) !== -1)) found.push(emp);
    });
    return found.slice(0, 4);
  }

  function recentNumbers() {
    const seen = new Set();
    const list = [];
    state.history.forEach(function (h) {
      if (!h.phone || seen.has(h.phone)) return;
      seen.add(h.phone);
      list.push(h);
    });
    return list.slice(0, 4);
  }

  function createGuestEmployee(number) {
    const digits = normalizeDigits(number);
    const id = "guest-" + (digits || Date.now());
    const guest = {
      id: id,
      name: "Абонент " + number,
      position: "Не найден в справочнике",
      company: "Внешний номер",
      department: "—",
      room: "—",
      phone: number,
      ext: "—",
      email: "—",
      pc: "—",
      ip: "—",
      os: "—",
      vpn: "—",
      lastSeen: "—",
      vip: false,
      tickets: []
    };
    employeeById.set(id, guest);
    return guest;
  }

  function dialSideHTML() {
    const digits = normalizeDigits(state.dialNumber);
    const matches = findEmployeesByNumber(digits);
    const recents = recentNumbers();

    let matchBlock;
    if (digits.length >= 2 && matches.length) {
      matchBlock =
        '<span class="field-label">Найдено в справочнике</span>' +
        matches
          .map(function (emp) {
            return (
              '<button class="dial-match" data-action="dial-use" data-number="' + esc(emp.phone) + '">' +
              avatar(emp) +
              '<span class="dm"><strong>' + esc(emp.name) + "</strong><span>" + esc(emp.position) + " · " + esc(emp.company) + "</span>" +
              '<span class="dm-meta">' + esc(emp.phone) + " · доб. " + esc(emp.ext) + " · " + esc(emp.pc) + "</span></span>" +
              ICONS.arrowRight +
              "</button>"
            );
          })
          .join("");
    } else if (digits.length >= 2) {
      matchBlock =
        '<div class="dial-match guest">' + ICONS.phoneOut +
        '<span class="dm"><strong>Номер не найден в справочнике</strong>' +
        "<span>Звонок будет оформлен как исходящий на внешний номер.</span>" +
        '<span class="dm-meta">' + esc(state.dialNumber) + "</span></span></div>";
    } else {
      matchBlock = '<div class="dial-hint">Введите номер или добавочный — поиск идёт по справочнику сотрудников.</div>';
    }

    return (
      matchBlock +
      '<span class="field-label">Недавние номера</span>' +
      '<div class="dial-recents">' +
      (recents.length
        ? recents
            .map(function (h) {
              const emp = employeeById.get(h.employeeId);
              return '<button class="dial-recent" data-action="dial-use" data-number="' + esc(h.phone) + '">' +
                '<span class="dr-main"><strong>' + esc(emp ? emp.name : h.phone) + "</strong><span>" + esc(h.phone) + "</span></span>" +
                ICONS.phone + "</button>";
            })
            .join("")
        : '<span class="dial-hint">Пока нет исходящих номеров в истории.</span>') +
      "</div>"
    );
  }

  function dialModalHTML() {
    const digits = normalizeDigits(state.dialNumber);
    const body =
      '<div class="dial-layout"><div class="dial-left">' +
      '<div class="dial-display">' + ICONS.phone +
      '<input id="dial-input" type="tel" inputmode="tel" maxlength="20" placeholder="+7 ___ ___-__-__" value="' + esc(state.dialNumber) + '" autocomplete="off" aria-label="Номер для набора" />' +
      (digits ? '<button class="dial-clear" data-action="dial-clear" aria-label="Очистить номер" title="Очистить">' + ICONS.x + "</button>" : "") +
      "</div>" +
      '<div class="dial-keypad">' +
      DIAL_KEYS.map(function (key) {
        return '<button class="dial-key" data-action="dial-key" data-key="' + esc(key) + '">' + esc(key) + "</button>";
      }).join("") +
      '<button class="dial-key" data-action="dial-back" title="Удалить последний символ" aria-label="Удалить последний символ">' + ICONS.x + "</button>" +
      "</div>" +
      '<div class="dial-hint">Можно ввести номер вручную, использовать добавочный или выбрать из справочника.</div>' +
      "</div>" +
      '<div class="dial-side" id="dial-side">' + dialSideHTML() + "</div></div>";

    const foot =
      '<button class="btn ghost" data-action="close-modal">Отмена</button>' +
      '<button class="btn primary" id="dial-call" data-action="dial-call"' + (digits.length >= 2 ? "" : " disabled") + ">" + ICONS.phoneOut + "Позвонить</button>";

    return modalShell("Набор номера", "Исходящий звонок от Анны Соколовой", body, foot, true);
  }

  function renderModal() {
    const root = $("#modal-root");
    if (!root) return;
    if (state.modal === "article" && state.articleId) {
      root.innerHTML = articleModalHTML();
    } else if (state.modal === "end" && state.active) {
      root.innerHTML = endModalHTML();
    } else if (state.modal === "transfer" && (state.active || state.transferCallId)) {
      root.innerHTML = transferModalHTML();
    } else if (state.modal === "pause" && state.pauseTargetId) {
      root.innerHTML = pauseModalHTML();
    } else if (state.modal === "dial") {
      root.innerHTML = dialModalHTML();
    } else {
      root.innerHTML = "";
    }
  }

  /* ---------------- Главный рендер ---------------- */

  function renderMain() {
    const main = $("#main");
    if (!main) return;
    if (state.view === "queue") main.innerHTML = viewQueue();
    else if (state.view === "call") main.innerHTML = viewCall();
    else if (state.view === "history") main.innerHTML = viewHistory();
    else if (state.view === "kb") main.innerHTML = viewKb();
    else if (state.view === "duty") main.innerHTML = viewDuty();
    else if (state.view === "dashboard") main.innerHTML = viewDashboard();
    else if (state.view === "requests") main.innerHTML = viewRequests();
  }

  function render() {
    applyTheme();
    renderNav();
    renderChrome();
    renderStats();
    renderMain();
    renderToasts();
    renderModal();
  }

  /* ---------------- Рендер: обращения в работу ---------------- */

  const REQ_STATE_LABELS = { new: "Новое", work: "В работе", done: "Готово" };

  function reqFiltered(list) {
    if (state.reqFilter === "unassigned") {
      return list.filter(function (r) { return !r.assignee && r.state !== "done"; });
    }
    if (state.reqFilter === "over") {
      return list.filter(function (r) { return r.overdue && r.state !== "done"; });
    }
    return list;
  }

  function reqRowHTML(r) {
    const openOver = r.overdue && r.state !== "done";
    const badge = openOver
      ? '<span class="req-badge over">Просрочено</span>'
      : !r.assignee
        ? '<span class="req-badge none">Не назначено</span>'
        : '<span class="req-badge ' + esc(r.state) + '">' + (REQ_STATE_LABELS[r.state] || r.state) + "</span>";
    const who = esc(r.assignee || "не назначено") + (r.caller ? " · " + esc(r.caller) : "");
    const btn = r.state === "done"
      ? ""
      : r.assignee
        ? '<button class="btn small success" data-action="req-close" data-id="' + esc(r.id) + '">Закрыть</button>'
        : '<button class="btn small" data-action="req-assign" data-id="' + esc(r.id) + '">Назначить на меня</button>';
    return (
      '<div class="req-row' + (openOver ? " over" : "") + '">' +
      '<span class="req-id">' + esc(r.id) + "</span>" +
      '<div class="req-main"><strong>' + esc(r.title) + "</strong>" +
      '<span class="req-meta">' + who + " · " + esc(r.due) + "</span></div>" +
      badge + btn +
      "</div>"
    );
  }

  function reqBlockHTML(title, list, note) {
    return (
      '<div class="req-block">' +
      '<div class="req-block-head"><h2>' + title + "</h2><span>" +
      list.length + " " + plural(list.length, "обращение", "обращения", "обращений") +
      (note ? " · " + note : "") + "</span></div>" +
      (list.length
        ? list.map(reqRowHTML).join("")
        : '<div class="req-empty">Нет обращений по фильтру</div>') +
      "</div>"
    );
  }

  function reqWorkloadHTML() {
    const byAssignee = new Map();
    state.requests.forEach(function (r) {
      if (!r.assignee || r.state === "done") return;
      if (!byAssignee.has(r.assignee)) byAssignee.set(r.assignee, { count: 0, over: 0 });
      const cell = byAssignee.get(r.assignee);
      cell.count += 1;
      if (r.overdue) cell.over += 1;
    });
    if (!byAssignee.size) return '<div class="req-empty">Нет активных исполнителей</div>';
    const max = Math.max.apply(null, Array.from(byAssignee.values()).map(function (c) { return c.count; }));
    return Array.from(byAssignee.entries())
      .sort(function (a, b) { return b[1].count - a[1].count; })
      .map(function (entry) {
        const cell = entry[1];
        return (
          '<div class="mate-row">' +
          '<span class="mate-name">' + esc(entry[0]) +
          (cell.over ? ' <em class="mate-over">' + cell.over + "</em>" : "") + "</span>" +
          '<span class="mate-bar"><i style="width:' + Math.round((cell.count / max) * 100) + '%"></i></span>' +
          '<span class="mate-count">' + cell.count + "</span>" +
          "</div>"
        );
      })
      .join("");
  }

  function viewRequests() {
    const open = state.requests.filter(function (r) { return r.state !== "done"; });
    const closed = state.requests.length - open.length;
    const unassigned = open.filter(function (r) { return !r.assignee; }).length;
    const over = open.filter(function (r) { return r.overdue; }).length;
    const filters = [
      { id: "all", label: "Все" },
      { id: "unassigned", label: "Не назначенные" },
      { id: "over", label: "Просроченные" }
    ];
    const visible = reqFiltered(state.requests);
    return (
      '<section class="view view-requests">' +
      '<div class="page-head"><div><h1>Обращения</h1>' +
      "<p class=\"sub\">Инциденты и незарегистрированные обращения — отдельными списками</p></div></div>" +
      '<div class="req-kpis">' +
      '<div class="kpi"><strong>' + open.length + "</strong><span>в работе</span></div>" +
      '<div class="kpi ok"><strong>' + closed + "</strong><span>закрыто сегодня</span></div>" +
      '<div class="kpi warn"><strong>' + unassigned + "</strong><span>не назначено</span></div>" +
      '<div class="kpi bad"><strong>' + over + "</strong><span>просрочено</span></div>" +
      "</div>" +
      '<div class="req-grid">' +
      '<div class="card"><h2 class="card-title">Нагрузка по коллегам</h2>' + reqWorkloadHTML() + "</div>" +
      '<div class="card"><h2 class="card-title">Список обращений</h2>' +
      '<div class="req-filters">' + filters.map(function (f) {
        return '<button class="filter-chip' + (state.reqFilter === f.id ? " active" : "") +
          '" data-action="req-filter" data-filter="' + f.id + '">' + f.label + "</button>";
      }).join("") + "</div>" +
      reqBlockHTML("Инциденты", visible.filter(function (r) { return r.type === "incident"; })) +
      reqBlockHTML("Незарегистрированные", visible.filter(function (r) { return r.type === "unregistered"; }), "без зарегистрированного абонента") +
      "</div></div></section>"
    );
  }

  /* ---------------- Действия ---------------- */

  function openArticle(id) {
    const article = articleById.get(id);
    if (!article) return;
    state.kbViews[id] = (state.kbViews[id] || 0) + 1;
    persist();
    if (window.API) window.API.articleViewed(id);
    state.modal = "article";
    state.articleId = id;
    renderModal();
  }

  function copyText(text, label) {
    const done = function () {
      addToast({ kind: "success", title: "Скопировано", text: (label || "Значение") + ": " + text, duration: 3000 });
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () {
        fallbackCopy(text, done);
      });
    } else {
      fallbackCopy(text, done);
    }
  }

  function fallbackCopy(text, done) {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      done();
    } catch (err) {
      addToast({ kind: "warn", title: "Не удалось скопировать", text: "Скопируйте вручную: " + text });
    }
  }

  function connectCall(id) {
    if (state.active) {
      addToast({ kind: "warn", title: "Уже есть активный звонок", text: "Завершите текущий разговор, прежде чем подключаться к другому абоненту." });
      return;
    }
    const call = state.queue.find((c) => c.id === id);
    if (!call) return;
    const emp = employeeForCall(call);


    state.queue = state.queue.filter((c) => c.id !== id);
    state.active = {
      call: call,
      startedAt: Date.now(),
      notes: "",
      usedArticles: []
    };
    state.selectedId = state.queue.length ? sortedQueue()[0].id : null;
    state.panel = "operator";
    state.kbQuery = "";
    state.view = "call";
    state.editWorkplace = false;
    state.editPc = "";
    state.editIp = "";
    syncSelfOperator("busy", {
      caller: emp ? emp.name : call.phone,
      topic: "входящий звонок",
      direction: "incoming",
      startedAt: Date.now()
    });
    pushDutyEvent("call", "Анна Соколова приняла входящий", emp ? emp.name + " · " + emp.company : call.phone);
    if (window.API) window.API.callStarted(call);
    render();
    addToast({
      kind: "success",
      title: "Звонок подключён",
      text: emp ? emp.name + " · " + emp.phone : "Абонент на линии · " + call.phone,
      duration: 4000
    });
  }

  function finalizeCall(result, extraNote, toastTitle) {
    if (!state.active) return;
    const active = state.active;
    const call = active.call;
    const emp = employeeForCall(call);
    const wp = workplaceForCall(call, emp);
    const duration = Math.max(1, Math.floor((Date.now() - active.startedAt) / 1000));
    const notes = [state.endComment || active.notes || "", extraNote || ""].filter(Boolean).join(" ").trim();
    const incoming = call.direction !== "outgoing";
    const firstLine = notes.split(/[\n.!?]/)[0].trim();
    const topic = incoming
      ? firstLine.length >= 8
        ? firstLine.slice(0, 90)
        : "Обращение без комментария"
      : call.reason;

    const record = {
      id: "h-" + Date.now(),
      ticket: nextTicketNumber(),
      itiliumStatus: result === "resolved" ? "closed" : "open",
      employeeId: call.employeeId,
      employeeName: emp ? emp.name : "",
      company: emp ? emp.company : "",
      phone: call.phone,
      workplace: wp ? wp.pc + " · " + wp.ip : "",
      reason: topic,
      category: call.category,
      result: result,
      startedAt: active.startedAt,
      duration: duration,
      operator: "А. Соколова",
      notes: notes,
      kbUsed: active.usedArticles.slice(),
      direction: call.direction === "outgoing" ? "outgoing" : "incoming"
    };

    state.history.unshift(record);
    persist();
    if (window.API) window.API.callFinished(call, record);
    state.active = null;
    state.modal = null;
    state.articleId = null;
    state.endResult = null;
    state.endComment = "";
    state.transferTo = null;
    state.transferCallId = null;
    state.editWorkplace = false;
    state.editPc = "";
    state.editIp = "";
    state.view = "queue";
    state.selectedId = state.queue.length ? sortedQueue()[0].id : null;
    const me = selfOperator();
    if (me) me.callsToday = (me.callsToday || 0) + 1;
    syncSelfOperator("online", null);
    pushDutyEvent("call", "Звонок завершён: " + (RESULT_LABELS[result] || result), (me ? me.name : "Анна Соколова") + " · " + fmtTimer(duration));
    render();
    addToast({ kind: "success", title: toastTitle, text: "Запись " + record.ticket + " добавлена в 1С:ITILIUM.", duration: 4500 });
  }

  function postponeCall(id) {
    const call = state.queue.find((c) => c.id === id);
    if (!call) return;
    state.queue = state.queue.filter((c) => c.id !== id);
    state.queue.push(Object.assign({}, call, { waitingSince: Date.now(), attempts: call.attempts + 1 }));
    state.selectedId = sortedQueue()[0] ? sortedQueue()[0].id : null;
    render();
    addToast({ kind: "info", title: "Звонок отложен", text: "Время ожидания сброшено, счётчик попыток увеличен." });
  }

  function transferQueuedCall(callId, target) {
    const call = state.queue.find((c) => c.id === callId);
    if (!call) return;
    const emp = employeeForCall(call);
    state.queue = state.queue.filter((c) => c.id !== callId);

    state.history.unshift({
      id: "h-" + Date.now(),
      ticket: nextTicketNumber(),
      itiliumStatus: "open",
      employeeId: call.employeeId,
      employeeName: emp ? emp.name : "",
      company: emp ? emp.company : "",
      phone: call.phone,
      reason: "Переведён до подключения",
      category: call.category,
      result: "escalated",
      startedAt: Date.now(),
      duration: 0,
      operator: "А. Соколова",
      notes: "Переведён на " + target.name + " (" + target.person + ") до подключения.",
      kbUsed: []
    });
    persist();
    if (window.API) window.API.callTransferred(call, target);
    state.modal = null;
    state.transferTo = null;
    state.transferCallId = null;
    state.selectedId = sortedQueue().length ? sortedQueue()[0].id : null;
    render();
    addToast({
      kind: "success",
      title: "Звонок переведён",
      text: (emp ? emp.name + " — " : "") + target.name + ". Запись сохранена в 1С:ITILIUM."
    });
  }

  function randomUnknownPhone() {
    const a = 100 + Math.floor(Math.random() * 900);
    const b = 10 + Math.floor(Math.random() * 90);
    const c = 10 + Math.floor(Math.random() * 90);
    return "+7 (495) " + a + "-" + b + "-" + c;
  }

  function simulateIncoming() {
    if (!state.simulation) return;
    if (state.queue.length >= 9) return;

    const busy = new Set(state.queue.map((c) => c.employeeId));
    if (state.active) busy.add(state.active.call.employeeId);
    const pool = employees.filter((e) => !busy.has(e.id));
    if (!pool.length) return;

    /* Часть звонков приходит без определившегося номера или рабочего места —
       оператор доопределяет абонента по AD, а место по GLPI. */
    const roll = Math.random();
    const unknown = roll < 0.18;
    const workplaceMissing = !unknown && roll < 0.36;

    const emp = unknown ? null : pool[Math.floor(Math.random() * pool.length)];
    const reason = DATA.reasons[Math.floor(Math.random() * DATA.reasons.length)];
    const call = {
      id: "c-" + Math.random().toString(36).slice(2, 8),
      employeeId: emp ? emp.id : null,
      unknown: unknown,
      workplaceMissing: workplaceMissing,
      phone: emp ? emp.phone : randomUnknownPhone(),
      reason: reason.text,
      category: reason.category,
      priority: reason.priority,
      channel: "телефон",
      waitingSince: Date.now(),
      attempts: 1
    };

    state.queue.push(call);
    if (window.API) window.API.callCreated(call);

    if (state.view === "queue" && !state.selectedId) state.selectedId = call.id;

    if (state.view === "queue" || state.view === "duty") {
      render();
    } else {
      /* Не перерисовываем активный звонок, историю и поиск по базе,
         чтобы не сбрасывать введённый текст и раскрытые карточки. */
      renderNav();
      renderChrome();
      renderStats();
    }

    playRing();
    addToast({
      kind: "incoming",
      title: "Входящий звонок",
      text: emp ? emp.name + " · " + emp.company + " · входящий звонок" : "Номер не определён · " + call.phone,
      callId: call.id,
      duration: 10000
    });
  }

  /* Автоприём: рекурсивный таймер со случайной задержкой вместо жёсткого интервала. */
  function scheduleIncoming() {
    const delay = 18000 + Math.floor(Math.random() * 24000);
    window.setTimeout(function () {
      if (state.simulation) simulateIncoming();
      scheduleIncoming();
    }, delay);
  }

  /* ---------------- Дежурный: операторы, паузы, журнал ---------------- */

  function selfOperator() {
    return state.dutyOperators.find((o) => o.self) || state.dutyOperators[0] || null;
  }

  function pushDutyEvent(kind, title, note) {
    const event = {
      id: "ev-" + Date.now() + "-" + Math.random().toString(36).slice(2, 5),
      at: Date.now(),
      kind: kind,
      title: title,
      note: note || ""
    };
    state.dutyEvents.unshift(event);
    if (state.dutyEvents.length > 40) state.dutyEvents.length = 40;
    if (window.API) window.API.logEvent(event);
  }

  function syncSelfOperator(status, current, reason) {
    const me = selfOperator();
    if (!me) return;
    me.status = status;
    me.statusSince = Date.now();
    me.statusReason = reason || "";
    me.current = current || null;
  }

  function pauseOperator() {
    const op = state.dutyOperators.find((o) => o.id === state.pauseTargetId);
    if (!op) return;
    if (op.status === "busy") {
      addToast({ kind: "warn", title: "Оператор на звонке", text: "Дождитесь завершения разговора, затем поставьте на паузу." });
      return;
    }
    const reason = state.pauseReason.trim() || "Пауза";
    op.status = "pause";
    op.statusSince = Date.now();
    op.statusReason = reason;
    if (window.API) window.API.operatorStatus(op);
    if (op.self) state.status = "break";
    pushDutyEvent("pause", "Пауза: " + op.name, reason);
    state.pauseTargetId = null;
    state.pauseReason = "";
    state.modal = null;
    render();
    addToast({ kind: "info", title: "Оператор на паузе", text: op.name + " · " + reason, duration: 3600 });
  }

  function resumeOperator(id) {
    const op = state.dutyOperators.find((o) => o.id === id);
    if (!op) return;
    op.status = "online";
    op.statusSince = Date.now();
    op.statusReason = "";
    op.current = null;
    if (window.API) window.API.operatorStatus(op);
    if (op.self) state.status = "ready";
    pushDutyEvent("online", "Возврат на линию: " + op.name, op.line);
    render();
    addToast({ kind: "success", title: "Оператор на линии", text: op.name + " готова принимать звонки.", duration: 3200 });
  }

  /* ---------------- Исходящий звонок и набор номера ---------------- */

  function startOutgoingCall(rawNumber) {
    if (state.active) {
      addToast({ kind: "warn", title: "Уже есть активный звонок", text: "Завершите текущий разговор, прежде чем звонить снова." });
      return;
    }
    const digits = normalizeDigits(rawNumber);
    if (digits.length < 2) {
      addToast({ kind: "warn", title: "Введите номер", text: "Номер должен содержать хотя бы две цифры." });
      return;
    }
    const number = String(rawNumber).trim();
    const matches = findEmployeesByNumber(digits);
    const emp = matches.length ? matches[0] : createGuestEmployee(number);
    const call = {
      id: "c-out-" + Math.random().toString(36).slice(2, 8),
      employeeId: emp.id,
      phone: matches.length ? emp.phone : number,
      reason: "Исходящий звонок оператора",
      category: "Исходящий",
      priority: "normal",
      channel: "телефон",
      waitingSince: Date.now(),
      attempts: 1,
      direction: "outgoing"
    };

    state.active = { call: call, startedAt: Date.now(), notes: "", usedArticles: [] };
    state.panel = "operator";
    state.view = "call";
    state.dialNumber = "";
    state.modal = null;
    state.kbQuery = "";
    state.selectedId = state.queue.length ? sortedQueue()[0].id : null;
    syncSelfOperator("busy", { caller: emp.name, topic: "Исходящий звонок", direction: "outgoing", startedAt: Date.now() });
    pushDutyEvent("call", "Исходящий звонок: Анна Соколова", emp.name + " · " + call.phone);
    if (window.API) window.API.outgoingStarted(call);
    render();
    addToast({ kind: "success", title: "Исходящий звонок", text: emp.name + " · " + (matches.length ? emp.phone : number), duration: 4200 });
  }

  function refreshDial(fromInput) {
    const input = $("#dial-input");
    if (input && !fromInput && input.value !== state.dialNumber) input.value = state.dialNumber;
    const side = $("#dial-side");
    if (side) side.innerHTML = dialSideHTML();
    const callBtn = $("#dial-call");
    if (callBtn) callBtn.disabled = normalizeDigits(state.dialNumber).length < 2;
  }

  /* ---------------- Обработчики ---------------- */

  function handleAction(action, el) {
    switch (action) {
      case "nav":
        state.view = el.dataset.view;
        render();
        break;

      case "req-filter":
        state.reqFilter = el.dataset.filter;
        render();
        break;

      case "req-assign": {
        const req = state.requests.find(function (x) { return x.id === el.dataset.id; });
        if (!req) break;
        req.assignee = "А. Соколова";
        req.state = "work";
        if (window.API) window.API.requestUpdated(req.id, { assignee: req.assignee, state: "work" });
        pushDutyEvent("info", "Назначено обращение: " + req.id, req.title);
        render();
        addToast({ kind: "success", title: "Обращение назначено", text: req.id + " · " + req.title, duration: 3600 });
        break;
      }

      case "req-close": {
        const req = state.requests.find(function (x) { return x.id === el.dataset.id; });
        if (!req) break;
        req.state = "done";
        req.overdue = false;
        if (window.API) window.API.requestUpdated(req.id, { state: "done" });
        pushDutyEvent("info", "Закрыто обращение: " + req.id, req.title);
        render();
        addToast({ kind: "success", title: "Обращение закрыто", text: req.id + " · " + req.title, duration: 3600 });
        break;
      }

      case "toggle-theme":
        state.theme = state.theme === "light" ? "dark" : "light";
        applyTheme();
        persist();
        addToast({
          kind: "info",
          title: state.theme === "light" ? "Светлая тема" : "Тёмная тема",
          text: "Оформление сохранено в браузере.",
          duration: 2200
        });
        break;

      case "open-dial":
        if (state.active) {
          addToast({ kind: "warn", title: "Уже есть активный звонок", text: "Завершите текущий разговор, прежде чем набирать новый номер." });
          break;
        }
        state.dialNumber = "";
        state.modal = "dial";
        renderModal();
        break;

      case "dial-key":
        state.dialNumber = (state.dialNumber || "") + el.dataset.key;
        refreshDial();
        break;

      case "dial-back":
        state.dialNumber = (state.dialNumber || "").slice(0, -1);
        refreshDial();
        break;

      case "dial-clear":
        state.dialNumber = "";
        refreshDial();
        break;

      case "dial-use":
        state.dialNumber = el.dataset.number || "";
        refreshDial();
        break;

      case "dial-call":
        startOutgoingCall(state.dialNumber);
        break;

      case "pause-op":
        state.pauseTargetId = el.dataset.id;
        state.pauseReason = "";
        state.modal = "pause";
        renderModal();
        break;

      case "choose-pause":
        state.pauseReason = el.dataset.reason || "";
        renderModal();
        break;

      case "confirm-pause":
        pauseOperator();
        break;

      case "resume-op":
        resumeOperator(el.dataset.id);
        break;

      case "analytics-period":
        state.analyticsPeriod = el.dataset.period;
        render();
        break;

      case "duty-open-call":
        state.panel = "operator";
        state.view = "queue";
        state.selectedId = el.dataset.id;
        persist();
        render();
        break;

      case "select-call":
        state.selectedId = el.dataset.id;
        render();
        break;

      case "connect":
        connectCall(el.dataset.id);
        break;

      case "edit-workplace": {
        const call = state.active ? state.active.call : null;
        const wp = call ? workplaceForCall(call, employeeForCall(call)) : null;
        state.editWorkplace = true;
        state.editPc = wp ? wp.pc : "";
        state.editIp = wp ? wp.ip : "";
        render();
        break;
      }

      case "cancel-edit-workplace":
        state.editWorkplace = false;
        state.editPc = "";
        state.editIp = "";
        render();
        break;

      case "save-workplace": {
        const call = state.active ? state.active.call : null;
        if (!call) break;
        const wp = workplaceForCall(call, employeeForCall(call));
        const pcInput = $("#edit-pc");
        const ipInput = $("#edit-ip");
        const pc = pcInput ? pcInput.value.trim() : state.editPc;
        const ip = ipInput ? ipInput.value.trim() : state.editIp;
        if (!pc) {
          addToast({ kind: "warn", title: "Укажите имя ПК", text: "Имя компьютера не может быть пустым.", duration: 3000 });
          break;
        }
        call.workplaceOverride = {
          id: "wp-override-" + call.id,
          pc: pc,
          ip: ip || (wp ? wp.ip : ""),
          os: wp ? wp.os : "",
          room: wp ? wp.room : "",
          company: wp ? wp.company : (employeeForCall(call) ? employeeForCall(call).company : "")
        };
        call.workplaceMissing = false;
        call.workplaceId = null;
        state.editWorkplace = false;
        state.editPc = "";
        state.editIp = "";
        render();
        addToast({ kind: "success", title: "Рабочее место обновлено", text: pc + " · " + (ip || "IP не указан"), duration: 3200 });
        break;
      }

      case "remote-connect": {
        const call = state.active ? state.active.call : null;
        const wp = call ? workplaceForCall(call, employeeForCall(call)) : null;
        if (!wp || !wp.ip) {
          addToast({ kind: "warn", title: "Нет данных для подключения", text: "Сначала укажите IP-адрес рабочего места.", duration: 3200 });
          break;
        }
        const cmd = "mstsc /v:" + wp.ip;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(cmd).then(function () {
            addToast({ kind: "success", title: "Команда скопирована", text: cmd + " — вставьте в «Выполнить» (Win+R).", duration: 4500 });
          }).catch(function () {
            addToast({ kind: "info", title: "Удалённое подключение", text: cmd, duration: 5000 });
          });
        } else {
          addToast({ kind: "info", title: "Удалённое подключение", text: cmd, duration: 5000 });
        }
        break;
      }

      case "postpone":
        postponeCall(el.dataset.id);
        break;

      case "transfer-queue":
        state.transferCallId = el.dataset.id;
        state.transferTo = null;
        state.modal = "transfer";
        renderModal();
        break;

      case "toggle-sound":
        state.sound = !state.sound;
        renderChrome();
        addToast({ kind: "info", title: state.sound ? "Звук включён" : "Звук выключен", text: state.sound ? "Уведомления о входящих звонках будут со звуком." : "Входящие звонки будут приходить без звука.", duration: 2600 });
        break;

      case "toggle-sim":
        state.simulation = !state.simulation;
        renderChrome();
        addToast({ kind: "info", title: state.simulation ? "Автоприём включён" : "Автоприём на паузе", text: state.simulation ? "Новые входящие будут появляться автоматически." : "Автоматические входящие остановлены. Очередь и активные звонки сохраняются.", duration: 3000 });
        break;

      case "open-article":
        openArticle(el.dataset.id);
        break;

      case "use-article":
        if (!state.active) break;
        if (state.active.usedArticles.indexOf(el.dataset.id) === -1) {
          state.active.usedArticles.push(el.dataset.id);
          addToast({ kind: "success", title: "Статья добавлена", text: "Статья отмечена как использованная в этом звонке.", duration: 3000 });
        }
        renderModal();
        refreshCallKb();
        break;

      case "close-modal":
        closeModal();
        break;

      case "end-call":
        if (!state.active) return;
        state.modal = "end";
        state.endResult = null;
        state.endComment = "";
        renderModal();
        break;

      case "choose-result":
        state.endResult = el.dataset.result;
        renderModal();
        break;

      case "confirm-end":
        if (!state.endResult) return;
        finalizeCall(state.endResult, "", "Звонок завершён");
        break;

      case "transfer-call":
        if (!state.active) return;
        state.transferCallId = null;
        state.modal = "transfer";
        state.transferTo = null;
        renderModal();
        break;

      case "choose-transfer":
        state.transferTo = el.dataset.target;
        state.transferNumber = "";
        renderModal();
        break;

      case "confirm-transfer": {
        let target = null;
        if (state.transferTo && String(state.transferTo).indexOf("op:") === 0) {
          const op = state.dutyOperators.find((o) => o.id === state.transferTo.slice(3));
          if (op) target = { id: op.id, name: op.name, person: op.name };
        } else if (state.transferNumber && String(state.transferNumber).trim()) {
          const num = String(state.transferNumber).trim();
          target = { id: "num", name: "Набранный номер", person: num };
        }
        if (!target) return;
        if (state.active) {
          finalizeCall("transferred", "Переведён: " + target.person + ".", "Звонок переведён");
        } else if (state.transferCallId) {
          transferQueuedCall(state.transferCallId, target);
        }
        break;
      }

      case "template":
        if (!state.active) return;
        state.active.notes = (state.active.notes ? state.active.notes.replace(/\s*$/, "") + "\n" : "") + "• " + el.dataset.text;
        {
          const ta = $("#call-notes");
          if (ta) {
            ta.value = state.active.notes;
            ta.focus();
            ta.selectionStart = ta.selectionEnd = ta.value.length;
          }
        }
        break;

      case "history-filter":
        state.historyFilter = el.dataset.filter;
        render();
        break;

      case "toggle-history":
        state.expandedHistoryId = state.expandedHistoryId === el.dataset.id ? null : el.dataset.id;
        {
          const list = $("#history-list");
          if (list) list.innerHTML = historyRowsHTML();
        }
        break;

      case "kb-cat":
        state.kbCategory = el.dataset.cat;
        render();
        break;

      case "copy":
        copyText(el.dataset.copy, el.dataset.label);
        break;

      case "dismiss-toast":
        dismissToast(el.dataset.toast);
        break;

      case "toast-go":
        state.panel = "operator";
        state.view = "queue";
        state.selectedId = el.dataset.call;
        dismissToast(el.dataset.toast);
        render();
        break;

      default:
        break;
    }
  }

  function onDocumentClick(event) {
    const backdrop = event.target.closest ? event.target.closest(".modal-backdrop") : null;
    if (backdrop && event.target === backdrop) {
      closeModal();
      return;
    }
    const actionEl = event.target.closest("[data-action]");
    if (!actionEl) return;
    handleAction(actionEl.dataset.action, actionEl);
  }

  function onInput(event) {
    const target = event.target;
    if (!target || !target.id) return;

    if (target.id === "call-notes" && state.active) {
      state.active.notes = target.value;
      return;
    }

    if (target.id === "end-comment") {
      state.endComment = target.value;
      return;
    }

    if (target.id === "kb-search") {
      state.kbQuery = target.value;
      refreshCallKb();
      return;
    }

    if (target.id === "kb-page-search") {
      state.kbQuery = target.value;
      refreshKbGrid();
      return;
    }

    if (target.id === "history-search") {
      state.historyQuery = target.value;
      const list = $("#history-list");
      if (list) list.innerHTML = historyRowsHTML();
      return;
    }

    if (target.id === "dial-input") {
      state.dialNumber = target.value;
      refreshDial(true);
      return;
    }

    if (target.id === "pause-custom") {
      state.pauseReason = target.value;
      $$(".pause-option").forEach(function (btn) {
        btn.classList.remove("active");
      });
      const confirm = $('[data-action="confirm-pause"]');
      if (confirm) confirm.disabled = !state.pauseReason.trim();
      return;
    }

    if (target.id === "edit-pc") {
      state.editPc = target.value;
      return;
    }

    if (target.id === "edit-ip") {
      state.editIp = target.value;
      return;
    }
  }

  function onChange(event) {
    const target = event.target;
    if (!target || !target.id) return;

    if (target.id === "ad-employee-select") {
      let call = null;
      if (state.active) call = state.active.call;
      else call = state.queue.find((c) => c.id === state.selectedId);
      if (!call) return;
      const emp = employeeById.get(target.value) || null;
      call.employeeId = emp ? emp.id : null;
      call.unknown = !emp;
      if (emp) {
        call.phone = emp.phone;
        if (call.workplaceMissing && workplaceById.get("wp-" + emp.id)) {
          call.workplaceMissing = false;
          call.workplaceId = "wp-" + emp.id;
        }
      } else {
        call.workplaceId = null;
      }
      render();
      if (emp) {
        addToast({ kind: "success", title: "Абонент определён", text: emp.name + " · " + emp.company + " (Active Directory)", duration: 3200 });
      }
      return;
    }

    if (target.id === "glpi-workplace-select") {
      let call = null;
      if (state.active) call = state.active.call;
      else call = state.queue.find((c) => c.id === state.selectedId);
      if (!call) return;
      const wp = workplaceById.get(target.value) || null;
      if (wp) {
        call.workplaceId = wp.id;
        call.workplaceMissing = false;
        render();
        addToast({ kind: "success", title: "Рабочее место указано", text: wp.pc + " · " + wp.ip + " (GLPI)", duration: 3200 });
      } else {
        call.workplaceId = null;
        call.workplaceMissing = true;
        render();
      }
      return;
    }
  }

  function onKeyDown(event) {
    if (event.key === "Escape" && state.modal) {
      closeModal();
      return;
    }
    if (event.key === "Enter" && event.target && event.target.id === "dial-input") {
      event.preventDefault();
      startOutgoingCall(state.dialNumber);
    }
  }

  /* ---------------- Таймеры ---------------- */

  function tick() {
    const now = new Date();
    const clock = $("#clock");
    if (clock) clock.textContent = pad(now.getHours()) + ":" + pad(now.getMinutes()) + ":" + pad(now.getSeconds());

    const idleClock = $("#idle-clock");
    if (idleClock) idleClock.textContent = pad(now.getHours()) + ":" + pad(now.getMinutes());

    $$("[data-since]").forEach(function (el) {
      const since = Number(el.dataset.since);
      if (!isFinite(since)) return;
      const sec = Math.floor((Date.now() - since) / 1000);
      el.textContent = fmtTimer(sec);
      el.classList.toggle("late", sec > 600);
    });

    if (state.active) {
      const timer = $("#call-timer");
      if (timer) timer.textContent = fmtTimer((Date.now() - state.active.startedAt) / 1000);
    }
  }

  /* ---------------- Инициализация ---------------- */

  function init() {
    document.addEventListener("click", onDocumentClick);
    document.addEventListener("input", onInput);
    document.addEventListener("change", onChange);
    document.addEventListener("keydown", onKeyDown);

    const statusSelect = $("#status-select");
    if (statusSelect) {
      statusSelect.addEventListener("change", function (event) {
        state.status = event.target.value;
        renderChrome();
        const status = STATUS_MAP[state.status] || STATUS_MAP.ready;
        addToast({ kind: "info", title: "Статус изменён", text: "Текущий статус: " + status.text + ".", duration: 2600 });
      });
    }

    const panelSelect = $("#panel-select");
    if (panelSelect) {
      panelSelect.addEventListener("change", function (event) {
        if (state.active) {
          event.target.value = state.panel;
          addToast({ kind: "warn", title: "Идёт звонок", text: "Завершите текущий разговор, чтобы сменить панель." });
          return;
        }
        state.panel = event.target.value;
        state.view = state.panel === "duty" ? "duty" : state.panel === "manager" ? "dashboard" : "queue";
        persist();
        render();
      });
    }

    render();
    tick();

    window.setInterval(tick, 1000);
    scheduleIncoming();

    window.setTimeout(function () {
      addToast({
        kind: "info",
        title: "Демо-режим",
        text: "Входящие звонки приходят автоматически. Нажмите на индикатор «Автоприём включён», чтобы поставить их на паузу.",
        duration: 7000
      });
    }, 1200);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
