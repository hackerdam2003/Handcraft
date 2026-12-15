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
}

const KEY = "wishcraft_fan_bag";

export function getBag(): BagItem[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
}

export function saveBag(items: BagItem[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify(items));
  window.dispatchEvent(new Event("wishcraft-bag-updated"));
}

export function addToBag(item: Omit<BagItem, "qty">) {
  const bag = getBag();
  const idx = bag.findIndex((x) => x.id === item.id);
  if (idx >= 0) {
    bag[idx].qty += 1;
  } else {
    bag.push({ ...item, qty: 1 });
  }
  saveBag(bag);
}

export function updateBagQty(id: string, delta: number) {
  const bag = getBag()
    .map((x) => (x.id === id ? { ...x, qty: x.qty + delta } : x))
    .filter((x) => x.qty > 0);
  saveBag(bag);
}

export function removeFromBag(id: string) {
  saveBag(getBag().filter((x) => x.id !== id));
}

export function clearBag() {
  saveBag([]);
}
