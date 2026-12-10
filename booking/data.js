// Sample shop. Dates of sample bookings are relative to "today" so the demo never goes stale.
window.BOOK_SEED = {
  shop: { zh: "Mori 剪髮室", en: "Mori Hair Studio" },
  open: "10:00",
  close: "19:00",
  step: 30,
  closedWeekdays: [1],
  daysAhead: 14,
  services: [
    { id: "cut", zh: "剪髮", en: "Haircut", min: 45, price: 600, descZh: "含洗髮、吹整", descEn: "Includes wash and blow-dry" },
    { id: "color", zh: "染髮", en: "Colour", min: 120, price: 2200, descZh: "單色，含護髮", descEn: "Single colour, with treatment" },
    { id: "wash", zh: "洗髮造型", en: "Wash & style", min: 30, price: 350, descZh: "臨時要出門的救急", descEn: "For when you need to look sharp, fast" },
    { id: "consult", zh: "免費諮詢", en: "Free consult", min: 15, price: 0, descZh: "還不確定要做什麼，先聊聊", descEn: "Not sure yet? Talk it through first" }
  ],
  // day = index into the list of open days starting today
  sample: [
    { day: 0, time: "10:30", service: "cut", name: { zh: "陳小姐", en: "Ms Chen" }, phone: "0912-345-678", status: "arrived" },
    { day: 0, time: "13:00", service: "color", name: { zh: "林先生", en: "Mr Lin" }, phone: "0922-111-333", note: { zh: "想染深棕色", en: "Wants a dark brown" } },
    { day: 0, time: "16:30", service: "wash", name: "Amy", phone: "0955-888-020" },
    { day: 1, time: "11:00", service: "cut", name: { zh: "王先生", en: "Mr Wang" }, phone: "0933-222-444" },
    { day: 1, time: "15:00", service: "consult", name: { zh: "張小姐", en: "Ms Chang" }, phone: "0988-765-432", note: { zh: "頭皮比較敏感", en: "Sensitive scalp" } },
    { day: 2, time: "14:00", service: "color", name: { zh: "黃小姐", en: "Ms Huang" }, phone: "0910-020-304" },
    { day: 3, time: "10:00", service: "cut", name: { zh: "李先生", en: "Mr Lee" }, phone: "0975-123-987" }
  ]
};
