import { apiClient } from "@/lib/apiClient"
import type {
  AuthResponse,
  AuthTenant,
  LoginInput,
  MeResponse,
  SignupInput,
  UpdateTenantInput,
} from "../types"

export async function loginApi(payload: LoginInput): Promise<AuthResponse> {
  const { data } = await apiClient.post<{ data: AuthResponse }>(
    "/auth/login",
    payload
  )
  return data.data
}

export async function signupApi(payload: SignupInput): Promise<AuthResponse> {
  const { data } = await apiClient.post<{ data: AuthResponse }>(
    "/auth/signup",
    payload
  )
  return data.data
}

export async function getMeApi(): Promise<MeResponse> {
  const { data } = await apiClient.get<{ data: MeResponse }>("/auth/me")
  return data.data
}

export async function updateTenantApi(
  payload: UpdateTenantInput
): Promise<AuthTenant> {
  const { data } = await apiClient.patch<{ data: AuthTenant }>(
    "/auth/tenant",
    payload
  )
  return data.data
}
