// issuedAgo = days before today, so validity windows stay current.
window.QUOTE_SEED = {
  studio: { name: "OECE Studio", contact: "hello@oece-x.com" },
  taxRate: 5,
  validDays: 14,
  quotes: [
    {
      no: "Q-2026-014",
      client: { zh: "Aylin 民宿", en: "Aylin Guesthouse" },
      contact: "Aylin Demir",
      project: { zh: "三語品牌網站", en: "Three-language brand site" },
      issuedAgo: 2,
      status: "sent",
      discount: 3000,
      note: { zh: "簽約後付 50% 訂金，上線驗收後付尾款。報價含三十天內免費小修改。", en: "50% deposit on signing, balance on launch. Includes 30 days of free small fixes." },
      items: [
        { name: { zh: "三語品牌網站（繁中／英文／土耳其文）", en: "Brand site in Chinese, English and Turkish" }, desc: { zh: "首頁、房型、交通、聯絡，共 4 頁 × 3 語", en: "Home, rooms, getting here, contact: 4 pages × 3 languages" }, qty: 1, unit: 48000 },
        { name: { zh: "照片挑選與修圖", en: "Photo selection and retouching" }, desc: { zh: "從現有照片挑 12 張，裁成網站用的比例", en: "12 picks from existing photos, cropped for the site" }, qty: 12, unit: 500 },
        { name: { zh: "上線與網域設定", en: "Launch and domain setup" }, desc: { zh: "主機、網域、SSL、Google 商家連結", en: "Hosting, domain, SSL, Google Business link" }, qty: 1, unit: 6000 }
      ]
    },
    {
      no: "Q-2026-013",
      client: { zh: "Kenji 拉麵", en: "Kenji Ramen" },
      contact: "Kenji Sato",
      project: { zh: "線上點餐頁", en: "Online ordering page" },
      issuedAgo: 6,
      status: "accepted",
      signer: "Kenji Sato",
      decidedAgo: 4,
      discount: 0,
      note: { zh: "上線後兩週內免費調整菜單。", en: "Free menu tweaks for two weeks after launch." },
      items: [
        { name: { zh: "點餐頁設計與製作", en: "Ordering page design and build" }, desc: { zh: "手機優先，菜單分類、加購選項", en: "Mobile first, menu categories, add-ons" }, qty: 1, unit: 35000 },
        { name: { zh: "菜單建檔", en: "Menu entry" }, desc: { zh: "30 道品項含照片", en: "30 dishes with photos" }, qty: 30, unit: 150 }
      ]
    },
    {
      no: "Q-2026-015",
      client: { zh: "Mei 花店", en: "Mei Florist" },
      contact: "",
      project: { zh: "節日預購頁", en: "Holiday pre-order page" },
      issuedAgo: 0,
      status: "draft",
      discount: 0,
      note: { zh: "", en: "" },
      items: [
        { name: { zh: "預購活動頁", en: "Pre-order landing page" }, desc: { zh: "", en: "" }, qty: 1, unit: 18000 }
      ]
    }
  ]
};
