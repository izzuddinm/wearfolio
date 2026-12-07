"use client";

import { useRef, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { apiRequest, formatApiError } from "@/lib/api-client";
import { clearCategoriesCache } from "@/lib/category-cache";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import type { AdminCategory } from "./types";

interface CategoriesTabProps {
  categories: AdminCategory[];
  onCategoriesChange: (updater: (prev: AdminCategory[]) => AdminCategory[]) => void;
  onToast: (msg: string, tone?: "success" | "error") => void;
}

type CategoryApiResponse = AdminCategory & {
  description?: string | null;
  _count?: { products?: number };
};

export function CategoriesTab({
  categories,
  onCategoriesChange,
  onToast,
}: CategoriesTabProps) {
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catName, setCatName] = useState("");
  const [catDesc, setCatDesc] = useState("");
  const [catSort, setCatSort] = useState(0);
  const [savingCat, setSavingCat] = useState(false);
  const [pendingDeleteCat, setPendingDeleteCat] = useState<AdminCategory | null>(null);
  const [deletingCat, setDeletingCat] = useState(false);

  const formRef = useRef<HTMLFormElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  const editingCat = editingCatId ? categories.find((c) => c.id === editingCatId) ?? null : null;
  const safeName = (catName ?? "").trim();
  const safeDesc = (catDesc ?? "").trim();

  const hasCatChanges = editingCat
    ? safeName !== editingCat.name ||
      safeDesc !== (editingCat.description ?? "") ||
      catSort !== (editingCat.sortOrder ?? 0)
    : Boolean(safeName);

  const resetForm = () => {
    setEditingCatId(null);
    setCatName("");
    setCatDesc("");
    setCatSort(0);
  };

  const startEdit = (cat: AdminCategory) => {
    setEditingCatId(cat.id);
    setCatName(cat.name ?? "");
    setCatDesc(cat.description ?? "");
    setCatSort(Number(cat.sortOrder) || 0);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    setTimeout(() => nameInputRef.current?.focus(), 60);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!safeName) return;
    setSavingCat(true);
    try {
      const payload = {
        name: safeName,
        description: safeDesc,
        sortOrder: catSort,
      };
      if (editingCatId) {
        const res = await apiRequest<CategoryApiResponse>(`/api/categories/${editingCatId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        if (res.data) {
          const updated = res.data;
          onCategoriesChange((prev) =>
            prev
              .map((c) =>
                c.id === editingCatId
                  ? {
                      id: updated.id,
                      name: updated.name,
                      slug: updated.slug,
                      description: updated.description || "",
                      sortOrder: updated.sortOrder ?? 0,
                      productCount: updated._count?.products ?? c.productCount,
                    }
                  : c
              )
              .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))
          );
          clearCategoriesCache();
          onToast("Kategori berhasil diperbarui.");
        }
      } else {
        const res = await apiRequest<CategoryApiResponse>("/api/categories", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        if (res.data) {
          const created = res.data;
          onCategoriesChange((prev) =>
            [
              ...prev,
              {
                id: created.id,
                name: created.name,
                slug: created.slug,
                description: created.description || "",
                sortOrder: created.sortOrder ?? 0,
                productCount: created._count?.products ?? 0,
              },
            ].sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))
          );
          clearCategoriesCache();
          onToast("Kategori baru berhasil ditambahkan.");
        }
      }
      resetForm();
    } catch (err) {
      onToast(formatApiError(err, "Gagal menyimpan kategori."), "error");
    } finally {
      setSavingCat(false);
    }
  };

  const handleDelete = (cat: AdminCategory) => {
    setPendingDeleteCat(cat);
  };

  const confirmDelete = async () => {
    if (!pendingDeleteCat) return;
    const cat = pendingDeleteCat;
    setDeletingCat(true);
    try {
      await apiRequest(`/api/categories/${cat.id}`, { method: "DELETE" });
      onCategoriesChange((prev) => prev.filter((c) => c.id !== cat.id));
      if (editingCatId === cat.id) resetForm();
      clearCategoriesCache();
      onToast("Kategori dihapus.");
      setPendingDeleteCat(null);
    } catch (err) {
      onToast(formatApiError(err, "Gagal menghapus kategori."), "error");
    } finally {
      setDeletingCat(false);
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <form
        ref={formRef}
        onSubmit={handleSave}
        className={`h-fit rounded-xl border bg-white p-6 transition lg:col-span-5 ${
          editingCatId ? "border-[#18181B]" : "border-[#EFEFF1]"
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[#18181B]">
            {editingCatId ? "Edit Kategori" : "Tambah Kategori Baru"}
          </h2>
          {editingCatId && (
            <span className="rounded-md bg-[#DDF4A6] px-2 py-0.5 text-[10px] font-semibold text-[#18181B]">
              Mode Edit
            </span>
          )}
        </div>
        <p className="mt-0.5 text-xs text-[#666666]">
          Kategori langsung muncul di filter halaman depan dan pilihan produk.
        </p>

        <div className="mt-4 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#333333]">
              Nama Kategori *
            </label>
            <input
              ref={nameInputRef}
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
            <QuantityStepper
              value={catSort}
              min={0}
              max={999}
              size="sm"
              ariaLabel="Urutan tampil kategori"
              onChange={setCatSort}
            />
          </div>
        </div>

        <div className="mt-5 flex gap-2">
          <button
            type="submit"
            disabled={savingCat || !hasCatChanges}
            className="rounded-md bg-[#111111] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#2A2A2A] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {savingCat ? "Menyimpan..." : editingCatId ? "Perbarui Kategori" : "Tambah Kategori"}
          </button>
          {editingCatId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-md border border-[#E5E5E5] px-4 py-2.5 text-xs font-semibold text-[#666666] hover:text-[#111111]"
            >
              Batal
            </button>
          )}
        </div>
      </form>

      <div className="overflow-x-auto rounded-xl border border-[#EFEFF1] bg-white lg:col-span-7">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#EFEFF1] bg-[#F8F9FA] text-[11px] font-medium text-[#71717A]">
            <tr>
              <th className="px-5 py-3">Kategori</th>
              <th className="px-5 py-3">Slug</th>
              <th className="px-5 py-3">Urutan</th>
              <th className="px-5 py-3">Produk</th>
              <th className="px-5 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F4F4F5]">
            {categories.map((cat) => {
              const isEditing = editingCatId === cat.id;
              return (
                <tr
                  key={cat.id}
                  className={`transition-colors ${
                    isEditing ? "bg-[#F4FCE3]/80" : "bg-white hover:bg-[#F8F9FA]"
                  }`}
                >
                  <td className="px-5 py-3.5">
                    <p className="text-xs font-semibold text-[#18181B]">{cat.name}</p>
                    {cat.description && (
                      <p className="text-[11px] text-[#71717A]">{cat.description}</p>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-[#71717A]">{cat.slug}</td>
                  <td className="px-5 py-3.5 text-xs tabular-nums text-[#52525B]">{cat.sortOrder}</td>
                  <td className="px-5 py-3.5 text-xs font-semibold tabular-nums text-[#18181B]">
                    {cat.productCount}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEdit(cat)}
                        title="Edit kategori"
                        aria-label={`Edit kategori ${cat.name}`}
                        className={`rounded-md p-2 transition-colors ${
                          isEditing
                            ? "bg-[#DDF4A6] text-[#18181B]"
                            : "text-[#71717A] hover:bg-[#F4F4F5] hover:text-[#18181B]"
                        }`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(cat)}
                        title="Hapus kategori"
                        aria-label={`Hapus kategori ${cat.name}`}
                        className="rounded-md p-2 text-[#71717A] transition-colors hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ConfirmModal
        open={Boolean(pendingDeleteCat)}
        title="Hapus Kategori?"
        description={`Kategori "${pendingDeleteCat?.name ?? ""}" akan dihapus dari daftar kategori.`}
        confirmLabel="Ya, Hapus"
        loadingLabel="Menghapus..."
        tone="danger"
        loading={deletingCat}
        onCancel={() => setPendingDeleteCat(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
