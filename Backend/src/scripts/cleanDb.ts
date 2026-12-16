import "dotenv/config";
import { db } from "../prisma/db.js";

async function deleteAllRows<T extends { id: string }>(collection: {
  all: () => PromiseLike<T[]>;
  where: (filter: { id: string }) => { delete: () => PromiseLike<unknown> };
}) {
  const rows = await collection.all();
  for (const row of rows) {
    await collection.where({ id: row.id }).delete();
  }
}

async function main() {
  console.log(
    "Cleaning database (preserving SUPER_ADMIN and gymms-platform)..."
  );

  await deleteAllRows(db.orm.public.AutomationLog);
  await deleteAllRows(db.orm.public.WhatsappTemplate);
  await deleteAllRows(db.orm.public.WhatsappConfig);
  await deleteAllRows(db.orm.public.Attendance);
  await deleteAllRows(db.orm.public.Payment);
  await deleteAllRows(db.orm.public.Expense);
  await deleteAllRows(db.orm.public.Member);
  await deleteAllRows(db.orm.public.Plan);
  await deleteAllRows(db.orm.public.SaasPayment);

  const users = await db.orm.public.User.all();
  for (const u of users) {
    if (u.role !== "SUPER_ADMIN") {
      await db.orm.public.User.where({ id: u.id }).delete();
    }
  }

  const tenants = await db.orm.public.Tenant.all();
  for (const t of tenants) {
    if (t.slug !== "gymms-platform") {
      await db.orm.public.Tenant.where({ id: t.id }).delete();
    }
  }

  await deleteAllRows(db.orm.public.SaasPlan);

  const remainingUsers = await db.orm.public.User.all();
  const remainingTenants = await db.orm.public.Tenant.all();

  console.log(
    `DB cleaned! Remaining tenants: ${remainingTenants.length}, remaining users: ${remainingUsers.length} (${remainingUsers.map((u) => `${u.email} [${u.role}]`).join(", ")})`
  );
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("DB clean failed:", err);
    process.exit(1);
  });
