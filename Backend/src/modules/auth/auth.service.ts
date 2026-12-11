import bcrypt from "bcryptjs";
import jwt, { type SignOptions } from "jsonwebtoken";
import { env } from "../../config/env.js";
import type {
  AuthPayload,
  UserRole,
} from "../../middlewares/auth.middleware.js";
import { db } from "../../prisma/db.js";
import { AppError } from "../../utils/apiError.js";
import type {
  LoginInput,
  SignupInput,
  UpdateTenantInput,
} from "./auth.schema.js";

function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") +
    "-" +
    Math.random().toString(36).slice(2, 6)
  );
}

function signToken(payload: AuthPayload): string {
  const options: SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"],
  };
  return jwt.sign(payload, env.JWT_SECRET, options);
}

export async function signupTenant(input: SignupInput) {
  const existingUser = await db.orm.public.User.where({
    email: input.email.toLowerCase(),
  }).first();

  if (existingUser) {
    throw new AppError("An account with this email already exists", 409);
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const slug = slugify(input.gymName);

  const tenant = await db.orm.public.Tenant.create({
    name: input.gymName.trim(),
    slug,
    city: input.city?.trim() || null,
    phone: input.phone?.trim() || null,
    planTier: "TRIAL",
  });

  const user = await db.orm.public.User.create({
    tenantId: tenant.id,
    name: input.ownerName.trim(),
    email: input.email.toLowerCase(),
    passwordHash,
    role: "OWNER",
  });

  const token = signToken({
    userId: user.id,
    tenantId: tenant.id,
    role: user.role as UserRole,
  });

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
    tenant: {
      id: tenant.id,
      name: tenant.name,
      slug: tenant.slug,
      city: tenant.city,
      phone: tenant.phone,
      planTier: tenant.planTier,
    },
  };
}

export async function loginUser(input: LoginInput) {
  const user = await db.orm.public.User.where({
    email: input.email.toLowerCase(),
  }).first();

  if (!user || !user.isActive) {
    throw new AppError("Invalid email or password", 401);
  }

  const isMatch = await bcrypt.compare(input.password, user.passwordHash);
  if (!isMatch) {
    throw new AppError("Invalid email or password", 401);
  }

  const tenant = await db.orm.public.Tenant.where({
    id: user.tenantId,
  }).first();

  if (!tenant || !tenant.isActive) {
    throw new AppError("Gym workspace is inactive", 403);
  }

  const token = signToken({
    userId: user.id,
    tenantId: tenant.id,
    role: user.role as UserRole,
  });

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
    tenant: {
      id: tenant.id,
      name: tenant.name,
      slug: tenant.slug,
      city: tenant.city,
      phone: tenant.phone,
      planTier: tenant.planTier,
    },
  };
}

export async function getCurrentUser(userId: string, tenantId: string) {
  const user = await db.orm.public.User.where({
    id: userId,
    tenantId,
  }).first();

  if (!user) {
    throw new AppError("User not found", 404);
  }

  const tenant = await db.orm.public.Tenant.where({
    id: tenantId,
  }).first();

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
    tenant: tenant
      ? {
          id: tenant.id,
          name: tenant.name,
          slug: tenant.slug,
          city: tenant.city,
          phone: tenant.phone,
          planTier: tenant.planTier,
        }
      : null,
  };
}

export async function updateTenantProfile(
  tenantId: string,
  input: UpdateTenantInput,
) {
  const updated = await db.orm.public.Tenant.where({ id: tenantId }).update({
    name: input.name.trim(),
    city: input.city?.trim() || null,
    phone: input.phone?.trim() || null,
  });

  if (!updated) {
    throw new AppError("Gym workspace not found", 404);
  }

  return {
    id: updated.id,
    name: updated.name,
    slug: updated.slug,
    city: updated.city,
    phone: updated.phone,
    planTier: updated.planTier,
  };
}
