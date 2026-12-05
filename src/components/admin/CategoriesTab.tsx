"use client";

import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { apiRequest, formatApiError } from "@/lib/api-client";
import { clearCategoriesCache } from "@/lib/category-cache";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import type { AdminCategory } from "./types";

interface CategoriesTabProps {
  categories: AdminCategory[];
  onCategoriesChange: (updater: (prev: AdminCategory[]) => AdminCategory[]) => void;
  onToast: (msg: string) => void;
}

export function CategoriesTab({
  categories,
  onCategoriesChange,
  onToast,
}: CategoriesTabProps) {
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catName, setCatName] = useState("");
  const [catDesc, setCatDesc] = useState("");
  const [catSort, setCatSort] = useState("0");
  const [savingCat, setSavingCat] = useState(false);
  const [pendingDeleteCat, setPendingDeleteCat] = useState<AdminCategory | null>(null);
  const [deletingCat, setDeletingCat] = useState(false);

  const editingCat = editingCatId ? categories.find((c) => c.id === editingCatId) ?? null : null;
  const hasCatChanges = editingCat
    ? catName.trim() !== editingCat.name ||
      catDesc.trim() !== editingCat.description ||
      (Number(catSort) || 0) !== editingCat.sortOrder
    : Boolean(catName.trim());

  const resetForm = () => {
    setEditingCatId(null);
    setCatName("");
    setCatDesc("");
    setCatSort("0");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    setSavingCat(true);
    try {
      const payload = {
        name: catName.trim(),
        description: catDesc.trim(),
        sortOrder: Number(catSort) || 0,
      };
      if (editingCatId) {
        const res = await apiRequest<AdminCategory>(`/api/categories/${editingCatId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        if (res.data) {
          onCategoriesChange((prev) =>
            prev.map((c) => (c.id === editingCatId ? { ...c, ...res.data! } : c))
          );
          clearCategoriesCache();
          onToast("Kategori diperbarui.");
        }
      } else {
        const res = await apiRequest<AdminCategory>("/api/categories", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        if (res.data) {
          onCategoriesChange((prev) => [...prev, { ...res.data!, productCount: 0 }]);
          clearCategoriesCache();
          onToast("Kategori baru ditambahkan.");
        }
      }
      resetForm();
    } catch (err) {
      onToast(formatApiError(err, "Gagal menyimpan kategori."));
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
      clearCategoriesCache();
      onToast("Kategori dihapus.");
      setPendingDeleteCat(null);
    } catch (err) {
      onToast(formatApiError(err, "Gagal menghapus kategori."));
    } finally {
      setDeletingCat(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <form
        onSubmit={handleSave}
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
                  {cat.description && <p className="text-xs text-[#666666]">{cat.description}</p>}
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
                      onClick={() => handleDelete(cat)}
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
