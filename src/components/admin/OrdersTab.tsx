"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronRight, Loader2, Package, Search, ShoppingCart, X } from "lucide-react";
import { formatDateTimeId, formatRupiah } from "@/lib/format";
import { apiRequest, formatApiError } from "@/lib/api-client";
import { PaginationBar } from "@/components/ui/PaginationBar";
import { OrderStatusBadge } from "@/components/ui/StatusBadge";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { CopyButton } from "@/components/ui/CopyButton";
import {
  DateRangeFilter,
  DEFAULT_DATE_RANGE,
  resolveDateRangeBounds,
  type DateRangeValue,
} from "@/components/ui/DateRangeFilter";
import {
  getAllowedNextStatuses,
  isTerminalOrderStatus,
  SHIPPING_REQUIRED_STATUSES,
  validateOrderTransition,
} from "@/modules/orders/order-flow";
import type { OrderStatus } from "@/lib/format";
import type { AdminOrder, AdminProduct } from "./types";

const PAGE_SIZE = 10;

interface OrdersTabProps {
  prefetchedPage1: {
    items: AdminOrder[];
    totalCount: number;
    totalPages: number;
  } | null;
  initialTotalOrders: number;
  products: AdminProduct[];
  initialSelectedOrder: AdminOrder | null;
  statusFilter: string;
  onStatusFilterChange: (val: string) => void;
  onOrderUpdated: (order: AdminOrder) => void;
  onProductsChange: (updater: (prev: AdminProduct[]) => AdminProduct[]) => void;
  onJumpToProduct: (productId: string | null) => void;
  onToast: (msg: string, tone?: "success" | "error") => void;
}

