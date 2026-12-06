"use client";

import { useEffect, useMemo, useState } from "react";
import { digitsOnly } from "@/lib/image-compress";

export interface IndonesiaRegion {
  province: string;
  cities: string[];
}

// Module-level cache so /data/indonesia-regions.json (12.5 KB) is fetched at most once per session
let cachedRegions: IndonesiaRegion[] | null = null;
let inflightPromise: Promise<IndonesiaRegion[]> | null = null;

async function loadIndonesiaRegions(): Promise<IndonesiaRegion[]> {
  if (cachedRegions) return cachedRegions;
  if (!inflightPromise) {
    inflightPromise = fetch("/data/indonesia-regions.json")
      .then((res) => {
        if (!res.ok) throw new Error("Gagal memuat daftar wilayah.");
        return res.json() as Promise<IndonesiaRegion[]>;
      })
      .then((data) => {
        cachedRegions = Array.isArray(data) ? data : [];
        return cachedRegions;
      })
      .catch(() => {
        inflightPromise = null;
        return [];
      });
  }
  return inflightPromise;
}

export function composeShippingAddress(params: {
  addressDetail: string;
  city: string;
  province: string;
  postalCode?: string;
}): string {
  const detail = params.addressDetail.trim();
  const city = params.city.trim();
  const province = params.province.trim();
  const postal = (params.postalCode ?? "").trim();
  const regionPart = [city, province].filter(Boolean).join(", ");
  const withPostal = postal ? `${regionPart} ${postal}`.trim() : regionPart;
  return [detail, withPostal].filter(Boolean).join(", ");
}

interface RegionAddressFieldProps {
  province: string;
  city: string;
  postalCode: string;
  addressDetail: string;
  onProvinceChange: (val: string) => void;
  onCityChange: (val: string) => void;
  onPostalCodeChange: (val: string) => void;
  onAddressDetailChange: (val: string) => void;
}

export function RegionAddressField({
  province,
  city,
  postalCode,
  addressDetail,
  onProvinceChange,
  onCityChange,
  onPostalCodeChange,
  onAddressDetailChange,
}: RegionAddressFieldProps) {
  const [regions, setRegions] = useState<IndonesiaRegion[]>(cachedRegions ?? []);
  const [loading, setLoading] = useState(!cachedRegions);

  useEffect(() => {
    if (cachedRegions) return;
    let active = true;
    loadIndonesiaRegions().then((data) => {
      if (!active) return;
      setRegions(data);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const citiesForProvince = useMemo(() => {
    if (!province) return [];
    return regions.find((r) => r.province === province)?.cities ?? [];
  }, [regions, province]);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#333333]">Provinsi *</label>
          <select
            required
            disabled={loading}
            value={province}
            onChange={(e) => {
              onProvinceChange(e.target.value);
              onCityChange("");
            }}
            className="w-full rounded-md border border-[#E5E5E5] bg-white px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none disabled:bg-[#F7F7F7] disabled:text-[#888888]"
          >
            <option value="">
              {loading ? "Memuat daftar provinsi..." : "Pilih Provinsi"}
            </option>
            {regions.map((r) => (
              <option key={r.province} value={r.province}>
                {r.province}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#333333]">
            Kota / Kabupaten *
          </label>
          <select
            required
            disabled={!province || citiesForProvince.length === 0}
            value={city}
            onChange={(e) => onCityChange(e.target.value)}
            className="w-full rounded-md border border-[#E5E5E5] bg-white px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none disabled:cursor-not-allowed disabled:bg-[#F7F7F7] disabled:text-[#888888]"
          >
            <option value="">
              {province ? "Pilih Kota / Kabupaten" : "Pilih provinsi dahulu"}
            </option>
            {citiesForProvince.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-xs font-semibold text-[#333333]">
            Detail Alamat (Jalan, No. Rumah, RT/RW, Kecamatan) *
          </label>
          <textarea
            required
            minLength={5}
            rows={2}
            value={addressDetail}
            onChange={(e) => onAddressDetailChange(e.target.value)}
            placeholder="Contoh: Jl. Kemang Raya No. 12 RT 03/04, Kec. Mampang"
            className="w-full rounded-md border border-[#E5E5E5] px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#333333]">
            Kode Pos (Opsional)
          </label>
          <input
            type="text"
            inputMode="numeric"
            maxLength={5}
            value={postalCode}
            onChange={(e) => onPostalCodeChange(digitsOnly(e.target.value, 5))}
            placeholder="12730"
            className="w-full rounded-md border border-[#E5E5E5] px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
}
