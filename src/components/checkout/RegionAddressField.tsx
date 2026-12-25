"use client";

import { useEffect, useMemo, useState } from "react";
import { digitsOnly } from "@/lib/image-compress";
import { SearchableSelect } from "@/components/ui/SearchableSelect";

export interface IndonesiaRegion {
  province: string;
  cities: string[];
}

// Module-level caches so JSON region files are fetched at most once per session
let cachedRegions: IndonesiaRegion[] | null = null;
let inflightPromise: Promise<IndonesiaRegion[]> | null = null;
let cachedDistricts: Record<string, string[]> | null = null;
let inflightDistrictsPromise: Promise<Record<string, string[]>> | null = null;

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

async function loadIndonesiaDistricts(): Promise<Record<string, string[]>> {
  if (cachedDistricts) return cachedDistricts;
  if (!inflightDistrictsPromise) {
    inflightDistrictsPromise = fetch("/data/indonesia-districts.json")
      .then((res) => {
        if (!res.ok) throw new Error("Gagal memuat daftar kecamatan.");
        return res.json() as Promise<Record<string, string[]>>;
      })
      .then((data) => {
        cachedDistricts = data && typeof data === "object" ? data : {};
        return cachedDistricts;
      })
      .catch(() => {
        inflightDistrictsPromise = null;
        return {};
      });
  }
  return inflightDistrictsPromise;
}

export function composeShippingAddress(params: {
  addressDetail: string;
  district?: string;
  city: string;
  province: string;
  postalCode?: string;
}): string {
  const detail = params.addressDetail.trim();
  const district = (params.district ?? "").trim();
  const city = params.city.trim();
  const province = params.province.trim();
  const postal = (params.postalCode ?? "").trim();
  const districtLabel = district ? `Kec. ${district}` : "";
  const regionPart = [districtLabel, city, province].filter(Boolean).join(", ");
  const withPostal = postal ? `${regionPart} ${postal}`.trim() : regionPart;
  return [detail, withPostal].filter(Boolean).join(", ");
}

interface RegionAddressFieldProps {
  province: string;
  city: string;
  district: string;
  postalCode: string;
  addressDetail: string;
  onProvinceChange: (val: string) => void;
  onCityChange: (val: string) => void;
  onDistrictChange: (val: string) => void;
  onPostalCodeChange: (val: string) => void;
  onAddressDetailChange: (val: string) => void;
}

export function RegionAddressField({
  province,
  city,
  district,
  postalCode,
  addressDetail,
  onProvinceChange,
  onCityChange,
  onDistrictChange,
  onPostalCodeChange,
  onAddressDetailChange,
}: RegionAddressFieldProps) {
  const [regions, setRegions] = useState<IndonesiaRegion[]>(cachedRegions ?? []);
  const [districtsMap, setDistrictsMap] = useState<Record<string, string[]>>(
    cachedDistricts ?? {}
  );
  const [loading, setLoading] = useState(!cachedRegions);
  const [loadingDistricts, setLoadingDistricts] = useState(false);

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

  // Lazily load 7,277 districts once user selects a province/city
  useEffect(() => {
    if (!province || cachedDistricts) return;
    let active = true;
    setLoadingDistricts(true);
    loadIndonesiaDistricts().then((data) => {
      if (!active) return;
      setDistrictsMap(data);
      setLoadingDistricts(false);
    });
    return () => {
      active = false;
    };
  }, [province]);

  const provinceNames = useMemo(() => regions.map((r) => r.province), [regions]);

  const citiesForProvince = useMemo(() => {
    if (!province) return [];
    return regions.find((r) => r.province === province)?.cities ?? [];
  }, [regions, province]);

  const districtsForCity = useMemo(() => {
    if (!province || !city) return [];
    return districtsMap[`${province}|${city}`] ?? [];
  }, [districtsMap, province, city]);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#333333]">Provinsi *</label>
          <SearchableSelect
            value={province}
            options={provinceNames}
            disabled={loading}
            placeholder={loading ? "Memuat provinsi..." : "Pilih Provinsi"}
            searchPlaceholder="Cari provinsi (mis. Jawa Timur, DKI)..."
            emptyMessage="Provinsi tidak ditemukan."
            onChange={(val) => {
              onProvinceChange(val);
              onCityChange("");
              onDistrictChange("");
            }}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#333333]">
            Kota / Kabupaten *
          </label>
          <SearchableSelect
            value={city}
            options={citiesForProvince}
            disabled={!province || citiesForProvince.length === 0}
            placeholder={province ? "Pilih Kota / Kab." : "Pilih provinsi dahulu"}
            searchPlaceholder="Cari kota atau kabupaten..."
            emptyMessage="Kota / Kabupaten tidak ditemukan."
            onChange={(val) => {
              onCityChange(val);
              onDistrictChange("");
            }}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#333333]">
            Kecamatan *
          </label>
          <SearchableSelect
            value={district}
            options={districtsForCity}
            disabled={!city || loadingDistricts || districtsForCity.length === 0}
            placeholder={
              !city
                ? "Pilih kota dahulu"
                : loadingDistricts
                ? "Memuat kecamatan..."
                : "Pilih Kecamatan"
            }
            searchPlaceholder="Cari kecamatan..."
            emptyMessage="Kecamatan tidak ditemukan."
            onChange={onDistrictChange}
          />
        </div>
      </div>

      <div className="space-y-3">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#333333]">
            Detail Alamat (Jalan, No. Rumah, RT/RW, Patokan) *
          </label>
          <textarea
            required
            minLength={5}
            rows={4}
            value={addressDetail}
            onChange={(e) => onAddressDetailChange(e.target.value)}
            placeholder="Contoh: Jl. Basuki Rahmat No. 12 RT 03/04, dekat minimarket"
            className="min-h-[108px] w-full resize-y rounded-md border border-[#E5E5E5] px-3.5 py-2.5 text-sm leading-relaxed focus:border-[#111111] focus:outline-none"
          />
        </div>

        <div className="sm:max-w-[220px]">
          <label className="mb-1.5 block text-xs font-semibold text-[#333333]">
            Kode Pos (Opsional)
          </label>
          <input
            type="text"
            inputMode="numeric"
            maxLength={5}
            value={postalCode}
            onChange={(e) => onPostalCodeChange(digitsOnly(e.target.value, 5))}
            placeholder="62311"
            className="w-full rounded-md border border-[#E5E5E5] px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
}
