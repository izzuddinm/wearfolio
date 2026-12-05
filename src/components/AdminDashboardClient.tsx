"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Check, LogOut, PanelLeftClose, PanelLeftOpen, Plus } from "lucide-react";
import { apiRequest, formatApiError } from "@/lib/api-client";
import { useIdleLogout } from "@/hooks/useIdleLogout";
import { AdminSidebar } from "./admin/AdminSidebar";
import { DashboardOverviewTab } from "./admin/DashboardOverviewTab";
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

// Code-split heavy domain tabs & modal so initial /admin bundle stays fast and light
const ProductsTab = dynamic(() => import("./admin/ProductsTab").then((m) => m.ProductsTab));
const CategoriesTab = dynamic(() => import("./admin/CategoriesTab").then((m) => m.CategoriesTab));
const OrdersTab = dynamic(() => import("./admin/OrdersTab").then((m) => m.OrdersTab));
const SettingsTab = dynamic(() => import("./admin/SettingsTab").then((m) => m.SettingsTab));
const ProductFormModal = dynamic(() =>
  import("./admin/ProductFormModal").then((m) => m.ProductFormModal)
);

const MOBILE_TABS: { id: ActiveTab; label: string }[] = [
  { id: "dashboard", label: "Dashboard" },
  { id: "products", label: "Produk" },
  { id: "categories", label: "Kategori" },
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

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const openCreateProduct = () => {
    const defaultCat = categories[0];
    setEditingProductId(null);
    setModalInitialForm({
      spuCode: "",
      name: "",
      categoryId: defaultCat?.id || "",
      category: defaultCat?.name || "",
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

  const handleDeleteProduct = async (product: AdminProduct) => {
    if (!confirm(`Hapus produk "${product.name}" beserta semua SKU-nya?`)) return;
    try {
      await apiRequest(`/api/products/${product.id}`, { method: "DELETE" });
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
      showToast("Produk dihapus.");
    } catch (err) {
      showToast(formatApiError(err, "Gagal menghapus produk."));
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
        onCloseSidebar={() => setSidebarOpen(false)}
        onLogout={handleLogout}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#E5E5E5] bg-white px-4 py-4 sm:px-8">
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
                {activeTab === "dashboard" && "Dashboard Ringkasan"}
                {activeTab === "products" && "Manajemen Produk (SPU & SKU)"}
                {activeTab === "categories" && "Manajemen Kategori"}
                {activeTab === "orders" && "Pesanan & Update Resi"}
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

        <main
          className={`mx-auto w-full flex-1 p-4 sm:p-8 ${
            sidebarOpen ? "max-w-6xl" : "max-w-7xl"
          }`}
        >
          {toast && (
            <div className="mb-5 flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
              <Check className="h-4 w-4" /> {toast}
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
              onSearchChange={setProductSearch}
              onCatFilterChange={setProductCatFilter}
              onStatusFilterChange={setProductStatusFilter}
              onStockFilterChange={setProductStockFilter}
              onEdit={openEditProduct}
              onDelete={handleDeleteProduct}
            />
          )}

          {activeTab === "categories" && (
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
    </div>
  );
}
