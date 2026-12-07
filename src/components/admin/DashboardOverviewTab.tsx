"use client";

import { ArrowRight, Banknote, Box, Clock, PackageCheck } from "lucide-react";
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

const AVATAR_TONES = [
  "bg-emerald-100 text-emerald-700",
  "bg-sky-100 text-sky-700",
  "bg-amber-100 text-amber-800",
  "bg-rose-100 text-rose-700",
  "bg-violet-100 text-violet-700",
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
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
    <div className="space-y-5">
      {/* Period filter bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <DateRangeFilter value={dateRange} onChange={onDateRangeChange} />
        {loadingDateRange && (
          <span className="text-xs font-medium text-[#71717A]">Memuat data periode...</span>
        )}
      </div>

      {/* 4 Vendora-style KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-[#EFEFF1] bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-medium text-[#52525B]">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F4F4F5] text-[#18181B]">
                <Banknote className="h-3.5 w-3.5" />
              </span>
              Total Omzet
            </span>
            <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
              Aktif
            </span>
          </div>
          <p className="mt-3.5 text-xl font-bold tracking-tight tabular-nums text-[#18181B] sm:text-2xl">
            {formatRupiah(kpis.revenue)}
          </p>
          <p className="mt-1.5 text-[11px] text-[#71717A]">{periodLabel}</p>
        </div>

        <button
          type="button"
          onClick={() => onGoToOrders("PENDING_PAYMENT")}
          className="group rounded-xl border border-[#EFEFF1] bg-white p-5 text-left transition hover:border-[#D4D4D8] hover:bg-[#FCFCFD]"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-medium text-[#52525B]">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                <Clock className="h-3.5 w-3.5" />
              </span>
              Menunggu Bayar
            </span>
            <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
              Verifikasi
            </span>
          </div>
          <p className="mt-3.5 text-2xl font-bold tracking-tight tabular-nums text-[#18181B]">
            {kpis.newOrders.toLocaleString("id-ID")}
          </p>
          <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#71717A] group-hover:text-[#18181B]">
            <span>Cek bukti bayar</span>
            <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
          </p>
        </button>

        <button
          type="button"
          onClick={() => onGoToOrders("PROCESSING")}
          className="group rounded-xl border border-[#EFEFF1] bg-white p-5 text-left transition hover:border-[#D4D4D8] hover:bg-[#FCFCFD]"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-medium text-[#52525B]">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-50 text-sky-700">
                <PackageCheck className="h-3.5 w-3.5" />
              </span>
              Perlu Dikirim
            </span>
            <span className="rounded-md bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700">
              Siap Kirim
            </span>
          </div>
          <p className="mt-3.5 text-2xl font-bold tracking-tight tabular-nums text-[#18181B]">
            {kpis.toShip.toLocaleString("id-ID")}
          </p>
          <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#71717A] group-hover:text-[#18181B]">
            <span>Input nomor resi</span>
            <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
          </p>
        </button>

        <button
          type="button"
          onClick={() => onGoToProducts("ALL")}
          className="group rounded-xl border border-[#EFEFF1] bg-white p-5 text-left transition hover:border-[#D4D4D8] hover:bg-[#FCFCFD]"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-medium text-[#52525B]">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F4F4F5] text-[#18181B]">
                <Box className="h-3.5 w-3.5" />
              </span>
              Total Produk
            </span>
            <span className="rounded-md bg-[#F4F4F5] px-2 py-0.5 text-[10px] font-semibold text-[#52525B]">
              Katalog
            </span>
          </div>
          <p className="mt-3.5 text-2xl font-bold tracking-tight tabular-nums text-[#18181B]">
            {kpis.totalProducts.toLocaleString("id-ID")}
          </p>
          <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#71717A] group-hover:text-[#18181B]">
            <span>Lihat semua produk</span>
            <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
          </p>
        </button>
      </div>

      {/* Latest Orders Table (Vendora-inspired) + Low Stock Card */}
      <div className="grid gap-5 xl:grid-cols-12">
        <div className="overflow-hidden rounded-xl border border-[#EFEFF1] bg-white xl:col-span-8">
          <div className="flex items-center justify-between border-b border-[#EFEFF1] px-5 py-4">
            <h2 className="text-sm font-semibold text-[#18181B]">Pesanan Terbaru</h2>
            <button
              type="button"
              onClick={() => onGoToOrders("ALL")}
              className="group inline-flex items-center gap-1 text-xs font-medium text-[#71717A] transition hover:text-[#18181B]"
            >
              <span>Lihat Semua</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>

          {orders.length === 0 ? (
            <p className="px-5 py-10 text-center text-xs text-[#71717A]">
              Belum ada pesanan masuk pada periode ini.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#EFEFF1] bg-[#F8F9FA] text-[11px] font-medium text-[#71717A]">
                  <tr>
                    <th className="px-5 py-3">Pesanan</th>
                    <th className="px-4 py-3">Pelanggan</th>
                    <th className="hidden px-4 py-3 sm:table-cell">Tanggal</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F4F4F5]">
                  {orders.slice(0, 5).map((order, idx) => {
                    const firstItem = order.items[0];
                    const extraCount = Math.max(0, order.items.length - 1);
                    const avatarTone = AVATAR_TONES[idx % AVATAR_TONES.length];
                    return (
                      <tr
                        key={order.id}
                        onClick={() => onGoToOrders("ALL", order)}
                        className="cursor-pointer bg-white transition-colors hover:bg-[#F8F9FA]"
                      >
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            {firstItem?.productImage ? (
                              <img
                                src={firstItem.productImage}
                                alt={firstItem.productName}
                                className="h-9 w-9 shrink-0 rounded-md bg-[#F4F4F5] object-cover"
                              />
                            ) : (
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#F4F4F5] text-[#71717A]">
                                <Box className="h-4 w-4" />
                              </span>
                            )}
                            <div className="min-w-0">
                              <p className="max-w-[180px] truncate font-semibold text-[#18181B]">
                                {firstItem?.productName || order.orderCode}
                                {extraCount > 0 ? ` (+${extraCount})` : ""}
                              </p>
                              <p className="text-[11px] text-[#71717A]">#{order.orderCode}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${avatarTone}`}
                            >
                              {getInitials(order.customerName)}
                            </span>
                            <div className="min-w-0">
                              <p className="max-w-[130px] truncate font-medium text-[#18181B]">
                                {order.customerName}
                              </p>
                              <p className="text-[11px] text-[#71717A]">{order.customerWhatsapp}</p>
                            </div>
                          </div>
                        </td>
                        <td className="hidden whitespace-nowrap px-4 py-3.5 text-[#52525B] sm:table-cell">
                          {formatDateTimeId(order.createdAt)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5">
                          <OrderStatusBadge status={order.status} />
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5 text-right font-semibold tabular-nums text-[#18181B]">
                          {formatRupiah(order.totalAmount)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Low Stock Alert Card */}
        <div className="overflow-hidden rounded-xl border border-[#EFEFF1] bg-white xl:col-span-4">
          <div className="flex items-center justify-between border-b border-[#EFEFF1] px-5 py-4">
            <h2 className="text-sm font-semibold text-[#18181B]">Stok Menipis</h2>
            <button
              type="button"
              onClick={() => onGoToProducts("LOW")}
              className="group inline-flex items-center gap-1 text-xs font-medium text-[#71717A] transition hover:text-[#18181B]"
            >
              <span>Kelola Stok</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>
          <div className="divide-y divide-[#F4F4F5]">
            {lowStockProducts.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onEditProduct(p)}
                className="flex w-full items-center justify-between gap-3 bg-white px-5 py-3 text-left transition-colors hover:bg-[#F8F9FA]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <img
                    src={p.imageUrl}
                    alt={p.name}
                    className="h-9 w-9 shrink-0 rounded-md bg-[#F4F4F5] object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#18181B]">{p.name}</p>
                    <p className="text-[11px] text-[#71717A]">
                      {FEATURES.categories ? p.category : p.spuCode || "Produk"} • {p.skus.length}{" "}
                      SKU
                    </p>
                  </div>
                </div>
                <StockBadge stock={p.stock} />
              </button>
            ))}
            {lowStockProducts.length === 0 && (
              <p className="px-5 py-10 text-center text-xs text-[#71717A]">
                Semua stok produk dalam kondisi aman.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
