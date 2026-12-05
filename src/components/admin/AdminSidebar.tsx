"use client";

import Link from "next/link";
import {
  Box,
  ExternalLink,
  FolderTree,
  LayoutDashboard,
  LogOut,
  PanelLeftClose,
  Settings,
  Truck,
} from "lucide-react";
import type { ActiveTab } from "./types";

interface AdminSidebarProps {
  storeName: string;
  adminName: string;
  activeTab: ActiveTab;
  sidebarOpen: boolean;
  categoryCount: number;
  newOrdersCount: number;
  onSelectTab: (tab: ActiveTab) => void;
  onCloseSidebar: () => void;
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
  onCloseSidebar,
  onLogout,
}: AdminSidebarProps) {
  return (
    <aside
      className={`sticky top-0 hidden h-screen shrink-0 flex-col overflow-y-auto border-r border-[#E5E5E5] bg-white transition-all duration-200 ${
        sidebarOpen ? "w-64 lg:flex" : "lg:hidden"
      }`}
    >
      <div className="flex items-start justify-between border-b border-[#E5E5E5] px-6 py-5">
        <div>
          <p className="text-base font-bold tracking-[0.12em] text-[#111111] uppercase">
            {storeName}
          </p>
          <span className="mt-1 inline-block rounded-full bg-[#F7F7F7] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#666666]">
            Super Admin
          </span>
        </div>
        <button
          type="button"
          onClick={onCloseSidebar}
          title="Sembunyikan Sidebar"
          aria-label="Sembunyikan Sidebar"
          className="rounded-md p-1.5 text-[#666666] transition hover:bg-[#F7F7F7] hover:text-[#111111]"
        >
          <PanelLeftClose className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 p-4">
        <button
          onClick={() => onSelectTab("dashboard")}
          className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-semibold transition ${
            activeTab === "dashboard"
              ? "bg-[#111111] text-white"
              : "text-[#666666] hover:bg-[#F7F7F7] hover:text-[#111111]"
          }`}
        >
          <LayoutDashboard className="h-4 w-4" /> Dashboard
        </button>

        <button
          onClick={() => onSelectTab("products")}
          className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-semibold transition ${
            activeTab === "products"
              ? "bg-[#111111] text-white"
              : "text-[#666666] hover:bg-[#F7F7F7] hover:text-[#111111]"
          }`}
        >
          <Box className="h-4 w-4" /> Produk
        </button>

        <button
          onClick={() => onSelectTab("categories")}
          className={`flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-semibold transition ${
            activeTab === "categories"
              ? "bg-[#111111] text-white"
              : "text-[#666666] hover:bg-[#F7F7F7] hover:text-[#111111]"
          }`}
        >
          <span className="flex items-center gap-3">
            <FolderTree className="h-4 w-4" /> Kategori
          </span>
          <span className="text-xs opacity-70">{categoryCount}</span>
        </button>

        <button
          onClick={() => onSelectTab("orders")}
          className={`flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-semibold transition ${
            activeTab === "orders"
              ? "bg-[#111111] text-white"
              : "text-[#666666] hover:bg-[#F7F7F7] hover:text-[#111111]"
          }`}
        >
          <span className="flex items-center gap-3">
            <Truck className="h-4 w-4" /> Pesanan &amp; Resi
          </span>
          {newOrdersCount > 0 && (
            <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-white">
              {newOrdersCount}
            </span>
          )}
        </button>

        <button
          onClick={() => onSelectTab("settings")}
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
          onClick={onLogout}
          className="flex w-full items-center justify-center gap-2 rounded-md px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
        >
          <LogOut className="h-3.5 w-3.5" /> Logout ({adminName})
        </button>
      </div>
    </aside>
  );
}
