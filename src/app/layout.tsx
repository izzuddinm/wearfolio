import type { Metadata } from "next";
import { DM_Sans } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import { CartProvider } from "@/components/CartProvider";

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "WEARFOLIO — Pakaian Harian Modern",
  description:
    "Belanja kaos, kemeja, hoodie, dan outerwear pilihan. Pembayaran mudah via QRIS atau Transfer Bank dengan pantau status pesanan langsung.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${dmSans.variable} h-full antialiased`}>
      <body className="flex min-h-dvh flex-col bg-white text-[#18181B]">
        <CartProvider>{children}</CartProvider>
        <Analytics />
      </body>
    </html>
  );
}
