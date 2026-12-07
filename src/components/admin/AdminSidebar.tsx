"use client";

import Link from "next/link";
import {
  Box,
  ExternalLink,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Settings,
  Truck,
} from "lucide-react";
import { FEATURES } from "@/lib/features";
import type { ActiveTab } from "./types";

interface AdminSidebarProps {
  storeName: string;
  adminName: string;
  activeTab: ActiveTab;
  sidebarOpen: boolean;
  categoryCount: number;
  newOrdersCount: number;
  onSelectTab: (tab: ActiveTab) => void;
  onLogout: () => void;
}

export function AdminSidebar({
  storeName,
  adminName,
  activeTab,
  sidebarOpen,
  categoryCount,
  newOrdersCount,
  onSelectTab,
  onLogout,
}: AdminSidebarProps) {
  return (
    <aside
      className={`sticky top-0 hidden h-screen shrink-0 flex-col overflow-y-auto border-r border-[#E5E5E5] bg-white transition-all duration-200 ${
        sidebarOpen ? "w-64 lg:flex" : "lg:hidden"
      }`}
    >
      <div className="flex h-[76px] shrink-0 flex-col justify-center border-b border-[#E5E5E5] px-6">
        <p className="truncate text-base font-bold leading-tight tracking-[0.12em] text-[#111111] uppercase">
          {storeName}
        </p>
        <span className="mt-1 inline-block w-fit rounded-full bg-[#F7F7F7] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#666666]">
          Admin Utama
        </span>
      </div>

      <nav className="flex-1 space-y-1 p-3.5">
        <button
          onClick={() => onSelectTab("dashboard")}
          className={`flex w-full items-center gap-3 rounded-md border-l-2 px-3 py-2 text-sm transition ${
            activeTab === "dashboard"
              ? "border-[#18181B] bg-[#F4F4F5] font-semibold text-[#18181B]"
              : "border-transparent font-medium text-[#71717A] hover:bg-[#FAFAFA] hover:text-[#18181B]"
          }`}
        >
          <LayoutDashboard className="h-4 w-4" /> Beranda
        </button>

        <button
          onClick={() => onSelectTab("products")}
          className={`flex w-full items-center gap-3 rounded-md border-l-2 px-3 py-2 text-sm transition ${
            activeTab === "products"
              ? "border-[#18181B] bg-[#F4F4F5] font-semibold text-[#18181B]"
              : "border-transparent font-medium text-[#71717A] hover:bg-[#FAFAFA] hover:text-[#18181B]"
          }`}
        >
          <Box className="h-4 w-4" /> Produk
        </button>

        {FEATURES.categories && (
          <button
            onClick={() => onSelectTab("categories")}
            className={`flex w-full items-center justify-between rounded-md border-l-2 px-3 py-2 text-sm transition ${
              activeTab === "categories"
                ? "border-[#18181B] bg-[#F4F4F5] font-semibold text-[#18181B]"
                : "border-transparent font-medium text-[#71717A] hover:bg-[#FAFAFA] hover:text-[#18181B]"
            }`}
          >
            <span className="flex items-center gap-3">
              <FolderTree className="h-4 w-4" /> Kategori
            </span>
            <span className="text-xs text-[#71717A]">{categoryCount}</span>
          </button>
        )}

        <button
          onClick={() => onSelectTab("orders")}
          className={`flex w-full items-center justify-between rounded-md border-l-2 px-3 py-2 text-sm transition ${
            activeTab === "orders"
              ? "border-[#18181B] bg-[#F4F4F5] font-semibold text-[#18181B]"
              : "border-transparent font-medium text-[#71717A] hover:bg-[#FAFAFA] hover:text-[#18181B]"
          }`}
        >
          <span className="flex items-center gap-3">
            <Truck className="h-4 w-4" /> Pesanan &amp; Resi
          </span>
          {newOrdersCount > 0 && (
            <span
              title={`${newOrdersCount.toLocaleString("id-ID")} pesanan menunggu konfirmasi pembayaran`}
              className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800"
            >
              {newOrdersCount}
            </span>
          )}
        </button>

        <button
          onClick={() => onSelectTab("settings")}
          className={`flex w-full items-center gap-3 rounded-md border-l-2 px-3 py-2 text-sm transition ${
            activeTab === "settings"
              ? "border-[#18181B] bg-[#F4F4F5] font-semibold text-[#18181B]"
              : "border-transparent font-medium text-[#71717A] hover:bg-[#FAFAFA] hover:text-[#18181B]"
          }`}
        >
          <Settings className="h-4 w-4" /> Pengaturan Toko
        </button>
      </nav>

      <div className="space-y-2 border-t border-[#E5E5E5] p-4">
        <Link
          href="/"
          target="_blank"
          className="flex w-full items-center justify-center gap-2 rounded-md border border-[#E4E4E7] bg-white px-3 py-2 text-xs font-medium text-[#3F3F46] transition hover:bg-[#F4F4F5]"
        >
          Buka Toko <ExternalLink className="h-3.5 w-3.5" />
        </Link>
        <button
          onClick={onLogout}
          title={`Keluar dari akun ${adminName}`}
          className="flex w-full items-center justify-center gap-2 rounded-md px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50"
        >
          <LogOut className="h-3.5 w-3.5" /> Keluar Akun
        </button>
      </div>
    </aside>
  );
}
