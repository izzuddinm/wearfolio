export const FASHION_COLOR_PRESETS: { name: string; hex: string }[] = [
  // Warna dasar
  { name: "Hitam", hex: "#1C1C1E" },
  { name: "Putih", hex: "#FFFFFF" },
  { name: "Broken White", hex: "#F7F3E9" },
  { name: "Abu Muda", hex: "#D4D4D8" },
  { name: "Abu", hex: "#9CA3AF" },
  { name: "Abu Tua", hex: "#52525B" },
  { name: "Charcoal", hex: "#3F4146" },
  { name: "Merah", hex: "#C53030" },
  { name: "Maroon", hex: "#6A232D" },
  { name: "Oranye", hex: "#DD6B20" },
  { name: "Kuning", hex: "#EAB308" },
  { name: "Mustard", hex: "#C2932D" },
  { name: "Hijau", hex: "#2F855A" },
  { name: "Hijau Botol", hex: "#1E4D3B" },
  { name: "Olive", hex: "#5C6344" },
  { name: "Sage", hex: "#93A390" },
  { name: "Tosca", hex: "#319795" },
  { name: "Biru Muda", hex: "#60A5FA" },
  { name: "Biru", hex: "#2563EB" },
  { name: "Denim", hex: "#46638A" },
  { name: "Navy", hex: "#1F2D42" },
  { name: "Ungu", hex: "#6D4C8A" },
  { name: "Lilac", hex: "#C4B5D6" },
  { name: "Pink", hex: "#EC7FA9" },
  { name: "Dusty Pink", hex: "#C59EA3" },
  // Warna earth & netral populer
  { name: "Cream", hex: "#F2EBDC" },
  { name: "Beige", hex: "#DDD3C0" },
  { name: "Khaki", hex: "#C2B28A" },
  { name: "Mocca", hex: "#8A6D57" },
  { name: "Coklat", hex: "#6F523B" },
  { name: "Terracotta", hex: "#B65B43" },
];

const COLOR_MAP: Record<string, string> = {
  hitam: "#1C1C1E",
  black: "#1C1C1E",
  putih: "#FFFFFF",
  white: "#FFFFFF",
  "broken white": "#F7F3E9",
  cream: "#F2EBDC",
  krem: "#F2EBDC",
  ivory: "#F7F3E9",
  beige: "#DDD3C0",
  sand: "#D6C7B2",
  coksu: "#C8B39A",
  olive: "#5C6344",
  sage: "#93A390",
  botol: "#1E4D3B",
  hijau: "#3D6B52",
  green: "#3D6B52",
  army: "#4B533B",
  tosca: "#3B8C84",
  charcoal: "#3F4146",
  "abu tua": "#52525B",
  "abu muda": "#D4D4D8",
  abu: "#9CA3AF",
  "abu-abu": "#9CA3AF",
  grey: "#9CA3AF",
  gray: "#9CA3AF",
  navy: "#1F2D42",
  dongker: "#1F2D42",
  "biru muda": "#93C5FD",
  biru: "#3B5E8C",
  blue: "#3B5E8C",
  denim: "#46638A",
  khaki: "#C2B28A",
  coklat: "#6F523B",
  cokelat: "#6F523B",
  brown: "#6F523B",
  mocca: "#8A6D57",
  milo: "#A3866E",
  maroon: "#6A232D",
  merah: "#A63434",
  red: "#A63434",
  terracotta: "#B65B43",
  dusty: "#C59EA3",
  pink: "#D9A7B0",
  lilac: "#C4B5D6",
  ungu: "#6D4C8A",
  kuning: "#D4A73B",
  mustard: "#C2932D",
  oranye: "#D97736",
};

export function resolveColorHex(colorName: string): string {
  const key = colorName.trim().toLowerCase();
  if (COLOR_MAP[key]) return COLOR_MAP[key];
  for (const [token, hex] of Object.entries(COLOR_MAP)) {
    if (key.includes(token)) return hex;
  }
  return "#D4D4D8";
}

export function isLightSwatch(hex: string): boolean {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 210;
}
