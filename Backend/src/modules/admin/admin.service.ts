import bcrypt from "bcryptjs";
import jwt, { type SignOptions } from "jsonwebtoken";
import { Pool } from "pg";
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
import { paginate } from "../../utils/pagination.js";
import { getTelemetrySnapshot } from "../../utils/telemetry.js";
import { computePaymentStatus } from "../members/members.service.js";
import type {
  CreateSaasPlanInput,
  CreateTenantAdminInput,
  RecordSaasPaymentInput,
  UpdateTenantAdminInput,
} from "./admin.schema.js";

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

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function signToken(payload: AuthPayload): string {
  const options: SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"],
  };
  return jwt.sign(payload, env.JWT_SECRET, options);
}

const BILLING_SYNC_TTL_MS = 5 * 60 * 1000;
let syncingBillingPromise: Promise<void> | null = null;
let lastBillingSyncAt = 0;

export function invalidateBillingSync() {
  lastBillingSyncAt = 0;
}

export async function syncTenantBilling(force = false) {
  if (!force && Date.now() - lastBillingSyncAt < BILLING_SYNC_TTL_MS) {
    return;
  }
  if (syncingBillingPromise) return syncingBillingPromise;

  syncingBillingPromise = (async () => {
    const now = new Date();
    const [tenants, plans, members, users] = await Promise.all([
      db.orm.public.Tenant.all(),
      db.orm.public.SaasPlan.all(),
      db.orm.public.Member.all(),
      db.orm.public.User.all(),
    ]);

    const planMap = new Map(plans.map((p) => [p.id, p]));
    const memberCounts = new Map<string, number>();
    for (const m of members) {
      memberCounts.set(m.tenantId, (memberCounts.get(m.tenantId) ?? 0) + 1);
    }
    const userCounts = new Map<string, number>();
    for (const u of users) {
      userCounts.set(u.tenantId, (userCounts.get(u.tenantId) ?? 0) + 1);
    }

    for (const t of tenants) {
      if (t.slug === "gymms-platform" || !t.isActive || !t.saasPlanId) {
        continue;
      }

      const plan = planMap.get(t.saasPlanId);
      if (!plan || plan.priceInr <= 0) continue;

      const totalUsers =
        (memberCounts.get(t.id) ?? 0) + (userCounts.get(t.id) ?? 0);
      const cycleBill =
        plan.billingType === "PER_MEMBER"
          ? Math.max(1, totalUsers) * plan.priceInr
          : plan.priceInr;

      const needsInitialBill = t.totalBilledInr === 0 && t.paidAmountInr === 0;
      const isDueNow =
        Boolean(t.nextBillingDate) && new Date(t.nextBillingDate!) <= now;
      const hasMidCycleSeatGrowth =
        !needsInitialBill &&
        !isDueNow &&
        plan.billingType === "PER_MEMBER" &&
        cycleBill > t.currentCycleBilledInr;

      if (!needsInitialBill && !isDueNow && !hasMidCycleSeatGrowth) {
        continue;
      }

      let nextDue = t.nextBillingDate
        ? new Date(t.nextBillingDate)
        : addDays(now, plan.durationDays);
      let newTotal = t.totalBilledInr;
      let newCycleBilled = t.currentCycleBilledInr;

      if (needsInitialBill) {
        newTotal += cycleBill;
        newCycleBilled = cycleBill;
      }

      if (isDueNow) {
        while (nextDue <= now) {
          newTotal += cycleBill;
          newCycleBilled = cycleBill;
          nextDue = addDays(nextDue, plan.durationDays);
        }
      }

      if (hasMidCycleSeatGrowth) {
        newTotal += cycleBill - t.currentCycleBilledInr;
        newCycleBilled = cycleBill;
      }

      const paymentStatus = computePaymentStatus(newTotal, t.paidAmountInr);

      await db.orm.public.Tenant.where({ id: t.id }).update({
        totalBilledInr: newTotal,
        currentCycleBilledInr: newCycleBilled,
        paymentStatus,
        nextBillingDate: nextDue,
      });
    }
  })();

  try {
    await syncingBillingPromise;
    lastBillingSyncAt = Date.now();
  } finally {
    syncingBillingPromise = null;
  }
}

