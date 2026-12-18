export interface BagItem {
  id: string;
  slug: string;
  title: string;
  price: number;
  listing_mode: string;
  image: string;
  artist_name: string;
  pickup_pincode: string;
  qty: number;
  stock_qty?: number;
}

const KEY = "wishcraft_fan_bag";

export function getBag(): BagItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw: BagItem[] = JSON.parse(localStorage.getItem(KEY) || "[]");
    return raw.map((x) => {
      const maxStock = Math.max(1, Number(x.stock_qty ?? 1));
      return {
        ...x,
        stock_qty: maxStock,
        qty: Math.min(maxStock, Math.max(1, Number(x.qty || 1))),
      };
    });
  } catch {
    return [];
  }
}

export function saveBag(items: BagItem[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify(items));
  window.dispatchEvent(new Event("wishcraft-bag-updated"));
}

export function addToBag(item: Omit<BagItem, "qty">): { added: boolean; maxReached: boolean } {
  const maxStock = Math.max(1, Number(item.stock_qty ?? 1));
  const bag = getBag();
  const idx = bag.findIndex((x) => x.id === item.id);
  if (idx >= 0) {
    bag[idx].stock_qty = maxStock;
    if (bag[idx].qty >= maxStock) {
      bag[idx].qty = maxStock;
      saveBag(bag);
      return { added: false, maxReached: true };
    }
    bag[idx].qty = Math.min(maxStock, bag[idx].qty + 1);
  } else {
    bag.push({ ...item, stock_qty: maxStock, qty: 1 });
  }
  saveBag(bag);
  return { added: true, maxReached: false };
}

export function updateBagQty(id: string, delta: number) {
  const bag = getBag()
    .map((x) => {
      if (x.id !== id) return x;
      const maxStock = Math.max(1, Number(x.stock_qty ?? 1));
      const nextQty = delta > 0 ? Math.min(maxStock, x.qty + delta) : x.qty + delta;
      return { ...x, stock_qty: maxStock, qty: nextQty };
    })
    .filter((x) => x.qty > 0);
  saveBag(bag);
}

export function syncBagStocks(stockMap: Record<string, number>) {
  const bag = getBag();
  let changed = false;
  const updated = bag
    .map((x) => {
      if (stockMap[x.id] === undefined) return x;
      const liveStock = Math.max(0, Number(stockMap[x.id]));
      if (liveStock === 0) {
        changed = true;
        return { ...x, stock_qty: 0, qty: 0 };
      }
      const nextQty = Math.min(liveStock, x.qty);
      if (x.stock_qty !== liveStock || x.qty !== nextQty) {
        changed = true;
        return { ...x, stock_qty: liveStock, qty: nextQty };
      }
      return x;
    })
    .filter((x) => x.qty > 0);
  if (changed) saveBag(updated);
  return updated;
}

export function removeFromBag(id: string) {
  saveBag(getBag().filter((x) => x.id !== id));
}

export function clearBag() {
  saveBag([]);
}
