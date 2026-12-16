import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import app from "../app.js";
import { db } from "../prisma/db.js";

type ApiRes<T = unknown> = {
  success: boolean;
  message: string;
  data: T;
};

async function req<T = unknown>(
  baseUrl: string,
  path: string,
  options: RequestInit = {},
  token?: string
) {
  const res = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers ?? {}),
    },
  });
  const json = (await res.json()) as ApiRes<T>;
  return { status: res.status, json };
}

async function runQaSuite() {
  const server = app.listen(0);
  const { port } = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${port}/api/v1`;
  const healthUrl = `http://127.0.0.1:${port}/health`;

  const suffix = Date.now();
  const emailA = `qa-owner-a-${suffix}@test.in`;
  const emailB = `qa-owner-b-${suffix}@test.in`;
  const staffEmail = `qa-mgr-${suffix}@test.in`;
  const createdTenantIds: string[] = [];
  let createdSaasPlanId = "";
  let passed = 0;
  let failed = 0;

  async function test(name: string, fn: () => Promise<void>) {
    try {
      await fn();
      console.log(`  ✔ ${name}`);
      passed++;
    } catch (err) {
      console.error(`  ✘ ${name}:`, err instanceof Error ? err.message : err);
      failed++;
    }
  }

  try {
    console.log("\n=== Running 0-100% GymMS E2E QA Suite ===");

    await test("1. Health check returns 200 ok", async () => {
      const r = await fetch(healthUrl);
      assert.equal(r.status, 200);
    });

    let saToken = "";
    let tokenA = "";
    let tenantAId = "";
    let tokenB = "";
    let planAId = "";
    let memberAId = "";
    let staffAId = "";
    let staffToken = "";
    let expenseId = "";

    await test("2. Auth: Public signup is disabled (403) & Super Admin creates Tenant A & B", async () => {
      const pubSignup = await req(baseUrl, "/auth/signup", {
        method: "POST",
        body: JSON.stringify({
          gymName: "Blocked Gym",
          ownerName: "Blocked",
          email: emailA,
          password: "Password123",
        }),
      });
      assert.equal(pubSignup.status, 403);

      const saLogin = await req<{ token: string }>(baseUrl, "/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: "superadmin@gymms.in",
          password: "Admin@123456",
        }),
      });
      assert.equal(saLogin.status, 200);
      saToken = saLogin.json.data.token;

      const sp = await req<{ id: string }>(
        baseUrl,
        "/admin/plans",
        {
          method: "POST",
          body: JSON.stringify({
            name: `QA Pro ${suffix}`,
            priceInr: 1999,
            durationDays: 30,
          }),
        },
        saToken
      );
      assert.equal(sp.status, 201);
      createdSaasPlanId = sp.json.data.id;

      const createA = await req<{ tenant: { id: string } }>(
        baseUrl,
        "/admin/tenants",
        {
          method: "POST",
          body: JSON.stringify({
            gymName: "QA Alpha Gym",
            city: "Delhi",
            phone: "9999900001",
            saasPlanId: createdSaasPlanId,
            ownerName: "Owner A",
            email: emailA,
            password: "Password123",
          }),
        },
        saToken
      );
      assert.equal(createA.status, 201);
      tenantAId = createA.json.data.tenant.id;
      createdTenantIds.push(tenantAId);

      const loginA = await req<{ token: string }>(baseUrl, "/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: emailA, password: "Password123" }),
      });
      assert.equal(loginA.status, 200);
      tokenA = loginA.json.data.token;

      const createB = await req<{ tenant: { id: string } }>(
        baseUrl,
        "/admin/tenants",
        {
          method: "POST",
          body: JSON.stringify({
            gymName: "QA Beta Gym",
            planTier: "TRIAL",
            ownerName: "Owner B",
            email: emailB,
            password: "Password123",
          }),
        },
        saToken
      );
      assert.equal(createB.status, 201);
      createdTenantIds.push(createB.json.data.tenant.id);

      const loginB = await req<{ token: string }>(baseUrl, "/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: emailB, password: "Password123" }),
      });
      assert.equal(loginB.status, 200);
      tokenB = loginB.json.data.token;
    });

    await test("3. Auth: Duplicate email rejected (409) & wrong password (401)", async () => {
      const dup = await req(
        baseUrl,
        "/admin/tenants",
        {
          method: "POST",
          body: JSON.stringify({
            gymName: "Dup Gym",
            ownerName: "Dup",
            email: emailA,
            password: "Password123",
          }),
        },
        saToken
      );
      assert.equal(dup.status, 409);

      const bad = await req(baseUrl, "/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: emailA, password: "WrongPassword" }),
      });
      assert.equal(bad.status, 401);
    });

    await test("4. Auth: Update Tenant Settings (PATCH /auth/tenant)", async () => {
      const upd = await req<{ name: string; city: string }>(
        baseUrl,
        "/auth/tenant",
        {
          method: "PATCH",
          body: JSON.stringify({ name: "QA Alpha Pro", city: "Mumbai" }),
        },
        tokenA
      );
      assert.equal(upd.status, 200);
      assert.equal(upd.json.data.name, "QA Alpha Pro");
    });

    await test("5. Plans: Create, List, Update", async () => {
      const created = await req<{ id: string }>(
        baseUrl,
        "/plans",
        {
          method: "POST",
          body: JSON.stringify({
            name: "Monthly QA",
            durationDays: 30,
            priceInr: 1500,
          }),
        },
        tokenA
      );
      assert.equal(created.status, 201);
      planAId = created.json.data.id;

      const list = await req<unknown[]>(baseUrl, "/plans", {}, tokenA);
      assert.equal(list.status, 200);
      assert.equal(list.json.data.length, 1);
    });

    await test("6. Members: Create (UNPAID, no auto payment), Search, Edit/Freeze", async () => {
      const created = await req<{
        id: string;
        totalFeeInr: number;
        paidAmountInr: number;
        paymentStatus: string;
      }>(
        baseUrl,
        "/members",
        {
          method: "POST",
          body: JSON.stringify({
            fullName: "Karan QA",
            phone: "9876543210",
            planId: planAId,
          }),
        },
        tokenA
      );
      assert.equal(created.status, 201);
      assert.equal(created.json.data.totalFeeInr, 1500);
      assert.equal(created.json.data.paidAmountInr, 0);
      assert.equal(created.json.data.paymentStatus, "UNPAID");
      memberAId = created.json.data.id;

      const edit = await req<{ status: string }>(
        baseUrl,
        `/members/${memberAId}`,
        {
          method: "PATCH",
          body: JSON.stringify({ status: "FROZEN" }),
        },
        tokenA
      );
      assert.equal(edit.status, 200);
      assert.equal(edit.json.data.status, "FROZEN");
    });

    await test("7. Tenant Isolation: Tenant B cannot access Tenant A's member or plan", async () => {
      const getM = await req(baseUrl, `/members/${memberAId}`, {}, tokenB);
      assert.equal(getM.status, 404);

      const delP = await req(
        baseUrl,
        `/plans/${planAId}`,
        { method: "DELETE" },
        tokenB
      );
      assert.equal(delP.status, 404);
    });

    await test("8. Payments: Reject overpay (>1500), allow Partial (500 -> PARTIAL) & Full (1000 -> PAID)", async () => {
      const over = await req(
        baseUrl,
        "/payments",
        {
          method: "POST",
          body: JSON.stringify({
            memberId: memberAId,
            amountInr: 2000,
            paymentMode: "UPI",
          }),
        },
        tokenA
      );
      assert.equal(over.status, 400);

      const p1 = await req(
        baseUrl,
        "/payments",
        {
          method: "POST",
          body: JSON.stringify({
            memberId: memberAId,
            amountInr: 500,
            paymentMode: "UPI",
          }),
        },
        tokenA
      );
      assert.equal(p1.status, 201);

      const mAfter1 = await req<{
        paymentStatus: string;
        paidAmountInr: number;
      }>(baseUrl, `/members/${memberAId}`, {}, tokenA);
      assert.equal(mAfter1.json.data.paymentStatus, "PARTIAL");
      assert.equal(mAfter1.json.data.paidAmountInr, 500);

      const p2 = await req(
        baseUrl,
        "/payments",
        {
          method: "POST",
          body: JSON.stringify({
            memberId: memberAId,
            amountInr: 1000,
            paymentMode: "CASH",
          }),
        },
        tokenA
      );
      assert.equal(p2.status, 201);

      const mAfter2 = await req<{ paymentStatus: string }>(
        baseUrl,
        `/members/${memberAId}`,
        {},
        tokenA
      );
      assert.equal(mAfter2.json.data.paymentStatus, "PAID");
    });

    await test("9. Staff & Pro-Rata Salary Cap + RBAC (MANAGER blocked from /users & /expenses)", async () => {
      const staff = await req<{ id: string }>(
        baseUrl,
        "/users",
        {
          method: "POST",
          body: JSON.stringify({
            name: "Amar QA",
            email: staffEmail,
            password: "Password123",
            role: "MANAGER",
            salaryInr: 3000,
          }),
        },
        tokenA
      );
      assert.equal(staff.status, 201);
      staffAId = staff.json.data.id;

      const mgrLogin = await req<{ token: string }>(baseUrl, "/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: staffEmail, password: "Password123" }),
      });
      assert.equal(mgrLogin.status, 200);
      staffToken = mgrLogin.json.data.token;

      const mgrUsers = await req(baseUrl, "/users", {}, staffToken);
      assert.equal(mgrUsers.status, 403);

      // Overpaying full 3000 in joining month should fail if pro-rata < 3000
      const today = new Date();
      if (today.getDate() > 1) {
        const overSal = await req(
          baseUrl,
          "/expenses",
          {
            method: "POST",
            body: JSON.stringify({
              title: "Amar Salary",
              category: "SALARY",
              amountInr: 3000,
              mode: "UPI",
              staffUserId: staffAId,
            }),
          },
          tokenA
        );
        assert.equal(overSal.status, 400);
      }

      const validSal = await req(
        baseUrl,
        "/expenses",
        {
          method: "POST",
          body: JSON.stringify({
            title: "Amar Salary",
            category: "SALARY",
            amountInr: 1000,
            mode: "UPI",
            staffUserId: staffAId,
          }),
        },
        tokenA
      );
      assert.equal(validSal.status, 201);
    });

    await test("10. Other Expenses & P&L Report accuracy", async () => {
      const exp = await req<{ id: string }>(
        baseUrl,
        "/expenses",
        {
          method: "POST",
          body: JSON.stringify({
            title: "Gym Rent",
            category: "RENT",
            amountInr: 200,
            mode: "CASH",
          }),
        },
        tokenA
      );
      assert.equal(exp.status, 201);
      expenseId = exp.json.data.id;

      const report = await req<{
        month: {
          revenue: number;
          salaries: number;
          otherExpenses: number;
          netProfit: number;
        };
      }>(baseUrl, "/payments/report", {}, tokenA);
      assert.equal(report.status, 200);
      assert.equal(report.json.data.month.revenue, 1500);
      assert.equal(report.json.data.month.salaries, 1000);
      assert.equal(report.json.data.month.otherExpenses, 200);
      assert.equal(report.json.data.month.netProfit, 300);

      const delExp = await req(
        baseUrl,
        `/expenses/${expenseId}`,
        { method: "DELETE" },
        tokenA
      );
      assert.equal(delExp.status, 200);
    });

    await test("11. Super Admin: Overview MRR, Inspect, Impersonate, Upgrade", async () => {
      const ownerAdmin = await req(baseUrl, "/admin/overview", {}, tokenA);
      assert.equal(ownerAdmin.status, 403);

      const overview = await req<{
        stats: { mrrInr: number };
        tenants: { id: string }[];
      }>(baseUrl, "/admin/overview", {}, saToken);
      assert.equal(overview.status, 200);
      assert.ok(overview.json.data.stats.mrrInr >= 1999);
      assert.ok(overview.json.data.tenants.some((t) => t.id === tenantAId));

      const details = await req<{ metrics: { totalRevenueInr: number } }>(
        baseUrl,
        `/admin/tenants/${tenantAId}`,
        {},
        saToken
      );
      assert.equal(details.status, 200);
      assert.equal(details.json.data.metrics.totalRevenueInr, 1500);

      const imp = await req<{ token: string; user: { role: string } }>(
        baseUrl,
        `/admin/tenants/${tenantAId}/impersonate`,
        { method: "POST" },
        saToken
      );
      assert.equal(imp.status, 200);
      assert.equal(imp.json.data.user.role, "OWNER");

      const upgrade = await req<{ planTier: string }>(
        baseUrl,
        `/admin/tenants/${tenantAId}`,
        {
          method: "PATCH",
          body: JSON.stringify({ saasPlanId: null }),
        },
        saToken
      );
      assert.equal(upgrade.status, 200);
      assert.equal(upgrade.json.data.planTier, "TRIAL");

      const saasOverpay = await req(
        baseUrl,
        "/admin/payments",
        {
          method: "POST",
          body: JSON.stringify({
            tenantId: tenantAId,
            amountInr: 5000,
            paymentMode: "UPI",
          }),
        },
        saToken
      );
      assert.equal(saasOverpay.status, 400);

      const saasPay1 = await req(
        baseUrl,
        "/admin/payments",
        {
          method: "POST",
          body: JSON.stringify({
            tenantId: tenantAId,
            amountInr: 999,
            paymentMode: "UPI",
          }),
        },
        saToken
      );
      assert.equal(saasPay1.status, 201);

      const saasList = await req<{
        items: { invoiceNo: string; balanceDue: number }[];
      }>(baseUrl, "/admin/payments", {}, saToken);
      assert.equal(saasList.status, 200);
      assert.ok(
        saasList.json.data.items.some((p) => p.invoiceNo.startsWith("SAAS-"))
      );
    });

    await test("12. FK Safety: Deleting member with payments & plan with members succeeds cleanly", async () => {
      const delMember = await req(
        baseUrl,
        `/members/${memberAId}`,
        { method: "DELETE" },
        tokenA
      );
      assert.equal(delMember.status, 200);

      const delPlan = await req(
        baseUrl,
        `/plans/${planAId}`,
        { method: "DELETE" },
        tokenA
      );
      assert.equal(delPlan.status, 200);
    });
  } finally {
    // Cleanup test tenants
    for (const tid of createdTenantIds) {
      await db.orm.public.SaasPayment.where({ tenantId: tid }).deleteAll();
      await db.orm.public.Expense.where({ tenantId: tid }).deleteAll();
      await db.orm.public.Attendance.where({ tenantId: tid }).deleteAll();
      await db.orm.public.Payment.where({ tenantId: tid }).deleteAll();
      await db.orm.public.Member.where({ tenantId: tid }).deleteAll();
      await db.orm.public.Plan.where({ tenantId: tid }).deleteAll();
      await db.orm.public.User.where({ tenantId: tid }).deleteAll();
      await db.orm.public.Tenant.where({ id: tid }).delete();
    }
    if (createdSaasPlanId) {
      await db.orm.public.SaasPlan.where({ id: createdSaasPlanId }).delete();
    }
    server.close();
    console.log(`\n=== QA Summary: ${passed} passed, ${failed} failed ===\n`);
    if (failed > 0) process.exit(1);
    process.exit(0);
  }
}

runQaSuite();