export async function listSaasPlans() {
  const [plans, tenants] = await Promise.all([
    db.orm.public.SaasPlan.all(),
    db.orm.public.Tenant.all(),
  ]);

  const counts = new Map<string, number>();
  for (const t of tenants) {
    if (t.slug !== "gymms-platform" && t.saasPlanId) {
      counts.set(t.saasPlanId, (counts.get(t.saasPlanId) ?? 0) + 1);
    }
  }

  return plans
    .sort((a, b) => a.priceInr - b.priceInr)
    .map((p) => ({
      ...p,
      gymCount: counts.get(p.id) ?? 0,
    }));
}

export async function createSaasPlan(input: CreateSaasPlanInput) {
  const existing = await db.orm.public.SaasPlan.where({
    name: input.name.trim(),
  }).first();

  if (existing) {
    throw new AppError("A SaaS plan with this name already exists", 409);
  }

  return db.orm.public.SaasPlan.create({
    name: input.name.trim(),
    billingType: input.billingType,
    priceInr: input.priceInr,
    durationDays: input.durationDays,
    maxMembers: input.maxMembers ?? null,
    description: input.description?.trim() || null,
  });
}

export async function deleteSaasPlan(planId: string) {
  const existing = await db.orm.public.SaasPlan.where({ id: planId }).first();
  if (!existing) {
    throw new AppError("SaaS plan not found", 404);
  }

  const assignedTenants = await db.orm.public.Tenant.where({
    saasPlanId: planId,
  }).all();

  if (assignedTenants.length > 0) {
    throw new AppError(
      `Cannot delete "${existing.name}" — ${assignedTenants.length} gym${assignedTenants.length > 1 ? "s are" : " is"} currently using this SaaS plan. Please change their plan first.`,
      400
    );
  }

  await db.orm.public.SaasPayment.where({ saasPlanId: planId }).updateAll({
    saasPlanId: null,
    planName: existing.name,
  });
  await db.orm.public.SaasPlan.where({ id: planId }).delete();
  return { deleted: true };
}

export type AdminPeriod = "daily" | "monthly" | "overall";

function getPeriodStart(period: AdminPeriod): Date | null {
  const now = new Date();
  if (period === "daily") {
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }
  if (period === "monthly") {
    return new Date(now.getFullYear(), now.getMonth(), 1);
  }
  return null;
}

