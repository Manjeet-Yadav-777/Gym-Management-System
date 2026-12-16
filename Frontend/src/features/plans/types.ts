export interface Plan {
  id: string;
  tenantId: string;
  name: string;
  durationDays: number;
  priceInr: number;
  description: string | null;
  isActive: boolean;
  memberCount?: number;
  createdAt: string;
}

export interface CreatePlanInput {
  name: string;
  durationDays: number;
  priceInr: number;
  description?: string;
}
