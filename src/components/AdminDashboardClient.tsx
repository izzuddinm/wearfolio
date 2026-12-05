"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Box,
  Check,
  ExternalLink,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Plus,
  QrCode,
  Search,
  Settings,
  ShoppingCart,
  Star,
  Trash2,
  Truck,
  Upload,
  X,
} from "lucide-react";
import { formatRupiah, ORDER_STATUS_META, type OrderStatus } from "@/lib/format";
import { apiRequest, formatApiError } from "@/lib/api-client";
import { compressImageFile, digitsOnly, sanitizePhoneInput } from "@/lib/image-compress";
import { clearCategoriesCache } from "@/lib/category-cache";

export interface AdminProductSku {
  id?: string;
  skuCode: string;
  color: string;
  size: string;
  price: number;
  stock: number;
  imageUrl?: string;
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

import type { PaymentMethodItem, PaymentMethodType } from "@/modules/settings/settings.service";

export interface AdminSettings {
  storeName: string;
  whatsappNumber: string;
  qrisImageUrl: string;
  qrisMerchantName: string;
  bankName: string;
  bankAccountNumber: string;
  bankAccountHolder: string;
  paymentMethods: PaymentMethodItem[];
  aboutDescription: string;
  storeLocation: string;
  operationalHours: string;
  instagramHandle: string;
}

type ActiveTab = "dashboard" | "products" | "categories" | "orders" | "settings";

interface ProductFormSku {
  id?: string;
  skuCode: string;
  color: string;
  size: string;
  price: string;
  stock: string;
  imageUrl?: string;
}

interface ProductFormState {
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

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_PRODUCT_IMAGES = 8;

function makeSkuCode(spu: string, color: string, size: string) {
  const cleanSpu = (spu || "WF-SPU").trim().toUpperCase().replace(/\s+/g, "-");
  const c = (color || "STD").replace(/[^a-zA-Z0-9]/g, "").slice(0, 3).toUpperCase() || "STD";
  const s = (size || "M").trim().toUpperCase() || "M";
  return `${cleanSpu}-${c}-${s}`;
}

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
  const [activeTab, setActiveTab] = useState<ActiveTab>("dashboard");
  const [products, setProducts] = useState<AdminProduct[]>(initialProducts);
  const [categories, setCategories] = useState<AdminCategory[]>(initialCategories);
  const [orders, setOrders] = useState<AdminOrder[]>(initialOrders);
  const [settings, setSettings] = useState<AdminSettings>(initialSettings);

