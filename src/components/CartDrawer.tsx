"use client";

import Link from "next/link";
import { ArrowRight, ShoppingBag, Trash2, X } from "lucide-react";
import { useCart } from "./CartProvider";
import { formatRupiah } from "@/lib/format";
import { QuantityStepper } from "./ui/QuantityStepper";

export function CartDrawer() {
  const { items, isOpen, setIsOpen, updateQuantity, removeItem, totalPrice } = useCart();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/35"
        onClick={() => setIsOpen(false)}
      />
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[#EFEFF1] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#EFEFF1] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-4 w-4 text-[#18181B]" />
            <h2 className="text-sm font-semibold text-[#18181B]">Keranjang Belanja</h2>
            {items.length > 0 && (
              <span className="rounded-md bg-[#F4F4F5] px-2 py-0.5 text-[11px] font-medium tabular-nums text-[#52525B]">
                {items.reduce((acc, i) => acc + i.quantity, 0)}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="rounded-lg p-1.5 text-[#71717A] transition-colors hover:bg-[#F4F4F5] hover:text-[#18181B]"
            aria-label="Tutup keranjang"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-6 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="mb-3 rounded-xl bg-[#F8F9FA] p-4 text-[#A1A1AA]">
                <ShoppingBag className="h-6 w-6" />
              </div>
              <p className="text-sm font-semibold text-[#18181B]">Keranjang masih kosong</p>
              <p className="mt-1 text-xs text-[#71717A]">
                Pilih produk di katalog untuk mulai belanja.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#F4F4F5]">
              {items.map((item) => (
                <li key={`${item.productId}-${item.skuId || item.size}`} className="flex gap-4 py-4">
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="h-20 w-16 shrink-0 rounded-md bg-[#F4F4F5] object-cover"
                  />
                  <div className="flex flex-1 flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/products/${item.slug}`}
                          onClick={() => setIsOpen(false)}
                          className="line-clamp-1 text-[13px] font-semibold text-[#18181B] hover:underline"
                        >
                          {item.name}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeItem(item.productId, item.size)}
                          className="rounded p-1 text-[#A1A1AA] transition-colors hover:bg-red-50 hover:text-red-600"
                          aria-label="Hapus item"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <p className="mt-0.5 text-xs text-[#71717A]">
                        {item.color && item.color !== "Standard" ? `${item.color} • ` : ""}
                        Ukuran {item.size}
                      </p>
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-[13px] font-semibold tabular-nums text-[#18181B]">
                        {formatRupiah(item.price * item.quantity)}
                      </span>
                      <QuantityStepper
                        value={item.quantity}
                        min={1}
                        max={Math.max(1, item.maxStock)}
                        size="sm"
                        ariaLabel={`jumlah ${item.name}`}
                        onChange={(nextQty) =>
                          updateQuantity(item.productId, item.size, nextQty)
                        }
                      />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-[#EFEFF1] bg-[#FAFAFB] px-6 py-4">
            <div className="mb-3.5 flex items-center justify-between">
              <span className="text-xs font-medium text-[#71717A]">Subtotal</span>
              <span className="text-base font-bold tabular-nums text-[#18181B]">
                {formatRupiah(totalPrice)}
              </span>
            </div>
            <Link
              href="/checkout"
              onClick={() => setIsOpen(false)}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#18181B] py-3 text-xs font-semibold text-white transition-colors hover:bg-[#27272A]"
            >
              Lanjut ke Checkout
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
