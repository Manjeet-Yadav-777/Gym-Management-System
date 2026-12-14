import { db } from "../../prisma/db.js";
import { AppError } from "../../utils/apiError.js";
import { resolveTenantFeatures } from "../../utils/featureFlags.js";
import { paginate } from "../../utils/pagination.js";
import { triggerMemberEventAutomation } from "../automation/automation.service.js";
import {
  computePaymentStatus,
  syncMonthlyInstallments,
} from "../members/members.service.js";
import type {
  RecordPaymentInput,
  RenewMemberInput,
} from "./payments.schema.js";

function addDays(base: Date, days: number): Date {
  const next = new Date(base);
  next.setDate(next.getDate() + days);
  return next;
}

export async function renewMembership(
  tenantId: string,
  input: RenewMemberInput,
) {
  const [member, plan] = await Promise.all([
    db.orm.public.Member.where({ id: input.memberId, tenantId }).first(),
    db.orm.public.Plan.where({ id: input.planId, tenantId }).first(),
  ]);

  if (!member) throw new AppError("Member not found", 404);
  if (!plan) throw new AppError("Plan not found", 404);

  const now = new Date();
  const baseDate =
    member.expiryDate && new Date(member.expiryDate) > now
      ? new Date(member.expiryDate)
      : now;

  const newExpiry = addDays(baseDate, plan.durationDays);
  const newTotalFee = member.totalFeeInr + plan.priceInr;
  const amountInr = input.amountPaid ?? 0;

  if (amountInr > newTotalFee - member.paidAmountInr) {
    throw new AppError(
      `Amount cannot exceed pending due of ₹${newTotalFee - member.paidAmountInr}`,
      400,
    );
  }

  const newPaid = member.paidAmountInr + amountInr;
  const paymentStatus = computePaymentStatus(newTotalFee, newPaid);

  const updatedMember = await db.orm.public.Member.where({
    id: member.id,
    tenantId,
  }).update({
    planId: plan.id,
    status: "ACTIVE",
    startDate: member.startDate ?? now,
    expiryDate: newExpiry,
    totalFeeInr: newTotalFee,
    paidAmountInr: newPaid,
    paymentStatus,
  });

  let payment = null;
  if (amountInr > 0) {
    payment = await db.orm.public.Payment.create({
      tenantId,
      memberId: member.id,
      memberName: member.fullName,
      memberPhone: member.phone,
      planId: plan.id,
      planName: plan.name,
      amountInr,
      mode: input.paymentMode,
      notes: input.notes?.trim() || "Plan renewal",
    });

    if (updatedMember) {
      void triggerMemberEventAutomation({
        tenantId,
        ruleType: "PAYMENT_RECEIPT",
        member: updatedMember,
        amountPaid: amountInr,
        invoiceNo: `INV-${payment.id.slice(-6).toUpperCase()}`,
        planName: plan.name,
      });
    }
  }

  return { member: updatedMember, payment };
}

export async function recordPayment(
  tenantId: string,
  input: RecordPaymentInput,
) {
  await syncMonthlyInstallments(tenantId, true);

  const member = await db.orm.public.Member.where({
    id: input.memberId,
    tenantId,
  }).first();

  if (!member) throw new AppError("Member not found", 404);

  const remainingDue = member.totalFeeInr - member.paidAmountInr;
  if (remainingDue <= 0) {
    throw new AppError("No pending balance for this member", 400);
  }

  if (input.amountInr > remainingDue) {
    throw new AppError(
      `Amount cannot exceed remaining due of ₹${remainingDue}`,
      400,
    );
  }

  const newPaid = member.paidAmountInr + input.amountInr;
  const paymentStatus = computePaymentStatus(member.totalFeeInr, newPaid);

  await db.orm.public.Member.where({ id: member.id, tenantId }).update({
    paidAmountInr: newPaid,
    paymentStatus,
  });

  const memberPlan = member.planId
    ? await db.orm.public.Plan.where({ id: member.planId, tenantId }).first()
    : null;

  const createdPayment = await db.orm.public.Payment.create({
    tenantId,
    memberId: member.id,
    memberName: member.fullName,
    memberPhone: member.phone,
    planId: member.planId ?? null,
    planName: memberPlan?.name ?? null,
    amountInr: input.amountInr,
    mode: input.paymentMode,
    notes:
      input.notes?.trim() ||
      (paymentStatus === "PARTIAL" ? "Partial payment" : "Full payment"),
  });

  void triggerMemberEventAutomation({
    tenantId,
    ruleType: "PAYMENT_RECEIPT",
    member: { ...member, paidAmountInr: newPaid },
    amountPaid: input.amountInr,
    invoiceNo: `INV-${createdPayment.id.slice(-6).toUpperCase()}`,
    planName: memberPlan?.name ?? null,
    paymentMode: input.paymentMode,
    paymentNotes: createdPayment.notes,
  });

  return createdPayment;
}

