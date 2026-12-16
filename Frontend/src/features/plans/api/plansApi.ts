import { apiClient } from "@/lib/apiClient";
import type { CreatePlanInput, Plan } from "../types";

export async function getPlansApi(): Promise<Plan[]> {
  const { data } = await apiClient.get<{ data: Plan[] }>("/plans");
  return data.data;
}

export async function createPlanApi(payload: CreatePlanInput): Promise<Plan> {
  const { data } = await apiClient.post<{ data: Plan }>("/plans", payload);
  return data.data;
}

export async function deletePlanApi(id: string): Promise<void> {
  await apiClient.delete(`/plans/${id}`);
}
