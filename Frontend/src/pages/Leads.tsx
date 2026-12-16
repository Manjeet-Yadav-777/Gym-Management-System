import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  CalendarClock,
  MoreVertical,
  Pencil,
  Search,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { DataTable, type Column } from "@/components/shared/DataTable";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatCard } from "@/components/shared/StatCard";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCurrentUser } from "@/features/auth/hooks/useAuth";
import { ConvertLeadDialog } from "@/features/leads/components/ConvertLeadDialog";
import { LeadFormDialog } from "@/features/leads/components/LeadFormDialog";
import { useDeleteLead, useLeads } from "@/features/leads/hooks/useLeads";
import type { Lead, LeadSource, LeadStatus } from "@/features/leads/types";
import { useDebounce } from "@/hooks/useDebounce";

const SOURCE_LABELS: Record<LeadSource, string> = {
  WALK_IN: "Walk-in",
  INSTAGRAM: "Instagram",
  FACEBOOK: "Facebook",
  WHATSAPP: "WhatsApp",
  REFERRAL: "Referral",
  WEBSITE: "Website",
  OTHER: "Other",
};

const STATUS_BADGE_CLASS: Record<LeadStatus, string> = {
  NEW: "border-sky-500/40 bg-sky-500/10 text-sky-600 dark:text-sky-400",
  CONTACTED:
    "border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400",
  TRIAL:
    "border-purple-500/40 bg-purple-500/10 text-purple-600 dark:text-purple-400",
  CONVERTED:
    "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  LOST: "border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400",
};

function getLeadWhatsAppUrl(lead: Lead, gymName?: string): string {
  const digits = lead.phone.replace(/\D/g, "");
  const phone = digits.length === 10 ? `91${digits}` : digits;
  const text = `Hi ${lead.fullName}, thanks for your enquiry at ${gymName || "our gym"}! Would you like to book a free trial session or discuss membership plans?`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

function LeadRowActions({
  lead,
  gymName,
  canManage,
  isDeleting,
  onDelete,
}: {
  lead: Lead;
  gymName?: string;
  canManage: boolean;
  isDeleting: boolean;
  onDelete: (id: string) => Promise<unknown>;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{ top: number; right: number }>({
    top: 0,
    right: 0,
  });
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        menuRef.current &&
        !menuRef.current.contains(target) &&
        btnRef.current &&
        !btnRef.current.contains(target)
      ) {
        setMenuOpen(false);
      }
    };
    const handleScroll = () => setMenuOpen(false);
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("scroll", handleScroll, true);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("scroll", handleScroll, true);
    };
  }, [menuOpen]);

  const toggleMenu = () => {
    if (!menuOpen && btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      const openUp = rect.bottom + 150 > window.innerHeight;
      setMenuPos({
        top: openUp ? Math.max(8, rect.top - 132) : rect.bottom + 4,
        right: Math.max(8, window.innerWidth - rect.right),
      });
    }
    setMenuOpen((prev) => !prev);
  };

  return (
    <div className="flex items-center justify-end gap-1.5">
      {canManage && lead.status !== "CONVERTED" && (
        <ConvertLeadDialog lead={lead} />
      )}

      <Button
        ref={btnRef}
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="More actions"
        onClick={toggleMenu}
      >
        <MoreVertical className="size-4 text-muted-foreground" />
      </Button>

      {menuOpen &&
        createPortal(
          <div
            ref={menuRef}
            style={{ top: menuPos.top, right: menuPos.right }}
            className="fixed z-50 w-44 rounded-lg border bg-popover p-1 text-left text-xs shadow-lg"
          >
            <a
              href={getLeadWhatsAppUrl(lead, gymName)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMenuOpen(false)}
              className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 hover:bg-muted"
            >
              <WhatsAppIcon className="size-3.5 text-[#25D366]" />
              <span>WhatsApp</span>
            </a>

            {canManage && (
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setEditOpen(true);
                }}
                className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left hover:bg-muted"
              >
                <Pencil className="size-3.5 text-muted-foreground" />
                <span>Edit Lead</span>
              </button>
            )}

            {canManage && (
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => {
                  setMenuOpen(false);
                  setDeleteOpen(true);
                }}
                className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-destructive hover:bg-destructive/10"
              >
                <Trash2 className="size-3.5" />
                <span>Delete Lead</span>
              </button>
            )}
          </div>,
          document.body
        )}

      {canManage && (
        <>
          <LeadFormDialog
            lead={lead}
            open={editOpen}
            onOpenChange={setEditOpen}
          />
          <ConfirmDialog
            open={deleteOpen}
            onOpenChange={setDeleteOpen}
            title={`Delete lead "${lead.fullName}"?`}
            description="This enquiry will be permanently removed from your leads list."
            confirmLabel="Delete"
            variant="danger"
            isLoading={isDeleting}
            onConfirm={() => onDelete(lead.id)}
          />
        </>
      )}
    </div>
  );
}