export async function listPayments(tenantId: string, page = 1, limit = 10) {
  const [payments, members, plans, expenses, tenant] = await Promise.all([
    db.orm.public.Payment.where({ tenantId }).all(),
    db.orm.public.Member.where({ tenantId }).all(),
    db.orm.public.Plan.where({ tenantId }).all(),
    db.orm.public.Expense.where({ tenantId }).all(),
    db.orm.public.Tenant.where({ id: tenantId }).first(),
  ]);
  const features = resolveTenantFeatures(tenant?.features);

  const memberMap = new Map(members.map((m) => [m.id, m]));
  const planMap = new Map(plans.map((p) => [p.id, p]));

  const formatted = payments
    .sort((a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime())
    .map((p) => {
      const member = p.memberId ? memberMap.get(p.memberId) : undefined;
      const balanceDue = member
        ? Math.max(0, member.totalFeeInr - member.paidAmountInr)
        : 0;
      return {
        ...p,
        invoiceNo: `INV-${p.id.slice(-6).toUpperCase()}`,
        memberName: member?.fullName ?? p.memberName ?? "Deleted Member",
        memberPhone: member?.phone ?? p.memberPhone ?? "",
        totalFeeInr: member?.totalFeeInr ?? p.amountInr,
        totalPaidInr: member?.paidAmountInr ?? p.amountInr,
        balanceDue,
        planName: p.planId
          ? (planMap.get(p.planId)?.name ?? p.planName ?? "Custom")
          : (p.planName ?? "Custom"),
      };
    });

  return paginate(formatted, page, limit);
}

export async function getDashboardStats(tenantId: string) {
  await syncMonthlyInstallments(tenantId);

  const [payments, members, plans, expenses, tenant] = await Promise.all([
    db.orm.public.Payment.where({ tenantId }).all(),
    db.orm.public.Member.where({ tenantId }).all(),
    db.orm.public.Plan.where({ tenantId }).all(),
    db.orm.public.Expense.where({ tenantId }).all(),
    db.orm.public.Tenant.where({ id: tenantId }).first(),
  ]);
  const features = resolveTenantFeatures(tenant?.features);

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const in7Days = addDays(now, 7);

  let todayCollection = 0;
  let monthCollection = 0;
  const paymentSplit = { UPI: 0, CASH: 0, CARD: 0 };

  for (const p of payments) {
    const paidAt = new Date(p.paidAt);
    if (paidAt >= todayStart) {
      todayCollection += p.amountInr;
    }
    if (paidAt >= monthStart) {
      monthCollection += p.amountInr;
      if (p.mode === "UPI" || p.mode === "CASH" || p.mode === "CARD") {
        paymentSplit[p.mode] += p.amountInr;
      }
    }
  }

  let monthExpenses = 0;
  for (const e of expenses) {
    const isSalary = e.category === "SALARY";
    if (isSalary && !features.staffAndSalaries) continue;
    if (!isSalary && !features.expensesAndReports) continue;
    if (new Date(e.paidAt) >= monthStart) {
      monthExpenses += e.amountInr;
    }
  }

  const activeMembers = members.filter((m) => m.status === "ACTIVE").length;
  const expiredMembers = members.filter((m) => m.status === "EXPIRED").length;
  const pendingDues = members.reduce(
    (sum, m) => sum + Math.max(0, m.totalFeeInr - m.paidAmountInr),
    0,
  );
  const expiringSoon = members.filter((m) => {
    if (!m.expiryDate || m.status !== "ACTIVE") return false;
    const exp = new Date(m.expiryDate);
    return exp >= now && exp <= in7Days;
  });

  return {
    todayCollection,
    monthCollection,
    monthExpenses,
    netProfit: monthCollection - monthExpenses,
    pendingDues,
    paymentSplit,
    totalMembers: members.length,
    activeMembers,
    expiredMembers,
    expiringSoonCount: expiringSoon.length,
    activePlans: plans.filter((p) => p.isActive).length,
  };
}

export async function getProfitLossReport(tenantId: string) {
  const [payments, expenses, tenant] = await Promise.all([
    db.orm.public.Payment.where({ tenantId }).all(),
    db.orm.public.Expense.where({ tenantId }).all(),
    db.orm.public.Tenant.where({ id: tenantId }).first(),
  ]);
  const features = resolveTenantFeatures(tenant?.features);

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const revenueByMode = { UPI: 0, CASH: 0, CARD: 0 };
  const expenseByCategory = {
    SALARY: 0,
    RENT: 0,
    UTILITIES: 0,
    MAINTENANCE: 0,
    OTHER: 0,
  };

  let monthRevenue = 0;
  let totalRevenue = 0;
  for (const p of payments) {
    totalRevenue += p.amountInr;
    if (new Date(p.paidAt) >= monthStart) {
      monthRevenue += p.amountInr;
      if (p.mode === "UPI" || p.mode === "CASH" || p.mode === "CARD") {
        revenueByMode[p.mode] += p.amountInr;
      }
    }
  }

  let monthSalaries = 0;
  let monthOtherExpenses = 0;
  let totalSalaries = 0;
  let totalOtherExpenses = 0;

  for (const e of expenses) {
    const isSalary = e.category === "SALARY";
    if (isSalary && !features.staffAndSalaries) continue;
    if (isSalary) totalSalaries += e.amountInr;
    else totalOtherExpenses += e.amountInr;

    if (new Date(e.paidAt) >= monthStart) {
      if (isSalary) monthSalaries += e.amountInr;
      else monthOtherExpenses += e.amountInr;

      if (e.category in expenseByCategory) {
        expenseByCategory[e.category as keyof typeof expenseByCategory] +=
          e.amountInr;
      }
    }
  }

  const monthTotalExpenses = monthSalaries + monthOtherExpenses;
  const totalExpenses = totalSalaries + totalOtherExpenses;

  return {
    month: {
      revenue: monthRevenue,
      salaries: monthSalaries,
      otherExpenses: monthOtherExpenses,
      totalExpenses: monthTotalExpenses,
      netProfit: monthRevenue - monthTotalExpenses,
    },
    overall: {
      revenue: totalRevenue,
      salaries: totalSalaries,
      otherExpenses: totalOtherExpenses,
      totalExpenses,
      netProfit: totalRevenue - totalExpenses,
    },
    revenueByMode,
    expenseByCategory,
  };
}
