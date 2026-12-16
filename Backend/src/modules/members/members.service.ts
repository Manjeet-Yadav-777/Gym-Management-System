import { randomBytes } from "node:crypto";
import { db } from "../../prisma/db.js";
import { AppError } from "../../utils/apiError.js";
import { paginate } from "../../utils/pagination.js";
import { triggerMemberEventAutomation } from "../automation/automation.service.js";
import { parseAndValidateMemberCsv, type BulkCsvError } from "./members.csv.js";
import type { CreateMemberInput, UpdateMemberInput } from "./members.schema.js";

function generateQrCode(): string {
  return `GYM-${randomBytes(4).toString("hex").toUpperCase()}`;
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function computePaymentStatus(
  totalFeeInr: number,
  paidAmountInr: number
) {
  if (totalFeeInr <= 0 || paidAmountInr >= totalFeeInr) return "PAID";
  if (paidAmountInr > 0) return "PARTIAL";
  return "UNPAID";
}

const SYNC_TTL_MS = 5 * 60 * 1000;
const syncingTenants = new Map<string, Promise<void>>();
const lastSyncedTenantAt = new Map<string, number>();

export function invalidateInstallmentsSync(tenantId: string) {
  lastSyncedTenantAt.delete(tenantId);
}

export async function syncMonthlyInstallments(tenantId: string, force = false) {
  if (!force) {
    const lastSynced = lastSyncedTenantAt.get(tenantId) ?? 0;
    if (Date.now() - lastSynced < SYNC_TTL_MS) {
      return;
    }
  }

  const inFlight = syncingTenants.get(tenantId);
  if (inFlight) {
    return inFlight;
  }

  const run = (async () => {
    const now = new Date();
    const [members, plans] = await Promise.all([
      db.orm.public.Member.where({ tenantId }).all(),
      db.orm.public.Plan.where({ tenantId }).all(),
    ]);

    const planMap = new Map(plans.map((p) => [p.id, p]));

    for (const member of members) {
      if (
        member.status !== "ACTIVE" ||
        !member.planId ||
        !member.nextDueDate ||
        new Date(member.nextDueDate) > now
      ) {
        continue;
      }

      const plan = planMap.get(member.planId);
      if (!plan || plan.priceInr <= 0) continue;

      let nextDue = new Date(member.nextDueDate);
      let newTotal = member.totalFeeInr;

      while (nextDue <= now) {
        newTotal += plan.priceInr;
        nextDue = addDays(nextDue, plan.durationDays);
      }

      const paymentStatus = computePaymentStatus(
        newTotal,
        member.paidAmountInr
      );

      await db.orm.public.Member.where({ id: member.id, tenantId }).update({
        totalFeeInr: newTotal,
        paymentStatus,
        nextDueDate: nextDue,
        expiryDate: nextDue,
      });
    }
  })();

  syncingTenants.set(tenantId, run);
  try {
    await run;
    lastSyncedTenantAt.set(tenantId, Date.now());
  } finally {
    syncingTenants.delete(tenantId);
  }
}

export async function listMembers(
  tenantId: string,
  filters?: {
    search?: string;
    status?: string;
    hasDue?: boolean;
    page?: number;
    limit?: number;
  }
) {
  await syncMonthlyInstallments(tenantId);
  const members = await db.orm.public.Member.where({ tenantId }).all();

  const filtered = members.filter((m) => {
    if (filters?.status && m.status !== filters.status) return false;
    if (filters?.hasDue && m.totalFeeInr - m.paidAmountInr <= 0) return false;
    if (filters?.search) {
      const q = filters.search.toLowerCase();
      const matchesName = m.fullName.toLowerCase().includes(q);
      const matchesPhone = m.phone.includes(q);
      if (!matchesName && !matchesPhone) return false;
    }
    return true;
  });

  return paginate(filtered, filters?.page ?? 1, filters?.limit ?? 10);
}

export async function getMemberById(tenantId: string, memberId: string) {
  const member = await db.orm.public.Member.where({
    id: memberId,
    tenantId,
  }).first();

  if (!member) {
    throw new AppError("Member not found", 404);
  }

  return member;
}

export async function createMember(tenantId: string, input: CreateMemberInput) {
  const tenant = await db.orm.public.Tenant.where({ id: tenantId }).first();
  if (tenant?.saasPlanId) {
    const saasPlan = await db.orm.public.SaasPlan.where({
      id: tenant.saasPlanId,
    }).first();
    if (saasPlan?.maxMembers && saasPlan.maxMembers > 0) {
      const existingMembers = await db.orm.public.Member.where({
        tenantId,
      }).all();
      if (existingMembers.length >= saasPlan.maxMembers) {
        throw new AppError(
          `Member limit reached (${saasPlan.maxMembers} members on ${saasPlan.name} plan). Please upgrade your DumbleBee plan.`,
          403
        );
      }
    }
  }

  const now = new Date();
  let startDate: Date | null = now;
  let expiryDate: Date | null = null;
  let nextDueDate: Date | null = null;
  let totalFeeInr = input.totalFeeInr ?? 0;

  if (input.planId) {
    const plan = await db.orm.public.Plan.where({
      id: input.planId,
      tenantId,
    }).first();

    if (!plan) {
      throw new AppError("Selected plan not found", 404);
    }

    expiryDate = addDays(now, plan.durationDays);
    nextDueDate = addDays(now, plan.durationDays);
    if (input.totalFeeInr === undefined) {
      totalFeeInr = plan.priceInr;
    }
  } else {
    startDate = null;
  }

  const created = await db.orm.public.Member.create({
    tenantId,
    planId: input.planId || null,
    fullName: input.fullName.trim(),
    phone: input.phone.trim(),
    email: input.email?.trim() || null,
    qrCode: generateQrCode(),
    status: "ACTIVE",
    totalFeeInr,
    paidAmountInr: 0,
    paymentStatus: totalFeeInr > 0 ? "UNPAID" : "PAID",
    startDate,
    expiryDate,
    nextDueDate,
    notes: input.notes?.trim() || null,
  });

  void triggerMemberEventAutomation({
    tenantId,
    ruleType: "WELCOME",
    member: created,
  });

  invalidateInstallmentsSync(tenantId);
  return created;
}

export async function updateMember(
  tenantId: string,
  memberId: string,
  input: UpdateMemberInput
) {
  await getMemberById(tenantId, memberId);

  return db.orm.public.Member.where({ id: memberId, tenantId }).update({
    ...(input.fullName !== undefined
      ? { fullName: input.fullName.trim() }
      : {}),
    ...(input.phone !== undefined ? { phone: input.phone.trim() } : {}),
    ...(input.email !== undefined ? { email: input.email.trim() || null } : {}),
    ...(input.planId !== undefined ? { planId: input.planId || null } : {}),
    ...(input.status !== undefined ? { status: input.status } : {}),
    ...(input.notes !== undefined ? { notes: input.notes.trim() || null } : {}),
  });
}

export async function deleteMember(tenantId: string, memberId: string) {
  const existing = await getMemberById(tenantId, memberId);
  await db.orm.public.Attendance.where({ memberId, tenantId }).deleteAll();
  await db.orm.public.Payment.where({ memberId, tenantId }).updateAll({
    memberId: null,
    memberName: existing.fullName,
    memberPhone: existing.phone,
  });
  await db.orm.public.Member.where({ id: memberId, tenantId }).delete();
  invalidateInstallmentsSync(tenantId);
  return { deleted: true };
}

export async function bulkUploadMembers(tenantId: string, csvText: string) {
  const { rows, errors: parseErrors } = parseAndValidateMemberCsv(csvText);
  const errors: BulkCsvError[] = [...parseErrors];

  const [tenant, existingMembers, plans] = await Promise.all([
    db.orm.public.Tenant.where({ id: tenantId }).first(),
    db.orm.public.Member.where({ tenantId }).all(),
    db.orm.public.Plan.where({ tenantId }).all(),
  ]);

  if (tenant?.saasPlanId && rows.length > 0) {
    const saasPlan = await db.orm.public.SaasPlan.where({
      id: tenant.saasPlanId,
    }).first();
    if (
      saasPlan?.maxMembers &&
      saasPlan.maxMembers > 0 &&
      existingMembers.length + rows.length > saasPlan.maxMembers
    ) {
      const remaining = Math.max(
        0,
        saasPlan.maxMembers - existingMembers.length
      );
      throw new AppError(
        `Member limit exceeded: your ${saasPlan.name} plan allows ${saasPlan.maxMembers} members (${remaining} slots remaining, CSV has ${rows.length} rows).`,
        403
      );
    }
  }

  const existingPhones = new Set(existingMembers.map((m) => m.phone.trim()));
  const seenCsvPhones = new Map<string, number>();
  const planByName = new Map(
    plans.map((p) => [p.name.trim().toLowerCase(), p])
  );

  for (const row of rows) {
    if (row.phone) {
      const firstRow = seenCsvPhones.get(row.phone);
      if (firstRow !== undefined) {
        errors.push({
          row: row.rowNumber,
          field: "phone",
          message: `Duplicate phone "${row.phone}" (already used in row ${firstRow})`,
        });
      } else {
        seenCsvPhones.set(row.phone, row.rowNumber);
      }

      if (existingPhones.has(row.phone)) {
        errors.push({
          row: row.rowNumber,
          field: "phone",
          message: `Member with phone "${row.phone}" already exists in your gym`,
        });
      }
    }

    if (row.planName && !planByName.has(row.planName.toLowerCase())) {
      errors.push({
        row: row.rowNumber,
        field: "planName",
        message: `Plan "${row.planName}" not found in your gym plans`,
      });
    }
  }

  if (errors.length > 0) {
    errors.sort((a, b) => a.row - b.row);
    throw new AppError(
      `CSV validation failed with ${errors.length} error${errors.length === 1 ? "" : "s"}. 0 members were imported.`,
      400,
      true,
      errors
    );
  }

  const now = new Date();
  const createdMembers = [];
  const createdIds: string[] = [];

  try {
    for (const row of rows) {
      const plan = row.planName
        ? planByName.get(row.planName.toLowerCase())
        : undefined;
      const startDate = plan ? now : null;
      const expiryDate = plan ? addDays(now, plan.durationDays) : null;
      const nextDueDate = plan ? addDays(now, plan.durationDays) : null;
      const totalFeeInr =
        row.totalFeeInr !== undefined
          ? row.totalFeeInr
          : plan
            ? plan.priceInr
            : 0;

      const created = await db.orm.public.Member.create({
        tenantId,
        planId: plan?.id ?? null,
        fullName: row.fullName,
        phone: row.phone,
        email: row.email || null,
        qrCode: generateQrCode(),
        status: "ACTIVE",
        totalFeeInr,
        paidAmountInr: 0,
        paymentStatus: totalFeeInr > 0 ? "UNPAID" : "PAID",
        startDate,
        expiryDate,
        nextDueDate,
        notes: row.notes || null,
      });

      createdIds.push(created.id);
      createdMembers.push(created);
    }
  } catch (err) {
    for (const id of createdIds) {
      await db.orm.public.Member.where({ id, tenantId })
        .delete()
        .catch(() => {});
    }
    throw err;
  }

  invalidateInstallmentsSync(tenantId);
  return {
    importedCount: createdMembers.length,
    members: createdMembers,
  };
}
