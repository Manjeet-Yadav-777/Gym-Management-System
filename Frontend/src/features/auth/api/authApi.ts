import { apiClient } from "@/lib/apiClient";
import type {
  AuthResponse,
  AuthTenant,
  ChangePasswordInput,
  ForgotPasswordInput,
  ForgotPasswordResponse,
  LoginInput,
  MeResponse,
  ResetPasswordInput,
  SignupInput,
  UpdateTenantInput,
} from "../types";

export async function loginApi(payload: LoginInput): Promise<AuthResponse> {
  const { data } = await apiClient.post<{ data: AuthResponse }>(
    "/auth/login",
    payload
  );
  return data.data;
}

export async function signupApi(payload: SignupInput): Promise<AuthResponse> {
  const { data } = await apiClient.post<{ data: AuthResponse }>(
    "/auth/signup",
    payload
  );
  return data.data;
}

export async function getMeApi(): Promise<MeResponse> {
  const { data } = await apiClient.get<{ data: MeResponse }>("/auth/me");
  return data.data;
}

export async function updateTenantApi(
  payload: UpdateTenantInput
): Promise<AuthTenant> {
  const { data } = await apiClient.patch<{ data: AuthTenant }>(
    "/auth/tenant",
    payload
  );
  return data.data;
}

export async function changePasswordApi(payload: ChangePasswordInput) {
  const { data } = await apiClient.post("/auth/change-password", payload);
  return data.data;
}

export async function forgotPasswordApi(
  payload: ForgotPasswordInput
): Promise<ForgotPasswordResponse> {
  const { data } = await apiClient.post<{ data: ForgotPasswordResponse }>(
    "/auth/forgot-password",
    payload
  );
  return data.data;
}

export async function resetPasswordApi(payload: ResetPasswordInput) {
  const { data } = await apiClient.post("/auth/reset-password", payload);
  return data.data;
}
