(() => {
  "use strict";

  const { tr, esc, t } = DW;
  const S = window.TICKET_SEED;
  const KEY = "ticket";
  const root = document.getElementById("main");

  const VIEWS = {
    guest: { zh: "客戶", en: "Customer", hint: { zh: "你是遇到問題的客戶：送出工單、看回覆、補充說明。", en: "You have a problem: file a ticket, read replies, add details." } },
    admin: { zh: "客服後台", en: "Support desk", hint: { zh: "你是處理問題的人：篩選、回覆、改狀態。", en: "You handle the tickets: filter, reply, change status." } }
  };

  const STATUS = {
    new: { zh: "新的", en: "New", g: { zh: "已收到", en: "Received" }, cls: "info" },
    open: { zh: "處理中", en: "In progress", g: { zh: "處理中", en: "In progress" }, cls: "warn" },
    waiting: { zh: "等客戶回覆", en: "Waiting on customer", g: { zh: "等你回覆", en: "Waiting on you" }, cls: "accent" },
    done: { zh: "已解決", en: "Resolved", g: { zh: "已解決", en: "Resolved" }, cls: "ok" }
  };
  const PRIORITY = {
    high: { zh: "緊急", en: "Urgent", cls: "bad" },
    normal: { zh: "一般", en: "Normal", cls: "" },
    low: { zh: "不急", en: "Low", cls: "" }
  };
  const PRANK = { high: 0, normal: 1, low: 2 };

  const hAgo = (h) => new Date(Date.now() - h * 3600000).toISOString();
  const cat = (id) => S.categories.find((c) => c.id === id) || S.categories[3];

  let state = DW.load(KEY) || seed();

  function seed() {
    return {
      seq: 1046,
      tickets: S.tickets.map((x) => ({
        id: "t" + x.no, no: x.no, mine: x.mine, from: x.from, contact: x.contact, category: x.category,
        priority: x.priority, status: x.status, title: x.title, read: x.status !== "new",
        at: hAgo(x.h),
        updated: hAgo(x.messages[x.messages.length - 1].h),
        messages: x.messages.map((m) => ({ by: m.by, at: hAgo(m.h), text: m.text }))
      }))
    };
  }
  const persist = () => DW.save(KEY, state);
  const byId = (id) => state.tickets.find((x) => x.id === id);

  const ui = { sel: null, mySel: null, detail: false, filter: "active", q: "", tab: "mine", fresh: null, err: "" };

  const statusBadge = (tk, guest) => '<span class="badge ' + STATUS[tk.status].cls + '">' + esc(t(guest ? STATUS[tk.status].g : STATUS[tk.status])) + "</span>";
  const prioBadge = (tk) => (tk.priority === "high" ? '<span class="badge bad plain">' + esc(t(PRIORITY.high)) + "</span>" : "");

  function render() {
    const admin = DW.role() === "admin";
    root.innerHTML = DW.head(tr("客服工單", "Support tickets"),
      admin ? tr("每個問題一張單，緊急的排最前面。誰在等、誰處理完，一眼看清楚。", "One ticket per issue, urgent ones first. See who's waiting and what's done.")
            : tr("遇到問題就開一張工單，進度和回覆都在這裡，不怕訊息被洗掉。", "Open a ticket for any issue. Progress and replies stay here, not lost in a chat."),
      VIEWS) + (admin ? adminView() : guestView());
  }

  // ---- shared thread -------------------------------------------------------
  function thread(tk, guest) {
    return '<div class="thread">' + tk.messages.map((m) => {
      const staff = m.by === "staff";
      const who = staff ? S.staff + tr(" 客服", " Support") : tk.from;
      return '<div class="msg ' + (staff ? "staff" : "cust") + '">' +
        '<div class="msg-meta"><strong>' + esc(who) + "</strong> · " + esc(DW.ago(m.at)) + "</div>" +
        '<div class="msg-body">' + esc(t(m.text)) + "</div></div>";
    }).join("") + "</div>";
  }

  function ticketHead(tk, guest) {
    return '<div class="tk-head"><p class="tk-no num">#' + tk.no + " · " + esc(t(cat(tk.category))) + " · " + tr("建立於 ", "opened ") + esc(DW.stamp(tk.at)) + "</p>" +
      "<h2>" + esc(t(tk.title)) + "</h2>" +
      '<div class="tk-badges">' + statusBadge(tk, guest) + prioBadge(tk) + (guest ? "" : '<span class="tk-from">' + esc(tk.from) + " · " + esc(tk.contact) + "</span>") + "</div></div>";
  }

  // ---- support desk --------------------------------------------------------
  function counts() {
    const c = { new: 0, open: 0, waiting: 0, done: 0 };
    state.tickets.forEach((x) => { c[x.status] += 1; });
    return c;
  }

  function filtered() {
    const q = ui.q.trim().toLowerCase();
    return state.tickets
      .filter((x) => (ui.filter === "all" ? true : ui.filter === "active" ? x.status !== "done" : ui.filter === "urgent" ? x.priority === "high" && x.status !== "done" : x.status === ui.filter))
      .filter((x) => !q || [t(x.title), x.from, x.contact, "#" + x.no, ...x.messages.map((m) => t(m.text))].join(" ").toLowerCase().includes(q))
      .sort((a, b) => (a.status === "done") - (b.status === "done") || PRANK[a.priority] - PRANK[b.priority] || b.updated.localeCompare(a.updated));
  }

  function listHtml() {
    const list = filtered();
    if (!list.length) return '<div class="empty"><strong>' + tr("沒有符合的工單", "No matching tickets") + "</strong>" + tr("換個篩選或關鍵字。", "Try another filter or search.") + "</div>";
    return '<div class="list">' + list.map((x) =>
      '<button type="button" class="item' + (x.read ? "" : " unread") + '" data-sel="' + x.id + '" aria-current="' + (x.id === ui.sel) + '">' +
        '<span><span class="item-title">' + esc(t(x.title)) + "</span>" +
          '<span class="item-sub">#' + x.no + " · " + esc(x.from) + " · " + esc(DW.ago(x.updated)) + "</span></span>" +
        '<span class="item-end">' + statusBadge(x) + prioBadge(x) + "</span></button>").join("") + "</div>";
  }

  function adminView() {
    const c = counts();
    const stats = '<div class="stats">' +
      stat(t(STATUS.new), c.new, tr("還沒人看", "untouched"), c.new ? "info" : "") +
      stat(t(STATUS.open), c.open, tr("正在處理", "being worked on"), c.open ? "warn" : "") +
      stat(t(STATUS.waiting), c.waiting, tr("球在客戶那邊", "ball's in their court")) +
      stat(t(STATUS.done), c.done, tr("已結案", "closed"), "ok") +
    "</div>";
    const urgent = state.tickets.filter((x) => x.priority === "high" && x.status !== "done").length;
    const chips = [
      ["active", tr("未結案", "Open"), c.new + c.open + c.waiting],
      ["urgent", tr("緊急", "Urgent"), urgent],
      ["new", t(STATUS.new), c.new],
      ["open", t(STATUS.open), c.open],
      ["waiting", t(STATUS.waiting), c.waiting],
      ["done", t(STATUS.done), c.done],
      ["all", tr("全部", "All"), state.tickets.length]
    ].map(([id, label, n]) => '<button type="button" class="chip" data-filter="' + id + '" aria-pressed="' + (ui.filter === id) + '">' + esc(label) + ' <span class="count">' + n + "</span></button>").join("");

    if (!byId(ui.sel)) { const f = filtered()[0]; ui.sel = f ? f.id : null; }
    const tk = byId(ui.sel);
    if (tk && !tk.read && (ui.detail || window.innerWidth >= 880)) { tk.read = true; persist(); }

    return stats +
      '<div class="split wide-detail' + (ui.detail ? " show-detail" : "") + '">' +
        '<div class="master">' +
          '<div class="toolbar"><label class="search"><input class="field" type="search" id="tk-search" placeholder="' + tr("搜尋標題、客戶、內容、#編號", "Search title, customer, text, #no.") + '" value="' + esc(ui.q) + '" aria-label="' + tr("搜尋", "Search") + '"></label></div>' +
          '<div class="chips" style="margin-bottom:12px">' + chips + "</div>" +
          '<div id="tk-list">' + listHtml() + "</div>" +
        "</div>" +
        '<div class="detail">' + (tk ? adminDetail(tk) : '<div class="empty"><strong>' + tr("沒有工單", "No tickets") + "</strong></div>") + "</div>" +
      "</div>";
  }

  function stat(label, value, foot, cls) {
    return '<div class="stat"><div class="stat-label">' + esc(label) + '</div><div class="stat-value' + (cls ? " " + cls : "") + '">' + esc(value) + '</div><div class="stat-foot">' + esc(foot) + "</div></div>";
  }

  function adminDetail(tk) {
    const sel = (name, map, val) => '<label class="field-label inline"><span>' + (name === "status" ? tr("狀態", "Status") : tr("緊急程度", "Priority")) + "</span>" +
      '<select class="field" data-set="' + name + '">' + Object.keys(map).map((k) => '<option value="' + k + '"' + (k === val ? " selected" : "") + ">" + esc(t(map[k])) + "</option>").join("") + "</select></label>";
    const done = tk.status === "done";
    return '<button type="button" class="btn-ghost back" data-act="back">← ' + tr("工單列表", "All tickets") + "</button>" +
      '<section class="card">' + ticketHead(tk, false) +
        '<div class="tk-controls">' + sel("status", STATUS, tk.status) + sel("priority", PRIORITY, tk.priority) + "</div>" +
        thread(tk, false) +
        (done
          ? '<div class="banner-ok">' + tr("這張已結案。客戶再回覆的話會自動重新打開。", "Resolved. If the customer replies it reopens automatically.") +
              ' <button type="button" class="link-btn" data-act="reopen">' + tr("重新打開", "Reopen") + "</button></div>"
          : '<form id="reply-form" class="composer">' +
              '<div class="canned"><span class="hint">' + tr("常用回覆：", "Quick replies:") + "</span>" +
                S.canned.map((c, i) => '<button type="button" class="chip" data-canned="' + i + '">' + esc(t(c).slice(0, 14)) + "…</button>").join("") + "</div>" +
              '<label class="field-label"><span class="sr">' + tr("回覆內容", "Reply") + '</span><textarea class="field" name="text" placeholder="' + tr("回覆給 ", "Reply to ") + esc(tk.from) + '…"></textarea></label>' +
              (ui.err ? '<p class="err">' + esc(ui.err) + "</p>" : "") +
              '<div class="actions"><button type="submit" class="btn" value="waiting">' + tr("送出回覆", "Send reply") + "</button>" +
                '<button type="submit" class="btn-ghost" value="done">' + tr("回覆並結案", "Reply and resolve") + "</button></div>" +
              '<p class="hint">' + tr("送出回覆後狀態會變成「等客戶回覆」。", "Sending moves it to “Waiting on customer”.") + "</p>" +
            "</form>") +
      "</section>";
  }

  // ---- customer ------------------------------------------------------------
  function guestView() {
    const mine = state.tickets.filter((x) => x.mine).sort((a, b) => b.updated.localeCompare(a.updated));
    const tabs = '<div class="tabs" role="group">' +
      '<button type="button" data-tab="mine" aria-pressed="' + (ui.tab === "mine") + '">' + tr("我的工單", "My tickets") + " (" + mine.length + ")</button>" +
      '<button type="button" data-tab="new" aria-pressed="' + (ui.tab === "new") + '">' + tr("＋ 回報新問題", "+ Report a problem") + "</button></div>";
    if (ui.tab === "new") return tabs + newForm();
    if (!mine.length) {
      return tabs + '<div class="empty"><strong>' + tr("你還沒開過工單", "No tickets yet") + "</strong>" + tr("有問題就回報，我們會在這裡回覆你。", "Report a problem and we'll reply right here.") +
        '<div class="actions"><button type="button" class="btn" data-tab="new">' + tr("回報新問題", "Report a problem") + "</button></div></div>";
    }
    if (!mine.some((x) => x.id === ui.mySel)) ui.mySel = mine[0].id;
    const tk = byId(ui.mySel);
    const list = '<div class="list">' + mine.map((x) =>
      '<button type="button" class="item" data-mysel="' + x.id + '" aria-current="' + (x.id === ui.mySel) + '">' +
        '<span><span class="item-title">' + esc(t(x.title)) + '</span><span class="item-sub">#' + x.no + " · " + esc(DW.ago(x.updated)) + "</span></span>" +
        '<span class="item-end">' + statusBadge(x, true) + "</span></button>").join("") + "</div>";
    const done = tk.status === "done";
    const fresh = ui.fresh === tk.id
      ? '<div class="banner-ok"><strong>' + tr("已送出！", "Sent!") + "</strong> " + tr("工單編號 #", "Ticket #") + tk.no + tr("，通常 1 個工作天內回覆。切到「客服後台」看看對方收到的樣子。", ". We usually reply within one working day. Switch to “Support desk” to see it arrive.") + "</div>"
      : "";
    return tabs +
      '<div class="split wide-detail' + (ui.detail ? " show-detail" : "") + '">' +
        '<div class="master">' + list + "</div>" +
        '<div class="detail"><button type="button" class="btn-ghost back" data-act="back">← ' + tr("我的工單", "My tickets") + "</button>" +
          fresh +
          '<section class="card">' + ticketHead(tk, true) + thread(tk, true) +
            '<form id="cust-form" class="composer">' +
              '<label class="field-label"><span>' + (done ? tr("問題又出現了？直接回覆會重新打開", "Problem's back? Replying reopens it") : tr("補充說明", "Add details")) + "</span>" +
                '<textarea class="field" name="text" placeholder="' + tr("例如：補上截圖連結、再描述一次狀況", "e.g. a screenshot link, more detail") + '"></textarea></label>' +
              (ui.err ? '<p class="err">' + esc(ui.err) + "</p>" : "") +
              '<div class="actions"><button type="submit" class="btn">' + tr("送出", "Send") + "</button>" +
                (done ? "" : '<button type="button" class="btn-ghost" data-act="cust-close">' + tr("問題解決了，結案", "It's solved, close it") + "</button>") + "</div>" +
            "</form>" +
          "</section></div>" +
      "</div>";
  }

  function newForm() {
    return '<section class="card new-tk"><h2>' + tr("回報新問題", "Report a problem") + '</h2><p class="card-sub">' + tr("寫得越清楚，處理得越快。", "The clearer it is, the faster it's fixed.") + "</p>" +
      '<form id="new-form" novalidate>' +
        '<div class="form-grid" style="margin-top:16px">' +
          '<label class="field-label"><span>' + tr("你的名字", "Your name") + ' <span class="req">*</span></span><input class="field" name="from" autocomplete="name"></label>' +
          '<label class="field-label"><span>' + tr("怎麼聯絡你", "How to reach you") + ' <span class="req">*</span></span><input class="field" name="contact" placeholder="' + tr("Email 或 Telegram", "Email or Telegram") + '"></label>' +
        "</div>" +
        '<fieldset class="cats"><legend>' + tr("問題類型", "Type of issue") + "</legend>" +
          S.categories.map((c, i) => '<label class="cat"><input type="radio" name="category" value="' + c.id + '"' + (i === 0 ? " checked" : "") + "><span>" + esc(t(c)) + "</span></label>").join("") +
        "</fieldset>" +
        '<label class="field-label"><span>' + tr("一句話說明問題", "The problem in one line") + ' <span class="req">*</span></span><input class="field" name="title" maxlength="80" placeholder="' + tr("例如：結帳頁按鈕按不下去", "e.g. checkout button does nothing") + '"></label>' +
        '<label class="field-label"><span>' + tr("詳細描述", "Details") + ' <span class="req">*</span></span><textarea class="field" name="body" placeholder="' + tr("在哪一頁？做了什麼？看到什麼？用手機還是電腦？", "Which page? What did you do? What happened? Phone or computer?") + '"></textarea></label>' +
        '<label class="check"><input type="checkbox" name="urgent"> <span>' + tr("很急：正在影響生意或客人", "Urgent: it's hurting business right now") + "</span></label>" +
        (ui.err ? '<p class="err">' + esc(ui.err) + "</p>" : "") +
        '<button type="submit" class="btn">' + tr("送出工單", "Submit ticket") + "</button>" +
      "</form></section>";
  }

  // ---- events --------------------------------------------------------------
  root.addEventListener("input", (e) => {
    if (e.target.id === "tk-search") {
      ui.q = e.target.value;
      root.querySelector("#tk-list").innerHTML = listHtml();
    }
  });

  root.addEventListener("change", (e) => {
    const s = e.target.dataset.set;
    const tk = byId(ui.sel);
    if (!s || !tk) return;
    tk[s] = e.target.value;
    tk.updated = new Date().toISOString();
    persist();
    render();
    DW.toast("#" + tk.no + " → " + t((s === "status" ? STATUS : PRIORITY)[tk[s]]));
  });

  root.addEventListener("click", (e) => {
    const el = e.target.closest("button");
    if (!el) return;
    const d = el.dataset;
    if (d.filter) { ui.filter = d.filter; ui.sel = null; return render(); }
    if (d.sel) { ui.sel = d.sel; ui.detail = true; ui.err = ""; render(); return window.innerWidth < 880 && window.scrollTo({ top: 0 }); }
    if (d.mysel) { ui.mySel = d.mysel; ui.detail = true; ui.fresh = null; ui.err = ""; render(); return window.innerWidth < 880 && window.scrollTo({ top: 0 }); }
    if (d.tab) { ui.tab = d.tab; ui.detail = false; ui.err = ""; return render(); }
    if (d.canned) {
      const ta = root.querySelector("#reply-form textarea");
      ta.value = (ta.value ? ta.value.trim() + "\n" : "") + t(S.canned[Number(d.canned)]);
      ta.focus();
      return;
    }
    switch (d.act) {
      case "back": ui.detail = false; render(); break;
      case "reopen": {
        const tk = byId(ui.sel);
        tk.status = "open"; tk.updated = new Date().toISOString();
        persist(); render();
        break;
      }
      case "cust-close": {
        const tk = byId(ui.mySel);
        tk.status = "done"; tk.updated = new Date().toISOString();
        persist(); render();
        DW.toast(tr("已結案，謝謝回報！", "Closed. Thanks for reporting!"));
        break;
      }
    }
  });

  root.addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target;
    const now = new Date().toISOString();
    if (f.id === "reply-form") {
      const tk = byId(ui.sel);
      const text = f.text.value.trim();
      if (!text) { ui.err = tr("先寫點什麼再送出。", "Write something first."); return render(); }
      ui.err = "";
      tk.messages.push({ by: "staff", at: now, text });
      tk.status = e.submitter && e.submitter.value === "done" ? "done" : "waiting";
      tk.updated = now;
      persist(); render();
      DW.toast(tk.status === "done" ? tr("已回覆並結案", "Replied and resolved") : tr("已回覆，等客戶回覆", "Replied. Waiting on customer"));
    } else if (f.id === "cust-form") {
      const tk = byId(ui.mySel);
      const text = f.text.value.trim();
      if (!text) { ui.err = tr("先寫點什麼再送出。", "Write something first."); return render(); }
      ui.err = "";
      tk.messages.push({ by: "customer", at: now, text });
      if (tk.status === "waiting" || tk.status === "done") tk.status = "open";
      tk.updated = now;
      tk.read = false;
      persist(); render();
      DW.toast(tr("已送出，客服會看到。", "Sent. Support will see it."));
    } else if (f.id === "new-form") {
      const v = (n) => f[n].value.trim();
      if (!v("from") || !v("contact") || !v("title") || !v("body")) { ui.err = tr("有 * 的欄位都要填。", "Please fill every field marked *."); return render(); }
      ui.err = "";
      const no = state.seq++;
      const tk = {
        id: "t" + no, no, mine: true, from: v("from"), contact: v("contact"), category: f.category.value,
        priority: f.urgent.checked ? "high" : "normal", status: "new", title: v("title"), read: false, at: now, updated: now,
        messages: [{ by: "customer", at: now, text: v("body") }]
      };
      state.tickets.unshift(tk);
      persist();
      ui.tab = "mine"; ui.mySel = tk.id; ui.fresh = tk.id; ui.detail = true;
      render();
      window.scrollTo({ top: 0 });
    }
  });

  DW.onChange(render);
  render();
})();
