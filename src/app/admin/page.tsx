import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { FEATURES } from "@/lib/features";
import { settingsService } from "@/modules/settings/settings.service";
import {
  AdminDashboardClient,
  type AdminOrder,
  type AdminProduct,
  type AdminSettings,
} from "@/components/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  // Step 1: 0ms local JWT verification
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  // Step 2: Single parallel DB round-trip (session check + lightweight Beranda KPIs & top 5 lists)
  const [
    adminRecord,
    totalProducts,
    totalOrders,
    newOrders,
    toShip,
    revenueAgg,
    recentOrders,
    lowStockProducts,
    categoryCount,
    settings,
  ] = await Promise.all([
    prisma.adminUser.findUnique({
      where: { id: session.sub },
      select: { activeSessionId: true, role: true },
    }),
    prisma.product.count(),
    prisma.order.count(),
    prisma.order.count({ where: { status: "PENDING_PAYMENT" } }),
    prisma.order.count({ where: { status: "PROCESSING" } }),
    prisma.order.aggregate({
      where: { status: { not: "CANCELLED" } },
      _sum: { totalAmount: true },
    }),
    prisma.order.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      include: { items: true },
    }),
    prisma.product.findMany({
      where: { stock: { lte: 10 } },
      take: 5,
      orderBy: [{ stock: "asc" }, { createdAt: "desc" }],
      include: { skus: { orderBy: { createdAt: "asc" } } },
    }),
    FEATURES.categories ? prisma.category.count() : Promise.resolve(0),
    settingsService.get(),
  ]);

  if (!adminRecord || adminRecord.role !== "SUPER_ADMIN") {
    redirect("/admin/login");
  }
  if (!adminRecord.activeSessionId || adminRecord.activeSessionId !== session.sid) {
    redirect("/admin/login?reason=replaced");
  }

  const serializedLowStock: AdminProduct[] = lowStockProducts.map((p) => ({
    id: p.id,
    spuCode: p.spuCode || "",
    slug: p.slug,
    name: p.name,
    category: p.category,
    categoryId: p.categoryId,
    price: p.price,
    stock: p.stock,
    sizes: p.sizes,
    description: p.description,
    imageUrl: p.imageUrl,
    images: p.images.length > 0 ? p.images : [p.imageUrl],
    isActive: p.isActive,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
    skus: p.skus.map((s) => ({
      id: s.id,
      skuCode: s.skuCode,
      color: s.color,
      size: s.size,
      price: s.price,
      stock: s.stock,
      imageUrl: s.imageUrl || "",
    })),
  }));

  const serializedRecentOrders: AdminOrder[] = recentOrders.map((o) => ({
    id: o.id,
    orderCode: o.orderCode,
    customerName: o.customerName,
    customerWhatsapp: o.customerWhatsapp,
    shippingAddress: o.shippingAddress,
    notes: o.notes,
    totalAmount: o.totalAmount,
    status: o.status,
    stockDeducted: o.stockDeducted,
    courier: o.courier,
    trackingNumber: o.trackingNumber,
    createdAt: o.createdAt.toISOString(),
    items: o.items,
  }));

  const initialSettings: AdminSettings = settings;

  return (
    <AdminDashboardClient
      adminName={session.name}
      adminEmail={session.email}
      initialKpis={{
        totalProducts,
        newOrders,
        toShip,
        revenue: revenueAgg._sum.totalAmount ?? 0,
      }}
      initialRecentOrders={serializedRecentOrders}
      initialTotalOrders={totalOrders}
      initialLowStockProducts={serializedLowStock}
      initialCategoryCount={categoryCount}
      initialSettings={initialSettings}
    />
  );
}
