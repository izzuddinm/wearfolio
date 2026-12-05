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
    <div className="flex flex-col-reverse gap-3 md:h-[min(68dvh,560px)] md:flex-row">
      {hasMultiple && (
        <div className="flex gap-2 overflow-x-auto pb-1 md:w-[76px] md:shrink-0 md:flex-col md:overflow-y-auto md:overflow-x-hidden md:pb-0 md:pr-0.5">
          {images.map((imgUrl, idx) => {
            const isSelected = activeImage === imgUrl;
            return (
              <button
                key={`${imgUrl}-${idx}`}
                type="button"
                onClick={() => onSelectImage(imgUrl)}
                aria-label={`Lihat foto ${idx + 1}`}
                className={`h-16 w-16 shrink-0 overflow-hidden rounded-md border transition md:h-[74px] md:w-full ${
                  isSelected
                    ? "border-[#111111] ring-1 ring-[#111111]"
                    : "border-[#E5E5E5] opacity-70 hover:opacity-100"
                }`}
              >
                <img
                  src={imgUrl}
                  alt={`${productName} ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
              </button>
            );
          })}
        </div>
      )}

      <div className="relative aspect-[4/5] flex-1 overflow-hidden rounded-lg border border-[#E5E5E5] bg-[#F7F7F7] md:aspect-auto md:h-full">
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
              className="absolute left-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-[#E5E5E5] bg-white/90 text-[#111111] shadow-xs transition hover:bg-white"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Foto berikutnya"
              className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-[#E5E5E5] bg-white/90 text-[#111111] shadow-xs transition hover:bg-white"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <span className="absolute bottom-3 right-3 rounded-full bg-black/70 px-2.5 py-0.5 text-[11px] font-medium text-white">
              {activeIdx + 1} / {images.length}
            </span>
          </>
        )}
      </div>
    </div>
  );
}
