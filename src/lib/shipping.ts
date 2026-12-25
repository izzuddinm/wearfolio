export interface CityShippingOverride {
  province: string;
  city: string;
  rate: number;
}

export interface ShippingConfig {
  enabled: boolean;
  originCity: string;
  freeShippingMinAmount: number;
  defaultRate: number;
  provinceRates: Record<string, number>;
  cityOverrides: CityShippingOverride[];
}

/**
 * Default flat shipping rates from Kabupaten Tuban, Jawa Timur (Reguler ~1kg).
 * Admin can adjust any province rate, city override, or free-shipping threshold anytime.
 */
export const DEFAULT_TUBAN_PROVINCE_RATES: Record<string, number> = {
  "Jawa Timur": 14000,
  "Jawa Tengah": 16000,
  "DI Yogyakarta": 18000,
  "DKI Jakarta": 22000,
  "Jawa Barat": 22000,
  Banten: 22000,
  Bali: 22000,
  "Nusa Tenggara Barat": 30000,
  "Nusa Tenggara Timur": 42000,
  "Kalimantan Selatan": 32000,
  "Kalimantan Tengah": 34000,
  "Kalimantan Timur": 38000,
  "Kalimantan Barat": 38000,
  "Kalimantan Utara": 42000,
  Lampung: 32000,
  "Sumatera Selatan": 34000,
  "Kepulauan Bangka Belitung": 36000,
  Bengkulu: 38000,
  Jambi: 38000,
  Riau: 40000,
  "Sumatera Barat": 40000,
  "Kepulauan Riau": 42000,
  "Sumatera Utara": 42000,
  Aceh: 46000,
  "Sulawesi Selatan": 36000,
  "Sulawesi Barat": 40000,
  "Sulawesi Tengah": 42000,
  "Sulawesi Tenggara": 42000,
  Gorontalo: 45000,
  "Sulawesi Utara": 48000,
  Maluku: 55000,
  "Maluku Utara": 62000,
  Papua: 70000,
  "Papua Barat": 68000,
  "Papua Barat Daya": 68000,
  "Papua Selatan": 78000,
  "Papua Tengah": 80000,
  "Papua Pegunungan": 85000,
};

export const DEFAULT_TUBAN_CITY_OVERRIDES: CityShippingOverride[] = [
  { province: "Jawa Timur", city: "Kabupaten Tuban", rate: 10000 },
  { province: "Jawa Timur", city: "Kabupaten Lamongan", rate: 10000 },
  { province: "Jawa Timur", city: "Kabupaten Bojonegoro", rate: 10000 },
  { province: "Jawa Timur", city: "Kabupaten Gresik", rate: 12000 },
  { province: "Jawa Timur", city: "Kota Surabaya", rate: 12000 },
  { province: "Jawa Timur", city: "Kabupaten Sidoarjo", rate: 12000 },
  { province: "Jawa Tengah", city: "Kabupaten Rembang", rate: 12000 },
];

export const DEFAULT_SHIPPING_CONFIG: ShippingConfig = {
  enabled: true,
  originCity: "Kabupaten Tuban, Jawa Timur",
  freeShippingMinAmount: 0,
  defaultRate: 25000,
  provinceRates: DEFAULT_TUBAN_PROVINCE_RATES,
  cityOverrides: DEFAULT_TUBAN_CITY_OVERRIDES,
};

export function parseShippingConfig(raw: unknown): ShippingConfig {
  if (!raw || typeof raw !== "object") {
    return DEFAULT_SHIPPING_CONFIG;
  }
  const obj = raw as Record<string, unknown>;
  const enabled = obj.enabled !== undefined ? Boolean(obj.enabled) : true;
  const originCity =
    typeof obj.originCity === "string" && obj.originCity.trim()
      ? obj.originCity.trim()
      : DEFAULT_SHIPPING_CONFIG.originCity;
  const freeShippingMinAmount = Math.max(0, Math.round(Number(obj.freeShippingMinAmount) || 0));
  const defaultRate = Math.max(
    0,
    Math.round(
      obj.defaultRate !== undefined ? Number(obj.defaultRate) || 0 : DEFAULT_SHIPPING_CONFIG.defaultRate
    )
  );

  const provinceRates: Record<string, number> = { ...DEFAULT_TUBAN_PROVINCE_RATES };
  if (obj.provinceRates && typeof obj.provinceRates === "object" && !Array.isArray(obj.provinceRates)) {
    for (const [k, v] of Object.entries(obj.provinceRates as Record<string, unknown>)) {
      const cleanKey = k.trim();
      const num = Math.max(0, Math.round(Number(v)));
      if (cleanKey && Number.isFinite(num)) {
        provinceRates[cleanKey] = num;
      }
    }
  }

  let cityOverrides: CityShippingOverride[] = DEFAULT_TUBAN_CITY_OVERRIDES;
  if (Array.isArray(obj.cityOverrides)) {
    cityOverrides = obj.cityOverrides
      .map((item) => {
        const row = (item ?? {}) as Record<string, unknown>;
        return {
          province: String(row.province || "").trim(),
          city: String(row.city || "").trim(),
          rate: Math.max(0, Math.round(Number(row.rate) || 0)),
        };
      })
      .filter((r) => r.province.length > 0 && r.city.length > 0);
  }

  return {
    enabled,
    originCity,
    freeShippingMinAmount,
    defaultRate,
    provinceRates,
    cityOverrides,
  };
}

export interface ShippingCalculationResult {
  cost: number;
  isFreeShipping: boolean;
  isReady: boolean;
  label: string;
}

export function calculateShippingCost(
  config: ShippingConfig,
  params: { province?: string; city?: string; subtotal: number }
): ShippingCalculationResult {
  if (!config.enabled) {
    return {
      cost: 0,
      isFreeShipping: false,
      isReady: true,
      label: "Dikonfirmasi via WhatsApp",
    };
  }

  const province = (params.province ?? "").trim();
  const city = (params.city ?? "").trim();

  if (!province || !city) {
    return {
      cost: 0,
      isFreeShipping: false,
      isReady: false,
      label: "Pilih provinsi & kota dahulu",
    };
  }

  if (config.freeShippingMinAmount > 0 && params.subtotal >= config.freeShippingMinAmount) {
    return {
      cost: 0,
      isFreeShipping: true,
      isReady: true,
      label: "Gratis Ongkir",
    };
  }

  const cityMatch = config.cityOverrides.find(
    (c) =>
      c.province.toLowerCase() === province.toLowerCase() &&
      c.city.toLowerCase() === city.toLowerCase()
  );

  if (cityMatch) {
    return {
      cost: cityMatch.rate,
      isFreeShipping: cityMatch.rate === 0,
      isReady: true,
      label: `Reguler (${city})`,
    };
  }

  const provRate = config.provinceRates[province];
  const resolved = typeof provRate === "number" ? provRate : config.defaultRate;

  return {
    cost: resolved,
    isFreeShipping: resolved === 0,
    isReady: true,
    label: `Reguler (${province})`,
  };
}
