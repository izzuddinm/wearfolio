"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Toast } from "@/components/ui/Toast";
import {
  Building2,
  Check,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  MessageCircle,
  Package,
  QrCode,
  Search,
  Truck,
  XCircle,
} from "lucide-react";
import {
  buildWhatsAppPaymentUrl,
  formatDateTimeId,
  formatRupiah,
  ORDER_STATUS_META,
  ORDER_TRACKING_STEPS,
  type OrderStatus,
} from "@/lib/format";
import { apiRequest, formatApiError } from "@/lib/api-client";
import type { PaymentMethodItem } from "@/modules/settings/settings.service";

interface TrackedOrder {
  id: string;
  orderCode: string;
  customerName: string;
  shippingAddress: string;
  totalAmount: number;
  status: OrderStatus;
  courier: string | null;
  trackingNumber: string | null;
  createdAt: string;
  items: {
    id: string;
    productId: string | null;
    productName: string;
    productImage: string;
    size: string;
    quantity: number;
    price: number;
    product?: { slug: string; isActive: boolean } | null;
  }[];
}

interface StoreSettings {
  storeName: string;
  whatsappNumber: string;
  qrisImageUrl: string;
  qrisMerchantName: string;
  paymentMethods?: PaymentMethodItem[];
}

export function TrackOrderClient({ initialCode = "" }: { initialCode?: string }) {
  const [code, setCode] = useState(initialCode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [copiedResi, setCopiedResi] = useState(false);
  const [selectedPayId, setSelectedPayId] = useState<string>("");

  const fetchOrder = useCallback(async (searchCode: string) => {
    const trimmed = searchCode.trim();
    if (!trimmed) return;
    setLoading(true);
    setError("");
    setOrder(null);

    try {
      const res = await apiRequest<{ order: TrackedOrder; settings: StoreSettings }>(
        `/api/orders/track?code=${encodeURIComponent(trimmed)}`
      );
      if (res.data) {
        setOrder(res.data.order);
        setSettings(res.data.settings);
      }
    } catch (err) {
      setError(formatApiError(err, "Pesanan tidak ditemukan."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const urlCode =
      initialCode ||
      (typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("code") || ""
        : "");
    if (urlCode) {
      setCode(urlCode);
      fetchOrder(urlCode);
    }
  }, [initialCode, fetchOrder]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchOrder(code);
  };

  const handleCopyResi = (resi: string) => {
    navigator.clipboard.writeText(resi);
    setCopiedResi(true);
    setTimeout(() => setCopiedResi(false), 1800);
  };

  const statusMeta = order
    ? ORDER_STATUS_META[order.status] ?? ORDER_STATUS_META.PENDING_PAYMENT
    : null;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="rounded-lg border border-[#E5E5E5] bg-white p-6 sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight text-[#111111]">Lacak Pesanan</h1>
        <p className="mt-1 text-sm text-[#666666]">
          Masukkan Kode Pesanan Anda (hanya huruf dan angka, contoh:{" "}
          <span className="font-semibold text-[#111111]">WF261206K7M4P9</span>) untuk memantau
          status pesanan dan info nomor resi pengiriman.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#888888]" />
            <input
              type="text"
              value={code}
              onChange={(e) =>
                setCode(e.target.value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase())
              }
              maxLength={30}
              placeholder="Masukkan Kode Pesanan (mis. WF261206K7M4P9)"
              className="w-full rounded-md border border-[#E5E5E5] bg-[#F7F7F7] py-2.5 pl-10 pr-4 text-sm font-medium uppercase placeholder:normal-case focus:border-[#111111] focus:bg-white focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="rounded-md bg-[#111111] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2A2A2A] disabled:opacity-50"
          >
            {loading ? "Mencari..." : "Lacak"}
          </button>
        </form>

        <Toast
          toast={error ? { message: error, tone: "error" } : null}
          onClose={() => setError("")}
        />
      </div>

      {order && statusMeta && (
        <div className="mt-5 space-y-5">
          {/* Status & Progress Stepper */}
          <div className="rounded-lg border border-[#E5E5E5] bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs text-[#666666]">Kode Pesanan</p>
                <p className="text-lg font-bold text-[#111111]">{order.orderCode}</p>
                <p className="mt-0.5 text-[11px] text-[#888888]">
                  Dibuat pada: {formatDateTimeId(order.createdAt)}
                </p>
              </div>
              <span
                className={`rounded-md border px-3 py-1 text-xs font-semibold ${statusMeta.badgeClass}`}
              >
                {statusMeta.label}
              </span>
            </div>

            <p className="mt-2 text-xs text-[#666666]">{statusMeta.description}</p>

            {order.status === "CANCELLED" ? (
              <div className="mt-5 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50/70 p-4">
                <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
                <div>
                  <p className="text-xs font-bold text-red-800">Pesanan Dibatalkan</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-red-700">
                    Pesanan ini telah dibatalkan dan tidak akan diproses untuk pengiriman. Jika
                    membutuhkan bantuan, silakan hubungi Admin via WhatsApp.
                  </p>
                </div>
              </div>
            ) : (
              <div className="mt-6 rounded-lg border border-[#F0F0F0] bg-[#FAFAFA] px-3 py-5 sm:px-5">
                <div className="flex items-start">
                  {ORDER_TRACKING_STEPS.map((step, idx) => {
                    const isPassed = statusMeta.stepIndex > idx;
                    const isCurrent = statusMeta.stepIndex === idx;
                    const isLast = idx === ORDER_TRACKING_STEPS.length - 1;
                    const isCompletedFinal = isCurrent && step.key === "COMPLETED";

                    const activeCircleClass =
                      step.key === "PENDING_PAYMENT"
                        ? "bg-amber-500 text-white ring-4 ring-amber-100"
                        : step.key === "PROCESSING"
                        ? "bg-blue-600 text-white ring-4 ring-blue-100"
                        : step.key === "SHIPPED"
                        ? "bg-indigo-600 text-white ring-4 ring-indigo-100"
                        : "bg-emerald-600 text-white ring-4 ring-emerald-100";

                    const activeLabelClass =
                      step.key === "PENDING_PAYMENT"
                        ? "font-bold text-amber-700"
                        : step.key === "PROCESSING"
                        ? "font-bold text-blue-700"
                        : step.key === "SHIPPED"
                        ? "font-bold text-indigo-700"
                        : "font-bold text-emerald-700";

                    const StepIcon =
                      step.key === "PENDING_PAYMENT"
                        ? Clock
                        : step.key === "PROCESSING"
                        ? Package
                        : step.key === "SHIPPED"
                        ? Truck
                        : Check;

                    return (
                      <div
                        key={step.key}
                        className={`flex items-start ${isLast ? "shrink-0" : "flex-1"}`}
                      >
                        <div className="flex w-16 flex-col items-center text-center sm:w-24">
                          <div
                            className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-semibold transition ${
                              isPassed || isCompletedFinal
                                ? isCompletedFinal
                                  ? activeCircleClass
                                  : "bg-emerald-600 text-white"
                                : isCurrent
                                ? activeCircleClass
                                : "border border-[#DCDCDC] bg-white text-[#999999]"
                            }`}
                          >
                            {isPassed || isCompletedFinal ? (
                              <Check className="h-4 w-4 stroke-[2.5]" />
                            ) : (
                              <StepIcon className="h-4 w-4" />
                            )}
                          </div>
                          <span
                            className={`mt-2 text-[11px] leading-tight sm:text-xs ${
                              isCurrent
                                ? activeLabelClass
                                : isPassed
                                ? "font-semibold text-emerald-700"
                                : "font-medium text-[#888888]"
                            }`}
                          >
                            {step.label}
                          </span>
                        </div>

                        {!isLast && (
                          <div className="mt-[18px] flex flex-1 items-center px-0.5 sm:px-1.5">
                            <div
                              className={`h-[2px] flex-1 rounded-full transition-colors ${
                                isPassed ? "bg-emerald-500" : "bg-[#E2E2E2]"
                              }`}
                            />
                            <ChevronRight
                              className={`-ml-1 h-4 w-4 shrink-0 ${
                                isPassed ? "text-emerald-500" : "text-[#CCCCCC]"
                              }`}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Shipping & Resi Card */}
          <div className="rounded-lg border border-[#E5E5E5] bg-white p-6">
            <div className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-[#111111]" />
              <h2 className="text-sm font-bold text-[#111111]">Informasi Pengiriman & Resi</h2>
            </div>

            {order.status === "CANCELLED" ? (
              <p className="mt-3 rounded-md border border-red-200 bg-red-50/50 p-4 text-xs text-red-700">
                Pengiriman dibatalkan karena pesanan berstatus Dibatalkan.
              </p>
            ) : order.trackingNumber ? (
              <div className="mt-4 flex flex-col justify-between gap-4 rounded-md border border-[#E5E5E5] bg-[#F7F7F7] p-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs text-[#666666]">Kurir Ekspedisi</p>
                  <p className="text-sm font-semibold text-[#111111]">
                    {order.courier || "Ekspedisi"}
                  </p>
                  <p className="mt-2 text-xs text-[#666666]">Nomor Resi</p>
                  <p className="text-base font-bold tracking-wide text-[#111111]">
                    {order.trackingNumber}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleCopyResi(order.trackingNumber!)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#111111] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2A2A2A]"
                >
                  {copiedResi ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" /> Resi Disalin
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Salin Resi
                    </>
                  )}
                </button>
              </div>
            ) : (
              <p className="mt-3 rounded-md border border-dashed border-[#D4D4D4] bg-[#F7F7F7] p-4 text-xs text-[#666666]">
                Nomor resi belum tersedia. Admin akan memperbarui nomor resi segera setelah paket
                dikirim.
              </p>
            )}

            <div className="mt-4 border-t border-[#F0F0F0] pt-4 text-xs text-[#666666]">
              <p className="font-semibold text-[#111111]">Penerima: {order.customerName}</p>
              <p className="mt-0.5">{order.shippingAddress}</p>
            </div>
          </div>

          {/* Pending Payment Reminder (Dynamic Channels: QRIS / E-Wallet / Transfer) */}
          {order.status === "PENDING_PAYMENT" && settings && (() => {
            const methods = (settings.paymentMethods || []).filter((m) => m.isActive);
            const activePm =
              methods.find((m) => m.id === selectedPayId) || methods[0] || null;
            return (
              <div className="rounded-lg border border-[#E5E5E5] bg-white p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-[#111111]">Belum Melakukan Pembayaran?</p>
                    <p className="mt-0.5 text-xs text-[#666666]">
                      Pilih metode pembayaran lalu kirim bukti transfer ke WhatsApp Admin.
                    </p>
                  </div>
                  {methods.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {methods.map((pm) => (
                        <button
                          key={pm.id}
                          type="button"
                          onClick={() => setSelectedPayId(pm.id)}
                          className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                            activePm?.id === pm.id
                              ? "border-[#111111] bg-[#111111] text-white"
                              : "border-[#E5E5E5] bg-[#F7F7F7] text-[#555555] hover:border-[#111111]"
                          }`}
                        >
                          {pm.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {activePm && (
                  <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row">
                    {activePm.qrImageUrl ? (
                      <img
                        src={activePm.qrImageUrl}
                        alt={activePm.label}
                        className="w-40 rounded-md border border-[#E5E5E5] p-1.5"
                      />
                    ) : (
                      <div className="w-full rounded-md border border-[#E5E5E5] bg-[#F7F7F7] p-4 sm:w-56">
                        <p className="text-xs font-semibold text-[#111111]">{activePm.label}</p>
                        {activePm.accountNumber && (
                          <p className="mt-1 text-base font-bold text-[#111111]">
                            {activePm.accountNumber}
                          </p>
                        )}
                        {activePm.accountHolder && (
                          <p className="mt-1 text-xs text-[#666666]">
                            a.n. {activePm.accountHolder}
                          </p>
                        )}
                      </div>
                    )}

                    <div className="flex-1 space-y-3 text-center sm:text-left">
                      <div>
                        <p className="text-xs text-[#666666]">Total Tagihan</p>
                        <p className="text-2xl font-bold text-[#111111]">
                          {formatRupiah(order.totalAmount)}
                        </p>
                      </div>
                      <a
                        href={buildWhatsAppPaymentUrl({
                          adminWhatsapp: settings.whatsappNumber,
                          storeName: settings.storeName,
                          orderCode: order.orderCode,
                          customerName: order.customerName,
                          shippingAddress: order.shippingAddress,
                          totalAmount: order.totalAmount,
                          paymentMethod: activePm.label,
                          items: order.items,
                        })}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 rounded-md bg-[#16A34A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#15803D]"
                      >
                        <MessageCircle className="h-4 w-4" />
                        Kirim Bukti Bayar via WhatsApp
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {/* Ordered Items */}
          <div className="rounded-lg border border-[#E5E5E5] bg-white p-6">
            <div className="flex items-center gap-2">
              <Package className="h-4 w-4 text-[#111111]" />
              <h2 className="text-sm font-bold text-[#111111]">Detail Produk</h2>
            </div>
            <ul className="mt-3 divide-y divide-[#F0F0F0]">
              {order.items.map((item) => (
                <li key={item.id} className="flex items-center gap-3 py-3">
                  <img
                    src={item.productImage}
                    alt={item.productName}
                    className="h-14 w-14 rounded-md border border-[#E5E5E5] object-cover"
                  />
                  <div className="flex-1">
                    {item.product?.isActive && item.product.slug ? (
                      <Link
                        href={`/products/${item.product.slug}`}
                        className="text-xs font-semibold text-[#111111] hover:underline"
                      >
                        {item.productName}
                      </Link>
                    ) : (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-xs font-semibold text-[#666666]">{item.productName}</p>
                        <span className="rounded bg-[#F0F0F0] px-1.5 py-0.5 text-[10px] font-medium text-[#666666]">
                          Produk tidak tersedia
                        </span>
                      </div>
                    )}
                    <p className="text-xs text-[#666666]">
                      Size {item.size} • x{item.quantity}
                    </p>
                  </div>
                  <p className="text-xs font-semibold text-[#111111]">
                    {formatRupiah(item.price * item.quantity)}
                  </p>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex items-center justify-between border-t border-[#E5E5E5] pt-3">
              <span className="text-xs font-medium text-[#666666]">Total Pembayaran</span>
              <span className="text-base font-bold text-[#111111]">
                {formatRupiah(order.totalAmount)}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
