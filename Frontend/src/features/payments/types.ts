import type { PaymentMode } from "@/features/members/types";

export interface DashboardStats {
  todayCollection: number;
  monthCollection: number;
  monthExpenses: number;
  netProfit: number;
  pendingDues: number;
  paymentSplit: {
    UPI: number;
    CASH: number;
    CARD: number;
  };
  todayCheckIns: number;
  totalMembers: number;
  activeMembers: number;
  expiredMembers: number;
  expiringSoonCount: number;
  activePlans: number;
}

export interface PaymentRecord {
  id: string;
  invoiceNo: string;
  memberId: string;
  memberName: string;
  memberPhone: string;
  totalFeeInr: number;
  totalPaidInr: number;
  balanceDue: number;
  planName: string;
  amountInr: number;
  mode: PaymentMode;
  notes: string | null;
  paidAt: string;
}

export interface RenewMemberInput {
  memberId: string;
  planId: string;
  paymentMode: PaymentMode;
  amountPaid?: number;
  notes?: string;
}

export interface RecordPaymentInput {
  memberId: string;
  amountInr: number;
  paymentMode: PaymentMode;
  notes?: string;
}

export interface ProfitLossBlock {
  revenue: number;
  salaries: number;
  otherExpenses: number;
  totalExpenses: number;
  netProfit: number;
}

export interface ProfitLossReport {
  month: ProfitLossBlock;
  overall: ProfitLossBlock;
  revenueByMode: { UPI: number; CASH: number; CARD: number };
  expenseByCategory: {
    SALARY: number;
    RENT: number;
    UTILITIES: number;
    MAINTENANCE: number;
    OTHER: number;
  };
}
