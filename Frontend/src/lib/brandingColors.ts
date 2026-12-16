import type { InvoiceAccentColor } from "@/features/auth/types";

export const ACCENT_HEX_MAP: Record<InvoiceAccentColor, string> = {
  emerald: "#059669",
  amber: "#d97706",
  blue: "#2563eb",
  slate: "#0f172a",
  rose: "#e11d48",
};

export function getAccentHex(color?: InvoiceAccentColor): string {
  return (color && ACCENT_HEX_MAP[color]) || "#059669";
}

export function sanitizeLogoUrl(raw?: string | null): string {
  if (!raw) return "";
  const trimmed = raw.trim();
  if (
    trimmed.startsWith("data:image/png;base64,") ||
    trimmed.startsWith("data:image/jpeg;base64,") ||
    trimmed.startsWith("data:image/webp;base64,") ||
    trimmed.startsWith("data:image/svg+xml;") ||
    trimmed.startsWith("https://")
  ) {
    return trimmed;
  }
  return "";
}
