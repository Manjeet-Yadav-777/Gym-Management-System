import { useNavigate } from "react-router-dom"
import useSWR, { useSWRConfig } from "swr"
import useSWRMutation from "swr/mutation"
import { TOKEN_STORAGE_KEY } from "@/lib/apiClient"
import { loginApi, signupApi } from "../api/authApi"
import type { LoginInput, MeResponse, SignupInput } from "../types"

export const AUTH_ME_KEY = "/auth/me"

export function useCurrentUser() {
  const hasToken = Boolean(localStorage.getItem(TOKEN_STORAGE_KEY))
  return useSWR<MeResponse>(hasToken ? AUTH_ME_KEY : null)
}

export function useLogin() {
  const navigate = useNavigate()
  const { mutate } = useSWRConfig()

  return useSWRMutation(
    "/auth/login",
    async (_key, { arg }: { arg: LoginInput }) => loginApi(arg),
    {
      onSuccess: (data) => {
        localStorage.setItem(TOKEN_STORAGE_KEY, data.token)
        mutate(
          AUTH_ME_KEY,
          { user: data.user, tenant: data.tenant },
          { revalidate: false }
        )
        navigate("/")
      },
    }
  )
}

export function useSignup() {
  const navigate = useNavigate()
  const { mutate } = useSWRConfig()

  return useSWRMutation(
    "/auth/signup",
    async (_key, { arg }: { arg: SignupInput }) => signupApi(arg),
    {
      onSuccess: (data) => {
        localStorage.setItem(TOKEN_STORAGE_KEY, data.token)
        mutate(
          AUTH_ME_KEY,
          { user: data.user, tenant: data.tenant },
          { revalidate: false }
        )
        navigate("/")
      },
    }
  )
}

export function useLogout() {
  const navigate = useNavigate()
  const { mutate } = useSWRConfig()

  return () => {
    localStorage.removeItem(TOKEN_STORAGE_KEY)
    mutate(() => true, undefined, { revalidate: false })
    navigate("/login")
  }
}
