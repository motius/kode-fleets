import type { CurrencyCode } from "@/types/workspace";

export const CURRENCY_META: Record<
  CurrencyCode,
  { symbol: string; label: string; locale: string }
> = {
  KES: { symbol: "KSh", label: "Kenyan Shilling (KES)", locale: "en-KE" },
  USD: { symbol: "$", label: "US Dollar (USD)", locale: "en-US" },
  UGX: { symbol: "USh", label: "Ugandan Shilling (UGX)", locale: "en-UG" },
  TZS: { symbol: "TSh", label: "Tanzanian Shilling (TZS)", locale: "en-TZ" },
  GBP: { symbol: "£", label: "British Pound (GBP)", locale: "en-GB" },
  EUR: { symbol: "€", label: "Euro (EUR)", locale: "en-IE" },
};

/**
 * Parses a user-entered decimal amount string (e.g. "12500.50" or "12,500")
 * into exact integer minor units (cents). Returns null if invalid or <= 0.
 */
export function parseAmountToMinor(raw: string): number | null {
  const cleaned = raw.replace(/,/g, "").trim();
  if (!cleaned) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;

  const [wholePart = "0", fracPart = ""] = cleaned.split(".");
  const paddedFrac = fracPart.padEnd(2, "0").slice(0, 2);
  const whole = Number.parseInt(wholePart, 10);
  const cents = Number.parseInt(paddedFrac, 10);

  if (!Number.isFinite(whole) || !Number.isFinite(cents)) return null;
  const total = whole * 100 + cents;
  if (!Number.isSafeInteger(total) || total <= 0) return null;
  return total;
}

/**
 * Formats integer minor units as a crisp currency string (e.g. "KSh 12,500").
 * Shows decimals only when cents are non-zero unless alwaysShowDecimals is true.
 */
export function formatMinor(
  amountMinor: number,
  currency: CurrencyCode,
  options?: { alwaysShowDecimals?: boolean; signed?: boolean }
): string {
  const meta = CURRENCY_META[currency];
  const isNegative = amountMinor < 0;
  const abs = Math.abs(amountMinor);
  const whole = Math.floor(abs / 100);
  const cents = abs % 100;
  const showDecimals = options?.alwaysShowDecimals || cents !== 0;

  const formattedNumber = showDecimals
    ? (abs / 100).toLocaleString(meta.locale, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
    : whole.toLocaleString(meta.locale);

  const prefix = isNegative ? "− " : options?.signed && abs > 0 ? "+ " : "";
  return `${prefix}${meta.symbol} ${formattedNumber}`;
}

export function formatCompactMinor(
  amountMinor: number,
  currency: CurrencyCode
): string {
  const major = amountMinor / 100;
  const symbol = CURRENCY_META[currency].symbol;
  if (Math.abs(major) >= 1_000_000) {
    return `${symbol} ${(major / 1_000_000).toFixed(1)}M`;
  }
  if (Math.abs(major) >= 1_000) {
    return `${symbol} ${Math.round(major / 1_000)}k`;
  }
  return `${symbol} ${Math.round(major)}`;
}
