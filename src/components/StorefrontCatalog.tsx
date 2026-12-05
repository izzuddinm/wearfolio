"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Plus, SlidersHorizontal, X } from "lucide-react";
import { formatRupiah, PRODUCT_CATEGORIES } from "@/lib/format";
import { useCart } from "./CartProvider";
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

const PAGE_SIZE = 12;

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
  const [selectedColors, setSelectedColors] = useState<Record<string, string>>({});
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({});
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
      const matchCat = selectedCategory === "Semua" || p.category === selectedCategory;
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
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

  return (
    <section id="katalog" className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-4 border-b border-[#E5E5E5] pb-5 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-[#111111]">
              {selectedCategory === "Semua" ? "Katalog Produk" : selectedCategory}
            </h1>
            {search.trim() && (
              <button
                type="button"
                onClick={clearSearch}
                className="inline-flex items-center gap-1 rounded-full border border-[#E5E5E5] bg-[#F7F7F7] px-2.5 py-1 text-xs font-medium text-[#111111] hover:border-[#111111]"
              >
                Pencarian: &ldquo;{search.trim()}&rdquo;
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <p className="mt-0.5 text-sm text-[#666666]">{filtered.length} produk tersedia</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors duration-200 ${
                  active
                    ? "border-[#111111] bg-[#111111] text-white"
                    : "border-[#E5E5E5] bg-white text-[#444444] hover:border-[#111111] hover:text-[#111111]"
                }`}
              >
                {cat}
              </button>
            );
          })}

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "newest" | "price_asc" | "price_desc")}
            aria-label="Urutkan produk"
            className="rounded-full border border-[#E5E5E5] bg-white px-3.5 py-1.5 text-xs font-medium text-[#111111] focus:border-[#111111] focus:outline-none"
          >
            <option value="newest">Terbaru</option>
            <option value="price_asc">Harga Terendah</option>
            <option value="price_desc">Harga Tertinggi</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#D4D4D4] bg-[#F7F7F7] py-16 text-center">
          <SlidersHorizontal className="mb-3 h-6 w-6 text-[#888888]" />
          <p className="text-sm font-semibold text-[#111111]">Produk tidak ditemukan</p>
          <p className="mt-1 text-xs text-[#666666]">
            Coba ubah kata kunci atau pilih kategori lain.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory("Semua");
              clearSearch();
            }}
            className="mt-4 rounded-md bg-[#111111] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2A2A2A]"
          >
            Reset Filter
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4 lg:gap-x-5">
            {paginatedProducts.map((product) => {
              const skus = product.skus ?? [];
              const colors = Array.from(new Set(skus.map((s) => s.color))).filter(Boolean);
              const activeColor = selectedColors[product.id] || colors[0] || "Standard";

              const sizesForColor =
                skus.length > 0
                  ? Array.from(
                      new Set(skus.filter((s) => s.color === activeColor).map((s) => s.size))
                    )
                  : product.sizes
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean);

              const activeSize =
                selectedSizes[product.id] && sizesForColor.includes(selectedSizes[product.id])
                  ? selectedSizes[product.id]
                  : sizesForColor[0] || "M";

              const activeSku =
                skus.find((s) => s.color === activeColor && s.size === activeSize) ||
                skus.find((s) => s.color === activeColor) ||
                null;

              const displayImage = activeSku?.imageUrl || product.imageUrl;
              const displayPrice = activeSku ? activeSku.price : product.price;
              const displayStock = activeSku ? activeSku.stock : product.stock;
              const outOfStock = displayStock <= 0;
              const lowStock = displayStock > 0 && displayStock <= 10;
              const showColors =
                colors.length > 0 && !(colors.length === 1 && colors[0] === "Standard");

              return (
                <article key={product.id} className="group flex flex-col">
                  <div className="relative aspect-[4/5] w-full overflow-hidden rounded-lg border border-[#E5E5E5] bg-[#F7F7F7]">
                    <Link href={`/products/${product.slug}`} className="block h-full w-full">
                      <img
                        src={displayImage}
                        alt={product.name}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    </Link>

                    {lowStock && (
                      <span className="absolute left-2.5 top-2.5 rounded bg-[#111111] px-2 py-0.5 text-[11px] font-medium text-white">
                        Stok Terbatas
                      </span>
                    )}

                    {outOfStock && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/45">
                        <span className="rounded bg-white px-3 py-1 text-xs font-semibold text-[#111111]">
                          Stok Habis
                        </span>
                      </div>
                    )}

                    {!outOfStock && (
                      <div className="absolute inset-x-0 bottom-0 hidden translate-y-full border-t border-[#E5E5E5] bg-white/95 p-2.5 backdrop-blur-xs transition duration-300 group-hover:translate-y-0 sm:block">
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="flex flex-wrap gap-1">
                            {sizesForColor.map((size) => (
                              <button
                                key={size}
                                type="button"
                                onClick={() =>
                                  setSelectedSizes((prev) => ({ ...prev, [product.id]: size }))
                                }
                                className={`h-7 min-w-7 rounded border px-1.5 text-xs font-medium transition ${
                                  activeSize === size
                                    ? "border-[#111111] bg-[#111111] text-white"
                                    : "border-[#E5E5E5] bg-white text-[#111111] hover:border-[#111111]"
                                }`}
                              >
                                {size}
                              </button>
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              addItem({
                                productId: product.id,
                                skuId: activeSku?.id,
                                skuCode: activeSku?.skuCode,
                                color: activeSku?.color,
                                slug: product.slug,
                                name: product.name,
                                price: displayPrice,
                                imageUrl: displayImage,
                                size: activeSize,
                                maxStock: displayStock,
                              })
                            }
                            className="inline-flex h-7 items-center gap-1 rounded bg-[#111111] px-2.5 text-xs font-medium text-white hover:bg-[#2A2A2A]"
                          >
                            <Plus className="h-3 w-3" /> Keranjang
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {showColors && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {colors.map((color) => {
                        const isSel = activeColor === color;
                        return (
                          <button
                            key={color}
                            type="button"
                            onClick={() => {
                              setSelectedColors((prev) => ({ ...prev, [product.id]: color }));
                              const firstSize = skus.find((s) => s.color === color)?.size;
                              if (firstSize) {
                                setSelectedSizes((prev) => ({ ...prev, [product.id]: firstSize }));
                              }
                            }}
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-medium transition ${
                              isSel
                                ? "border-[#111111] bg-[#111111] text-white"
                                : "border-[#E5E5E5] bg-white text-[#555555] hover:border-[#111111]"
                            }`}
                          >
                            {color}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="mt-2 flex flex-1 flex-col">
                    <div className="flex items-center justify-between text-xs text-[#666666]">
                      <span>{product.category}</span>
                      <span>Stok {displayStock}</span>
                    </div>
                    <Link
                      href={`/products/${product.slug}`}
                      className="mt-1 line-clamp-1 text-sm font-semibold text-[#111111] hover:underline"
                    >
                      {product.name}
                    </Link>
                    <p className="mt-1 text-sm font-bold text-[#111111]">
                      {formatRupiah(displayPrice)}
                    </p>

                    {!outOfStock && (
                      <button
                        type="button"
                        onClick={() =>
                          addItem({
                            productId: product.id,
                            skuId: activeSku?.id,
                            skuCode: activeSku?.skuCode,
                            color: activeSku?.color,
                            slug: product.slug,
                            name: product.name,
                            price: displayPrice,
                            imageUrl: displayImage,
                            size: activeSize,
                            maxStock: displayStock,
                          })
                        }
                        className="mt-2.5 inline-flex w-full items-center justify-center gap-1 rounded-md border border-[#111111] bg-white py-2 text-xs font-semibold text-[#111111] sm:hidden"
                      >
                        <Plus className="h-3.5 w-3.5" /> Keranjang ({activeSize})
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-[#E5E5E5] pt-6 sm:flex-row">
              <p className="text-xs text-[#666666]">
                Menampilkan {(safePage - 1) * PAGE_SIZE + 1}–
                {Math.min(safePage * PAGE_SIZE, filtered.length)} dari {filtered.length} produk
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => goToPage(safePage - 1)}
                  className="rounded-md border border-[#E5E5E5] bg-white px-3 py-1.5 text-xs font-medium text-[#111111] transition hover:border-[#111111] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Sebelumnya
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pNum) => (
                  <button
                    key={pNum}
                    type="button"
                    onClick={() => goToPage(pNum)}
                    className={`h-8 min-w-8 rounded-md border px-2 text-xs font-semibold transition ${
                      pNum === safePage
                        ? "border-[#111111] bg-[#111111] text-white"
                        : "border-[#E5E5E5] bg-white text-[#444444] hover:border-[#111111]"
                    }`}
                  >
                    {pNum}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => goToPage(safePage + 1)}
                  className="rounded-md border border-[#E5E5E5] bg-white px-3 py-1.5 text-xs font-medium text-[#111111] transition hover:border-[#111111] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Berikutnya
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
