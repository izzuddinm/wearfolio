"use client";

import { ORDER_STATUS_META, type OrderStatus } from "@/lib/format";

export function OrderStatusBadge({ status }: { status: string }) {
  const meta =
    ORDER_STATUS_META[status as OrderStatus] ?? ORDER_STATUS_META.PENDING_PAYMENT;
  return (
    <span
      className={`rounded-md border px-2.5 py-0.5 text-[10px] font-semibold ${meta.badgeClass}`}
    >
      {meta.label}
    </span>
  );
}

export function StockBadge({ stock }: { stock: number }) {
  const tone =
    stock === 0
      ? "bg-red-50 text-red-700"
      : stock <= 10
      ? "bg-amber-50 text-amber-800"
      : "bg-emerald-50 text-emerald-700";

  return (
    <span className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold ${tone}`}>
      {stock === 0 ? "Habis" : stock <= 10 ? `Sisa ${stock}` : `${stock} pcs`}
    </span>
  );
}
