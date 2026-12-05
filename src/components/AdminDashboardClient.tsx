"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Check, LogOut, PanelLeftClose, PanelLeftOpen, Plus } from "lucide-react";
import { apiRequest, formatApiError } from "@/lib/api-client";
import { FEATURES } from "@/lib/features";
import { useIdleLogout } from "@/hooks/useIdleLogout";
import { AdminSidebar } from "./admin/AdminSidebar";
import { ConfirmModal } from "./ui/ConfirmModal";
import { DashboardOverviewTab } from "./admin/DashboardOverviewTab";
import { ProductsTab } from "./admin/ProductsTab";
import { CategoriesTab } from "./admin/CategoriesTab";
import { OrdersTab } from "./admin/OrdersTab";
import { SettingsTab } from "./admin/SettingsTab";
import type {
  ActiveTab,
  AdminCategory,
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

// Only lazy-load the ProductFormModal (tabs are imported statically for 0ms instant switching)
const ProductFormModal = dynamic(() =>
  import("./admin/ProductFormModal").then((m) => m.ProductFormModal)
);

const MOBILE_TABS: { id: ActiveTab; label: string }[] = [
  { id: "dashboard", label: "Beranda" },
  { id: "products", label: "Produk" },
  ...(FEATURES.categories ? [{ id: "categories" as ActiveTab, label: "Kategori" }] : []),
  { id: "orders", label: "Pesanan" },
  { id: "settings", label: "Toko" },
];

export function AdminDashboardClient({
  adminName,
  adminEmail,
  initialProducts,
  initialCategories,
  initialOrders,
  initialSettings,
}: {
  adminName: string;
  adminEmail: string;
  initialProducts: AdminProduct[];
  initialCategories: AdminCategory[];
  initialOrders: AdminOrder[];
  initialSettings: AdminSettings;
}) {
  const router = useRouter();
  useIdleLogout();

  const [activeTab, setActiveTab] = useState<ActiveTab>("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [products, setProducts] = useState<AdminProduct[]>(initialProducts);
  const [categories, setCategories] = useState<AdminCategory[]>(initialCategories);
  const [orders, setOrders] = useState<AdminOrder[]>(initialOrders);
  const [settings, setSettings] = useState<AdminSettings>(initialSettings);

  const [toast, setToast] = useState("");
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [togglingProductId, setTogglingProductId] = useState<string | null>(null);
  const [pendingToggleProduct, setPendingToggleProduct] = useState<AdminProduct | null>(null);
  const [pendingDeleteProduct, setPendingDeleteProduct] = useState<AdminProduct | null>(null);
  const [deletingProduct, setDeletingProduct] = useState(false);
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2800);
  };

  // Shared cross-tab navigation filters
  const [productSearch, setProductSearch] = useState("");
  const [productCatFilter, setProductCatFilter] = useState("ALL");
  const [productStatusFilter, setProductStatusFilter] = useState<"ALL" | "ACTIVE" | "DRAFT">("ALL");
  const [productStockFilter, setProductStockFilter] = useState<"ALL" | "IN_STOCK" | "LOW" | "OUT">(
    "ALL"
  );
  const [selectedOrderId, setSelectedOrderId] = useState<string>(initialOrders[0]?.id ?? "");
  const [orderStatusFilter, setOrderStatusFilter] = useState("ALL");

  // Product modal state
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [modalInitialForm, setModalInitialForm] = useState<ProductFormState>({
    spuCode: "",
    name: "",
    categoryId: initialCategories[0]?.id || "",
    category: initialCategories[0]?.name || "",
    description: "",
    images: [],
    newImageUrl: "",
    isActive: true,
    skus: [{ skuCode: "", color: "", size: "", price: "", stock: "", imageUrl: "" }],
  });

  const kpis = useMemo(() => {
    const newOrders = orders.filter((o) => o.status === "PENDING_PAYMENT").length;
    const toShip = orders.filter((o) => o.status === "PROCESSING").length;
    const revenue = orders
      .filter((o) => o.status !== "CANCELLED")
      .reduce((sum, o) => sum + o.totalAmount, 0);
    return { totalProducts: products.length, newOrders, toShip, revenue };
  }, [products, orders]);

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
        const normalized: AdminProduct = {
          ...res.data,
          spuCode: res.data.spuCode || "",
          images: res.data.images?.length ? res.data.images : [res.data.imageUrl],
          skus: res.data.skus || [],
        };
        setProducts((prev) => prev.map((p) => (p.id === product.id ? normalized : p)));
        showToast(
          nextActive
            ? `"${product.name}" diaktifkan di toko publik.`
            : `"${product.name}" dinonaktifkan dari toko publik.`
        );
      }
      setPendingToggleProduct(null);
    } catch (err) {
      showToast(formatApiError(err, "Gagal mengubah status produk."));
    } finally {
      setTogglingProductId(null);
    }
  };

  const openCreateProduct = () => {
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
      showToast(formatApiError(err, "Gagal menghapus produk."));
    } finally {
      setDeletingProduct(false);
    }
  };

  const handleJumpToProduct = (productId: string | null) => {
    if (!productId) return;
    const found = products.find((p) => p.id === productId);
    if (!found) {
      showToast("Produk ini sudah dihapus dari katalog.");
      return;
    }
    setProductCatFilter("ALL");
    setProductStatusFilter("ALL");
    setProductStockFilter("ALL");
    setProductSearch(found.name);
    setActiveTab("products");
    showToast(`Menampilkan produk: ${found.name}`);
  };

  return (
    <div className="flex min-h-screen bg-[#F7F7F7]">
      <AdminSidebar
        storeName={settings.storeName}
        adminName={adminName}
        activeTab={activeTab}
        sidebarOpen={sidebarOpen}
        categoryCount={categories.length}
        newOrdersCount={kpis.newOrders}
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
              className="hidden rounded-md border border-[#E5E5E5] p-2 text-[#555555] transition hover:border-[#111111] hover:text-[#111111] lg:inline-flex"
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
        <div className="flex gap-1 border-b border-[#E5E5E5] bg-white px-4 py-2 lg:hidden">
          {MOBILE_TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 rounded-md py-2 text-xs font-semibold ${
                activeTab === tab.id ? "bg-[#111111] text-white" : "text-[#666666]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <main className="w-full flex-1 p-4 sm:p-6 lg:p-8">
          {toast && (
            <div className="mb-5 flex items-center gap-2 rounded-md border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900">
              <Check className="h-4 w-4 text-emerald-700" /> {toast}
            </div>
          )}

          {activeTab === "dashboard" && (
            <DashboardOverviewTab
              kpis={kpis}
              orders={orders}
              products={products}
              onGoToProducts={(stockFilter = "ALL") => {
                setProductStockFilter(stockFilter);
                setActiveTab("products");
              }}
              onGoToOrders={(statusFilter = "ALL", order) => {
                setOrderStatusFilter(statusFilter);
                if (order) setSelectedOrderId(order.id);
                setActiveTab("orders");
              }}
              onEditProduct={openEditProduct}
            />
          )}

          {activeTab === "products" && (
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
              onEdit={openEditProduct}
              onDelete={handleDeleteProduct}
            />
          )}

          {FEATURES.categories && activeTab === "categories" && (
            <CategoriesTab
              categories={categories}
              onCategoriesChange={setCategories}
              onToast={showToast}
            />
          )}

          {activeTab === "orders" && (
            <OrdersTab
              key={selectedOrderId}
              orders={orders}
              products={products}
              selectedOrderId={selectedOrderId}
              statusFilter={orderStatusFilter}
              onStatusFilterChange={setOrderStatusFilter}
              onSelectOrder={(order) => setSelectedOrderId(order.id)}
              onOrdersChange={setOrders}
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

      {productModalOpen && (
        <ProductFormModal
          key={editingProductId ?? "new"}
          editingProductId={editingProductId}
          initialForm={modalInitialForm}
          categories={categories}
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
        tone={pendingToggleProduct?.isActive ? "primary" : "success"}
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
        title="Keluar dari Panel Admin?"
        description="Sesi Anda saat ini akan diakhiri. Anda perlu masuk kembali untuk mengelola produk dan pesanan."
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
