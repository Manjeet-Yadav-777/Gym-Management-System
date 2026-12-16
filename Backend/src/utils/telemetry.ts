import type { NextFunction, Request, Response } from "express";

export interface ApiRequestLog {
  method: string;
  path: string;
  statusCode: number;
  durationMs: number;
  timestamp: string;
}

export interface ApiErrorLog extends ApiRequestLog {
  message: string;
}

const MAX_REQUESTS = 500;
const MAX_ERRORS = 100;
const SLOW_THRESHOLD_MS = 400;

const startedAt = Date.now();
const requestLogs: ApiRequestLog[] = [];
const errorLogs: ApiErrorLog[] = [];
let totalRequestsAllTime = 0;
let totalErrorsAllTime = 0;

function normalizePath(req: Request): string {
  const raw = req.originalUrl.split("?")[0] || req.path;
  return raw.replace(/\/[a-z0-9]{16,}/gi, "/:id");
}

export function telemetryMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
) {
  if (req.path === "/health") {
    return next();
  }

  const start = performance.now();

  res.on("finish", () => {
    const durationMs = Math.round(performance.now() - start);
    const path = normalizePath(req);
    const entry: ApiRequestLog = {
      method: req.method,
      path,
      statusCode: res.statusCode,
      durationMs,
      timestamp: new Date().toISOString(),
    };

    totalRequestsAllTime++;
    requestLogs.push(entry);
    if (requestLogs.length > MAX_REQUESTS) {
      requestLogs.shift();
    }

    if (res.statusCode >= 400) {
      totalErrorsAllTime++;
      const message =
        typeof res.locals.errorMessage === "string"
          ? res.locals.errorMessage
          : res.statusMessage || `HTTP ${res.statusCode}`;
      errorLogs.unshift({ ...entry, message });
      if (errorLogs.length > MAX_ERRORS) {
        errorLogs.pop();
      }
    }
  });

  next();
}

export function getTelemetrySnapshot() {
  const durations = requestLogs.map((r) => r.durationMs).sort((a, b) => a - b);
  const count = durations.length;
  const avgLatencyMs =
    count > 0
      ? Math.round(durations.reduce((sum, d) => sum + d, 0) / count)
      : 0;
  const p95Index =
    count > 0 ? Math.min(count - 1, Math.floor(count * 0.95)) : 0;
  const p95LatencyMs = count > 0 ? durations[p95Index] : 0;
  const errorRatePct =
    totalRequestsAllTime > 0
      ? Number(((totalErrorsAllTime / totalRequestsAllTime) * 100).toFixed(2))
      : 0;

  const byEndpoint = new Map<
    string,
    {
      method: string;
      path: string;
      hits: number;
      errors: number;
      totalMs: number;
      maxMs: number;
    }
  >();

  for (const log of requestLogs) {
    const key = `${log.method} ${log.path}`;
    const existing = byEndpoint.get(key);
    if (!existing) {
      byEndpoint.set(key, {
        method: log.method,
        path: log.path,
        hits: 1,
        errors: log.statusCode >= 400 ? 1 : 0,
        totalMs: log.durationMs,
        maxMs: log.durationMs,
      });
    } else {
      existing.hits++;
      if (log.statusCode >= 400) existing.errors++;
      existing.totalMs += log.durationMs;
      if (log.durationMs > existing.maxMs) existing.maxMs = log.durationMs;
    }
  }

  const endpointStats = Array.from(byEndpoint.values())
    .map((e) => ({
      method: e.method,
      path: e.path,
      hits: e.hits,
      errors: e.errors,
      avgMs: Math.round(e.totalMs / e.hits),
      maxMs: e.maxMs,
    }))
    .sort((a, b) => b.avgMs - a.avgMs);

  const slowEndpoints = endpointStats.filter(
    (e) => e.avgMs >= SLOW_THRESHOLD_MS || e.maxMs >= SLOW_THRESHOLD_MS
  );

  return {
    uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000),
    totalRequests: totalRequestsAllTime,
    totalErrors: totalErrorsAllTime,
    errorRatePct,
    avgLatencyMs,
    p95LatencyMs,
    slowEndpointsCount: slowEndpoints.length,
    endpointStats: endpointStats.slice(0, 12),
    recentErrors: errorLogs.slice(0, 25),
  };
}
