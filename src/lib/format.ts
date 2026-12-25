export const PRODUCT_CATEGORIES = ["Kaos", "Kemeja", "Hoodie", "Outerwear"] as const;

export type OrderStatus =
  | "PENDING_PAYMENT"
  | "PROCESSING"
  | "SHIPPED"
  | "COMPLETED"
  | "CANCELLED";

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; description: string; badgeClass: string; stepIndex: number }
> = {
  PENDING_PAYMENT: {
    label: "Menunggu Pembayaran",
    description: "Silakan scan QRIS dan kirim bukti bayar via WhatsApp.",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
    stepIndex: 0,
  },
  PROCESSING: {
    label: "Diproses",
    description: "Pembayaran telah diverifikasi. Pesanan sedang dikemas.",
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
    stepIndex: 1,
  },
  SHIPPED: {
    label: "Dikirim",
    description: "Paket telah diserahkan ke ekspedisi dan sedang dalam perjalanan.",
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
    stepIndex: 2,
  },
  COMPLETED: {
    label: "Selesai",
    description: "Pesanan telah diterima oleh pelanggan. Terima kasih!",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    stepIndex: 3,
  },
  CANCELLED: {
    label: "Dibatalkan",
    description: "Pesanan dibatalkan.",
    badgeClass: "bg-red-50 text-red-700 border-red-200",
    stepIndex: -1,
  },
};

export const ORDER_TRACKING_STEPS: { key: OrderStatus; label: string }[] = [
  { key: "PENDING_PAYMENT", label: "Menunggu Bayar" },
  { key: "PROCESSING", label: "Diproses" },
  { key: "SHIPPED", label: "Dikirim" },
  { key: "COMPLETED", label: "Selesai" },
];

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateTimeId(isoDate?: string | null): string {
  if (!isoDate) return "-";
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "-";
  return `${new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(date)} WIB`;
}

export function formatDateShortId(isoDate?: string | null): string {
  if (!isoDate) return "-";
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export function generateOrderCode(): string {
  const now = new Date();
  const y = String(now.getFullYear()).slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let rand = "";
  for (let i = 0; i < 6; i++) {
    rand += chars[Math.floor(Math.random() * chars.length)];
  }
  return `WF${y}${m}${d}${rand}`;
}

export function normalizeWhatsappNumber(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("0")) {
    return `62${digits.slice(1)}`;
  }
  return digits;
}

export function buildWhatsAppPaymentUrl(params: {
  adminWhatsapp: string;
  storeName?: string;
  orderCode: string;
  customerName: string;
  customerWhatsapp?: string;
  shippingAddress?: string;
  notes?: string | null;
  shippingCost?: number;
  totalAmount: number;
  paymentMethod?: string;
  items: {
    productName: string;
    skuCode?: string | null;
    color?: string | null;
    size: string;
    quantity: number;
    price: number;
  }[];
}): string {
  const phone = normalizeWhatsappNumber(params.adminWhatsapp);
  const store = params.storeName || "WEARFOLIO";
  const methodLabel =
    params.paymentMethod === "TRANSFER"
      ? "Transfer Bank"
      : params.paymentMethod || "QRIS";
  const itemLines = params.items
    .map((item, idx) => {
      const variantParts = [
        item.skuCode ? `SKU: ${item.skuCode}` : null,
        item.color && item.color !== "Standard" ? `Warna: ${item.color}` : null,
        `Ukuran: ${item.size}`,
        `Qty: ${item.quantity}`,
        `Subtotal: ${formatRupiah(item.price * item.quantity)}`,
      ].filter(Boolean);
      return `${idx + 1}. ${item.productName}\n   ${variantParts.join(" | ")}`;
    })
    .join("\n");

  const lines = [
    `Halo Admin ${store},`,
    `Saya sudah melakukan pembayaran untuk pesanan berikut:`,
    ``,
    `--- DATA PESANAN ---`,
    `Kode Pesanan : ${params.orderCode}`,
    `Metode Bayar : ${methodLabel}`,
    ...(typeof params.shippingCost === "number" && params.shippingCost > 0
      ? [
          `Subtotal Produk : ${formatRupiah(Math.max(0, params.totalAmount - params.shippingCost))}`,
          `Ongkos Kirim : ${formatRupiah(params.shippingCost)}`,
        ]
      : []),
    `Total Bayar : ${formatRupiah(params.totalAmount)}`,
    ``,
    `--- DATA PENERIMA ---`,
    `Nama : ${params.customerName}`,
    ...(params.customerWhatsapp ? [`No. WhatsApp : ${params.customerWhatsapp}`] : []),
    ...(params.shippingAddress ? [`Alamat : ${params.shippingAddress}`] : []),
    ...(params.notes ? [`Catatan : ${params.notes}`] : []),
    ``,
    `--- DETAIL PRODUK ---`,
    itemLines,
    ``,
    `Berikut saya lampirkan bukti pembayarannya. Mohon dicek dan diproses ya, terima kasih!`,
  ];

  return `https://wa.me/${phone}?text=${encodeURIComponent(lines.join("\n"))}`;
}
