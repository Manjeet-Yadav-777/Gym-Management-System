export type MemberStatus = "ACTIVE" | "EXPIRED" | "FROZEN";
export type MemberPaymentStatus = "UNPAID" | "PARTIAL" | "PAID";
export type PaymentMode = "CASH" | "UPI" | "CARD";

export interface Member {
  id: string;
  tenantId: string;
  planId: string | null;
  fullName: string;
  phone: string;
  email: string | null;
  qrCode: string | null;
  status: MemberStatus;
  totalFeeInr: number;
  paidAmountInr: number;
  paymentStatus: MemberPaymentStatus;
  startDate: string | null;
  expiryDate: string | null;
  nextDueDate: string | null;
  notes: string | null;
  createdAt: string;
}

export interface CreateMemberInput {
  fullName: string;
  phone: string;
  email?: string;
  planId?: string;
  totalFeeInr?: number;
  notes?: string;
}

export interface UpdateMemberInput {
  fullName: string;
  phone: string;
  email?: string;
  status: MemberStatus;
  notes?: string;
}
