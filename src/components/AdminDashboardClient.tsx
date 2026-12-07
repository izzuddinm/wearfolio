"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { LogOut, PanelLeftClose, PanelLeftOpen, Plus } from "lucide-react";
import { apiRequest, formatApiError } from "@/lib/api-client";
import { FEATURES } from "@/lib/features";
import { useIdleLogout } from "@/hooks/useIdleLogout";
import { AdminSidebar } from "./admin/AdminSidebar";
import { ConfirmModal } from "./ui/ConfirmModal";
import { Toast, type ToastState, type ToastTone } from "./ui/Toast";
import {
  DEFAULT_DATE_RANGE,
  resolveDateRangeBounds,
  type DateRangeValue,
} from "./ui/DateRangeFilter";
import { DashboardOverviewTab } from "./admin/DashboardOverviewTab";
import { ProductsTab } from "./admin/ProductsTab";
import { CategoriesTab } from "./admin/CategoriesTab";
import { OrdersTab } from "./admin/OrdersTab";
import { SettingsTab } from "./admin/SettingsTab";
import type {
  ActiveTab,
  AdminCategory,
  AdminKpis,
  AdminOrder,
  AdminProduct,
  AdminSettings,
  ProductFormState,
} from "./admin/types";

export type {
  AdminCategory,
  AdminOrder,
  AdminPaymentMethod,
  AdminProduct,
  AdminProductSku,
  AdminSettings,
} from "./admin/types";

// Only lazy-load heavy modals (tabs are imported statically for 0ms instant switching)
const ProductFormModal = dynamic(() =>
  import("./admin/ProductFormModal").then((m) => m.ProductFormModal)
);
const ProductDetailModal = dynamic(() =>
  import("./admin/ProductDetailModal").then((m) => m.ProductDetailModal)
);

const MOBILE_TABS: { id: ActiveTab; label: string }[] = [
  { id: "dashboard", label: "Beranda" },
  { id: "products", label: "Produk" },
  ...(FEATURES.categories ? [{ id: "categories" as ActiveTab, label: "Kategori" }] : []),
  { id: "orders", label: "Pesanan" },
  { id: "settings", label: "Toko" },
];

function normalizeProduct(p: AdminProduct): AdminProduct {
  return {
    ...p,
    spuCode: p.spuCode || "",
    images: p.images && p.images.length > 0 ? p.images : [p.imageUrl],
    skus: (p.skus || []).map((s) => ({
      ...s,
      imageUrl: s.imageUrl || "",
    })),
  };
}

function TabLoadingSkeleton() {
  return (
    <div className="space-y-3 rounded-lg border border-[#E5E5E5] bg-white p-6">
      <div className="flex items-center justify-between gap-4 border-b border-[#F0F0F0] pb-4">
        <div className="h-8 w-56 animate-pulse rounded bg-[#EFEFEF]" />
        <div className="flex gap-2">
          <div className="h-8 w-24 animate-pulse rounded bg-[#F4F4F4]" />
          <div className="h-8 w-24 animate-pulse rounded bg-[#F4F4F4]" />
        </div>
      </div>
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="h-12 w-full animate-pulse rounded bg-[#F7F7F7]" />
      ))}
    </div>
  );
}

