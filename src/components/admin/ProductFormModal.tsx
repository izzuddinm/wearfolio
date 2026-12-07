"use client";

import { useMemo, useRef, useState } from "react";
import { Plus, RefreshCw, Star, Trash2, Upload, X } from "lucide-react";
import { apiRequest, formatApiError } from "@/lib/api-client";
import { uploadCompressedImage } from "@/lib/upload-client";
import { FEATURES } from "@/lib/features";
import { CurrencyInput } from "@/components/ui/CurrencyInput";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import { FASHION_COLOR_PRESETS, isLightSwatch, resolveColorHex } from "@/lib/color-swatch";
import {
  MAX_PRODUCT_IMAGES,
  type AdminCategory,
  type AdminProduct,
  type ProductFormState,
} from "./types";

interface ProductFormModalProps {
  editingProductId: string | null;
  initialForm: ProductFormState;
  categories: AdminCategory[];
  existingSpuCodes?: string[];
  onClose: () => void;
  onSaved: (product: AdminProduct, isEdit: boolean) => void;
}

function cleanAlphaNum(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
}

function generateNextSpuCode(category: string, existingSpus: Set<string>): string {
  const catCode = cleanAlphaNum(category).slice(0, 3) || "PRD";
  const prefix = `WF${catCode}`;
  let seq = 1;
  while (seq < 9999) {
    const candidate = `${prefix}${String(seq).padStart(3, "0")}`;
    if (!existingSpus.has(candidate)) return candidate;
    seq += 1;
  }
  return `${prefix}${Date.now().toString().slice(-4)}`;
}

function buildAutoSkuCode(
  spuCode: string,
  color: string,
  size: string,
  idx: number,
  used: Set<string>
): string {
  const spu = cleanAlphaNum(spuCode) || "WFPRD001";
  const colorCode = cleanAlphaNum(color).slice(0, 3);
  const sizeCode = cleanAlphaNum(size).slice(0, 4);
  const base = colorCode || sizeCode ? `${spu}${colorCode}${sizeCode}` : `${spu}V${idx + 1}`;
  let candidate = base;
  let suffix = 2;
  while (used.has(candidate)) {
    candidate = `${base}${suffix}`;
    suffix += 1;
  }
  used.add(candidate);
  return candidate;
}

function syncAutoSkus(
  skus: ProductFormState["skus"],
  spuCode: string,
  manualRows: Set<number>
): ProductFormState["skus"] {
  const used = new Set<string>();
  skus.forEach((row, i) => {
    if (manualRows.has(i) && row.skuCode.trim()) {
      used.add(cleanAlphaNum(row.skuCode));
    }
  });
  return skus.map((row, i) => {
    if (manualRows.has(i)) return row;
    return {
      ...row,
      skuCode: buildAutoSkuCode(spuCode, row.color, row.size, i, used),
    };
  });
}

function serializeProductForm(f: ProductFormState): string {
  return JSON.stringify({
    spuCode: f.spuCode.trim().toUpperCase(),
    name: f.name.trim(),
    categoryId: f.categoryId,
    category: f.category,
    description: f.description.trim(),
    images: f.images,
    isActive: f.isActive,
    skus: f.skus.map((s) => ({
      id: s.id || "",
      skuCode: s.skuCode.trim().toUpperCase(),
      color: s.color.trim(),
      size: s.size.trim().toUpperCase(),
      price: String(s.price).trim(),
      stock: String(s.stock).trim(),
      imageUrl: (s.imageUrl || "").trim(),
    })),
  });
}

