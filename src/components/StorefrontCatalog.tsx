"use client";

import { useEffect, useMemo, useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { PRODUCT_CATEGORIES } from "@/lib/format";
import { useCart } from "./CartProvider";
import { PaginationBar } from "./ui/PaginationBar";
import { ProductCard } from "./product/ProductCard";
import { FEATURES } from "@/lib/features";
import { readCategoriesCache, saveCategoriesCache } from "@/lib/category-cache";

export interface PublicProductSku {
  id: string;
  skuCode: string;
  color: string;
  size: string;
  price: number;
  stock: number;
  imageUrl?: string | null;
}

export interface PublicProduct {
  id: string;
  spuCode?: string;
  slug: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  sizes: string;
  description: string;
  imageUrl: string;
  images?: string[];
  skus?: PublicProductSku[];
}

const PAGE_SIZE = 20;

export function StorefrontCatalog({
  products,
  categories: dynamicCategories,
  initialQuery = "",
}: {
  products: PublicProduct[];
  categories?: string[];
  initialQuery?: string;
}) {
  const { addItem } = useCart();
  const [selectedCategory, setSelectedCategory] = useState<string>("Semua");
  const [search, setSearch] = useState(initialQuery);
  const [sortBy, setSortBy] = useState<"newest" | "price_asc" | "price_desc">("newest");
  const [page, setPage] = useState(1);
  const [cachedCats, setCachedCats] = useState<string[]>(
    dynamicCategories && dynamicCategories.length > 0 ? dynamicCategories : []
  );

  // Read ?q= from URL on client mount (allows "/" to be ISR-cached!)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlQ = params.get("q") || initialQuery;
    if (urlQ) setSearch(urlQ);
  }, [initialQuery]);

  // Reset to page 1 when filter/search/sort changes
  useEffect(() => {
    setPage(1);
  }, [selectedCategory, search, sortBy]);

  // Listen to 0ms instant search events from Navbar when already on "/"
  useEffect(() => {
    const onInstantSearch = (e: Event) => {
      const detail = (e as CustomEvent<string>).detail;
      setSearch(typeof detail === "string" ? detail : "");
    };
    window.addEventListener("wearfolio:search", onInstantSearch);
    return () => window.removeEventListener("wearfolio:search", onInstantSearch);
  }, []);

  useEffect(() => {
    if (!FEATURES.categories) return;
    if (dynamicCategories && dynamicCategories.length > 0) {
      setCachedCats(dynamicCategories);
      saveCategoriesCache(dynamicCategories);
    } else {
      const fromCache = readCategoriesCache();
      if (fromCache && fromCache.length > 0) {
        setCachedCats(fromCache);
      }
    }
  }, [dynamicCategories]);

  const clearSearch = () => {
    setSearch("");
    window.history.replaceState(null, "", "/");
    window.dispatchEvent(new CustomEvent("wearfolio:search", { detail: "" }));
  };

  const categories = [
    "Semua",
    ...(cachedCats.length > 0 ? cachedCats : [...PRODUCT_CATEGORIES]),
  ];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter((p) => {
      const matchCat =
        !FEATURES.categories || selectedCategory === "Semua" || p.category === selectedCategory;
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (FEATURES.categories && p.category.toLowerCase().includes(q)) ||
        (p.spuCode || "").toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        (p.skus || []).some(
          (s) =>
            s.skuCode.toLowerCase().includes(q) || s.color.toLowerCase().includes(q)
        );
      return matchCat && matchQuery;
    });

    if (sortBy === "price_asc") {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === "price_desc") {
      return [...list].sort((a, b) => b.price - a.price);
    }
    return list;
  }, [products, selectedCategory, search, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedProducts = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, safePage]);

  const goToPage = (nextPage: number) => {
    setPage(nextPage);
    document.getElementById("katalog")?.scrollIntoView({ behavior: "smooth" });
  };

  const hasActiveFilter =
    (FEATURES.categories && selectedCategory !== "Semua") || Boolean(search.trim());

  return (
    <section
      id="katalog"
      className="mx-auto flex w-full max-w-[1680px] flex-1 flex-col px-4 pt-8 pb-14 sm:px-6 lg:px-10"
    >
      <div className="mb-8 flex flex-col gap-4 border-b border-[#E4E4E7] pb-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#18181B]">
            {FEATURES.categories && selectedCategory !== "Semua"
              ? selectedCategory
              : "Katalog Produk"}
          </h1>
          <p className="mt-1 text-xs text-[#71717A]">
            {search.trim() && filtered.length > 0
              ? `${filtered.length} produk untuk "${search.trim()}"`
              : `${filtered.length} produk tersedia`}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 md:justify-end">
          {FEATURES.categories && (
            <div className="flex flex-wrap items-center gap-5">
              {categories.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`border-b-2 pb-1.5 text-xs transition-colors ${
                      active
                        ? "border-[#18181B] font-semibold text-[#18181B]"
                        : "border-transparent font-medium text-[#71717A] hover:text-[#18181B]"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          )}

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "newest" | "price_asc" | "price_desc")}
            aria-label="Urutkan produk"
            className="rounded-md border border-[#E4E4E7] bg-white px-3 py-1.5 text-xs font-medium text-[#3F3F46] transition hover:border-[#D4D4D8] focus:border-[#71717A] focus:outline-none"
          >
            <option value="newest">Terbaru</option>
            <option value="price_asc">Harga Terendah</option>
            <option value="price_desc">Harga Tertinggi</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="flex min-h-[380px] flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-[#D4D4D4] bg-[#F7F7F7] px-6 py-16 text-center">
          <SlidersHorizontal className="mb-3 h-6 w-6 text-[#888888]" />
          <p className="text-sm font-semibold text-[#111111]">
            {search.trim()
              ? `Produk untuk "${search.trim()}" tidak ditemukan`
              : hasActiveFilter
              ? "Produk tidak ditemukan"
              : "Belum ada produk tersedia"}
          </p>
          <p className="mt-1 text-xs text-[#666666]">
            {hasActiveFilter
              ? FEATURES.categories
                ? "Coba ubah kata kunci atau pilih kategori lain."
                : "Coba gunakan kata kunci pencarian lain."
              : "Koleksi produk sedang disiapkan. Silakan kembali beberapa saat lagi."}
          </p>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("Semua");
                clearSearch();
              }}
              className="mt-4 rounded-md bg-[#111111] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2A2A2A]"
            >
              {FEATURES.categories ? "Reset Filter" : "Hapus Pencarian"}
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 lg:gap-x-5">
            {paginatedProducts.map((product) => (
              <ProductCard key={product.id} product={product} onAddToCart={addItem} />
            ))}
          </div>

          <PaginationBar
            currentPage={safePage}
            totalPages={totalPages}
            totalItems={filtered.length}
            itemLabel="produk"
            onPageChange={goToPage}
            variant="centered"
          />
        </>
      )}
    </section>
  );
}
