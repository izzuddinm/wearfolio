import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { BusinessError, NotFoundError } from "@/core/errors/app-error";
import { validateOrderTransition } from "./order-flow";

const CONFIRMED_STATUSES = new Set(["PROCESSING", "SHIPPED", "COMPLETED"]);

export interface OrderListFilters {
  q?: string;
  status?: string;
  stock?: "ALL" | "DEDUCTED" | "PENDING";
  from?: string; // YYYY-MM-DD (WIB)
  to?: string; // YYYY-MM-DD (WIB)
}

function buildOrderDateWhere(from?: string, to?: string): Prisma.DateTimeFilter | undefined {
  const filter: Prisma.DateTimeFilter = {};
  if (from && /^\d{4}-\d{2}-\d{2}$/.test(from)) {
    filter.gte = new Date(`${from}T00:00:00.000+07:00`);
  }
  if (to && /^\d{4}-\d{2}-\d{2}$/.test(to)) {
    filter.lte = new Date(`${to}T23:59:59.999+07:00`);
  }
  return Object.keys(filter).length > 0 ? filter : undefined;
}

export const orderRepository = {
  async findPaginated(page: number, pageSize: number, filters: OrderListFilters = {}) {
    const where: Prisma.OrderWhereInput = {};

    if (filters.status && filters.status !== "ALL") {
      where.status = filters.status;
    }

    if (filters.stock === "DEDUCTED") {
      where.stockDeducted = true;
    } else if (filters.stock === "PENDING") {
      where.stockDeducted = false;
    }

    const createdAt = buildOrderDateWhere(filters.from, filters.to);
    if (createdAt) {
      where.createdAt = createdAt;
    }

    const q = filters.q?.trim();
    if (q) {
      where.OR = [
        { orderCode: { contains: q, mode: "insensitive" } },
        { customerName: { contains: q, mode: "insensitive" } },
        { customerWhatsapp: { contains: q, mode: "insensitive" } },
        { trackingNumber: { contains: q, mode: "insensitive" } },
        { courier: { contains: q, mode: "insensitive" } },
      ];
    }

    const [items, totalCount] = await Promise.all([
      prisma.order.findMany({
        where,
        include: { items: true },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.order.count({ where }),
    ]);
    return { items, totalCount };
  },

  async getOverviewStats(from?: string, to?: string) {
    const createdAt = buildOrderDateWhere(from, to);
    const dateWhere: Prisma.OrderWhereInput = createdAt ? { createdAt } : {};

    const [newOrders, toShip, revenueAgg, recentOrders] = await Promise.all([
      prisma.order.count({ where: { ...dateWhere, status: "PENDING_PAYMENT" } }),
      prisma.order.count({ where: { ...dateWhere, status: "PROCESSING" } }),
      prisma.order.aggregate({
        where: { ...dateWhere, status: { not: "CANCELLED" } },
        _sum: { totalAmount: true },
      }),
      prisma.order.findMany({
        where: dateWhere,
        take: 5,
        orderBy: { createdAt: "desc" },
        include: { items: true },
      }),
    ]);

    return {
      newOrders,
      toShip,
      revenue: revenueAgg._sum.totalAmount ?? 0,
      recentOrders,
    };
  },

  async findByOrderCode(orderCode: string) {
    const upper = orderCode.trim().toUpperCase();
    const include = {
      items: {
        include: {
          product: {
            select: { slug: true, isActive: true, spuCode: true },
          },
        },
      },
    };
    // Fast path: indexed unique lookup (orderCode is stored uppercase)
    const exact = await prisma.order.findUnique({
      where: { orderCode: upper },
      include,
    });
    if (exact) return exact;

    return prisma.order.findFirst({
      where: { orderCode: { equals: upper, mode: "insensitive" } },
      include,
    });
  },

  /**
   * Atomically updates order status + tracking number while synchronizing inventory at BOTH SKU & Product level:
   * - Unconfirmed -> Confirmed: verifies real-time SKU stock >= qty and decrements SKU + Product stock atomically.
   * - Confirmed -> Cancelled/Pending: restores SKU + Product stock atomically.
   */
  async updateWithInventorySync(params: {
    id: string;
    nextStatus?: string;
    nextCourier?: string | null;
    nextTracking?: string | null;
  }) {
    const order = await prisma.$transaction(async (tx) => {
      const existing = await tx.order.findUnique({
        where: { id: params.id },
        include: { items: true },
      });

      if (!existing) {
        throw new NotFoundError("ORDER_NOT_FOUND", "Pesanan tidak ditemukan.");
      }

      const targetStatus = params.nextStatus ?? existing.status;
      const effectiveCourier =
        params.nextCourier !== undefined ? params.nextCourier : existing.courier;
      const effectiveTracking =
        params.nextTracking !== undefined ? params.nextTracking : existing.trackingNumber;

      const flowError = validateOrderTransition({
        currentStatus: existing.status,
        targetStatus,
        courier: effectiveCourier,
        trackingNumber: effectiveTracking,
      });
      if (flowError) {
        throw new BusinessError("INVALID_ORDER_STATUS", flowError, 422);
      }

      const shouldBeDeducted = CONFIRMED_STATUSES.has(targetStatus);
      let stockDeducted = existing.stockDeducted;

      const affectedProductIds = new Set<string>();

      if (shouldBeDeducted && !existing.stockDeducted) {
        for (const item of existing.items) {
          if (item.skuId) {
            const res = await tx.productSku.updateMany({
              where: { id: item.skuId, stock: { gte: item.quantity } },
              data: { stock: { decrement: item.quantity } },
            });
            if (res.count === 0) {
              const curr = await tx.productSku.findUnique({
                where: { id: item.skuId },
                select: { skuCode: true, stock: true },
              });
              throw new BusinessError(
                "INSUFFICIENT_STOCK",
                `Stok SKU ${curr?.skuCode ?? item.skuCode ?? item.productName} tidak mencukupi (tersisa ${curr?.stock ?? 0}, dibutuhkan ${item.quantity}).`,
                422
              );
            }
            if (item.productId) affectedProductIds.add(item.productId);
          } else if (item.productId) {
            const res = await tx.product.updateMany({
              where: { id: item.productId, stock: { gte: item.quantity } },
              data: { stock: { decrement: item.quantity } },
            });
            if (res.count === 0) {
              const curr = await tx.product.findUnique({
                where: { id: item.productId },
                select: { name: true, stock: true },
              });
              throw new BusinessError(
                "INSUFFICIENT_STOCK",
                `Stok "${curr?.name ?? item.productName}" tidak mencukupi (tersisa ${curr?.stock ?? 0}, dibutuhkan ${item.quantity}).`,
                422
              );
            }
          }
        }
        stockDeducted = true;
      }

      if (!shouldBeDeducted && existing.stockDeducted) {
        for (const item of existing.items) {
          if (item.skuId) {
            await tx.productSku.updateMany({
              where: { id: item.skuId },
              data: { stock: { increment: item.quantity } },
            });
            if (item.productId) affectedProductIds.add(item.productId);
          } else if (item.productId) {
            await tx.product.updateMany({
              where: { id: item.productId },
              data: { stock: { increment: item.quantity } },
            });
          }
        }
        stockDeducted = false;
      }

      // Resync Product.stock aggregate from its SKUs in parallel
      if (affectedProductIds.size > 0) {
        await Promise.all(
          Array.from(affectedProductIds).map(async (prodId) => {
            const agg = await tx.productSku.aggregate({
              where: { productId: prodId },
              _sum: { stock: true },
            });
            await tx.product.updateMany({
              where: { id: prodId },
              data: { stock: agg._sum.stock ?? 0 },
            });
          })
        );
      }

      const updatedOrder = await tx.order.update({
        where: { id: params.id },
        data: {
          status: targetStatus,
          stockDeducted,
          ...(params.nextCourier !== undefined ? { courier: params.nextCourier } : {}),
          ...(params.nextTracking !== undefined ? { trackingNumber: params.nextTracking } : {}),
        },
        include: { items: true },
      });

      return { updatedOrder, affectedIds: Array.from(affectedProductIds) };
    });

    // Only fetch products whose stock actually changed (0 extra queries when just updating resi/courier!)
    const updatedProducts =
      order.affectedIds.length > 0
        ? await prisma.product.findMany({
            where: { id: { in: order.affectedIds } },
            include: { skus: { orderBy: { createdAt: "asc" } }, categoryRef: true },
          })
        : [];
    return { order: order.updatedOrder, updatedProducts };
  },
};