  const [toast, setToast] = useState("");
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2800);
  };

  // Product modal state
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [productForm, setProductForm] = useState<ProductFormState>({
    spuCode: "",
    name: "",
    categoryId: initialCategories[0]?.id || "",
    category: initialCategories[0]?.name || "Kaos",
    description: "",
    images: [],
    newImageUrl: "",
    isActive: true,
    skus: [],
  });
  const [savingProduct, setSavingProduct] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Category form state
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catName, setCatName] = useState("");
  const [catDesc, setCatDesc] = useState("");
  const [catSort, setCatSort] = useState("0");
  const [savingCat, setSavingCat] = useState(false);

  // Order update state
  const [selectedOrderId, setSelectedOrderId] = useState<string>(initialOrders[0]?.id ?? "");
  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) ?? null,
    [orders, selectedOrderId]
  );
  const [orderStatus, setOrderStatus] = useState<string>(
    initialOrders[0]?.status ?? "PENDING_PAYMENT"
  );
  const [orderCourier, setOrderCourier] = useState<string>(initialOrders[0]?.courier ?? "");
  const [orderResi, setOrderResi] = useState<string>(initialOrders[0]?.trackingNumber ?? "");
  const [savingOrder, setSavingOrder] = useState(false);
  const [orderError, setOrderError] = useState("");
  const [productFormError, setProductFormError] = useState("");

  // Settings state
  const [savingSettings, setSavingSettings] = useState(false);

  // Product filters & pagination
  const [productSearch, setProductSearch] = useState("");
  const [productCatFilter, setProductCatFilter] = useState("ALL");
  const [productStatusFilter, setProductStatusFilter] = useState<"ALL" | "ACTIVE" | "DRAFT">("ALL");
  const [productStockFilter, setProductStockFilter] = useState<"ALL" | "IN_STOCK" | "LOW" | "OUT">("ALL");
  const [adminProdPage, setAdminProdPage] = useState(1);
  const ADMIN_PAGE_SIZE = 10;

  // Order filters & pagination
  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("ALL");
  const [orderStockFilter, setOrderStockFilter] = useState<"ALL" | "DEDUCTED" | "PENDING">("ALL");
  const [adminOrderPage, setAdminOrderPage] = useState(1);
  const ADMIN_ORDER_PAGE_SIZE = 10;

  // Collapsible desktop sidebar
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // Auto-logout after 30 minutes of inactivity + sliding session refresh every 5 mins while active
  const lastActivityRef = useRef<number>(Date.now());
  const lastRefreshRef = useRef<number>(Date.now());
  const loggingOutRef = useRef<boolean>(false);

  useEffect(() => {
    const IDLE_LIMIT_MS = 30 * 60 * 1000; // 30 minutes
    const REFRESH_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes
    const STORAGE_KEY = "wearfolio_admin_last_active";

    const triggerIdleLogout = async () => {
      if (loggingOutRef.current) return;
      loggingOutRef.current = true;
      try {
        await fetch("/api/auth/logout", { method: "POST" });
      } catch {}
      router.replace("/admin/login?reason=idle");
      router.refresh();
    };

    const markActive = () => {
      if (loggingOutRef.current) return;
      const now = Date.now();
      lastActivityRef.current = now;
      try {
        localStorage.setItem(STORAGE_KEY, String(now));
      } catch {}

      if (now - lastRefreshRef.current >= REFRESH_INTERVAL_MS) {
        lastRefreshRef.current = now;
        fetch("/api/auth/refresh", { method: "POST" })
          .then((res) => {
            if (res.status === 401) triggerIdleLogout();
          })
          .catch(() => {});
      }
    };

    const checkIdle = () => {
      let lastActive = lastActivityRef.current;
      try {
        const stored = Number(localStorage.getItem(STORAGE_KEY));
        if (Number.isFinite(stored) && stored > lastActive) {
          lastActive = stored;
          lastActivityRef.current = stored;
        }
      } catch {}

      if (Date.now() - lastActive >= IDLE_LIMIT_MS) {
        triggerIdleLogout();
      }
    };

    markActive();
    const events: (keyof WindowEventMap)[] = [
      "mousemove",
      "mousedown",
      "keydown",
      "scroll",
      "touchstart",
      "click",
    ];
    events.forEach((ev) => window.addEventListener(ev, markActive, { passive: true }));
    const onVisibility = () => {
      if (document.visibilityState === "visible") checkIdle();
    };
    document.addEventListener("visibilitychange", onVisibility);

    const intervalId = window.setInterval(checkIdle, 30_000);
    return () => {
      events.forEach((ev) => window.removeEventListener(ev, markActive));
      document.removeEventListener("visibilitychange", onVisibility);
      window.clearInterval(intervalId);
    };
  }, [router]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return products.filter((p) => {
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.spuCode.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.skus.some((s) => s.skuCode.toLowerCase().includes(q));
      const matchCat = productCatFilter === "ALL" || p.category === productCatFilter;
      const matchStatus =
        productStatusFilter === "ALL" ||
        (productStatusFilter === "ACTIVE" ? p.isActive : !p.isActive);
      const matchStock =
        productStockFilter === "ALL" ||
        (productStockFilter === "IN_STOCK" && p.stock > 0) ||
        (productStockFilter === "LOW" && p.stock > 0 && p.stock <= 10) ||
        (productStockFilter === "OUT" && p.stock === 0);
      return matchQuery && matchCat && matchStatus && matchStock;
    });
  }, [products, productSearch, productCatFilter, productStatusFilter, productStockFilter]);

  const adminTotalPages = Math.max(1, Math.ceil(filteredProducts.length / ADMIN_PAGE_SIZE));
  const safeAdminPage = Math.min(adminProdPage, adminTotalPages);
  const paginatedAdminProducts = useMemo(() => {
    const start = (safeAdminPage - 1) * ADMIN_PAGE_SIZE;
    return filteredProducts.slice(start, start + ADMIN_PAGE_SIZE);
  }, [filteredProducts, safeAdminPage]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      const matchQuery =
        !q ||
        o.orderCode.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerWhatsapp.toLowerCase().includes(q) ||
        (o.trackingNumber || "").toLowerCase().includes(q) ||
        (o.courier || "").toLowerCase().includes(q);
      const matchStatus = orderStatusFilter === "ALL" || o.status === orderStatusFilter;
      const matchStock =
        orderStockFilter === "ALL" ||
        (orderStockFilter === "DEDUCTED" ? o.stockDeducted : !o.stockDeducted);
      return matchQuery && matchStatus && matchStock;
    });
  }, [orders, orderSearch, orderStatusFilter, orderStockFilter]);

  const orderTotalPages = Math.max(1, Math.ceil(filteredOrders.length / ADMIN_ORDER_PAGE_SIZE));
  const safeOrderPage = Math.min(adminOrderPage, orderTotalPages);
  const paginatedOrders = useMemo(() => {
    const start = (safeOrderPage - 1) * ADMIN_ORDER_PAGE_SIZE;
    return filteredOrders.slice(start, start + ADMIN_ORDER_PAGE_SIZE);
  }, [filteredOrders, safeOrderPage]);

  const kpis = useMemo(() => {
    const newOrders = orders.filter((o) => o.status === "PENDING_PAYMENT").length;
    const toShip = orders.filter((o) => o.status === "PROCESSING").length;
    const revenue = orders
      .filter((o) => o.status !== "CANCELLED")
      .reduce((sum, o) => sum + o.totalAmount, 0);
    return { totalProducts: products.length, newOrders, toShip, revenue };
  }, [products, orders]);

  const handleLogout = async () => {
    await apiRequest("/api/auth/logout", { method: "POST" }).catch(() => {});
    router.push("/admin/login");
    router.refresh();
  };

  // === PRODUCT CRUD ===
  const openCreateProduct = () => {
    const defaultCat = categories[0];
    setEditingProductId(null);
    setProductForm({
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
    setProductFormError("");
    setProductModalOpen(true);
  };

  const openEditProduct = (product: AdminProduct) => {
    setProductFormError("");
    setEditingProductId(product.id);
    setProductForm({
      spuCode: product.spuCode || "",
      name: product.name,
      categoryId: product.categoryId || categories.find((c) => c.name === product.category)?.id || "",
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

  const handleUploadMultipleFiles = async (files: FileList) => {
    const fileArr = Array.from(files);
    if (productForm.images.length + fileArr.length > MAX_PRODUCT_IMAGES) {
      showToast(`Maksimal ${MAX_PRODUCT_IMAGES} foto per produk.`);
      return;
    }
    const oversized = fileArr.find((f) => f.size > MAX_UPLOAD_BYTES);
    if (oversized) {
      showToast(`File "${oversized.name}" melebihi batas maksimal 5 MB.`);
      return;
    }

    setUploadingImage(true);
    try {
      const uploadedUrls: string[] = [];
      for (const rawFile of fileArr) {
        const compressed = await compressImageFile(rawFile);
        const formData = new FormData();
        formData.append("file", compressed);
        const res = await apiRequest<{ url: string }>("/api/upload", {
          method: "POST",
          body: formData,
        });
        if (res.data?.url) uploadedUrls.push(res.data.url);
      }
      if (uploadedUrls.length > 0) {
        setProductForm((prev) => ({ ...prev, images: [...prev.images, ...uploadedUrls] }));
        showToast(`${uploadedUrls.length} foto (WebP terkompresi) berhasil diunggah.`);
      }
    } catch (err) {
      showToast(formatApiError(err, "Gagal mengunggah foto."));
    } finally {
      setUploadingImage(false);
    }
  };

  const handleUploadSingleFile = async (file: File, onSuccess: (url: string) => void) => {
    if (file.size > MAX_UPLOAD_BYTES) {
      showToast(`File "${file.name}" melebihi batas maksimal 5 MB.`);
      return;
    }
    setUploadingImage(true);
    try {
      const compressed = await compressImageFile(file);
      const formData = new FormData();
      formData.append("file", compressed);
      const res = await apiRequest<{ url: string }>("/api/upload", {
        method: "POST",
        body: formData,
      });
      if (res.data?.url) {
        onSuccess(res.data.url);
        showToast("Gambar (terkompresi) berhasil diunggah ke Supabase Storage.");
      }
    } catch (err) {
      showToast(formatApiError(err, "Gagal mengunggah gambar."));
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setProductFormError("");

    const spuTrim = productForm.spuCode.trim().toUpperCase();
    const nameTrim = productForm.name.trim();
    const descTrim = productForm.description.trim();

    if (spuTrim.length < 3) {
      setProductFormError("Kode SPU minimal 3 karakter.");
      return;
    }
    if (nameTrim.length < 2) {
      setProductFormError("Nama produk minimal 2 karakter.");
      return;
    }
    if (descTrim.length < 5) {
      setProductFormError("Deskripsi produk minimal 5 karakter.");
      return;
    }
    if (productForm.images.length === 0) {
      setProductFormError("Unggah minimal 1 foto produk.");
      return;
    }
    if (productForm.images.length > MAX_PRODUCT_IMAGES) {
      setProductFormError(`Maksimal ${MAX_PRODUCT_IMAGES} foto per produk.`);
      return;
    }
    if (productForm.skus.length === 0) {
      setProductFormError("Tambahkan minimal 1 varian SKU.");
      return;
    }

    // Validate money, stock, and duplicate SKU codes before sending
    const seenSkuCodes = new Set<string>();
    for (let i = 0; i < productForm.skus.length; i++) {
      const s = productForm.skus[i];
      const skuCodeTrim = s.skuCode.trim().toUpperCase();
      const priceVal = Number(s.price);
      const stockVal = Number(s.stock);
      if (!skuCodeTrim || skuCodeTrim.length < 3) {
        setProductFormError(`Kode SKU #${i + 1} minimal 3 karakter.`);
        return;
      }
      if (seenSkuCodes.has(skuCodeTrim)) {
        setProductFormError(`Kode SKU "${skuCodeTrim}" duplikat di dalam form.`);
        return;
      }
      seenSkuCodes.add(skuCodeTrim);
      if (!s.color.trim() || !s.size.trim()) {
        setProductFormError(`Warna dan ukuran pada SKU #${i + 1} wajib diisi.`);
        return;
      }
      if (!Number.isFinite(priceVal) || priceVal < 1000 || priceVal > 100000000) {
        setProductFormError(`Harga SKU #${i + 1} harus antara Rp 1.000 – Rp 100.000.000.`);
        return;
      }
      if (!Number.isInteger(stockVal) || stockVal < 0 || stockVal > 100000) {
        setProductFormError(`Stok SKU #${i + 1} harus bilangan bulat 0 – 100.000.`);
        return;
      }
    }

    setSavingProduct(true);
    try {
      const selectedCat = categories.find((c) => c.id === productForm.categoryId);
      const payload = {
        spuCode: productForm.spuCode.trim().toUpperCase(),
        name: productForm.name.trim(),
        categoryId: selectedCat?.id || null,
        category: selectedCat?.name || productForm.category,
        description: productForm.description.trim(),
        images: productForm.images,
        imageUrl: productForm.images[0],
        isActive: productForm.isActive,
        skus: productForm.skus.map((s) => ({
          id: s.id,
          skuCode: s.skuCode.trim().toUpperCase(),
          color: s.color.trim(),
          size: s.size.trim().toUpperCase(),
          price: Math.round(Number(s.price)),
          stock: Math.round(Number(s.stock)),
          imageUrl: s.imageUrl?.trim() || null,
        })),
      };

      const url = editingProductId ? `/api/products/${editingProductId}` : "/api/products";
      const method = editingProductId ? "PATCH" : "POST";

      const res = await apiRequest<AdminProduct>(url, {
        method,
        body: JSON.stringify(payload),
      });

      if (res.data) {
        const normalized: AdminProduct = {
          ...res.data,
          spuCode: res.data.spuCode || "",
          images: res.data.images?.length ? res.data.images : [res.data.imageUrl],
          skus: res.data.skus || [],
        };
        if (editingProductId) {
          setProducts((prev) => prev.map((p) => (p.id === editingProductId ? normalized : p)));
          showToast("Produk & SKU berhasil diperbarui.");
        } else {
          setProducts((prev) => [normalized, ...prev]);
          showToast("Produk baru beserta SKU berhasil ditambahkan.");
        }
        setProductModalOpen(false);
      }
    } catch (err) {
      setProductFormError(formatApiError(err, "Gagal menyimpan produk."));
    } finally {
      setSavingProduct(false);
    }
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

  // === CATEGORY CRUD ===
  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCat(true);
    try {
      const payload = { name: catName, description: catDesc, sortOrder: Number(catSort) || 0 };
      const url = editingCatId ? `/api/categories/${editingCatId}` : "/api/categories";
      const method = editingCatId ? "PATCH" : "POST";
      const res = await apiRequest<{
        id: string;
        name: string;
        slug: string;
        description: string | null;
        sortOrder: number;
        _count?: { products: number };
      }>(url, { method, body: JSON.stringify(payload) });

      if (res.data) {
        const mapped: AdminCategory = {
          id: res.data.id,
          name: res.data.name,
          slug: res.data.slug,
          description: res.data.description || "",
          sortOrder: res.data.sortOrder,
          productCount: res.data._count?.products ?? 0,
        };
        if (editingCatId) {
          setCategories((prev) => prev.map((c) => (c.id === editingCatId ? mapped : c)));
          showToast("Kategori diperbarui.");
        } else {
          setCategories((prev) => [...prev, mapped]);
          showToast("Kategori baru ditambahkan.");
        }
        clearCategoriesCache();
        setEditingCatId(null);
        setCatName("");
        setCatDesc("");
        setCatSort("0");
      }
    } catch (err) {
      showToast(formatApiError(err, "Gagal menyimpan kategori."));
    } finally {
      setSavingCat(false);
    }
  };

  const handleDeleteCategory = async (cat: AdminCategory) => {
    if (!confirm(`Hapus kategori "${cat.name}"?`)) return;
    try {
      await apiRequest(`/api/categories/${cat.id}`, { method: "DELETE" });
      setCategories((prev) => prev.filter((c) => c.id !== cat.id));
      clearCategoriesCache();
      showToast("Kategori dihapus.");
    } catch (err) {
      showToast(formatApiError(err, "Gagal menghapus kategori."));
    }
  };

  // === ORDERS & RESI ===
  const selectOrderForEdit = (order: AdminOrder) => {
    setSelectedOrderId(order.id);
    setOrderStatus(order.status);
    setOrderCourier(order.courier || "");
    setOrderResi(order.trackingNumber || "");
    setOrderError("");
  };

  const submitOrderUpdate = async (
    targetStatus: string,
    targetCourier = orderCourier,
    targetResi = orderResi
  ) => {
    if (!selectedOrder) return;
    setSavingOrder(true);
    setOrderError("");

    try {
      const res = await apiRequest<{
        order: AdminOrder;
        updatedProducts?: AdminProduct[];
        products?: AdminProduct[];
      }>(`/api/orders/${selectedOrder.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status: targetStatus,
          courier: targetCourier,
          trackingNumber: targetResi,
        }),
      });

      if (res.data) {
        setOrders((prev) =>
          prev.map((o) => (o.id === selectedOrder.id ? res.data!.order : o))
        );
        setOrderStatus(res.data.order.status);
        const changed = res.data.updatedProducts;
        if (Array.isArray(changed) && changed.length > 0) {
          const changedMap = new Map(
            changed.map((p) => [
              p.id,
              {
                ...p,
                spuCode: p.spuCode || "",
                images: p.images?.length ? p.images : [p.imageUrl],
                skus: p.skus || [],
              },
            ])
          );
          setProducts((prev) => prev.map((p) => changedMap.get(p.id) ?? p));
        } else if (Array.isArray(res.data.products)) {
          setProducts(
            res.data.products.map((p) => ({
              ...p,
              spuCode: p.spuCode || "",
              images: p.images?.length ? p.images : [p.imageUrl],
              skus: p.skus || [],
            }))
          );
        }
        showToast(`Pesanan ${selectedOrder.orderCode} diperbarui!`);
      }
    } catch (err) {
      setOrderError(formatApiError(err, "Gagal update pesanan."));
    } finally {
      setSavingOrder(false);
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

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await apiRequest<AdminSettings>("/api/settings", {
        method: "PATCH",
        body: JSON.stringify(settings),
      });
      if (res.data) {
        setSettings(res.data);
        try {
          localStorage.removeItem("wearfolio_settings_cache_v1");
        } catch {}
        showToast("Pengaturan toko disimpan!");
      }
    } catch (err) {
      showToast(formatApiError(err, "Gagal menyimpan pengaturan."));
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-[#F7F7F7]">
      {/* Left Sidebar (Collapsible on Desktop) */}
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 flex-col overflow-y-auto border-r border-[#E5E5E5] bg-white transition-all duration-200 ${
          sidebarOpen ? "w-64 lg:flex" : "lg:hidden"
        }`}
      >
        <div className="flex items-start justify-between border-b border-[#E5E5E5] px-6 py-5">
          <div>
            <p className="text-base font-bold tracking-[0.12em] text-[#111111] uppercase">
              {settings.storeName}
            </p>
            <span className="mt-1 inline-block rounded-full bg-[#F7F7F7] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#666666]">
              Super Admin
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            title="Sembunyikan Sidebar"
            aria-label="Sembunyikan Sidebar"
            className="rounded-md p-1.5 text-[#666666] transition hover:bg-[#F7F7F7] hover:text-[#111111]"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-4">
          <button
            onClick={() => setActiveTab("dashboard")}
            className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-semibold transition ${
              activeTab === "dashboard"
                ? "bg-[#111111] text-white"
                : "text-[#666666] hover:bg-[#F7F7F7] hover:text-[#111111]"
            }`}
          >
            <LayoutDashboard className="h-4 w-4" /> Dashboard
          </button>

          <button
            onClick={() => setActiveTab("products")}
            className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-semibold transition ${
              activeTab === "products"
                ? "bg-[#111111] text-white"
                : "text-[#666666] hover:bg-[#F7F7F7] hover:text-[#111111]"
            }`}
          >
            <Box className="h-4 w-4" /> Produk
          </button>

          <button
            onClick={() => setActiveTab("categories")}
            className={`flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-semibold transition ${
              activeTab === "categories"
                ? "bg-[#111111] text-white"
                : "text-[#666666] hover:bg-[#F7F7F7] hover:text-[#111111]"
            }`}
          >
            <span className="flex items-center gap-3">
              <FolderTree className="h-4 w-4" /> Kategori
            </span>
            <span className="text-xs opacity-70">{categories.length}</span>
          </button>

          <button
            onClick={() => setActiveTab("orders")}
            className={`flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-semibold transition ${
              activeTab === "orders"
                ? "bg-[#111111] text-white"
                : "text-[#666666] hover:bg-[#F7F7F7] hover:text-[#111111]"
            }`}
          >
            <span className="flex items-center gap-3">
              <Truck className="h-4 w-4" /> Pesanan &amp; Resi
            </span>
            {kpis.newOrders > 0 && (
              <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-white">
                {kpis.newOrders}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab("settings")}
            className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-semibold transition ${
              activeTab === "settings"
                ? "bg-[#111111] text-white"
                : "text-[#666666] hover:bg-[#F7F7F7] hover:text-[#111111]"
            }`}
          >
            <Settings className="h-4 w-4" /> Pengaturan Toko
          </button>
        </nav>

        <div className="space-y-2 border-t border-[#E5E5E5] p-4">
          <Link
            href="/"
            target="_blank"
            className="flex w-full items-center justify-center gap-2 rounded-md border border-[#E5E5E5] px-3 py-2 text-xs font-semibold text-[#333333] hover:border-[#111111]"
          >
            Lihat Website Public <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <button
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-md px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
          >
            <LogOut className="h-3.5 w-3.5" /> Logout ({adminName})
          </button>
        </div>
      </aside>

      {/* Main Content */}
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
          {(
            [
              { id: "dashboard", label: "Dashboard" },
              { id: "products", label: "Produk" },
              { id: "categories", label: "Kategori" },
              { id: "orders", label: "Pesanan" },
              { id: "settings", label: "Toko" },
            ] as const
          ).map((tab) => (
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

          {/* TAB 0: DASHBOARD RINGKASAN */}
          {activeTab === "dashboard" && (
            <div className="space-y-6">
              {/* KPI Cards */}
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <button
                  type="button"
                  onClick={() => setActiveTab("products")}
                  className="rounded-lg border border-[#E5E5E5] bg-white p-5 text-left transition hover:border-[#111111]"
                >
                  <p className="text-xs font-semibold text-[#666666]">Total Produk (SPU)</p>
                  <p className="mt-2 text-2xl font-bold text-[#111111]">{kpis.totalProducts}</p>
                  <p className="mt-1 text-[11px] text-[#888888]">Lihat semua produk →</p>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOrderStatusFilter("PENDING_PAYMENT");
                    setAdminOrderPage(1);
                    setActiveTab("orders");
                  }}
                  className="rounded-lg border border-[#E5E5E5] bg-white p-5 text-left transition hover:border-[#111111]"
                >
                  <p className="text-xs font-semibold text-[#666666]">Menunggu Bayar</p>
                  <p className="mt-2 text-2xl font-bold text-amber-600">{kpis.newOrders}</p>
                  <p className="mt-1 text-[11px] text-[#888888]">Perlu verifikasi →</p>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOrderStatusFilter("PROCESSING");
                    setAdminOrderPage(1);
                    setActiveTab("orders");
                  }}
                  className="rounded-lg border border-[#E5E5E5] bg-white p-5 text-left transition hover:border-[#111111]"
                >
                  <p className="text-xs font-semibold text-[#666666]">Perlu Dikirim</p>
                  <p className="mt-2 text-2xl font-bold text-sky-600">{kpis.toShip}</p>
                  <p className="mt-1 text-[11px] text-[#888888]">Input resi pengiriman →</p>
                </button>
                <div className="rounded-lg border border-[#E5E5E5] bg-white p-5">
                  <p className="text-xs font-semibold text-[#666666]">Total Omzet</p>
                  <p className="mt-2 text-xl font-bold text-[#111111] sm:text-2xl">
                    {formatRupiah(kpis.revenue)}
                  </p>
                  <p className="mt-1 text-[11px] text-[#888888]">Di luar pesanan dibatalkan</p>
                </div>
              </div>

              {/* Quick Overview Grid */}
              <div className="grid gap-6 lg:grid-cols-2">
                {/* Recent Orders */}
                <div className="overflow-hidden rounded-lg border border-[#E5E5E5] bg-white">
                  <div className="flex items-center justify-between border-b border-[#E5E5E5] px-5 py-4">
                    <h2 className="text-sm font-bold text-[#111111]">Pesanan Terbaru</h2>
                    <button
                      type="button"
                      onClick={() => {
                        setOrderStatusFilter("ALL");
                        setActiveTab("orders");
                      }}
                      className="text-xs font-semibold text-[#666666] hover:text-[#111111]"
                    >
                      Lihat Semua →
                    </button>
                  </div>
                  <div className="divide-y divide-[#F0F0F0]">
                    {orders.slice(0, 5).map((order) => {
                      const meta =
                        ORDER_STATUS_META[order.status as OrderStatus] ??
                        ORDER_STATUS_META.PENDING_PAYMENT;
                      return (
                        <button
                          key={order.id}
                          type="button"
                          onClick={() => {
                            selectOrderForEdit(order);
                            setActiveTab("orders");
                          }}
                          className="flex w-full items-center justify-between gap-3 px-5 py-3 text-left transition hover:bg-[#FAFAFA]"
                        >
                          <div>
                            <p className="text-xs font-bold text-[#111111]">{order.orderCode}</p>
                            <p className="text-[11px] text-[#666666]">{order.customerName}</p>
                          </div>
                          <div className="flex items-center gap-2.5">
                            <span className="text-xs font-semibold text-[#111111]">
                              {formatRupiah(order.totalAmount)}
                            </span>
                            <span
                              className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${meta.badgeClass}`}
                            >
                              {meta.label}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                    {orders.length === 0 && (
                      <p className="px-5 py-8 text-center text-xs text-[#666666]">
                        Belum ada pesanan masuk.
                      </p>
                    )}
                  </div>
                </div>

                {/* Low / Out of Stock Products */}
                <div className="overflow-hidden rounded-lg border border-[#E5E5E5] bg-white">
                  <div className="flex items-center justify-between border-b border-[#E5E5E5] px-5 py-4">
                    <h2 className="text-sm font-bold text-[#111111]">Stok Menipis / Habis</h2>
                    <button
                      type="button"
                      onClick={() => {
                        setProductStockFilter("LOW");
                        setActiveTab("products");
                      }}
                      className="text-xs font-semibold text-[#666666] hover:text-[#111111]"
                    >
                      Kelola Stok →
                    </button>
                  </div>
                  <div className="divide-y divide-[#F0F0F0]">
                    {products
                      .filter((p) => p.stock <= 10)
                      .slice(0, 5)
                      .map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => openEditProduct(p)}
                          className="flex w-full items-center justify-between gap-3 px-5 py-3 text-left transition hover:bg-[#FAFAFA]"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[#111111]">
                              {p.name}
                            </p>
                            <p className="text-[11px] text-[#666666]">
                              {p.spuCode || p.category} • {p.skus.length} SKU
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold ${
                              p.stock === 0
                                ? "bg-red-50 text-red-700"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {p.stock === 0 ? "Habis" : `Sisa ${p.stock}`}
                          </span>
                        </button>
                      ))}
                    {products.filter((p) => p.stock <= 10).length === 0 && (
                      <p className="px-5 py-8 text-center text-xs text-[#666666]">
                        Semua stok produk dalam kondisi aman (&gt; 10 pcs).
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 1: PRODUCTS */}
          {activeTab === "products" && (
            <div className="overflow-hidden rounded-lg border border-[#E5E5E5] bg-white">
              <div className="flex flex-col gap-3 border-b border-[#E5E5E5] bg-[#F7F7F7] p-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="relative flex-1 lg:max-w-sm">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#888888]" />
                  <input
                    type="search"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Cari nama produk, kode SPU, atau SKU..."
                    className="w-full rounded-md border border-[#E5E5E5] bg-white py-2 pl-9 pr-3 text-xs text-[#111111] placeholder:text-[#888888] focus:border-[#111111] focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={productCatFilter}
                    onChange={(e) => setProductCatFilter(e.target.value)}
                    className="rounded-md border border-[#E5E5E5] bg-white px-2.5 py-2 text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
                  >
                    <option value="ALL">Semua Kategori</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.name}>
                        {cat.name}
                      </option>
                    ))}
                  </select>

                  <select
                    value={productStatusFilter}
                    onChange={(e) =>
                      setProductStatusFilter(e.target.value as "ALL" | "ACTIVE" | "DRAFT")
                    }
                    className="rounded-md border border-[#E5E5E5] bg-white px-2.5 py-2 text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
                  >
                    <option value="ALL">Semua Status</option>
                    <option value="ACTIVE">Aktif</option>
                    <option value="DRAFT">Draft</option>
                  </select>

                  <select
                    value={productStockFilter}
                    onChange={(e) =>
                      setProductStockFilter(
                        e.target.value as "ALL" | "IN_STOCK" | "LOW" | "OUT"
                      )
                    }
                    className="rounded-md border border-[#E5E5E5] bg-white px-2.5 py-2 text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
                  >
                    <option value="ALL">Semua Stok</option>
                    <option value="IN_STOCK">Tersedia (&gt; 0)</option>
                    <option value="LOW">Menipis (1–10)</option>
                    <option value="OUT">Habis (0)</option>
                  </select>

                  {(productSearch ||
                    productCatFilter !== "ALL" ||
                    productStatusFilter !== "ALL" ||
                    productStockFilter !== "ALL") && (
                    <button
                      type="button"
                      onClick={() => {
                        setProductSearch("");
                        setProductCatFilter("ALL");
                        setProductStatusFilter("ALL");
                        setProductStockFilter("ALL");
                      }}
                      className="rounded-md border border-[#E5E5E5] bg-white px-2.5 py-2 text-xs font-medium text-[#666666] hover:border-[#111111] hover:text-[#111111]"
                    >
                      Reset
                    </button>
                  )}

                  <span className="ml-auto text-xs text-[#666666]">
                    {filteredProducts.length}/{products.length} produk
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#E5E5E5] bg-[#FAFAFA] text-xs font-semibold uppercase tracking-wider text-[#666666]">
                    <tr>
                      <th className="px-5 py-3.5">Produk &amp; SPU</th>
                      <th className="px-5 py-3.5">Kategori</th>
                      <th className="px-5 py-3.5">Harga Mulai</th>
                      <th className="px-5 py-3.5">SKU &amp; Total Stok</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0F0F0]">
                    {filteredProducts.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-5 py-12 text-center text-xs text-[#666666]">
                          Tidak ada produk yang cocok.
                        </td>
                      </tr>
                    ) : (
                      paginatedAdminProducts.map((product) => (
                        <tr key={product.id} className="hover:bg-[#FAFAFA]">
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-3">
                              <img
                                src={product.imageUrl}
                                alt={product.name}
                                className="h-11 w-11 rounded-md border border-[#E5E5E5] object-cover"
                              />
                              <div>
                                <p className="font-semibold text-[#111111]">{product.name}</p>
                                <p className="text-[11px] text-[#666666]">
                                  SPU: {product.spuCode || "-"} • {product.images.length} foto
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-3.5 text-xs font-medium text-[#555555]">
                            {product.category}
                          </td>
                          <td className="px-5 py-3.5 text-xs font-bold text-[#111111]">
                            {formatRupiah(product.price)}
                          </td>
                          <td className="px-5 py-3.5 text-xs text-[#333333]">
                            <span className="font-semibold">{product.stock} pcs</span>
                            <span className="ml-1.5 rounded bg-[#F2F2F2] px-1.5 py-0.5 text-[10px] font-medium text-[#555555]">
                              {product.skus.length} SKU
                            </span>
                          </td>
                          <td className="px-5 py-3.5">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                product.isActive
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-zinc-100 text-zinc-500"
                              }`}
                            >
                              {product.isActive ? "Aktif" : "Draft"}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                onClick={() => openEditProduct(product)}
                                className="rounded-md p-2 text-[#666666] hover:bg-[#F2F2F2] hover:text-[#111111]"
                                title="Edit produk"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteProduct(product)}
                                className="rounded-md p-2 text-[#666666] hover:bg-red-50 hover:text-red-600"
                                title="Hapus produk"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {filteredProducts.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E5E5] bg-[#FAFAFA] px-5 py-3">
                  <span className="text-xs text-[#666666]">
                    Halaman {safeAdminPage} dari {adminTotalPages} ({filteredProducts.length} produk)
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={safeAdminPage <= 1}
                      onClick={() => setAdminProdPage(safeAdminPage - 1)}
                      className="rounded-md border border-[#E5E5E5] bg-white px-3 py-1 text-xs font-medium text-[#111111] hover:border-[#111111] disabled:opacity-40"
                    >
                      Prev
                    </button>
                    {Array.from({ length: adminTotalPages }, (_, i) => i + 1).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setAdminProdPage(p)}
                        className={`h-7 min-w-7 rounded-md border px-2 text-xs font-semibold transition ${
                          p === safeAdminPage
                            ? "border-[#111111] bg-[#111111] text-white"
                            : "border-[#E5E5E5] bg-white text-[#111111] hover:border-[#111111]"
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={safeAdminPage >= adminTotalPages}
                      onClick={() => setAdminProdPage(safeAdminPage + 1)}
                      className="rounded-md border border-[#E5E5E5] bg-white px-3 py-1 text-xs font-medium text-[#111111] hover:border-[#111111] disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: CATEGORIES CRUD */}
          {activeTab === "categories" && (
            <div className="grid gap-6 lg:grid-cols-12">
              <form
                onSubmit={handleSaveCategory}
                className="h-fit rounded-lg border border-[#E5E5E5] bg-white p-6 lg:col-span-5"
              >
                <h2 className="text-base font-bold text-[#111111]">
                  {editingCatId ? "Edit Kategori" : "Tambah Kategori Baru"}
                </h2>
                <p className="mt-0.5 text-xs text-[#666666]">
                  Kategori langsung muncul di filter halaman depan dan pilihan produk.
                </p>

                <div className="mt-4 space-y-4">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#333333]">
                      Nama Kategori *
                    </label>
                    <input
                      type="text"
                      required
                      value={catName}
                      onChange={(e) => setCatName(e.target.value)}
                      placeholder="Contoh: Celana, Aksesoris, Kaos"
                      className="w-full rounded-md border border-[#E5E5E5] px-3.5 py-2 text-sm focus:border-[#111111] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#333333]">
                      Deskripsi Singkat (Opsional)
                    </label>
                    <input
                      type="text"
                      value={catDesc}
                      onChange={(e) => setCatDesc(e.target.value)}
                      placeholder="Misal: Koleksi kaos harian katun 240 GSM"
                      className="w-full rounded-md border border-[#E5E5E5] px-3.5 py-2 text-sm focus:border-[#111111] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#333333]">
                      Urutan Tampil
                    </label>
                    <input
                      type="number"
                      value={catSort}
                      onChange={(e) => setCatSort(e.target.value)}
                      className="w-28 rounded-md border border-[#E5E5E5] px-3 py-2 text-sm focus:border-[#111111] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="mt-5 flex gap-2">
                  <button
                    type="submit"
                    disabled={savingCat}
                    className="rounded-md bg-[#111111] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#2A2A2A] disabled:opacity-50"
                  >
                    {savingCat ? "Menyimpan..." : editingCatId ? "Update Kategori" : "Tambah Kategori"}
                  </button>
                  {editingCatId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCatId(null);
                        setCatName("");
                        setCatDesc("");
                        setCatSort("0");
                      }}
                      className="rounded-md border border-[#E5E5E5] px-4 py-2.5 text-xs font-semibold text-[#666666] hover:text-[#111111]"
                    >
                      Batal
                    </button>
                  )}
                </div>
              </form>

              <div className="overflow-hidden rounded-lg border border-[#E5E5E5] bg-white lg:col-span-7">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#E5E5E5] bg-[#FAFAFA] text-xs font-semibold uppercase tracking-wider text-[#666666]">
                    <tr>
                      <th className="px-5 py-3.5">Kategori</th>
                      <th className="px-5 py-3.5">Slug</th>
                      <th className="px-5 py-3.5">Produk</th>
                      <th className="px-5 py-3.5 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0F0F0]">
                    {categories.map((cat) => (
                      <tr key={cat.id} className="hover:bg-[#FAFAFA]">
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-[#111111]">{cat.name}</p>
                          {cat.description && (
                            <p className="text-xs text-[#666666]">{cat.description}</p>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-[#666666]">{cat.slug}</td>
                        <td className="px-5 py-3.5 text-xs font-semibold text-[#111111]">
                          {cat.productCount}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              onClick={() => {
                                setEditingCatId(cat.id);
                                setCatName(cat.name);
                                setCatDesc(cat.description);
                                setCatSort(String(cat.sortOrder));
                              }}
                              className="rounded-md p-2 text-[#666666] hover:bg-[#F2F2F2] hover:text-[#111111]"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteCategory(cat)}
                              className="rounded-md p-2 text-[#666666] hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: ORDERS & RESI */}
          {activeTab === "orders" && (
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="overflow-hidden rounded-lg border border-[#E5E5E5] bg-white lg:col-span-7">
                <div className="border-b border-[#E5E5E5] px-5 py-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-bold text-[#111111]">Daftar Pesanan Masuk</h2>
                      <p className="text-xs text-[#666666]">
                        Klik pesanan untuk verifikasi pembayaran &amp; input resi.
                      </p>
                    </div>
                    <span className="text-xs text-[#666666]">
                      {filteredOrders.length}/{orders.length}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                    <div className="relative flex-1">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#888888]" />
                      <input
                        type="search"
                        value={orderSearch}
                        onChange={(e) => {
                          setOrderSearch(e.target.value);
                          setAdminOrderPage(1);
                        }}
                        placeholder="Cari kode order, nama, WA, resi..."
                        className="w-full rounded-md border border-[#E5E5E5] bg-[#F7F7F7] py-1.5 pl-8 pr-3 text-xs text-[#111111] placeholder:text-[#888888] focus:border-[#111111] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <select
                      value={orderStatusFilter}
                      onChange={(e) => {
                        setOrderStatusFilter(e.target.value);
                        setAdminOrderPage(1);
                      }}
                      className="rounded-md border border-[#E5E5E5] bg-white px-2.5 py-1.5 text-xs text-[#111111]"
                    >
                      <option value="ALL">Semua Status</option>
                      <option value="PENDING_PAYMENT">Menunggu Bayar</option>
                      <option value="PROCESSING">Diproses</option>
                      <option value="SHIPPED">Dikirim</option>
                      <option value="COMPLETED">Selesai</option>
                      <option value="CANCELLED">Dibatalkan</option>
                    </select>
                    <select
                      value={orderStockFilter}
                      onChange={(e) => {
                        setOrderStockFilter(e.target.value as "ALL" | "DEDUCTED" | "PENDING");
                        setAdminOrderPage(1);
                      }}
                      className="rounded-md border border-[#E5E5E5] bg-white px-2.5 py-1.5 text-xs text-[#111111]"
                    >
                      <option value="ALL">Semua Stok</option>
                      <option value="PENDING">Stok Belum Dipotong</option>
                      <option value="DEDUCTED">Stok Terpotong</option>
                    </select>
                  </div>
                </div>

                <div className="divide-y divide-[#F0F0F0]">
                  {filteredOrders.length === 0 ? (
                    <div className="p-10 text-center text-xs text-[#666666]">
                      <ShoppingCart className="mx-auto mb-2 h-7 w-7 text-[#CCCCCC]" />
                      Tidak ada pesanan yang cocok.
                    </div>
                  ) : (
                    paginatedOrders.map((order) => {
                      const meta =
                        ORDER_STATUS_META[order.status as OrderStatus] ??
                        ORDER_STATUS_META.PENDING_PAYMENT;
                      const isSelected = order.id === selectedOrderId;
                      return (
                        <button
                          key={order.id}
                          type="button"
                          onClick={() => selectOrderForEdit(order)}
                          className={`flex w-full flex-col gap-2 px-5 py-4 text-left transition ${
                            isSelected ? "bg-[#F4F4F4]" : "hover:bg-[#FAFAFA]"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#111111]">
                              {order.orderCode}
                            </span>
                            <span
                              className={`rounded-md border px-2.5 py-0.5 text-[10px] font-semibold ${meta.badgeClass}`}
                            >
                              {meta.label}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-[#333333]">
                              {order.customerName} ({order.customerWhatsapp})
                            </span>
                            <span className="font-bold text-[#111111]">
                              {formatRupiah(order.totalAmount)}
                            </span>
                          </div>
                          {order.trackingNumber && (
                            <p className="text-[11px] text-[#666666]">
                              Resi: <span className="font-semibold">{order.courier} - {order.trackingNumber}</span>
                            </p>
                          )}
                        </button>
                      );
                    })
                  )}
                </div>

                {filteredOrders.length > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E5E5] bg-[#FAFAFA] px-5 py-3">
                    <span className="text-xs text-[#666666]">
                      Halaman {safeOrderPage} dari {orderTotalPages} ({filteredOrders.length} pesanan)
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={safeOrderPage <= 1}
                        onClick={() => setAdminOrderPage(safeOrderPage - 1)}
                        className="rounded-md border border-[#E5E5E5] bg-white px-3 py-1 text-xs font-medium text-[#111111] hover:border-[#111111] disabled:opacity-40"
                      >
                        Prev
                      </button>
                      {Array.from({ length: orderTotalPages }, (_, i) => i + 1).map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setAdminOrderPage(p)}
                          className={`h-7 min-w-7 rounded-md border px-2 text-xs font-semibold transition ${
                            p === safeOrderPage
                              ? "border-[#111111] bg-[#111111] text-white"
                              : "border-[#E5E5E5] bg-white text-[#111111] hover:border-[#111111]"
                          }`}
                        >
                          {p}
                        </button>
                      ))}
                      <button
                        type="button"
                        disabled={safeOrderPage >= orderTotalPages}
                        onClick={() => setAdminOrderPage(safeOrderPage + 1)}
                        className="rounded-md border border-[#E5E5E5] bg-white px-3 py-1 text-xs font-medium text-[#111111] hover:border-[#111111] disabled:opacity-40"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="h-fit rounded-lg border border-[#E5E5E5] bg-white p-6 lg:col-span-5">
                {selectedOrder ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      submitOrderUpdate(orderStatus, orderCourier, orderResi);
                    }}
                    className="space-y-4"
                  >
                    <div className="border-b border-[#E5E5E5] pb-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-[#666666]">Update Status &amp; Resi</p>
                        <span
                          className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                            selectedOrder.stockDeducted
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {selectedOrder.stockDeducted ? "Stok Terpotong ✓" : "Stok Belum Dipotong"}
                        </span>
                      </div>
                      <h3 className="mt-0.5 text-base font-bold text-[#111111]">
                        {selectedOrder.orderCode}
                      </h3>
                    </div>

                    {orderError && (
                      <div className="rounded-md border border-red-200 bg-red-50 px-3.5 py-3 text-xs font-medium text-red-700">
                        {orderError}
                      </div>
                    )}

                    {selectedOrder.status === "PENDING_PAYMENT" && (
                      <div className="rounded-md border border-amber-200 bg-amber-50/70 p-3.5">
                        <p className="text-xs font-semibold text-amber-900">
                          Verifikasi Pembayaran Manual
                        </p>
                        <p className="mt-1 text-[11px] text-amber-800">
                          Pastikan bukti transfer &amp; nominal ({formatRupiah(selectedOrder.totalAmount)}) sesuai di WhatsApp. Stok SKU akan otomatis dicek &amp; dipotong saat dikonfirmasi.
                        </p>
                        <div className="mt-3 flex gap-2">
                          <button
                            type="button"
                            disabled={savingOrder}
                            onClick={() => submitOrderUpdate("PROCESSING")}
                            className="flex-1 rounded-md bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                          >
                            {savingOrder ? "Memproses..." : "Konfirmasi Bayar & Potong Stok"}
                          </button>
                          <button
                            type="button"
                            disabled={savingOrder}
                            onClick={() => submitOrderUpdate("CANCELLED")}
                            className="rounded-md border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                          >
                            Batalkan
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="rounded-md bg-[#F7F7F7] p-3.5 text-xs">
                      <p className="font-bold text-[#111111]">{selectedOrder.customerName}</p>
                      <p className="text-[#555555]">{selectedOrder.customerWhatsapp}</p>
                      <p className="mt-1 text-[#666666]">{selectedOrder.shippingAddress}</p>
                      <ul className="mt-2.5 space-y-2 border-t border-[#E5E5E5] pt-2.5">
                        {selectedOrder.items.map((item) => {
                          const existingProduct = item.productId
                            ? products.find((p) => p.id === item.productId)
                            : null;
                          return (
                            <li
                              key={item.id}
                              className="flex items-start justify-between gap-2 text-[#444444]"
                            >
                              <div className="min-w-0">
                                {existingProduct ? (
                                  <button
                                    type="button"
                                    onClick={() => handleJumpToProduct(item.productId)}
                                    className="text-left font-semibold text-[#111111] underline decoration-[#D4D4D4] underline-offset-2 hover:decoration-[#111111]"
                                  >
                                    {item.productName}
                                  </button>
                                ) : (
                                  <span className="inline-flex flex-wrap items-center gap-1.5">
                                    <span className="text-[#888888] line-through">
                                      {item.productName}
                                    </span>
                                    <span className="rounded bg-[#E5E5E5] px-1.5 py-0.5 text-[10px] font-medium text-[#555555]">
                                      Produk telah dihapus
                                    </span>
                                  </span>
                                )}
                                <p className="text-[11px] text-[#666666]">
                                  {item.skuCode ? `SKU: ${item.skuCode} • ` : ""}
                                  {item.color && item.color !== "Standard" ? `${item.color} / ` : ""}
                                  Size {item.size} • x{item.quantity}
                                </p>
                              </div>
                              <span className="shrink-0 font-semibold text-[#111111]">
                                {formatRupiah(item.price * item.quantity)}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-[#333333]">
                        Status Pesanan
                      </label>
                      <select
                        value={orderStatus}
                        onChange={(e) => setOrderStatus(e.target.value)}
                        className="w-full rounded-md border border-[#E5E5E5] bg-white px-3.5 py-2 text-sm focus:border-[#111111] focus:outline-none"
                      >
                        <option value="PENDING_PAYMENT">Menunggu Pembayaran</option>
                        <option value="PROCESSING">Diproses (Sudah Bayar)</option>
                        <option value="SHIPPED">Dikirim (Input Resi)</option>
                        <option value="COMPLETED">Selesai</option>
                        <option value="CANCELLED">Dibatalkan</option>
                      </select>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-[#333333]">
                        Nama Kurir Ekspedisi
                      </label>
                      <input
                        type="text"
                        value={orderCourier}
                        onChange={(e) => setOrderCourier(e.target.value)}
                        placeholder="J&T Express, JNE, SiCepat, SPX"
                        className="w-full rounded-md border border-[#E5E5E5] px-3.5 py-2 text-sm focus:border-[#111111] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-[#333333]">
                        Nomor Resi Pengiriman
                      </label>
                      <input
                        type="text"
                        value={orderResi}
                        onChange={(e) => setOrderResi(e.target.value)}
                        placeholder="JP8829104421"
                        className="w-full rounded-md border border-[#E5E5E5] px-3.5 py-2 text-sm focus:border-[#111111] focus:outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={savingOrder}
                      className="w-full rounded-md bg-[#111111] py-2.5 text-sm font-semibold text-white hover:bg-[#2A2A2A] disabled:opacity-50"
                    >
                      {savingOrder ? "Menyimpan..." : "Simpan & Update Resi"}
                    </button>
                  </form>
                ) : (
                  <div className="py-12 text-center text-xs text-[#666666]">
                    <Package className="mx-auto mb-2 h-8 w-8 text-[#CCCCCC]" />
                    Pilih pesanan di sebelah kiri.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: SETTINGS */}
          {activeTab === "settings" && (
            <form onSubmit={handleSaveSettings} className="space-y-6">
              <div className="rounded-lg border border-[#E5E5E5] bg-white p-6">
                <div className="border-b border-[#E5E5E5] pb-4">
                  <h2 className="text-base font-bold text-[#111111]">
                    Identitas Toko &amp; Tentang Kami
                  </h2>
                  <p className="mt-0.5 text-xs text-[#666666]">
                    Informasi ini tampil di header, footer, dan bagian Tentang Kami di halaman depan.
                  </p>
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#333333]">Nama Toko</label>
                    <input
                      type="text"
                      value={settings.storeName}
                      onChange={(e) => setSettings({ ...settings, storeName: e.target.value })}
                      className="w-full rounded-md border border-[#E5E5E5] px-3.5 py-2 text-sm focus:border-[#111111] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#333333]">
                      Nomor WhatsApp Admin (08 / 62 / +62)
                    </label>
                    <input
                      type="tel"
                      inputMode="tel"
                      pattern="^(\+62|62|0)[0-9]{8,13}$"
                      required
                      minLength={9}
                      maxLength={16}
                      value={settings.whatsappNumber}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          whatsappNumber: sanitizePhoneInput(e.target.value, 16),
                        })
                      }
                      className="w-full rounded-md border border-[#E5E5E5] px-3.5 py-2 text-sm focus:border-[#111111] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#333333]">Lokasi Toko</label>
                    <input
                      type="text"
                      value={settings.storeLocation}
                      onChange={(e) => setSettings({ ...settings, storeLocation: e.target.value })}
                      className="w-full rounded-md border border-[#E5E5E5] px-3.5 py-2 text-sm focus:border-[#111111] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#333333]">Jam Operasional</label>
                    <input
                      type="text"
                      value={settings.operationalHours}
                      onChange={(e) => setSettings({ ...settings, operationalHours: e.target.value })}
                      className="w-full rounded-md border border-[#E5E5E5] px-3.5 py-2 text-sm focus:border-[#111111] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-xs font-semibold text-[#333333]">Instagram</label>
                    <input
                      type="text"
                      value={settings.instagramHandle}
                      onChange={(e) => setSettings({ ...settings, instagramHandle: e.target.value })}
                      className="w-full rounded-md border border-[#E5E5E5] px-3.5 py-2 text-sm focus:border-[#111111] focus:outline-none sm:max-w-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-xs font-semibold text-[#333333]">
                      Deskripsi Tentang Kami
                    </label>
                    <textarea
                      rows={3}
                      value={settings.aboutDescription}
                      onChange={(e) => setSettings({ ...settings, aboutDescription: e.target.value })}
                      className="w-full rounded-md border border-[#E5E5E5] px-3.5 py-2 text-sm focus:border-[#111111] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-[#E5E5E5] bg-white p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E5E5] pb-4">
                  <div>
                    <h2 className="text-base font-bold text-[#111111]">
                      Metode Pembayaran (QRIS, E-Wallet, Transfer Bank &amp; Lainnya)
                    </h2>
                    <p className="mt-0.5 text-xs text-[#666666]">
                      Tambahkan channel pembayaran apa saja (QRIS, GoPay, OVO, DANA, ShopeePay,
                      BCA, Mandiri, dll.). Hanya metode yang aktif yang tampil saat checkout.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setSettings((prev) => ({
                        ...prev,
                        paymentMethods: [
                          ...prev.paymentMethods,
                          {
                            id: `pm-${Date.now()}`,
                            type: "EWALLET",
                            label: "E-Wallet / Bank Baru",
                            accountNumber: "",
                            accountHolder: prev.storeName || "WEARFOLIO",
                            qrImageUrl: "",
                            isActive: true,
                          },
                        ],
                      }))
                    }
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#111111] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#2A2A2A]"
                  >
                    <Plus className="h-3.5 w-3.5" /> Tambah Metode
                  </button>
                </div>

                <div className="mt-5 space-y-4">
                  {settings.paymentMethods.map((pm, idx) => (
                    <div
                      key={pm.id}
                      className="rounded-lg border border-[#E5E5E5] bg-[#FAFAFA] p-4"
                    >
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="rounded bg-[#111111] px-2 py-0.5 text-[10px] font-semibold text-white">
                            {pm.type === "QRIS"
                              ? "QRIS"
                              : pm.type === "EWALLET"
                              ? "E-Wallet"
                              : pm.type === "BANK_TRANSFER"
                              ? "Transfer Bank"
                              : "Lainnya"}
                          </span>
                          <span className="text-sm font-bold text-[#111111]">{pm.label}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <label className="flex items-center gap-1.5 text-xs font-medium text-[#333333]">
                            <input
                              type="checkbox"
                              checked={pm.isActive}
                              onChange={(e) =>
                                setSettings((prev) => ({
                                  ...prev,
                                  paymentMethods: prev.paymentMethods.map((item, i) =>
                                    i === idx ? { ...item, isActive: e.target.checked } : item
                                  ),
                                }))
                              }
                              className="h-4 w-4 accent-[#111111]"
                            />
                            Aktif
                          </label>
                          <button
                            type="button"
                            disabled={settings.paymentMethods.length <= 1}
                            onClick={() =>
                              setSettings((prev) => ({
                                ...prev,
                                paymentMethods: prev.paymentMethods.filter((_, i) => i !== idx),
                              }))
                            }
                            className="rounded p-1.5 text-[#888888] hover:bg-red-50 hover:text-red-600 disabled:opacity-30"
                            title="Hapus metode"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-[#555555]">
                            Tipe Channel
                          </label>
                          <select
                            value={pm.type}
                            onChange={(e) =>
                              setSettings((prev) => ({
                                ...prev,
                                paymentMethods: prev.paymentMethods.map((item, i) =>
                                  i === idx
                                    ? { ...item, type: e.target.value as PaymentMethodType }
                                    : item
                                ),
                              }))
                            }
                            className="w-full rounded-md border border-[#E5E5E5] bg-white px-3 py-2 text-xs focus:border-[#111111] focus:outline-none"
                          >
                            <option value="QRIS">QRIS</option>
                            <option value="EWALLET">E-Wallet (GoPay/DANA/OVO/ShopeePay)</option>
                            <option value="BANK_TRANSFER">Transfer Bank</option>
                            <option value="OTHER">Lainnya</option>
                          </select>
                        </div>

                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-[#555555]">
                            Nama Channel *
                          </label>
                          <input
                            type="text"
                            required
                            value={pm.label}
                            onChange={(e) =>
                              setSettings((prev) => ({
                                ...prev,
                                paymentMethods: prev.paymentMethods.map((item, i) =>
                                  i === idx ? { ...item, label: e.target.value } : item
                                ),
                              }))
                            }
                            placeholder="Misal: GoPay, DANA, BCA, QRIS"
                            className="w-full rounded-md border border-[#E5E5E5] bg-white px-3 py-2 text-xs focus:border-[#111111] focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-[#555555]">
                            No. Rekening / No. HP E-Wallet
                          </label>
                          <input
                            type="tel"
                            inputMode="numeric"
                            value={pm.accountNumber}
                            onChange={(e) =>
                              setSettings((prev) => ({
                                ...prev,
                                paymentMethods: prev.paymentMethods.map((item, i) =>
                                  i === idx
                                    ? { ...item, accountNumber: digitsOnly(e.target.value, 24) }
                                    : item
                                ),
                              }))
                            }
                            placeholder="Hanya angka (kosongkan jika QRIS)"
                            className="w-full rounded-md border border-[#E5E5E5] bg-white px-3 py-2 text-xs focus:border-[#111111] focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-[#555555]">
                            Atas Nama / Merchant
                          </label>
                          <input
                            type="text"
                            value={pm.accountHolder}
                            onChange={(e) =>
                              setSettings((prev) => ({
                                ...prev,
                                paymentMethods: prev.paymentMethods.map((item, i) =>
                                  i === idx ? { ...item, accountHolder: e.target.value } : item
                                ),
                              }))
                            }
                            placeholder="WEARFOLIO OFFICIAL"
                            className="w-full rounded-md border border-[#E5E5E5] bg-white px-3 py-2 text-xs focus:border-[#111111] focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
                        <div className="flex flex-1 gap-2">
                          <input
                            type="text"
                            value={pm.qrImageUrl}
                            onChange={(e) =>
                              setSettings((prev) => ({
                                ...prev,
                                paymentMethods: prev.paymentMethods.map((item, i) =>
                                  i === idx ? { ...item, qrImageUrl: e.target.value } : item
                                ),
                              }))
                            }
                            placeholder="URL Gambar QR (opsional untuk QRIS / QR E-Wallet)"
                            className="flex-1 rounded-md border border-[#E5E5E5] bg-white px-3 py-1.5 text-xs focus:border-[#111111] focus:outline-none"
                          />
                          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#E5E5E5] bg-white px-3 py-1.5 text-xs font-semibold text-[#111111] hover:border-[#111111]">
                            <Upload className="h-3.5 w-3.5" />
                            {uploadingImage ? "..." : "Upload QR"}
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  handleUploadSingleFile(file, (url) =>
                                    setSettings((prev) => ({
                                      ...prev,
                                      paymentMethods: prev.paymentMethods.map((item, i) =>
                                        i === idx ? { ...item, qrImageUrl: url } : item
                                      ),
                                    }))
                                  );
                                }
                              }}
                            />
                          </label>
                        </div>
                        {pm.qrImageUrl && (
                          <div className="flex items-center gap-2">
                            <QrCode className="h-4 w-4 text-[#666666]" />
                            <img
                              src={pm.qrImageUrl}
                              alt={pm.label}
                              className="h-12 w-12 rounded border border-[#E5E5E5] bg-white object-contain p-0.5"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="rounded-md bg-[#111111] px-6 py-3 text-sm font-semibold text-white hover:bg-[#2A2A2A] disabled:opacity-50"
                >
                  {savingSettings ? "Menyimpan..." : "Simpan Semua Pengaturan"}
                </button>
              </div>
            </form>
          )}
        </main>
      </div>

      {/* PRODUCT CREATE / EDIT MODAL (SPU + MULTI-PHOTO + SKU BUILDER) */}
      {productModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-lg bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-3">
              <h2 className="text-base font-bold text-[#111111]">
                {editingProductId ? "Edit Produk (SPU & SKU)" : "Tambah Produk Baru (SPU & SKU)"}
              </h2>
              <button
                onClick={() => setProductModalOpen(false)}
                className="rounded-md p-1.5 text-[#666666] hover:bg-[#F7F7F7]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="mt-4 space-y-5">
              {/* Basic Info + SPU */}
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#333333]">
                    Kode SPU *
                  </label>
                  <input
                    type="text"
                    required
                    value={productForm.spuCode}
                    onChange={(e) =>
                      setProductForm({ ...productForm, spuCode: e.target.value.toUpperCase() })
                    }
                    placeholder="WF-TEE-001"
                    className="w-full rounded-md border border-[#E5E5E5] px-3 py-2 text-sm uppercase focus:border-[#111111] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-[#333333]">
                    Nama Produk *
                  </label>
                  <input
                    type="text"
                    required
                    value={productForm.name}
                    onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                    placeholder="Oversized Heavyweight Tee"
                    className="w-full rounded-md border border-[#E5E5E5] px-3 py-2 text-sm focus:border-[#111111] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#333333]">
                    Kategori *
                  </label>
                  <select
                    value={productForm.categoryId}
                    onChange={(e) => {
                      const cat = categories.find((c) => c.id === e.target.value);
                      setProductForm({
                        ...productForm,
                        categoryId: e.target.value,
                        category: cat?.name || productForm.category,
                      });
                    }}
                    className="w-full rounded-md border border-[#E5E5E5] bg-white px-3 py-2 text-sm focus:border-[#111111] focus:outline-none"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-end pb-1.5">
                  <label className="flex items-center gap-2 text-xs font-semibold text-[#333333]">
                    <input
                      type="checkbox"
                      checked={productForm.isActive}
                      onChange={(e) =>
                        setProductForm({ ...productForm, isActive: e.target.checked })
                      }
                      className="h-4 w-4 accent-[#111111]"
                    />
                    Tampilkan di Website Public (Aktif)
                  </label>
                </div>
              </div>

              {/* Multiple Photo Upload Gallery */}
              <div className="rounded-lg border border-[#E5E5E5] bg-[#FAFAFA] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-[#111111]">
                      Galeri Foto Produk ({productForm.images.length}/{MAX_PRODUCT_IMAGES} foto)
                    </p>
                    <p className="text-[11px] text-[#666666]">
                      Maks. 5 MB / foto (JPG, PNG, WEBP, AVIF, SVG) — otomatis dikompres ke WebP.
                    </p>
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#111111] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2A2A2A]">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingImage ? "Mengunggah..." : "Upload Banyak Foto"}
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files && e.target.files.length > 0) {
                          handleUploadMultipleFiles(e.target.files);
                          e.target.value = "";
                        }
                      }}
                    />
                  </label>
                </div>

                {/* Add via URL */}
                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={productForm.newImageUrl}
                    onChange={(e) =>
                      setProductForm({ ...productForm, newImageUrl: e.target.value })
                    }
                    placeholder="Atau tempel URL gambar lalu klik Tambah..."
                    className="flex-1 rounded-md border border-[#E5E5E5] bg-white px-3 py-1.5 text-xs focus:border-[#111111] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const url = productForm.newImageUrl.trim();
                      if (!url) return;
                      setProductForm((prev) => ({
                        ...prev,
                        images: [...prev.images, url],
                        newImageUrl: "",
                      }));
                    }}
                    className="rounded-md border border-[#E5E5E5] bg-white px-3 py-1.5 text-xs font-semibold text-[#111111] hover:border-[#111111]"
                  >
                    + URL
                  </button>
                </div>

                {productForm.images.length > 0 && (
                  <div className="mt-3 grid grid-cols-4 gap-2.5 sm:grid-cols-5">
                    {productForm.images.map((url, idx) => (
                      <div
                        key={`${url}-${idx}`}
                        className="group relative aspect-square overflow-hidden rounded-md border border-[#E5E5E5] bg-white"
                      >
                        <img src={url} alt={`Foto ${idx + 1}`} className="h-full w-full object-cover" />
                        {idx === 0 && (
                          <span className="absolute left-1 top-1 rounded bg-[#111111] px-1.5 py-0.5 text-[9px] font-semibold text-white">
                            Utama
                          </span>
                        )}
                        <div className="absolute right-1 top-1 flex gap-1">
                          {idx > 0 && (
                            <button
                              type="button"
                              title="Jadikan foto utama"
                              onClick={() =>
                                setProductForm((prev) => {
                                  const next = [...prev.images];
                                  const [picked] = next.splice(idx, 1);
                                  next.unshift(picked);
                                  return { ...prev, images: next };
                                })
                              }
                              className="rounded bg-white/90 p-1 text-[#111111] shadow-xs hover:bg-white"
                            >
                              <Star className="h-3 w-3" />
                            </button>
                          )}
                          <button
                            type="button"
                            title="Hapus foto"
                            onClick={() =>
                              setProductForm((prev) => ({
                                ...prev,
                                images: prev.images.filter((_, i) => i !== idx),
                              }))
                            }
                            className="rounded bg-white/90 p-1 text-red-600 shadow-xs hover:bg-white"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* SKU Variants Builder */}
              <div className="rounded-lg border border-[#E5E5E5] bg-[#FAFAFA] p-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-[#111111]">
                      Varian SKU ({productForm.skus.length} varian • Total Stok:{" "}
                      {productForm.skus.reduce((s, r) => s + (Number(r.stock) || 0), 0)} pcs)
                    </p>
                    <p className="text-[11px] text-[#666666]">
                      Atur kode SKU, warna, ukuran, harga, dan stok untuk tiap varian.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setProductForm((prev) => ({
                        ...prev,
                        skus: [
                          ...prev.skus,
                          {
                            skuCode: "",
                            color: "",
                            size: "",
                            price: "",
                            stock: "",
                            imageUrl: "",
                          },
                        ],
                      }))
                    }
                    className="inline-flex items-center gap-1 rounded-md border border-[#111111] bg-white px-3 py-1.5 text-xs font-semibold text-[#111111] hover:bg-[#111111] hover:text-white"
                  >
                    <Plus className="h-3.5 w-3.5" /> Tambah SKU
                  </button>
                </div>

                <div className="mt-3 grid grid-cols-12 gap-2 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-[#666666]">
                  <span className="col-span-4">Kode SKU *</span>
                  <span className="col-span-2">Warna *</span>
                  <span className="col-span-1 text-center">Size *</span>
                  <span className="col-span-2">Harga (Rp) *</span>
                  <span className="col-span-2">Stok *</span>
                  <span className="col-span-1" />
                </div>

                <div className="mt-1.5 space-y-2">
                  {productForm.skus.map((sku, idx) => (
                    <div
                      key={sku.id || idx}
                      className="space-y-2 rounded-md border border-[#E5E5E5] bg-white p-2.5"
                    >
                      <div className="grid grid-cols-12 items-center gap-2">
                        <input
                          type="text"
                          required
                          minLength={3}
                          value={sku.skuCode}
                          onChange={(e) =>
                            setProductForm((prev) => ({
                              ...prev,
                              skus: prev.skus.map((r, i) =>
                                i === idx
                                  ? {
                                      ...r,
                                      skuCode: e.target.value
                                        .replace(/[^a-zA-Z0-9-_]/g, "")
                                        .toUpperCase(),
                                    }
                                  : r
                              ),
                            }))
                          }
                          placeholder="WF-TEE-BLK-M"
                          className="col-span-4 rounded border border-[#E5E5E5] px-2 py-1.5 text-xs uppercase focus:border-[#111111] focus:outline-none"
                        />
                        <input
                          type="text"
                          required
                          value={sku.color}
                          onChange={(e) =>
                            setProductForm((prev) => ({
                              ...prev,
                              skus: prev.skus.map((r, i) =>
                                i === idx ? { ...r, color: e.target.value } : r
                              ),
                            }))
                          }
                          placeholder="Hitam"
                          className="col-span-2 rounded border border-[#E5E5E5] px-2 py-1.5 text-xs focus:border-[#111111] focus:outline-none"
                        />
                        <input
                          type="text"
                          required
                          value={sku.size}
                          onChange={(e) =>
                            setProductForm((prev) => ({
                              ...prev,
                              skus: prev.skus.map((r, i) =>
                                i === idx ? { ...r, size: e.target.value.toUpperCase() } : r
                              ),
                            }))
                          }
                          placeholder="M"
                          className="col-span-1 rounded border border-[#E5E5E5] px-2 py-1.5 text-center text-xs uppercase focus:border-[#111111] focus:outline-none"
                        />
                        <input
                          type="text"
                          inputMode="numeric"
                          required
                          value={sku.price}
                          onChange={(e) =>
                            setProductForm((prev) => ({
                              ...prev,
                              skus: prev.skus.map((r, i) =>
                                i === idx ? { ...r, price: digitsOnly(e.target.value, 9) } : r
                              ),
                            }))
                          }
                          placeholder="150000"
                          className="col-span-2 rounded border border-[#E5E5E5] px-2 py-1.5 text-xs focus:border-[#111111] focus:outline-none"
                        />
                        <input
                          type="text"
                          inputMode="numeric"
                          required
                          value={sku.stock}
                          onChange={(e) =>
                            setProductForm((prev) => ({
                              ...prev,
                              skus: prev.skus.map((r, i) =>
                                i === idx ? { ...r, stock: digitsOnly(e.target.value, 6) } : r
                              ),
                            }))
                          }
                          placeholder="10"
                          className="col-span-2 rounded border border-[#E5E5E5] px-2 py-1.5 text-xs focus:border-[#111111] focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={productForm.skus.length <= 1}
                          onClick={() =>
                            setProductForm((prev) => ({
                              ...prev,
                              skus: prev.skus.filter((_, i) => i !== idx),
                            }))
                          }
                          className="col-span-1 flex justify-center text-[#888888] hover:text-red-600 disabled:opacity-30"
                          title="Hapus varian"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {/* Optional Per-SKU Image */}
                      <div className="flex items-center gap-2 border-t border-[#F0F0F0] pt-2">
                        {sku.imageUrl ? (
                          <img
                            src={sku.imageUrl}
                            alt={sku.skuCode}
                            className="h-8 w-8 shrink-0 rounded border border-[#E5E5E5] object-cover"
                          />
                        ) : (
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-dashed border-[#D4D4D4] bg-[#FAFAFA] text-[9px] text-[#888888]">
                            Foto
                          </div>
                        )}
                        <input
                          type="text"
                          value={sku.imageUrl || ""}
                          onChange={(e) =>
                            setProductForm((prev) => ({
                              ...prev,
                              skus: prev.skus.map((r, i) =>
                                i === idx ? { ...r, imageUrl: e.target.value } : r
                              ),
                            }))
                          }
                          placeholder="URL foto khusus SKU ini (opsional)"
                          className="flex-1 rounded border border-[#E5E5E5] px-2 py-1 text-[11px] focus:border-[#111111] focus:outline-none"
                        />
                        <label className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#E5E5E5] bg-[#F7F7F7] px-2.5 py-1 text-[11px] font-medium text-[#111111] hover:border-[#111111]">
                          <Upload className="h-3 w-3" />
                          Upload
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                handleUploadSingleFile(file, (url) =>
                                  setProductForm((prev) => ({
                                    ...prev,
                                    skus: prev.skus.map((r, i) =>
                                      i === idx ? { ...r, imageUrl: url } : r
                                    ),
                                  }))
                                );
                              }
                            }}
                          />
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="block text-xs font-semibold text-[#333333]">
                    Deskripsi Produk *
                  </label>
                  <span
                    className={`text-[11px] ${
                      productForm.description.trim().length > 0 &&
                      productForm.description.trim().length < 5
                        ? "font-semibold text-red-600"
                        : "text-[#888888]"
                    }`}
                  >
                    Minimal 5 karakter ({productForm.description.trim().length}/5)
                  </span>
                </div>
                <textarea
                  required
                  minLength={5}
                  rows={3}
                  value={productForm.description}
                  onChange={(e) => {
                    setProductForm({ ...productForm, description: e.target.value });
                    if (productFormError) setProductFormError("");
                  }}
                  placeholder="Jelaskan bahan, potongan, dan keunggulan produk (min. 5 karakter)..."
                  className="w-full rounded-md border border-[#E5E5E5] px-3 py-2 text-sm focus:border-[#111111] focus:outline-none"
                />
              </div>

              {productFormError && (
                <div className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
                  {productFormError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setProductModalOpen(false)}
                  className="rounded-md border border-[#E5E5E5] px-4 py-2 text-xs font-semibold text-[#555555] hover:bg-[#F7F7F7]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingProduct}
                  className="rounded-md bg-[#111111] px-5 py-2 text-xs font-semibold text-white hover:bg-[#2A2A2A] disabled:opacity-50"
                >
                  {savingProduct ? "Menyimpan..." : "Simpan Produk"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
