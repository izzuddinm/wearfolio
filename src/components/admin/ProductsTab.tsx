"use client";

import { useMemo, useState } from "react";
import { Eye, Pencil, Search, Trash2 } from "lucide-react";
import { formatDateShortId, formatRupiah } from "@/lib/format";
import { FEATURES } from "@/lib/features";
import { PaginationBar } from "@/components/ui/PaginationBar";
import { CopyButton } from "@/components/ui/CopyButton";
import { isLightSwatch, resolveColorHex } from "@/lib/color-swatch";
import type { AdminCategory, AdminProduct } from "./types";

const PAGE_SIZE = 10;

interface ProductsTabProps {
  products: AdminProduct[];
  categories: AdminCategory[];
  search: string;
  catFilter: string;
  statusFilter: "ALL" | "ACTIVE" | "DRAFT";
  stockFilter: "ALL" | "IN_STOCK" | "LOW" | "OUT";
  togglingProductId: string | null;
  onSearchChange: (val: string) => void;
  onCatFilterChange: (val: string) => void;
  onStatusFilterChange: (val: "ALL" | "ACTIVE" | "DRAFT") => void;
  onStockFilterChange: (val: "ALL" | "IN_STOCK" | "LOW" | "OUT") => void;
  onToggleActive: (product: AdminProduct) => void;
  onViewDetail: (product: AdminProduct) => void;
  onEdit: (product: AdminProduct) => void;
  onDelete: (product: AdminProduct) => void;
}

