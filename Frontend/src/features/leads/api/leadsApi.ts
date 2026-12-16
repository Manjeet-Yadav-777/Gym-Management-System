import { apiClient, type PaginatedResponse } from "@/lib/apiClient";
import type {
  ConvertLeadInput,
  CreateLeadInput,
  Lead,
  LeadsStats,
  UpdateLeadInput,
} from "../types";

export type LeadsListResponse = PaginatedResponse<Lead> & {
  stats: LeadsStats;
};

export async function createLeadApi(payload: CreateLeadInput): Promise<Lead> {
  const { data } = await apiClient.post<{ data: Lead }>("/leads", payload);
  return data.data;
}

export async function updateLeadApi(
  id: string,
  payload: UpdateLeadInput
): Promise<Lead> {
  const { data } = await apiClient.patch<{ data: Lead }>(
    `/leads/${id}`,
    payload
  );
  return data.data;
}

export async function deleteLeadApi(id: string): Promise<void> {
  await apiClient.delete(`/leads/${id}`);
}

export async function convertLeadApi(
  id: string,
  payload: ConvertLeadInput
): Promise<{ lead: Lead }> {
  const { data } = await apiClient.post<{ data: { lead: Lead } }>(
    `/leads/${id}/convert`,
    payload
  );
  return data.data;
}