export async function getAdminOverview(period: AdminPeriod = "overall") {
  await syncTenantBilling();

  const [tenants, members, users, payments, saasPlans, saasPayments] =
    await Promise.all([
      db.orm.public.Tenant.all(),
      db.orm.public.Member.all(),
      db.orm.public.User.all(),
      db.orm.public.Payment.all(),
      db.orm.public.SaasPlan.all(),
      db.orm.public.SaasPayment.all(),
    ]);

  const gymTenants = tenants.filter((t) => t.slug !== "gymms-platform");
  const planMap = new Map(saasPlans.map((p) => [p.id, p]));

  const memberCounts = new Map<string, number>();
  for (const m of members) {
    memberCounts.set(m.tenantId, (memberCounts.get(m.tenantId) ?? 0) + 1);
  }

  const userCounts = new Map<string, number>();
  const ownerMap = new Map<string, { name: string; email: string }>();
  for (const u of users) {
    userCounts.set(u.tenantId, (userCounts.get(u.tenantId) ?? 0) + 1);
    if (u.role === "OWNER" && !ownerMap.has(u.tenantId)) {
      ownerMap.set(u.tenantId, { name: u.name, email: u.email });
    }
  }

  const revenueMap = new Map<string, number>();
  for (const p of payments) {
    revenueMap.set(p.tenantId, (revenueMap.get(p.tenantId) ?? 0) + p.amountInr);
  }

  let mrrInr = 0;
  let paidGyms = 0;
  let pendingSaasDuesInr = 0;

  for (const t of gymTenants) {
    const plan = t.saasPlanId ? planMap.get(t.saasPlanId) : null;
    if (t.isActive && plan && plan.priceInr > 0) {
      const totalUsers =
        (memberCounts.get(t.id) ?? 0) + (userCounts.get(t.id) ?? 0);
      const bill =
        plan.billingType === "PER_MEMBER"
          ? totalUsers * plan.priceInr
          : plan.priceInr;
      mrrInr += bill;
      paidGyms++;
    }
    pendingSaasDuesInr += Math.max(0, t.totalBilledInr - t.paidAmountInr);
  }

  const periodStart = getPeriodStart(period);
  const periodSaasPayments = periodStart
    ? saasPayments.filter((p) => new Date(p.paidAt) >= periodStart)
    : saasPayments;

  const totalSaasCollectedInr = periodSaasPayments.reduce(
    (sum, p) => sum + p.amountInr,
    0
  );

  const newGymsCount = periodStart
    ? gymTenants.filter((t) => new Date(t.createdAt) >= periodStart).length
    : gymTenants.length;

  const tenantList = gymTenants
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
    .map((t) => {
      const owner = ownerMap.get(t.id);
      const plan = t.saasPlanId ? planMap.get(t.saasPlanId) : null;
      const memberCount = memberCounts.get(t.id) ?? 0;
      const staffCount = userCounts.get(t.id) ?? 0;
      const monthlyBillInr = plan
        ? plan.billingType === "PER_MEMBER"
          ? (memberCount + staffCount) * plan.priceInr
          : plan.priceInr
        : 0;
      return {
        id: t.id,
        name: t.name,
        slug: t.slug,
        city: t.city,
        phone: t.phone,
        saasPlanId: t.saasPlanId,
        planTier: plan?.name ?? t.planTier,
        billingType: plan?.billingType ?? "FIXED",
        planPriceInr: plan?.priceInr ?? 0,
        monthlyBillInr,
        totalBilledInr: t.totalBilledInr,
        paidAmountInr: t.paidAmountInr,
        paymentStatus: t.paymentStatus,
        nextBillingDate: t.nextBillingDate,
        isActive: t.isActive,
        ownerName: owner?.name ?? "—",
        ownerEmail: owner?.email ?? "—",
        memberCount,
        staffCount,
        totalRevenueInr: revenueMap.get(t.id) ?? 0,
        features: resolveTenantFeatures(t.features),
        createdAt: t.createdAt,
      };
    });

  const platformTenant = tenants.find((t) => t.slug === "gymms-platform");
  const platformExpenses = platformTenant
    ? await db.orm.public.Expense.where({ tenantId: platformTenant.id }).all()
    : [];
  const periodExpenses = periodStart
    ? platformExpenses.filter((e) => new Date(e.paidAt) >= periodStart)
    : platformExpenses;
  const platformExpensesInr = periodExpenses.reduce(
    (sum, e) => sum + e.amountInr,
    0
  );
  const netProfitInr = totalSaasCollectedInr - platformExpensesInr;

  return {
    period,
    stats: {
      totalGyms: gymTenants.length,
      newGymsCount,
      activeGyms: gymTenants.filter((t) => t.isActive).length,
      paidGyms,
      mrrInr,
      totalSaasCollectedInr,
      pendingSaasDuesInr,
      platformExpensesInr,
      netProfitInr,
      totalMembers: members.length,
    },
    platformExpenses: platformExpenses.sort(
      (a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime()
    ),
    tenants: tenantList,
  };
}

export async function createTenantByAdmin(input: CreateTenantAdminInput) {
  const existingUser = await db.orm.public.User.where({
    email: input.email.toLowerCase(),
  }).first();

  if (existingUser) {
    throw new AppError("An account with this email already exists", 409);
  }

  const now = new Date();
  let planTier = "TRIAL";
  let saasPlanId: string | null = null;
  let totalBilledInr = 0;
  let nextBillingDate: Date | null = null;

  if (input.saasPlanId) {
    const plan = await db.orm.public.SaasPlan.where({
      id: input.saasPlanId,
    }).first();
    if (!plan) {
      throw new AppError("Selected SaaS plan not found", 404);
    }
    saasPlanId = plan.id;
    planTier = plan.name;
    totalBilledInr = plan.priceInr;
    nextBillingDate = addDays(now, plan.durationDays);
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const tenant = await db.orm.public.Tenant.create({
    name: input.gymName.trim(),
    slug: slugify(input.gymName),
    city: input.city?.trim() || null,
    phone: input.phone?.trim() || null,
    saasPlanId,
    planTier,
    totalBilledInr,
    currentCycleBilledInr: totalBilledInr,
    paidAmountInr: 0,
    paymentStatus: totalBilledInr > 0 ? "UNPAID" : "PAID",
    nextBillingDate,
  });

  const owner = await db.orm.public.User.create({
    tenantId: tenant.id,
    name: input.ownerName.trim(),
    email: input.email.toLowerCase(),
    passwordHash,
    role: "OWNER",
  });

  return {
    tenant,
    owner: {
      id: owner.id,
      name: owner.name,
      email: owner.email,
      role: owner.role,
    },
  };
}

export async function recordSaasPayment(input: RecordSaasPaymentInput) {
  await syncTenantBilling(true);

  const tenant = await db.orm.public.Tenant.where({
    id: input.tenantId,
  }).first();
  if (!tenant) {
    throw new AppError("Gym workspace not found", 404);
  }

  const remainingDue = tenant.totalBilledInr - tenant.paidAmountInr;
  if (remainingDue <= 0) {
    throw new AppError("No pending SaaS dues for this gym", 400);
  }
  if (input.amountInr > remainingDue) {
    throw new AppError(
      `Amount cannot exceed remaining due of ₹${remainingDue}`,
      400
    );
  }

  const newPaid = tenant.paidAmountInr + input.amountInr;
  const paymentStatus = computePaymentStatus(tenant.totalBilledInr, newPaid);

  await db.orm.public.Tenant.where({ id: tenant.id }).update({
    paidAmountInr: newPaid,
    paymentStatus,
  });

  return db.orm.public.SaasPayment.create({
    tenantId: tenant.id,
    gymName: tenant.name,
    saasPlanId: tenant.saasPlanId ?? null,
    planName: tenant.planTier,
    amountInr: input.amountInr,
    mode: input.paymentMode,
    notes:
      input.notes?.trim() ||
      (paymentStatus === "PARTIAL"
        ? "Partial SaaS payment"
        : "Full SaaS payment"),
  });
}

export async function listSaasPayments(page = 1, limit = 10) {
  const [saasPayments, tenants, plans, users] = await Promise.all([
    db.orm.public.SaasPayment.all(),
    db.orm.public.Tenant.all(),
    db.orm.public.SaasPlan.all(),
    db.orm.public.User.all(),
  ]);

  const tenantMap = new Map(tenants.map((t) => [t.id, t]));
  const planMap = new Map(plans.map((p) => [p.id, p]));
  const ownerMap = new Map<string, { name: string; email: string }>();
  for (const u of users) {
    if (u.role === "OWNER" && !ownerMap.has(u.tenantId)) {
      ownerMap.set(u.tenantId, { name: u.name, email: u.email });
    }
  }

  const formatted = saasPayments
    .sort((a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime())
    .map((p) => {
      const tenant = p.tenantId ? tenantMap.get(p.tenantId) : undefined;
      const owner = p.tenantId ? ownerMap.get(p.tenantId) : undefined;
      const plan = p.saasPlanId ? planMap.get(p.saasPlanId) : null;
      const totalBilledInr = tenant?.totalBilledInr ?? p.amountInr;
      const totalPaidInr = tenant?.paidAmountInr ?? p.amountInr;
      return {
        ...p,
        invoiceNo: `SAAS-${p.id.slice(-6).toUpperCase()}`,
        gymName: tenant?.name ?? p.gymName ?? "Deleted Gym",
        gymPhone: tenant?.phone ?? "",
        ownerName: owner?.name ?? "—",
        planName: plan?.name ?? p.planName ?? tenant?.planTier ?? "Custom",
        totalBilledInr,
        totalPaidInr,
        balanceDue: Math.max(0, totalBilledInr - totalPaidInr),
      };
    });

  return paginate(formatted, page, limit);
}

export async function getTenantDetailsByAdmin(tenantId: string) {
  const tenant = await db.orm.public.Tenant.where({ id: tenantId }).first();
  if (!tenant) {
    throw new AppError("Gym tenant not found", 404);
  }

  const [users, members, payments, plans] = await Promise.all([
    db.orm.public.User.where({ tenantId }).all(),
    db.orm.public.Member.where({ tenantId }).all(),
    db.orm.public.Payment.where({ tenantId }).all(),
    db.orm.public.Plan.where({ tenantId }).all(),
  ]);

  const owner = users.find((u) => u.role === "OWNER");
  const totalRevenueInr = payments.reduce((sum, p) => sum + p.amountInr, 0);

  return {
    tenant: {
      ...tenant,
      features: resolveTenantFeatures(tenant.features),
    },
    owner: owner
      ? { id: owner.id, name: owner.name, email: owner.email }
      : null,
    metrics: {
      totalMembers: members.length,
      activeMembers: members.filter((m) => m.status === "ACTIVE").length,
      expiredMembers: members.filter((m) => m.status === "EXPIRED").length,
      totalPlans: plans.length,
      totalStaff: users.length,
      totalRevenueInr,
    },
    staff: users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      isActive: u.isActive,
    })),
  };
}

