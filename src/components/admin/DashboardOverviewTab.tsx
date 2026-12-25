"use client";

import {
  ArrowRight,
  Banknote,
  BarChart3,
  Box,
  Clock,
  PackageCheck,
  ReceiptText,
} from "lucide-react";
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
  "bg-[#ECF5F2] text-[#2F6F5E]",
  "bg-[#F1F3F5] text-[#3F3F46]",
  "bg-amber-50 text-amber-800",
  "bg-stone-100 text-stone-700",
  "bg-rose-50 text-rose-700",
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

  const safeProductsCount = Math.max(0, kpis.totalProducts - lowStockProducts.length);
  const stockHealthPct =
    kpis.totalProducts > 0
      ? Math.min(100, Math.round((safeProductsCount / kpis.totalProducts) * 100))
      : 100;

  return (
    <div className="space-y-5">
      {/* Period filter bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <DateRangeFilter value={dateRange} onChange={onDateRangeChange} />
        {loadingDateRange && (
          <span className="text-xs font-medium text-[#64748B]">Memuat data periode...</span>
        )}
      </div>

      {/* Top Row: Nujabes-style 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Total Omzet */}
        <div className="rounded-2xl border border-[#EAEDF2] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2.5 text-xs font-semibold text-[#0F172A]">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EAF3F0] text-[#1F5B4C]">
                <Banknote className="h-4 w-4" />
              </span>
              Total Omzet
            </span>
            <span className="rounded-full bg-[#EAF3F0] px-2.5 py-0.5 text-[10px] font-semibold text-[#1F5B4C]">
              Aktif
            </span>
          </div>
          <p className="mt-4 text-xl font-bold tracking-tight tabular-nums text-[#0F172A] sm:text-2xl">
            {formatRupiah(kpis.revenue)}
          </p>
          <p className="mt-1.5 text-[11px] text-[#64748B]">{periodLabel}</p>
        </div>

        {/* Menunggu Bayar */}
        <button
          type="button"
          onClick={() => onGoToOrders("PENDING_PAYMENT")}
          className="group rounded-2xl border border-[#EAEDF2] bg-white p-5 text-left shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors hover:border-[#CBD5E1]"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2.5 text-xs font-semibold text-[#0F172A]">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <Clock className="h-4 w-4" />
              </span>
              Menunggu Bayar
            </span>
            <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-semibold text-amber-700">
              Verifikasi
            </span>
          </div>
          <p className="mt-4 text-2xl font-bold tracking-tight tabular-nums text-[#0F172A]">
            {kpis.newOrders.toLocaleString("id-ID")}
          </p>
          <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#64748B] group-hover:text-[#18181B]">
            <span>Cek bukti bayar</span>
            <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
          </p>
        </button>

        {/* Perlu Dikirim */}
        <button
          type="button"
          onClick={() => onGoToOrders("PROCESSING")}
          className="group rounded-2xl border border-[#EAEDF2] bg-white p-5 text-left shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors hover:border-[#CBD5E1]"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2.5 text-xs font-semibold text-[#0F172A]">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EAF3F0] text-[#1F5B4C]">
                <PackageCheck className="h-4 w-4" />
              </span>
              Perlu Dikirim
            </span>
            <span className="rounded-full bg-[#EAF3F0] px-2.5 py-0.5 text-[10px] font-semibold text-[#1F5B4C]">
              Siap Kirim
            </span>
          </div>
          <p className="mt-4 text-2xl font-bold tracking-tight tabular-nums text-[#0F172A]">
            {kpis.toShip.toLocaleString("id-ID")}
          </p>
          <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#64748B] group-hover:text-[#18181B]">
            <span>Input nomor resi</span>
            <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
          </p>
        </button>

        {/* Total Produk */}
        <button
          type="button"
          onClick={() => onGoToProducts("ALL")}
          className="group rounded-2xl border border-[#EAEDF2] bg-white p-5 text-left shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors hover:border-[#CBD5E1]"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2.5 text-xs font-semibold text-[#0F172A]">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F1F5F9] text-[#334155]">
                <Box className="h-4 w-4" />
              </span>
              Total Produk
            </span>
            <span className="rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-[10px] font-semibold text-[#475569]">
              Katalog
            </span>
          </div>
          <p className="mt-4 text-2xl font-bold tracking-tight tabular-nums text-[#0F172A]">
            {kpis.totalProducts.toLocaleString("id-ID")}
          </p>
          <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#64748B] group-hover:text-[#18181B]">
            <span>Lihat semua produk</span>
            <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
          </p>
        </button>
      </div>

      {/* Bottom Row: Latest Orders Table + Stock Health & Low Stock Card */}
      <div className="grid gap-5 xl:grid-cols-12">
        <div className="overflow-hidden rounded-2xl border border-[#EAEDF2] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] xl:col-span-8">
          <div className="flex items-center justify-between border-b border-[#F1F5F9] px-5 py-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EAF3F0] text-[#1F5B4C]">
                <ReceiptText className="h-4 w-4" />
              </span>
              <h2 className="text-sm font-semibold text-[#18181B]">Pesanan Terbaru</h2>
            </div>
            <button
              type="button"
              onClick={() => onGoToOrders("ALL")}
              className="group inline-flex items-center gap-1 rounded-full border border-[#E6E8EC] bg-white px-3 py-1.5 text-xs font-medium text-[#52525B] transition-colors hover:border-[#D1D5DB] hover:text-[#18181B]"
            >
              <span>Lihat Semua</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>

          {orders.length === 0 ? (
            <p className="px-5 py-12 text-center text-xs text-[#64748B]">
              Belum ada pesanan masuk pada periode ini.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#F1F5F9] bg-[#F8FAFC] text-[11px] font-medium text-[#64748B]">
                  <tr>
                    <th className="px-5 py-3">Pesanan</th>
                    <th className="px-4 py-3">Pelanggan</th>
                    <th className="hidden px-4 py-3 sm:table-cell">Tanggal</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {orders.slice(0, 5).map((order, idx) => {
                    const firstItem = order.items[0];
                    const extraCount = Math.max(0, order.items.length - 1);
                    const avatarTone = AVATAR_TONES[idx % AVATAR_TONES.length];
                    return (
                      <tr
                        key={order.id}
                        onClick={() => onGoToOrders("ALL", order)}
                        className="cursor-pointer bg-white transition-colors hover:bg-[#F8FAFC]"
                      >
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            {firstItem?.productImage ? (
                              <img
                                src={firstItem.productImage}
                                alt={firstItem.productName}
                                className="h-9 w-9 shrink-0 rounded-lg bg-[#F1F5F9] object-cover"
                              />
                            ) : (
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F1F5F9] text-[#64748B]">
                                <Box className="h-4 w-4" />
                              </span>
                            )}
                            <div className="min-w-0">
                              <p className="max-w-[180px] truncate font-semibold text-[#0F172A]">
                                {firstItem?.productName || order.orderCode}
                                {extraCount > 0 ? ` (+${extraCount})` : ""}
                              </p>
                              <p className="text-[11px] text-[#64748B]">#{order.orderCode}</p>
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
                              <p className="max-w-[130px] truncate font-medium text-[#0F172A]">
                                {order.customerName}
                              </p>
                              <p className="text-[11px] text-[#64748B]">{order.customerWhatsapp}</p>
                            </div>
                          </div>
                        </td>
                        <td className="hidden whitespace-nowrap px-4 py-3.5 text-[#475569] sm:table-cell">
                          {formatDateTimeId(order.createdAt)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5">
                          <OrderStatusBadge status={order.status} />
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5 text-right font-semibold tabular-nums text-[#0F172A]">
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

        {/* Low Stock Alert Card with Cobalt Progress Bar */}
        <div className="overflow-hidden rounded-2xl border border-[#EAEDF2] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] xl:col-span-4">
          <div className="flex items-center justify-between border-b border-[#F1F5F9] px-5 py-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EAF3F0] text-[#1F5B4C]">
                <BarChart3 className="h-4 w-4" />
              </span>
              <h2 className="text-sm font-semibold text-[#18181B]">Stok Menipis</h2>
            </div>
            <button
              type="button"
              onClick={() => onGoToProducts("LOW")}
              className="group inline-flex items-center gap-1 text-xs font-medium text-[#64748B] transition-colors hover:text-[#1F5B4C]"
            >
              <span>Kelola Stok</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>

          {/* Mini Stock Health Bar (Deep Pine Sage Accent) */}
          <div className="border-b border-[#F1F5F9] px-5 py-3.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#64748B]">Kesehatan Stok Katalog</span>
              <span className="font-bold tabular-nums text-[#18181B]">{stockHealthPct}%</span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#EAF3F0]">
              <div
                className="h-full rounded-full bg-[#1F5B4C] transition-all duration-300"
                style={{ width: `${stockHealthPct}%` }}
              />
            </div>
          </div>

          <div className="divide-y divide-[#F1F5F9]">
            {lowStockProducts.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onEditProduct(p)}
                className="flex w-full items-center justify-between gap-3 bg-white px-5 py-3 text-left transition-colors hover:bg-[#F8FAFC]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <img
                    src={p.imageUrl}
                    alt={p.name}
                    className="h-9 w-9 shrink-0 rounded-lg bg-[#F1F5F9] object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#0F172A]">{p.name}</p>
                    <p className="text-[11px] text-[#64748B]">
                      {FEATURES.categories ? p.category : p.spuCode || "Produk"} • {p.skus.length}{" "}
                      SKU
                    </p>
                  </div>
                </div>
                <StockBadge stock={p.stock} />
              </button>
            ))}
            {lowStockProducts.length === 0 && (
              <p className="px-5 py-10 text-center text-xs text-[#64748B]">
                Semua stok produk dalam kondisi aman.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
