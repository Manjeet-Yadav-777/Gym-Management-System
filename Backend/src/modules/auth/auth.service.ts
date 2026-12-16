import bcrypt from "bcryptjs";
import jwt, { type SignOptions } from "jsonwebtoken";
import { env } from "../../config/env.js";
import type {
  AuthPayload,
  UserRole,
} from "../../middlewares/auth.middleware.js";
import { db } from "../../prisma/db.js";
import { AppError } from "../../utils/apiError.js";
import {
  resolveInvoiceBranding,
  resolveTenantFeatures,
} from "../../utils/featureFlags.js";
import { syncTenantBilling } from "../admin/admin.service.js";
import type {
  ChangePasswordInput,
  ForgotPasswordInput,
  LoginInput,
  ResetPasswordInput,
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
      features: resolveTenantFeatures(tenant.features),
      invoiceBranding: resolveInvoiceBranding(tenant.features),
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
      features: resolveTenantFeatures(tenant.features),
      invoiceBranding: resolveInvoiceBranding(tenant.features),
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

  let maxMembers: number | null = null;
  let memberCount = 0;

  if (tenant && tenant.slug !== "gymms-platform") {
    const [saasPlan, members] = await Promise.all([
      tenant.saasPlanId
        ? db.orm.public.SaasPlan.where({ id: tenant.saasPlanId }).first()
        : Promise.resolve(null),
      db.orm.public.Member.where({ tenantId }).all(),
    ]);
    maxMembers = saasPlan?.maxMembers ?? null;
    memberCount = members.length;
  }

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
          saasBalanceDueInr: Math.max(
            0,
            tenant.totalBilledInr - tenant.paidAmountInr
          ),
          maxMembers,
          memberCount,
          features: resolveTenantFeatures(tenant.features),
          invoiceBranding: resolveInvoiceBranding(tenant.features),
        }
      : null,
  };
}

export async function updateTenantProfile(
  tenantId: string,
  input: UpdateTenantInput
) {
  const existing = await db.orm.public.Tenant.where({ id: tenantId }).first();
  if (!existing) {
    throw new AppError("Gym workspace not found", 404);
  }

  const nextFeatures = input.invoiceBranding
    ? {
        ...resolveTenantFeatures(existing.features),
        invoiceBranding: {
          ...resolveInvoiceBranding(existing.features),
          ...input.invoiceBranding,
        },
      }
    : undefined;

  const updated = await db.orm.public.Tenant.where({ id: tenantId }).update({
    name: input.name.trim(),
    city: input.city?.trim() || null,
    phone: input.phone?.trim() || null,
    ...(nextFeatures !== undefined ? { features: nextFeatures } : {}),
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
    features: resolveTenantFeatures(updated.features),
    invoiceBranding: resolveInvoiceBranding(updated.features),
  };
}

export async function changePassword(
  userId: string,
  input: ChangePasswordInput
) {
  const user = await db.orm.public.User.where({ id: userId }).first();
  if (!user) {
    throw new AppError("User not found", 404);
  }

  const isMatch = await bcrypt.compare(
    input.currentPassword,
    user.passwordHash
  );
  if (!isMatch) {
    throw new AppError("Current password is incorrect", 400);
  }

  const passwordHash = await bcrypt.hash(input.newPassword, 10);
  await db.orm.public.User.where({ id: user.id }).update({ passwordHash });

  return { updated: true };
}

export async function forgotPassword(input: ForgotPasswordInput) {
  const user = await db.orm.public.User.where({
    email: input.email.toLowerCase(),
  }).first();

  if (!user || !user.isActive) {
    return {
      sent: true,
      message:
        "If an account exists for this email, password reset instructions have been sent.",
    };
  }

  const resetToken = jwt.sign(
    { userId: user.id, purpose: "password_reset" },
    env.JWT_SECRET,
    { expiresIn: "15m" }
  );

  console.info(
    `[DumbleBee Password Reset] Token for ${user.email}: ${resetToken}`
  );

  return {
    sent: true,
    message:
      "Password reset token generated. Check your email or ask your administrator.",
    ...(process.env.NODE_ENV !== "production"
      ? { devResetToken: resetToken }
      : {}),
  };
}

export async function resetPassword(input: ResetPasswordInput) {
  let decoded: { userId?: string; purpose?: string };
  try {
    decoded = jwt.verify(input.token, env.JWT_SECRET) as {
      userId?: string;
      purpose?: string;
    };
  } catch {
    throw new AppError("Invalid or expired reset token", 400);
  }

  if (decoded.purpose !== "password_reset" || !decoded.userId) {
    throw new AppError("Invalid reset token", 400);
  }

  const user = await db.orm.public.User.where({ id: decoded.userId }).first();
  if (!user || !user.isActive) {
    throw new AppError("Account not found or inactive", 404);
  }

  const passwordHash = await bcrypt.hash(input.newPassword, 10);
  await db.orm.public.User.where({ id: user.id }).update({ passwordHash });

  return { reset: true };
}

export async function getTenantSubscription(tenantId: string) {
  await syncTenantBilling();

  const [tenant, members, users, saasPayments] = await Promise.all([
    db.orm.public.Tenant.where({ id: tenantId }).first(),
    db.orm.public.Member.where({ tenantId }).all(),
    db.orm.public.User.where({ tenantId }).all(),
    db.orm.public.SaasPayment.where({ tenantId }).all(),
  ]);

  if (!tenant) {
    throw new AppError("Gym workspace not found", 404);
  }

  const plan = tenant.saasPlanId
    ? await db.orm.public.SaasPlan.where({ id: tenant.saasPlanId }).first()
    : null;

  const memberCount = members.length;
  const staffCount = users.length;
  const totalBillableUsers = memberCount + staffCount;

  const currentCycleBillInr = plan
    ? plan.billingType === "PER_MEMBER"
      ? Math.max(1, totalBillableUsers) * plan.priceInr
      : plan.priceInr
    : 0;

  const formulaText = plan
    ? plan.billingType === "PER_MEMBER"
      ? `${Math.max(1, totalBillableUsers)} users (${memberCount} members + ${staffCount} staff) × ₹${plan.priceInr.toLocaleString("en-IN")} = ₹${currentCycleBillInr.toLocaleString("en-IN")}`
      : `Fixed ₹${plan.priceInr.toLocaleString("en-IN")} / ${plan.durationDays} days`
    : "Free Trial (₹0)";

  return {
    plan: plan
      ? {
          id: plan.id,
          name: plan.name,
          billingType: plan.billingType,
          priceInr: plan.priceInr,
          durationDays: plan.durationDays,
          maxMembers: plan.maxMembers,
          description: plan.description,
        }
      : null,
    planTier: plan?.name ?? tenant.planTier,
    usage: {
      memberCount,
      staffCount,
      totalBillableUsers,
    },
    billing: {
      currentCycleBillInr,
      formulaText,
      totalBilledInr: tenant.totalBilledInr,
      paidAmountInr: tenant.paidAmountInr,
      balanceDueInr: Math.max(0, tenant.totalBilledInr - tenant.paidAmountInr),
      paymentStatus: tenant.paymentStatus,
      nextBillingDate: tenant.nextBillingDate,
    },
    payments: saasPayments
      .sort(
        (a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime()
      )
      .map((p) => ({
        id: p.id,
        invoiceNo: `SAAS-${p.id.slice(-6).toUpperCase()}`,
        amountInr: p.amountInr,
        mode: p.mode,
        notes: p.notes,
        paidAt: p.paidAt,
        planName: plan?.name ?? tenant.planTier,
      })),
  };
}
