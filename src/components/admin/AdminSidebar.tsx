"use client";

import Link from "next/link";
import {
  Box,
  ChevronsLeft,
  ExternalLink,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Settings,
  ShoppingBag,
  Truck,
} from "lucide-react";
import { FEATURES } from "@/lib/features";
import type { ActiveTab } from "./types";

interface AdminSidebarProps {
  storeName: string;
  activeTab: ActiveTab;
  sidebarOpen: boolean;
  categoryCount: number;
  newOrdersCount: number;
  onToggleSidebar: () => void;
  onSelectTab: (tab: ActiveTab) => void;
  onLogout: () => void;
}

export function AdminSidebar({
  storeName,
  activeTab,
  sidebarOpen,
  categoryCount,
  newOrdersCount,
  onToggleSidebar,
  onSelectTab,
  onLogout,
}: AdminSidebarProps) {
  const navBtnClass = (isActive: boolean) =>
    `flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-[13px] transition-colors ${
      isActive
        ? "bg-[#DDF4A6] font-semibold text-[#18181B]"
        : "font-medium text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#18181B]"
    }`;

  return (
    <aside
      className={`sticky top-0 hidden h-screen shrink-0 flex-col border-r border-[#EFEFF1] bg-white transition-all duration-200 ${
        sidebarOpen ? "w-64 lg:flex" : "lg:hidden"
      }`}
    >
      {/* Top Brand Header */}
      <div className="flex h-[68px] shrink-0 items-center justify-between gap-2 border-b border-[#EFEFF1] px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#18181B] text-[#DDF4A6]">
            <ShoppingBag className="h-4 w-4" />
          </span>
          <p className="truncate text-sm font-bold tracking-tight text-[#18181B]">
            {storeName}
          </p>
        </div>
        <button
          type="button"
          onClick={onToggleSidebar}
          title="Sembunyikan Sidebar"
          aria-label="Sembunyikan Sidebar"
          className="rounded-md p-1.5 text-[#71717A] transition hover:bg-[#F4F4F5] hover:text-[#18181B]"
        >
          <ChevronsLeft className="h-4 w-4" />
        </button>
      </div>

      {/* Grouped Navigation */}
      <nav className="flex-1 space-y-6 overflow-y-auto px-3.5 py-5">
        <div>
          <p className="mb-2 px-3 text-[11px] font-medium text-[#A1A1AA]">Menu Utama</p>
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => onSelectTab("dashboard")}
              className={navBtnClass(activeTab === "dashboard")}
            >
              <span className="flex items-center gap-2.5">
                <LayoutDashboard className="h-4 w-4" />
                <span>Beranda</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => onSelectTab("orders")}
              className={navBtnClass(activeTab === "orders")}
            >
              <span className="flex items-center gap-2.5">
                <Truck className="h-4 w-4" />
                <span>Pesanan &amp; Resi</span>
              </span>
              {newOrdersCount > 0 && (
                <span
                  title={`${newOrdersCount.toLocaleString("id-ID")} pesanan menunggu konfirmasi pembayaran`}
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    activeTab === "orders"
                      ? "bg-[#18181B] text-white"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {newOrdersCount}
                </span>
              )}
            </button>
          </div>
        </div>

        <div>
          <p className="mb-2 px-3 text-[11px] font-medium text-[#A1A1AA]">Produk</p>
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => onSelectTab("products")}
              className={navBtnClass(activeTab === "products")}
            >
              <span className="flex items-center gap-2.5">
                <Box className="h-4 w-4" />
                <span>Kelola Produk</span>
              </span>
            </button>

            {FEATURES.categories && (
              <button
                type="button"
                onClick={() => onSelectTab("categories")}
                className={navBtnClass(activeTab === "categories")}
              >
                <span className="flex items-center gap-2.5">
                  <FolderTree className="h-4 w-4" />
                  <span>Kelola Kategori</span>
                </span>
                <span className="text-xs text-[#71717A]">{categoryCount}</span>
              </button>
            )}
          </div>
        </div>

        <div>
          <p className="mb-2 px-3 text-[11px] font-medium text-[#A1A1AA]">Lainnya</p>
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => onSelectTab("settings")}
              className={navBtnClass(activeTab === "settings")}
            >
              <span className="flex items-center gap-2.5">
                <Settings className="h-4 w-4" />
                <span>Pengaturan Toko</span>
              </span>
            </button>

            <Link
              href="/"
              target="_blank"
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-[13px] font-medium text-[#52525B] transition-colors hover:bg-[#F4F4F5] hover:text-[#18181B]"
            >
              <ExternalLink className="h-4 w-4" />
              <span>Lihat Toko</span>
            </Link>
          </div>
        </div>
      </nav>

      {/* Clean Bottom Logout */}
      <div className="border-t border-[#EFEFF1] p-3.5">
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-[13px] font-medium text-[#52525B] transition-colors hover:bg-red-50 hover:text-red-600"
        >
          <LogOut className="h-4 w-4" />
          <span>Keluar Akun</span>
        </button>
      </div>
    </aside>
  );
}
