import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { db } from "../prisma/db.js";
import { AppError } from "../utils/apiError.js";

export type UserRole = "SUPER_ADMIN" | "OWNER" | "MANAGER" | "TRAINER";

export interface AuthPayload {
  userId: string;
  tenantId: string;
  role: UserRole;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthPayload;
      tenantId?: string;
    }
  }
}

export async function authMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction
) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    return next(new AppError("Authentication token missing", 401));
  }

  const token = authHeader.slice(7);

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as AuthPayload;
    const [user, tenant] = await Promise.all([
      db.orm.public.User.where({ id: decoded.userId }).first(),
      db.orm.public.Tenant.where({ id: decoded.tenantId }).first(),
    ]);

    if (!user || !user.isActive) {
      return next(new AppError("Account is disabled or no longer exists", 401));
    }
    if (!tenant || !tenant.isActive) {
      return next(new AppError("Gym workspace is suspended", 403));
    }

    req.user = decoded;
    req.tenantId = decoded.tenantId;
    next();
  } catch {
    next(new AppError("Invalid or expired token", 401));
  }
}
