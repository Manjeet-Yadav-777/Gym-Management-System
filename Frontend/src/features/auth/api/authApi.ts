import { apiClient } from "@/lib/apiClient"
import type {
  AuthResponse,
  LoginInput,
  MeResponse,
  SignupInput,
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
