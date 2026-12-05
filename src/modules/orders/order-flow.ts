import type { OrderStatus } from "@/lib/format";

export const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING_PAYMENT: ["PENDING_PAYMENT", "PROCESSING", "CANCELLED"],
  PROCESSING: ["PROCESSING", "SHIPPED", "CANCELLED"],
  SHIPPED: ["SHIPPED", "COMPLETED"],
  COMPLETED: ["COMPLETED"],
  CANCELLED: ["CANCELLED"],
};

export const TERMINAL_ORDER_STATUSES = new Set<OrderStatus>(["COMPLETED", "CANCELLED"]);
export const SHIPPING_REQUIRED_STATUSES = new Set<OrderStatus>(["SHIPPED", "COMPLETED"]);
export const TRACKING_ALPHANUMERIC_REGEX = /^[A-Z0-9]{5,40}$/;

const STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "Menunggu Pembayaran",
  PROCESSING: "Diproses",
  SHIPPED: "Dikirim",
  COMPLETED: "Selesai",
  CANCELLED: "Dibatalkan",
};

export function isTerminalOrderStatus(status: string): boolean {
  return TERMINAL_ORDER_STATUSES.has(status as OrderStatus);
}

export function getAllowedNextStatuses(currentStatus: string): OrderStatus[] {
  return ALLOWED_ORDER_TRANSITIONS[currentStatus as OrderStatus] ?? ["PENDING_PAYMENT"];
}

export function validateOrderTransition(params: {
  currentStatus: string;
  targetStatus: string;
  courier: string | null;
  trackingNumber: string | null;
}): string | null {
  const { currentStatus, targetStatus } = params;
  const courier = (params.courier ?? "").trim();
  const tracking = (params.trackingNumber ?? "").trim().toUpperCase();

  if (isTerminalOrderStatus(currentStatus) && targetStatus !== currentStatus) {
    return `Pesanan yang sudah ${STATUS_LABELS[currentStatus as OrderStatus] ?? currentStatus} bersifat final dan tidak dapat diubah statusnya.`;
  }

  const allowed = getAllowedNextStatuses(currentStatus);
  if (!allowed.includes(targetStatus as OrderStatus)) {
    const fromLabel = STATUS_LABELS[currentStatus as OrderStatus] ?? currentStatus;
    const toLabel = STATUS_LABELS[targetStatus as OrderStatus] ?? targetStatus;
    return `Perubahan status dari "${fromLabel}" ke "${toLabel}" tidak diperbolehkan sesuai alur pesanan.`;
  }

  if (SHIPPING_REQUIRED_STATUSES.has(targetStatus as OrderStatus)) {
    if (courier.length < 2) {
      return `Nama kurir ekspedisi wajib diisi (minimal 2 karakter) untuk status "${STATUS_LABELS[targetStatus as OrderStatus]}".`;
    }
    if (!tracking) {
      return `Nomor resi pengiriman wajib diisi untuk status "${STATUS_LABELS[targetStatus as OrderStatus]}".`;
    }
    if (!TRACKING_ALPHANUMERIC_REGEX.test(tracking)) {
      return "Nomor resi hanya boleh berisi huruf dan angka tanpa spasi atau simbol (5 s.d. 40 karakter).";
    }
  } else if (tracking) {
    if (targetStatus === "PENDING_PAYMENT" || targetStatus === "CANCELLED") {
      return `Nomor resi tidak dapat diisi pada pesanan berstatus "${STATUS_LABELS[targetStatus as OrderStatus]}".`;
    }
    if (!TRACKING_ALPHANUMERIC_REGEX.test(tracking)) {
      return "Nomor resi hanya boleh berisi huruf dan angka tanpa spasi atau simbol (5 s.d. 40 karakter).";
    }
    if (courier.length < 2) {
      return "Nama kurir ekspedisi wajib diisi jika nomor resi dimasukkan.";
    }
  }

  return null;
}
