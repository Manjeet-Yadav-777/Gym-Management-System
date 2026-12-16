export type UserRole = "SUPER_ADMIN" | "OWNER" | "MANAGER" | "TRAINER";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export type FeatureKey =
  | "staffAndSalaries"
  | "expensesAndReports"
  | "idCards"
  | "whatsappReminders"
  | "leadsCrm";

export type TenantFeatures = Record<FeatureKey, boolean>;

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

export interface AuthTenant {
  id: string;
  name: string;
  slug: string;
  city?: string | null;
  phone?: string | null;
  planTier: string;
  saasBalanceDueInr?: number;
  maxMembers?: number | null;
  memberCount?: number;
  features?: TenantFeatures;
  invoiceBranding?: InvoiceBranding;
}

export interface UpdateTenantInput {
  name: string;
  city?: string;
  phone?: string;
  invoiceBranding?: Partial<InvoiceBranding>;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
  tenant: AuthTenant;
}

export interface MeResponse {
  user: AuthUser;
  tenant: AuthTenant | null;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface SignupInput {
  gymName: string;
  city?: string;
  phone?: string;
  ownerName: string;
  email: string;
  password: string;
}

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

export interface ForgotPasswordInput {
  email: string;
}

export interface ForgotPasswordResponse {
  sent: boolean;
  message: string;
  devResetToken?: string;
}

export interface ResetPasswordInput {
  token: string;
  newPassword: string;
}

export interface TenantSubscriptionResponse {
  plan: {
    id: string;
    name: string;
    billingType: "FIXED" | "PER_MEMBER";
    priceInr: number;
    durationDays: number;
    maxMembers: number | null;
    description: string | null;
  } | null;
  planTier: string;
  usage: {
    memberCount: number;
    staffCount: number;
    totalBillableUsers: number;
  };
  billing: {
    currentCycleBillInr: number;
    formulaText: string;
    totalBilledInr: number;
    paidAmountInr: number;
    balanceDueInr: number;
    paymentStatus: "UNPAID" | "PARTIAL" | "PAID";
    nextBillingDate: string | null;
  };
  payments: {
    id: string;
    invoiceNo: string;
    amountInr: number;
    mode: "CASH" | "UPI" | "CARD";
    notes: string | null;
    paidAt: string;
    planName: string;
  }[];
}
