import type { NextFunction, Request, Response } from "express"
import { ZodError } from "zod"
import { env } from "../config/env.js"
import { AppError } from "../utils/apiError.js"

export function errorMiddleware(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  if (err instanceof ZodError) {
    const firstIssue = err.issues[0]?.message
    res.locals.errorMessage = firstIssue || "Validation failed"
    return res.status(400).json({
      success: false,
      message: firstIssue || "Validation failed",
      errors: err.flatten().fieldErrors,
    })
  }

  if (err instanceof AppError) {
    res.locals.errorMessage = err.message
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.errors !== undefined ? { errors: err.errors } : {}),
    })
  }

  console.error("Unhandled error:", err)
  const fallbackMsg =
    err instanceof Error ? err.message : "Internal server error"
  res.locals.errorMessage = fallbackMsg

  return res.status(500).json({
    success: false,
    message:
      env.NODE_ENV === "development"
        ? fallbackMsg
        : "Internal server error",
  })
}
