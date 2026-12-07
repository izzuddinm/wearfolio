"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

interface ProductGalleryProps {
  images: string[];
  activeImage: string;
  productName: string;
  onSelectImage: (url: string) => void;
}

export function ProductGallery({
  images,
  activeImage,
  productName,
  onSelectImage,
}: ProductGalleryProps) {
  const activeIdx = Math.max(0, images.indexOf(activeImage));
  const hasMultiple = images.length > 1;

  const goPrev = () => {
    const nextIdx = (activeIdx - 1 + images.length) % images.length;
    onSelectImage(images[nextIdx]);
  };

  const goNext = () => {
    const nextIdx = (activeIdx + 1) % images.length;
    onSelectImage(images[nextIdx]);
  };

  return (
    <div className="flex flex-col-reverse gap-3 md:h-[min(70dvh,580px)] md:flex-row">
      {hasMultiple && (
        <div className="flex gap-2.5 overflow-x-auto p-0.5 md:w-[76px] md:shrink-0 md:flex-col md:overflow-y-auto md:overflow-x-hidden">
          {images.map((imgUrl, idx) => {
            const isSelected = activeImage === imgUrl;
            return (
              <button
                key={`${imgUrl}-${idx}`}
                type="button"
                onClick={() => onSelectImage(imgUrl)}
                aria-label={`Lihat foto ${idx + 1}`}
                aria-current={isSelected ? "true" : undefined}
                className={`relative aspect-[4/5] w-14 shrink-0 overflow-hidden rounded-md bg-[#F4F4F5] transition-opacity duration-200 focus:outline-none md:w-full ${
                  isSelected ? "opacity-100" : "opacity-55 hover:opacity-90"
                }`}
              >
                <img
                  src={imgUrl}
                  alt={`${productName} ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
                {isSelected && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-md border-[1.5px] border-[#71717A]"
                  />
                )}
              </button>
            );
          })}
        </div>
      )}

      <div className="group relative aspect-[4/5] flex-1 overflow-hidden rounded-md bg-[#F4F4F5] md:aspect-auto md:h-full">
        <img
          src={activeImage}
          alt={productName}
          className="h-full w-full object-cover"
        />

        {hasMultiple && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Foto sebelumnya"
              className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#EFEFF1] bg-white/90 text-[#18181B] shadow-xs transition hover:bg-white md:opacity-0 md:group-hover:opacity-100"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Foto berikutnya"
              className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#EFEFF1] bg-white/90 text-[#18181B] shadow-xs transition hover:bg-white md:opacity-0 md:group-hover:opacity-100"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <span className="absolute bottom-3 right-3 rounded-md bg-white/90 px-2.5 py-1 text-[11px] font-medium tabular-nums text-[#18181B] shadow-xs">
              {activeIdx + 1} / {images.length}
            </span>
          </>
        )}
      </div>
    </div>
  );
}
