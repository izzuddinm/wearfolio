"use client";

import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useCart } from "./CartProvider";
import { formatRupiah } from "@/lib/format";

export function CartDrawer() {
  const { items, isOpen, setIsOpen, updateQuantity, removeItem, totalPrice } = useCart();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
        onClick={() => setIsOpen(false)}
      />
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[#E5E5E5] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E5E5E5] px-6 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-4 w-4 text-[#111111]" />
            <h2 className="text-base font-semibold text-[#111111]">Keranjang Belanja</h2>
          </div>
          <button
            onClick={() => setIsOpen(false)}
            className="rounded-md p-1.5 text-[#666666] hover:bg-[#F7F7F7] hover:text-[#111111]"
            aria-label="Tutup keranjang"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="mb-3 rounded-full bg-[#F7F7F7] p-4 text-[#888888]">
                <ShoppingBag className="h-6 w-6" />
              </div>
              <p className="text-sm font-semibold text-[#111111]">Keranjang masih kosong</p>
              <p className="mt-1 text-xs text-[#666666]">
                Pilih produk di katalog untuk mulai belanja.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#F0F0F0]">
              {items.map((item) => (
                <li key={`${item.productId}-${item.size}`} className="flex gap-4 py-4">
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="h-20 w-20 shrink-0 rounded-md border border-[#E5E5E5] bg-[#F7F7F7] object-cover"
                  />
                  <div className="flex flex-1 flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/products/${item.slug}`}
                          onClick={() => setIsOpen(false)}
                          className="line-clamp-1 text-sm font-semibold text-[#111111] hover:underline"
                        >
                          {item.name}
                        </Link>
                        <button
                          onClick={() => removeItem(item.productId, item.size)}
                          className="text-[#888888] hover:text-red-600"
                          aria-label="Hapus item"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="mt-0.5 text-xs text-[#666666]">Ukuran: {item.size}</p>
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-sm font-semibold text-[#111111]">
                        {formatRupiah(item.price * item.quantity)}
                      </span>
                      <div className="flex items-center rounded-md border border-[#E5E5E5]">
                        <button
                          onClick={() =>
                            updateQuantity(item.productId, item.size, item.quantity - 1)
                          }
                          className="p-1.5 text-[#111111] hover:bg-[#F7F7F7]"
                          aria-label="Kurangi jumlah"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-7 text-center text-xs font-medium">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() =>
                            updateQuantity(item.productId, item.size, item.quantity + 1)
                          }
                          className="p-1.5 text-[#111111] hover:bg-[#F7F7F7]"
                          aria-label="Tambah jumlah"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-[#E5E5E5] bg-[#F7F7F7] px-6 py-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm text-[#666666]">Subtotal</span>
              <span className="text-base font-bold text-[#111111]">
                {formatRupiah(totalPrice)}
              </span>
            </div>
            <Link
              href="/checkout"
              onClick={() => setIsOpen(false)}
              className="flex w-full items-center justify-center gap-2 rounded-md bg-[#111111] py-3 text-sm font-semibold text-white transition hover:bg-[#2A2A2A]"
            >
              Lanjut ke Checkout
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
