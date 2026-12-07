"use client";

import { useState } from "react";
import { Plus, QrCode, Trash2, Upload } from "lucide-react";
import { apiRequest, formatApiError } from "@/lib/api-client";
import { digitsOnly, sanitizePhoneInput } from "@/lib/image-compress";
import { uploadCompressedImage } from "@/lib/upload-client";
import type { AdminPaymentMethod, AdminSettings } from "./types";

interface SettingsTabProps {
  settings: AdminSettings;
  onSettingsChange: (updater: (prev: AdminSettings) => AdminSettings) => void;
  onToast: (msg: string, tone?: "success" | "error") => void;
}

export function SettingsTab({ settings, onSettingsChange, onToast }: SettingsTabProps) {
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [savedSnapshot, setSavedSnapshot] = useState(() => JSON.stringify(settings));
  const hasSettingsChanges = JSON.stringify(settings) !== savedSnapshot;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasSettingsChanges) return;
    setSaving(true);
    try {
      const res = await apiRequest<AdminSettings>("/api/settings", {
        method: "PATCH",
        body: JSON.stringify(settings),
      });
      if (res.data) {
        onSettingsChange(() => res.data!);
        setSavedSnapshot(JSON.stringify(res.data));
        try {
          localStorage.removeItem("wearfolio_settings_cache_v1");
        } catch {}
        onToast("Pengaturan toko disimpan!");
      }
    } catch (err) {
      onToast(formatApiError(err, "Gagal menyimpan pengaturan."), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleUploadQr = async (idx: number, file: File) => {
    setUploading(true);
    try {
      const url = await uploadCompressedImage(file);
      onSettingsChange((prev) => ({
        ...prev,
        paymentMethods: prev.paymentMethods.map((item, i) =>
          i === idx ? { ...item, qrImageUrl: url } : item
        ),
      }));
      onToast("Gambar QR berhasil diunggah.");
    } catch (err) {
      onToast(
        err instanceof Error ? err.message : formatApiError(err, "Gagal mengunggah QR."),
        "error"
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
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
              onChange={(e) => onSettingsChange((prev) => ({ ...prev, storeName: e.target.value }))}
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
                onSettingsChange((prev) => ({
                  ...prev,
                  whatsappNumber: sanitizePhoneInput(e.target.value, 16),
                }))
              }
              className="w-full rounded-md border border-[#E5E5E5] px-3.5 py-2 text-sm focus:border-[#111111] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#333333]">Lokasi Toko</label>
            <input
              type="text"
              value={settings.storeLocation}
              onChange={(e) =>
                onSettingsChange((prev) => ({ ...prev, storeLocation: e.target.value }))
              }
              className="w-full rounded-md border border-[#E5E5E5] px-3.5 py-2 text-sm focus:border-[#111111] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#333333]">
              Jam Operasional
            </label>
            <input
              type="text"
              value={settings.operationalHours}
              onChange={(e) =>
                onSettingsChange((prev) => ({ ...prev, operationalHours: e.target.value }))
              }
              className="w-full rounded-md border border-[#E5E5E5] px-3.5 py-2 text-sm focus:border-[#111111] focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-semibold text-[#333333]">Instagram</label>
            <input
              type="text"
              value={settings.instagramHandle}
              onChange={(e) =>
                onSettingsChange((prev) => ({ ...prev, instagramHandle: e.target.value }))
              }
              className="w-full rounded-md border border-[#E5E5E5] px-3.5 py-2 text-sm focus:border-[#111111] focus:outline-none sm:max-w-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-semibold text-[#333333]">
              Deskripsi Tentang Kami
            </label>
            <textarea
              rows={4}
              value={settings.aboutDescription}
              onChange={(e) =>
                onSettingsChange((prev) => ({ ...prev, aboutDescription: e.target.value }))
              }
              className="min-h-[108px] w-full resize-y rounded-md border border-[#E5E5E5] px-3.5 py-2.5 text-sm leading-relaxed focus:border-[#111111] focus:outline-none"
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
              Tambahkan channel pembayaran apa saja (QRIS, GoPay, OVO, DANA, ShopeePay, BCA,
              Mandiri, dll.). Hanya metode yang aktif yang tampil saat checkout.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onSettingsChange((prev) => ({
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
            <div key={pm.id} className="rounded-lg border border-[#E5E5E5] bg-[#FAFAFA] p-4">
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
                        onSettingsChange((prev) => ({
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
                      onSettingsChange((prev) => ({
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
                      onSettingsChange((prev) => ({
                        ...prev,
                        paymentMethods: prev.paymentMethods.map((item, i) =>
                          i === idx
                            ? { ...item, type: e.target.value as AdminPaymentMethod["type"] }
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
                      onSettingsChange((prev) => ({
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
                      onSettingsChange((prev) => ({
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
                      onSettingsChange((prev) => ({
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
                      onSettingsChange((prev) => ({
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
                    {uploading ? "..." : "Unggah QR"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleUploadQr(idx, file);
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
          disabled={saving || uploading || !hasSettingsChanges}
          className="rounded-md bg-[#111111] px-6 py-3 text-sm font-semibold text-white hover:bg-[#2A2A2A] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {saving ? "Menyimpan..." : "Simpan Semua Pengaturan"}
        </button>
      </div>
    </form>
  );
}
