"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Minus, Plus, ShieldCheck, ShoppingBag, Truck } from "lucide-react";
import { formatRupiah } from "@/lib/format";
import { FEATURES } from "@/lib/features";
import { useCart } from "./CartProvider";
import type { PublicProduct } from "./StorefrontCatalog";

export function ProductDetailClient({ product }: { product: PublicProduct }) {
  const skus = product.skus ?? [];

  const gallery = useMemo(() => {
    const base =
      product.images && product.images.length > 0 ? product.images : [product.imageUrl];
    if (!FEATURES.skuImages) return Array.from(new Set(base));
    const skuImgs = skus
      .map((s) => s.imageUrl)
      .filter((u): u is string => Boolean(u && u.trim()));
    return Array.from(new Set([...base, ...skuImgs]));
  }, [product.images, product.imageUrl, skus]);

  const [activeImage, setActiveImage] = useState(gallery[0]);

  const colors = useMemo(
    () => Array.from(new Set(skus.map((s) => s.color))).filter(Boolean),
    [skus]
  );

  const [selectedColor, setSelectedColor] = useState(colors[0] || "Standard");

  const availableSizes = useMemo(() => {
    if (skus.length > 0) {
      return skus.filter((s) => s.color === selectedColor).map((s) => s.size);
    }
    return product.sizes
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }, [skus, selectedColor, product.sizes]);

  const [selectedSize, setSelectedSize] = useState(availableSizes[0] || "M");
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const { addItem } = useCart();
  const router = useRouter();

  const activeSku = useMemo(() => {
    if (skus.length === 0) return null;
    return (
      skus.find((s) => s.color === selectedColor && s.size === selectedSize) ||
      skus.find((s) => s.color === selectedColor) ||
      skus[0]
    );
  }, [skus, selectedColor, selectedSize]);

  const activePrice = activeSku ? activeSku.price : product.price;
  const activeStock = activeSku ? activeSku.stock : product.stock;
  const outOfStock = activeStock <= 0;

  const handleSelectColor = (color: string) => {
    setSelectedColor(color);
    const firstForColor = skus.find((s) => s.color === color);
    if (firstForColor) {
      setSelectedSize(firstForColor.size);
      if (FEATURES.skuImages && firstForColor.imageUrl) setActiveImage(firstForColor.imageUrl);
    }
    setQuantity(1);
  };

  const handleSelectSize = (size: string) => {
    setSelectedSize(size);
    const matched = skus.find((s) => s.color === selectedColor && s.size === size);
    if (FEATURES.skuImages && matched?.imageUrl) setActiveImage(matched.imageUrl);
    setQuantity(1);
  };

  const handleAddToCart = (redirectCheckout = false) => {
    addItem(
      {
        productId: product.id,
        skuId: activeSku?.id,
        skuCode: activeSku?.skuCode,
        color: activeSku?.color,
        slug: product.slug,
        name: product.name,
        price: activePrice,
        imageUrl: activeSku?.imageUrl || gallery[0],
        size: activeSku?.size || selectedSize,
        maxStock: activeStock,
      },
      quantity
    );
    if (redirectCheckout) {
      router.push("/checkout");
    } else {
      setAddedFeedback(true);
      setTimeout(() => setAddedFeedback(false), 1800);
    }
  };

  return (
    <div className="grid gap-10 rounded-lg border border-[#E5E5E5] bg-white p-5 sm:p-8 md:grid-cols-12">
      {/* Multi-Photo Gallery */}
      <div className="space-y-3 md:col-span-6">
        <div className="overflow-hidden rounded-lg border border-[#E5E5E5] bg-[#F7F7F7]">
          <img
            src={activeImage}
            alt={product.name}
            className="aspect-[4/5] w-full object-cover"
          />
        </div>

        {gallery.length > 1 && (
          <div className="grid grid-cols-5 gap-2">
            {gallery.map((imgUrl, idx) => (
              <button
                key={`${imgUrl}-${idx}`}
                type="button"
                onClick={() => setActiveImage(imgUrl)}
                className={`aspect-square overflow-hidden rounded-md border transition ${
                  activeImage === imgUrl
                    ? "border-[#111111] ring-1 ring-[#111111]"
                    : "border-[#E5E5E5] opacity-75 hover:opacity-100"
                }`}
              >
                <img
                  src={imgUrl}
                  alt={`${product.name} ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Product Info + SPU/SKU Picker */}
      <div className="flex flex-col justify-center md:col-span-6">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#666666]">
          {FEATURES.categories && <span className="font-medium">{product.category}</span>}
          {product.spuCode && (
            <>
              {FEATURES.categories && <span>•</span>}
              <span>SPU: {product.spuCode}</span>
            </>
          )}
          {activeSku?.skuCode && (
            <>
              {(FEATURES.categories || Boolean(product.spuCode)) && <span>•</span>}
              <span>SKU: {activeSku.skuCode}</span>
            </>
          )}
        </div>

        <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-[#111111] sm:text-3xl">
          {product.name}
        </h1>

        <div className="mt-4 flex items-center gap-3 border-y border-[#E5E5E5] py-4">
          <p className="text-2xl font-bold text-[#111111]">{formatRupiah(activePrice)}</p>
          <span
            className={`rounded-md px-2.5 py-1 text-xs font-medium ${
              outOfStock ? "bg-red-50 text-red-700" : "bg-[#F7F7F7] text-[#111111]"
            }`}
          >
            {outOfStock ? "Stok Habis" : `Stok tersedia (${activeStock})`}
          </span>
        </div>

        <p className="mt-5 text-sm leading-relaxed text-[#555555]">{product.description}</p>

        {/* Color Selector (if multiple colors or non-Standard) */}
        {colors.length > 0 && !(colors.length === 1 && colors[0] === "Standard") && (
          <div className="mt-6">
            <p className="text-xs font-semibold text-[#111111]">
              Warna: <span className="font-normal text-[#666666]">{selectedColor}</span>
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {colors.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => handleSelectColor(color)}
                  className={`rounded-md border px-3.5 py-2 text-xs font-medium transition ${
                    selectedColor === color
                      ? "border-[#111111] bg-[#111111] text-white"
                      : "border-[#E5E5E5] bg-white text-[#111111] hover:border-[#111111]"
                  }`}
                >
                  {color}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Size Selector */}
        <div className="mt-6">
          <p className="text-xs font-semibold text-[#111111]">Pilih Ukuran</p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {availableSizes.map((size) => {
              const skuForSize = skus.find(
                (s) => s.color === selectedColor && s.size === size
              );
              const sizeOut = skuForSize ? skuForSize.stock <= 0 : false;
              return (
                <button
                  key={size}
                  type="button"
                  onClick={() => handleSelectSize(size)}
                  className={`min-w-12 rounded-md border px-4 py-2 text-sm font-medium transition ${
                    selectedSize === size
                      ? "border-[#111111] bg-[#111111] text-white"
                      : "border-[#E5E5E5] bg-white text-[#111111] hover:border-[#111111]"
                  } ${sizeOut ? "opacity-45 line-through" : ""}`}
                >
                  {size}
                </button>
              );
            })}
          </div>
        </div>

        {/* Quantity */}
        <div className="mt-6">
          <p className="text-xs font-semibold text-[#111111]">Jumlah</p>
          <div className="mt-2.5 inline-flex items-center rounded-md border border-[#E5E5E5]">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="p-2.5 text-[#111111] hover:bg-[#F7F7F7]"
              aria-label="Kurangi"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="w-12 text-center text-sm font-semibold">{quantity}</span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.min(Math.max(1, activeStock), q + 1))}
              className="p-2.5 text-[#111111] hover:bg-[#F7F7F7]"
              aria-label="Tambah"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            disabled={outOfStock}
            onClick={() => handleAddToCart(false)}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-md border border-[#111111] bg-white px-6 py-3 text-sm font-semibold text-[#111111] transition hover:bg-[#F7F7F7] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {addedFeedback ? (
              <>
                <Check className="h-4 w-4 text-emerald-600" /> Ditambahkan
              </>
            ) : (
              <>
                <ShoppingBag className="h-4 w-4" /> Tambah ke Keranjang
              </>
            )}
          </button>

          <button
            type="button"
            disabled={outOfStock}
            onClick={() => handleAddToCart(true)}
            className="inline-flex flex-1 items-center justify-center rounded-md bg-[#111111] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#2A2A2A] disabled:cursor-not-allowed disabled:bg-neutral-300"
          >
            Beli Sekarang
          </button>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-3 border-t border-[#E5E5E5] pt-6 text-xs text-[#666666]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#111111]" />
            <span>Bayar QRIS atau Transfer Bank</span>
          </div>
          <div className="flex items-center gap-2">
            <Truck className="h-4 w-4 text-[#111111]" />
            <span>Nomor resi bisa dilacak</span>
          </div>
        </div>
      </div>
    </div>
  );
}
