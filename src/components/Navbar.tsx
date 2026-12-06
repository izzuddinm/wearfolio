"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, Search, ShoppingBag, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useCart } from "./CartProvider";
import { CartDrawer } from "./CartDrawer";
import { readCategoriesCache, saveCategoriesCache } from "@/lib/category-cache";
import { apiRequest } from "@/lib/api-client";
import { FEATURES } from "@/lib/features";

const FALLBACK_TERMS = ["Kaos", "Kemeja", "Hoodie", "Outerwear"];

export function Navbar({
  initialSearch = "",
  storeName = "WEARFOLIO",
}: {
  initialSearch?: string;
  storeName?: string;
}) {
  const { totalItems, setIsOpen } = useCart();
  const [query, setQuery] = useState(initialSearch);
  const [searchFocused, setSearchFocused] = useState(false);
  const [hintIdx, setHintIdx] = useState(0);
  const [popularTerms, setPopularTerms] = useState<string[]>(FALLBACK_TERMS);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const searchWrapRef = useRef<HTMLDivElement | null>(null);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    setQuery(initialSearch);
  }, [initialSearch]);

  // Load dynamic categories from localStorage cache first, then refresh from API if expired
  useEffect(() => {
    if (!FEATURES.categories) return;
    const cached = readCategoriesCache();
    if (cached && cached.length > 0) {
      setPopularTerms(cached);
      return;
    }
    apiRequest<{ name: string }[]>("/api/categories")
      .then((res) => {
        if (Array.isArray(res.data) && res.data.length > 0) {
          const names = res.data.map((c) => c.name);
          setPopularTerms(names);
          saveCategoriesCache(names);
        }
      })
      .catch(() => {});
  }, []);

  const searchHints = FEATURES.categories
    ? popularTerms.map((t) => `Cari ${t.toLowerCase()}...`)
    : ["Cari produk..."];

  // Rotate Indonesian search hints every 3 seconds when unfocused & empty
  useEffect(() => {
    if (!FEATURES.categories || searchFocused || query || searchHints.length <= 1) return;
    const timer = setInterval(() => {
      setHintIdx((prev) => (prev + 1) % searchHints.length);
    }, 3000);
    return () => clearInterval(timer);
  }, [searchFocused, query, searchHints.length]);

  // Close search dropdown on outside click
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const submitSearch = (value: string) => {
    const trimmed = value.trim();
    const targetUrl = trimmed ? `/?q=${encodeURIComponent(trimmed)}` : "/";
    setSearchFocused(false);
    setMobileMenuOpen(false);
    if (pathname === "/") {
      // 0ms instant client-side filter without triggering a Supabase server round-trip
      window.history.replaceState(null, "", targetUrl);
      window.dispatchEvent(new CustomEvent("wearfolio:search", { detail: trimmed }));
      return;
    }
    router.push(targetUrl);
  };

  const handleSearchInputChange = (val: string) => {
    setQuery(val);
    if (pathname === "/") {
      if (!val.trim()) {
        window.history.replaceState(null, "", "/");
      }
      window.dispatchEvent(new CustomEvent("wearfolio:search", { detail: val }));
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    submitSearch(query);
  };

  const navLinks = [
    { href: "/", label: "Katalog", active: pathname === "/" },
    { href: "/about", label: "Tentang Kami", active: pathname === "/about" },
    { href: "/track", label: "Lacak Pesanan", active: pathname === "/track" },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#E5E5E5] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1680px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="rounded-md p-1.5 text-[#111111] transition hover:bg-[#F2F2F2] md:hidden"
              aria-label="Menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <Link
              href="/"
              className="text-lg font-bold tracking-[0.12em] text-[#111111] uppercase"
            >
              {storeName}
            </Link>
          </div>

          <nav className="hidden items-center gap-7 md:flex">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`text-sm font-medium transition-colors duration-200 ${
                  link.active
                    ? "font-semibold text-[#111111]"
                    : "text-[#666666] hover:text-[#111111]"
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            {/* Pill Search with Hover Color Shift, Smooth Width Expansion & Popular Dropdown */}
            <div ref={searchWrapRef} className="relative hidden sm:block">
              <form
                onSubmit={handleSearch}
                className={`transition-[width] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  searchFocused ? "w-[260px] lg:w-[310px]" : "w-[190px] lg:w-[220px]"
                }`}
              >
                <label className="group relative flex cursor-text items-center rounded-full border border-[#D4D4D4] bg-[#F7F7F7] px-4 py-2 transition-all duration-300 hover:border-[#111111] hover:bg-[#111111] hover:text-white focus-within:border-[#111111] focus-within:bg-white focus-within:text-[#111111] focus-within:shadow-[0_0_0_4px_rgba(17,17,17,0.10)] hover:focus-within:bg-white hover:focus-within:text-[#111111]">
                  <input
                    type="search"
                    value={query}
                    onFocus={() => setSearchFocused(true)}
                    onChange={(e) => handleSearchInputChange(e.target.value)}
                    placeholder={searchFocused ? "Cari produk..." : " "}
                    className="w-full bg-transparent pr-7 text-sm font-medium outline-none placeholder:font-medium placeholder:text-[#888888] [&::-webkit-search-cancel-button]:hidden"
                  />

                  {!searchFocused && !query && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-4 right-10 flex items-center truncate text-sm font-medium text-[#666666] transition-colors duration-300 group-hover:text-white/90"
                    >
                      {searchHints[hintIdx % Math.max(1, searchHints.length)] || "Cari produk..."}
                    </span>
                  )}

                  {query ? (
                    <button
                      type="button"
                      onClick={() => handleSearchInputChange("")}
                      aria-label="Hapus pencarian"
                      className="absolute right-3 rounded-full p-0.5 text-[#666666] transition hover:bg-[#EFEFEF] hover:text-[#111111] group-hover:text-white group-focus-within:text-[#666666] group-hover:group-focus-within:text-[#111111]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  ) : (
                    <Search className="pointer-events-none absolute right-3.5 h-4 w-4 text-[#555555] transition-all duration-300 group-hover:text-white group-focus-within:scale-110 group-focus-within:text-[#111111]" />
                  )}
                </label>
              </form>

              {FEATURES.categories && searchFocused && (
                <div className="absolute right-0 mt-2 w-full rounded-xl border border-[#E5E5E5] bg-white p-3 shadow-lg">
                  <p className="mb-2 text-[11px] font-semibold tracking-wider text-[#888888] uppercase">
                    Kategori Populer
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {popularTerms.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => {
                          setQuery(term);
                          submitSearch(term);
                        }}
                        className="rounded-full border border-[#E5E5E5] bg-[#F7F7F7] px-3 py-1 text-xs font-medium text-[#111111] transition-colors duration-200 hover:border-[#111111] hover:bg-[#111111] hover:text-white"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(true)}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-[#D4D4D4] bg-white px-4 text-sm font-medium text-[#111111] transition-colors duration-200 hover:border-[#111111] hover:bg-[#111111] hover:text-white"
              aria-label="Buka keranjang"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Keranjang</span>
              {totalItems > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#111111] px-1.5 text-[11px] font-semibold text-white">
                  {totalItems}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Always-visible instant search bar on mobile (no menu tap required) */}
        <div className="border-t border-[#F0F0F0] px-4 py-2 sm:hidden">
          <form onSubmit={handleSearch}>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#888888]" />
              <input
                type="search"
                value={query}
                onChange={(e) => handleSearchInputChange(e.target.value)}
                placeholder={
                  searchHints[hintIdx % Math.max(1, searchHints.length)] || "Cari produk..."
                }
                className="w-full rounded-full border border-[#D4D4D4] bg-[#F7F7F7] py-2 pl-10 pr-9 text-sm text-[#111111] placeholder:text-[#777777] focus:border-[#111111] focus:bg-white focus:outline-none [&::-webkit-search-cancel-button]:hidden"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => handleSearchInputChange("")}
                  aria-label="Hapus pencarian"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-[#666666] hover:text-[#111111]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </form>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-[#E5E5E5] bg-white px-4 py-3 md:hidden">
            <div className="flex flex-col divide-y divide-[#F0F0F0]">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2.5 text-sm font-medium text-[#111111]"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
        )}
      </header>
      <CartDrawer />
    </>
  );
}
