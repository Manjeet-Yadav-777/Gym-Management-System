import cors from "cors"
import express from "express"
import helmet from "helmet"
import { env } from "./config/env.js"
import { errorMiddleware } from "./middlewares/error.middleware.js"
import authRoutes from "./modules/auth/auth.routes.js"

const app = express()

app.use(helmet())
app.use(
  cors({
    origin: env.CORS_ORIGIN,
    credentials: true,
  })
)
app.use(express.json())

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "gymms-api" })
})

app.use("/api/v1/auth", authRoutes)

app.use(errorMiddleware)

export default app
