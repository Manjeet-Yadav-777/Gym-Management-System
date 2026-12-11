import "dotenv/config";
import bcrypt from "bcryptjs";
import { db } from "../prisma/db.js";

const SUPER_ADMIN_EMAIL = "superadmin@gymms.in";
const SUPER_ADMIN_PASS = "Admin@123456";

async function main() {
  let tenant = await db.orm.public.Tenant.where({
    slug: "gymms-platform",
  }).first();

  if (!tenant) {
    tenant = await db.orm.public.Tenant.create({
      name: "DumbleBee",
      slug: "gymms-platform",
      planTier: "ENTERPRISE",
    });
  }

  const existing = await db.orm.public.User.where({
    email: SUPER_ADMIN_EMAIL,
  }).first();

  if (existing) {
    if (existing.role !== "SUPER_ADMIN") {
      await db.orm.public.User.where({ id: existing.id }).update({
        role: "SUPER_ADMIN",
      });
    }
    console.log(
      `Super Admin ready: ${SUPER_ADMIN_EMAIL} / ${SUPER_ADMIN_PASS}`,
    );
    process.exit(0);
  }

  const passwordHash = await bcrypt.hash(SUPER_ADMIN_PASS, 10);
  await db.orm.public.User.create({
    tenantId: tenant.id,
    name: "Platform Super Admin",
    email: SUPER_ADMIN_EMAIL,
    passwordHash,
    role: "SUPER_ADMIN",
    salaryInr: 0,
  });

  console.log(
    `Super Admin created: ${SUPER_ADMIN_EMAIL} / ${SUPER_ADMIN_PASS}`,
  );
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
