"use client";

import { memo, useMemo, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { formatRupiah } from "@/lib/format";
import { FEATURES } from "@/lib/features";
import { isLightSwatch, resolveColorHex } from "@/lib/color-swatch";
import type { PublicProduct } from "../StorefrontCatalog";

interface ProductCardProps {
  product: PublicProduct;
  onAddToCart: (item: {
    productId: string;
    skuId?: string;
    skuCode?: string;
    color?: string;
    slug: string;
    name: string;
    price: number;
    imageUrl: string;
    size: string;
    maxStock: number;
  }) => void;
}

export const ProductCard = memo(function ProductCard({
  product,
  onAddToCart,
}: ProductCardProps) {
  const skus = product.skus ?? [];

  const colors = useMemo(
    () => Array.from(new Set(skus.map((s) => s.color))).filter(Boolean),
    [skus]
  );

  const [selectedColor, setSelectedColor] = useState<string>(colors[0] || "Standard");

  const sizesForColor = useMemo(() => {
    if (skus.length > 0) {
      return Array.from(
        new Set(skus.filter((s) => s.color === selectedColor).map((s) => s.size))
      );
    }
    return product.sizes
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }, [skus, selectedColor, product.sizes]);

  const [selectedSize, setSelectedSize] = useState<string>(sizesForColor[0] || "M");
  const activeSize = sizesForColor.includes(selectedSize)
    ? selectedSize
    : sizesForColor[0] || "M";

  const activeSku = useMemo(
    () =>
      skus.find((s) => s.color === selectedColor && s.size === activeSize) ||
      skus.find((s) => s.color === selectedColor) ||
      null,
    [skus, selectedColor, activeSize]
  );

  const displayImage = (FEATURES.skuImages && activeSku?.imageUrl) || product.imageUrl;
  const displayPrice = activeSku ? activeSku.price : product.price;
  const displayStock = activeSku ? activeSku.stock : product.stock;
  const outOfStock = displayStock <= 0;
  const lowStock = displayStock > 0 && displayStock <= 10;
  const showColors =
    colors.length > 0 && !(colors.length === 1 && colors[0] === "Standard");

  const handleSelectColor = (color: string) => {
    setSelectedColor(color);
    const firstSize = skus.find((s) => s.color === color)?.size;
    if (firstSize) setSelectedSize(firstSize);
  };

  const handleAdd = () => {
    onAddToCart({
      productId: product.id,
      skuId: activeSku?.id,
      skuCode: activeSku?.skuCode,
      color: activeSku?.color,
      slug: product.slug,
      name: product.name,
      price: displayPrice,
      imageUrl: displayImage,
      size: activeSize,
      maxStock: displayStock,
    });
  };

  return (
    <article className="group flex flex-col">
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-md bg-[#F4F4F5]">
        <Link href={`/products/${product.slug}`} className="block h-full w-full">
          <img
            src={displayImage}
            alt={product.name}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        </Link>

        {lowStock && (
          <span className="absolute left-2.5 top-2.5 rounded bg-white/95 px-2 py-0.5 text-[10px] font-medium text-[#18181B] shadow-xs">
            Sisa {displayStock}
          </span>
        )}

        {outOfStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/35">
            <span className="rounded bg-white/95 px-3 py-1 text-[11px] font-medium text-[#18181B]">
              Stok Habis
            </span>
          </div>
        )}

        {!outOfStock && (
          <div className="absolute inset-x-2 bottom-2 hidden translate-y-2 rounded-lg bg-white/95 p-2 opacity-0 shadow-md ring-1 ring-black/5 transition duration-200 group-hover:translate-y-0 group-hover:opacity-100 sm:block">
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex flex-wrap gap-1">
                {sizesForColor.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedSize(size)}
                    className={`h-7 min-w-7 rounded-md px-1.5 text-[11px] font-medium transition-colors ${
                      activeSize === size
                        ? "bg-[#EFEFF1] font-semibold text-[#18181B]"
                        : "text-[#71717A] hover:bg-[#F8F9FA] hover:text-[#18181B]"
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleAdd}
                className="inline-flex h-7 items-center gap-1 rounded-md bg-[#18181B] px-2.5 text-[11px] font-medium text-white transition-colors hover:bg-[#27272A]"
              >
                <Plus className="h-3 w-3" /> Tambah
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <Link
            href={`/products/${product.slug}`}
            className="line-clamp-1 text-[13.5px] font-medium text-[#18181B] transition-colors hover:text-[#52525B]"
          >
            {product.name}
          </Link>
        </div>

        <div className="mt-0.5 flex items-center justify-between gap-2">
          <p className="text-[13.5px] font-semibold tabular-nums text-[#18181B]">
            {formatRupiah(displayPrice)}
          </p>
          <span className="truncate text-[11px] text-[#A1A1AA]">
            {FEATURES.categories ? product.category : product.spuCode || ""}
          </span>
        </div>

        {showColors && (
          <div className="mt-2.5 flex items-center gap-2">
            <div className="flex items-center gap-1.5">
              {colors.map((color) => {
                const isSel = selectedColor === color;
                const hex = resolveColorHex(color);
                const light = isLightSwatch(hex);
                return (
                  <button
                    key={color}
                    type="button"
                    onClick={() => handleSelectColor(color)}
                    title={color}
                    aria-label={`Pilih warna ${color}`}
                    className={`flex h-4 w-4 items-center justify-center rounded-full transition ${
                      isSel ? "ring-1 ring-[#18181B] ring-offset-2" : "hover:scale-110"
                    }`}
                  >
                    <span
                      className={`h-3.5 w-3.5 rounded-full ${
                        light ? "border border-[#D4D4D8]" : ""
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  </button>
                );
              })}
            </div>
            <span className="truncate text-[11px] text-[#71717A]">{selectedColor}</span>
          </div>
        )}

        {!outOfStock && (
          <button
            type="button"
            onClick={handleAdd}
            className="mt-3 inline-flex w-full items-center justify-center gap-1 rounded-lg border border-[#E4E4E7] bg-white py-2 text-xs font-medium text-[#18181B] transition-colors hover:bg-[#F8F9FA] sm:hidden"
          >
            <Plus className="h-3.5 w-3.5" /> Tambah ({activeSize})
          </button>
        )}
      </div>
    </article>
  );
});
