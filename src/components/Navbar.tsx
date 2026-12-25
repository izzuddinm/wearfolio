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
      <header className="sticky top-0 z-40 border-b border-[#EFEFF1] bg-white/95 backdrop-blur-md">
        {/* Top Row: Brand & Utilities */}
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Left: Mobile menu toggle or subtle brand tagline on desktop */}
          <div className="flex flex-1 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="rounded-lg p-1.5 text-[#18181B] transition-colors hover:bg-[#F4F4F5] md:hidden"
              aria-label="Menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <Link
              href="/"
              className="text-base font-bold tracking-[0.16em] text-[#18181B] uppercase md:hidden"
            >
              {storeName}
            </Link>
            <span className="hidden text-xs font-medium tracking-wide text-[#71717A] md:inline">
              Official Online Store
            </span>
          </div>

          {/* Center: Bold Editorial Brand Wordmark (Desktop) */}
          <Link
            href="/"
            className="hidden text-xl font-bold tracking-[0.2em] text-[#18181B] uppercase md:inline-block"
          >
            {storeName}
          </Link>

          {/* Right: Sleek Search + Cart */}
          <div className="flex flex-1 items-center justify-end gap-2.5">
            <div ref={searchWrapRef} className="relative hidden sm:block">
              <form
                onSubmit={handleSearch}
                className={`transition-[width] duration-300 ease-out ${
                  searchFocused ? "w-[230px] lg:w-[260px]" : "w-[175px] lg:w-[200px]"
                }`}
              >
                <label className="group relative flex cursor-text items-center rounded-lg border border-[#E4E4E7] bg-[#F8F9FA] px-3 py-1.5 transition-colors hover:border-[#D4D4D8] focus-within:border-[#71717A] focus-within:bg-white">
                  <Search className="pointer-events-none mr-2 h-3.5 w-3.5 shrink-0 text-[#71717A] transition-colors group-focus-within:text-[#18181B]" />
                  <input
                    type="search"
                    value={query}
                    onFocus={() => setSearchFocused(true)}
                    onChange={(e) => handleSearchInputChange(e.target.value)}
                    placeholder={searchFocused ? "Cari produk..." : " "}
                    className="w-full bg-transparent pr-5 text-[13px] font-medium text-[#18181B] outline-none placeholder:font-normal placeholder:text-[#A1A1AA] [&::-webkit-search-cancel-button]:hidden"
                  />

                  {!searchFocused && !query && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-8 right-4 flex items-center truncate text-[13px] font-normal text-[#A1A1AA]"
                    >
                      {searchHints[hintIdx % Math.max(1, searchHints.length)] || "Cari produk..."}
                    </span>
                  )}

                  {query && (
                    <button
                      type="button"
                      onClick={() => handleSearchInputChange("")}
                      aria-label="Hapus pencarian"
                      className="absolute right-2 rounded-md p-0.5 text-[#71717A] transition-colors hover:bg-[#EFEFF1] hover:text-[#18181B]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </label>
              </form>

              {FEATURES.categories && searchFocused && (
                <div className="absolute right-0 mt-2 w-full rounded-xl border border-[#EFEFF1] bg-white p-3 shadow-lg">
                  <p className="mb-2 text-[11px] font-medium text-[#71717A]">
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
                        className="rounded-md border border-[#EFEFF1] bg-[#F8F9FA] px-2.5 py-1 text-xs font-medium text-[#3F3F46] transition-colors hover:border-[#D4D4D8] hover:bg-[#F4F4F5] hover:text-[#18181B]"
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
              className="relative inline-flex h-9 items-center gap-2 rounded-lg border border-[#E4E4E7] bg-white px-3 text-[13px] font-medium text-[#18181B] transition-colors hover:border-[#D4D4D8] hover:bg-[#F8F9FA]"
              aria-label="Buka keranjang"
            >
              <ShoppingBag className="h-4 w-4 text-[#18181B]" />
              <span className="hidden lg:inline">Keranjang</span>
              {totalItems > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#18181B] px-1.5 text-[10px] font-semibold tabular-nums text-white">
                  {totalItems}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Bottom Row: Centered Minimal Navigation Links (Desktop) */}
        <nav
          aria-label="Navigasi utama"
          className="hidden border-t border-[#F4F4F5] bg-white md:block"
        >
          <div className="mx-auto flex h-11 max-w-[1200px] items-center justify-center gap-9 px-6">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`relative flex h-full items-center text-[13px] transition-colors ${
                  link.active
                    ? "font-semibold text-[#18181B]"
                    : "font-medium text-[#71717A] hover:text-[#18181B]"
                }`}
              >
                {link.label}
                {link.active && (
                  <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#18181B]" />
                )}
              </Link>
            ))}
          </div>
        </nav>

        {/* Always-visible instant search bar on mobile */}
        <div className="border-t border-[#F4F4F5] px-4 py-2 sm:hidden">
          <form onSubmit={handleSearch}>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A1A1AA]" />
              <input
                type="search"
                value={query}
                onChange={(e) => handleSearchInputChange(e.target.value)}
                placeholder={
                  searchHints[hintIdx % Math.max(1, searchHints.length)] || "Cari produk..."
                }
                className="w-full rounded-lg border border-[#E4E4E7] bg-[#F8F9FA] py-2 pl-9 pr-9 text-sm text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#71717A] focus:bg-white focus:outline-none [&::-webkit-search-cancel-button]:hidden"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => handleSearchInputChange("")}
                  aria-label="Hapus pencarian"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-[#71717A] hover:text-[#18181B]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </form>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-[#EFEFF1] bg-white px-4 py-2 md:hidden">
            <div className="flex flex-col divide-y divide-[#F4F4F5]">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`py-2.5 text-sm ${
                    link.active ? "font-semibold text-[#18181B]" : "font-medium text-[#52525B]"
                  }`}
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
