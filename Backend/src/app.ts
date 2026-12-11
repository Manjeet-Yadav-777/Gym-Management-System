import cors from "cors"
import express from "express"
import helmet from "helmet"
import { env } from "./config/env.js"
import { errorMiddleware } from "./middlewares/error.middleware.js"
import authRoutes from "./modules/auth/auth.routes.js"
import memberRoutes from "./modules/members/members.routes.js"
import paymentRoutes from "./modules/payments/payments.routes.js"
import planRoutes from "./modules/plans/plans.routes.js"

const app = express()

const allowedOrigins = env.CORS_ORIGIN.split(",").map((o) =>
  o.trim().replace(/\/$/, "")
)

app.use(helmet())
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true)
      const normalized = origin.replace(/\/$/, "")
      if (
        allowedOrigins.includes(normalized) ||
        (env.NODE_ENV === "development" &&
          /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(normalized))
      ) {
        return callback(null, true)
      }
      callback(new Error(`CORS blocked for origin: ${origin}`))
    },
    credentials: true,
  })
)
app.use(express.json())

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "gymms-api" })
})

app.use("/api/v1/auth", authRoutes)
app.use("/api/v1/plans", planRoutes)
app.use("/api/v1/members", memberRoutes)
app.use("/api/v1/payments", paymentRoutes)

app.use(errorMiddleware)

export default app
