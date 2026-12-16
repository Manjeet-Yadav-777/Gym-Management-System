export type LeadSource =
  | "WALK_IN"
  | "INSTAGRAM"
  | "FACEBOOK"
  | "WHATSAPP"
  | "REFERRAL"
  | "WEBSITE"
  | "OTHER";

export type LeadStatus = "NEW" | "CONTACTED" | "TRIAL" | "CONVERTED" | "LOST";

export interface Lead {
  id: string;
  tenantId: string;
  fullName: string;
  phone: string;
  email?: string | null;
  source: LeadSource;
  status: LeadStatus;
  interestedPlan?: string | null;
  followUpDate?: string | null;
  notes?: string | null;
  convertedMemberId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LeadsStats {
  total: number;
  newCount: number;
  contactedCount: number;
  trialCount: number;
  convertedCount: number;
  lostCount: number;
}

export interface CreateLeadInput {
  fullName: string;
  phone: string;
  email?: string;
  source: LeadSource;
  status: LeadStatus;
  interestedPlan?: string;
  followUpDate?: string;
  notes?: string;
}

export interface UpdateLeadInput {
  fullName?: string;
  phone?: string;
  email?: string;
  source?: LeadSource;
  status?: LeadStatus;
  interestedPlan?: string;
  followUpDate?: string | null;
  notes?: string;
}

export interface ConvertLeadInput {
  planId: string;
  totalFeeInr?: number;
  notes?: string;
}
