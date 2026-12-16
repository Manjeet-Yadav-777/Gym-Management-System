import {
  Activity,
  AlertCircle,
  Cpu,
  Database,
  Gauge,
  RefreshCw,
} from "lucide-react";
import { DataTable, type Column } from "@/components/shared/DataTable";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatCard } from "@/components/shared/StatCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAdminHealth } from "@/features/admin/hooks/useAdmin";
import type { AdminSystemHealthResponse } from "@/features/admin/types";

type EndpointRow = AdminSystemHealthResponse["api"]["endpointStats"][number];
type ErrorRow = AdminSystemHealthResponse["api"]["recentErrors"][number];

function formatUptime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export default function AdminHealth() {
  const { data, isLoading, isValidating, mutate } = useAdminHealth();

  const db = data?.database;
  const server = data?.server;
  const api = data?.api;
  const product = data?.product;

  const endpointColumns: Column<EndpointRow>[] = [
    {
      key: "endpoint",
      header: "Endpoint",
      render: (e) => (
        <div className="flex items-center gap-2 font-mono text-xs">
          <Badge variant="outline" className="px-1.5 py-0 text-[10px]">
            {e.method}
          </Badge>
          <span className="truncate">{e.path}</span>
        </div>
      ),
    },
    {
      key: "hits",
      header: "Hits",
      render: (e) => <span className="text-xs font-medium">{e.hits}</span>,
    },
    {
      key: "errors",
      header: "Errors",
      render: (e) => (
        <span
          className={`text-xs font-semibold ${
            e.errors > 0 ? "text-rose-500" : "text-muted-foreground"
          }`}
        >
          {e.errors}
        </span>
      ),
    },
    {
      key: "avgMs",
      header: "Avg Latency",
      render: (e) => (
        <span
          className={`text-xs font-semibold ${
            e.avgMs >= 400
              ? "text-rose-500"
              : e.avgMs >= 150
                ? "text-amber-500"
                : "text-emerald-500"
          }`}
        >
          {e.avgMs} ms
        </span>
      ),
    },
    {
      key: "maxMs",
      header: "Max Latency",
      render: (e) => (
        <span className="text-xs text-muted-foreground">{e.maxMs} ms</span>
      ),
    },
  ];

  const errorColumns: Column<ErrorRow>[] = [
    {
      key: "route",
      header: "Endpoint",
      render: (err) => (
        <div className="flex items-center gap-2 font-mono text-xs">
          <Badge variant="outline" className="px-1.5 py-0 text-[10px]">
            {err.method}
          </Badge>
          <span>{err.path}</span>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (err) => (
        <Badge
          variant="outline"
          className="border-rose-500/30 bg-rose-500/10 text-rose-500"
        >
          {err.statusCode}
        </Badge>
      ),
    },
    {
      key: "message",
      header: "Error Message",
      render: (err) => (
        <span className="text-xs text-rose-400">{err.message}</span>
      ),
    },
    {
      key: "duration",
      header: "Latency",
      render: (err) => (
        <span className="text-xs text-muted-foreground">
          {err.durationMs} ms
        </span>
      ),
    },
    {
      key: "time",
      header: "Time",
      render: (err) => (
        <span className="text-xs text-muted-foreground">
          {new Date(err.timestamp).toLocaleTimeString("en-IN")}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="System Health & Observability"
        description="Monitor PostgreSQL storage capacity, API latency, failing requests, server memory, and platform usage."
        action={
          <div className="flex items-center gap-2">
            {data && (
              <Badge
                variant="outline"
                className={
                  data.status === "HEALTHY"
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-500"
                    : "border-rose-500/30 bg-rose-500/10 text-rose-500"
                }
              >
                {data.status}
              </Badge>
            )}
            <Button
              variant="outline"
              size="sm"
              disabled={isValidating}
              onClick={() => mutate()}
            >
              <RefreshCw
                className={`size-3.5 ${isValidating ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="DB Storage Used"
          value={`${db?.usedMb ?? 0} / ${db?.limitMb ?? 512} MB`}
          subtitle={`${db?.usagePct ?? 0}% of quota · Ping ${db?.latencyMs ?? 0}ms`}
          icon={Database}
          tone={
            (db?.usagePct ?? 0) >= 85
              ? "danger"
              : (db?.usagePct ?? 0) >= 65
                ? "warning"
                : "success"
          }
        />
        <StatCard
          title="API Avg / P95 Latency"
          value={`${api?.avgLatencyMs ?? 0} ms`}
          subtitle={`P95: ${api?.p95LatencyMs ?? 0}ms · ${api?.slowEndpointsCount ?? 0} slow routes`}
          icon={Gauge}
          tone={(api?.p95LatencyMs ?? 0) >= 400 ? "warning" : "success"}
        />
        <StatCard
          title="API Error Rate"
          value={`${api?.errorRatePct ?? 0}%`}
          subtitle={`${api?.totalErrors ?? 0} errors / ${api?.totalRequests ?? 0} reqs`}
          icon={AlertCircle}
          tone={(api?.errorRatePct ?? 0) > 5 ? "danger" : "default"}
        />
        <StatCard
          title="Server Memory & Uptime"
          value={`${server?.heapUsedMb ?? 0} MB`}
          subtitle={`RSS ${server?.memoryRssMb ?? 0}MB · Up ${formatUptime(server?.uptimeSeconds ?? 0)}`}
          icon={Cpu}
          tone="default"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4 rounded-lg border bg-card p-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold">
                Database Storage & Tables
              </h2>
              <p className="text-xs text-muted-foreground">
                Live PostgreSQL size breakdown (
                {db?.connected ? "Connected" : "Disconnected"}).
              </p>
            </div>
            <span className="text-xs font-semibold">
              {db?.usagePct ?? 0}% used
            </span>
          </div>

          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className={`h-full transition-all ${
                (db?.usagePct ?? 0) >= 85
                  ? "bg-rose-500"
                  : (db?.usagePct ?? 0) >= 65
                    ? "bg-amber-500"
                    : "bg-emerald-500"
              }`}
              style={{ width: `${Math.max(2, db?.usagePct ?? 0)}%` }}
            />
          </div>

          <div className="divide-y divide-border/50 text-xs">
            {(db?.tables ?? []).map((t) => (
              <div
                key={t.name}
                className="flex items-center justify-between py-2"
              >
                <span className="font-mono font-medium">{t.name}</span>
                <div className="flex items-center gap-4 text-muted-foreground">
                  <span>{t.rows} rows</span>
                  <span className="w-16 text-right font-medium text-foreground">
                    {t.sizeKb} KB
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4 rounded-lg border bg-card p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold">
                Product & Runtime Analytics
              </h2>
              <p className="text-xs text-muted-foreground">
                Node {server?.nodeVersion ?? "—"} ({server?.environment ?? "—"})
              </p>
            </div>
            <Activity className="size-4 text-emerald-500" />
          </div>

          <div className="divide-y divide-border/50 text-xs">
            <div className="flex items-center justify-between py-2.5">
              <span className="text-muted-foreground">
                Gyms (Active / Suspended)
              </span>
              <span className="font-medium">
                {product?.activeGyms ?? 0} active ·{" "}
                {product?.suspendedGyms ?? 0} suspended
              </span>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <span className="text-muted-foreground">
                Paid SaaS Conversion
              </span>
              <span className="font-semibold text-emerald-500">
                {product?.conversionRatePct ?? 0}% ({product?.paidGyms ?? 0}/
                {product?.totalGyms ?? 0})
              </span>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <span className="text-muted-foreground">
                Total Platform Members
              </span>
              <span className="font-medium">{product?.totalMembers ?? 0}</span>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <span className="text-muted-foreground">
                Member Payments Logged
              </span>
              <span className="font-medium">
                {product?.totalMemberPayments ?? 0}
              </span>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <span className="text-muted-foreground">
                SaaS Payments & Expenses
              </span>
              <span className="font-medium">
                {product?.totalSaasPayments ?? 0} SaaS ·{" "}
                {product?.totalExpenses ?? 0} expenses
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-semibold">
          Endpoint Latency & Hit Breakdown
        </h2>
        <DataTable
          columns={endpointColumns}
          data={api?.endpointStats ?? []}
          getRowKey={(e) => `${e.method}:${e.path}`}
          isLoading={isLoading}
          emptyMessage="No API traffic recorded since server start yet."
        />
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-semibold">
          Recent API Errors ({api?.recentErrors.length ?? 0})
        </h2>
        <DataTable
          columns={errorColumns}
          data={api?.recentErrors ?? []}
          getRowKey={(err) =>
            `${err.timestamp}-${err.method}-${err.path}-${err.statusCode}`
          }
          isLoading={isLoading}
          emptyMessage="No failed API requests recorded — everything is clean!"
        />
      </div>
    </div>
  );
}
