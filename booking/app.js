(() => {
  "use strict";

  const { tr, esc, t } = DW;
  const S = window.BOOK_SEED;
  const KEY = "booking";
  const root = document.getElementById("main");

  const VIEWS = {
    guest: { zh: "客人", en: "Customer", hint: { zh: "你是來預約的客人：選服務、挑時間、留下聯絡方式。", en: "You are a customer: pick a service, a time, and leave your details." } },
    admin: { zh: "店家後台", en: "Owner", hint: { zh: "你是店家：看每天的預約、標記到店、設定公休。", en: "You run the shop: see each day, mark arrivals, close days." } }
  };

  const STATUS = {
    confirmed: { zh: "已確認", en: "Confirmed", cls: "info" },
    arrived: { zh: "已到店", en: "Arrived", cls: "ok" },
    noshow: { zh: "沒來", en: "No-show", cls: "bad" },
    cancelled: { zh: "已取消", en: "Cancelled", cls: "" }
  };

  const svc = (id) => S.services.find((s) => s.id === id);
  const today = () => DW.ymd(new Date());
  const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
  const days = () => Array.from({ length: S.daysAhead }, (_, i) => DW.ymd(DW.addDays(new Date(), i)));

  let state = DW.load(KEY) || seed();

  function seed() {
    const open = [];
    for (let i = 0; open.length < 6 && i < 30; i += 1) {
      const d = DW.addDays(new Date(), i);
      if (!S.closedWeekdays.includes(d.getDay())) open.push(DW.ymd(d));
    }
    const bookings = S.sample.map((b, i) => ({
      id: "BK" + (1001 + i),
      ymd: open[b.day],
      time: b.time,
      service: b.service,
      name: b.name,
      phone: b.phone,
      note: b.note || "",
      status: b.status || "confirmed",
      mine: false,
      at: new Date().toISOString()
    }));
    return { bookings, override: {}, seq: 1001 + S.sample.length };
  }

  const persist = () => DW.save(KEY, state);

  // ---- availability ------------------------------------------------------
  function isClosed(ymd) {
    const o = state.override[ymd];
    if (o === "closed") return true;
    if (o === "open") return false;
    return S.closedWeekdays.includes(DW.fromYmd(ymd).getDay());
  }

  const live = (b) => b.status !== "cancelled";
  const ofDay = (ymd) => state.bookings.filter((b) => b.ymd === ymd).sort((a, b) => DW.toMin(a.time) - DW.toMin(b.time));

  function freeTimes(ymd, minutes, ignoreId) {
    if (isClosed(ymd)) return [];
    const open = DW.toMin(S.open);
    const close = DW.toMin(S.close);
    const busy = ofDay(ymd).filter((b) => live(b) && b.id !== ignoreId).map((b) => {
      const s = DW.toMin(b.time);
      return [s, s + svc(b.service).min];
    });
    const cutoff = ymd === today() ? nowMin() + 30 : -1;
    const out = [];
    for (let m = open; m + minutes <= close; m += S.step) {
      if (m <= cutoff) continue;
      if (busy.some(([s, e]) => m < e && m + minutes > s)) continue;
      out.push(DW.fromMin(m));
    }
    return out;
  }

  const endTime = (b) => DW.fromMin(DW.toMin(b.time) + svc(b.service).min);
  const durLabel = (min) => (min >= 60 && min % 60 === 0 ? min / 60 + tr(" 小時", " h") : min >= 60 ? Math.floor(min / 60) + tr(" 小時 ", " h ") + (min % 60) + tr(" 分", " min") : min + tr(" 分鐘", " min"));
  const priceLabel = (p) => (p === 0 ? tr("免費", "Free") : DW.money(p));
  const badge = (status) => '<span class="badge ' + STATUS[status].cls + '">' + esc(t(STATUS[status])) + "</span>";

  // ---- ui state ------------------------------------------------------------
  const ui = { svc: null, day: null, time: null, done: null, errors: {}, draft: { name: "", phone: "", note: "" }, aDay: today(), adding: false, aErr: "" };

  function render() {
    const admin = DW.role() === "admin";
    root.innerHTML =
      DW.head(t(S.shop) + tr(" · 線上預約", " · Online booking"),
        admin
          ? tr("今天和接下來兩週的預約都在這裡。客人在前台約好，這裡馬上看得到。", "Today and the next two weeks at a glance. Anything a customer books shows up here right away.")
          : tr("選好服務和時間，留下名字電話就完成，不用先付訂金。", "Pick a service and a time, leave a name and phone number, done. No deposit."),
        VIEWS) +
      (admin ? adminView() : guestView());
    if (ui.focus) {
      const el = root.querySelector(ui.focus);
      ui.focus = null;
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  // ---- customer ------------------------------------------------------------
  function guestView() {
    if (ui.done) {
      const b = state.bookings.find((x) => x.id === ui.done);
      if (b) return successCard(b) + mine();
      ui.done = null;
    }
    const s = ui.svc ? svc(ui.svc) : null;
    if (ui.day && (!s || isClosed(ui.day) || !freeTimes(ui.day, s.min).length)) ui.day = null;
    if (ui.time && (!ui.day || !freeTimes(ui.day, s.min).includes(ui.time))) ui.time = null;

    const services = S.services.map((x) =>
      '<button type="button" class="svc" data-svc="' + x.id + '" aria-pressed="' + (ui.svc === x.id) + '">' +
        '<span class="svc-name">' + esc(t(x)) + "</span>" +
        '<span class="svc-meta">' + durLabel(x.min) + " · " + priceLabel(x.price) + "</span>" +
        '<span class="svc-desc">' + esc(tr(x.descZh, x.descEn)) + "</span>" +
      "</button>").join("");

    const dayBtns = days().map((d) => {
      const closed = isClosed(d);
      const n = s && !closed ? freeTimes(d, s.min).length : 0;
      const label = closed ? tr("公休", "Closed") : !s ? "—" : n ? n + tr(" 個空檔", " open") : tr("已滿", "Full");
      const off = closed || (s && !n);
      return '<button type="button" class="day' + (off ? " off" : "") + '" data-day="' + d + '" aria-pressed="' + (ui.day === d) + '"' + (!s || off ? " disabled" : "") + ">" +
        '<span class="day-wd">' + esc(DW.relDay(d)) + "</span>" +
        '<span class="day-date num">' + esc(DW.shortDate(d)) + "</span>" +
        '<span class="day-n">' + esc(label) + "</span></button>";
    }).join("");

    let times = '<p class="placeholder">' + tr("先選好服務和日期。", "Choose a service and a day first.") + "</p>";
    if (s && ui.day) {
      const list = freeTimes(ui.day, s.min);
      const groups = [
        [tr("上午", "Morning"), list.filter((x) => DW.toMin(x) < 720)],
        [tr("下午", "Afternoon"), list.filter((x) => DW.toMin(x) >= 720 && DW.toMin(x) < 1020)],
        [tr("傍晚", "Evening"), list.filter((x) => DW.toMin(x) >= 1020)]
      ].filter((g) => g[1].length);
      times = groups.map((g) =>
        '<div class="tgroup"><p class="tgroup-label">' + g[0] + '</p><div class="times">' +
          g[1].map((x) => '<button type="button" class="time num" data-time="' + x + '" aria-pressed="' + (ui.time === x) + '">' + x + "</button>").join("") +
        "</div></div>").join("");
    }

    const ready = s && ui.day && ui.time;
    const e = ui.errors;
    const form = ready
      ? '<form id="book-form" novalidate>' +
          '<div class="form-grid">' +
            '<label class="field-label"><span>' + tr("名字", "Name") + ' <span class="req">*</span></span>' +
              '<input class="field" name="name" autocomplete="name" value="' + esc(ui.draft.name) + '"' + (e.name ? ' aria-invalid="true"' : "") + ' placeholder="' + tr("怎麼稱呼你", "What should we call you") + '"></label>' +
            '<label class="field-label"><span>' + tr("手機", "Phone") + ' <span class="req">*</span></span>' +
              '<input class="field" name="phone" type="tel" inputmode="tel" autocomplete="tel" value="' + esc(ui.draft.phone) + '"' + (e.phone ? ' aria-invalid="true"' : "") + ' placeholder="0912-345-678"></label>' +
            '<label class="field-label span-2"><span>' + tr("備註（選填）", "Note (optional)") + "</span>" +
              '<input class="field" name="note" value="' + esc(ui.draft.note) + '" placeholder="' + tr("例如：想剪短一點、頭皮敏感", "e.g. a bit shorter, sensitive scalp") + '"></label>' +
          "</div>" +
          (e.name || e.phone ? '<p class="err">' + esc([e.name, e.phone].filter(Boolean).join(" ")) + "</p>" : "") +
          '<button class="btn btn-block" type="submit">' + tr("確認預約", "Confirm booking") + " · " + esc(DW.shortDate(ui.day)) + " " + ui.time + "</button>" +
          '<p class="hint">' + tr("到店付款。要改時間可以自己取消再重約。", "Pay at the shop. To change the time, cancel and book again.") + "</p>" +
        "</form>"
      : '<p class="placeholder">' + tr("選好時間後填這裡。", "Fill this in once you have a time.") + "</p>";

    const summary =
      '<aside class="card bk-summary sticky"><h2>' + tr("你的預約", "Your booking") + "</h2>" +
        '<dl class="kv">' +
          "<dt>" + tr("服務", "Service") + "</dt><dd>" + (s ? esc(t(s)) : "—") + "</dd>" +
          "<dt>" + tr("時長", "Length") + "</dt><dd>" + (s ? durLabel(s.min) : "—") + "</dd>" +
          "<dt>" + tr("日期", "Date") + "</dt><dd>" + (ui.day ? esc(DW.dateLabel(ui.day)) : "—") + "</dd>" +
          "<dt>" + tr("時間", "Time") + "</dt><dd class=\"num\">" + (ui.time ? ui.time + "–" + DW.fromMin(DW.toMin(ui.time) + s.min) : "—") + "</dd>" +
          '<dt class="total">' + tr("費用", "Price") + '</dt><dd class="total num">' + (s ? priceLabel(s.price) : "—") + "</dd>" +
        "</dl>" +
        '<p class="hint">' + tr("營業 ", "Open ") + S.open + "–" + S.close + tr("，週一公休", ", closed Mondays") + "</p>" +
      "</aside>";

    return '<div class="bk">' +
      '<div class="bk-steps">' +
        step(1, tr("選服務", "Choose a service"), '<div class="svc-grid">' + services + "</div>", true) +
        step(2, tr("選日期", "Choose a day"), '<div class="days" role="group">' + dayBtns + "</div>", !!s, "step-day") +
        step(3, tr("選時間", "Choose a time"), times, !!(s && ui.day), "step-time") +
        step(4, tr("留下聯絡方式", "Your details"), form, !!ready, "step-form") +
      "</div>" + summary + "</div>" + mine();
  }

  function step(n, title, body, on, id) {
    return '<section class="card step' + (on ? "" : " dim") + '"' + (id ? ' id="' + id + '"' : "") + ">" +
      '<h2 class="step-title"><span class="step-no">' + n + "</span>" + title + "</h2>" + body + "</section>";
  }

  function successCard(b) {
    const s = svc(b.service);
    return '<section class="card done-card" id="done">' +
      '<div class="done-mark" aria-hidden="true">✓</div>' +
      "<h2>" + tr("預約好了！", "You're booked!") + "</h2>" +
      '<p class="card-sub">' + tr("預約編號 ", "Reference ") + '<span class="num">' + esc(b.id) + "</span></p>" +
      '<dl class="kv">' +
        "<dt>" + tr("服務", "Service") + "</dt><dd>" + esc(t(s)) + "</dd>" +
        "<dt>" + tr("時間", "When") + "</dt><dd>" + esc(DW.dateLabel(b.ymd)) + ' <span class="num">' + b.time + "–" + endTime(b) + "</span></dd>" +
        "<dt>" + tr("名字", "Name") + "</dt><dd>" + esc(t(b.name)) + "</dd>" +
        "<dt>" + tr("費用", "Price") + '</dt><dd class="num">' + priceLabel(s.price) + "</dd>" +
      "</dl>" +
      '<div class="actions">' +
        '<button type="button" class="btn" data-act="ics" data-id="' + b.id + '">' + tr("加入行事曆", "Add to calendar") + "</button>" +
        '<button type="button" class="btn-ghost" data-act="again">' + tr("再約一個", "Book another") + "</button>" +
        '<button type="button" class="btn-danger" data-act="cancel-mine" data-id="' + b.id + '">' + tr("取消這筆", "Cancel it") + "</button>" +
      "</div>" +
      '<p class="hint">' + tr("切到上面的「店家後台」，就能看到店家那邊收到的樣子。", "Switch to “Owner” above to see what the shop receives.") + "</p>" +
    "</section>";
  }

  function mine() {
    const list = state.bookings.filter((b) => b.mine && b.ymd >= today()).sort((a, b) => (a.ymd + a.time).localeCompare(b.ymd + b.time));
    if (!list.length) return "";
    return '<h2 class="section-title">' + tr("我在這台裝置約過的", "Booked from this device") + "</h2>" +
      '<div class="list">' + list.map((b) =>
        '<div class="item"><span><span class="item-title">' + esc(t(svc(b.service))) + " · " + esc(DW.dateLabel(b.ymd)) + ' <span class="num">' + b.time + "</span></span>" +
          '<span class="item-sub">' + esc(b.id) + " · " + esc(t(b.name)) + "</span></span>" +
          '<span class="item-end">' + badge(b.status) +
            (b.status === "confirmed" ? '<button type="button" class="link-btn" data-act="cancel-mine" data-id="' + b.id + '">' + tr("取消", "Cancel") + "</button>" : "") +
          "</span></div>").join("") + "</div>";
  }

  // ---- owner ---------------------------------------------------------------
  function adminView() {
    const td = today();
    const week = days().slice(0, 7);
    const todayLive = ofDay(td).filter(live);
    const revenue = todayLive.filter((b) => b.status !== "noshow").reduce((sum, b) => sum + svc(b.service).price, 0);
    const upcoming = state.bookings.filter((b) => live(b) && week.includes(b.ymd) && b.status === "confirmed").length;
    const cancelled = state.bookings.filter((b) => b.status === "cancelled" && week.includes(b.ymd)).length;

    const stats = '<div class="stats">' +
      stat(tr("今天預約", "Today"), todayLive.length, tr("筆", "bookings")) +
      stat(tr("今天預估收入", "Today's revenue"), DW.money(revenue), tr("不含沒來的", "excludes no-shows")) +
      stat(tr("7 天內待服務", "Next 7 days"), upcoming, tr("筆已確認", "confirmed")) +
      stat(tr("7 天內取消", "Cancelled, 7 days"), cancelled, tr("筆", "bookings")) +
    "</div>";

    const strip = days().map((d) => {
      const n = ofDay(d).filter(live).length;
      const closed = isClosed(d);
      return '<button type="button" class="day' + (closed ? " off" : "") + '" data-aday="' + d + '" aria-pressed="' + (ui.aDay === d) + '">' +
        '<span class="day-wd">' + esc(DW.relDay(d)) + "</span>" +
        '<span class="day-date num">' + esc(DW.shortDate(d)) + "</span>" +
        '<span class="day-n">' + (closed ? tr("公休", "Closed") : n ? n + tr(" 筆", " booked") : tr("空", "Empty")) + "</span></button>";
    }).join("");

    const d = ui.aDay;
    const closed = isClosed(d);
    const list = ofDay(d);
    const rows = list.length
      ? '<div class="appts">' + list.map(apptRow).join("") + "</div>"
      : '<div class="empty"><strong>' + (closed ? tr("這天公休", "Closed this day") : tr("這天還沒有預約", "Nothing booked yet")) + "</strong>" +
          (closed ? tr("要臨時營業，按上面的「恢復營業」。", "To open anyway, hit “Open this day” above.") : tr("客人在前台約好就會出現在這裡，也可以幫打電話來的客人登記。", "Customer bookings land here. You can also add phone bookings yourself.")) + "</div>";

    const freeCount = freeTimes(d, S.step).length;
    return stats +
      '<div class="days admin-days" role="group">' + strip + "</div>" +
      '<section class="card">' +
        '<div class="card-head"><div><h2>' + esc(DW.dateLabel(d)) + "</h2>" +
          '<p class="card-sub">' + (closed ? tr("公休", "Closed") : tr("營業 ", "Open ") + S.open + "–" + S.close + " · " + tr("還有 ", "") + freeCount + tr(" 個 30 分鐘空檔", " free 30-min slots")) + "</p></div>" +
          '<div class="actions">' +
            (closed ? "" : '<button type="button" class="btn btn-sm" data-act="add">' + tr("＋ 幫客人登記", "+ Add booking") + "</button>") +
            '<button type="button" class="btn-ghost btn-sm" data-act="toggle-day">' + (closed ? tr("恢復營業", "Open this day") : tr("這天設為公休", "Close this day")) + "</button>" +
          "</div></div>" +
        (ui.adding && !closed ? addForm(d) : "") +
        rows +
      "</section>";
  }

  function stat(label, value, foot) {
    return '<div class="stat"><div class="stat-label">' + label + '</div><div class="stat-value">' + esc(value) + '</div><div class="stat-foot">' + foot + "</div></div>";
  }

  function apptRow(b) {
    const s = svc(b.service);
    let acts = "";
    if (b.status === "confirmed") {
      acts = '<button type="button" class="btn-ghost btn-sm" data-act="set" data-st="arrived" data-id="' + b.id + '">' + tr("到店", "Arrived") + "</button>" +
        '<button type="button" class="btn-ghost btn-sm" data-act="set" data-st="noshow" data-id="' + b.id + '">' + tr("沒來", "No-show") + "</button>" +
        '<button type="button" class="btn-danger btn-sm" data-act="set" data-st="cancelled" data-id="' + b.id + '">' + tr("取消", "Cancel") + "</button>";
    } else {
      acts = '<button type="button" class="btn-ghost btn-sm" data-act="set" data-st="confirmed" data-id="' + b.id + '">' + tr("復原", "Undo") + "</button>";
    }
    return '<div class="appt' + (b.status === "cancelled" ? " gone" : "") + '">' +
      '<div class="appt-time num">' + b.time + '<span>' + endTime(b) + "</span></div>" +
      '<div class="appt-main">' +
        '<div class="appt-title">' + esc(t(b.name)) + " " + badge(b.status) + (b.mine ? ' <span class="badge accent plain">' + tr("線上預約", "Online") + "</span>" : "") + "</div>" +
        '<div class="appt-sub">' + esc(t(s)) + " · " + priceLabel(s.price) + ' · <a href="tel:' + esc(b.phone.replace(/[^\d+]/g, "")) + '">' + esc(b.phone) + "</a></div>" +
        (t(b.note) ? '<div class="appt-note">' + esc(t(b.note)) + "</div>" : "") +
      "</div>" +
      '<div class="appt-acts">' + acts + "</div>" +
    "</div>";
  }

  function addForm(d) {
    const sid = ui.addSvc || S.services[0].id;
    const free = freeTimes(d, svc(sid).min);
    return '<form class="addform" id="add-form" novalidate>' +
      '<div class="form-grid">' +
        '<label class="field-label"><span>' + tr("服務", "Service") + "</span><select class=\"field\" name=\"service\">" +
          S.services.map((x) => '<option value="' + x.id + '"' + (x.id === sid ? " selected" : "") + ">" + esc(t(x)) + " · " + durLabel(x.min) + "</option>").join("") + "</select></label>" +
        '<label class="field-label"><span>' + tr("時間", "Time") + "</span><select class=\"field\" name=\"time\"" + (free.length ? "" : " disabled") + ">" +
          (free.length ? free.map((x) => "<option>" + x + "</option>").join("") : "<option>" + tr("這天排不下了", "No room left") + "</option>") + "</select></label>" +
        '<label class="field-label"><span>' + tr("客人名字", "Customer name") + ' <span class="req">*</span></span><input class="field" name="name"></label>' +
        '<label class="field-label"><span>' + tr("電話", "Phone") + "</span><input class=\"field\" name=\"phone\" type=\"tel\" inputmode=\"tel\"></label>" +
        '<label class="field-label span-2"><span>' + tr("備註", "Note") + "</span><input class=\"field\" name=\"note\"></label>" +
      "</div>" +
      (ui.aErr ? '<p class="err">' + esc(ui.aErr) + "</p>" : "") +
      '<div class="actions"><button class="btn" type="submit"' + (free.length ? "" : " disabled") + ">" + tr("登記", "Add") + "</button>" +
        '<button type="button" class="btn-ghost" data-act="add-cancel">' + tr("算了", "Never mind") + "</button></div>" +
    "</form>";
  }

  // ---- actions -------------------------------------------------------------
  function ics(b) {
    const s = svc(b.service);
    const d = b.ymd.replace(/-/g, "");
    const clean = (x) => String(x).replace(/[,;\\]/g, "\\$&");
    const now = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
    return [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//OECE//Booking demo//EN", "BEGIN:VEVENT",
      "UID:" + b.id + "-" + d + "@demos.oece-x.com", "DTSTAMP:" + now,
      "DTSTART:" + d + "T" + b.time.replace(":", "") + "00",
      "DTEND:" + d + "T" + endTime(b).replace(":", "") + "00",
      "SUMMARY:" + clean(t(S.shop) + " · " + t(s)),
      "DESCRIPTION:" + clean(tr("預約編號 ", "Ref ") + b.id),
      "END:VEVENT", "END:VCALENDAR"
    ].join("\r\n");
  }

  function setStatus(id, st) {
    const b = state.bookings.find((x) => x.id === id);
    if (!b) return;
    if (st === "confirmed" && b.status === "cancelled" && !freeTimes(b.ymd, svc(b.service).min, b.id).includes(b.time)) {
      DW.toast(tr("這個時段已經被別人約走了，沒辦法復原。", "That slot has been taken since. Can't undo."), "bad");
      return;
    }
    b.status = st;
    persist();
    render();
    if (st !== "confirmed") DW.toast(t(b.name) + " · " + t(STATUS[st]));
  }

  root.addEventListener("click", (e) => {
    const el = e.target.closest("button, [data-act]");
    if (!el || el.disabled) return;
    const d = el.dataset;
    if (d.svc) {
      ui.svc = d.svc; ui.time = null;
      if (!ui.day) ui.focus = "#step-day";
      return render();
    }
    if (d.day) { ui.day = d.day; ui.time = null; ui.focus = "#step-time"; return render(); }
    if (d.time) { ui.time = d.time; ui.focus = "#step-form"; return render(); }
    if (d.aday) { ui.aDay = d.aday; ui.adding = false; ui.aErr = ""; return render(); }
    switch (d.act) {
      case "ics": {
        const b = state.bookings.find((x) => x.id === d.id);
        if (b) DW.download(b.id + ".ics", ics(b), "text/calendar;charset=utf-8");
        break;
      }
      case "again":
        ui.done = null; ui.svc = null; ui.day = null; ui.time = null;
        render();
        break;
      case "cancel-mine": {
        const b = state.bookings.find((x) => x.id === d.id);
        if (!b || !window.confirm(tr("確定取消 ", "Cancel ") + DW.dateLabel(b.ymd) + " " + b.time + tr(" 的預約？", "?"))) return;
        b.status = "cancelled";
        persist();
        if (ui.done === b.id) ui.done = null;
        render();
        DW.toast(tr("已取消，時段已經釋出。", "Cancelled. The slot is free again."));
        break;
      }
      case "set":
        setStatus(d.id, d.st);
        break;
      case "toggle-day": {
        const day = ui.aDay;
        const closing = !isClosed(day);
        const weekly = S.closedWeekdays.includes(DW.fromYmd(day).getDay());
        if (closing) state.override[day] = weekly ? undefined : "closed";
        else state.override[day] = weekly ? "open" : undefined;
        if (state.override[day] === undefined) delete state.override[day];
        const n = ofDay(day).filter((b) => b.status === "confirmed").length;
        ui.adding = false;
        persist();
        render();
        DW.toast(closing
          ? (n ? tr("已設公休。還有 " + n + " 筆預約要記得通知客人。", "Closed. " + n + " booking(s) still need a heads-up.") : tr("已設公休，客人那邊選不到這天了。", "Closed. Customers can't pick this day now."))
          : tr("已恢復營業。", "Open again."));
        break;
      }
      case "add":
        ui.adding = true; ui.aErr = "";
        render();
        break;
      case "add-cancel":
        ui.adding = false; ui.aErr = "";
        render();
        break;
    }
  });

  root.addEventListener("input", (e) => {
    const f = e.target.form;
    if (f && f.id === "book-form" && e.target.name in ui.draft) ui.draft[e.target.name] = e.target.value;
  });

  root.addEventListener("change", (e) => {
    if (e.target.form && e.target.form.id === "add-form" && e.target.name === "service") {
      ui.addSvc = e.target.value;
      const f = e.target.form;
      const keep = { name: f.name.value, phone: f.phone.value, note: f.note.value };
      render();
      const nf = root.querySelector("#add-form");
      Object.keys(keep).forEach((k) => { nf[k].value = keep[k]; });
    }
  });

  root.addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target;
    if (f.id === "book-form") {
      const name = f.name.value.trim();
      const phone = f.phone.value.trim();
      ui.draft = { name, phone, note: f.note.value.trim() };
      ui.errors = {};
      if (!name) ui.errors.name = tr("請填名字。", "Please add your name.");
      if (phone.replace(/\D/g, "").length < 8) ui.errors.phone = tr("請填可以聯絡到你的手機號碼。", "Please add a phone number we can reach.");
      const s = svc(ui.svc);
      if (!ui.errors.name && !ui.errors.phone && !freeTimes(ui.day, s.min).includes(ui.time)) {
        ui.time = null;
        render();
        return DW.toast(tr("這個時段剛被約走了，換一個吧。", "That slot just went. Pick another."), "bad");
      }
      if (ui.errors.name || ui.errors.phone) return render();
      const b = { id: "BK" + state.seq++, ymd: ui.day, time: ui.time, service: ui.svc, name, phone, note: ui.draft.note, status: "confirmed", mine: true, at: new Date().toISOString() };
      state.bookings.push(b);
      persist();
      ui.done = b.id; ui.svc = null; ui.day = null; ui.time = null; ui.draft.note = "";
      ui.focus = "#done";
      render();
    } else if (f.id === "add-form") {
      const name = f.name.value.trim();
      if (!name) { ui.aErr = tr("至少要有客人名字。", "Add the customer's name at least."); return render(); }
      const service = f.service.value;
      const time = f.time.value;
      if (!freeTimes(ui.aDay, svc(service).min).includes(time)) { ui.aErr = tr("這個時段排不下。", "That time doesn't fit."); return render(); }
      state.bookings.push({ id: "BK" + state.seq++, ymd: ui.aDay, time, service, name, phone: f.phone.value.trim(), note: f.note.value.trim(), status: "confirmed", mine: false, at: new Date().toISOString() });
      persist();
      ui.adding = false; ui.aErr = "";
      render();
      DW.toast(tr("已登記 ", "Added ") + name + " · " + time);
    }
  });

  DW.onChange(render);
  render();
})();