export async function impersonateTenantOwner(tenantId: string) {
  const tenant = await db.orm.public.Tenant.where({ id: tenantId }).first();
  if (!tenant) {
    throw new AppError("Gym tenant not found", 404);
  }

  const users = await db.orm.public.User.where({ tenantId }).all();
  const owner = users.find((u) => u.role === "OWNER") ?? users[0];

  if (!owner) {
    throw new AppError("No user found for this gym", 404);
  }

  const token = signToken({
    userId: owner.id,
    tenantId: tenant.id,
    role: owner.role as UserRole,
  });

  return {
    token,
    user: {
      id: owner.id,
      name: owner.name,
      email: owner.email,
      role: owner.role,
    },
    tenant: {
      id: tenant.id,
      name: tenant.name,
      slug: tenant.slug,
      city: tenant.city,
      phone: tenant.phone,
      planTier: tenant.planTier,
      features: resolveTenantFeatures(tenant.features),
    },
  };
}

export async function updateTenantByAdmin(
  tenantId: string,
  input: UpdateTenantAdminInput
) {
  const existing = await db.orm.public.Tenant.where({ id: tenantId }).first();
  if (!existing) {
    throw new AppError("Gym tenant not found", 404);
  }

  let planUpdate: {
    saasPlanId?: string | null;
    planTier?: string;
    totalBilledInr?: number;
    currentCycleBilledInr?: number;
    paymentStatus?: string;
    nextBillingDate?: Date | null;
  } = {};

  if (input.saasPlanId !== undefined) {
    if (input.saasPlanId === null || input.saasPlanId === "") {
      planUpdate = {
        saasPlanId: null,
        planTier: "TRIAL",
        currentCycleBilledInr: 0,
        nextBillingDate: null,
      };
    } else {
      const plan = await db.orm.public.SaasPlan.where({
        id: input.saasPlanId,
      }).first();
      if (!plan) {
        throw new AppError("SaaS plan not found", 404);
      }
      const [tenantMembers, tenantUsers] = await Promise.all([
        db.orm.public.Member.where({ tenantId }).all(),
        db.orm.public.User.where({ tenantId }).all(),
      ]);
      const totalUsers = tenantMembers.length + tenantUsers.length;
      const cycleBill =
        plan.billingType === "PER_MEMBER"
          ? Math.max(1, totalUsers) * plan.priceInr
          : plan.priceInr;

      const shouldBillNow =
        existing.totalBilledInr <= existing.paidAmountInr &&
        (existing.saasPlanId !== plan.id || existing.totalBilledInr === 0);
      const nextDue = shouldBillNow
        ? addDays(new Date(), plan.durationDays)
        : (existing.nextBillingDate ?? addDays(new Date(), plan.durationDays));
      const addedBill = shouldBillNow ? cycleBill : 0;
      const newTotal = existing.totalBilledInr + addedBill;
      planUpdate = {
        saasPlanId: plan.id,
        planTier: plan.name,
        totalBilledInr: newTotal,
        ...(shouldBillNow ? { currentCycleBilledInr: cycleBill } : {}),
        paymentStatus: computePaymentStatus(newTotal, existing.paidAmountInr),
        nextBillingDate: nextDue,
      };
    }
  }

  const existingFeaturesObj =
    existing.features &&
    typeof existing.features === "object" &&
    !Array.isArray(existing.features)
      ? (existing.features as Record<string, unknown>)
      : null;

  const nextFeatures = input.features
    ? {
        ...resolveTenantFeatures(existing.features),
        ...input.features,
        ...(existingFeaturesObj?.invoiceBranding
          ? {
              invoiceBranding: {
                ...resolveInvoiceBranding(existing.features),
              },
            }
          : {}),
      }
    : undefined;

  return db.orm.public.Tenant.where({ id: tenantId }).update({
    ...planUpdate,
    ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    ...(nextFeatures !== undefined ? { features: nextFeatures } : {}),
  });
}

