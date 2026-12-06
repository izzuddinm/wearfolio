"use client";

import { memo, useMemo, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { formatRupiah } from "@/lib/format";
import { FEATURES } from "@/lib/features";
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
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-lg border border-[#E5E5E5] bg-[#F7F7F7]">
        <Link href={`/products/${product.slug}`} className="block h-full w-full">
          <img
            src={displayImage}
            alt={product.name}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        </Link>

        {lowStock && (
          <span className="absolute left-2.5 top-2.5 rounded bg-[#111111] px-2 py-0.5 text-[11px] font-medium text-white">
            Stok Terbatas
          </span>
        )}

        {outOfStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/45">
            <span className="rounded bg-white px-3 py-1 text-xs font-semibold text-[#111111]">
              Stok Habis
            </span>
          </div>
        )}

        {!outOfStock && (
          <div className="absolute inset-x-0 bottom-0 hidden translate-y-full border-t border-[#E5E5E5] bg-white/95 p-2.5 backdrop-blur-xs transition duration-300 group-hover:translate-y-0 sm:block">
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex flex-wrap gap-1">
                {sizesForColor.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedSize(size)}
                    className={`h-7 min-w-7 rounded border px-1.5 text-xs font-medium transition ${
                      activeSize === size
                        ? "border-[#111111] bg-[#111111] text-white"
                        : "border-[#E5E5E5] bg-white text-[#111111] hover:border-[#111111]"
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleAdd}
                className="inline-flex h-7 items-center gap-1 rounded bg-[#111111] px-2.5 text-xs font-medium text-white hover:bg-[#2A2A2A]"
              >
                <Plus className="h-3 w-3" /> Keranjang
              </button>
            </div>
          </div>
        )}
      </div>

      {showColors && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {colors.map((color) => {
            const isSel = selectedColor === color;
            return (
              <button
                key={color}
                type="button"
                onClick={() => handleSelectColor(color)}
                className={`rounded-full border px-2 py-0.5 text-[10px] font-medium transition ${
                  isSel
                    ? "border-[#111111] bg-[#111111] text-white"
                    : "border-[#E5E5E5] bg-white text-[#555555] hover:border-[#111111]"
                }`}
              >
                {color}
              </button>
            );
          })}
        </div>
      )}

      <div className="mt-2 flex flex-1 flex-col">
        <div className="flex items-center justify-between text-xs text-[#666666]">
          <span>{FEATURES.categories ? product.category : product.spuCode || "Koleksi"}</span>
          <span>Stok {displayStock}</span>
        </div>
        <Link
          href={`/products/${product.slug}`}
          className="mt-1 line-clamp-1 text-sm font-semibold text-[#111111] hover:underline"
        >
          {product.name}
        </Link>
        <p className="mt-1 text-sm font-bold text-[#111111]">{formatRupiah(displayPrice)}</p>

        {!outOfStock && (
          <button
            type="button"
            onClick={handleAdd}
            className="mt-2.5 inline-flex w-full items-center justify-center gap-1 rounded-md border border-[#111111] bg-white py-2 text-xs font-semibold text-[#111111] sm:hidden"
          >
            <Plus className="h-3.5 w-3.5" /> Keranjang ({activeSize})
          </button>
        )}
      </div>
    </article>
  );
});
