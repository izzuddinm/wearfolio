const CACHE_KEY = "wearfolio_categories_cache_v1";
const TTL_MS = 10 * 60 * 1000; // 10 minutes

interface CachedCategories {
  items: string[];
  updatedAt: number;
}

export function readCategoriesCache(): string[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedCategories;
    if (!Array.isArray(parsed.items) || Date.now() - parsed.updatedAt > TTL_MS) {
      return null;
    }
    return parsed.items;
  } catch {
    return null;
  }
}

export function saveCategoriesCache(items: string[]) {
  if (typeof window === "undefined" || items.length === 0) return;
  try {
    const payload: CachedCategories = { items, updatedAt: Date.now() };
    localStorage.setItem(CACHE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage quota errors
  }
}

export function clearCategoriesCache() {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(CACHE_KEY);
  } catch {
    // ignore
  }
}
