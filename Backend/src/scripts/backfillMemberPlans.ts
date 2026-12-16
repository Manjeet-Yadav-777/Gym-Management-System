import "dotenv/config";
import { db } from "../prisma/db.js";
import { computePaymentStatus } from "../modules/members/members.service.js";

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

async function main() {
  const [plans, members] = await Promise.all([
    db.orm.public.Plan.all(),
    db.orm.public.Member.all(),
  ]);

  const plansByTenant = new Map<string, typeof plans>();
  for (const plan of plans) {
    const list = plansByTenant.get(plan.tenantId) ?? [];
    list.push(plan);
    plansByTenant.set(plan.tenantId, list);
  }

  const membersWithoutPlan = members.filter((m) => !m.planId);
  console.log(`Found ${membersWithoutPlan.length} member(s) without a plan.`);

  let updatedCount = 0;
  let skippedCount = 0;

  for (const member of membersWithoutPlan) {
    const tenantPlans = plansByTenant.get(member.tenantId) ?? [];
    const monthlyPlan =
      tenantPlans.find((p) => p.name.trim().toLowerCase() === "monthly") ??
      tenantPlans.find((p) => p.name.toLowerCase().includes("monthly")) ??
      tenantPlans.find((p) => p.durationDays === 30);

    if (!monthlyPlan) {
      console.warn(
        `Skipping member "${member.fullName}" (${member.id}): no Monthly plan found for tenant ${member.tenantId}`
      );
      skippedCount++;
      continue;
    }

    const startDate = member.startDate
      ? new Date(member.startDate)
      : new Date(member.createdAt);
    const expiryDate = member.expiryDate
      ? new Date(member.expiryDate)
      : addDays(startDate, monthlyPlan.durationDays);
    const nextDueDate = member.nextDueDate
      ? new Date(member.nextDueDate)
      : addDays(startDate, monthlyPlan.durationDays);

    const totalFeeInr =
      member.totalFeeInr > 0 ? member.totalFeeInr : monthlyPlan.priceInr;
    const paymentStatus = computePaymentStatus(
      totalFeeInr,
      member.paidAmountInr
    );

    await db.orm.public.Member.where({
      id: member.id,
      tenantId: member.tenantId,
    }).update({
      planId: monthlyPlan.id,
      startDate,
      expiryDate,
      nextDueDate,
      totalFeeInr,
      paymentStatus,
    });

    console.log(
      `Updated "${member.fullName}" (${member.id}) -> plan "${monthlyPlan.name}" (${monthlyPlan.id})`
    );
    updatedCount++;
  }

  console.log(`Done. Updated: ${updatedCount}, Skipped: ${skippedCount}`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Backfill failed:", err);
    process.exit(1);
  });