export async function deleteTenantByAdmin(tenantId: string) {
  const existing = await db.orm.public.Tenant.where({ id: tenantId }).first();
  if (!existing) {
    throw new AppError("Gym tenant not found", 404);
  }
  if (existing.slug === "gymms-platform") {
    throw new AppError("Cannot delete platform tenant", 400);
  }

  await db.orm.public.SaasPayment.where({ tenantId }).updateAll({
    tenantId: null,
    gymName: existing.name,
  });
  await db.orm.public.Expense.where({ tenantId }).deleteAll();
  await db.orm.public.Attendance.where({ tenantId }).deleteAll();
  await db.orm.public.Payment.where({ tenantId }).deleteAll();
  await db.orm.public.Member.where({ tenantId }).deleteAll();
  await db.orm.public.Plan.where({ tenantId }).deleteAll();
  await db.orm.public.User.where({ tenantId }).deleteAll();
  await db.orm.public.Tenant.where({ id: tenantId }).delete();

  return { deleted: true };
}

export async function createPlatformExpense(input: {
  title: string;
  category: string;
  amountInr: number;
  paymentMode: string;
  notes?: string;
}) {
  const platformTenant = await db.orm.public.Tenant.where({
    slug: "gymms-platform",
  }).first();
  if (!platformTenant) {
    throw new AppError("Platform tenant not found", 404);
  }

  return db.orm.public.Expense.create({
    tenantId: platformTenant.id,
    title: input.title.trim(),
    category: input.category,
    amountInr: input.amountInr,
    mode: input.paymentMode,
    notes: input.notes?.trim() || null,
  });
}

