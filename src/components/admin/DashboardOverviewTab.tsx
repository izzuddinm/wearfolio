"use client";

import { ArrowRight } from "lucide-react";
import { formatDateTimeId, formatRupiah } from "@/lib/format";
import { FEATURES } from "@/lib/features";
import { OrderStatusBadge, StockBadge } from "@/components/ui/StatusBadge";
import {
  DateRangeFilter,
  getDateRangeLabel,
  type DateRangeValue,
} from "@/components/ui/DateRangeFilter";
import type { AdminKpis, AdminOrder, AdminProduct } from "./types";

interface DashboardOverviewTabProps {
  kpis: AdminKpis;
  orders: AdminOrder[];
  products: AdminProduct[];
  dateRange: DateRangeValue;
  loadingDateRange?: boolean;
  onDateRangeChange: (next: DateRangeValue) => void;
  onGoToProducts: (stockFilter?: "ALL" | "LOW") => void;
  onGoToOrders: (statusFilter?: string, order?: AdminOrder) => void;
  onEditProduct: (product: AdminProduct) => void;
}

export function DashboardOverviewTab({
  kpis,
  orders,
  products,
  dateRange,
  loadingDateRange = false,
  onDateRangeChange,
  onGoToProducts,
  onGoToOrders,
  onEditProduct,
}: DashboardOverviewTabProps) {
  const lowStockProducts = products.filter((p) => p.stock <= 10).slice(0, 5);
  const periodLabel = getDateRangeLabel(dateRange);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <DateRangeFilter value={dateRange} onChange={onDateRangeChange} />
        {loadingDateRange && (
          <span className="text-xs font-medium text-[#666666]">Memuat data periode...</span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => onGoToProducts("ALL")}
          className="group rounded-lg border border-[#E4E4E7] bg-white p-5 text-left transition hover:border-[#D4D4D8] hover:bg-[#FAFAFA]"
        >
          <p className="text-xs font-medium text-[#71717A]">Total Produk (SPU)</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-[#18181B]">
            {kpis.totalProducts}
          </p>
          <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#71717A] group-hover:text-[#18181B]">
            <span>Lihat semua produk</span>
            <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
          </p>
        </button>
        <button
          type="button"
          onClick={() => onGoToOrders("PENDING_PAYMENT")}
          className="group rounded-lg border border-[#E4E4E7] bg-white p-5 text-left transition hover:border-[#D4D4D8] hover:bg-[#FAFAFA]"
        >
          <p className="text-xs font-medium text-[#71717A]">Menunggu Bayar</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-[#18181B]">
            {kpis.newOrders}
          </p>
          <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#71717A] group-hover:text-[#18181B]">
            <span>Perlu verifikasi</span>
            <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
          </p>
        </button>
        <button
          type="button"
          onClick={() => onGoToOrders("PROCESSING")}
          className="group rounded-lg border border-[#E4E4E7] bg-white p-5 text-left transition hover:border-[#D4D4D8] hover:bg-[#FAFAFA]"
        >
          <p className="text-xs font-medium text-[#71717A]">Perlu Dikirim</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-[#18181B]">
            {kpis.toShip}
          </p>
          <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#71717A] group-hover:text-[#18181B]">
            <span>Input resi pengiriman</span>
            <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
          </p>
        </button>
        <div className="rounded-lg border border-[#E4E4E7] bg-white p-5">
          <p className="text-xs font-medium text-[#71717A]">Total Omzet</p>
          <p className="mt-2 text-xl font-semibold tabular-nums text-[#18181B] sm:text-2xl">
            {formatRupiah(kpis.revenue)}
          </p>
          <p className="mt-1.5 text-[11px] text-[#71717A]">Pesanan aktif ({periodLabel})</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="overflow-hidden rounded-lg border border-[#E5E5E5] bg-white">
          <div className="flex items-center justify-between border-b border-[#E5E5E5] px-5 py-4">
            <h2 className="text-sm font-bold text-[#111111]">Pesanan Terbaru</h2>
            <button
              type="button"
              onClick={() => onGoToOrders("ALL")}
              className="group inline-flex items-center gap-1 text-xs font-medium text-[#71717A] transition hover:text-[#18181B]"
            >
              <span>Lihat Semua</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>
          <div className="divide-y divide-[#F0F0F0]">
            {orders.slice(0, 5).map((order) => (
              <button
                key={order.id}
                type="button"
                onClick={() => onGoToOrders("ALL", order)}
                className="flex w-full items-center justify-between gap-3 px-5 py-3 text-left transition hover:bg-[#FAFAFA]"
              >
                <div>
                  <p className="text-xs font-bold text-[#111111]">{order.orderCode}</p>
                  <p className="text-[11px] text-[#666666]">
                    {order.customerName} • {formatDateTimeId(order.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="text-xs font-semibold text-[#111111]">
                    {formatRupiah(order.totalAmount)}
                  </span>
                  <OrderStatusBadge status={order.status} />
                </div>
              </button>
            ))}
            {orders.length === 0 && (
              <p className="px-5 py-8 text-center text-xs text-[#666666]">
                Belum ada pesanan masuk.
              </p>
            )}
          </div>
        </div>

        <div className="overflow-hidden rounded-lg border border-[#E5E5E5] bg-white">
          <div className="flex items-center justify-between border-b border-[#E5E5E5] px-5 py-4">
            <h2 className="text-sm font-bold text-[#111111]">Stok Menipis / Habis</h2>
            <button
              type="button"
              onClick={() => onGoToProducts("LOW")}
              className="group inline-flex items-center gap-1 text-xs font-medium text-[#71717A] transition hover:text-[#18181B]"
            >
              <span>Kelola Stok</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>
          <div className="divide-y divide-[#F0F0F0]">
            {lowStockProducts.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onEditProduct(p)}
                className="flex w-full items-center justify-between gap-3 px-5 py-3 text-left transition hover:bg-[#FAFAFA]"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[#111111]">{p.name}</p>
                  <p className="text-[11px] text-[#666666]">
                    {p.spuCode || (FEATURES.categories ? p.category : "Produk")} • {p.skus.length}{" "}
                    SKU
                  </p>
                </div>
                <StockBadge stock={p.stock} />
              </button>
            ))}
            {lowStockProducts.length === 0 && (
              <p className="px-5 py-8 text-center text-xs text-[#666666]">
                Belum ada produk dengan stok menipis.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
