import type { TenantFeatures } from "@/features/auth/types";

export type BillingType = "FIXED" | "PER_MEMBER";

export interface SaasPlan {
  id: string;
  name: string;
  billingType: BillingType;
  priceInr: number;
  durationDays: number;
  maxMembers: number | null;
  description: string | null;
  isActive: boolean;
  gymCount?: number;
  createdAt: string;
}

export interface CreateSaasPlanInput {
  name: string;
  billingType: BillingType;
  priceInr: number;
  durationDays: number;
  maxMembers?: number;
  description?: string;
}

export interface AdminTenantRow {
  id: string;
  name: string;
  slug: string;
  city: string | null;
  phone: string | null;
  saasPlanId: string | null;
  planTier: string;
  billingType: BillingType;
  planPriceInr: number;
  monthlyBillInr: number;
  totalBilledInr: number;
  paidAmountInr: number;
  paymentStatus: "UNPAID" | "PARTIAL" | "PAID";
  nextBillingDate: string | null;
  isActive: boolean;
  ownerName: string;
  ownerEmail: string;
  memberCount: number;
  staffCount: number;
  totalRevenueInr: number;
  features: TenantFeatures;
  createdAt: string;
}

export interface PlatformExpense {
  id: string;
  title: string;
  category: string;
  amountInr: number;
  mode: "CASH" | "UPI" | "CARD";
  notes: string | null;
  paidAt: string;
}

export interface CreatePlatformExpenseInput {
  title: string;
  category: "RENT" | "UTILITIES" | "MAINTENANCE" | "OTHER";
  amountInr: number;
  paymentMode: "CASH" | "UPI" | "CARD";
  notes?: string;
}

export type AdminPeriod = "daily" | "monthly" | "overall";

export interface AdminOverviewResponse {
  period: AdminPeriod;
  stats: {
    totalGyms: number;
    newGymsCount: number;
    activeGyms: number;
    paidGyms: number;
    mrrInr: number;
    totalSaasCollectedInr: number;
    pendingSaasDuesInr: number;
    platformExpensesInr: number;
    netProfitInr: number;
    totalMembers: number;
  };
  platformExpenses: PlatformExpense[];
  tenants: AdminTenantRow[];
}

export interface SaasPaymentRecord {
  id: string;
  invoiceNo: string;
  tenantId: string;
  gymName: string;
  gymPhone: string;
  ownerName: string;
  planName: string;
  amountInr: number;
  mode: "CASH" | "UPI" | "CARD";
  notes: string | null;
  totalBilledInr: number;
  totalPaidInr: number;
  balanceDue: number;
  paidAt: string;
}

export interface RecordSaasPaymentInput {
  tenantId: string;
  amountInr: number;
  paymentMode: "CASH" | "UPI" | "CARD";
  notes?: string;
}

export interface CreateTenantAdminInput {
  gymName: string;
  city?: string;
  phone?: string;
  saasPlanId?: string;
  ownerName: string;
  email: string;
  password: string;
}

export interface AdminTenantDetails {
  tenant: {
    id: string;
    name: string;
    slug: string;
    city: string | null;
    phone: string | null;
    saasPlanId: string | null;
    planTier: string;
    totalBilledInr: number;
    paidAmountInr: number;
    paymentStatus: "UNPAID" | "PARTIAL" | "PAID";
    nextBillingDate: string | null;
    isActive: boolean;
    features: TenantFeatures;
    createdAt: string;
  };
  owner: { id: string; name: string; email: string } | null;
  metrics: {
    totalMembers: number;
    activeMembers: number;
    expiredMembers: number;
    totalPlans: number;
    totalStaff: number;
    totalRevenueInr: number;
  };
  staff: {
    id: string;
    name: string;
    email: string;
    role: string;
    isActive: boolean;
  }[];
}

export interface AdminSystemHealthResponse {
  status: "HEALTHY" | "DEGRADED";
  database: {
    connected: boolean;
    latencyMs: number;
    usedMb: number;
    limitMb: number;
    usagePct: number;
    tables: { name: string; rows: number; sizeKb: number }[];
  };
  server: {
    nodeVersion: string;
    environment: string;
    uptimeSeconds: number;
    memoryRssMb: number;
    heapUsedMb: number;
    heapTotalMb: number;
  };
  api: {
    uptimeSeconds: number;
    totalRequests: number;
    totalErrors: number;
    errorRatePct: number;
    avgLatencyMs: number;
    p95LatencyMs: number;
    slowEndpointsCount: number;
    endpointStats: {
      method: string;
      path: string;
      hits: number;
      errors: number;
      avgMs: number;
      maxMs: number;
    }[];
    recentErrors: {
      method: string;
      path: string;
      statusCode: number;
      durationMs: number;
      message: string;
      timestamp: string;
    }[];
  };
  product: {
    totalGyms: number;
    activeGyms: number;
    suspendedGyms: number;
    paidGyms: number;
    conversionRatePct: number;
    totalMembers: number;
    totalMemberPayments: number;
    totalSaasPayments: number;
    totalExpenses: number;
  };
}
