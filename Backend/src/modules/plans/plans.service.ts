import { db } from "../../prisma/db.js";
import { AppError } from "../../utils/apiError.js";
import type { CreatePlanInput, UpdatePlanInput } from "./plans.schema.js";

export async function listPlans(tenantId: string) {
  const [plans, members] = await Promise.all([
    db.orm.public.Plan.where({ tenantId }).all(),
    db.orm.public.Member.where({ tenantId }).all(),
  ]);

  const counts = new Map<string, number>();
  for (const m of members) {
    if (m.planId) {
      counts.set(m.planId, (counts.get(m.planId) ?? 0) + 1);
    }
  }

  return plans.map((p) => ({
    ...p,
    memberCount: counts.get(p.id) ?? 0,
  }));
}

export async function createPlan(tenantId: string, input: CreatePlanInput) {
  return db.orm.public.Plan.create({
    tenantId,
    name: input.name.trim(),
    durationDays: input.durationDays,
    priceInr: input.priceInr,
    description: input.description?.trim() || null,
  });
}

export async function updatePlan(
  tenantId: string,
  planId: string,
  input: UpdatePlanInput
) {
  const existing = await db.orm.public.Plan.where({
    id: planId,
    tenantId,
  }).first();

  if (!existing) {
    throw new AppError("Plan not found", 404);
  }

  return db.orm.public.Plan.where({ id: planId, tenantId }).update({
    ...(input.name !== undefined ? { name: input.name.trim() } : {}),
    ...(input.durationDays !== undefined
      ? { durationDays: input.durationDays }
      : {}),
    ...(input.priceInr !== undefined ? { priceInr: input.priceInr } : {}),
    ...(input.description !== undefined
      ? { description: input.description.trim() || null }
      : {}),
    ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
  });
}

export async function deletePlan(tenantId: string, planId: string) {
  const existing = await db.orm.public.Plan.where({
    id: planId,
    tenantId,
  }).first();

  if (!existing) {
    throw new AppError("Plan not found", 404);
  }

  const assignedMembers = await db.orm.public.Member.where({
    planId,
    tenantId,
  }).all();

  if (assignedMembers.length > 0) {
    throw new AppError(
      `Cannot delete "${existing.name}" — ${assignedMembers.length} member${assignedMembers.length > 1 ? "s are" : " is"} currently using this plan. Please change their plan first.`,
      400
    );
  }

  await db.orm.public.Payment.where({ planId, tenantId }).updateAll({
    planId: null,
    planName: existing.name,
  });
  await db.orm.public.Plan.where({ id: planId, tenantId }).delete();
  return { deleted: true };
}