export function ProductsTab({
  products,
  categories,
  search,
  catFilter,
  statusFilter,
  stockFilter,
  togglingProductId,
  onSearchChange,
  onCatFilterChange,
  onStatusFilterChange,
  onStockFilterChange,
  onToggleActive,
  onViewDetail,
  onEdit,
  onDelete,
}: ProductsTabProps) {
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.spuCode.toLowerCase().includes(q) ||
        (FEATURES.categories && p.category.toLowerCase().includes(q)) ||
        p.skus.some(
          (s) =>
            s.skuCode.toLowerCase().includes(q) || s.color.toLowerCase().includes(q)
        );
      const matchCat = !FEATURES.categories || catFilter === "ALL" || p.category === catFilter;
      const matchStatus =
        statusFilter === "ALL" || (statusFilter === "ACTIVE" ? p.isActive : !p.isActive);
      const matchStock =
        stockFilter === "ALL" ||
        (stockFilter === "IN_STOCK" && p.stock > 0) ||
        (stockFilter === "LOW" && p.stock > 0 && p.stock <= 10) ||
        (stockFilter === "OUT" && p.stock === 0);
      return matchQuery && matchCat && matchStatus && matchStock;
    });
  }, [products, search, catFilter, statusFilter, stockFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, safePage]);

  const hasFilter = Boolean(
    search ||
      (FEATURES.categories && catFilter !== "ALL") ||
      statusFilter !== "ALL" ||
      stockFilter !== "ALL"
  );

  return (
    <div className="overflow-hidden rounded-xl border border-[#EFEFF1] bg-white">
      <div className="flex flex-col gap-3 border-b border-[#EFEFF1] bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 lg:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              onSearchChange(e.target.value);
              setPage(1);
            }}
            placeholder="Cari nama produk, SPU, SKU, atau warna..."
            className="w-full rounded-lg border border-[#E4E4E7] bg-[#F8F9FA] py-2 pl-9 pr-3 text-xs text-[#18181B] placeholder:text-[#A1A1AA] transition focus:border-[#71717A] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {FEATURES.categories && (
            <select
              value={catFilter}
              onChange={(e) => {
                onCatFilterChange(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-[#E4E4E7] bg-white px-3 py-2 text-xs font-medium text-[#3F3F46] transition hover:border-[#D4D4D8] focus:border-[#71717A] focus:outline-none"
            >
              <option value="ALL">Semua Kategori</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
          )}

          <select
            value={statusFilter}
            onChange={(e) => {
              onStatusFilterChange(e.target.value as "ALL" | "ACTIVE" | "DRAFT");
              setPage(1);
            }}
            className="rounded-lg border border-[#E4E4E7] bg-white px-3 py-2 text-xs font-medium text-[#3F3F46] transition hover:border-[#D4D4D8] focus:border-[#71717A] focus:outline-none"
          >
            <option value="ALL">Semua Status</option>
            <option value="ACTIVE">Aktif</option>
            <option value="DRAFT">Nonaktif</option>
          </select>

          <select
            value={stockFilter}
            onChange={(e) => {
              onStockFilterChange(e.target.value as "ALL" | "IN_STOCK" | "LOW" | "OUT");
              setPage(1);
            }}
            className="rounded-lg border border-[#E4E4E7] bg-white px-3 py-2 text-xs font-medium text-[#3F3F46] transition hover:border-[#D4D4D8] focus:border-[#71717A] focus:outline-none"
          >
            <option value="ALL">Semua Stok</option>
            <option value="IN_STOCK">Tersedia (&gt; 0)</option>
            <option value="LOW">Menipis (1 s.d. 10)</option>
            <option value="OUT">Habis (0)</option>
          </select>

          {hasFilter && (
            <button
              type="button"
              onClick={() => {
                onSearchChange("");
                onCatFilterChange("ALL");
                onStatusFilterChange("ALL");
                onStockFilterChange("ALL");
                setPage(1);
              }}
              className="rounded-lg border border-[#E4E4E7] bg-white px-3 py-2 text-xs font-medium text-[#52525B] transition hover:bg-[#F4F4F5] hover:text-[#18181B]"
            >
              Atur Ulang
            </button>
          )}

          <span className="ml-auto rounded-md bg-[#F4F4F5] px-2.5 py-1 text-[11px] font-medium text-[#52525B]">
            {filtered.length}/{products.length} produk
          </span>
        </div>
      </div>

      {/* Mobile card list (zero horizontal table scroll on phones) */}
      <div className="divide-y divide-[#F4F4F5] md:hidden">
        {filtered.length === 0 ? (
          <p className="px-5 py-12 text-center text-xs text-[#71717A]">
            Tidak ada produk yang cocok.
          </p>
        ) : (
          paginated.map((product) => (
            <div
              key={product.id}
              className="space-y-3 bg-white p-4 transition-colors hover:bg-[#F8F9FA]"
            >
              <div className="flex items-start gap-3">
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  className="h-14 w-14 shrink-0 rounded-md bg-[#F4F4F5] object-cover"
                />
                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => onViewDetail(product)}
                    className="line-clamp-1 text-left text-sm font-semibold text-[#18181B] hover:underline"
                  >
                    {product.name}
                  </button>
                  <p className="mt-0.5 flex flex-wrap items-center gap-1 text-[11px] text-[#71717A]">
                    <span className="inline-flex items-center gap-0.5">
                      SPU: {product.spuCode || "-"}
                      {product.spuCode && <CopyButton value={product.spuCode} label="Salin SPU" />}
                    </span>
                    {FEATURES.categories && <span>• {product.category}</span>}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold tabular-nums text-[#18181B]">
                      {formatRupiah(product.price)}
                    </span>
                    <span className="text-[#71717A]">•</span>
                    <span className="text-[#52525B]">
                      {product.stock} pcs ({product.skus.length} SKU)
                    </span>
                    {product.skus.length > 0 && (
                      <span className="inline-flex items-center gap-1">
                        {Array.from(new Set(product.skus.map((s) => s.color)))
                          .filter((c) => c && c !== "Standard")
                          .slice(0, 6)
                          .map((color) => {
                            const hex = resolveColorHex(color);
                            return (
                              <span
                                key={color}
                                title={color}
                                className={`h-3 w-3 rounded-full ${
                                  isLightSwatch(hex) ? "border border-[#D4D4D8]" : ""
                                }`}
                                style={{ backgroundColor: hex }}
                              />
                            );
                          })}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-[#F4F4F5] pt-2.5">
                <button
                  type="button"
                  role="switch"
                  aria-checked={product.isActive}
                  disabled={togglingProductId === product.id}
                  onClick={() => onToggleActive(product)}
                  className={`inline-flex min-w-[94px] touch-manipulation select-none items-center gap-2 rounded-full border py-1 pl-1.5 pr-2.5 text-[11px] font-semibold transition-colors disabled:opacity-60 ${
                    product.isActive
                      ? "border-emerald-200 bg-emerald-50/70 text-emerald-700"
                      : "border-red-200 bg-red-50/70 text-red-700"
                  }`}
                >
                  <span
                    className={`inline-flex h-4 w-7 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 ${
                      product.isActive ? "bg-emerald-600" : "bg-red-500"
                    }`}
                  >
                    <span
                      className={`block h-3 w-3 rounded-full bg-white shadow-xs transition-transform duration-200 will-change-transform ${
                        product.isActive ? "translate-x-3" : "translate-x-0"
                      }`}
                    />
                  </span>
                  <span className="flex-1 text-left">
                    {togglingProductId === product.id
                      ? "..."
                      : product.isActive
                      ? "Aktif"
                      : "Nonaktif"}
                  </span>
                </button>

                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onViewDetail(product)}
                    className="rounded-md p-2 text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#18181B]"
                    title="Lihat detail produk"
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onEdit(product)}
                    className="rounded-md p-2 text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#18181B]"
                    title="Edit produk"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(product)}
                    className="rounded-md p-2 text-[#52525B] hover:bg-red-50 hover:text-red-600"
                    title="Hapus produk"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#EFEFF1] bg-[#F8F9FA] text-[11px] font-medium text-[#71717A]">
            <tr>
              <th className="px-5 py-3">Produk &amp; SPU</th>
              {FEATURES.categories && <th className="px-5 py-3">Kategori</th>}
              <th className="px-5 py-3">Harga Mulai</th>
              <th className="px-5 py-3">SKU &amp; Total Stok</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F4F4F5]">
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={FEATURES.categories ? 6 : 5}
                  className="px-5 py-12 text-center text-xs text-[#71717A]"
                >
                  Tidak ada produk yang cocok.
                </td>
              </tr>
            ) : (
              paginated.map((product) => (
                <tr key={product.id} className="bg-white transition-colors hover:bg-[#F8F9FA]">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="h-10 w-10 shrink-0 rounded-md bg-[#F4F4F5] object-cover"
                      />
                      <div>
                        <button
                          type="button"
                          onClick={() => onViewDetail(product)}
                          className="text-left text-xs font-semibold text-[#18181B] hover:underline"
                        >
                          {product.name}
                        </button>
                        <p className="mt-0.5 flex flex-wrap items-center gap-1 text-[11px] text-[#71717A]">
                          <span className="inline-flex items-center gap-0.5">
                            SPU: {product.spuCode || "-"}
                            {product.spuCode && (
                              <CopyButton value={product.spuCode} label="Salin SPU" />
                            )}
                          </span>
                          <span>• {product.images.length} foto</span>
                          {product.createdAt ? `• Dibuat ${formatDateShortId(product.createdAt)}` : ""}
                          {product.updatedAt ? `• Diubah ${formatDateShortId(product.updatedAt)}` : ""}
                        </p>
                      </div>
                    </div>
                  </td>
                  {FEATURES.categories && (
                    <td className="px-5 py-3.5 text-xs font-medium text-[#52525B]">
                      {product.category}
                    </td>
                  )}
                  <td className="px-5 py-3.5 text-xs font-semibold tabular-nums text-[#18181B]">
                    {formatRupiah(product.price)}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-[#333333]">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold">{product.stock} pcs</span>
                      <span className="rounded bg-[#F2F2F2] px-1.5 py-0.5 text-[10px] font-medium text-[#555555]">
                        {product.skus.length} SKU
                      </span>
                    </div>
                    {product.skus.length > 0 && (
                      <div className="mt-1.5 flex items-center gap-1">
                        {Array.from(new Set(product.skus.map((s) => s.color)))
                          .filter((c) => c && c !== "Standard")
                          .slice(0, 6)
                          .map((color) => {
                            const hex = resolveColorHex(color);
                            return (
                              <span
                                key={color}
                                title={color}
                                className={`h-3 w-3 rounded-full ${
                                  isLightSwatch(hex) ? "border border-[#D4D4D8]" : ""
                                }`}
                                style={{ backgroundColor: hex }}
                              />
                            );
                          })}
                      </div>
                    )}
                  </td>
                  <td className="px-5 py-3.5">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={product.isActive}
                      disabled={togglingProductId === product.id}
                      onClick={() => onToggleActive(product)}
                      title={
                        product.isActive
                          ? "Klik untuk nonaktifkan produk"
                          : "Klik untuk aktifkan produk"
                      }
                      className={`inline-flex min-w-[94px] touch-manipulation select-none items-center gap-2 rounded-full border py-1 pl-1.5 pr-2.5 text-[11px] font-semibold transition-colors disabled:cursor-wait disabled:opacity-60 ${
                        product.isActive
                          ? "border-emerald-200 bg-emerald-50/70 hover:border-emerald-400"
                          : "border-red-200 bg-red-50/70 hover:border-red-400"
                      }`}
                    >
                      <span
                        className={`inline-flex h-4 w-7 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 ${
                          product.isActive ? "bg-emerald-600" : "bg-red-500"
                        }`}
                      >
                        <span
                          className={`block h-3 w-3 rounded-full bg-white shadow-xs transition-transform duration-200 will-change-transform ${
                            product.isActive ? "translate-x-3" : "translate-x-0"
                          }`}
                        />
                      </span>
                      <span
                        className={`flex-1 text-left ${
                          product.isActive ? "text-emerald-700" : "text-red-700"
                        }`}
                      >
                        {togglingProductId === product.id
                          ? "..."
                          : product.isActive
                          ? "Aktif"
                          : "Nonaktif"}
                      </span>
                    </button>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onViewDetail(product)}
                        className="rounded-md p-2 text-[#71717A] transition-colors hover:bg-[#F4F4F5] hover:text-[#18181B]"
                        title="Lihat detail produk"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onEdit(product)}
                        className="rounded-md p-2 text-[#71717A] transition-colors hover:bg-[#F4F4F5] hover:text-[#18181B]"
                        title="Edit produk"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => onDelete(product)}
                        className="rounded-md p-2 text-[#71717A] transition-colors hover:bg-red-50 hover:text-red-600"
                        title="Hapus produk"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <PaginationBar
        currentPage={safePage}
        totalPages={totalPages}
        totalItems={filtered.length}
        itemLabel="produk"
        onPageChange={setPage}
      />
    </div>
  );
}
