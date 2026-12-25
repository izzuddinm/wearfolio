"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Toast } from "@/components/ui/Toast";
import {
  ArrowLeft,
  Building2,
  Check,
  Copy,
  CreditCard,
  ExternalLink,
  Info,
  MessageCircle,
  PackageSearch,
  QrCode,
  ShoppingBag,
  Wallet,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useCart } from "@/components/CartProvider";
import { buildWhatsAppPaymentUrl, formatRupiah } from "@/lib/format";
import { apiRequest, formatApiError } from "@/lib/api-client";
import { sanitizePhoneInput } from "@/lib/image-compress";
import {
  composeShippingAddress,
  RegionAddressField,
} from "@/components/checkout/RegionAddressField";
import {
  calculateShippingCost,
  DEFAULT_SHIPPING_CONFIG,
  parseShippingConfig,
  type ShippingConfig,
} from "@/lib/shipping";
import type { PaymentMethodItem, PaymentMethodType } from "@/modules/settings/settings.service";

interface CreatedOrder {
  id: string;
  orderCode: string;
  customerName: string;
  customerWhatsapp: string;
  shippingAddress: string;
  notes?: string | null;
  shippingCost?: number;
  totalAmount: number;
  status: string;
  items: {
    id: string;
    skuCode?: string | null;
    color?: string | null;
    productName: string;
    productImage: string;
    size: string;
    quantity: number;
    price: number;
  }[];
}

interface StoreSettings {
  storeName: string;
  whatsappNumber: string;
  paymentMethods: PaymentMethodItem[];
  shippingConfig?: ShippingConfig;
}

function MethodIcon({ type }: { type: PaymentMethodType }) {
  if (type === "QRIS") return <QrCode className="h-4 w-4" />;
  if (type === "EWALLET") return <Wallet className="h-4 w-4" />;
  if (type === "BANK_TRANSFER") return <Building2 className="h-4 w-4" />;
  return <CreditCard className="h-4 w-4" />;
}

