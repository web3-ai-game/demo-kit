// h = hours before now, so "3 hours ago" always reads true.
window.TICKET_SEED = {
  staff: "OECE",
  categories: [
    { id: "bug", zh: "網站壞了", en: "Something's broken" },
    { id: "change", zh: "想改內容", en: "Content change" },
    { id: "billing", zh: "帳單與付款", en: "Billing" },
    { id: "other", zh: "其他", en: "Other" }
  ],
  canned: [
    { zh: "收到，我們今天會處理，好了再通知你。", en: "Got it. We'll handle it today and let you know." },
    { zh: "已經修好了，麻煩重新整理頁面看看。如果還有問題直接回這張就好。", en: "Fixed. Please refresh and check. Reply here if anything's still off." },
    { zh: "可以提供出問題那一頁的截圖嗎？用手機還是電腦看的？", en: "Could you send a screenshot of the page? Phone or computer?" }
  ],
  tickets: [
    {
      no: 1042, mine: true, from: "Lin", contact: "lin@example.com", category: "change", priority: "normal", status: "waiting", h: 20,
      title: { zh: "首頁營業時間要改", en: "Update opening hours on the homepage" },
      messages: [
        { by: "customer", h: 20, text: { zh: "下個月開始週一也營業，營業時間改成 10:00–20:00，麻煩幫我更新首頁和 Google 商家。", en: "From next month we open Mondays too, 10:00–20:00. Please update the homepage and Google listing." } },
        { by: "staff", h: 18, text: { zh: "首頁已經改好了。Google 商家需要你那邊授權，我寄了一封邀請信到你的信箱，按接受之後我就能改。", en: "Homepage is done. Google needs your permission: I've emailed you an invite, accept it and I'll update it." } }
      ]
    },
    {
      no: 1045, mine: false, from: "Aylin", contact: "aylin@example.com", category: "bug", priority: "high", status: "new", h: 1,
      title: { zh: "訂房按鈕在手機上按不到", en: "Booking button doesn't work on phones" },
      messages: [
        { by: "customer", h: 1, text: { zh: "客人反應用 iPhone 打開，房型頁最下面的「立即訂房」按下去沒反應。電腦上正常。今天週末訂房高峰，拜託盡快！", en: "Guests say the “Book now” button at the bottom of the rooms page does nothing on iPhone. Desktop is fine. It's our busy weekend, please hurry!" } }
      ]
    },
    {
      no: 1044, mine: false, from: "Kenji", contact: "@kenji_ramen", category: "change", priority: "normal", status: "new", h: 3,
      title: { zh: "菜單加兩道冬季限定", en: "Add two winter specials to the menu" },
      messages: [
        { by: "customer", h: 3, text: { zh: "味噌奶油拉麵 NT$280、柚子鹽拉麵 NT$260，照片晚點傳。", en: "Miso butter ramen NT$280, yuzu salt ramen NT$260. Photos coming later." } }
      ]
    },
    {
      no: 1043, mine: false, from: "Mei", contact: "mei@example.com", category: "billing", priority: "low", status: "open", h: 26,
      title: { zh: "發票抬頭要改成公司名", en: "Invoice should be under the company name" },
      messages: [
        { by: "customer", h: 26, text: { zh: "上個月的發票抬頭寫成我個人名字，可以重開成「花見有限公司」嗎？統編 12345678。", en: "Last month's invoice is under my own name. Can you reissue it to Hanami Ltd, tax ID 12345678?" } },
        { by: "staff", h: 24, text: { zh: "沒問題，會計那邊在重開，這週內寄給你。", en: "No problem, accounting is reissuing it this week." } }
      ]
    },
    {
      no: 1039, mine: false, from: "Tom", contact: "tom@example.com", category: "bug", priority: "normal", status: "done", h: 72,
      title: { zh: "聯絡表單收不到信", en: "Contact form emails not arriving" },
      messages: [
        { by: "customer", h: 72, text: { zh: "這兩天網站聯絡表單送出後，信箱都沒收到。", en: "For two days the contact form hasn't been reaching my inbox." } },
        { by: "staff", h: 70, text: { zh: "找到了，寄信服務的金鑰過期，已經換新並補寄這兩天漏掉的 6 封。", en: "Found it: the mail service key expired. Replaced it and resent the 6 missed messages." } },
        { by: "customer", h: 69, text: { zh: "收到了，謝謝！", en: "Got them, thanks!" } }
      ]
    }
  ]
};
