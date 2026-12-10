(() => {
  "use strict";

  const LANG_KEY = "oece-demo-lang";
  const PREFIX = "oece-v2-";
  const listeners = [];

  const PRODUCTS = [
    { id: "booking", zh: "預約", en: "Booking" },
    { id: "quote", zh: "報價單", en: "Quotes" },
    { id: "ticket", zh: "工單", en: "Support" },
    { id: "stock", zh: "庫存", en: "Inventory" }
  ];

  // Order: ?lang= in the URL (remembered) > the visitor's earlier choice > browser language.
  const browserLang = () => {
    const list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""];
    return /^zh/i.test(list[0] || "") ? "zh" : "en";
  };
  const urlLang = new URLSearchParams(window.location.search).get("lang");
  if (urlLang === "zh" || urlLang === "en") {
    try { localStorage.setItem(LANG_KEY, urlLang); } catch (e) {}
  }
  const lang = () => {
    try {
      const v = localStorage.getItem(LANG_KEY) || localStorage.getItem("dw-demo-lang");
      if (v === "en" || v === "zh") return v;
    } catch (e) {}
    return browserLang();
  };
  const isZh = () => lang() !== "en";
  const tr = (zh, en) => (isZh() ? zh : en);
  const t = (map) => (!map ? "" : typeof map === "string" ? map : map[lang()] || map.zh || "");

  const esc = (value) => String(value == null ? "" : value).replace(/[&<>"']/g, (ch) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);

  const productId = () => document.body.dataset.product || "home";

  const load = (key) => {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  };
  const save = (key, value) => {
    try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); } catch (e) {}
  };

  // ---- dates -------------------------------------------------------------
  const pad = (n) => String(n).padStart(2, "0");
  const ymd = (d) => {
    const x = d instanceof Date ? d : new Date(d);
    return x.getFullYear() + "-" + pad(x.getMonth() + 1) + "-" + pad(x.getDate());
  };
  const fromYmd = (s) => {
    const [y, m, d] = s.split("-").map(Number);
    return new Date(y, m - 1, d, 12, 0, 0, 0);
  };
  const addDays = (d, n) => {
    const x = new Date(d instanceof Date ? d.getTime() : d);
    x.setHours(12, 0, 0, 0);
    x.setDate(x.getDate() + n);
    return x;
  };
  const WD = { zh: ["週日", "週一", "週二", "週三", "週四", "週五", "週六"], en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] };
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const weekday = (s) => WD[lang()][fromYmd(s).getDay()];
  const dateLabel = (s) => {
    const d = fromYmd(s);
    return isZh()
      ? (d.getMonth() + 1) + "月" + d.getDate() + "日 " + WD.zh[d.getDay()]
      : WD.en[d.getDay()] + ", " + MON[d.getMonth()] + " " + d.getDate();
  };
  const shortDate = (s) => {
    const d = fromYmd(s);
    return isZh() ? (d.getMonth() + 1) + "/" + d.getDate() : MON[d.getMonth()] + " " + d.getDate();
  };
  const relDay = (s) => {
    const diff = Math.round((fromYmd(s) - fromYmd(ymd(new Date()))) / 86400000);
    if (diff === 0) return tr("今天", "Today");
    if (diff === 1) return tr("明天", "Tomorrow");
    if (diff === -1) return tr("昨天", "Yesterday");
    return weekday(s);
  };
  const stamp = (iso) => {
    const d = new Date(iso);
    return (isZh() ? (d.getMonth() + 1) + "/" + d.getDate() : MON[d.getMonth()] + " " + d.getDate()) +
      " " + pad(d.getHours()) + ":" + pad(d.getMinutes());
  };
  const ago = (iso) => {
    const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
    if (s < 60) return tr("剛剛", "just now");
    if (s < 3600) return Math.floor(s / 60) + tr(" 分鐘前", " min ago");
    if (s < 86400) return Math.floor(s / 3600) + tr(" 小時前", " h ago");
    if (s < 86400 * 7) return Math.floor(s / 86400) + tr(" 天前", " d ago");
    return stamp(iso);
  };
  const toMin = (hhmm) => {
    const [h, m] = hhmm.split(":").map(Number);
    return h * 60 + m;
  };
  const fromMin = (n) => pad(Math.floor(n / 60)) + ":" + pad(n % 60);

  const money = (n) => "NT$" + Math.round(Number(n) || 0).toLocaleString("en-US");

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  // ---- roles (who is looking at the demo) --------------------------------
  const role = () => {
    try {
      return localStorage.getItem(PREFIX + "role-" + productId()) === "admin" ? "admin" : "guest";
    } catch (e) {
      return "guest";
    }
  };
  const setRole = (next) => {
    try { localStorage.setItem(PREFIX + "role-" + productId(), next === "admin" ? "admin" : "guest"); } catch (e) {}
    emit();
    window.scrollTo({ top: 0 });
  };

  /* Page heading plus the "who are you" switch. views = { guest: {zh,en,hintZh,hintEn}, admin: {...} } */
  const head = (title, desc, views) => {
    let sw = "";
    if (views) {
      const r = role();
      const btn = (id) =>
        '<button type="button" data-set-role="' + id + '" aria-pressed="' + (r === id) + '">' + esc(t(views[id])) + "</button>";
      sw =
        '<div class="viewswitch">' +
          '<span class="vs-label">' + tr("切換視角", "Switch view") + "</span>" +
          '<div class="seg seg-lg" role="group" aria-label="' + tr("切換視角", "Switch view") + '">' + btn("guest") + btn("admin") + "</div>" +
          '<p class="vs-hint">' + esc(t(views[r].hint)) + "</p>" +
        "</div>";
    }
    return '<div class="page-head"><div class="ph-text"><h1>' + esc(title) + '</h1><p class="lede">' + esc(desc) + "</p></div>" + sw + "</div>";
  };

  // ---- toast -------------------------------------------------------------
  let toastTimer = null;
  const toast = (msg, kind) => {
    let el = document.getElementById("toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "toast";
      el.className = "toast";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.dataset.kind = kind || "ok";
    el.classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("on"), 2600);
  };

  const download = (name, text, type) => {
    const blob = new Blob([text], { type: type || "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };

  const resetDemo = () => {
    const p = productId();
    if (!window.confirm(tr("把這個演示恢復成一開始的示範資料？你自己加的內容會清掉。", "Reset this demo to its starting sample data? Anything you added will be cleared."))) return;
    try {
      localStorage.removeItem(PREFIX + p);
      localStorage.removeItem("dw-" + p + "-v1");
    } catch (e) {}
    window.location.reload();
  };

  // ---- chrome ------------------------------------------------------------
  const META = {
    home: {
      zh: ["OECE · 四個網頁小系統演示", "OECE 作品：線上預約、報價單、客服工單、庫存管理四個網頁小系統，點開就能試。示範資料，不用註冊，只存在你的瀏覽器。"],
      en: ["OECE · Four small web app demos", "OECE work: online booking, quotes, support tickets and inventory. Open one and try it. Sample data, no sign-up, nothing leaves your browser."]
    },
    booking: {
      zh: ["線上預約 · OECE", "線上預約演示：客人自己選服務、挑時段、留下聯絡方式；店家後台看每日預約、標記到店、設定公休。示範資料只存在你的瀏覽器。"],
      en: ["Online booking · OECE", "Booking demo: customers pick a service and a time themselves; the owner sees each day, marks arrivals and closes days. Sample data stays in your browser."]
    },
    quote: {
      zh: ["報價單 · OECE", "報價單演示：接案方幾分鐘開好報價，客戶線上看、簽名接受或婉拒。項目、折扣、稅金自動計算。示範資料只存在你的瀏覽器。"],
      en: ["Quotes · OECE", "Quote demo: write a quote in minutes; the client reads it online and signs to accept or declines. Discount and tax add up by themselves. Sample data stays in your browser."]
    },
    ticket: {
      zh: ["客服工單 · OECE", "客服工單演示：客人送出問題、追蹤進度；客服依狀態與緊急程度篩選、回覆、結案。示範資料只存在你的瀏覽器。"],
      en: ["Support tickets · OECE", "Support demo: customers file issues and follow progress; the desk filters by status and urgency, replies and resolves. Sample data stays in your browser."]
    },
    stock: {
      zh: ["庫存管理 · OECE", "庫存管理演示：進貨、出貨、盤點一鍵記錄，低於安全量自動提醒，可匯出 CSV。示範資料只存在你的瀏覽器。"],
      en: ["Inventory · OECE", "Inventory demo: log stock in, out and counts in a tap, get flagged when anything runs low, export CSV. Sample data stays in your browser."]
    }
  };

  const setMeta = (sel, value) => {
    const el = document.querySelector(sel);
    if (el) el.setAttribute("content", value);
  };

  const applyLangAttr = () => {
    document.documentElement.lang = isZh() ? "zh-Hant" : "en";
    document.documentElement.dataset.lang = lang();
    const m = META[productId()];
    if (!m) return;
    const [title, desc] = m[lang()];
    document.title = title;
    setMeta('meta[name="description"]', desc);
    setMeta('meta[property="og:title"]', title);
    setMeta('meta[property="og:description"]', desc);
    setMeta('meta[property="og:locale"]', isZh() ? "zh_TW" : "en_US");
  };

  /* Re-rendering on a language switch must not wipe what someone was halfway through typing.
     Fields backed by app state (data-f / data-lf / search boxes) are left to the app. */
  const formFields = () => Array.from(document.querySelectorAll("#main form[id] [name]"))
    .filter((el) => !el.dataset.f && !el.dataset.lf && el.type !== "search" && el.type !== "submit" && el.type !== "button");
  const snapshotForms = () => formFields().map((el) => ({
    key: el.form.id + ":" + el.name + ":" + (el.type === "radio" ? el.value : ""),
    value: el.type === "checkbox" || el.type === "radio" ? el.checked : el.value
  }));
  const restoreForms = (snap) => {
    const map = new Map(snap.map((x) => [x.key, x.value]));
    formFields().forEach((el) => {
      const key = el.form.id + ":" + el.name + ":" + (el.type === "radio" ? el.value : "");
      if (!map.has(key)) return;
      if (el.type === "checkbox" || el.type === "radio") el.checked = map.get(key);
      else el.value = map.get(key);
    });
  };

  const applyStatic = () => {
    document.querySelectorAll("[data-zh]").forEach((el) => {
      const v = el.getAttribute(isZh() ? "data-zh" : "data-en");
      if (v != null) el.textContent = v;
    });
    const skip = document.querySelector(".skip");
    if (skip) skip.textContent = tr("跳到內容", "Skip to content");
  };

  const paintChrome = () => {
    const header = document.querySelector("[data-chrome]");
    if (!header) return;
    const current = productId();
    const home = current === "home";
    const links = PRODUCTS.map((p) =>
      '<a href="' + (home ? p.id + "/" : "../" + p.id + "/") + '"' + (p.id === current ? ' aria-current="page"' : "") + ">" +
        esc(t(p)) + "</a>").join("");
    header.innerHTML =
      '<div class="top-inner">' +
        '<a class="brand" href="' + (home ? "./" : "../") + '">OECE <span class="brand-tag">Demo</span></a>' +
        '<nav class="prod" aria-label="' + tr("演示", "Demos") + '">' + links + "</nav>" +
        '<div class="tools">' +
          (home ? "" : '<button type="button" class="btn-ghost btn-sm" data-reset>' + tr("重置資料", "Reset") + "</button>") +
          '<div class="seg" role="group" aria-label="' + tr("語言", "Language") + '">' +
            '<button type="button" data-set-lang="zh" aria-pressed="' + isZh() + '">繁中</button>' +
            '<button type="button" data-set-lang="en" aria-pressed="' + !isZh() + '">EN</button>' +
          "</div>" +
        "</div>" +
      "</div>";
  };

  const emit = (keepForms) => {
    const snap = keepForms ? snapshotForms() : null;
    applyLangAttr();
    applyStatic();
    paintChrome();
    listeners.forEach((fn) => fn());
    if (snap) restoreForms(snap);
  };

  const setLang = (next) => {
    const L = next === "en" ? "en" : "zh";
    try { localStorage.setItem(LANG_KEY, L); } catch (e) {}
    // keep the choice in the address bar so a copied link opens in the same language
    try {
      const u = new URL(window.location.href);
      u.searchParams.set("lang", L);
      window.history.replaceState(null, "", u);
    } catch (e) {}
    emit(true);
  };

  document.addEventListener("click", (e) => {
    const langBtn = e.target.closest("[data-set-lang]");
    if (langBtn) return setLang(langBtn.dataset.setLang);
    const roleBtn = e.target.closest("[data-set-role]");
    if (roleBtn) return setRole(roleBtn.dataset.setRole);
    if (e.target.closest("[data-reset]")) resetDemo();
  });

  applyLangAttr();
  applyStatic();
  paintChrome();

  window.DW = {
    lang, isZh, tr, t, esc, load, save,
    ymd, fromYmd, addDays, weekday, dateLabel, shortDate, relDay, stamp, ago, toMin, fromMin,
    money, uid, role, setRole, head, toast, download,
    onChange: (fn) => listeners.push(fn)
  };
})();