export default function CheckoutPage() {
  const { items, totalPrice, clearCart } = useCart();
  const [customerName, setCustomerName] = useState("");
  const [customerWhatsapp, setCustomerWhatsapp] = useState("");
  const [province, setProvince] = useState("");
  const [city, setCity] = useState("");
  const [district, setDistrict] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [addressDetail, setAddressDetail] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [createdOrder, setCreatedOrder] = useState<CreatedOrder | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedAccount, setCopiedAccount] = useState(false);

  const [settings, setSettings] = useState<StoreSettings>({
    storeName: "WEARFOLIO",
    whatsappNumber: "6285935362341",
    paymentMethods: [
      {
        id: "pm-qris",
        type: "QRIS",
        label: "QRIS All Payment",
        accountNumber: "",
        accountHolder: "WEARFOLIO OFFICIAL STORE",
        qrImageUrl: "/images/qris-default.svg",
        isActive: true,
      },
    ],
  });

  const activeMethods = useMemo(
    () => settings.paymentMethods.filter((m) => m.isActive),
    [settings.paymentMethods]
  );
  const [selectedMethodId, setSelectedMethodId] = useState<string>("pm-qris");

  const activeMethod = useMemo(
    () => activeMethods.find((m) => m.id === selectedMethodId) || activeMethods[0] || null,
    [activeMethods, selectedMethodId]
  );

  const shippingConfig = useMemo(
    () => parseShippingConfig(settings.shippingConfig ?? DEFAULT_SHIPPING_CONFIG),
    [settings.shippingConfig]
  );

  const shippingCalc = useMemo(
    () =>
      calculateShippingCost(shippingConfig, {
        province,
        city,
        subtotal: totalPrice,
      }),
    [shippingConfig, province, city, totalPrice]
  );

  const grandTotal = totalPrice + (shippingCalc.isReady ? shippingCalc.cost : 0);

  const isCheckoutFormValid = useMemo(() => {
    const validName = customerName.trim().length >= 2;
    const validPhone = /^(\+62|62|0)[0-9]{8,13}$/.test(customerWhatsapp.trim());
    const validRegion = Boolean(province && city && district);
    const validAddress = addressDetail.trim().length >= 5;
    return items.length > 0 && validName && validPhone && validRegion && validAddress;
  }, [items.length, customerName, customerWhatsapp, province, city, district, addressDetail]);

  useEffect(() => {
    try {
      const cached = localStorage.getItem("wearfolio_settings_cache_v1");
      if (cached) {
        const parsed = JSON.parse(cached) as { data: StoreSettings; ts: number };
        if (parsed.data && Date.now() - parsed.ts < 5 * 60 * 1000) {
          setSettings(parsed.data);
          const firstActive = parsed.data.paymentMethods?.find((m) => m.isActive);
          if (firstActive) setSelectedMethodId(firstActive.id);
          return;
        }
      }
    } catch {}

    apiRequest<StoreSettings>("/api/settings")
      .then((res) => {
        if (res.data) {
          setSettings(res.data);
          const firstActive = res.data.paymentMethods?.find((m) => m.isActive);
          if (firstActive) setSelectedMethodId(firstActive.id);
          try {
            localStorage.setItem(
              "wearfolio_settings_cache_v1",
              JSON.stringify({ data: res.data, ts: Date.now() })
            );
          } catch {}
        }
      })
      .catch(() => {});
  }, []);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (items.length === 0) {
      setError("Keranjang belanjamu masih kosong.");
      return;
    }
    if (!province || !city || !district) {
      setError("Silakan pilih Provinsi, Kota / Kabupaten, dan Kecamatan tujuan pengiriman.");
      return;
    }
    const composedAddress = composeShippingAddress({
      addressDetail,
      district,
      city,
      province,
      postalCode,
    });
    if (composedAddress.length < 8) {
      setError("Mohon lengkapi detail alamat pengiriman.");
      return;
    }
    setSubmitting(true);

    try {
      const res = await apiRequest<CreatedOrder>("/api/orders", {
        method: "POST",
        body: JSON.stringify({
          customerName,
          customerWhatsapp,
          province,
          city,
          district,
          shippingAddress: composedAddress,
          notes,
          items: items.map((i) => ({
            productId: i.productId,
            skuId: i.skuId,
            size: i.size,
            quantity: i.quantity,
          })),
        }),
      });

      if (res.data) {
        setCreatedOrder(res.data);
        clearCart();
      }
    } catch (err) {
      setError(formatApiError(err, "Gagal membuat pesanan."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = (val: string, kind: "code" | "acc") => {
    navigator.clipboard.writeText(val);
    if (kind === "code") {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } else {
      setCopiedAccount(true);
      setTimeout(() => setCopiedAccount(false), 1800);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-white">
      <Navbar storeName={settings.storeName} />

      <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-8 sm:px-6 lg:px-10 lg:py-12">
        {createdOrder ? (
          <div className="mx-auto max-w-xl rounded-lg border border-[#E4E4E7] bg-white p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E4E7] pb-4">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.14em] text-[#71717A] uppercase">
                  Pembayaran Pesanan
                </p>
                <h1 className="mt-1 text-xl font-semibold tracking-tight text-[#18181B]">
                  Selesaikan Pembayaran
                </h1>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(createdOrder.orderCode, "code")}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#E4E4E7] bg-[#F8F8F9] px-3 py-1.5 text-xs font-semibold text-[#18181B] transition hover:bg-[#EFEFF1]"
              >
                <span>{createdOrder.orderCode}</span>
                {copiedCode ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-[#71717A]" />
                )}
              </button>
            </div>

            {/* Dynamic Payment Channel Selector */}
            {activeMethods.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2">
                {activeMethods.map((pm) => {
                  const selected = activeMethod?.id === pm.id;
                  return (
                    <button
                      key={pm.id}
                      type="button"
                      onClick={() => setSelectedMethodId(pm.id)}
                      className={`inline-flex flex-1 min-w-[140px] items-center justify-center gap-2 rounded-md border px-3 py-2 text-xs transition ${
                        selected
                          ? "border-[#18181B] bg-[#F4F4F5] font-semibold text-[#18181B]"
                          : "border-[#E4E4E7] bg-white font-medium text-[#52525B] hover:bg-[#F8F8F9]"
                      }`}
                    >
                      <MethodIcon type={pm.type} />
                      <span>{pm.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Selected Channel Details */}
            {activeMethod && (
              <div className="mt-4 flex flex-col items-center rounded-lg bg-[#F8F8F9] p-6 text-center">
                <p className="text-xs font-semibold text-[#18181B]">{activeMethod.label}</p>

                {activeMethod.qrImageUrl && (
                  <img
                    src={activeMethod.qrImageUrl}
                    alt={activeMethod.label}
                    className="mt-3 w-56 max-w-full rounded-md border border-[#E5E5E5] bg-white p-2"
                  />
                )}

                {activeMethod.accountNumber && (
                  <div className="mt-3 w-full max-w-sm rounded-md border border-[#E5E5E5] bg-white p-4 text-left">
                    <p className="text-[11px] font-medium text-[#666666]">
                      {activeMethod.type === "EWALLET"
                        ? "Nomor E-Wallet / HP"
                        : "Nomor Rekening / Tujuan"}
                    </p>
                    <div className="mt-1.5 flex items-center justify-between gap-2 rounded bg-[#F7F7F7] px-3 py-2">
                      <span className="text-base font-bold tracking-wide text-[#111111]">
                        {activeMethod.accountNumber}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(activeMethod.accountNumber, "acc")}
                        className="inline-flex items-center gap-1 rounded bg-[#111111] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#2A2A2A]"
                      >
                        {copiedAccount ? (
                          <>
                            <Check className="h-3 w-3" /> Disalin
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" /> Salin
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {activeMethod.accountHolder && (
                  <p className="mt-2.5 text-xs text-[#666666]">
                    a.n. <strong className="text-[#111111]">{activeMethod.accountHolder}</strong>
                  </p>
                )}

                <p className="mt-4 text-xs text-[#666666]">Total yang harus dibayar</p>
                <p className="mt-0.5 text-2xl font-bold text-[#111111]">
                  {formatRupiah(createdOrder.totalAmount)}
                </p>
                <p className="mt-2 text-[11px] text-[#666666]">
                  Stok diamankan setelah pembayaran diverifikasi oleh Admin.
                </p>
              </div>
            )}

            {/* Order Items Summary */}
            <div className="mt-5 rounded-md border border-[#E5E5E5] bg-white p-4">
              <p className="text-xs font-semibold text-[#666666]">
                Ringkasan Pesanan ({createdOrder.items.length} item)
              </p>
              <ul className="mt-2.5 space-y-2 text-xs">
                {createdOrder.items.map((item) => (
                  <li key={item.id} className="flex items-center justify-between text-[#444444]">
                    <span>
                      {item.productName}{" "}
                      <span className="text-[#888888]">
                        ({item.size}) x{item.quantity}
                      </span>
                    </span>
                    <span className="font-semibold text-[#111111]">
                      {formatRupiah(item.price * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>
              {typeof createdOrder.shippingCost === "number" && createdOrder.shippingCost > 0 && (
                <div className="mt-2.5 flex items-center justify-between border-t border-[#EFEFF1] pt-2.5 text-xs text-[#52525B]">
                  <span>Ongkos Kirim</span>
                  <span className="font-semibold text-[#18181B]">
                    {formatRupiah(createdOrder.shippingCost)}
                  </span>
                </div>
              )}
            </div>

            <div className="mt-6 space-y-3">
              <a
                href={buildWhatsAppPaymentUrl({
                  adminWhatsapp: settings.whatsappNumber,
                  storeName: settings.storeName,
                  orderCode: createdOrder.orderCode,
                  customerName: createdOrder.customerName,
                  customerWhatsapp: createdOrder.customerWhatsapp,
                  shippingAddress: createdOrder.shippingAddress,
                  notes: createdOrder.notes,
                  shippingCost: createdOrder.shippingCost,
                  totalAmount: createdOrder.totalAmount,
                  paymentMethod: activeMethod?.label || "QRIS",
                  items: createdOrder.items,
                })}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-md bg-[#16A34A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#15803D]"
              >
                <MessageCircle className="h-4 w-4" />
                Kirim Bukti Bayar via WhatsApp
                <ExternalLink className="h-3.5 w-3.5" />
              </a>

              <Link
                href={`/track?code=${encodeURIComponent(createdOrder.orderCode)}`}
                className="flex w-full items-center justify-center gap-2 rounded-md border border-[#E4E4E7] bg-white px-5 py-2.5 text-sm font-medium text-[#18181B] transition hover:bg-[#F4F4F5]"
              >
                <PackageSearch className="h-4 w-4" />
                Lacak Status Pesanan Ini
              </Link>
            </div>
          </div>
        ) : items.length === 0 ? (
          <div className="mx-auto max-w-md py-16 text-center">
            <ShoppingBag className="mx-auto h-10 w-10 text-[#D4D4D8]" />
            <h1 className="mt-4 text-lg font-semibold text-[#18181B]">Keranjang Masih Kosong</h1>
            <p className="mt-1 text-xs text-[#71717A]">
              Tambahkan produk ke keranjang terlebih dahulu sebelum checkout.
            </p>
            <Link
              href="/"
              className="mt-6 inline-block rounded-md bg-[#18181B] px-6 py-2.5 text-xs font-semibold text-white transition hover:bg-[#27272A]"
            >
              Belanja Sekarang
            </Link>
          </div>
        ) : (
          <>
            <Link
              href="/"
              className="mb-8 inline-flex items-center gap-1.5 text-xs font-medium text-[#71717A] transition hover:text-[#18181B]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke Katalog
            </Link>

            <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-14">
              <form onSubmit={handleCheckout} className="lg:col-span-7">
                <p className="text-[11px] font-semibold tracking-[0.16em] text-[#71717A] uppercase">
                  Checkout
                </p>
                <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#18181B]">
                  Data Pengiriman
                </h1>
                <p className="mt-1 text-xs text-[#71717A]">
                  Tanpa perlu daftar akun. Anda langsung mendapatkan Kode Pesanan untuk memantau
                  pengiriman.
                </p>

                <Toast
                  toast={error ? { message: error, tone: "error" } : null}
                  onClose={() => setError("")}
                />

                <div className="mt-6 space-y-5">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-[#3F3F46]">
                        Nama Lengkap *
                      </label>
                      <input
                        type="text"
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Contoh: Raka Pratama"
                        className="w-full rounded-md border border-[#E4E4E7] bg-white px-3.5 py-2.5 text-sm text-[#18181B] focus:border-[#71717A] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-[#3F3F46]">
                        Nomor WhatsApp Aktif *
                      </label>
                      <input
                        type="tel"
                        inputMode="tel"
                        pattern="^(\+62|62|0)[0-9]{8,13}$"
                        required
                        minLength={9}
                        maxLength={16}
                        value={customerWhatsapp}
                        onChange={(e) => setCustomerWhatsapp(sanitizePhoneInput(e.target.value, 16))}
                        placeholder="081234567890"
                        className="w-full rounded-md border border-[#E4E4E7] bg-white px-3.5 py-2.5 text-sm text-[#18181B] focus:border-[#71717A] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="border-t border-[#E4E4E7] pt-5">
                    <RegionAddressField
                      province={province}
                      city={city}
                      district={district}
                      postalCode={postalCode}
                      addressDetail={addressDetail}
                      onProvinceChange={setProvince}
                      onCityChange={setCity}
                      onDistrictChange={setDistrict}
                      onPostalCodeChange={setPostalCode}
                      onAddressDetailChange={setAddressDetail}
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#3F3F46]">
                      Catatan (Opsional)
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Misal: titip ke satpam / request packing kado"
                      className="w-full rounded-md border border-[#E4E4E7] bg-white px-3.5 py-2.5 text-sm text-[#18181B] focus:border-[#71717A] focus:outline-none"
                    />
                  </div>

                  {activeMethods.length > 0 && (
                    <div className="border-t border-[#E4E4E7] pt-5">
                      <label className="mb-2 block text-xs font-semibold text-[#3F3F46]">
                        Metode Pembayaran
                      </label>
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                        {activeMethods.map((pm) => {
                          const selected = activeMethod?.id === pm.id;
                          return (
                            <button
                              key={pm.id}
                              type="button"
                              onClick={() => setSelectedMethodId(pm.id)}
                              className={`inline-flex items-center justify-center gap-2 rounded-md border px-3 py-2.5 text-xs transition ${
                                selected
                                  ? "border-[#18181B] bg-[#F4F4F5] font-semibold text-[#18181B]"
                                  : "border-[#E4E4E7] bg-white font-medium text-[#52525B] hover:bg-[#F8F8F9]"
                              }`}
                            >
                              <MethodIcon type={pm.type} />
                              <span className="truncate">{pm.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting || !isCheckoutFormValid}
                  className="mt-7 w-full rounded-md bg-[#18181B] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#27272A] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {submitting
                    ? "Memproses Pesanan..."
                    : `Buat Pesanan (${activeMethod?.label || "Bayar"})`}
                </button>
              </form>

              <div className="h-fit rounded-lg bg-[#F8F8F9] p-6 sm:p-8 lg:sticky lg:top-24 lg:col-span-5">
                <h2 className="text-sm font-semibold text-[#18181B]">Ringkasan Keranjang</h2>
                <ul className="mt-4 divide-y divide-[#E4E4E7]">
                  {items.map((item) => (
                    <li
                      key={`${item.productId}-${item.skuId || item.size}`}
                      className="flex items-center gap-3.5 py-3.5"
                    >
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="h-16 w-14 shrink-0 rounded-sm bg-[#F4F4F5] object-cover"
                      />
                      <div className="flex-1">
                        <p className="line-clamp-1 text-xs font-semibold text-[#111111]">
                          {item.name}
                        </p>
                        <p className="text-xs text-[#666666]">
                          {item.color && item.color !== "Standard" ? `${item.color} / ` : ""}
                          Size {item.size} • x{item.quantity}
                        </p>
                      </div>
                      <p className="text-xs font-semibold text-[#111111]">
                        {formatRupiah(item.price * item.quantity)}
                      </p>
                    </li>
                  ))}
                </ul>

                <div className="mt-4 space-y-2.5 border-t border-[#E4E4E7] pt-4">
                  <div className="flex items-center justify-between text-xs text-[#71717A]">
                    <span>Metode Pembayaran</span>
                    <span className="font-semibold text-[#18181B]">
                      {activeMethod?.label || "-"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs text-[#71717A]">
                    <span>Subtotal Produk</span>
                    <span className="font-semibold tabular-nums text-[#18181B]">
                      {formatRupiah(totalPrice)}
                    </span>
                  </div>

                  {shippingConfig.enabled ? (
                    <div className="flex items-center justify-between gap-2 text-xs text-[#71717A]">
                      <span>
                        Ongkos Kirim
                        {shippingCalc.isReady && province && city ? (
                          <span className="block text-[10px] text-[#A1A1AA]">
                            Dari {shippingConfig.originCity}
                          </span>
                        ) : null}
                      </span>
                      <span
                        className={`font-semibold tabular-nums ${
                          shippingCalc.isFreeShipping
                            ? "text-emerald-700"
                            : shippingCalc.isReady
                            ? "text-[#18181B]"
                            : "text-[#A1A1AA]"
                        }`}
                      >
                        {!shippingCalc.isReady
                          ? "Pilih kota tujuan"
                          : shippingCalc.isFreeShipping
                          ? "Gratis Ongkir"
                          : formatRupiah(shippingCalc.cost)}
                      </span>
                    </div>
                  ) : null}

                  <div className="flex items-center justify-between border-t border-[#E4E4E7] pt-3">
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#18181B]">
                      <span>{shippingConfig.enabled ? "Total Pembayaran" : "Subtotal Produk"}</span>
                      {!shippingConfig.enabled && (
                        <span className="group relative inline-flex items-center">
                          <button
                            type="button"
                            aria-label="Informasi ongkos kirim"
                            className="inline-flex items-center text-[#888888] transition hover:text-[#111111] focus:outline-none"
                          >
                            <Info className="h-3.5 w-3.5" />
                          </button>
                          <span
                            role="tooltip"
                            className="pointer-events-none invisible absolute bottom-full left-1/2 z-30 mb-2 w-56 -translate-x-1/2 rounded-md bg-[#111111] px-3 py-2 text-[11px] font-normal leading-relaxed text-white opacity-0 shadow-lg transition group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100"
                          >
                            Total ini belum termasuk ongkos kirim. Ongkir ke alamat tujuan akan
                            dikonfirmasi Admin via WhatsApp.
                          </span>
                        </span>
                      )}
                    </span>
                    <span className="text-lg font-bold tabular-nums text-[#18181B]">
                      {formatRupiah(grandTotal)}
                    </span>
                  </div>

                  {shippingConfig.enabled && shippingConfig.freeShippingMinAmount > 0 && !shippingCalc.isFreeShipping && (
                    <p className="text-[11px] text-emerald-700">
                      Gratis ongkir untuk minimal belanja{" "}
                      {formatRupiah(shippingConfig.freeShippingMinAmount)}.
                    </p>
                  )}
                  {!shippingConfig.enabled && (
                    <p className="text-[11px] text-[#71717A]">* Belum termasuk ongkos kirim.</p>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </main>

      <Footer storeName={settings.storeName} />
    </div>
  );
}
