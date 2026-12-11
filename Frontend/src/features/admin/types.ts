export type BillingType = "FIXED" | "PER_MEMBER"

export interface SaasPlan {
  id: string
  name: string
  billingType: BillingType
  priceInr: number
  durationDays: number
  maxMembers: number | null
  description: string | null
  isActive: boolean
  createdAt: string
}

export interface CreateSaasPlanInput {
  name: string
  billingType: BillingType
  priceInr: number
  durationDays: number
  maxMembers?: number
  description?: string
}

export interface AdminTenantRow {
  id: string
  name: string
  slug: string
  city: string | null
  phone: string | null
  saasPlanId: string | null
  planTier: string
  billingType: BillingType
  planPriceInr: number
  monthlyBillInr: number
  totalBilledInr: number
  paidAmountInr: number
  paymentStatus: "UNPAID" | "PARTIAL" | "PAID"
  nextBillingDate: string | null
  isActive: boolean
  ownerName: string
  ownerEmail: string
  memberCount: number
  staffCount: number
  totalRevenueInr: number
  createdAt: string
}

export interface PlatformExpense {
  id: string
  title: string
  category: string
  amountInr: number
  mode: "CASH" | "UPI" | "CARD"
  notes: string | null
  paidAt: string
}

export interface CreatePlatformExpenseInput {
  title: string
  category: "RENT" | "UTILITIES" | "MAINTENANCE" | "OTHER"
  amountInr: number
  paymentMode: "CASH" | "UPI" | "CARD"
  notes?: string
}

export interface AdminOverviewResponse {
  stats: {
    totalGyms: number
    activeGyms: number
    paidGyms: number
    mrrInr: number
    totalSaasCollectedInr: number
    pendingSaasDuesInr: number
    platformExpensesInr: number
    netProfitInr: number
    totalMembers: number
  }
  platformExpenses: PlatformExpense[]
  tenants: AdminTenantRow[]
}

export interface SaasPaymentRecord {
  id: string
  invoiceNo: string
  tenantId: string
  gymName: string
  gymPhone: string
  ownerName: string
  planName: string
  amountInr: number
  mode: "CASH" | "UPI" | "CARD"
  notes: string | null
  totalBilledInr: number
  totalPaidInr: number
  balanceDue: number
  paidAt: string
}

export interface RecordSaasPaymentInput {
  tenantId: string
  amountInr: number
  paymentMode: "CASH" | "UPI" | "CARD"
  notes?: string
}

export interface CreateTenantAdminInput {
  gymName: string
  city?: string
  phone?: string
  saasPlanId?: string
  ownerName: string
  email: string
  password: string
}

export interface AdminTenantDetails {
  tenant: {
    id: string
    name: string
    slug: string
    city: string | null
    phone: string | null
    planTier: string
    isActive: boolean
    createdAt: string
  }
  owner: { id: string; name: string; email: string } | null
  metrics: {
    totalMembers: number
    activeMembers: number
    expiredMembers: number
    totalPlans: number
    totalStaff: number
    totalRevenueInr: number
  }
  staff: {
    id: string
    name: string
    email: string
    role: string
    isActive: boolean
  }[]
}
