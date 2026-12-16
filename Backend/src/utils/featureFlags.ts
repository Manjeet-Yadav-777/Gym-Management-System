export type FeatureKey =
  | "staffAndSalaries"
  | "expensesAndReports"
  | "idCards"
  | "whatsappReminders"
  | "leadsCrm";

export type TenantFeatures = Record<FeatureKey, boolean>;

export const DEFAULT_TENANT_FEATURES: TenantFeatures = {
  staffAndSalaries: true,
  expensesAndReports: true,
  idCards: true,
  whatsappReminders: true,
  leadsCrm: true,
};

export function resolveTenantFeatures(raw: unknown): TenantFeatures {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ...DEFAULT_TENANT_FEATURES };
  }
  const obj = raw as Record<string, unknown>;
  return {
    staffAndSalaries:
      typeof obj.staffAndSalaries === "boolean" ? obj.staffAndSalaries : true,
    expensesAndReports:
      typeof obj.expensesAndReports === "boolean"
        ? obj.expensesAndReports
        : true,
    idCards: typeof obj.idCards === "boolean" ? obj.idCards : true,
    whatsappReminders:
      typeof obj.whatsappReminders === "boolean" ? obj.whatsappReminders : true,
    leadsCrm: typeof obj.leadsCrm === "boolean" ? obj.leadsCrm : true,
  };
}

export type InvoiceAccentColor =
  "emerald" | "amber" | "blue" | "slate" | "rose";

export interface InvoiceBranding {
  heading: string;
  accentColor: InvoiceAccentColor;
  logoDataUrl: string;
  address: string;
  gstin: string;
  terms: string;
  signatory: string;
  showPaidStamp: boolean;
}

export const DEFAULT_INVOICE_BRANDING: InvoiceBranding = {
  heading: "Official Payment Receipt",
  accentColor: "emerald",
  logoDataUrl: "",
  address: "",
  gstin: "",
  terms: "Fees once paid are non-refundable. Thank you for training with us!",
  signatory: "Authorized Signatory",
  showPaidStamp: true,
};

const VALID_ACCENTS = new Set<InvoiceAccentColor>([
  "emerald",
  "amber",
  "blue",
  "slate",
  "rose",
]);

export function resolveInvoiceBranding(raw: unknown): InvoiceBranding {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ...DEFAULT_INVOICE_BRANDING };
  }
  const container = raw as Record<string, unknown>;
  const b = container.invoiceBranding;
  if (!b || typeof b !== "object" || Array.isArray(b)) {
    return { ...DEFAULT_INVOICE_BRANDING };
  }
  const obj = b as Record<string, unknown>;
  const accent =
    typeof obj.accentColor === "string" &&
    VALID_ACCENTS.has(obj.accentColor as InvoiceAccentColor)
      ? (obj.accentColor as InvoiceAccentColor)
      : DEFAULT_INVOICE_BRANDING.accentColor;

  return {
    heading:
      typeof obj.heading === "string" && obj.heading.trim()
        ? obj.heading.trim().slice(0, 60)
        : DEFAULT_INVOICE_BRANDING.heading,
    accentColor: accent,
    logoDataUrl:
      typeof obj.logoDataUrl === "string" ? obj.logoDataUrl.trim() : "",
    address: typeof obj.address === "string" ? obj.address.trim() : "",
    gstin: typeof obj.gstin === "string" ? obj.gstin.trim().toUpperCase() : "",
    terms:
      typeof obj.terms === "string"
        ? obj.terms.trim()
        : DEFAULT_INVOICE_BRANDING.terms,
    signatory:
      typeof obj.signatory === "string" && obj.signatory.trim()
        ? obj.signatory.trim()
        : DEFAULT_INVOICE_BRANDING.signatory,
    showPaidStamp:
      typeof obj.showPaidStamp === "boolean"
        ? obj.showPaidStamp
        : DEFAULT_INVOICE_BRANDING.showPaidStamp,
  };
}
