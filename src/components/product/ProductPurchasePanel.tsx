"use client";

import { Check, Minus, Plus, ShieldCheck, ShoppingBag, Truck } from "lucide-react";

interface ProductPurchasePanelProps {
  quantity: number;
  maxStock: number;
  outOfStock: boolean;
  addedFeedback: boolean;
  onQuantityChange: (nextQty: number) => void;
  onAddToCart: (redirectCheckout: boolean) => void;
}

export function ProductPurchasePanel({
  quantity,
  maxStock,
  outOfStock,
  addedFeedback,
  onQuantityChange,
  onAddToCart,
}: ProductPurchasePanelProps) {
  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs font-semibold text-[#111111]">Jumlah</p>
        <div className="mt-2 inline-flex items-center rounded-md border border-[#E5E5E5]">
          <button
            type="button"
            onClick={() => onQuantityChange(Math.max(1, quantity - 1))}
            className="p-2 text-[#111111] hover:bg-[#F7F7F7]"
            aria-label="Kurangi"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <span className="w-11 text-center text-sm font-semibold">{quantity}</span>
          <button
            type="button"
            onClick={() => onQuantityChange(Math.min(Math.max(1, maxStock), quantity + 1))}
            className="p-2 text-[#111111] hover:bg-[#F7F7F7]"
            aria-label="Tambah"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-2.5 sm:flex-row">
        <button
          type="button"
          disabled={outOfStock}
          onClick={() => onAddToCart(false)}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-md border border-[#111111] bg-white px-5 py-2.5 text-sm font-semibold text-[#111111] transition hover:bg-[#F7F7F7] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {addedFeedback ? (
            <>
              <Check className="h-4 w-4 text-emerald-600" /> Ditambahkan
            </>
          ) : (
            <>
              <ShoppingBag className="h-4 w-4" /> Tambah ke Keranjang
            </>
          )}
        </button>

        <button
          type="button"
          disabled={outOfStock}
          onClick={() => onAddToCart(true)}
          className="inline-flex flex-1 items-center justify-center rounded-md bg-[#111111] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2A2A2A] disabled:cursor-not-allowed disabled:bg-neutral-300"
        >
          Beli Sekarang
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 border-t border-[#E5E5E5] pt-4 text-xs text-[#666666]">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#111111]" />
          <span>Bayar QRIS atau Transfer Bank</span>
        </div>
        <div className="flex items-center gap-2">
          <Truck className="h-4 w-4 shrink-0 text-[#111111]" />
          <span>Status pesanan bisa dipantau</span>
        </div>
      </div>
    </div>
  );
}
