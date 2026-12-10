(() => {
  "use strict";

  const { tr, esc, t } = DW;
  const S = window.QUOTE_SEED;
  const KEY = "quote";
  const root = document.getElementById("main");

  const VIEWS = {
    guest: { zh: "客戶", en: "Client", hint: { zh: "你是收到報價的客戶：看清楚內容，簽名接受或婉拒。", en: "You received a quote: read it, then sign to accept or decline." } },
    admin: { zh: "接案方", en: "Studio", hint: { zh: "你是開報價的人：列項目、算金額、送給客戶、追蹤回覆。", en: "You write the quotes: add lines, send them, track replies." } }
  };

  const STATUS = {
    draft: { zh: "草稿", en: "Draft", cls: "" },
    sent: { zh: "等待回覆", en: "Awaiting reply", cls: "info" },
    accepted: { zh: "已接受", en: "Accepted", cls: "ok" },
    declined: { zh: "已婉拒", en: "Declined", cls: "bad" },
    expired: { zh: "已過期", en: "Expired", cls: "warn" }
  };

  const today = () => DW.ymd(new Date());
  const lineId = () => "l" + DW.uid();

  let state = DW.load(KEY) || seed();

  function seed() {
    const quotes = S.quotes.map((q, i) => ({
      id: "q" + i,
      no: q.no,
      client: q.client,
      contact: q.contact,
      project: q.project,
      issued: DW.ymd(DW.addDays(new Date(), -q.issuedAgo)),
      validDays: S.validDays,
      discount: q.discount,
      taxRate: S.taxRate,
      note: q.note,
      status: q.status,
      signer: q.signer || "",
      reason: "",
      decidedAt: q.decidedAgo != null ? DW.addDays(new Date(), -q.decidedAgo).toISOString() : null,
      items: q.items.map((it) => ({ id: lineId(), name: it.name, desc: it.desc, qty: it.qty, unit: it.unit }))
    }));
    return { quotes, seq: 16 };
  }

  let saveTimer = null;
  const persist = (soon) => {
    clearTimeout(saveTimer);
    if (soon) saveTimer = setTimeout(() => DW.save(KEY, state), 250);
    else DW.save(KEY, state);
  };

  const byId = (id) => state.quotes.find((q) => q.id === id);
  const validUntil = (q) => DW.ymd(DW.addDays(DW.fromYmd(q.issued), q.validDays));
  const effective = (q) => (q.status === "sent" && today() > validUntil(q) ? "expired" : q.status);
  const badge = (q) => { const s = STATUS[effective(q)]; return '<span class="badge ' + s.cls + '">' + esc(t(s)) + "</span>"; };

  function totals(q) {
    const sub = q.items.reduce((sum, it) => sum + (Number(it.qty) || 0) * (Number(it.unit) || 0), 0);
    const disc = Math.min(sub, Math.max(0, Number(q.discount) || 0));
    const tax = Math.round((sub - disc) * (Number(q.taxRate) || 0) / 100);
    return { sub, disc, tax, total: sub - disc + tax };
  }

  const ui = { sel: null, gsel: null, detail: false, filter: "all", mode: null, err: "" };

  // ---- shared document -----------------------------------------------------
  function doc(q, extraClass) {
    const tt = totals(q);
    const rows = q.items.filter((it) => t(it.name) || it.unit).map((it) =>
      '<div class="doc-row">' +
        '<div class="doc-item"><strong>' + esc(t(it.name) || tr("（未命名項目）", "(untitled line)")) + "</strong>" +
          (t(it.desc) ? '<span>' + esc(t(it.desc)) + "</span>" : "") +
          '<span class="doc-math num">' + it.qty + " × " + DW.money(it.unit) + "</span></div>" +
        '<div class="num doc-c-qty">' + it.qty + "</div>" +
        '<div class="num doc-c-unit">' + DW.money(it.unit) + "</div>" +
        '<div class="num">' + DW.money(it.qty * it.unit) + "</div>" +
      "</div>").join("");
    const st = effective(q);
    const stamp = st === "accepted" ? '<div class="doc-stamp ok">' + tr("已接受", "ACCEPTED") + "</div>"
      : st === "declined" ? '<div class="doc-stamp bad">' + tr("已婉拒", "DECLINED") + "</div>"
      : st === "draft" ? '<div class="doc-stamp draft">' + tr("草稿", "DRAFT") + "</div>" : "";
    return '<article class="doc' + (extraClass ? " " + extraClass : "") + '">' + stamp +
      '<header class="doc-top"><div><div class="doc-brand">' + esc(S.studio.name) + '</div><div class="doc-muted">' + esc(S.studio.contact) + "</div></div>" +
        '<div class="doc-right"><div class="doc-h">' + tr("報價單", "Quotation") + '</div><div class="doc-muted num">' + esc(q.no) + "</div></div></header>" +
      '<div class="doc-meta">' +
        "<div><div class=\"doc-label\">" + tr("客戶", "Client") + "</div><div>" + esc(t(q.client) || "—") + "</div>" + (q.contact ? '<div class="doc-muted">' + esc(q.contact) + "</div>" : "") + "</div>" +
        "<div><div class=\"doc-label\">" + tr("專案", "Project") + "</div><div>" + esc(t(q.project) || "—") + "</div></div>" +
        "<div><div class=\"doc-label\">" + tr("開立日期", "Issued") + '</div><div class="num">' + q.issued + "</div>" +
          '<div class="doc-label" style="margin-top:6px">' + tr("有效至", "Valid until") + '</div><div class="num">' + validUntil(q) + "</div></div>" +
      "</div>" +
      '<div class="doc-head"><div>' + tr("項目", "Item") + '</div><div class="doc-c-qty">' + tr("數量", "Qty") + '</div><div class="doc-c-unit">' + tr("單價", "Rate") + "</div><div>" + tr("小計", "Amount") + "</div></div>" +
      (rows || '<p class="doc-muted" style="padding:12px 0">' + tr("還沒有項目。", "No lines yet.") + "</p>") +
      '<dl class="doc-totals">' +
        "<dt>" + tr("小計", "Subtotal") + '</dt><dd class="num">' + DW.money(tt.sub) + "</dd>" +
        (tt.disc ? "<dt>" + tr("折扣", "Discount") + '</dt><dd class="num">−' + DW.money(tt.disc) + "</dd>" : "") +
        "<dt>" + tr("營業稅 ", "Tax ") + q.taxRate + "%</dt><dd class=\"num\">" + DW.money(tt.tax) + "</dd>" +
        '<dt class="grand">' + tr("總計", "Total") + '</dt><dd class="grand num">' + DW.money(tt.total) + "</dd>" +
      "</dl>" +
      (t(q.note) ? '<div class="doc-note"><div class="doc-label">' + tr("付款條件與備註", "Terms and notes") + "</div><p>" + esc(t(q.note)) + "</p></div>" : "") +
      (st === "accepted" ? '<div class="doc-sign"><div class="doc-label">' + tr("客戶簽名", "Client signature") + '</div><div class="doc-sig">' + esc(q.signer) + '</div><div class="doc-muted">' + (q.decidedAt ? DW.stamp(q.decidedAt) : "") + "</div></div>" : "") +
      (st === "declined" && q.reason ? '<div class="doc-note"><div class="doc-label">' + tr("婉拒原因", "Reason given") + "</div><p>" + esc(q.reason) + "</p></div>" : "") +
    "</article>";
  }

  // ---- render --------------------------------------------------------------
  function render() {
    const admin = DW.role() === "admin";
    root.innerHTML = DW.head(tr("報價單", "Quotes"),
      admin ? tr("開好報價直接傳連結給客戶，對方線上簽名接受，你這邊馬上知道。", "Send the client a link; they sign online and you know right away.")
            : tr("這是客戶收到報價連結後看到的畫面。", "This is what the client sees when they open the quote link."),
      VIEWS) + (admin ? adminView() : guestView());
  }

  // ---- client --------------------------------------------------------------
  function guestView() {
    const visible = state.quotes.filter((q) => q.status !== "draft");
    if (!visible.length) {
      return '<div class="empty"><strong>' + tr("目前沒有收到報價", "No quotes received") + "</strong>" +
        tr("切到「接案方」，送一份報價過來。", "Switch to “Studio” and send one over.") + "</div>";
    }
    if (!visible.some((q) => q.id === ui.gsel)) ui.gsel = (visible.find((q) => q.status === "sent") || visible[0]).id;
    const q = byId(ui.gsel);
    const chooser = visible.length > 1
      ? '<div class="chooser"><span class="hint">' + tr("示範用：切換要看哪一份", "Demo: pick which quote to view") + '</span><div class="chips">' +
          visible.map((x) => '<button type="button" class="chip" data-gsel="' + x.id + '" aria-pressed="' + (x.id === q.id) + '">' + esc(t(x.client)) + "</button>").join("") +
        "</div></div>"
      : "";
    return chooser + '<div class="q-guest">' + doc(q) + decision(q) + "</div>";
  }

  function decision(q) {
    const st = effective(q);
    const print = '<button type="button" class="btn-ghost" data-act="print">' + tr("列印／存成 PDF", "Print / save PDF") + "</button>";
    if (st === "expired") {
      return '<section class="card decide"><h2>' + tr("這份報價已過期", "This quote has expired") + '</h2><p class="card-sub">' +
        tr("請聯絡接案方重新報價。", "Ask the studio for a fresh quote.") + "</p></section>";
    }
    if (st === "accepted") {
      return '<section class="card decide ok"><h2>' + tr("你已接受這份報價", "You accepted this quote") + '</h2><p class="card-sub">' +
        tr("接案方會再聯絡你安排簽約與訂金。", "The studio will be in touch about the contract and deposit.") + "</p>" +
        '<div class="actions">' + print + "</div></section>";
    }
    if (st === "declined") {
      return '<section class="card decide"><h2>' + tr("你已婉拒這份報價", "You declined this quote") + '</h2><p class="card-sub">' +
        tr("接案方那邊已經收到通知。", "The studio has been notified.") + "</p>" +
        '<div class="actions"><button type="button" class="btn-ghost" data-act="reconsider">' + tr("改變主意了，重新考慮", "Changed my mind") + "</button></div></section>";
    }
    if (ui.mode === "sign") {
      return '<section class="card decide"><h2>' + tr("接受報價", "Accept the quote") + "</h2>" +
        '<form id="sign-form" novalidate>' +
          '<label class="field-label"><span>' + tr("輸入你的全名作為簽名", "Type your full name to sign") + ' <span class="req">*</span></span>' +
            '<input class="field sig-input" name="signer" autocomplete="name" value="' + esc(q.contact) + '"></label>' +
          '<label class="check"><input type="checkbox" name="agree"> <span>' + tr("我已看過以上項目、金額與付款條件，同意這份報價。", "I've read the lines, total and terms, and I agree to this quote.") + "</span></label>" +
          (ui.err ? '<p class="err">' + esc(ui.err) + "</p>" : "") +
          '<div class="actions"><button type="submit" class="btn">' + tr("確認接受 · ", "Accept · ") + DW.money(totals(q).total) + "</button>" +
            '<button type="button" class="btn-ghost" data-act="mode-none">' + tr("返回", "Back") + "</button></div>" +
        "</form></section>";
    }
    if (ui.mode === "decline") {
      return '<section class="card decide"><h2>' + tr("婉拒報價", "Decline the quote") + "</h2>" +
        '<form id="decline-form">' +
          '<label class="field-label"><span>' + tr("方便說一下原因嗎？（選填）", "Mind telling us why? (optional)") + "</span>" +
            '<textarea class="field" name="reason" maxlength="300" placeholder="' + tr("例如：預算不夠、時程對不上", "e.g. over budget, timing doesn't work") + '"></textarea></label>' +
          '<div class="actions"><button type="submit" class="btn-danger">' + tr("送出婉拒", "Decline") + "</button>" +
            '<button type="button" class="btn-ghost" data-act="mode-none">' + tr("返回", "Back") + "</button></div>" +
        "</form></section>";
    }
    return '<section class="card decide"><h2>' + tr("這份報價可以嗎？", "Does this quote work for you?") + '</h2><p class="card-sub">' +
      tr("報價有效到 ", "Valid until ") + validUntil(q) + tr("。接受後接案方會聯絡你安排簽約。", ". Once you accept, the studio will follow up.") + "</p>" +
      '<div class="actions"><button type="button" class="btn" data-act="mode-sign">' + tr("接受報價", "Accept") + "</button>" +
        '<button type="button" class="btn-ghost" data-act="mode-decline">' + tr("婉拒", "Decline") + "</button>" + print + "</div>" +
      '<p class="hint">' + tr("接受之後，切到「接案方」就能看到對方收到通知。", "After accepting, switch to “Studio” to see it land on their side.") + "</p></section>";
  }

  // ---- studio --------------------------------------------------------------
  function adminView() {
    const sent = state.quotes.filter((q) => effective(q) === "sent");
    const acc = state.quotes.filter((q) => q.status === "accepted");
    const dec = state.quotes.filter((q) => q.status === "declined");
    const sum = (list) => list.reduce((s, q) => s + totals(q).total, 0);
    const rate = acc.length + dec.length ? Math.round(acc.length / (acc.length + dec.length) * 100) + "%" : "—";
    const stats = '<div class="stats">' +
      stat(tr("等待回覆", "Awaiting reply"), DW.money(sum(sent)), sent.length + tr(" 份", " quotes")) +
      stat(tr("已成交", "Won"), DW.money(sum(acc)), acc.length + tr(" 份", " quotes"), "ok") +
      stat(tr("成交率", "Win rate"), rate, tr("已回覆的報價中", "of answered quotes")) +
      stat(tr("草稿", "Drafts"), state.quotes.filter((q) => q.status === "draft").length, tr("還沒送出", "not sent yet")) +
    "</div>";

    if (!byId(ui.sel)) ui.sel = state.quotes[0] ? state.quotes[0].id : null;
    const filters = [["all", tr("全部", "All")], ["draft", t(STATUS.draft)], ["sent", t(STATUS.sent)], ["accepted", t(STATUS.accepted)], ["declined", t(STATUS.declined)]];
    const shown = state.quotes.filter((q) => ui.filter === "all" || effective(q) === ui.filter || (ui.filter === "sent" && effective(q) === "expired"));
    const list = shown.length
      ? '<div class="list">' + shown.map(listItem).join("") + "</div>"
      : '<div class="empty">' + tr("這個分類沒有報價。", "Nothing here.") + "</div>";

    const q = byId(ui.sel);
    return stats +
      '<div class="split' + (ui.detail ? " show-detail" : "") + '">' +
        '<div class="master">' +
          '<div class="toolbar"><button type="button" class="btn" data-act="new">' + tr("＋ 新增報價", "+ New quote") + "</button></div>" +
          '<div class="chips" style="margin-bottom:12px">' + filters.map(([id, label]) =>
            '<button type="button" class="chip" data-filter="' + id + '" aria-pressed="' + (ui.filter === id) + '">' + esc(label) + "</button>").join("") + "</div>" +
          list +
        "</div>" +
        '<div class="detail">' + (q ? detail(q) : '<div class="empty"><strong>' + tr("還沒有報價", "No quotes yet") + "</strong>" + tr("按「新增報價」開第一份。", "Hit “New quote” to start.") + "</div>") + "</div>" +
      "</div>";
  }

  function stat(label, value, foot, cls) {
    return '<div class="stat"><div class="stat-label">' + label + '</div><div class="stat-value' + (cls ? " " + cls : "") + '">' + esc(value) + '</div><div class="stat-foot">' + foot + "</div></div>";
  }

  function listItem(q) {
    return '<button type="button" class="item" data-sel="' + q.id + '" aria-current="' + (q.id === ui.sel) + '">' +
      '<span><span class="item-title" data-li-title="' + q.id + '">' + esc(t(q.client) || tr("（未填客戶）", "(no client)")) + " · " + esc(t(q.project) || "—") + "</span>" +
        '<span class="item-sub num">' + esc(q.no) + " · " + q.issued + "</span></span>" +
      '<span class="item-end"><span class="num" data-li-total="' + q.id + '">' + DW.money(totals(q).total) + "</span>" + badge(q) + "</span></button>";
  }

  function detail(q) {
    const back = '<button type="button" class="btn-ghost back" data-act="back">← ' + tr("報價列表", "All quotes") + "</button>";
    const st = effective(q);
    if (st === "draft") return back + editor(q);
    const banner = {
      sent: [tr("已送出，等客戶回覆", "Sent, waiting for the client"), tr("客戶打開連結就能看到並回覆。切到「客戶」視角試試。", "The client can open the link and reply. Try the “Client” view.")],
      expired: [tr("已過期", "Expired"), tr("客戶沒在期限內回覆。可以複製一份重新報價。", "No reply in time. Copy it into a fresh quote.")],
      accepted: [tr("客戶已接受 🎉", "Accepted 🎉"), tr("簽名：", "Signed by ") + (q.signer || "—") + (q.decidedAt ? " · " + DW.stamp(q.decidedAt) : "")],
      declined: [tr("客戶婉拒了", "Declined"), q.reason ? tr("原因：", "Reason: ") + q.reason : tr("沒有留下原因。", "No reason given.")]
    }[st];
    const acts =
      (st === "sent" ? '<button type="button" class="btn" data-act="view-as-client">' + tr("看客戶畫面", "View as client") + "</button>" +
        '<button type="button" class="btn-ghost" data-act="unsend">' + tr("撤回改成草稿", "Back to draft") + "</button>" : "") +
      '<button type="button" class="btn-ghost" data-act="copy">' + tr("複製成新報價", "Copy to new") + "</button>" +
      '<button type="button" class="btn-ghost" data-act="print">' + tr("列印／PDF", "Print / PDF") + "</button>" +
      (st !== "accepted" ? '<button type="button" class="btn-danger" data-act="delete">' + tr("刪除", "Delete") + "</button>" : "");
    return back + '<div class="banner ' + STATUS[st].cls + '"><strong>' + esc(banner[0]) + "</strong><span>" + esc(banner[1]) + "</span></div>" +
      '<div class="actions" style="margin-bottom:14px">' + acts + "</div>" + doc(q);
  }

  function editor(q) {
    const tt = totals(q);
    const lines = q.items.map((it, i) =>
      '<div class="ed-line" data-line="' + it.id + '">' +
        '<div class="ed-name"><input class="field" data-lf="name" value="' + esc(t(it.name)) + '" placeholder="' + tr("項目名稱", "Item") + '" aria-label="' + tr("項目名稱", "Item") + '">' +
          '<input class="field ed-desc" data-lf="desc" value="' + esc(t(it.desc)) + '" placeholder="' + tr("說明（選填）", "Details (optional)") + '" aria-label="' + tr("說明", "Details") + '"></div>' +
        '<label class="ed-num"><span>' + tr("數量", "Qty") + '</span><input class="field num" data-lf="qty" type="number" inputmode="decimal" min="0" step="1" value="' + it.qty + '"></label>' +
        '<label class="ed-num"><span>' + tr("單價", "Rate") + '</span><input class="field num" data-lf="unit" type="number" inputmode="decimal" min="0" step="100" value="' + it.unit + '"></label>' +
        '<div class="ed-amt"><span>' + tr("小計", "Amount") + '</span><strong class="num" data-amt="' + it.id + '">' + DW.money(it.qty * it.unit) + "</strong></div>" +
        '<button type="button" class="icon-btn" data-act="del-line" data-id="' + it.id + '" aria-label="' + tr("刪除第 ", "Remove line ") + (i + 1) + tr(" 項", "") + '"' + (q.items.length < 2 ? " disabled" : "") + ">✕</button>" +
      "</div>").join("");
    return '<section class="card editor">' +
      '<div class="card-head"><div><h2>' + tr("編輯報價", "Edit quote") + ' <span class="num muted">' + esc(q.no) + "</span></h2>" +
        '<p class="card-sub">' + tr("自動儲存。送出前客戶看不到。", "Saved as you type. The client can't see it until you send it.") + "</p></div>" + badge(q) + "</div>" +
      '<div class="form-grid">' +
        '<label class="field-label"><span>' + tr("客戶名稱", "Client") + ' <span class="req">*</span></span><input class="field" data-f="client" value="' + esc(t(q.client)) + '" placeholder="' + tr("公司或店名", "Company or shop") + '"></label>' +
        '<label class="field-label"><span>' + tr("聯絡人", "Contact") + '</span><input class="field" data-f="contact" value="' + esc(q.contact) + '"></label>' +
        '<label class="field-label span-2"><span>' + tr("專案名稱", "Project") + ' <span class="req">*</span></span><input class="field" data-f="project" value="' + esc(t(q.project)) + '" placeholder="' + tr("例如：品牌網站改版", "e.g. website redesign") + '"></label>' +
      "</div>" +
      '<h3 class="ed-h">' + tr("項目", "Lines") + "</h3>" +
      '<div class="ed-lines">' + lines + "</div>" +
      '<button type="button" class="btn-ghost btn-sm" data-act="add-line">' + tr("＋ 新增一項", "+ Add a line") + "</button>" +
      '<div class="ed-bottom">' +
        '<div><label class="field-label"><span>' + tr("付款條件與備註", "Terms and notes") + '</span><textarea class="field" data-f="note" placeholder="' + tr("例如：簽約付 50% 訂金，驗收後付尾款", "e.g. 50% deposit, balance on delivery") + '">' + esc(t(q.note)) + "</textarea></label>" +
          '<label class="field-label"><span>' + tr("報價有效天數", "Valid for") + '</span><select class="field" data-f="validDays">' +
            [7, 14, 30].map((n) => '<option value="' + n + '"' + (q.validDays === n ? " selected" : "") + ">" + n + tr(" 天", " days") + "</option>").join("") + "</select></label></div>" +
        '<dl class="ed-totals">' +
          "<dt>" + tr("小計", "Subtotal") + '</dt><dd class="num" id="t-sub">' + DW.money(tt.sub) + "</dd>" +
          "<dt><label for=\"f-disc\">" + tr("折扣金額", "Discount") + '</label></dt><dd><input id="f-disc" class="field num" data-f="discount" type="number" inputmode="decimal" min="0" step="100" value="' + q.discount + '"></dd>' +
          "<dt><label for=\"f-tax\">" + tr("稅率 %", "Tax %") + '</label></dt><dd><input id="f-tax" class="field num" data-f="taxRate" type="number" inputmode="decimal" min="0" max="30" step="1" value="' + q.taxRate + '"></dd>' +
          "<dt>" + tr("稅額", "Tax") + '</dt><dd class="num" id="t-tax">' + DW.money(tt.tax) + "</dd>" +
          '<dt class="grand">' + tr("總計", "Total") + '</dt><dd class="grand num" id="t-total">' + DW.money(tt.total) + "</dd>" +
        "</dl>" +
      "</div>" +
      (ui.err ? '<p class="err">' + esc(ui.err) + "</p>" : "") +
      '<div class="actions ed-actions">' +
        '<button type="button" class="btn" data-act="send">' + tr("送出給客戶", "Send to client") + "</button>" +
        '<button type="button" class="btn-ghost" data-act="print">' + tr("預覽列印", "Print preview") + "</button>" +
        '<button type="button" class="btn-danger" data-act="delete">' + tr("刪除草稿", "Delete draft") + "</button>" +
      "</div>" +
    "</section>" + doc(q, "print-only");
  }

  // live totals without re-rendering (keeps the cursor where it is)
  function refreshTotals(q) {
    const tt = totals(q);
    const set = (sel, v) => { const el = root.querySelector(sel); if (el) el.textContent = v; };
    set("#t-sub", DW.money(tt.sub));
    set("#t-tax", DW.money(tt.tax));
    set("#t-total", DW.money(tt.total));
    q.items.forEach((it) => set('[data-amt="' + it.id + '"]', DW.money(it.qty * it.unit)));
    set('[data-li-total="' + q.id + '"]', DW.money(tt.total));
    set('[data-li-title="' + q.id + '"]', (t(q.client) || tr("（未填客戶）", "(no client)")) + " · " + (t(q.project) || "—"));
    const pd = root.querySelector(".doc.print-only");
    if (pd) pd.outerHTML = doc(q, "print-only");
  }

  // ---- events --------------------------------------------------------------
  root.addEventListener("input", (e) => {
    const el = e.target;
    const q = byId(ui.sel);
    if (!q || q.status !== "draft") return;
    if (el.dataset.f) {
      const f = el.dataset.f;
      q[f] = ["discount", "taxRate", "validDays"].includes(f) ? Math.max(0, Number(el.value) || 0) : el.value;
    } else if (el.dataset.lf) {
      const it = q.items.find((x) => x.id === el.closest("[data-line]").dataset.line);
      if (!it) return;
      const f = el.dataset.lf;
      it[f] = f === "qty" || f === "unit" ? Math.max(0, Number(el.value) || 0) : el.value;
    } else return;
    persist(true);
    refreshTotals(q);
  });

  root.addEventListener("click", (e) => {
    const el = e.target.closest("button");
    if (!el || el.disabled) return;
    const d = el.dataset;
    if (d.gsel) { ui.gsel = d.gsel; ui.mode = null; ui.err = ""; return render(); }
    if (d.sel) { ui.sel = d.sel; ui.detail = true; ui.err = ""; render(); return window.innerWidth < 880 && window.scrollTo({ top: 0 }); }
    if (d.filter) { ui.filter = d.filter; return render(); }
    const q = byId(ui.sel);
    const gq = byId(ui.gsel);
    switch (d.act) {
      case "print": window.print(); break;
      case "back": ui.detail = false; render(); break;
      case "mode-sign": ui.mode = "sign"; ui.err = ""; render(); break;
      case "mode-decline": ui.mode = "decline"; render(); break;
      case "mode-none": ui.mode = null; ui.err = ""; render(); break;
      case "reconsider":
        gq.status = "sent"; gq.reason = ""; gq.decidedAt = null;
        persist(); render();
        break;
      case "new": {
        const nq = {
          id: "q" + DW.uid(), no: "Q-2026-0" + state.seq++, client: "", contact: "", project: "",
          issued: today(), validDays: S.validDays, discount: 0, taxRate: S.taxRate, note: "",
          status: "draft", signer: "", reason: "", decidedAt: null,
          items: [{ id: lineId(), name: "", desc: "", qty: 1, unit: 0 }]
        };
        state.quotes.unshift(nq);
        ui.sel = nq.id; ui.detail = true; ui.filter = "all"; ui.err = "";
        persist(); render();
        const first = root.querySelector('[data-f="client"]');
        if (first) first.focus();
        break;
      }
      case "add-line":
        q.items.push({ id: lineId(), name: "", desc: "", qty: 1, unit: 0 });
        persist(); render();
        root.querySelector(".ed-line:last-child [data-lf=name]").focus();
        break;
      case "del-line":
        q.items = q.items.filter((x) => x.id !== d.id);
        persist(); render();
        break;
      case "send": {
        const ok = q.items.some((it) => t(it.name).trim() && it.qty * it.unit > 0);
        if (!t(q.client).trim() || !t(q.project).trim()) ui.err = tr("先填客戶名稱和專案名稱。", "Add the client and project name first.");
        else if (!ok) ui.err = tr("至少要有一項有名稱、有金額的項目。", "Add at least one line with a name and an amount.");
        else {
          ui.err = "";
          q.items = q.items.filter((it) => t(it.name).trim());
          q.status = "sent";
          q.issued = today();
          persist();
          DW.toast(tr("已送出給 ", "Sent to ") + t(q.client));
        }
        render();
        break;
      }
      case "unsend":
        q.status = "draft"; persist(); render();
        break;
      case "view-as-client":
        ui.gsel = q.id; ui.mode = null;
        DW.setRole("guest");
        break;
      case "copy": {
        const c = JSON.parse(JSON.stringify(q));
        Object.assign(c, {
          id: "q" + DW.uid(), no: "Q-2026-0" + state.seq++, status: "draft", issued: today(), signer: "", reason: "", decidedAt: null,
          client: t(q.client), project: t(q.project), note: t(q.note),
          items: q.items.map((it) => ({ id: lineId(), name: t(it.name), desc: t(it.desc), qty: it.qty, unit: it.unit }))
        });
        state.quotes.unshift(c);
        ui.sel = c.id; ui.filter = "all";
        persist(); render();
        DW.toast(tr("已複製成新草稿", "Copied into a new draft"));
        break;
      }
      case "delete":
        if (!window.confirm(tr("刪除 ", "Delete ") + q.no + tr("？刪了就找不回來。", "? This can't be undone."))) return;
        state.quotes = state.quotes.filter((x) => x.id !== q.id);
        ui.sel = null; ui.detail = false;
        persist(); render();
        DW.toast(tr("已刪除", "Deleted"));
        break;
    }
  });

  root.addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target;
    const q = byId(ui.gsel);
    if (!q) return;
    if (f.id === "sign-form") {
      const name = f.signer.value.trim();
      if (name.length < 2) ui.err = tr("請輸入你的全名。", "Please type your full name.");
      else if (!f.agree.checked) ui.err = tr("請勾選同意。", "Please tick the box to agree.");
      else {
        ui.err = ""; ui.mode = null;
        Object.assign(q, { status: "accepted", signer: name, decidedAt: new Date().toISOString() });
        persist();
        DW.toast(tr("已接受，謝謝！", "Accepted. Thank you!"));
      }
      render();
    } else if (f.id === "decline-form") {
      ui.mode = null;
      Object.assign(q, { status: "declined", reason: f.reason.value.trim(), decidedAt: new Date().toISOString() });
      persist();
      render();
      DW.toast(tr("已送出婉拒", "Declined"));
    }
  });

  DW.onChange(render);
  render();
})();
