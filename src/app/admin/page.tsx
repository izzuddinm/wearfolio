import { redirect } from "next/navigation";
import { verifyActiveAdminSession } from "@/modules/auth/auth.service";
import { prisma } from "@/lib/prisma";
import { FEATURES } from "@/lib/features";
import { categoryService } from "@/modules/categories/category.service";
import { settingsService } from "@/modules/settings/settings.service";
import {
  AdminDashboardClient,
  type AdminCategory,
  type AdminOrder,
  type AdminProduct,
  type AdminSettings,
} from "@/components/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const { session, reason } = await verifyActiveAdminSession();
  if (!session) {
    redirect(reason === "replaced" ? "/admin/login?reason=replaced" : "/admin/login");
  }

  const [products, categories, orders, settings] = await Promise.all([
    prisma.product.findMany({
      include: { skus: { orderBy: { createdAt: "asc" } } },
      orderBy: { createdAt: "desc" },
    }),
    FEATURES.categories ? categoryService.list() : Promise.resolve([]),
    prisma.order.findMany({
      include: { items: true },
      orderBy: { createdAt: "desc" },
    }),
    settingsService.get(),
  ]);

  const serializedProducts: AdminProduct[] = products.map((p) => ({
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

  const serializedCategories: AdminCategory[] = categories.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description || "",
    sortOrder: c.sortOrder,
    productCount: c._count.products,
  }));

  const serializedOrders: AdminOrder[] = orders.map((o) => ({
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
      initialProducts={serializedProducts}
      initialCategories={serializedCategories}
      initialOrders={serializedOrders}
      initialSettings={initialSettings}
    />
  );
}