export async function deletePlatformExpense(expenseId: string) {
  const platformTenant = await db.orm.public.Tenant.where({
    slug: "gymms-platform",
  }).first();
  if (!platformTenant) {
    throw new AppError("Platform tenant not found", 404);
  }

  const existing = await db.orm.public.Expense.where({
    id: expenseId,
    tenantId: platformTenant.id,
  }).first();
  if (!existing) {
    throw new AppError("Platform expense not found", 404);
  }

  await db.orm.public.Expense.where({ id: expenseId }).delete();
  return { deleted: true };
}

export async function listTenantsByAdmin(filters?: {
  page?: number;
  limit?: number;
  search?: string;
  pendingOnly?: boolean;
}) {
  const overview = await getAdminOverview("overall");
  const filtered = overview.tenants.filter((t) => {
    if (filters?.pendingOnly && t.totalBilledInr - t.paidAmountInr <= 0) {
      return false;
    }
    if (filters?.search) {
      const q = filters.search.toLowerCase();
      const matches =
        t.name.toLowerCase().includes(q) ||
        t.ownerEmail.toLowerCase().includes(q) ||
        (t.city ?? "").toLowerCase().includes(q);
      if (!matches) return false;
    }
    return true;
  });

  return paginate(filtered, filters?.page ?? 1, filters?.limit ?? 10);
}