export function AdminDashboardClient({
  adminName,
  adminEmail,
  initialKpis,
  initialRecentOrders,
  initialTotalOrders,
  initialLowStockProducts,
  initialCategoryCount,
  initialSettings,
}: {
  adminName: string;
  adminEmail: string;
  initialKpis: AdminKpis;
  initialRecentOrders: AdminOrder[];
  initialTotalOrders: number;
  initialLowStockProducts: AdminProduct[];
  initialCategoryCount: number;
  initialSettings: AdminSettings;
}) {
  const router = useRouter();
  useIdleLogout();

  const [activeTab, setActiveTab] = useState<ActiveTab>("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // Lazy-loaded tab datasets (Beranda renders immediately from lightweight SSR props!)
  const [products, setProducts] = useState<AdminProduct[]>(initialLowStockProducts);
  const [productsLoaded, setProductsLoaded] = useState(false);
  const [loadingProducts, setLoadingProducts] = useState(false);

  const [recentOrders, setRecentOrders] = useState<AdminOrder[]>(initialRecentOrders);
  const [prefetchedOrders, setPrefetchedOrders] = useState<{
    items: AdminOrder[];
    totalCount: number;
    totalPages: number;
  } | null>(null);
  const [overviewStats, setOverviewStats] = useState<{
    newOrders: number;
    toShip: number;
    revenue: number;
  }>({
    newOrders: initialKpis.newOrders,
    toShip: initialKpis.toShip,
    revenue: initialKpis.revenue,
  });
  const [globalPendingOrders, setGlobalPendingOrders] = useState<number>(initialKpis.newOrders);
  const [loadingOverview, setLoadingOverview] = useState(false);

  // Silent background prefetch of page 1 orders so opening "Pesanan & Resi" is instant
  useEffect(() => {
    let active = true;
    apiRequest<AdminOrder[]>("/api/orders?page=1&pageSize=10")
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res.data) ? res.data : [];
        setPrefetchedOrders({
          items: list,
          totalCount: res.paging?.totalCount ?? initialTotalOrders,
          totalPages: Math.max(1, res.paging?.totalPages ?? Math.ceil(initialTotalOrders / 10)),
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [initialTotalOrders]);

  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [categoriesLoaded, setCategoriesLoaded] = useState(false);
  const [loadingCategories, setLoadingCategories] = useState(false);

  const [settings, setSettings] = useState<AdminSettings>(initialSettings);

  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [togglingProductId, setTogglingProductId] = useState<string | null>(null);
  const [pendingToggleProduct, setPendingToggleProduct] = useState<AdminProduct | null>(null);
  const [pendingDeleteProduct, setPendingDeleteProduct] = useState<AdminProduct | null>(null);
  const [deletingProduct, setDeletingProduct] = useState(false);

  const showToast = useCallback((msg: string, tone?: ToastTone) => {
    const inferredTone: ToastTone =
      tone ?? (/^(gagal|error|tidak dapat|kesalahan)/i.test(msg.trim()) ? "error" : "success");
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message: msg, tone: inferredTone });
    toastTimerRef.current = setTimeout(() => setToast(null), 3500);
  }, []);

  // Shared cross-tab navigation filters
  const [productSearch, setProductSearch] = useState("");
  const [productCatFilter, setProductCatFilter] = useState("ALL");
  const [productStatusFilter, setProductStatusFilter] = useState<"ALL" | "ACTIVE" | "DRAFT">("ALL");
  const [productStockFilter, setProductStockFilter] = useState<"ALL" | "IN_STOCK" | "LOW" | "OUT">(
    "ALL"
  );
  const [selectedOrderForTab, setSelectedOrderForTab] = useState<AdminOrder | null>(
    initialRecentOrders[0] ?? null
  );
  const [orderStatusFilter, setOrderStatusFilter] = useState("ALL");
  const [dashboardDateRange, setDashboardDateRange] = useState<DateRangeValue>(DEFAULT_DATE_RANGE);

  // Product modal state
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [detailProduct, setDetailProduct] = useState<AdminProduct | null>(null);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [modalInitialForm, setModalInitialForm] = useState<ProductFormState>({
    spuCode: "",
    name: "",
    categoryId: "",
    category: "Umum",
    description: "",
    images: [],
    newImageUrl: "",
    isActive: true,
    skus: [{ skuCode: "", color: "", size: "", price: "", stock: "", imageUrl: "" }],
  });

  const ensureProductsLoaded = useCallback(async () => {
    if (productsLoaded || loadingProducts) return;
    setLoadingProducts(true);
    try {
      const res = await apiRequest<AdminProduct[]>("/api/products?all=true&page=1&pageSize=500");
      const list = Array.isArray(res.data) ? res.data : [];
      setProducts(list.map(normalizeProduct));
      setProductsLoaded(true);
    } catch (err) {
      showToast(formatApiError(err, "Gagal memuat daftar produk."), "error");
    } finally {
      setLoadingProducts(false);
    }
  }, [productsLoaded, loadingProducts, showToast]);

  const fetchOverview = useCallback(
    async (range: DateRangeValue) => {
      setLoadingOverview(true);
      try {
        const params = new URLSearchParams();
        const { from, to } = resolveDateRangeBounds(range);
        if (from) params.set("from", from);
        if (to) params.set("to", to);
        const qs = params.toString();
        const res = await apiRequest<{
          newOrders: number;
          toShip: number;
          revenue: number;
          recentOrders: AdminOrder[];
        }>(`/api/admin/overview${qs ? `?${qs}` : ""}`);
        if (res.data) {
          setOverviewStats({
            newOrders: res.data.newOrders,
            toShip: res.data.toShip,
            revenue: res.data.revenue,
          });
          setRecentOrders(res.data.recentOrders);
          if (range.preset === "ALL") {
            setGlobalPendingOrders(res.data.newOrders);
          }
        }
      } catch (err) {
        showToast(formatApiError(err, "Gagal memuat ringkasan pesanan."), "error");
      } finally {
        setLoadingOverview(false);
      }
    },
    [showToast]
  );

  const ensureCategoriesLoaded = useCallback(async () => {
    if (!FEATURES.categories || categoriesLoaded || loadingCategories) return;
    setLoadingCategories(true);
    try {
      const res = await apiRequest<
        (AdminCategory & { _count?: { products?: number } })[]
      >("/api/categories");
      const list = Array.isArray(res.data) ? res.data : [];
      setCategories(
        list.map((c) => ({
          id: c.id,
          name: c.name,
          slug: c.slug,
          description: c.description || "",
          sortOrder: c.sortOrder,
          productCount: c._count?.products ?? c.productCount ?? 0,
        }))
      );
      setCategoriesLoaded(true);
    } catch (err) {
      showToast(formatApiError(err, "Gagal memuat daftar kategori."), "error");
    } finally {
      setLoadingCategories(false);
    }
  }, [categoriesLoaded, loadingCategories, showToast]);

  // Trigger lazy fetch & reset scroll position when switching tabs
  useEffect(() => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
    if (activeTab === "products") {
      ensureProductsLoaded();
      if (FEATURES.categories) ensureCategoriesLoaded();
    } else if (activeTab === "categories" && FEATURES.categories) {
      ensureCategoriesLoaded();
    }
  }, [activeTab, ensureProductsLoaded, ensureCategoriesLoaded]);

  const kpis = useMemo<AdminKpis>(
    () => ({
      totalProducts: productsLoaded ? products.length : initialKpis.totalProducts,
      newOrders: overviewStats.newOrders,
      toShip: overviewStats.toShip,
      revenue: overviewStats.revenue,
    }),
    [productsLoaded, products.length, initialKpis.totalProducts, overviewStats]
  );

  const handleLogout = () => {
    setLogoutModalOpen(true);
  };

  const confirmLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      window.location.assign("/admin/login");
    } catch {
      setLoggingOut(false);
      router.push("/admin/login");
      router.refresh();
    }
  };

  const handleToggleProductActive = (product: AdminProduct) => {
    setPendingToggleProduct(product);
  };

  const confirmToggleProductActive = async () => {
    if (!pendingToggleProduct) return;
    const product = pendingToggleProduct;
    const nextActive = !product.isActive;
    setTogglingProductId(product.id);
    try {
      const res = await apiRequest<AdminProduct>(`/api/products/${product.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: nextActive }),
      });
      if (res.data) {
        const normalized = normalizeProduct(res.data);
        setProducts((prev) => prev.map((p) => (p.id === product.id ? normalized : p)));
        showToast(
          nextActive
            ? `"${product.name}" diaktifkan di toko publik.`
            : `"${product.name}" dinonaktifkan dari toko publik.`
        );
      }
      setPendingToggleProduct(null);
    } catch (err) {
      showToast(formatApiError(err, "Gagal mengubah status produk."), "error");
    } finally {
      setTogglingProductId(null);
    }
  };

  const openCreateProduct = () => {
    if (FEATURES.categories) ensureCategoriesLoaded();
    const defaultCat = categories[0];
    setEditingProductId(null);
    setModalInitialForm({
      spuCode: "",
      name: "",
      categoryId: FEATURES.categories ? defaultCat?.id || "" : "",
      category: FEATURES.categories ? defaultCat?.name || "Umum" : "Umum",
      description: "",
      images: [],
      newImageUrl: "",
      isActive: true,
      skus: [{ skuCode: "", color: "", size: "", price: "", stock: "", imageUrl: "" }],
    });
    setProductModalOpen(true);
  };

  const openEditProduct = (product: AdminProduct) => {
    if (FEATURES.categories) ensureCategoriesLoaded();
    setEditingProductId(product.id);
    setModalInitialForm({
      spuCode: product.spuCode || "",
      name: product.name,
      categoryId:
        product.categoryId || categories.find((c) => c.name === product.category)?.id || "",
      category: product.category,
      description: product.description,
      images: product.images.length > 0 ? product.images : [product.imageUrl],
      newImageUrl: "",
      isActive: product.isActive,
      skus:
        product.skus.length > 0
          ? product.skus.map((s) => ({
              id: s.id,
              skuCode: s.skuCode,
              color: s.color,
              size: s.size,
              price: String(s.price),
              stock: String(s.stock),
              imageUrl: s.imageUrl || "",
            }))
          : [
              {
                skuCode: "",
                color: "",
                size: "",
                price: String(product.price),
                stock: String(product.stock),
                imageUrl: "",
              },
            ],
    });
    setProductModalOpen(true);
  };

  const handleDeleteProduct = (product: AdminProduct) => {
    setPendingDeleteProduct(product);
  };

  const confirmDeleteProduct = async () => {
    if (!pendingDeleteProduct) return;
    const product = pendingDeleteProduct;
    setDeletingProduct(true);
    try {
      await apiRequest(`/api/products/${product.id}`, { method: "DELETE" });
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
      showToast(`Produk "${product.name}" berhasil dihapus.`);
      setPendingDeleteProduct(null);
    } catch (err) {
      showToast(formatApiError(err, "Gagal menghapus produk."), "error");
    } finally {
      setDeletingProduct(false);
    }
  };

  const handleJumpToProduct = (productId: string | null) => {
    if (!productId) return;
    const found = products.find((p) => p.id === productId);
    setProductCatFilter("ALL");
    setProductStatusFilter("ALL");
    setProductStockFilter("ALL");
    if (found) {
      setProductSearch(found.name);
      showToast(`Menampilkan produk: ${found.name}`);
    } else {
      setProductSearch("");
    }
    setActiveTab("products");
  };

  return (
    <div className="flex min-h-screen bg-[#F7F7F7]">
      <AdminSidebar
        storeName={settings.storeName}
        adminName={adminName}
        activeTab={activeTab}
        sidebarOpen={sidebarOpen}
        categoryCount={categoriesLoaded ? categories.length : initialCategoryCount}
        newOrdersCount={globalPendingOrders}
        onSelectTab={setActiveTab}
        onLogout={handleLogout}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-[76px] shrink-0 items-center justify-between border-b border-[#E5E5E5] bg-white px-4 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              title={sidebarOpen ? "Sembunyikan Sidebar" : "Tampilkan Sidebar"}
              aria-label={sidebarOpen ? "Sembunyikan Sidebar" : "Tampilkan Sidebar"}
              className="hidden rounded-md border border-[#E4E4E7] p-2 text-[#52525B] transition hover:bg-[#F4F4F5] hover:text-[#18181B] lg:inline-flex"
            >
              {sidebarOpen ? (
                <PanelLeftClose className="h-4 w-4" />
              ) : (
                <PanelLeftOpen className="h-4 w-4" />
              )}
            </button>
            <div>
              <h1 className="text-lg font-bold text-[#111111]">
                {activeTab === "dashboard" && "Beranda"}
                {activeTab === "products" && "Produk"}
                {activeTab === "categories" && "Kategori"}
                {activeTab === "orders" && "Pesanan & Resi"}
                {activeTab === "settings" && "Pengaturan Toko"}
              </h1>
              <p className="text-xs text-[#666666]">{adminEmail}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {activeTab === "products" && (
              <button
                onClick={openCreateProduct}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#111111] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2A2A2A]"
              >
                <Plus className="h-4 w-4" /> Tambah Produk
              </button>
            )}
            <button
              onClick={handleLogout}
              className="rounded-md border border-[#E5E5E5] p-2 text-[#666666] hover:bg-[#F7F7F7] lg:hidden"
              aria-label="Logout"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Mobile Tab Switcher */}
        <div className="sticky top-[76px] z-20 flex gap-1 border-b border-[#E5E5E5] bg-white px-4 py-2 lg:hidden">
          {MOBILE_TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 rounded-md py-2 text-xs transition ${
                activeTab === tab.id
                  ? "bg-[#F4F4F5] font-semibold text-[#18181B]"
                  : "font-medium text-[#71717A] hover:bg-[#FAFAFA]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <main className="w-full flex-1 p-4 sm:p-6 lg:p-8">
          <Toast toast={toast} onClose={() => setToast(null)} />

          {activeTab === "dashboard" && (
            <DashboardOverviewTab
              kpis={kpis}
              orders={recentOrders}
              products={products}
              dateRange={dashboardDateRange}
              loadingDateRange={loadingOverview}
              onDateRangeChange={(next) => {
                setDashboardDateRange(next);
                fetchOverview(next);
              }}
              onGoToProducts={(stockFilter = "ALL") => {
                setProductStockFilter(stockFilter);
                setActiveTab("products");
              }}
              onGoToOrders={(statusFilter = "ALL", order) => {
                setOrderStatusFilter(statusFilter);
                if (order) setSelectedOrderForTab(order);
                setActiveTab("orders");
              }}
              onEditProduct={openEditProduct}
            />
          )}

          {activeTab === "products" &&
            (loadingProducts && !productsLoaded ? (
              <TabLoadingSkeleton />
            ) : (
              <ProductsTab
                products={products}
                categories={categories}
                search={productSearch}
                catFilter={productCatFilter}
                statusFilter={productStatusFilter}
                stockFilter={productStockFilter}
                togglingProductId={togglingProductId}
                onSearchChange={setProductSearch}
                onCatFilterChange={setProductCatFilter}
                onStatusFilterChange={setProductStatusFilter}
                onStockFilterChange={setProductStockFilter}
                onToggleActive={handleToggleProductActive}
                onViewDetail={setDetailProduct}
                onEdit={openEditProduct}
                onDelete={handleDeleteProduct}
              />
            ))}

          {FEATURES.categories &&
            activeTab === "categories" &&
            (loadingCategories && !categoriesLoaded ? (
              <TabLoadingSkeleton />
            ) : (
              <CategoriesTab
                categories={categories}
                onCategoriesChange={setCategories}
                onToast={showToast}
              />
            ))}

          {activeTab === "orders" && (
            <OrdersTab
              prefetchedPage1={prefetchedOrders}
              initialTotalOrders={initialTotalOrders}
              products={products}
              initialSelectedOrder={selectedOrderForTab}
              statusFilter={orderStatusFilter}
              onStatusFilterChange={setOrderStatusFilter}
              onOrderUpdated={(updated) => {
                setRecentOrders((prev) =>
                  prev.map((o) => (o.id === updated.id ? updated : o))
                );
                setPrefetchedOrders((prev) =>
                  prev
                    ? {
                        ...prev,
                        items: prev.items.map((o) => (o.id === updated.id ? updated : o)),
                      }
                    : prev
                );
                fetchOverview(dashboardDateRange);
                if (dashboardDateRange.preset !== "ALL") {
                  apiRequest<{ newOrders: number }>("/api/admin/overview")
                    .then((res) => {
                      if (res.data) setGlobalPendingOrders(res.data.newOrders);
                    })
                    .catch(() => {});
                }
              }}
              onProductsChange={setProducts}
              onJumpToProduct={handleJumpToProduct}
              onToast={showToast}
            />
          )}

          {activeTab === "settings" && (
            <SettingsTab
              settings={settings}
              onSettingsChange={setSettings}
              onToast={showToast}
            />
          )}
        </main>
      </div>

      {detailProduct && (
        <ProductDetailModal
          product={detailProduct}
          onClose={() => setDetailProduct(null)}
          onEdit={(prod) => {
            setDetailProduct(null);
            openEditProduct(prod);
          }}
        />
      )}

      {productModalOpen && (
        <ProductFormModal
          key={editingProductId ?? "new"}
          editingProductId={editingProductId}
          initialForm={modalInitialForm}
          categories={categories}
          existingSpuCodes={products.map((p) => p.spuCode).filter(Boolean)}
          onClose={() => setProductModalOpen(false)}
          onSaved={(saved, isEdit) => {
            if (isEdit) {
              setProducts((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
              showToast("Produk & SKU berhasil diperbarui.");
            } else {
              setProducts((prev) => [saved, ...prev]);
              showToast("Produk baru beserta SKU berhasil ditambahkan.");
            }
            setProductModalOpen(false);
          }}
        />
      )}

      <ConfirmModal
        open={Boolean(pendingToggleProduct)}
        title={pendingToggleProduct?.isActive ? "Nonaktifkan Produk?" : "Aktifkan Produk?"}
        description={
          pendingToggleProduct?.isActive
            ? `Produk "${pendingToggleProduct.name}" akan disembunyikan dari halaman toko publik.`
            : `Produk "${pendingToggleProduct?.name ?? ""}" akan ditampilkan kembali di halaman toko publik.`
        }
        confirmLabel={pendingToggleProduct?.isActive ? "Ya, Nonaktifkan" : "Ya, Aktifkan"}
        tone={pendingToggleProduct?.isActive ? "danger" : "success"}
        loading={Boolean(togglingProductId)}
        onCancel={() => setPendingToggleProduct(null)}
        onConfirm={confirmToggleProductActive}
      />

      <ConfirmModal
        open={Boolean(pendingDeleteProduct)}
        title="Hapus Produk?"
        description={`Produk "${pendingDeleteProduct?.name ?? ""}" beserta seluruh varian SKU akan dihapus permanen dan tidak dapat dikembalikan.`}
        confirmLabel="Ya, Hapus"
        loadingLabel="Menghapus..."
        tone="danger"
        loading={deletingProduct}
        onCancel={() => setPendingDeleteProduct(null)}
        onConfirm={confirmDeleteProduct}
      />

      <ConfirmModal
        open={logoutModalOpen}
        title="Keluar dari Portal Admin?"
        description="Anda akan keluar dari sesi saat ini dan perlu masuk kembali untuk mengakses Portal Admin."
        confirmLabel="Ya, Keluar"
        loadingLabel="Keluar..."
        tone="danger"
        loading={loggingOut}
        icon={
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-red-600">
            <LogOut className="h-5 w-5" />
          </div>
        }
        onCancel={() => setLogoutModalOpen(false)}
        onConfirm={confirmLogout}
      />
    </div>
  );
}
