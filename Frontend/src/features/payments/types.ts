import type { PaymentMode } from "@/features/members/types"

export interface DashboardStats {
  todayCollection: number
  monthCollection: number
  pendingDues: number
  paymentSplit: {
    UPI: number
    CASH: number
    CARD: number
  }
  todayCheckIns: number
  totalMembers: number
  activeMembers: number
  expiredMembers: number
  expiringSoonCount: number
  activePlans: number
}

export interface PaymentRecord {
  id: string
  memberId: string
  memberName: string
  memberPhone: string
  planName: string
  amountInr: number
  mode: PaymentMode
  notes: string | null
  paidAt: string
}

export interface RenewMemberInput {
  memberId: string
  planId: string
  paymentMode: PaymentMode
  amountPaid?: number
  notes?: string
}

export interface RecordPaymentInput {
  memberId: string
  amountInr: number
  paymentMode: PaymentMode
  notes?: string
}
