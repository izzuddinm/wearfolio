"use client";

import type { PublicProductSku } from "../StorefrontCatalog";

interface ProductVariantPickerProps {
  colors: string[];
  selectedColor: string;
  availableSizes: string[];
  selectedSize: string;
  skus: PublicProductSku[];
  onSelectColor: (color: string) => void;
  onSelectSize: (size: string) => void;
}

export function ProductVariantPicker({
  colors,
  selectedColor,
  availableSizes,
  selectedSize,
  skus,
  onSelectColor,
  onSelectSize,
}: ProductVariantPickerProps) {
  const showColors = colors.length > 0 && !(colors.length === 1 && colors[0] === "Standard");

  return (
    <div className="space-y-3.5">
      {showColors && (
        <div>
          <p className="text-xs font-semibold text-[#111111]">
            Warna: <span className="font-normal text-[#666666]">{selectedColor}</span>
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {colors.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => onSelectColor(color)}
                className={`rounded-md border px-3 py-1.5 text-xs font-medium transition ${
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

      <div>
        <p className="text-xs font-semibold text-[#111111]">Pilih Ukuran</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {availableSizes.map((size) => {
            const skuForSize = skus.find((s) => s.color === selectedColor && s.size === size);
            const sizeOut = skuForSize ? skuForSize.stock <= 0 : false;
            return (
              <button
                key={size}
                type="button"
                onClick={() => onSelectSize(size)}
                className={`min-w-11 rounded-md border px-3.5 py-1.5 text-xs font-medium transition ${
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
    </div>
  );
}
