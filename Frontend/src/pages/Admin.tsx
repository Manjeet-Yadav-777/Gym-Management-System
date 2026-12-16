import { useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import { Link } from "react-router-dom";
import { DataTable, type Column } from "@/components/shared/DataTable";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CreateTenantDialog } from "@/features/admin/components/CreateTenantDialog";
import { useAdminTenants } from "@/features/admin/hooks/useAdmin";
import type { AdminTenantRow } from "@/features/admin/types";
import { useDebounce } from "@/hooks/useDebounce";

export default function Admin() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const { data, isLoading } = useAdminTenants({
    page,
    limit: 10,
    search: debouncedSearch.trim() || undefined,
  });

  const tenants = data?.items ?? [];
  const meta = data?.meta;

  const columns: Column<AdminTenantRow>[] = [
    {
      key: "name",
      header: "Gym Workspace",
      render: (t) => (
        <div>
          <p className="font-medium">{t.name}</p>
          <p className="text-xs text-muted-foreground">
            {t.ownerName} • {t.ownerEmail}
          </p>
        </div>
      ),
    },
    {
      key: "usage",
      header: "Usage & SaaS Bill",
      render: (t) => (
        <div className="text-xs">
          <p className="font-medium">
            {t.memberCount} members • {t.staffCount} staff
          </p>
          <p className="text-emerald-500">
            ₹{t.monthlyBillInr.toLocaleString("en-IN")}/mo
          </p>
        </div>
      ),
    },
    {
      key: "planTier",
      header: "SaaS Plan",
      render: (t) => <Badge variant="outline">{t.planTier}</Badge>,
    },
    {
      key: "status",
      header: "Status",
      render: (t) => <StatusBadge status={t.isActive ? "ACTIVE" : "EXPIRED"} />,
    },
    {
      key: "action",
      header: "",
      className: "text-right",
      render: (t) => (
        <Link to={`/admin/gyms/${t.id}`}>
          <Button size="xs" variant="outline">
            Manage
            <ArrowRight className="size-3" />
          </Button>
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Gyms"
        description="Onboard gym workspaces and click Manage to configure plans, feature flags, or access."
        action={<CreateTenantDialog />}
      />

      <div className="relative max-w-sm">
        <Search className="absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search gym, owner email, or city..."
          className="pl-8"
        />
      </div>

      <DataTable
        columns={columns}
        data={tenants}
        getRowKey={(t) => t.id}
        isLoading={isLoading}
        emptyMessage="No gym workspaces yet. Click 'Create Gym' to onboard your first client."
        pagination={
          meta
            ? {
                page: meta.page,
                totalPages: meta.totalPages,
                total: meta.total,
                pageSize: meta.limit,
                onPageChange: setPage,
              }
            : undefined
        }
      />
    </div>
  );
}
