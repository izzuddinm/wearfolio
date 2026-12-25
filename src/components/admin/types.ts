import type { ShippingConfig } from "@/lib/shipping";

export interface AdminProductSku {
  id?: string;
  skuCode: string;
  color: string;
  size: string;
  price: number;
  stock: number;
  imageUrl?: string | null;
}

export interface AdminProduct {
  id: string;
  spuCode: string;
  slug: string;
  name: string;
  category: string;
  categoryId: string | null;
  price: number;
  stock: number;
  sizes: string;
  description: string;
  imageUrl: string;
  images: string[];
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
  skus: AdminProductSku[];
}

export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
  productCount: number;
}

export interface AdminOrder {
  id: string;
  orderCode: string;
  customerName: string;
  customerWhatsapp: string;
  shippingAddress: string;
  notes: string | null;
  shippingCost?: number;
  totalAmount: number;
  status: string;
  stockDeducted: boolean;
  courier: string | null;
  trackingNumber: string | null;
  createdAt: string;
  items: {
    id: string;
    productId: string | null;
    skuId?: string | null;
    skuCode?: string | null;
    color?: string | null;
    productName: string;
    productImage: string;
    size: string;
    quantity: number;
    price: number;
  }[];
}

export interface AdminPaymentMethod {
  id: string;
  type: "QRIS" | "BANK_TRANSFER" | "EWALLET" | "OTHER";
  label: string;
  accountNumber: string;
  accountHolder: string;
  qrImageUrl: string;
  isActive: boolean;
}

export interface AdminSettings {
  storeName: string;
  whatsappNumber: string;
  qrisImageUrl: string;
  qrisMerchantName: string;
  bankName: string;
  bankAccountNumber: string;
  bankAccountHolder: string;
  paymentMethods: AdminPaymentMethod[];
  shippingConfig: ShippingConfig;
  aboutDescription: string;
  storeLocation: string;
  operationalHours: string;
  instagramHandle: string;
}

export type ActiveTab = "dashboard" | "products" | "categories" | "orders" | "settings";

export interface ProductFormSku {
  id?: string;
  skuCode: string;
  color: string;
  size: string;
  price: string;
  stock: string;
  imageUrl?: string;
}

export interface ProductFormState {
  spuCode: string;
  name: string;
  categoryId: string;
  category: string;
  description: string;
  images: string[];
  newImageUrl: string;
  isActive: boolean;
  skus: ProductFormSku[];
}

export interface AdminKpis {
  totalProducts: number;
  newOrders: number;
  toShip: number;
  revenue: number;
}

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_PRODUCT_IMAGES = 8;

export function makeSkuCode(spu: string, color: string, size: string) {
  const cleanSpu = (spu || "WF-SPU").trim().toUpperCase().replace(/\s+/g, "-");
  const c = (color || "STD").replace(/[^a-zA-Z0-9]/g, "").slice(0, 3).toUpperCase() || "STD";
  const s = (size || "M").trim().toUpperCase() || "M";
  return `${cleanSpu}-${c}-${s}`;
}
