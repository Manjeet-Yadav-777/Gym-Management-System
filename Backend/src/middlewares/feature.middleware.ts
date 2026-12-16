import type { NextFunction, Request, Response } from "express";
import { db } from "../prisma/db.js";
import { AppError } from "../utils/apiError.js";
import {
  resolveTenantFeatures,
  type FeatureKey,
} from "../utils/featureFlags.js";

export function requireFeature(feature: FeatureKey) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    if (!req.tenantId) {
      return next(new AppError("Unauthorized", 401));
    }

    const tenant = await db.orm.public.Tenant.where({
      id: req.tenantId,
    }).first();

    if (!tenant) {
      return next(new AppError("Gym workspace not found", 404));
    }

    const features = resolveTenantFeatures(tenant.features);
    if (!features[feature]) {
      return next(
        new AppError(
          "This feature is not enabled for your current DumbleBee plan",
          403
        )
      );
    }

    next();
  };
}
