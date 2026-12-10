// A small café's stockroom. min = reorder level; cost = per unit, for stock value.
window.STOCK_SEED = {
  shop: { zh: "巷口咖啡", en: "Corner Café" },
  categories: [
    { id: "ingredient", zh: "原料", en: "Ingredients" },
    { id: "supply", zh: "耗材", en: "Supplies" },
    { id: "pack", zh: "包材", en: "Packaging" }
  ],
  reasons: {
    in: { zh: "進貨", en: "Received" },
    out: { zh: "使用／賣出", en: "Used / sold" },
    waste: { zh: "報廢", en: "Wasted" },
    count: { zh: "盤點調整", en: "Stock count" }
  },
  items: [
    { sku: "BN-01", category: "ingredient", name: { zh: "咖啡豆・中焙", en: "Coffee beans, medium" }, unit: { zh: "公斤", en: "kg" }, qty: 6, min: 5, cost: 650 },
    { sku: "BN-02", category: "ingredient", name: { zh: "咖啡豆・深焙", en: "Coffee beans, dark" }, unit: { zh: "公斤", en: "kg" }, qty: 2, min: 4, cost: 620 },
    { sku: "MK-01", category: "ingredient", name: { zh: "鮮奶 1L", en: "Fresh milk 1L" }, unit: { zh: "瓶", en: "bottles" }, qty: 14, min: 12, cost: 95 },
    { sku: "MK-02", category: "ingredient", name: { zh: "燕麥奶 1L", en: "Oat milk 1L" }, unit: { zh: "瓶", en: "bottles" }, qty: 0, min: 4, cost: 140 },
    { sku: "SY-01", category: "ingredient", name: { zh: "香草糖漿", en: "Vanilla syrup" }, unit: { zh: "瓶", en: "bottles" }, qty: 3, min: 2, cost: 320 },
    { sku: "CP-12", category: "pack", name: { zh: "紙杯 12oz", en: "Paper cups 12oz" }, unit: { zh: "個", en: "pcs" }, qty: 180, min: 200, cost: 3 },
    { sku: "LD-12", category: "pack", name: { zh: "杯蓋 12oz", en: "Lids 12oz" }, unit: { zh: "個", en: "pcs" }, qty: 420, min: 200, cost: 2 },
    { sku: "BG-01", category: "pack", name: { zh: "外帶紙袋", en: "Takeaway bags" }, unit: { zh: "個", en: "pcs" }, qty: 95, min: 50, cost: 4 },
    { sku: "FL-01", category: "supply", name: { zh: "濾紙", en: "Filter papers" }, unit: { zh: "包", en: "packs" }, qty: 8, min: 3, cost: 120 },
    { sku: "CL-01", category: "supply", name: { zh: "咖啡機清潔錠", en: "Machine cleaning tablets" }, unit: { zh: "盒", en: "boxes" }, qty: 1, min: 1, cost: 480 }
  ],
  // recent movements, h = hours ago
  log: [
    { sku: "MK-01", type: "in", delta: 12, h: 30, note: { zh: "週一固定叫貨", en: "Standing Monday order" } },
    { sku: "BN-02", type: "out", delta: -2, h: 20, note: "" },
    { sku: "MK-02", type: "out", delta: -3, h: 6, note: "" },
    { sku: "CP-12", type: "out", delta: -120, h: 4, note: { zh: "週末外帶", en: "Weekend takeaway" } },
    { sku: "MK-01", type: "waste", delta: -1, h: 2, note: { zh: "過期", en: "Expired" } }
  ]
};
