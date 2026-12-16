import { useNavigate } from "react-router-dom";
import useSWR, { useSWRConfig } from "swr";
import useSWRMutation from "swr/mutation";
import { TOKEN_STORAGE_KEY } from "@/lib/apiClient";
import {
  changePasswordApi,
  forgotPasswordApi,
  loginApi,
  resetPasswordApi,
  signupApi,
  updateTenantApi,
} from "../api/authApi";
import type {
  ChangePasswordInput,
  ForgotPasswordInput,
  LoginInput,
  MeResponse,
  ResetPasswordInput,
  SignupInput,
  TenantSubscriptionResponse,
  UpdateTenantInput,
} from "../types";

export const AUTH_ME_KEY = "/auth/me";

export function useCurrentUser() {
  const hasToken = Boolean(localStorage.getItem(TOKEN_STORAGE_KEY));
  return useSWR<MeResponse>(hasToken ? AUTH_ME_KEY : null);
}

export function useTenantSubscription() {
  return useSWR<TenantSubscriptionResponse>("/auth/subscription");
}

export function useLogin() {
  const navigate = useNavigate();
  const { mutate } = useSWRConfig();

  return useSWRMutation(
    "/auth/login",
    async (_key, { arg }: { arg: LoginInput }) => loginApi(arg),
    {
      onSuccess: (data) => {
        localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
        mutate(
          AUTH_ME_KEY,
          { user: data.user, tenant: data.tenant },
          { revalidate: false }
        );
        navigate(data.user.role === "SUPER_ADMIN" ? "/admin" : "/");
      },
    }
  );
}

export function useSignup() {
  const navigate = useNavigate();
  const { mutate } = useSWRConfig();

  return useSWRMutation(
    "/auth/signup",
    async (_key, { arg }: { arg: SignupInput }) => signupApi(arg),
    {
      onSuccess: (data) => {
        localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
        mutate(
          AUTH_ME_KEY,
          { user: data.user, tenant: data.tenant },
          { revalidate: false }
        );
        navigate(data.user.role === "SUPER_ADMIN" ? "/admin" : "/");
      },
    }
  );
}

export function useUpdateTenant() {
  const { mutate } = useSWRConfig();
  return useSWRMutation(
    "/auth/tenant",
    async (_key, { arg }: { arg: UpdateTenantInput }) => updateTenantApi(arg),
    {
      onSuccess: () => {
        mutate(AUTH_ME_KEY);
      },
    }
  );
}

export function useChangePassword() {
  return useSWRMutation(
    "/auth/change-password",
    async (_key, { arg }: { arg: ChangePasswordInput }) =>
      changePasswordApi(arg)
  );
}

export function useForgotPassword() {
  return useSWRMutation(
    "/auth/forgot-password",
    async (_key, { arg }: { arg: ForgotPasswordInput }) =>
      forgotPasswordApi(arg)
  );
}

export function useResetPassword() {
  return useSWRMutation(
    "/auth/reset-password",
    async (_key, { arg }: { arg: ResetPasswordInput }) => resetPasswordApi(arg)
  );
}

export function useLogout() {
  const navigate = useNavigate();
  const { mutate } = useSWRConfig();

  return () => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem("gymms_admin_backup_token");
    mutate(() => true, undefined, { revalidate: false });
    navigate("/login");
  };
}
