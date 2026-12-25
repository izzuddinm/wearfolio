import { prisma } from "@/lib/prisma";
import { Validator } from "@/core/validation/validator";
import {
  DEFAULT_SHIPPING_CONFIG,
  parseShippingConfig,
  type ShippingConfig,
} from "@/lib/shipping";

export type { ShippingConfig };
export type PaymentMethodType = "QRIS" | "BANK_TRANSFER" | "EWALLET" | "OTHER";

export interface PaymentMethodItem {
  id: string;
  type: PaymentMethodType;
  label: string;
  accountNumber: string;
  accountHolder: string;
  qrImageUrl: string;
  isActive: boolean;
}

export const DEFAULT_PAYMENT_METHODS: PaymentMethodItem[] = [
  {
    id: "pm-qris",
    type: "QRIS",
    label: "QRIS All Payment",
    accountNumber: "",
    accountHolder: "WEARFOLIO OFFICIAL STORE",
    qrImageUrl: "/images/qris-default.svg",
    isActive: true,
  },
  {
    id: "pm-ewallet-gopay",
    type: "EWALLET",
    label: "GoPay / DANA",
    accountNumber: "085935362341",
    accountHolder: "WEARFOLIO OFFICIAL",
    qrImageUrl: "",
    isActive: true,
  },
];

export const DEFAULT_STORE_SETTINGS = {
  id: 1,
  storeName: "WEARFOLIO",
  whatsappNumber: "6285935362341",
  qrisImageUrl: "/images/qris-default.svg",
  qrisMerchantName: "WEARFOLIO OFFICIAL STORE",
  bankName: "",
  bankAccountNumber: "",
  bankAccountHolder: "",
  paymentMethods: DEFAULT_PAYMENT_METHODS,
  shippingConfig: DEFAULT_SHIPPING_CONFIG,
  aboutDescription:
    "WEARFOLIO menyediakan pakaian harian berkualitas dengan potongan rapi dan bahan yang nyaman dipakai seharian. Semua produk diproduksi dengan kontrol kualitas ketat dan pengiriman setiap hari.",
  storeLocation: "Jakarta, Indonesia",
  operationalHours: "Senin - Sabtu, 09.00 - 17.00 WIB",
  instagramHandle: "@wearfolio.id",
};

function parsePaymentMethods(raw: unknown): PaymentMethodItem[] {
  if (Array.isArray(raw) && raw.length > 0) {
    return raw
      .map((item, idx) => {
        const obj = (item ?? {}) as Record<string, unknown>;
        const rawType = String(obj.type || "OTHER").toUpperCase();
        const type: PaymentMethodType =
          rawType === "QRIS" ||
          rawType === "BANK_TRANSFER" ||
          rawType === "EWALLET" ||
          rawType === "OTHER"
            ? rawType
            : "OTHER";
        return {
          id: String(obj.id || `pm-${idx + 1}`),
          type,
          label: String(obj.label || "Metode Pembayaran").trim(),
          accountNumber: String(obj.accountNumber || "").trim(),
          accountHolder: String(obj.accountHolder || "").trim(),
          qrImageUrl: String(obj.qrImageUrl || "").trim(),
          isActive: obj.isActive !== undefined ? Boolean(obj.isActive) : true,
        };
      })
      .filter((m) => m.label.length > 0);
  }
  return DEFAULT_PAYMENT_METHODS;
}

let cachedSettings: (typeof DEFAULT_STORE_SETTINGS & { updatedAt?: Date }) | null = null;
let cachedSettingsAt = 0;
const SETTINGS_TTL_MS = 60_000;

export const settingsService = {
  async get() {
    if (cachedSettings && Date.now() - cachedSettingsAt < SETTINGS_TTL_MS) {
      return cachedSettings;
    }
    const row = await prisma.storeSetting.findUnique({ where: { id: 1 } });
    const resolved = row
      ? {
          ...row,
          paymentMethods: parsePaymentMethods(row.paymentMethods),
          shippingConfig: parseShippingConfig(row.shippingConfig),
        }
      : DEFAULT_STORE_SETTINGS;
    cachedSettings = resolved;
    cachedSettingsAt = Date.now();
    return resolved;
  },

  async update(rawBody: Record<string, unknown>) {
    const v = new Validator();
    const storeName = v.requireString("storeName", rawBody.storeName, "Nama toko", 2);
    const whatsappNumber = v.requirePhone(
      "whatsappNumber",
      rawBody.whatsappNumber,
      "Nomor WhatsApp Admin"
    );
    v.throwIfInvalid();

    const paymentMethods = parsePaymentMethods(rawBody.paymentMethods);
    const shippingConfig = parseShippingConfig(rawBody.shippingConfig);
    const primaryQris = paymentMethods.find((m) => m.type === "QRIS" && m.qrImageUrl);

    const data = {
      storeName,
      whatsappNumber,
      qrisImageUrl: primaryQris?.qrImageUrl || DEFAULT_STORE_SETTINGS.qrisImageUrl,
      qrisMerchantName: primaryQris?.accountHolder || DEFAULT_STORE_SETTINGS.qrisMerchantName,
      bankName: "",
      bankAccountNumber: "",
      bankAccountHolder: "",
      paymentMethods: paymentMethods as unknown as object,
      shippingConfig: shippingConfig as unknown as object,
      aboutDescription: String(
        rawBody.aboutDescription || DEFAULT_STORE_SETTINGS.aboutDescription
      ).trim(),
      storeLocation: String(
        rawBody.storeLocation || DEFAULT_STORE_SETTINGS.storeLocation
      ).trim(),
      operationalHours: String(
        rawBody.operationalHours || DEFAULT_STORE_SETTINGS.operationalHours
      ).trim(),
      instagramHandle: String(
        rawBody.instagramHandle || DEFAULT_STORE_SETTINGS.instagramHandle
      ).trim(),
    };

    const saved = await prisma.storeSetting.upsert({
      where: { id: 1 },
      update: data,
      create: { id: 1, ...data },
    });

    const result = {
      ...saved,
      paymentMethods: parsePaymentMethods(saved.paymentMethods),
      shippingConfig: parseShippingConfig(saved.shippingConfig),
    };
    cachedSettings = result;
    cachedSettingsAt = Date.now();
    return result;
  },
};
