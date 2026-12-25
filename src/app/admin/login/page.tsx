"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Eye, EyeOff, Lock, ShoppingBag } from "lucide-react";
import { apiRequest, formatApiError } from "@/lib/api-client";
import { Toast } from "@/components/ui/Toast";

export default function AdminLoginPage() {
  const [email, setEmail] = useState("admin@wearfolio.id");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sessionNotice, setSessionNotice] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const reason = new URLSearchParams(window.location.search).get("reason");
      if (reason === "idle") {
        setSessionNotice(
          "Sesi login berakhir karena tidak ada aktivitas selama 30 menit. Silakan login kembali."
        );
      } else if (reason === "replaced") {
        setSessionNotice(
          "Sesi Anda dihentikan karena akun ini login di perangkat lain. Hanya 1 perangkat yang diizinkan aktif."
        );
      }
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await apiRequest("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });

      // Full page navigation guarantees the new httpOnly session cookie is sent immediately
      const nextParam =
        typeof window !== "undefined"
          ? new URLSearchParams(window.location.search).get("next")
          : null;
      const target =
        nextParam && nextParam.startsWith("/admin") && nextParam !== "/admin/login"
          ? nextParam
          : "/admin";
      window.location.assign(target);
    } catch (err) {
      setError(formatApiError(err, "Login gagal."));
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F6F7F8] px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-[#E6E8EC] bg-white p-8 shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
        <div className="mb-6 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#1F5B4C] text-white">
            <ShoppingBag className="h-5 w-5" />
          </span>
          <p className="mt-3 text-xs font-bold tracking-[0.18em] text-[#64748B] uppercase">
            WEARFOLIO<span className="text-[#1F5B4C]">.</span>
          </p>
          <h1 className="mt-1.5 text-xl font-bold text-[#18181B]">Masuk ke Portal Admin</h1>
          <p className="mt-1 text-xs text-[#64748B]">
            Kelola produk, stok, dan pesanan toko dari satu tempat.
          </p>
        </div>

        {sessionNotice && !error && (
          <div className="mb-4 rounded-md border border-[#E5E5E5] bg-[#F7F7F7] px-4 py-3 text-xs font-medium text-[#111111]">
            {sessionNotice}
          </div>
        )}

        <Toast
          toast={error ? { message: error, tone: "error" } : null}
          onClose={() => setError("")}
        />

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#333333]">
              Email Admin
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@wearfolio.id"
              className="w-full rounded-md border border-[#E5E5E5] px-3.5 py-2.5 text-sm focus:border-[#1F5B4C] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#333333]">Kata Sandi</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#888888]" />
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-md border border-[#E5E5E5] py-2.5 pl-10 pr-10 text-sm focus:border-[#1F5B4C] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-[#888888] transition hover:text-[#111111]"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-[#1F5B4C] py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#17463A] disabled:opacity-50"
          >
            {loading ? "Memverifikasi..." : "Masuk"}
          </button>
        </form>

        <div className="mt-6 border-t border-[#F0F0F0] pt-4 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#71717A] transition hover:text-[#18181B]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke Toko
          </Link>
        </div>
      </div>
    </div>
  );
}