export function ProductFormModal({
  editingProductId,
  initialForm,
  categories,
  existingSpuCodes = [],
  onClose,
  onSaved,
}: ProductFormModalProps) {
  const existingSpuSet = useMemo(
    () => new Set(existingSpuCodes.map((c) => cleanAlphaNum(c))),
    [existingSpuCodes]
  );

  const [spuManuallyEdited, setSpuManuallyEdited] = useState(Boolean(editingProductId));
  const [manualSkuRows, setManualSkuRows] = useState<Set<number>>(() =>
    editingProductId ? new Set(initialForm.skus.map((_, i) => i)) : new Set()
  );

  const [form, setForm] = useState<ProductFormState>(() => {
    if (editingProductId || initialForm.spuCode.trim()) return initialForm;
    const autoSpu = generateNextSpuCode(initialForm.category, existingSpuSet);
    const autoSkus = syncAutoSkus(initialForm.skus, autoSpu, new Set());
    return { ...initialForm, spuCode: autoSpu, skus: autoSkus };
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [openColorRow, setOpenColorRow] = useState<number | null>(null);
  const colorBlurTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const openColorPopover = (idx: number) => {
    if (colorBlurTimerRef.current) {
      clearTimeout(colorBlurTimerRef.current);
      colorBlurTimerRef.current = null;
    }
    setOpenColorRow(idx);
  };

  const scheduleCloseColorPopover = (idx: number) => {
    if (colorBlurTimerRef.current) clearTimeout(colorBlurTimerRef.current);
    colorBlurTimerRef.current = setTimeout(() => {
      setOpenColorRow((curr) => (curr === idx ? null : curr));
    }, 150);
  };

  const initialSnapshot = useMemo(() => serializeProductForm(initialForm), [initialForm]);
  const hasChanges = useMemo(
    () => !editingProductId || serializeProductForm(form) !== initialSnapshot,
    [editingProductId, form, initialSnapshot]
  );

  const handleUploadMultiple = async (files: FileList) => {
    const fileArr = Array.from(files);
    if (form.images.length + fileArr.length > MAX_PRODUCT_IMAGES) {
      setError(`Maksimal ${MAX_PRODUCT_IMAGES} foto per produk.`);
      return;
    }
    setError("");
    setUploading(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of fileArr) {
        uploadedUrls.push(await uploadCompressedImage(file));
      }
      if (uploadedUrls.length > 0) {
        setForm((prev) => ({ ...prev, images: [...prev.images, ...uploadedUrls] }));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : formatApiError(err, "Gagal mengunggah foto."));
    } finally {
      setUploading(false);
    }
  };

  const handleUploadSkuImage = async (idx: number, file: File) => {
    setError("");
    setUploading(true);
    try {
      const url = await uploadCompressedImage(file);
      setForm((prev) => ({
        ...prev,
        skus: prev.skus.map((r, i) => (i === idx ? { ...r, imageUrl: url } : r)),
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : formatApiError(err, "Gagal mengunggah gambar SKU."));
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const spuTrim = form.spuCode.trim().toUpperCase();
    const nameTrim = form.name.trim();
    const descTrim = form.description.trim();

    if (!/^[A-Z0-9]{3,}$/.test(spuTrim)) {
      setError("Kode SPU hanya boleh berisi huruf dan angka (minimal 3 karakter, tanpa simbol).");
      return;
    }
    if (nameTrim.length < 2) {
      setError("Nama produk minimal 2 karakter.");
      return;
    }
    if (descTrim.length < 5) {
      setError("Deskripsi produk minimal 5 karakter.");
      return;
    }
    if (form.images.length === 0) {
      setError("Unggah minimal 1 foto produk.");
      return;
    }
    if (form.images.length > MAX_PRODUCT_IMAGES) {
      setError(`Maksimal ${MAX_PRODUCT_IMAGES} foto per produk.`);
      return;
    }
    if (form.skus.length === 0) {
      setError("Tambahkan minimal 1 varian SKU.");
      return;
    }

    const seenSkuCodes = new Set<string>();
    for (let i = 0; i < form.skus.length; i++) {
      const s = form.skus[i];
      const skuCodeTrim = s.skuCode.trim().toUpperCase();
      const priceVal = Number(s.price);
      const stockVal = Number(s.stock);
      if (!/^[A-Z0-9]{3,}$/.test(skuCodeTrim)) {
        setError(
          `Kode SKU #${i + 1} hanya boleh berisi huruf dan angka (minimal 3 karakter, tanpa simbol).`
        );
        return;
      }
      if (seenSkuCodes.has(skuCodeTrim)) {
        setError(`Kode SKU "${skuCodeTrim}" duplikat di dalam form.`);
        return;
      }
      seenSkuCodes.add(skuCodeTrim);
      if (!s.color.trim() || !s.size.trim()) {
        setError(`Warna dan ukuran pada SKU #${i + 1} wajib diisi.`);
        return;
      }
      if (!Number.isFinite(priceVal) || priceVal < 1000 || priceVal > 100000000) {
        setError(`Harga SKU #${i + 1} harus antara Rp 1.000 s.d. Rp 100.000.000.`);
        return;
      }
      if (!Number.isInteger(stockVal) || stockVal < 0 || stockVal > 100000) {
        setError(`Stok SKU #${i + 1} harus bilangan bulat 0 s.d. 100.000.`);
        return;
      }
    }

    setSaving(true);
    try {
      const selectedCat = FEATURES.categories
        ? categories.find((c) => c.id === form.categoryId)
        : undefined;
      const payload = {
        spuCode: spuTrim,
        name: nameTrim,
        categoryId: FEATURES.categories ? selectedCat?.id || null : form.categoryId || null,
        category: FEATURES.categories
          ? selectedCat?.name || form.category || "Umum"
          : form.category || "Umum",
        description: descTrim,
        images: form.images,
        imageUrl: form.images[0],
        isActive: form.isActive,
        skus: form.skus.map((s) => ({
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
        onSaved(normalized, Boolean(editingProductId));
      }
    } catch (err) {
      setError(formatApiError(err, "Gagal menyimpan produk."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto overscroll-contain rounded-lg bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-3">
          <h2 className="text-base font-bold text-[#111111]">
            {editingProductId ? "Edit Produk (SPU & SKU)" : "Tambah Produk Baru (SPU & SKU)"}
          </h2>
          <button onClick={onClose} className="rounded-md p-1.5 text-[#666666] hover:bg-[#F7F7F7]">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <div className="mb-1 flex items-center justify-between gap-1">
                <label className="block text-xs font-semibold text-[#333333]">Kode SPU *</label>
                <button
                  type="button"
                  onClick={() => {
                    const nextSpu = generateNextSpuCode(form.category, existingSpuSet);
                    setSpuManuallyEdited(false);
                    setForm((prev) => ({
                      ...prev,
                      spuCode: nextSpu,
                      skus: syncAutoSkus(prev.skus, nextSpu, manualSkuRows),
                    }));
                  }}
                  title="Generate kode SPU otomatis sesuai kategori"
                  className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold text-[#555555] hover:bg-[#F0F0F0] hover:text-[#111111]"
                >
                  <RefreshCw className="h-3 w-3" /> Auto
                </button>
              </div>
              <input
                type="text"
                required
                minLength={3}
                value={form.spuCode}
                onChange={(e) => {
                  const nextSpu = e.target.value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
                  setSpuManuallyEdited(true);
                  setForm((prev) => ({
                    ...prev,
                    spuCode: nextSpu,
                    skus: syncAutoSkus(prev.skus, nextSpu, manualSkuRows),
                  }));
                }}
                placeholder="WFKAO001"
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
                minLength={2}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Oversized Heavyweight Tee"
                className="w-full rounded-md border border-[#E5E5E5] px-3 py-2 text-sm focus:border-[#111111] focus:outline-none"
              />
            </div>
          </div>

          <div className={FEATURES.categories ? "grid gap-3 sm:grid-cols-2" : "flex items-center"}>
            {FEATURES.categories && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#333333]">Kategori *</label>
                <select
                  value={form.categoryId}
                  onChange={(e) => {
                    const cat = categories.find((c) => c.id === e.target.value);
                    const nextCatName = cat?.name || form.category;
                    setForm((prev) => {
                      const nextSpu =
                        !editingProductId && !spuManuallyEdited
                          ? generateNextSpuCode(nextCatName, existingSpuSet)
                          : prev.spuCode;
                      return {
                        ...prev,
                        categoryId: e.target.value,
                        category: nextCatName,
                        spuCode: nextSpu,
                        skus:
                          nextSpu !== prev.spuCode
                            ? syncAutoSkus(prev.skus, nextSpu, manualSkuRows)
                            : prev.skus,
                      };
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
            )}
            <div className={FEATURES.categories ? "flex items-end pb-1.5" : ""}>
              <label className="flex items-center gap-2 text-xs font-semibold text-[#333333]">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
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
                  Galeri Foto Produk ({form.images.length}/{MAX_PRODUCT_IMAGES} foto)
                </p>
                <p className="text-[11px] text-[#666666]">
                  Maks. 5 MB per foto (JPG, PNG, WEBP, AVIF, SVG), dikompres ke WebP.
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#111111] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2A2A2A]">
                <Upload className="h-3.5 w-3.5" />
                {uploading ? "Mengunggah..." : "Unggah Foto"}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      handleUploadMultiple(e.target.files);
                      e.target.value = "";
                    }
                  }}
                />
              </label>
            </div>

            <div className="mt-3 flex gap-2">
              <input
                type="text"
                value={form.newImageUrl}
                onChange={(e) => setForm({ ...form, newImageUrl: e.target.value })}
                placeholder="Atau tempel URL gambar lalu klik Tambah..."
                className="flex-1 rounded-md border border-[#E5E5E5] bg-white px-3 py-1.5 text-xs focus:border-[#111111] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  const url = form.newImageUrl.trim();
                  if (!url) return;
                  setForm((prev) => ({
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

            {form.images.length > 0 && (
              <div className="mt-3 grid grid-cols-4 gap-2.5 sm:grid-cols-5">
                {form.images.map((url, idx) => (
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
                            setForm((prev) => {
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
                          setForm((prev) => ({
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
                  Varian SKU ({form.skus.length} varian • Total Stok:{" "}
                  {form.skus.reduce((s, r) => s + (Number(r.stock) || 0), 0)} pcs)
                </p>
                <p className="text-[11px] text-[#666666]">
                  Atur kode SKU, warna, ukuran, harga, dan stok untuk tiap varian.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const resetManual = new Set<number>();
                    setManualSkuRows(resetManual);
                    setForm((prev) => ({
                      ...prev,
                      skus: syncAutoSkus(prev.skus, prev.spuCode, resetManual),
                    }));
                  }}
                  title="Generate ulang semua kode SKU dari SPU + Warna + Ukuran"
                  className="inline-flex items-center gap-1 rounded-md border border-[#E4E4E7] bg-white px-2.5 py-1.5 text-xs font-medium text-[#52525B] transition hover:bg-[#F4F4F5] hover:text-[#18181B]"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Auto SKU
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => {
                      const nextSkus = [
                        ...prev.skus,
                        { skuCode: "", color: "", size: "", price: "", stock: "", imageUrl: "" },
                      ];
                      return {
                        ...prev,
                        skus: syncAutoSkus(nextSkus, prev.spuCode, manualSkuRows),
                      };
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-md border border-[#D4D4D8] bg-white px-3 py-1.5 text-xs font-semibold text-[#18181B] transition hover:bg-[#F4F4F5]"
                >
                  <Plus className="h-3.5 w-3.5" /> Tambah SKU
                </button>
              </div>
            </div>

            <div className="mt-3 hidden grid-cols-12 gap-2 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-[#666666] sm:grid">
              <span className="col-span-3">Kode SKU *</span>
              <span className="col-span-2">Warna *</span>
              <span className="col-span-1 text-center">Ukuran *</span>
              <span className="col-span-3">Harga (Rp) *</span>
              <span className="col-span-2">Stok *</span>
              <span className="col-span-1" />
            </div>

            <div className="mt-2 space-y-2.5 sm:mt-1.5 sm:space-y-2">
              {form.skus.map((sku, idx) => (
                <div
                  key={sku.id || idx}
                  className="space-y-2 rounded-md border border-[#E5E5E5] bg-white p-3 sm:p-2.5"
                >
                  <div className="grid grid-cols-2 items-center gap-2.5 sm:grid-cols-12 sm:gap-2">
                    <div className="col-span-2 sm:col-span-3">
                      <span className="mb-1 block text-[10px] font-semibold uppercase text-[#71717A] sm:hidden">
                        Kode SKU *
                      </span>
                      <input
                        type="text"
                        required
                        minLength={3}
                        value={sku.skuCode}
                        onChange={(e) => {
                          setManualSkuRows((prev) => new Set(prev).add(idx));
                          setForm((prev) => ({
                            ...prev,
                            skus: prev.skus.map((r, i) =>
                              i === idx
                                ? {
                                    ...r,
                                    skuCode: e.target.value
                                      .replace(/[^a-zA-Z0-9]/g, "")
                                      .toUpperCase(),
                                  }
                                : r
                            ),
                          }));
                        }}
                        placeholder="WFKAO001HITM"
                        className="w-full rounded border border-[#E5E5E5] px-2.5 py-1.5 text-xs uppercase focus:border-[#111111] focus:outline-none sm:px-2"
                      />
                    </div>
                    <div className="col-span-1 sm:col-span-2">
                      <span className="mb-1 block text-[10px] font-semibold uppercase text-[#71717A] sm:hidden">
                        Warna *
                      </span>
                      <div className="relative">
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            if (openColorRow === idx) {
                              setOpenColorRow(null);
                            } else {
                              openColorPopover(idx);
                            }
                          }}
                          title="Pilih warna"
                          aria-label="Pilih warna"
                          className={`absolute left-1.5 top-1/2 flex h-4 w-4 -translate-y-1/2 items-center justify-center rounded-full transition hover:scale-110 ${
                            isLightSwatch(resolveColorHex(sku.color))
                              ? "border border-[#D4D2CC]"
                              : ""
                          }`}
                          style={{
                            backgroundColor: sku.color.trim()
                              ? resolveColorHex(sku.color)
                              : "#E4E4E7",
                          }}
                        />
                        <input
                          type="text"
                          required
                          autoComplete="off"
                          value={sku.color}
                          onFocus={() => openColorPopover(idx)}
                          onClick={() => openColorPopover(idx)}
                          onBlur={() => scheduleCloseColorPopover(idx)}
                          onChange={(e) => {
                            const nextColor = e.target.value;
                            openColorPopover(idx);
                            setForm((prev) => {
                              const updated = prev.skus.map((r, i) =>
                                i === idx ? { ...r, color: nextColor } : r
                              );
                              return {
                                ...prev,
                                skus: syncAutoSkus(updated, prev.spuCode, manualSkuRows),
                              };
                            });
                          }}
                          placeholder="Ketik / pilih warna"
                          className="w-full rounded border border-[#E5E5E5] py-1.5 pl-7 pr-2 text-xs focus:border-[#111111] focus:outline-none"
                        />

                        {openColorRow === idx && (() => {
                          const q = sku.color.trim().toLowerCase();
                          const exactMatch = FASHION_COLOR_PRESETS.some(
                            (p) => p.name.toLowerCase() === q
                          );
                          const filteredPresets =
                            !q || exactMatch
                              ? FASHION_COLOR_PRESETS
                              : FASHION_COLOR_PRESETS.filter((p) =>
                                  p.name.toLowerCase().includes(q)
                                );
                          return (
                            <div
                              onMouseDown={(e) => e.preventDefault()}
                              className="absolute left-0 top-full z-40 mt-1.5 w-[330px] rounded-lg border border-[#E4E4E7] bg-white p-3 shadow-xl sm:w-[360px]"
                            >
                              <div className="mb-2 flex items-center justify-between">
                                <span className="text-[11px] font-semibold text-[#71717A]">
                                  Pilih Warna ({filteredPresets.length})
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setOpenColorRow(null)}
                                  className="text-[11px] font-medium text-[#71717A] hover:text-[#18181B]"
                                >
                                  Tutup
                                </button>
                              </div>
                              {filteredPresets.length > 0 ? (
                                <div className="grid grid-cols-3 gap-1">
                                  {filteredPresets.map((preset) => {
                                    const isSel =
                                      sku.color.trim().toLowerCase() === preset.name.toLowerCase();
                                    return (
                                      <button
                                        key={preset.name}
                                        type="button"
                                        onClick={() => {
                                          setForm((prev) => {
                                            const updated = prev.skus.map((r, i) =>
                                              i === idx ? { ...r, color: preset.name } : r
                                            );
                                            return {
                                              ...prev,
                                              skus: syncAutoSkus(
                                                updated,
                                                prev.spuCode,
                                                manualSkuRows
                                              ),
                                            };
                                          });
                                          setOpenColorRow(null);
                                        }}
                                        className={`flex items-center gap-2 rounded px-2 py-1.5 text-left text-xs whitespace-nowrap transition ${
                                          isSel
                                            ? "bg-[#F4F4F5] font-semibold text-[#18181B]"
                                            : "font-medium text-[#3F3F46] hover:bg-[#F7F7F8]"
                                        }`}
                                      >
                                        <span
                                          className={`h-3.5 w-3.5 shrink-0 rounded-full ${
                                            isLightSwatch(preset.hex)
                                              ? "border border-[#D4D2CC]"
                                              : ""
                                          }`}
                                          style={{ backgroundColor: preset.hex }}
                                        />
                                        <span>{preset.name}</span>
                                      </button>
                                    );
                                  })}
                                </div>
                              ) : (
                                <p className="py-2 text-center text-xs text-[#71717A]">
                                  Pakai warna kustom &ldquo;{sku.color.trim()}&rdquo;
                                </p>
                              )}
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                    <div className="col-span-1 sm:col-span-1">
                      <span className="mb-1 block text-[10px] font-semibold uppercase text-[#71717A] sm:hidden">
                        Ukuran *
                      </span>
                      <input
                        type="text"
                        required
                        value={sku.size}
                        onChange={(e) => {
                          const nextSize = e.target.value.toUpperCase();
                          setForm((prev) => {
                            const updated = prev.skus.map((r, i) =>
                              i === idx ? { ...r, size: nextSize } : r
                            );
                            return {
                              ...prev,
                              skus: syncAutoSkus(updated, prev.spuCode, manualSkuRows),
                            };
                          });
                        }}
                        placeholder="M"
                        className="w-full rounded border border-[#E5E5E5] px-2 py-1.5 text-center text-xs uppercase focus:border-[#111111] focus:outline-none"
                      />
                    </div>
                    <div className="col-span-1 sm:col-span-3">
                      <span className="mb-1 block text-[10px] font-semibold uppercase text-[#71717A] sm:hidden">
                        Harga (Rp) *
                      </span>
                      <CurrencyInput
                        required
                        ariaLabel={`Harga SKU #${idx + 1}`}
                        value={sku.price}
                        onChange={(rawDigits) =>
                          setForm((prev) => ({
                            ...prev,
                            skus: prev.skus.map((r, i) =>
                              i === idx ? { ...r, price: rawDigits } : r
                            ),
                          }))
                        }
                        placeholder="150.000"
                      />
                    </div>
                    <div className="col-span-1 flex flex-col items-start sm:col-span-2 sm:items-center">
                      <span className="mb-1 block text-[10px] font-semibold uppercase text-[#71717A] sm:hidden">
                        Stok *
                      </span>
                      <QuantityStepper
                        value={Math.max(0, Number(sku.stock) || 0)}
                        min={0}
                        max={100000}
                        size="xs"
                        ariaLabel={`Stok SKU #${idx + 1}`}
                        onChange={(nextStock) =>
                          setForm((prev) => ({
                            ...prev,
                            skus: prev.skus.map((r, i) =>
                              i === idx ? { ...r, stock: String(nextStock) } : r
                            ),
                          }))
                        }
                      />
                    </div>
                    <button
                      type="button"
                      disabled={form.skus.length <= 1}
                      onClick={() =>
                        setForm((prev) => ({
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

                  {FEATURES.skuImages && (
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
                          setForm((prev) => ({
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
                        Unggah
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleUploadSkuImage(idx, file);
                          }}
                        />
                      </label>
                    </div>
                  )}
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
                  form.description.trim().length > 0 && form.description.trim().length < 5
                    ? "font-semibold text-red-600"
                    : "text-[#888888]"
                }`}
              >
                Minimal 5 karakter ({form.description.trim().length}/5)
              </span>
            </div>
            <textarea
              required
              minLength={5}
              rows={4}
              value={form.description}
              onChange={(e) => {
                setForm({ ...form, description: e.target.value });
                if (error) setError("");
              }}
              placeholder="Tulis deskripsi produk (minimal 5 karakter)..."
              className="min-h-[108px] w-full resize-y rounded-md border border-[#E5E5E5] px-3.5 py-2.5 text-sm leading-relaxed focus:border-[#111111] focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-[#E5E5E5] px-4 py-2 text-xs font-semibold text-[#555555] hover:bg-[#F7F7F7]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving || uploading || !hasChanges}
              className="rounded-md bg-[#111111] px-5 py-2 text-xs font-semibold text-white hover:bg-[#2A2A2A] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {saving ? "Menyimpan..." : editingProductId ? "Perbarui Produk" : "Simpan Produk"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
