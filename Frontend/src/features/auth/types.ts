export type UserRole = "SUPER_ADMIN" | "OWNER" | "MANAGER" | "TRAINER"

export interface AuthUser {
  id: string
  name: string
  email: string
  role: UserRole
}

export interface AuthTenant {
  id: string
  name: string
  slug: string
  city?: string | null
  phone?: string | null
  planTier: string
}

export interface UpdateTenantInput {
  name: string
  city?: string
  phone?: string
}

export interface AuthResponse {
  token: string
  user: AuthUser
  tenant: AuthTenant
}

export interface MeResponse {
  user: AuthUser
  tenant: AuthTenant | null
}

export interface LoginInput {
  email: string
  password: string
}

export interface SignupInput {
  gymName: string
  city?: string
  phone?: string
  ownerName: string
  email: string
  password: string
}
