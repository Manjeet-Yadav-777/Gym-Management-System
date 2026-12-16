import bcrypt from "bcryptjs";
import { db } from "../../prisma/db.js";
import { AppError } from "../../utils/apiError.js";
import { paginate } from "../../utils/pagination.js";
import type { CreateUserInput, UpdateUserInput } from "./users.schema.js";

function sanitizeUser(user: {
  id: string;
  tenantId: string;
  name: string;
  email: string;
  role: string;
  salaryInr: number;
  isActive: boolean;
  createdAt: Date;
}) {
  return {
    id: user.id,
    tenantId: user.tenantId,
    name: user.name,
    email: user.email,
    role: user.role,
    salaryInr: user.salaryInr,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
}

export async function listStaffUsers(
  tenantId: string,
  filters?: {
    page?: number;
    limit?: number;
    search?: string;
    activeOnly?: boolean;
  }
) {
  const users = await db.orm.public.User.where({ tenantId }).all();
  const filtered = users
    .filter((u) => {
      if (
        filters?.activeOnly &&
        (!u.isActive || u.role === "OWNER" || u.salaryInr <= 0)
      ) {
        return false;
      }
      if (filters?.search) {
        const q = filters.search.toLowerCase();
        if (
          !u.name.toLowerCase().includes(q) &&
          !u.email.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    })
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
    .map(sanitizeUser);

  return paginate(filtered, filters?.page ?? 1, filters?.limit ?? 10);
}

export async function createStaffUser(
  tenantId: string,
  input: CreateUserInput
) {
  const existing = await db.orm.public.User.where({
    email: input.email.toLowerCase(),
  }).first();

  if (existing) {
    throw new AppError("An account with this email already exists", 409);
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const user = await db.orm.public.User.create({
    tenantId,
    name: input.name.trim(),
    email: input.email.toLowerCase(),
    passwordHash,
    role: input.role,
    salaryInr: input.salaryInr ?? 0,
  });

  return sanitizeUser(user);
}

export async function updateStaffUser(
  tenantId: string,
  userId: string,
  currentUserId: string,
  input: UpdateUserInput
) {
  if (userId === currentUserId) {
    throw new AppError("You cannot modify your own owner account", 400);
  }

  const existing = await db.orm.public.User.where({
    id: userId,
    tenantId,
  }).first();

  if (!existing) {
    throw new AppError("Staff user not found", 404);
  }

  if (existing.role === "OWNER") {
    throw new AppError("Cannot modify owner account", 403);
  }

  const updated = await db.orm.public.User.where({
    id: userId,
    tenantId,
  }).update({
    ...(input.role !== undefined ? { role: input.role } : {}),
    ...(input.salaryInr !== undefined ? { salaryInr: input.salaryInr } : {}),
    ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
  });

  if (!updated) {
    throw new AppError("Staff user not found", 404);
  }

  return sanitizeUser(updated);
}
