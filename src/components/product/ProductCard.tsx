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
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-sm bg-[#F4F3EF]">
        <Link href={`/products/${product.slug}`} className="block h-full w-full">
          <img
            src={displayImage}
            alt={product.name}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition duration-500 ease-out group-hover:scale-[1.03]"
          />
        </Link>

        {lowStock && (
          <span className="absolute left-2.5 top-2.5 rounded-sm bg-white/90 px-2 py-0.5 text-[10px] font-medium tracking-wide text-[#18181B] backdrop-blur-xs">
            Stok Terbatas
          </span>
        )}

        {outOfStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/35">
            <span className="rounded-sm bg-white/95 px-3 py-1 text-[11px] font-medium tracking-wide text-[#18181B]">
              Stok Habis
            </span>
          </div>
        )}

        {!outOfStock && (
          <div className="absolute inset-x-2 bottom-2 hidden translate-y-2 rounded-md bg-white/95 p-2 opacity-0 shadow-sm backdrop-blur-xs transition duration-200 group-hover:translate-y-0 group-hover:opacity-100 sm:block">
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex flex-wrap gap-1">
                {sizesForColor.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedSize(size)}
                    className={`h-7 min-w-7 rounded px-1.5 text-[11px] font-medium transition ${
                      activeSize === size
                        ? "bg-[#ECEAE4] font-semibold text-[#18181B]"
                        : "text-[#71717A] hover:bg-[#F4F3EF] hover:text-[#18181B]"
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleAdd}
                className="inline-flex h-7 items-center gap-1 rounded bg-[#18181B] px-2.5 text-[11px] font-medium text-white transition hover:bg-[#3F3F46]"
              >
                <Plus className="h-3 w-3" /> Tambah
              </button>
            </div>
          </div>
        )}
      </div>

      {showColors && (
        <div className="mt-3 flex items-center gap-2">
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
                      light ? "border border-[#D4D2CC]" : ""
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

      <div className="mt-2 flex flex-1 flex-col">
        <div className="flex items-center justify-between text-[11px] text-[#71717A]">
          <span>{FEATURES.categories ? product.category : product.spuCode || "Koleksi"}</span>
          <span>Stok {displayStock}</span>
        </div>
        <Link
          href={`/products/${product.slug}`}
          className="mt-1 line-clamp-1 text-[13.5px] font-medium text-[#18181B] transition hover:text-[#52525B]"
        >
          {product.name}
        </Link>
        <p className="mt-0.5 text-[13.5px] font-semibold tabular-nums text-[#18181B]">
          {formatRupiah(displayPrice)}
        </p>

        {!outOfStock && (
          <button
            type="button"
            onClick={handleAdd}
            className="mt-2.5 inline-flex w-full items-center justify-center gap-1 rounded border border-[#E4E4E7] bg-white py-2 text-xs font-medium text-[#18181B] transition hover:bg-[#F4F3EF] sm:hidden"
          >
            <Plus className="h-3.5 w-3.5" /> Keranjang ({activeSize})
          </button>
        )}
      </div>
    </article>
  );
});