export function OrdersTab({
  prefetchedPage1,
  initialTotalOrders,
  products,
  initialSelectedOrder,
  statusFilter,
  onStatusFilterChange,
  onOrderUpdated,
  onProductsChange,
  onJumpToProduct,
  onToast,
}: OrdersTabProps) {
  const isDefaultFilter = statusFilter === "ALL";
  const hasWarmCache = Boolean(prefetchedPage1 && isDefaultFilter);

  const [orders, setOrders] = useState<AdminOrder[]>(
    hasWarmCache ? prefetchedPage1!.items : []
  );
  const [totalCount, setTotalCount] = useState<number>(
    hasWarmCache ? prefetchedPage1!.totalCount : initialTotalOrders
  );
  const [totalPages, setTotalPages] = useState<number>(
    hasWarmCache
      ? prefetchedPage1!.totalPages
      : Math.max(1, Math.ceil(initialTotalOrders / PAGE_SIZE))
  );
  const [loadingList, setLoadingList] = useState(!hasWarmCache);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [stockFilter, setStockFilter] = useState<"ALL" | "DEDUCTED" | "PENDING">("ALL");
  const [dateRange, setDateRange] = useState<DateRangeValue>(DEFAULT_DATE_RANGE);
  const [page, setPage] = useState(1);

  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(
    initialSelectedOrder ?? prefetchedPage1?.items[0] ?? null
  );

  // Sync if user clicked a specific recent order from Beranda
  useEffect(() => {
    if (initialSelectedOrder) {
      setSelectedOrder(initialSelectedOrder);
    }
  }, [initialSelectedOrder]);

  // Debounce search input (250ms) so typing doesn't spam DB queries
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchOrdersPage = useCallback(async () => {
    // Use already-prefetched page 1 immediately without redundant round-trip
    if (
      prefetchedPage1 &&
      page === 1 &&
      !debouncedSearch &&
      statusFilter === "ALL" &&
      stockFilter === "ALL" &&
      dateRange.preset === "ALL"
    ) {
      setOrders(prefetchedPage1.items);
      setTotalCount(prefetchedPage1.totalCount);
      setTotalPages(prefetchedPage1.totalPages);
      setLoadingList(false);
      setSelectedOrder((curr) => curr ?? prefetchedPage1.items[0] ?? null);
      return;
    }

    setLoadingList(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(PAGE_SIZE),
      });
      if (debouncedSearch) params.set("q", debouncedSearch);
      if (statusFilter && statusFilter !== "ALL") params.set("status", statusFilter);
      if (stockFilter !== "ALL") params.set("stock", stockFilter);
      const { from, to } = resolveDateRangeBounds(dateRange);
      if (from) params.set("from", from);
      if (to) params.set("to", to);

      const res = await apiRequest<AdminOrder[]>(`/api/orders?${params.toString()}`);
      const list = Array.isArray(res.data) ? res.data : [];
      setOrders(list);
      setTotalCount(res.paging?.totalCount ?? list.length);
      setTotalPages(Math.max(1, res.paging?.totalPages ?? 1));
      setSelectedOrder((curr) => {
        if (list.length === 0) return null;
        if (curr) {
          const refreshed = list.find((o) => o.id === curr.id);
          if (refreshed) return refreshed;
        }
        return list[0] ?? null;
      });
    } catch (err) {
      onToast(formatApiError(err, "Gagal memuat daftar pesanan."), "error");
    } finally {
      setLoadingList(false);
    }
  }, [prefetchedPage1, page, debouncedSearch, statusFilter, stockFilter, dateRange, onToast]);

  useEffect(() => {
    fetchOrdersPage();
  }, [fetchOrdersPage]);

  const [orderStatus, setOrderStatus] = useState(selectedOrder?.status ?? "PENDING_PAYMENT");
  const [orderCourier, setOrderCourier] = useState(selectedOrder?.courier ?? "");
  const [orderResi, setOrderResi] = useState(selectedOrder?.trackingNumber ?? "");
  const [savingOrder, setSavingOrder] = useState(false);
  const [orderError, setOrderError] = useState("");
  const [pendingAction, setPendingAction] = useState<{
    status: string;
    courier: string;
    resi: string;
    title: string;
    description: string;
    confirmLabel: string;
    tone: "primary" | "danger" | "success";
  } | null>(null);

  useEffect(() => {
    setOrderStatus(selectedOrder?.status ?? "PENDING_PAYMENT");
    setOrderCourier(selectedOrder?.courier ?? "");
    setOrderResi(selectedOrder?.trackingNumber ?? "");
    setOrderError("");
  }, [selectedOrder?.id, selectedOrder?.status, selectedOrder?.courier, selectedOrder?.trackingNumber]);

  const isOrderFinal = selectedOrder ? isTerminalOrderStatus(selectedOrder.status) : false;
  const allowedNextStatuses = selectedOrder
    ? getAllowedNextStatuses(selectedOrder.status)
    : [];
  const shippingAllowed =
    !isOrderFinal && orderStatus !== "PENDING_PAYMENT" && orderStatus !== "CANCELLED";
  const shippingRequired = SHIPPING_REQUIRED_STATUSES.has(orderStatus as OrderStatus);

  const hasOrderChanges = Boolean(
    selectedOrder &&
      !isOrderFinal &&
      (orderStatus !== selectedOrder.status ||
        orderCourier.trim() !== (selectedOrder.courier ?? "").trim() ||
        orderResi.trim().toUpperCase() !== (selectedOrder.trackingNumber ?? "").trim().toUpperCase())
  );

  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

  // Lock background page scroll on mobile while order detail sheet is open
  useEffect(() => {
    if (!mobileDetailOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileDetailOpen]);

  const handleSelectOrder = (order: AdminOrder) => {
    setSelectedOrder(order);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setMobileDetailOpen(true);
    }
  };

  const submitOrderUpdate = async (
    targetStatus: string,
    targetCourier = orderCourier,
    targetResi = orderResi
  ) => {
    if (!selectedOrder) return;
    const cleanCourier =
      targetStatus === "PENDING_PAYMENT" || targetStatus === "CANCELLED"
        ? ""
        : targetCourier.trim();
    const cleanResi =
      targetStatus === "PENDING_PAYMENT" || targetStatus === "CANCELLED"
        ? ""
        : targetResi.trim().toUpperCase();

    const validationError = validateOrderTransition({
      currentStatus: selectedOrder.status,
      targetStatus,
      courier: cleanCourier,
      trackingNumber: cleanResi,
    });
    if (validationError) {
      setOrderError(validationError);
      return;
    }

    setSavingOrder(true);
    setOrderError("");

    try {
      const res = await apiRequest<{
        order: AdminOrder;
        updatedProducts?: AdminProduct[];
        products?: AdminProduct[];
      }>(`/api/orders/${selectedOrder.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status: targetStatus,
          courier: cleanCourier,
          trackingNumber: cleanResi,
        }),
      });

      if (res.data) {
        const updatedOrder = res.data.order;
        setOrders((prev) =>
          prev.map((o) => (o.id === selectedOrder.id ? updatedOrder : o))
        );
        setSelectedOrder(updatedOrder);
        onOrderUpdated(updatedOrder);
        setOrderStatus(updatedOrder.status);
        setOrderCourier(updatedOrder.courier ?? "");
        setOrderResi(updatedOrder.trackingNumber ?? "");
        const changed = res.data.updatedProducts;
        if (Array.isArray(changed) && changed.length > 0) {
          const changedMap = new Map(
            changed.map((p) => [
              p.id,
              {
                ...p,
                spuCode: p.spuCode || "",
                images: p.images?.length ? p.images : [p.imageUrl],
                skus: p.skus || [],
              },
            ])
          );
          onProductsChange((prev) => prev.map((p) => changedMap.get(p.id) ?? p));
        } else if (Array.isArray(res.data.products)) {
          onProductsChange(() =>
            res.data!.products!.map((p) => ({
              ...p,
              spuCode: p.spuCode || "",
              images: p.images?.length ? p.images : [p.imageUrl],
              skus: p.skus || [],
            }))
          );
        }
        onToast(`Pesanan ${selectedOrder.orderCode} diperbarui!`);
      }
    } catch (err) {
      setOrderError(formatApiError(err, "Gagal update pesanan."));
    } finally {
      setSavingOrder(false);
    }
  };

  const requestOrderUpdate = (
    targetStatus: string,
    targetCourier = orderCourier,
    targetResi = orderResi
  ) => {
    if (!selectedOrder) return;
    const cleanCourier =
      targetStatus === "PENDING_PAYMENT" || targetStatus === "CANCELLED"
        ? ""
        : targetCourier.trim();
    const cleanResi =
      targetStatus === "PENDING_PAYMENT" || targetStatus === "CANCELLED"
        ? ""
        : targetResi.trim().toUpperCase();

    const validationError = validateOrderTransition({
      currentStatus: selectedOrder.status,
      targetStatus,
      courier: cleanCourier,
      trackingNumber: cleanResi,
    });
    if (validationError) {
      setOrderError(validationError);
      return;
    }
    setOrderError("");

    if (targetStatus === "CANCELLED" && selectedOrder.status !== "CANCELLED") {
      setPendingAction({
        status: targetStatus,
        courier: cleanCourier,
        resi: cleanResi,
        title: "Batalkan Pesanan?",
        description: selectedOrder.stockDeducted
          ? `Pesanan ${selectedOrder.orderCode} akan dibatalkan secara permanen dan stok SKU yang sudah terpotong akan dikembalikan otomatis.`
          : `Pesanan ${selectedOrder.orderCode} akan dibatalkan secara permanen dan tidak dapat dibuka kembali.`,
        confirmLabel: "Ya, Batalkan",
        tone: "danger",
      });
      return;
    }

    if (targetStatus === "PROCESSING" && selectedOrder.status === "PENDING_PAYMENT") {
      setPendingAction({
        status: targetStatus,
        courier: cleanCourier,
        resi: cleanResi,
        title: "Konfirmasi Pembayaran?",
        description: `Pastikan bukti bayar sebesar ${formatRupiah(selectedOrder.totalAmount)} sudah masuk. Stok SKU akan langsung terpotong otomatis.`,
        confirmLabel: "Ya, Konfirmasi Bayar",
        tone: "success",
      });
      return;
    }

    if (targetStatus === "COMPLETED" && selectedOrder.status !== "COMPLETED") {
      setPendingAction({
        status: targetStatus,
        courier: cleanCourier,
        resi: cleanResi,
        title: "Selesaikan Pesanan?",
        description: `Pesanan ${selectedOrder.orderCode} akan ditandai Selesai (status final) dan tidak dapat diubah lagi.`,
        confirmLabel: "Ya, Selesaikan",
        tone: "success",
      });
      return;
    }

    submitOrderUpdate(targetStatus, cleanCourier, cleanResi);
  };

  return (
    <div className="grid items-start gap-5 lg:grid-cols-12">
      <div className="flex flex-col overflow-hidden rounded-xl border border-[#EFEFF1] bg-white lg:col-span-7 lg:h-[calc(100vh-132px)]">
        <div className="shrink-0 border-b border-[#EFEFF1] px-5 py-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[#18181B]">Daftar Pesanan Masuk</h2>
              <p className="text-xs text-[#71717A]">
                Pilih pesanan untuk verifikasi pembayaran &amp; input resi.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-md bg-[#F4F4F5] px-2.5 py-1 text-[11px] font-medium text-[#52525B]">
              {loadingList && <Loader2 className="h-3 w-3 animate-spin text-[#18181B]" />}
              {totalCount.toLocaleString("id-ID")} pesanan
            </span>
          </div>

          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#71717A]" />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari kode pesanan, nama, WA, resi..."
                className="w-full rounded-lg border border-[#E4E4E7] bg-[#F8F9FA] py-1.5 pl-8 pr-3 text-xs text-[#18181B] placeholder:text-[#A1A1AA] transition focus:border-[#71717A] focus:bg-white focus:outline-none"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => {
                onStatusFilterChange(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-[#E4E4E7] bg-white px-2.5 py-1.5 text-xs font-medium text-[#3F3F46] focus:border-[#71717A] focus:outline-none"
            >
              <option value="ALL">Semua Status</option>
              <option value="PENDING_PAYMENT">Menunggu Bayar</option>
              <option value="PROCESSING">Diproses</option>
              <option value="SHIPPED">Dikirim</option>
              <option value="COMPLETED">Selesai</option>
              <option value="CANCELLED">Dibatalkan</option>
            </select>
            <select
              value={stockFilter}
              onChange={(e) => {
                setStockFilter(e.target.value as "ALL" | "DEDUCTED" | "PENDING");
                setPage(1);
              }}
              className="rounded-lg border border-[#E4E4E7] bg-white px-2.5 py-1.5 text-xs font-medium text-[#3F3F46] focus:border-[#71717A] focus:outline-none"
            >
              <option value="ALL">Semua Stok</option>
              <option value="PENDING">Stok Belum Dipotong</option>
              <option value="DEDUCTED">Stok Terpotong</option>
            </select>
          </div>

          <div className="mt-2.5">
            <DateRangeFilter
              compact
              value={dateRange}
              onChange={(next) => {
                setDateRange(next);
                setPage(1);
              }}
            />
          </div>
        </div>

        <div className="min-h-0 flex-1 divide-y divide-[#F4F4F5] overflow-y-auto overscroll-contain">
          {loadingList && orders.length === 0 ? (
            <div className="space-y-3 p-5">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-16 w-full animate-pulse rounded-lg bg-[#F8F9FA]" />
              ))}
            </div>
          ) : orders.length === 0 ? (
            <div className="p-10 text-center text-xs text-[#71717A]">
              <ShoppingCart className="mx-auto mb-2 h-7 w-7 text-[#D4D4D8]" />
              Tidak ada pesanan yang cocok.
            </div>
          ) : (
            orders.map((order) => {
              const isSelected = order.id === selectedOrder?.id;
              const firstItem = order.items[0];
              return (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => handleSelectOrder(order)}
                  className={`group flex w-full cursor-pointer items-center justify-between gap-3 border-l-2 py-3.5 pl-4 pr-4 text-left transition-colors ${
                    isSelected
                      ? "border-[#18181B] bg-[#F8F9FA]"
                      : "border-transparent bg-white hover:bg-[#F8F9FA]"
                  } ${loadingList ? "opacity-60" : ""}`}
                >
                  {firstItem?.productImage ? (
                    <img
                      src={firstItem.productImage}
                      alt={firstItem.productName}
                      className="h-10 w-10 shrink-0 rounded-md bg-[#F4F4F5] object-cover"
                    />
                  ) : (
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[#F4F4F5] text-[#71717A]">
                      <Package className="h-4 w-4" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold tracking-tight text-[#18181B]">
                        #{order.orderCode}
                      </span>
                      <OrderStatusBadge status={order.status} />
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-medium text-[#3F3F46]">
                        {order.customerName}{" "}
                        <span className="font-normal text-[#71717A]">
                          ({order.customerWhatsapp})
                        </span>
                      </span>
                      <span className="shrink-0 font-semibold tabular-nums text-[#18181B]">
                        {formatRupiah(order.totalAmount)}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-[11px] text-[#71717A]">
                      <span>{formatDateTimeId(order.createdAt)}</span>
                      {order.trackingNumber && (
                        <span className="truncate text-[#52525B]">
                          {order.courier} •{" "}
                          <span className="font-medium text-[#18181B]">{order.trackingNumber}</span>
                        </span>
                      )}
                    </div>
                  </div>
                  <ChevronRight
                    className={`h-4 w-4 shrink-0 transition-transform ${
                      isSelected
                        ? "text-[#18181B]"
                        : "text-[#D4D4D8] group-hover:translate-x-0.5 group-hover:text-[#71717A]"
                    }`}
                  />
                </button>
              );
            })
          )}
        </div>

        <div className="shrink-0">
          <PaginationBar
            currentPage={page}
            totalPages={totalPages}
            totalItems={totalCount}
            itemLabel="pesanan"
            onPageChange={setPage}
          />
        </div>
      </div>

      {/* Desktop: stationary right column | Mobile/Tablet: slide-over modal sheet (no page scroll jump) */}
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget) setMobileDetailOpen(false);
        }}
        className={`${
          mobileDetailOpen
            ? "fixed inset-0 z-50 flex items-end justify-center bg-black/45 sm:items-center sm:p-4"
            : "hidden"
        } lg:static lg:z-auto lg:col-span-5 lg:block lg:bg-transparent lg:p-0`}
      >
        <div className="max-h-[90dvh] w-full overflow-y-auto overscroll-contain rounded-t-2xl border border-[#EFEFF1] bg-white p-5 shadow-2xl sm:max-w-xl sm:rounded-xl sm:p-6 lg:h-[calc(100vh-132px)] lg:max-h-none lg:max-w-none lg:rounded-xl lg:shadow-none">
          <div className="mb-3 flex items-center justify-between border-b border-[#F0F0F0] pb-2.5 lg:hidden">
            <span className="text-xs font-semibold text-[#71717A]">Detail Pesanan</span>
            <button
              type="button"
              onClick={() => setMobileDetailOpen(false)}
              aria-label="Tutup detail pesanan"
              className="rounded-md p-1.5 text-[#52525B] hover:bg-[#F4F4F5]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        {selectedOrder ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              requestOrderUpdate(orderStatus, orderCourier, orderResi);
            }}
            className="space-y-4"
          >
            <div className="border-b border-[#E5E5E5] pb-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#666666]">Perbarui Status &amp; Resi</p>
                <span
                  className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                    selectedOrder.stockDeducted
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-amber-50 text-amber-800"
                  }`}
                >
                  {selectedOrder.stockDeducted ? "Stok Terpotong" : "Stok Belum Dipotong"}
                </span>
              </div>
              <div className="mt-0.5 flex items-center gap-1.5">
                <h3 className="text-base font-bold text-[#111111]">{selectedOrder.orderCode}</h3>
                <CopyButton value={selectedOrder.orderCode} label="Salin kode pesanan" />
              </div>
              <p className="mt-0.5 text-[11px] text-[#888888]">
                Dibuat pada: {formatDateTimeId(selectedOrder.createdAt)}
              </p>
            </div>

            {orderError && (
              <div className="rounded-md border border-red-200 bg-red-50 px-3.5 py-3 text-xs font-medium text-red-700">
                {orderError}
              </div>
            )}

            {selectedOrder.status === "PENDING_PAYMENT" && (
              <div className="rounded-md border border-amber-200 bg-amber-50/60 p-3.5">
                <p className="text-xs font-semibold text-amber-900">
                  Verifikasi Pembayaran
                </p>
                <p className="mt-1 text-[11px] text-amber-800">
                  Cek bukti transfer sebesar {formatRupiah(selectedOrder.totalAmount)} di WhatsApp sebelum konfirmasi. Stok SKU akan langsung terpotong.
                </p>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    disabled={savingOrder}
                    onClick={() => requestOrderUpdate("PROCESSING")}
                    className="flex-1 rounded-md bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                  >
                    {savingOrder ? "Memproses..." : "Konfirmasi Bayar"}
                  </button>
                  <button
                    type="button"
                    disabled={savingOrder}
                    onClick={() => requestOrderUpdate("CANCELLED")}
                    className="rounded-md border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    Batalkan
                  </button>
                </div>
              </div>
            )}

            <div className="rounded-md bg-[#F7F7F7] p-3.5 text-xs">
              <p className="font-bold text-[#111111]">{selectedOrder.customerName}</p>
              <p className="text-[#555555]">{selectedOrder.customerWhatsapp}</p>
              <p className="mt-1 text-[#666666]">{selectedOrder.shippingAddress}</p>
              <ul className="mt-2.5 space-y-2 border-t border-[#E5E5E5] pt-2.5">
                {selectedOrder.items.map((item) => {
                  const existingProduct = item.productId
                    ? products.find((p) => p.id === item.productId)
                    : null;
                  return (
                    <li
                      key={item.id}
                      className="flex items-start justify-between gap-2 text-[#444444]"
                    >
                      <div className="min-w-0">
                        {existingProduct ? (
                          <button
                            type="button"
                            onClick={() => {
                              setMobileDetailOpen(false);
                              onJumpToProduct(item.productId);
                            }}
                            className="text-left font-semibold text-[#111111] underline decoration-[#D4D4D4] underline-offset-2 hover:decoration-[#111111]"
                          >
                            {item.productName}
                          </button>
                        ) : (
                          <span className="inline-flex flex-wrap items-center gap-1.5">
                            <span className="text-[#888888] line-through">{item.productName}</span>
                            <span className="rounded bg-[#E5E5E5] px-1.5 py-0.5 text-[10px] font-medium text-[#555555]">
                              Produk telah dihapus
                            </span>
                          </span>
                        )}
                        <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[11px] text-[#666666]">
                          {existingProduct?.spuCode && (
                            <span className="inline-flex items-center gap-0.5">
                              <span>SPU: {existingProduct.spuCode}</span>
                              <CopyButton value={existingProduct.spuCode} label="Salin SPU" />
                              <span>•</span>
                            </span>
                          )}
                          {item.skuCode && (
                            <span className="inline-flex items-center gap-0.5">
                              <span>SKU: {item.skuCode}</span>
                              <CopyButton value={item.skuCode} label="Salin SKU" />
                              <span>•</span>
                            </span>
                          )}
                          <span>
                            {item.color && item.color !== "Standard" ? `${item.color} / ` : ""}
                            Ukuran {item.size} • x{item.quantity}
                          </span>
                        </div>
                      </div>
                      <span className="shrink-0 font-semibold text-[#111111]">
                        {formatRupiah(item.price * item.quantity)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>

            {isOrderFinal && (
              <div className="rounded-md border border-[#E5E5E5] bg-[#FAFAFA] px-3.5 py-2.5 text-xs text-[#666666]">
                Pesanan ini sudah berstatus final (
                <strong className="text-[#111111]">
                  {selectedOrder.status === "COMPLETED" ? "Selesai" : "Dibatalkan"}
                </strong>
                ) dan terkunci untuk menjaga konsistensi stok dan laporan.
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#333333]">
                Status Pesanan
              </label>
              <select
                value={orderStatus}
                disabled={isOrderFinal}
                onChange={(e) => {
                  setOrderStatus(e.target.value);
                  setOrderError("");
                }}
                className="w-full rounded-md border border-[#E5E5E5] bg-white px-3.5 py-2 text-sm focus:border-[#111111] focus:outline-none disabled:cursor-not-allowed disabled:bg-[#F7F7F7] disabled:text-[#888888]"
              >
                <option
                  value="PENDING_PAYMENT"
                  disabled={!allowedNextStatuses.includes("PENDING_PAYMENT")}
                >
                  Menunggu Pembayaran
                </option>
                <option
                  value="PROCESSING"
                  disabled={!allowedNextStatuses.includes("PROCESSING")}
                >
                  Diproses (Sudah Bayar)
                </option>
                <option value="SHIPPED" disabled={!allowedNextStatuses.includes("SHIPPED")}>
                  Dikirim (Wajib Kurir &amp; Resi)
                </option>
                <option value="COMPLETED" disabled={!allowedNextStatuses.includes("COMPLETED")}>
                  Selesai
                </option>
                <option value="CANCELLED" disabled={!allowedNextStatuses.includes("CANCELLED")}>
                  Dibatalkan
                </option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#333333]">
                Nama Kurir Ekspedisi {shippingRequired ? "*" : ""}
              </label>
              <input
                type="text"
                required={shippingRequired}
                disabled={!shippingAllowed}
                value={orderCourier}
                onChange={(e) => {
                  setOrderCourier(e.target.value);
                  if (orderError) setOrderError("");
                }}
                placeholder={
                  shippingAllowed
                    ? "J&T Express, JNE, SiCepat, SPX"
                    : "Tersedia setelah pembayaran dikonfirmasi"
                }
                className="w-full rounded-md border border-[#E5E5E5] px-3.5 py-2 text-sm focus:border-[#111111] focus:outline-none disabled:cursor-not-allowed disabled:bg-[#F7F7F7] disabled:text-[#888888]"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label className="block text-xs font-semibold text-[#333333]">
                  Nomor Resi Pengiriman {shippingRequired ? "*" : ""}
                </label>
                {orderResi.trim() && (
                  <CopyButton value={orderResi.trim()} label="Salin resi" showText />
                )}
              </div>
              <input
                type="text"
                required={shippingRequired}
                disabled={!shippingAllowed}
                value={orderResi}
                onChange={(e) => {
                  setOrderResi(e.target.value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase());
                  if (orderError) setOrderError("");
                }}
                placeholder={
                  shippingAllowed
                    ? "Hanya huruf & angka (mis. JP8829104421)"
                    : "Tersedia setelah pembayaran dikonfirmasi"
                }
                className="w-full rounded-md border border-[#E5E5E5] px-3.5 py-2 text-sm uppercase placeholder:normal-case focus:border-[#111111] focus:outline-none disabled:cursor-not-allowed disabled:bg-[#F7F7F7] disabled:text-[#888888]"
              />
            </div>

            <button
              type="submit"
              disabled={savingOrder || !hasOrderChanges}
              className={`w-full rounded-md py-2.5 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-40 ${
                orderStatus === "CANCELLED"
                  ? "bg-red-600 hover:bg-red-700"
                  : orderStatus === "COMPLETED" ||
                    (orderStatus === "PROCESSING" && selectedOrder.status === "PENDING_PAYMENT")
                  ? "bg-emerald-600 hover:bg-emerald-700"
                  : "bg-[#111111] hover:bg-[#2A2A2A]"
              }`}
            >
              {savingOrder
                ? "Menyimpan..."
                : orderStatus === "CANCELLED" && hasOrderChanges
                ? "Batalkan Pesanan"
                : orderStatus === "COMPLETED" && hasOrderChanges
                ? "Tandai Pesanan Selesai"
                : "Simpan & Perbarui Pesanan"}
            </button>
          </form>
        ) : (
          <div className="py-12 text-center text-xs text-[#666666]">
            <Package className="mx-auto mb-2 h-8 w-8 text-[#CCCCCC]" />
            Pilih pesanan di sebelah kiri.
          </div>
        )}
        </div>
      </div>

      <ConfirmModal
        open={Boolean(pendingAction)}
        title={pendingAction?.title ?? ""}
        description={pendingAction?.description ?? ""}
        confirmLabel={pendingAction?.confirmLabel ?? "Konfirmasi"}
        tone={pendingAction?.tone ?? "primary"}
        loading={savingOrder}
        onCancel={() => setPendingAction(null)}
        onConfirm={async () => {
          if (!pendingAction) return;
          const act = pendingAction;
          setPendingAction(null);
          await submitOrderUpdate(act.status, act.courier, act.resi);
        }}
      />
    </div>
  );
}
