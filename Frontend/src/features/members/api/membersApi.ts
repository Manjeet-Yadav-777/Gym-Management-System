import { apiClient } from "@/lib/apiClient"
import type {
  CreateMemberInput,
  Member,
  UpdateMemberInput,
} from "../types"

export async function getMembersApi(params?: {
  search?: string
  status?: string
}): Promise<Member[]> {
  const { data } = await apiClient.get<{ data: Member[] }>("/members", {
    params,
  })
  return data.data
}

export async function createMemberApi(
  payload: CreateMemberInput
): Promise<Member> {
  const { data } = await apiClient.post<{ data: Member }>("/members", payload)
  return data.data
}

export async function updateMemberApi(
  id: string,
  payload: UpdateMemberInput
): Promise<Member> {
  const { data } = await apiClient.patch<{ data: Member }>(
    `/members/${id}`,
    payload
  )
  return data.data
}

export async function deleteMemberApi(id: string): Promise<void> {
  await apiClient.delete(`/members/${id}`)
}
