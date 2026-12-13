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