export async function listPlatformExpenses(filters?: {
  page?: number;
  limit?: number;
  category?: string;
}) {
  const platformTenant = await db.orm.public.Tenant.where({
    slug: "gymms-platform",
  }).first();
  if (!platformTenant) {
    return paginate([], filters?.page ?? 1, filters?.limit ?? 10);
  }
  const expenses = await db.orm.public.Expense.where({
    tenantId: platformTenant.id,
  }).all();

  const filtered = expenses
    .filter((e) => !filters?.category || e.category === filters.category)
    .sort(
      (a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime()
    );

  return paginate(filtered, filters?.page ?? 1, filters?.limit ?? 10);
}

const healthPool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export async function getSystemHealth() {
  const dbStart = performance.now();
  let dbConnected = true;
  let dbSizeBytes = 0;
  let tables: { name: string; rows: number; sizeKb: number }[] = [];

  try {
    const [sizeRes, tablesRes] = await Promise.all([
      healthPool.query<{ db_bytes: string }>(
        "SELECT pg_database_size(current_database())::text AS db_bytes"
      ),
      healthPool.query<{
        table_name: string;
        row_count: string;
        total_bytes: string;
      }>(
        "SELECT relname AS table_name, n_live_tup::text AS row_count, pg_total_relation_size(relid)::text AS total_bytes FROM pg_stat_user_tables ORDER BY pg_total_relation_size(relid) DESC"
      ),
    ]);

    dbSizeBytes = Number(sizeRes.rows[0]?.db_bytes ?? 0);
    tables = tablesRes.rows.map((r) => ({
      name: r.table_name,
      rows: Number(r.row_count),
      sizeKb: Math.round(Number(r.total_bytes) / 1024),
    }));
  } catch {
    dbConnected = false;
  }
  const dbLatencyMs = Math.round(performance.now() - dbStart);

  const [tenants, members, payments, saasPayments, expenses] =
    await Promise.all([
      db.orm.public.Tenant.all(),
      db.orm.public.Member.all(),
      db.orm.public.Payment.all(),
      db.orm.public.SaasPayment.all(),
      db.orm.public.Expense.all(),
    ]);

  const gymTenants = tenants.filter((t) => t.slug !== "gymms-platform");
  const activeGyms = gymTenants.filter((t) => t.isActive).length;
  const paidGyms = gymTenants.filter((t) => Boolean(t.saasPlanId)).length;
  const totalGyms = gymTenants.length;

  const limitMb = 512;
  const usedMb = Number((dbSizeBytes / (1024 * 1024)).toFixed(2));
  const usagePct = Number(Math.min(100, (usedMb / limitMb) * 100).toFixed(2));

  const mem = process.memoryUsage();
  const telemetry = getTelemetrySnapshot();

  return {
    status:
      !dbConnected || telemetry.errorRatePct > 10 || usagePct >= 85
        ? "DEGRADED"
        : "HEALTHY",
    database: {
      connected: dbConnected,
      latencyMs: dbLatencyMs,
      usedMb,
      limitMb,
      usagePct,
      tables,
    },
    server: {
      nodeVersion: process.version,
      environment: env.NODE_ENV,
      uptimeSeconds: telemetry.uptimeSeconds,
      memoryRssMb: Math.round(mem.rss / (1024 * 1024)),
      heapUsedMb: Math.round(mem.heapUsed / (1024 * 1024)),
      heapTotalMb: Math.round(mem.heapTotal / (1024 * 1024)),
    },
    api: telemetry,
    product: {
      totalGyms,
      activeGyms,
      suspendedGyms: totalGyms - activeGyms,
      paidGyms,
      conversionRatePct:
        totalGyms > 0 ? Math.round((paidGyms / totalGyms) * 100) : 0,
      totalMembers: members.length,
      totalMemberPayments: payments.length,
      totalSaasPayments: saasPayments.length,
      totalExpenses: expenses.length,
    },
  };
}
