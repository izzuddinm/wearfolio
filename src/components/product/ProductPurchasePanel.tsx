"use client";

import { Check, ShieldCheck, ShoppingBag, Truck } from "lucide-react";
import { QuantityStepper } from "@/components/ui/QuantityStepper";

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
        <div className="mt-2">
          <QuantityStepper
            value={quantity}
            min={1}
            max={Math.max(1, maxStock)}
            disabled={outOfStock}
            ariaLabel="jumlah produk"
            onChange={onQuantityChange}
          />
        </div>
      </div>

      <div className="flex flex-col gap-2.5 sm:flex-row">
        <button
          type="button"
          disabled={outOfStock}
          onClick={() => onAddToCart(false)}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-[#D4D4D8] bg-white px-5 py-2.5 text-sm font-semibold text-[#18181B] transition-colors hover:border-[#A1A1AA] hover:bg-[#F8F9FA] disabled:cursor-not-allowed disabled:opacity-40"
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
          className="inline-flex flex-1 items-center justify-center rounded-lg bg-[#18181B] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#27272A] disabled:cursor-not-allowed disabled:bg-neutral-300"
        >
          Beli Sekarang
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 border-t border-[#EFEFF1] pt-4 text-xs text-[#71717A]">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#52525B]" />
          <span>Bayar QRIS atau Transfer Bank</span>
        </div>
        <div className="flex items-center gap-2">
          <Truck className="h-4 w-4 shrink-0 text-[#52525B]" />
          <span>Status pesanan bisa dipantau</span>
        </div>
      </div>
    </div>
  );
}
