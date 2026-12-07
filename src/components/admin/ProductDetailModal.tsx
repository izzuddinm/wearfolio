"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Copy, ExternalLink, Pencil, X } from "lucide-react";
import { formatDateTimeId, formatRupiah } from "@/lib/format";
import { FEATURES } from "@/lib/features";
import { CopyButton } from "@/components/ui/CopyButton";
import { isLightSwatch, resolveColorHex } from "@/lib/color-swatch";
import type { AdminProduct } from "./types";

interface ProductDetailModalProps {
  product: AdminProduct;
  onClose: () => void;
  onEdit: (product: AdminProduct) => void;
}

export function ProductDetailModal({ product, onClose, onEdit }: ProductDetailModalProps) {
  const [copiedLink, setCopiedLink] = useState(false);
  const publicPath = `/products/${product.slug}`;

  // Lock background page scroll while modal is open for smooth 60fps scrolling
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const handleCopyLink = () => {
    const fullUrl =
      typeof window !== "undefined" ? `${window.location.origin}${publicPath}` : publicPath;
    navigator.clipboard.writeText(fullUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1800);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4"
    >
      <div className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto overscroll-contain rounded-t-2xl bg-white p-5 shadow-2xl sm:rounded-lg sm:p-6">
        <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-3">
          <div>
            <h2 className="text-base font-bold text-[#111111]">Detail Produk (Hanya Baca)</h2>
            <p className="text-[11px] text-[#666666]">
              Seluruh informasi di bawah ini bersifat read-only.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail produk"
            className="rounded-md p-1.5 text-[#666666] hover:bg-[#F7F7F7]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-5">
          {/* Public Product Link & Status */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E5E5E5] bg-[#FAFAFA] p-3.5">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold text-[#666666]">Tautan Halaman Produk</p>
              <p className="mt-0.5 truncate text-xs font-medium text-[#111111]">{publicPath}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E5E5] bg-white px-3 py-1.5 text-xs font-semibold text-[#111111] hover:border-[#111111]"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" /> Disalin
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" /> Salin Link
                  </>
                )}
              </button>
              <Link
                href={publicPath}
                target="_blank"
                className="inline-flex items-center gap-1.5 rounded-md bg-[#111111] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2A2A2A]"
              >
                Lihat di Toko <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Core Info (Disabled / Read-only fields) */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <div className="mb-1 flex items-center justify-between gap-1">
                <label className="block text-xs font-semibold text-[#555555]">Kode SPU</label>
                {product.spuCode && <CopyButton value={product.spuCode} label="Salin SPU" />}
              </div>
              <input
                type="text"
                disabled
                value={product.spuCode || "-"}
                className="w-full cursor-not-allowed rounded-md border border-[#E5E5E5] bg-[#F7F7F7] px-3 py-2 text-sm font-medium text-[#333333]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#555555]">Nama Produk</label>
              <input
                type="text"
                disabled
                value={product.name}
                className="w-full cursor-not-allowed rounded-md border border-[#E5E5E5] bg-[#F7F7F7] px-3 py-2 text-sm font-medium text-[#333333]"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {FEATURES.categories && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#555555]">Kategori</label>
                <input
                  type="text"
                  disabled
                  value={product.category}
                  className="w-full cursor-not-allowed rounded-md border border-[#E5E5E5] bg-[#F7F7F7] px-3 py-2 text-sm text-[#333333]"
                />
              </div>
            )}
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#555555]">Status</label>
              <input
                type="text"
                disabled
                value={product.isActive ? "Aktif (Tampil di Toko Publik)" : "Nonaktif (Disembunyikan)"}
                className="w-full cursor-not-allowed rounded-md border border-[#E5E5E5] bg-[#F7F7F7] px-3 py-2 text-sm text-[#333333]"
              />
            </div>
          </div>

          {/* Timestamps */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#555555]">Dibuat Pada</label>
              <input
                type="text"
                disabled
                value={formatDateTimeId(product.createdAt)}
                className="w-full cursor-not-allowed rounded-md border border-[#E5E5E5] bg-[#F7F7F7] px-3 py-2 text-xs text-[#555555]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#555555]">
                Terakhir Diubah
              </label>
              <input
                type="text"
                disabled
                value={formatDateTimeId(product.updatedAt)}
                className="w-full cursor-not-allowed rounded-md border border-[#E5E5E5] bg-[#F7F7F7] px-3 py-2 text-xs text-[#555555]"
              />
            </div>
          </div>

          {/* Gallery Preview */}
          <div>
            <p className="mb-2 text-xs font-semibold text-[#555555]">
              Galeri Foto ({product.images.length} foto)
            </p>
            <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-5">
              {product.images.map((url, idx) => (
                <a
                  key={`${url}-${idx}`}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="relative aspect-square overflow-hidden rounded-md border border-[#E5E5E5] bg-[#F7F7F7]"
                >
                  <img
                    src={url}
                    alt={`${product.name} ${idx + 1}`}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                  {idx === 0 && (
                    <span className="absolute left-1 top-1 rounded bg-[#111111] px-1.5 py-0.5 text-[9px] font-semibold text-white">
                      Utama
                    </span>
                  )}
                </a>
              ))}
            </div>
          </div>

          {/* Read-only SKU Table */}
          <div>
            <p className="mb-2 text-xs font-semibold text-[#555555]">
              Varian SKU ({product.skus.length} varian • Total Stok: {product.stock} pcs)
            </p>
            <div className="overflow-x-auto rounded-md border border-[#E5E5E5]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E5E5E5] bg-[#FAFAFA] text-[10px] font-semibold uppercase tracking-wider text-[#666666]">
                  <tr>
                    <th className="px-3 py-2">Kode SKU</th>
                    <th className="px-3 py-2">Warna</th>
                    <th className="px-3 py-2">Ukuran</th>
                    <th className="px-3 py-2 text-right">Harga</th>
                    <th className="px-3 py-2 text-right">Stok</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F0F0]">
                  {product.skus.map((sku) => (
                    <tr key={sku.id || sku.skuCode}>
                      <td className="px-3 py-2 font-semibold text-[#111111]">
                        <span className="inline-flex items-center gap-1">
                          {sku.skuCode}
                          <CopyButton value={sku.skuCode} label="Salin SKU" />
                        </span>
                      </td>
                      <td className="px-3 py-2 text-[#555555]">
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className={`h-3 w-3 shrink-0 rounded-full ${
                              isLightSwatch(resolveColorHex(sku.color))
                                ? "border border-[#D4D2CC]"
                                : ""
                            }`}
                            style={{ backgroundColor: resolveColorHex(sku.color) }}
                          />
                          <span>{sku.color}</span>
                        </span>
                      </td>
                      <td className="px-3 py-2 text-[#555555]">{sku.size}</td>
                      <td className="px-3 py-2 text-right font-semibold text-[#111111]">
                        {formatRupiah(sku.price)}
                      </td>
                      <td className="px-3 py-2 text-right font-semibold text-[#111111]">
                        {sku.stock} pcs
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Read-only Description (auto-height, zero inner scrollbox) */}
          <div>
            <p className="mb-1 text-xs font-semibold text-[#555555]">Deskripsi Produk</p>
            <div className="min-h-[72px] whitespace-pre-line rounded-md border border-[#E4E4E7] bg-[#FAFAFA] px-3.5 py-2.5 text-sm leading-relaxed text-[#3F3F46]">
              {product.description || "-"}
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-[#F0F0F0] pt-4">
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(product);
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E5E5] px-4 py-2 text-xs font-semibold text-[#111111] hover:border-[#111111]"
            >
              <Pencil className="h-3.5 w-3.5" /> Edit Produk
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md bg-[#111111] px-5 py-2 text-xs font-semibold text-white hover:bg-[#2A2A2A]"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
