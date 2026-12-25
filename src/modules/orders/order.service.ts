import { prisma } from "@/lib/prisma";
import { BusinessError, NotFoundError } from "@/core/errors/app-error";
import { Validator } from "@/core/validation/validator";
import { generateOrderCode } from "@/lib/format";
import { calculateShippingCost } from "@/lib/shipping";
import { settingsService } from "@/modules/settings/settings.service";
import { orderRepository, type OrderListFilters } from "./order.repository";

const ALLOWED_STATUSES = [
  "PENDING_PAYMENT",
  "PROCESSING",
  "SHIPPED",
  "COMPLETED",
  "CANCELLED",
];

interface IncomingCartItem {
  productId: string;
  skuId?: string;
  size: string;
  quantity: number;
}

export const orderService = {
  list(page: number, pageSize: number, filters: OrderListFilters = {}) {
    return orderRepository.findPaginated(page, pageSize, filters);
  },

  overviewStats(from?: string, to?: string) {
    return orderRepository.getOverviewStats(from, to);
  },

  async trackByCode(rawCode: string | null) {
    const v = new Validator();
    const code = v.requireString("code", rawCode ?? "").toUpperCase();
    v.throwIfInvalid();

    const [order, settings] = await Promise.all([
      orderRepository.findByOrderCode(code),
      settingsService.get(),
    ]);
    if (!order) {
      throw new NotFoundError(
        "ORDER_NOT_FOUND",
        `Pesanan dengan kode "${code}" tidak ditemukan.`
      );
    }

    return { order, settings };
  },

  async checkout(rawBody: Record<string, unknown>) {
    const v = new Validator();
    const customerName = v.requireString("customerName", rawBody.customerName, "Nama lengkap", 2);
    const customerWhatsapp = v.requirePhone("customerWhatsapp", rawBody.customerWhatsapp, "Nomor WhatsApp");
    const shippingAddress = v.requireString("shippingAddress", rawBody.shippingAddress, "Alamat pengiriman", 8);
    const items = v.requireNonEmptyArray<IncomingCartItem>("items", rawBody.items);
    v.throwIfInvalid();

    const notes = typeof rawBody.notes === "string" ? rawBody.notes.trim() : "";
    const shippingProvince = typeof rawBody.province === "string" ? rawBody.province.trim() : "";
    const shippingCity = typeof rawBody.city === "string" ? rawBody.city.trim() : "";
    const productIds = Array.from(new Set(items.map((i) => i.productId)));
    const [dbProducts, storeSettings] = await Promise.all([
      prisma.product.findMany({
        where: { id: { in: productIds }, isActive: true },
        include: { skus: true },
      }),
      settingsService.get(),
    ]);

    const productMap = new Map(dbProducts.map((p) => [p.id, p]));
    let subtotalAmount = 0;

    const preparedItems: {
      productId: string;
      skuId: string | null;
      skuCode: string | null;
      color: string | null;
      productName: string;
      productImage: string;
      size: string;
      quantity: number;
      price: number;
    }[] = [];

    for (const item of items) {
      const product = productMap.get(item.productId);
      const qty = Math.max(1, Math.round(Number(item.quantity) || 1));
      if (!product) {
        throw new NotFoundError(
          "PRODUCT_NOT_FOUND",
          "Salah satu produk di keranjang sudah tidak tersedia."
        );
      }

      const matchedSku = item.skuId
        ? product.skus.find((s) => s.id === item.skuId)
        : product.skus.find((s) => s.size.toUpperCase() === String(item.size || "").toUpperCase());

      if (matchedSku) {
        if (matchedSku.stock < qty) {
          throw new BusinessError(
            "INSUFFICIENT_STOCK",
            `Stok ${product.name} (${matchedSku.color} / ${matchedSku.size}) tidak mencukupi (tersisa ${matchedSku.stock}).`,
            422
          );
        }
        subtotalAmount += matchedSku.price * qty;
        preparedItems.push({
          productId: product.id,
          skuId: matchedSku.id,
          skuCode: matchedSku.skuCode,
          color: matchedSku.color,
          productName: product.name,
          productImage: matchedSku.imageUrl || product.imageUrl,
          size: matchedSku.size,
          quantity: qty,
          price: matchedSku.price,
        });
      } else {
        if (product.stock < qty) {
          throw new BusinessError(
            "INSUFFICIENT_STOCK",
            `Stok ${product.name} tidak mencukupi (tersisa ${product.stock}).`,
            422
          );
        }
        subtotalAmount += product.price * qty;
        preparedItems.push({
          productId: product.id,
          skuId: null,
          skuCode: null,
          color: null,
          productName: product.name,
          productImage: product.imageUrl,
          size: String(item.size || "M").trim(),
          quantity: qty,
          price: product.price,
        });
      }
    }

    const shippingCalc = calculateShippingCost(storeSettings.shippingConfig, {
      province: shippingProvince,
      city: shippingCity,
      subtotal: subtotalAmount,
    });
    const shippingCost = shippingCalc.isReady ? shippingCalc.cost : 0;
    const totalAmount = subtotalAmount + shippingCost;

    // Generate unique alphanumeric-only orderCode with collision retry
    for (let attempt = 0; attempt < 3; attempt++) {
      const orderCode = generateOrderCode();
      try {
        return await prisma.order.create({
          data: {
            orderCode,
            customerName,
            customerWhatsapp,
            shippingAddress,
            notes: notes || null,
            shippingCost,
            totalAmount,
            status: "PENDING_PAYMENT",
            stockDeducted: false,
            items: { create: preparedItems },
          },
          include: { items: true },
        });
      } catch (err) {
        const isUniqueViolation =
          typeof err === "object" &&
          err !== null &&
          "code" in err &&
          (err as { code?: string }).code === "P2002";
        if (!isUniqueViolation || attempt === 2) throw err;
      }
    }

    throw new BusinessError("INTERNAL_SERVER_ERROR", "Gagal membuat kode pesanan unik.", 500);
  },

  async updateByAdmin(id: string, rawBody: Record<string, unknown>) {
    const v = new Validator();
    const nextStatus =
      rawBody.status !== undefined ? String(rawBody.status).trim() : undefined;

    if (nextStatus !== undefined && !ALLOWED_STATUSES.includes(nextStatus)) {
      v.addError("status", `must be one of: ${ALLOWED_STATUSES.join(", ")}`);
    }
    v.throwIfInvalid();

    const nextCourier =
      rawBody.courier !== undefined ? String(rawBody.courier).trim() || null : undefined;
    const nextTracking =
      rawBody.trackingNumber !== undefined
        ? String(rawBody.trackingNumber).trim().toUpperCase() || null
        : undefined;

    return orderRepository.updateWithInventorySync({
      id,
      nextStatus,
      nextCourier,
      nextTracking,
    });
  },
};
