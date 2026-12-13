import useSWR, { useSWRConfig } from "swr"
import useSWRMutation from "swr/mutation"
import type { PaginatedResponse } from "@/lib/apiClient"
import {
  bulkUploadMembersApi,
  createMemberApi,
  deleteMemberApi,
  updateMemberApi,
} from "../api/membersApi"
import type {
  CreateMemberInput,
  Member,
  UpdateMemberInput,
} from "../types"

export const MEMBERS_KEY = "/members"

type MemberFilters = {
  search?: string
  status?: string
  hasDue?: boolean
  page?: number
  limit?: number
}

function buildMembersKey(filters?: MemberFilters) {
  const params = new URLSearchParams()
  if (filters?.search) params.set("search", filters.search)
  if (filters?.status) params.set("status", filters.status)
  if (filters?.hasDue) params.set("hasDue", "true")
  if (filters?.page) params.set("page", String(filters.page))
  if (filters?.limit) params.set("limit", String(filters.limit))
  const qs = params.toString()
  return qs ? `${MEMBERS_KEY}?${qs}` : MEMBERS_KEY
}

export function useMembers(filters?: MemberFilters) {
  return useSWR<PaginatedResponse<Member>>(buildMembersKey(filters))
}

export function useCreateMember() {
  const { mutate } = useSWRConfig()
  return useSWRMutation(
    MEMBERS_KEY,
    async (_key, { arg }: { arg: CreateMemberInput }) => createMemberApi(arg),
    {
      onSuccess: () => {
        mutate(
          (key) => typeof key === "string" && key.startsWith(MEMBERS_KEY)
        )
      },
    }
  )
}

export function useUpdateMember() {
  const { mutate } = useSWRConfig()
  return useSWRMutation(
    `${MEMBERS_KEY}/update`,
    async (
      _key,
      { arg }: { arg: { id: string; payload: UpdateMemberInput } }
    ) => updateMemberApi(arg.id, arg.payload),
    {
      onSuccess: () => {
        mutate(
          (key) => typeof key === "string" && key.startsWith(MEMBERS_KEY)
        )
      },
    }
  )
}

export function useDeleteMember() {
  const { mutate } = useSWRConfig()
  return useSWRMutation(
    `${MEMBERS_KEY}/delete`,
    async (_key, { arg }: { arg: string }) => deleteMemberApi(arg),
    {
      onSuccess: () => {
        mutate(
          (key) => typeof key === "string" && key.startsWith(MEMBERS_KEY)
        )
      },
    }
  )
}

export function useBulkUploadMembers() {
  const { mutate } = useSWRConfig()
  return useSWRMutation(
    `${MEMBERS_KEY}/bulk-upload`,
    async (_key, { arg }: { arg: string }) => bulkUploadMembersApi(arg),
    {
      onSuccess: () => {
        mutate(
          (key) => typeof key === "string" && key.startsWith(MEMBERS_KEY)
        )
      },
    }
  )
}
