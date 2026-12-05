import { FieldError, ValidationError } from "@/core/errors/app-error";

export class Validator {
  private errors: FieldError[] = [];

  requireString(field: string, value: unknown, label?: string, minLen = 1): string {
    const str = typeof value === "string" ? value.trim() : "";
    if (!str) {
      this.errors.push({ field, message: `${label ?? field} wajib diisi` });
      return "";
    }
    if (str.length < minLen) {
      this.errors.push({
        field,
        message: `${label ?? field} minimal ${minLen} karakter`,
      });
    }
    return str;
  }

  requireEmail(field: string, value: unknown): string {
    const str = this.requireString(field, value, "Email");
    if (str && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str)) {
      this.errors.push({ field, message: "Format email tidak valid" });
    }
    return str.toLowerCase();
  }

  /**
   * Accepts Indonesian phone formats starting with 0, 62, or +62,
   * rejects non-numeric/chat input, and normalizes to "62..."
   */
  requirePhone(field: string, value: unknown, label = "Nomor WhatsApp"): string {
    const raw = typeof value === "string" ? value.trim() : "";
    if (!raw) {
      this.errors.push({ field, message: `${label} wajib diisi` });
      return "";
    }
    if (!/^\+?\d+$/.test(raw)) {
      this.errors.push({
        field,
        message: `${label} hanya boleh angka (awalan 0, 62, atau +62)`,
      });
      return raw;
    }

    let normalized = raw.startsWith("+") ? raw.slice(1) : raw;
    if (normalized.startsWith("0")) {
      normalized = `62${normalized.slice(1)}`;
    } else if (!normalized.startsWith("62")) {
      this.errors.push({
        field,
        message: `${label} harus diawali 0, 62, atau +62`,
      });
      return normalized;
    }

    if (normalized.length < 10 || normalized.length > 15) {
      this.errors.push({
        field,
        message: `${label} tidak valid (harus 10–15 digit setelah normalisasi)`,
      });
    }
    return normalized;
  }

  requireNonNegativeInt(field: string, value: unknown, max = 100000): number {
    const num = Number(value);
    if (
      value === undefined ||
      value === null ||
      value === "" ||
      Number.isNaN(num) ||
      !Number.isInteger(num) ||
      num < 0 ||
      num > max
    ) {
      this.errors.push({ field, message: `Harus berupa bilangan bulat 0 – ${max.toLocaleString("id-ID")}` });
      return 0;
    }
    return num;
  }

  requireMoney(field: string, value: unknown, min = 1000, max = 100000000): number {
    const num = Number(value);
    if (
      value === undefined ||
      value === null ||
      value === "" ||
      Number.isNaN(num) ||
      !Number.isFinite(num) ||
      num < min ||
      num > max
    ) {
      this.errors.push({
        field,
        message: `Harga harus antara Rp ${min.toLocaleString("id-ID")} – Rp ${max.toLocaleString("id-ID")}`,
      });
      return 0;
    }
    return Math.round(num);
  }

  requireNonEmptyArray<T>(field: string, value: unknown): T[] {
    if (!Array.isArray(value) || value.length === 0) {
      this.errors.push({ field, message: "Minimal harus berisi 1 item" });
      return [];
    }
    return value as T[];
  }

  addError(field: string, message: string) {
    this.errors.push({ field, message });
  }

  throwIfInvalid() {
    if (this.errors.length > 0) {
      throw new ValidationError(this.errors);
    }
  }
}
