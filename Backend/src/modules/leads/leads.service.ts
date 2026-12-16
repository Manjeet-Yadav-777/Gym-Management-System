import { db } from "../../prisma/db.js";
import { AppError } from "../../utils/apiError.js";
import { paginate } from "../../utils/pagination.js";
import { createMember } from "../members/members.service.js";
import type {
  ConvertLeadInput,
  CreateLeadInput,
  UpdateLeadInput,
} from "./leads.schema.js";

export async function listLeads(
  tenantId: string,
  filters?: {
    search?: string;
    status?: string;
    source?: string;
    page?: number;
    limit?: number;
  }
) {
  const leads = await db.orm.public.Lead.where({ tenantId }).all();

  let newCount = 0;
  let contactedCount = 0;
  let trialCount = 0;
  let convertedCount = 0;
  let lostCount = 0;

  for (const l of leads) {
    if (l.status === "NEW") newCount++;
    else if (l.status === "CONTACTED") contactedCount++;
    else if (l.status === "TRIAL") trialCount++;
    else if (l.status === "CONVERTED") convertedCount++;
    else if (l.status === "LOST") lostCount++;
  }

  const filtered = leads
    .filter((l) => {
      if (filters?.status && l.status !== filters.status) return false;
      if (filters?.source && l.source !== filters.source) return false;
      if (filters?.search) {
        const q = filters.search.toLowerCase();
        const matchesName = l.fullName.toLowerCase().includes(q);
        const matchesPhone = l.phone.includes(q);
        if (!matchesName && !matchesPhone) return false;
      }
      return true;
    })
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

  const paginated = paginate(
    filtered,
    filters?.page ?? 1,
    filters?.limit ?? 10
  );

  return {
    ...paginated,
    stats: {
      total: leads.length,
      newCount,
      contactedCount,
      trialCount,
      convertedCount,
      lostCount,
    },
  };
}

export async function getLeadById(tenantId: string, leadId: string) {
  const lead = await db.orm.public.Lead.where({ id: leadId, tenantId }).first();
  if (!lead) {
    throw new AppError("Lead not found", 404);
  }
  return lead;
}

export async function createLead(tenantId: string, input: CreateLeadInput) {
  return db.orm.public.Lead.create({
    tenantId,
    fullName: input.fullName.trim(),
    phone: input.phone.trim(),
    email: input.email?.trim() || null,
    source: input.source,
    status: input.status,
    interestedPlan: input.interestedPlan?.trim() || null,
    followUpDate: input.followUpDate ? new Date(input.followUpDate) : null,
    notes: input.notes?.trim() || null,
  });
}

export async function updateLead(
  tenantId: string,
  leadId: string,
  input: UpdateLeadInput
) {
  await getLeadById(tenantId, leadId);

  return db.orm.public.Lead.where({ id: leadId, tenantId }).update({
    ...(input.fullName !== undefined
      ? { fullName: input.fullName.trim() }
      : {}),
    ...(input.phone !== undefined ? { phone: input.phone.trim() } : {}),
    ...(input.email !== undefined ? { email: input.email.trim() || null } : {}),
    ...(input.source !== undefined ? { source: input.source } : {}),
    ...(input.status !== undefined ? { status: input.status } : {}),
    ...(input.interestedPlan !== undefined
      ? { interestedPlan: input.interestedPlan.trim() || null }
      : {}),
    ...(input.followUpDate !== undefined
      ? {
          followUpDate: input.followUpDate
            ? new Date(input.followUpDate)
            : null,
        }
      : {}),
    ...(input.notes !== undefined ? { notes: input.notes.trim() || null } : {}),
  });
}

export async function deleteLead(tenantId: string, leadId: string) {
  await getLeadById(tenantId, leadId);
  await db.orm.public.Lead.where({ id: leadId, tenantId }).delete();
  return { deleted: true };
}

export async function convertLeadToMember(
  tenantId: string,
  leadId: string,
  input: ConvertLeadInput
) {
  const lead = await getLeadById(tenantId, leadId);
  if (lead.status === "CONVERTED" && lead.convertedMemberId) {
    throw new AppError("This lead is already converted to a member", 400);
  }

  const member = await createMember(tenantId, {
    fullName: lead.fullName,
    phone: lead.phone,
    email: lead.email ?? "",
    planId: input.planId,
    totalFeeInr: input.totalFeeInr,
    notes: input.notes?.trim() || lead.notes || undefined,
  });

  const updatedLead = await db.orm.public.Lead.where({
    id: leadId,
    tenantId,
  }).update({
    status: "CONVERTED",
    convertedMemberId: member.id,
  });

  return { lead: updatedLead, member };
}
