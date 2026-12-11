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
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: err.flatten().fieldErrors,
    })
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
    })
  }

  console.error("Unhandled error:", err)

  return res.status(500).json({
    success: false,
    message:
      env.NODE_ENV === "development" && err instanceof Error
        ? err.message
        : "Internal server error",
  })
}