export default function Leads() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [source, setSource] = useState("");
  const debouncedSearch = useDebounce(search, 300);

  const { data: me } = useCurrentUser();
  const { data, isLoading } = useLeads({
    page,
    limit: 10,
    search: debouncedSearch.trim() || undefined,
    status: status || undefined,
    source: source || undefined,
  });
  const { trigger: deleteLead, isMutating: isDeleting } = useDeleteLead();

  const canManage = me?.user.role === "OWNER" || me?.user.role === "MANAGER";
  const leads = data?.items ?? [];
  const meta = data?.meta;
  const stats = data?.stats;

  const columns: Column<Lead>[] = [
    {
      key: "lead",
      header: "Lead",
      render: (l) => (
        <div>
          <p className="font-medium">{l.fullName}</p>
          <p className="text-xs text-muted-foreground">
            {l.phone}
            {l.email ? ` • ${l.email}` : ""}
          </p>
        </div>
      ),
    },
    {
      key: "source",
      header: "Source",
      render: (l) => (
        <Badge variant="outline">{SOURCE_LABELS[l.source] ?? l.source}</Badge>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (l) => (
        <Badge variant="outline" className={STATUS_BADGE_CLASS[l.status]}>
          {l.status}
        </Badge>
      ),
    },
    {
      key: "followUp",
      header: "Follow-up & Plan",
      render: (l) => {
        const isOverdue =
          l.followUpDate &&
          l.status !== "CONVERTED" &&
          l.status !== "LOST" &&
          new Date(l.followUpDate) <= new Date();
        return (
          <div className="text-xs">
            <p className="font-medium">
              {l.interestedPlan || "General enquiry"}
            </p>
            {l.followUpDate ? (
              <p
                className={
                  isOverdue
                    ? "font-medium text-amber-500"
                    : "text-muted-foreground"
                }
              >
                Follow-up:{" "}
                {new Date(l.followUpDate).toLocaleDateString("en-IN")}
              </p>
            ) : (
              <p className="text-muted-foreground">No follow-up date</p>
            )}
          </div>
        );
      },
    },
    {
      key: "actions",
      header: "",
      className: "text-right",
      render: (l) => (
        <LeadRowActions
          lead={l}
          gymName={me?.tenant?.name}
          canManage={canManage}
          isDeleting={isDeleting}
          onDelete={deleteLead}
        />
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Leads & Enquiries"
        description="Track walk-ins, Instagram/Facebook enquiries, and convert prospects to active members."
        action={canManage ? <LeadFormDialog /> : undefined}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Leads"
          value={stats?.total ?? 0}
          icon={Users}
          subtitle="All tracked enquiries"
        />
        <StatCard
          title="New Leads"
          value={stats?.newCount ?? 0}
          icon={UserPlus}
          subtitle="Awaiting first contact"
        />
        <StatCard
          title="In Trial"
          value={stats?.trialCount ?? 0}
          icon={CalendarClock}
          subtitle="Active trial prospects"
        />
        <StatCard
          title="Converted"
          value={stats?.convertedCount ?? 0}
          icon={UserCheck}
          subtitle="Joined as members"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
          <Search className="absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search name or phone..."
            className="pl-8"
          />
        </div>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="h-9 rounded-md border border-input bg-transparent px-3 text-sm outline-none dark:bg-input/30"
        >
          <option value="">All Statuses</option>
          <option value="NEW">New</option>
          <option value="CONTACTED">Contacted</option>
          <option value="TRIAL">In Trial</option>
          <option value="CONVERTED">Converted</option>
          <option value="LOST">Lost</option>
        </select>
        <select
          value={source}
          onChange={(e) => {
            setSource(e.target.value);
            setPage(1);
          }}
          className="h-9 rounded-md border border-input bg-transparent px-3 text-sm outline-none dark:bg-input/30"
        >
          <option value="">All Sources</option>
          {Object.entries(SOURCE_LABELS).map(([val, label]) => (
            <option key={val} value={val}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <DataTable
        columns={columns}
        data={leads}
        getRowKey={(l) => l.id}
        isLoading={isLoading}
        emptyMessage="No leads yet. Click 'Add Lead' to log your first enquiry."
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
        renderMobileCard={(l) => (
          <div>
            <div className="flex items-start justify-between gap-3 border-b border-border/60 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate font-medium">{l.fullName}</p>
                <p className="text-xs text-muted-foreground">{l.phone}</p>
              </div>
              <Badge variant="outline" className={STATUS_BADGE_CLASS[l.status]}>
                {l.status}
              </Badge>
            </div>
            <div className="flex items-center justify-between gap-2 px-4 py-2.5 text-xs text-muted-foreground">
              <span>{SOURCE_LABELS[l.source] ?? l.source}</span>
              <span>{l.interestedPlan || "General"}</span>
            </div>
            <div className="flex items-center justify-end gap-1.5 border-t border-border/60 bg-muted/20 px-4 py-2">
              <a
                href={getLeadWhatsAppUrl(l, me?.tenant?.name)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button variant="ghost" size="icon-sm" type="button">
                  <WhatsAppIcon className="size-4 text-[#25D366]" />
                </Button>
              </a>
              {canManage && l.status !== "CONVERTED" && (
                <ConvertLeadDialog lead={l} />
              )}
              {canManage && (
                <LeadFormDialog
                  lead={l}
                  trigger={
                    <Button variant="ghost" size="icon-sm">
                      <Pencil className="size-3.5" />
                    </Button>
                  }
                />
              )}
            </div>
          </div>
        )}
      />
    </div>
  );
}
