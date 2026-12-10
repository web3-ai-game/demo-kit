(() => {
  "use strict";

  const { tr, esc, t } = DW;
  const S = window.STOCK_SEED;
  const KEY = "stock";
  const root = document.getElementById("main");

  const hAgo = (h) => new Date(Date.now() - h * 3600000).toISOString();

  let state = DW.load(KEY) || seed();

  function seed() {
    const items = S.items.map((x) => ({ id: "i" + x.sku, sku: x.sku, category: x.category, name: x.name, unit: x.unit, qty: x.qty, min: x.min, cost: x.cost }));
    const log = S.log.map((l, i) => {
      const it = items.find((x) => x.sku === l.sku);
      return { id: "m" + i, itemId: it.id, type: l.type, delta: l.delta, qty: null, note: l.note, at: hAgo(l.h) };
    }).reverse();
    return { items, log };
  }
  const persist = () => DW.save(KEY, state);

  const byId = (id) => state.items.find((x) => x.id === id);
  const cat = (id) => S.categories.find((c) => c.id === id) || S.categories[0];
  const level = (x) => (x.qty <= 0 ? "out" : x.qty < x.min ? "low" : "ok");
  const LEVEL = {
    out: { zh: "缺貨", en: "Out", cls: "bad" },
    low: { zh: "偏低", en: "Low", cls: "warn" },
    ok: { zh: "充足", en: "OK", cls: "ok" }
  };
  const badge = (x) => { const l = LEVEL[level(x)]; return '<span class="badge ' + l.cls + '">' + esc(t(l)) + "</span>"; };
  const qtyText = (x) => x.qty.toLocaleString("en-US") + " " + t(x.unit);
  const bar = (x) => {
    const cap = Math.max(x.min * 2, x.qty, 1);
    return '<span class="lvl lvl-' + level(x) + '"><span style="width:' + Math.min(100, x.qty / cap * 100).toFixed(1) + '%"></span><i style="left:' + (x.min / cap * 100).toFixed(1) + '%"></i></span>';
  };

  const ui = { sel: null, detail: false, filter: "all", q: "", mode: null, type: "in", err: "" };

  // ---- render --------------------------------------------------------------
  function render() {
    root.innerHTML = DW.head(t(S.shop) + tr(" · 庫存", " · Inventory"),
      tr("點 ＋／− 就記一筆；低於安全量會變色提醒補貨。每一筆進出都有紀錄。", "Tap + or − to log a movement. Anything under its reorder level changes colour. Every movement is recorded.")) +
      stats() + body() + recent();
  }

  function stats() {
    const need = state.items.filter((x) => level(x) !== "ok").length;
    const value = state.items.reduce((s, x) => s + x.qty * x.cost, 0);
    const today = DW.ymd(new Date());
    const moves = state.log.filter((l) => DW.ymd(l.at) === today).length;
    return '<div class="stats">' +
      stat(tr("品項", "Items"), state.items.length, tr("種", "tracked")) +
      stat(tr("需要補貨", "Need reorder"), need, tr("缺貨或低於安全量", "out or under level"), need ? "bad" : "ok") +
      stat(tr("庫存總值", "Stock value"), DW.money(value), tr("依進貨成本", "at cost")) +
      stat(tr("今天異動", "Moves today"), moves, tr("筆", "entries")) +
    "</div>";
  }

  function stat(label, value, foot, cls) {
    return '<div class="stat"><div class="stat-label">' + esc(label) + '</div><div class="stat-value' + (cls ? " " + cls : "") + '">' + esc(value) + '</div><div class="stat-foot">' + esc(foot) + "</div></div>";
  }

  function filtered() {
    const q = ui.q.trim().toLowerCase();
    return state.items
      .filter((x) => ui.filter === "all" || (ui.filter === "need" ? level(x) !== "ok" : x.category === ui.filter))
      .filter((x) => !q || (t(x.name) + " " + x.sku).toLowerCase().includes(q))
      .sort((a, b) => ({ out: 0, low: 1, ok: 2 })[level(a)] - ({ out: 0, low: 1, ok: 2 })[level(b)]);
  }

  function listHtml() {
    const list = filtered();
    if (!list.length) {
      return '<div class="empty"><strong>' + (state.items.length ? tr("沒有符合的品項", "Nothing matches") : tr("還沒有任何品項", "No items yet")) + "</strong>" +
        (state.items.length ? tr("換個篩選或關鍵字。", "Try another filter or search.") : tr("按「新增品項」開始記。", "Hit “Add item” to start.")) + "</div>";
    }
    return '<div class="list">' + list.map((x) =>
      '<div class="sitem' + (x.id === ui.sel && !ui.mode ? " on" : "") + '">' +
        '<button type="button" class="sitem-main" data-sel="' + x.id + '">' +
          '<span class="item-title">' + esc(t(x.name)) + "</span>" +
          '<span class="item-sub num">' + esc(x.sku) + " · " + esc(t(cat(x.category))) + "</span>" + bar(x) +
        "</button>" +
        '<div class="sitem-qty"><strong class="num">' + x.qty.toLocaleString("en-US") + "</strong><span>" + esc(t(x.unit)) + "</span>" + badge(x) + "</div>" +
        '<div class="sitem-step">' +
          '<button type="button" class="icon-btn" data-step="-1" data-id="' + x.id + '" aria-label="' + tr("減 1 ", "Minus 1 ") + esc(t(x.name)) + '"' + (x.qty < 1 ? " disabled" : "") + ">−</button>" +
          '<button type="button" class="icon-btn" data-step="1" data-id="' + x.id + '" aria-label="' + tr("加 1 ", "Plus 1 ") + esc(t(x.name)) + '">＋</button>' +
        "</div>" +
      "</div>").join("") + "</div>";
  }

  function body() {
    const need = state.items.filter((x) => level(x) !== "ok").length;
    const chips = [["all", tr("全部", "All"), state.items.length], ["need", tr("需要補貨", "Need reorder"), need]]
      .concat(S.categories.map((c) => [c.id, t(c), state.items.filter((x) => x.category === c.id).length]))
      .map(([id, label, n]) => '<button type="button" class="chip" data-filter="' + id + '" aria-pressed="' + (ui.filter === id) + '">' + esc(label) + ' <span class="count">' + n + "</span></button>").join("");
    if (!byId(ui.sel) && ui.mode !== "new") { const f = filtered()[0] || state.items[0]; ui.sel = f ? f.id : null; }
    const right = ui.mode === "new" ? itemForm(null) : ui.mode === "edit" && byId(ui.sel) ? itemForm(byId(ui.sel)) : byId(ui.sel) ? detail(byId(ui.sel)) :
      '<div class="empty"><strong>' + tr("還沒有品項", "No items yet") + "</strong></div>";
    return '<div class="toolbar">' +
        '<label class="search"><input class="field" type="search" id="st-search" placeholder="' + tr("搜尋品名或編號", "Search name or SKU") + '" value="' + esc(ui.q) + '" aria-label="' + tr("搜尋", "Search") + '"></label>' +
        '<button type="button" class="btn" data-act="new">' + tr("＋ 新增品項", "+ Add item") + "</button>" +
        '<button type="button" class="btn-ghost" data-act="csv">' + tr("匯出 CSV", "Export CSV") + "</button>" +
      "</div>" +
      '<div class="chips" style="margin-bottom:14px">' + chips + "</div>" +
      '<div class="split' + (ui.detail ? " show-detail" : "") + '">' +
        '<div class="master" id="st-list">' + listHtml() + "</div>" +
        '<div class="detail"><div class="sticky">' + right + "</div></div>" +
      "</div>";
  }

  function detail(x) {
    const hist = state.log.filter((l) => l.itemId === x.id).slice(0, 8);
    const suggest = level(x) !== "ok" ? Math.max(x.min * 2 - x.qty, 1) : 0;
    const types = ["in", "out", "waste", "count"];
    const isCount = ui.type === "count";
    return '<button type="button" class="btn-ghost back" data-act="back">← ' + tr("品項列表", "All items") + "</button>" +
      '<section class="card">' +
        '<div class="card-head"><div><h2>' + esc(t(x.name)) + '</h2><p class="card-sub num">' + esc(x.sku) + " · " + esc(t(cat(x.category))) + "</p></div>" + badge(x) + "</div>" +
        '<div class="big-qty"><strong class="num">' + x.qty.toLocaleString("en-US") + "</strong> " + esc(t(x.unit)) + "</div>" +
        bar(x) +
        '<p class="card-sub" style="margin-top:8px">' + tr("安全量 ", "Reorder level ") + x.min + " " + esc(t(x.unit)) + " · " + tr("單位成本 ", "Unit cost ") + DW.money(x.cost) + " · " + tr("庫存值 ", "Value ") + DW.money(x.qty * x.cost) + "</p>" +
        (suggest ? '<div class="reorder">' + tr("建議補 ", "Suggest ordering ") + "<strong>" + suggest + " " + esc(t(x.unit)) + "</strong>" + tr("（補到安全量的兩倍）", " (back to twice the level)") +
          ' <button type="button" class="link-btn" data-act="prefill" data-n="' + suggest + '">' + tr("帶入進貨", "Use as received") + "</button></div>" : "") +
        '<form id="move-form" class="move" novalidate>' +
          '<div class="seg move-type" role="group" aria-label="' + tr("類型", "Type") + '">' +
            types.map((k) => '<button type="button" data-type="' + k + '" aria-pressed="' + (ui.type === k) + '">' + esc(t(S.reasons[k])) + "</button>").join("") + "</div>" +
          '<div class="move-row">' +
            '<label class="field-label"><span>' + (isCount ? tr("實際點到的數量", "Counted quantity") : tr("數量", "Quantity")) + "</span>" +
              '<input class="field num" name="n" type="number" inputmode="numeric" min="0" step="1" value="' + (isCount ? x.qty : ui.prefill || 1) + '"></label>' +
            '<label class="field-label"><span>' + tr("備註（選填）", "Note (optional)") + '</span><input class="field" name="note" placeholder="' + (ui.type === "in" ? tr("例如：廠商、單號", "e.g. supplier, invoice no.") : tr("例如：原因", "e.g. why")) + '"></label>' +
          "</div>" +
          (ui.err ? '<p class="err">' + esc(ui.err) + "</p>" : "") +
          '<button type="submit" class="btn btn-block">' + tr("記錄", "Log it") + " · " + esc(t(S.reasons[ui.type])) + "</button>" +
        "</form>" +
        '<h3 class="sub-h">' + tr("這個品項的紀錄", "History") + "</h3>" +
        (hist.length ? '<ul class="log">' + hist.map((l) => logRow(l, false)).join("") + "</ul>" : '<p class="card-sub">' + tr("還沒有進出紀錄。", "No movements yet.") + "</p>") +
        '<div class="actions" style="margin-top:16px"><button type="button" class="btn-ghost btn-sm" data-act="edit">' + tr("編輯品項", "Edit item") + "</button>" +
          '<button type="button" class="btn-danger btn-sm" data-act="delete">' + tr("刪除品項", "Delete item") + "</button></div>" +
      "</section>";
  }

  function logRow(l, withName) {
    const it = byId(l.itemId);
    const sign = l.delta > 0 ? "+" + l.delta : l.delta === 0 ? "±0" : String(l.delta);
    const note = t(l.note);
    return '<li><span class="log-d num ' + (l.delta > 0 ? "up" : l.delta < 0 ? "down" : "") + '">' + sign + "</span>" +
      '<span class="log-main">' + (withName && it ? "<strong>" + esc(t(it.name)) + "</strong> · " : "") + esc(t(S.reasons[l.type])) + (note ? " · " + esc(note) : "") + "</span>" +
      '<span class="log-at">' + esc(DW.ago(l.at)) + "</span></li>";
  }

  function itemForm(x) {
    const v = x || { sku: "", category: S.categories[0].id, name: "", unit: "", qty: 0, min: 1, cost: 0 };
    return '<button type="button" class="btn-ghost back" data-act="cancel">← ' + tr("返回", "Back") + "</button>" +
      '<section class="card"><h2 style="margin-bottom:14px">' + (x ? tr("編輯品項", "Edit item") : tr("新增品項", "New item")) + "</h2>" +
      '<form id="item-form" novalidate><div class="form-grid">' +
        '<label class="field-label span-2"><span>' + tr("品名", "Name") + ' <span class="req">*</span></span><input class="field" name="name" value="' + esc(t(v.name)) + '" placeholder="' + tr("例如：黑糖糖漿", "e.g. brown sugar syrup") + '"></label>' +
        '<label class="field-label"><span>' + tr("編號", "SKU") + '</span><input class="field" name="sku" value="' + esc(v.sku) + '" placeholder="' + tr("自動產生", "auto") + '"></label>' +
        '<label class="field-label"><span>' + tr("分類", "Category") + '</span><select class="field" name="category">' +
          S.categories.map((c) => '<option value="' + c.id + '"' + (c.id === v.category ? " selected" : "") + ">" + esc(t(c)) + "</option>").join("") + "</select></label>" +
        '<label class="field-label"><span>' + tr("單位", "Unit") + ' <span class="req">*</span></span><input class="field" name="unit" value="' + esc(t(v.unit)) + '" placeholder="' + tr("瓶、包、公斤…", "bottle, pack, kg…") + '"></label>' +
        (x ? "" : '<label class="field-label"><span>' + tr("目前數量", "Current quantity") + '</span><input class="field num" name="qty" type="number" inputmode="numeric" min="0" value="0"></label>') +
        '<label class="field-label"><span>' + tr("安全量（低於就提醒）", "Reorder level") + '</span><input class="field num" name="min" type="number" inputmode="numeric" min="0" value="' + v.min + '"></label>' +
        '<label class="field-label"><span>' + tr("單位成本", "Unit cost") + '</span><input class="field num" name="cost" type="number" inputmode="decimal" min="0" value="' + v.cost + '"></label>' +
      "</div>" +
      (ui.err ? '<p class="err">' + esc(ui.err) + "</p>" : "") +
      '<div class="actions"><button type="submit" class="btn">' + (x ? tr("儲存", "Save") : tr("新增", "Add")) + "</button>" +
        '<button type="button" class="btn-ghost" data-act="cancel">' + tr("取消", "Cancel") + "</button></div>" +
      "</form></section>";
  }

  function recent() {
    const list = state.log.slice(0, 8);
    return '<section class="card recent"><div class="card-head"><h2>' + tr("最近異動", "Recent movements") + "</h2></div>" +
      (list.length ? '<ul class="log">' + list.map((l) => logRow(l, true)).join("") + "</ul>" : '<p class="card-sub">' + tr("還沒有紀錄。", "Nothing yet.") + "</p>") +
    "</section>";
  }

  // ---- actions -------------------------------------------------------------
  function record(x, type, delta, note) {
    x.qty += delta;
    state.log.unshift({ id: "m" + DW.uid(), itemId: x.id, type, delta, qty: x.qty, note: note || "", at: new Date().toISOString() });
    if (state.log.length > 300) state.log.length = 300;
    persist();
  }

  function csv() {
    const head = [tr("編號", "SKU"), tr("品名", "Name"), tr("分類", "Category"), tr("數量", "Qty"), tr("單位", "Unit"), tr("安全量", "Reorder level"), tr("單位成本", "Unit cost"), tr("庫存值", "Value"), tr("狀態", "Status")];
    const cell = (v) => { const s = String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const rows = state.items.map((x) => [x.sku, t(x.name), t(cat(x.category)), x.qty, t(x.unit), x.min, x.cost, x.qty * x.cost, t(LEVEL[level(x)])]);
    // BOM so Excel opens the Chinese correctly
    DW.download("inventory-" + DW.ymd(new Date()) + ".csv", "﻿" + [head].concat(rows).map((r) => r.map(cell).join(",")).join("\r\n"), "text/csv;charset=utf-8");
  }

  root.addEventListener("input", (e) => {
    if (e.target.id === "st-search") {
      ui.q = e.target.value;
      root.querySelector("#st-list").innerHTML = listHtml();
    }
  });

  root.addEventListener("click", (e) => {
    const el = e.target.closest("button");
    if (!el || el.disabled) return;
    const d = el.dataset;
    if (d.filter) { ui.filter = d.filter; return render(); }
    if (d.sel) { ui.sel = d.sel; ui.mode = null; ui.detail = true; ui.err = ""; ui.prefill = null; render(); return window.innerWidth < 880 && window.scrollTo({ top: 0 }); }
    if (d.type) { ui.type = d.type; ui.err = ""; return render(); }
    if (d.step) {
      const x = byId(d.id);
      const n = Number(d.step);
      if (!x || x.qty + n < 0) return;
      const before = level(x);
      record(x, n > 0 ? "in" : "out", n, "");
      render();
      if (before === "ok" && level(x) !== "ok") DW.toast(t(x.name) + tr(" 低於安全量了，記得補貨", " is under its reorder level"), "bad");
      return;
    }
    const x = byId(ui.sel);
    switch (d.act) {
      case "back": ui.detail = false; render(); break;
      case "new": ui.mode = "new"; ui.detail = true; ui.err = ""; render(); root.querySelector("#item-form [name=name]").focus(); break;
      case "edit": ui.mode = "edit"; ui.err = ""; render(); break;
      case "cancel": ui.mode = null; ui.err = ""; if (!byId(ui.sel)) ui.detail = false; render(); break;
      case "csv": csv(); DW.toast(tr("已匯出 CSV", "CSV exported")); break;
      case "prefill": ui.type = "in"; ui.prefill = Number(d.n); render(); ui.prefill = null; break;
      case "delete":
        if (!x || !window.confirm(tr("刪除「", "Delete “") + t(x.name) + tr("」？它的紀錄也會一起刪掉。", "”? Its history goes too."))) return;
        state.items = state.items.filter((i) => i.id !== x.id);
        state.log = state.log.filter((l) => l.itemId !== x.id);
        ui.sel = null; ui.detail = false;
        persist(); render();
        DW.toast(tr("已刪除", "Deleted"));
        break;
    }
  });

  root.addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target;
    if (f.id === "move-form") {
      const x = byId(ui.sel);
      const n = Math.floor(Number(f.n.value));
      const note = f.note.value.trim();
      if (!Number.isFinite(n) || n < 0 || (n === 0 && ui.type !== "count")) { ui.err = tr("請輸入大於 0 的整數。", "Enter a whole number above 0."); return render(); }
      let delta = n;
      if (ui.type === "out" || ui.type === "waste") {
        if (n > x.qty) { ui.err = tr("庫存只有 ", "Only ") + x.qty + " " + t(x.unit) + tr("，不夠扣。", " in stock."); return render(); }
        delta = -n;
      } else if (ui.type === "count") {
        delta = n - x.qty;
      }
      ui.err = "";
      const before = level(x);
      record(x, ui.type, delta, note);
      render();
      DW.toast(before === "ok" && level(x) !== "ok"
        ? t(x.name) + tr(" 低於安全量了，記得補貨", " is under its reorder level")
        : tr("已記錄：", "Logged: ") + t(S.reasons[ui.type]) + " " + (delta > 0 ? "+" : "") + delta, before === "ok" && level(x) !== "ok" ? "bad" : "ok");
    } else if (f.id === "item-form") {
      const name = f.name.value.trim();
      const unit = f.unit.value.trim();
      if (!name || !unit) { ui.err = tr("品名和單位一定要填。", "Name and unit are required."); return render(); }
      const num = (k) => Math.max(0, Number(f[k].value) || 0);
      if (ui.mode === "new") {
        const sku = f.sku.value.trim() || "NEW-" + String(state.items.length + 1).padStart(2, "0");
        const it = { id: "i" + DW.uid(), sku, category: f.category.value, name, unit, qty: 0, min: Math.floor(num("min")), cost: num("cost") };
        state.items.push(it);
        const q = Math.floor(num("qty"));
        if (q) record(it, "count", q, tr("建檔", "Initial count"));
        ui.sel = it.id;
        DW.toast(tr("已新增 ", "Added ") + name);
      } else {
        const it = byId(ui.sel);
        Object.assign(it, { name, unit, sku: f.sku.value.trim() || it.sku, category: f.category.value, min: Math.floor(num("min")), cost: num("cost") });
        DW.toast(tr("已儲存", "Saved"));
      }
      ui.mode = null; ui.err = "";
      persist(); render();
    }
  });

  DW.onChange(render);
  render();
})();
