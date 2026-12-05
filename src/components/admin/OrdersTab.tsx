"use client";

import { useMemo, useState } from "react";
import { Package, Search, ShoppingCart } from "lucide-react";
import { formatRupiah } from "@/lib/format";
import { apiRequest, formatApiError } from "@/lib/api-client";
import { PaginationBar } from "@/components/ui/PaginationBar";
import { OrderStatusBadge } from "@/components/ui/StatusBadge";
import type { AdminOrder, AdminProduct } from "./types";

const PAGE_SIZE = 10;

interface OrdersTabProps {
  orders: AdminOrder[];
  products: AdminProduct[];
  selectedOrderId: string;
  statusFilter: string;
  onStatusFilterChange: (val: string) => void;
  onSelectOrder: (order: AdminOrder) => void;
  onOrdersChange: (updater: (prev: AdminOrder[]) => AdminOrder[]) => void;
  onProductsChange: (updater: (prev: AdminProduct[]) => AdminProduct[]) => void;
  onJumpToProduct: (productId: string | null) => void;
  onToast: (msg: string) => void;
}

export function OrdersTab({
  orders,
  products,
  selectedOrderId,
  statusFilter,
  onStatusFilterChange,
  onSelectOrder,
  onOrdersChange,
  onProductsChange,
  onJumpToProduct,
  onToast,
}: OrdersTabProps) {
  const [search, setSearch] = useState("");
  const [stockFilter, setStockFilter] = useState<"ALL" | "DEDUCTED" | "PENDING">("ALL");
  const [page, setPage] = useState(1);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) ?? null,
    [orders, selectedOrderId]
  );

  const [orderStatus, setOrderStatus] = useState(selectedOrder?.status ?? "PENDING_PAYMENT");
  const [orderCourier, setOrderCourier] = useState(selectedOrder?.courier ?? "");
  const [orderResi, setOrderResi] = useState(selectedOrder?.trackingNumber ?? "");
  const [savingOrder, setSavingOrder] = useState(false);
  const [orderError, setOrderError] = useState("");

  const hasOrderChanges = Boolean(
    selectedOrder &&
      (orderStatus !== selectedOrder.status ||
        orderCourier.trim() !== (selectedOrder.courier ?? "").trim() ||
        orderResi.trim() !== (selectedOrder.trackingNumber ?? "").trim())
  );

  const handleSelectOrder = (order: AdminOrder) => {
    onSelectOrder(order);
    setOrderStatus(order.status);
    setOrderCourier(order.courier ?? "");
    setOrderResi(order.trackingNumber ?? "");
    setOrderError("");
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      const matchQuery =
        !q ||
        o.orderCode.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerWhatsapp.toLowerCase().includes(q) ||
        (o.trackingNumber || "").toLowerCase().includes(q) ||
        (o.courier || "").toLowerCase().includes(q);
      const matchStatus = statusFilter === "ALL" || o.status === statusFilter;
      const matchStock =
        stockFilter === "ALL" ||
        (stockFilter === "DEDUCTED" ? o.stockDeducted : !o.stockDeducted);
      return matchQuery && matchStatus && matchStock;
    });
  }, [orders, search, statusFilter, stockFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, safePage]);

  const submitOrderUpdate = async (
    targetStatus: string,
    targetCourier = orderCourier,
    targetResi = orderResi
  ) => {
    if (!selectedOrder) return;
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
          courier: targetCourier,
          trackingNumber: targetResi,
        }),
      });

      if (res.data) {
        onOrdersChange((prev) =>
          prev.map((o) => (o.id === selectedOrder.id ? res.data!.order : o))
        );
        setOrderStatus(res.data.order.status);
        setOrderCourier(res.data.order.courier ?? "");
        setOrderResi(res.data.order.trackingNumber ?? "");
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

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="overflow-hidden rounded-lg border border-[#E5E5E5] bg-white lg:col-span-7">
        <div className="border-b border-[#E5E5E5] px-5 py-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#111111]">Daftar Pesanan Masuk</h2>
              <p className="text-xs text-[#666666]">
                Klik pesanan untuk verifikasi pembayaran &amp; input resi.
              </p>
            </div>
            <span className="text-xs text-[#666666]">
              {filtered.length}/{orders.length}
            </span>
          </div>

          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#888888]" />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari kode order, nama, WA, resi..."
                className="w-full rounded-md border border-[#E5E5E5] bg-[#F7F7F7] py-1.5 pl-8 pr-3 text-xs text-[#111111] placeholder:text-[#888888] focus:border-[#111111] focus:bg-white focus:outline-none"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => {
                onStatusFilterChange(e.target.value);
                setPage(1);
              }}
              className="rounded-md border border-[#E5E5E5] bg-white px-2.5 py-1.5 text-xs text-[#111111]"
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
              className="rounded-md border border-[#E5E5E5] bg-white px-2.5 py-1.5 text-xs text-[#111111]"
            >
              <option value="ALL">Semua Stok</option>
              <option value="PENDING">Stok Belum Dipotong</option>
              <option value="DEDUCTED">Stok Terpotong</option>
            </select>
          </div>
        </div>

        <div className="divide-y divide-[#F0F0F0]">
          {filtered.length === 0 ? (
            <div className="p-10 text-center text-xs text-[#666666]">
              <ShoppingCart className="mx-auto mb-2 h-7 w-7 text-[#CCCCCC]" />
              Tidak ada pesanan yang cocok.
            </div>
          ) : (
            paginated.map((order) => {
              const isSelected = order.id === selectedOrderId;
              return (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => handleSelectOrder(order)}
                  className={`flex w-full flex-col gap-2 px-5 py-4 text-left transition ${
                    isSelected ? "bg-[#F4F4F4]" : "hover:bg-[#FAFAFA]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#111111]">{order.orderCode}</span>
                    <OrderStatusBadge status={order.status} />
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#333333]">
                      {order.customerName} ({order.customerWhatsapp})
                    </span>
                    <span className="font-bold text-[#111111]">
                      {formatRupiah(order.totalAmount)}
                    </span>
                  </div>
                  {order.trackingNumber && (
                    <p className="text-[11px] text-[#666666]">
                      Resi:{" "}
                      <span className="font-semibold">
                        {order.courier} - {order.trackingNumber}
                      </span>
                    </p>
                  )}
                </button>
              );
            })
          )}
        </div>

        <PaginationBar
          currentPage={safePage}
          totalPages={totalPages}
          totalItems={filtered.length}
          itemLabel="pesanan"
          onPageChange={setPage}
        />
      </div>

      <div className="h-fit rounded-lg border border-[#E5E5E5] bg-white p-6 lg:col-span-5">
        {selectedOrder ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitOrderUpdate(orderStatus, orderCourier, orderResi);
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
              <h3 className="mt-0.5 text-base font-bold text-[#111111]">
                {selectedOrder.orderCode}
              </h3>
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
                    onClick={() => submitOrderUpdate("PROCESSING")}
                    className="flex-1 rounded-md bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                  >
                    {savingOrder ? "Memproses..." : "Konfirmasi Bayar"}
                  </button>
                  <button
                    type="button"
                    disabled={savingOrder}
                    onClick={() => submitOrderUpdate("CANCELLED")}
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
                            onClick={() => onJumpToProduct(item.productId)}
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
                        <p className="text-[11px] text-[#666666]">
                          {item.skuCode ? `SKU: ${item.skuCode} • ` : ""}
                          {item.color && item.color !== "Standard" ? `${item.color} / ` : ""}
                          Ukuran {item.size} • x{item.quantity}
                        </p>
                      </div>
                      <span className="shrink-0 font-semibold text-[#111111]">
                        {formatRupiah(item.price * item.quantity)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#333333]">
                Status Pesanan
              </label>
              <select
                value={orderStatus}
                onChange={(e) => setOrderStatus(e.target.value)}
                className="w-full rounded-md border border-[#E5E5E5] bg-white px-3.5 py-2 text-sm focus:border-[#111111] focus:outline-none"
              >
                <option value="PENDING_PAYMENT">Menunggu Pembayaran</option>
                <option value="PROCESSING">Diproses (Sudah Bayar)</option>
                <option value="SHIPPED">Dikirim (Input Resi)</option>
                <option value="COMPLETED">Selesai</option>
                <option value="CANCELLED">Dibatalkan</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#333333]">
                Nama Kurir Ekspedisi
              </label>
              <input
                type="text"
                value={orderCourier}
                onChange={(e) => setOrderCourier(e.target.value)}
                placeholder="J&T Express, JNE, SiCepat, SPX"
                className="w-full rounded-md border border-[#E5E5E5] px-3.5 py-2 text-sm focus:border-[#111111] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#333333]">
                Nomor Resi Pengiriman
              </label>
              <input
                type="text"
                value={orderResi}
                onChange={(e) => setOrderResi(e.target.value)}
                placeholder="JP8829104421"
                className="w-full rounded-md border border-[#E5E5E5] px-3.5 py-2 text-sm focus:border-[#111111] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={savingOrder || !hasOrderChanges}
              className="w-full rounded-md bg-[#111111] py-2.5 text-sm font-semibold text-white hover:bg-[#2A2A2A] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {savingOrder ? "Menyimpan..." : "Simpan & Perbarui Resi"}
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
  );
}
