import useSWR, { useSWRConfig } from "swr";
import useSWRMutation from "swr/mutation";
import { MEMBERS_KEY } from "@/features/members/hooks/useMembers";
import {
  convertLeadApi,
  createLeadApi,
  deleteLeadApi,
  updateLeadApi,
  type LeadsListResponse,
} from "../api/leadsApi";
import type {
  ConvertLeadInput,
  CreateLeadInput,
  UpdateLeadInput,
} from "../types";

export const LEADS_KEY = "/leads";

type LeadFilters = {
  search?: string;
  status?: string;
  source?: string;
  page?: number;
  limit?: number;
};

function buildLeadsKey(filters?: LeadFilters) {
  const params = new URLSearchParams();
  if (filters?.search) params.set("search", filters.search);
  if (filters?.status) params.set("status", filters.status);
  if (filters?.source) params.set("source", filters.source);
  if (filters?.page) params.set("page", String(filters.page));
  if (filters?.limit) params.set("limit", String(filters.limit));
  const qs = params.toString();
  return qs ? `${LEADS_KEY}?${qs}` : LEADS_KEY;
}

export function useLeads(filters?: LeadFilters) {
  return useSWR<LeadsListResponse>(buildLeadsKey(filters));
}

export function useCreateLead() {
  const { mutate } = useSWRConfig();
  return useSWRMutation(
    LEADS_KEY,
    async (_key, { arg }: { arg: CreateLeadInput }) => createLeadApi(arg),
    {
      onSuccess: () =>
        mutate((key) => typeof key === "string" && key.startsWith(LEADS_KEY)),
    },
  );
}

export function useUpdateLead() {
  const { mutate } = useSWRConfig();
  return useSWRMutation(
    `${LEADS_KEY}/update`,
    async (_key, { arg }: { arg: { id: string; payload: UpdateLeadInput } }) =>
      updateLeadApi(arg.id, arg.payload),
    {
      onSuccess: () =>
        mutate((key) => typeof key === "string" && key.startsWith(LEADS_KEY)),
    },
  );
}

export function useDeleteLead() {
  const { mutate } = useSWRConfig();
  return useSWRMutation(
    `${LEADS_KEY}/delete`,
    async (_key, { arg }: { arg: string }) => deleteLeadApi(arg),
    {
      onSuccess: () =>
        mutate((key) => typeof key === "string" && key.startsWith(LEADS_KEY)),
    },
  );
}

export function useConvertLead() {
  const { mutate } = useSWRConfig();
  return useSWRMutation(
    `${LEADS_KEY}/convert`,
    async (_key, { arg }: { arg: { id: string; payload: ConvertLeadInput } }) =>
      convertLeadApi(arg.id, arg.payload),
    {
      onSuccess: () => {
        mutate((key) => typeof key === "string" && key.startsWith(LEADS_KEY));
        mutate((key) => typeof key === "string" && key.startsWith(MEMBERS_KEY));
      },
    },
  );
}
