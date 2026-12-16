export type StaffRole = "OWNER" | "MANAGER" | "TRAINER";

export interface StaffUser {
  id: string;
  tenantId: string;
  name: string;
  email: string;
  role: StaffRole;
  salaryInr: number;
  isActive: boolean;
  createdAt: string;
}

export interface CreateStaffInput {
  name: string;
  email: string;
  password: string;
  role: "MANAGER" | "TRAINER";
  salaryInr: number;
}
