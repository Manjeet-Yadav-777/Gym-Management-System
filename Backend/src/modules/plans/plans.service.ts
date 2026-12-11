import { db } from "../../prisma/db.js"
import { AppError } from "../../utils/apiError.js"
import type { CreatePlanInput, UpdatePlanInput } from "./plans.schema.js"

export async function listPlans(tenantId: string) {
  return db.orm.public.Plan.where({ tenantId }).all()
}

export async function createPlan(tenantId: string, input: CreatePlanInput) {
  return db.orm.public.Plan.create({
    tenantId,
    name: input.name.trim(),
    durationDays: input.durationDays,
    priceInr: input.priceInr,
    description: input.description?.trim() || null,
  })
}

export async function updatePlan(
  tenantId: string,
  planId: string,
  input: UpdatePlanInput
) {
  const existing = await db.orm.public.Plan.where({
    id: planId,
    tenantId,
  }).first()

  if (!existing) {
    throw new AppError("Plan not found", 404)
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
  })
}

export async function deletePlan(tenantId: string, planId: string) {
  const existing = await db.orm.public.Plan.where({
    id: planId,
    tenantId,
  }).first()

  if (!existing) {
    throw new AppError("Plan not found", 404)
  }

  await db.orm.public.Member.where({ planId, tenantId }).updateAll({
    planId: null,
  })
  await db.orm.public.Payment.where({ planId, tenantId }).updateAll({
    planId: null,
  })
  await db.orm.public.Plan.where({ id: planId, tenantId }).delete()
  return { deleted: true }
}
