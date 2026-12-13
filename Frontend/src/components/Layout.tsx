import { useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Building2,
  CreditCard,
  Crown,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Receipt,
  Settings,
  ShieldCheck,
  Sun,
  UserPlus,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { DumbleBeeLogo } from "@/components/shared/DumbleBeeLogo";
import { useTheme } from "@/hooks/useTheme";
import { TOKEN_STORAGE_KEY } from "@/lib/apiClient";
import { ADMIN_BACKUP_TOKEN_KEY } from "@/features/admin/hooks/useAdmin";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useCurrentUser, useLogout } from "@/features/auth/hooks/useAuth";
import { prefetchRoutes } from "@/router/prefetch";

const navItems = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/members", label: "Members", icon: Users },
  { to: "/plans", label: "Plans", icon: CreditCard },
  { to: "/payments", label: "Payments", icon: IndianRupee },
];

function getInitials(name?: string) {
  if (!name) return "GM";
  return name
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join("");
}

export default function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { theme, setTheme } = useTheme();
  const { data: me } = useCurrentUser();
  const logout = useLogout();

  useEffect(() => {
    if (!me?.user) return;
    const timer = window.setTimeout(() => {
      prefetchRoutes(me.user.role === "SUPER_ADMIN");
    }, 300);
    return () => window.clearTimeout(timer);
  }, [me?.user]);

  const isDark =
    theme === "dark" ||
    (theme === "system" &&
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches);

  const hasAdminBackup = Boolean(localStorage.getItem(ADMIN_BACKUP_TOKEN_KEY));

  const returnToSuperAdmin = () => {
    const backup = localStorage.getItem(ADMIN_BACKUP_TOKEN_KEY);
    if (!backup) return;
    localStorage.setItem(TOKEN_STORAGE_KEY, backup);
    localStorage.removeItem(ADMIN_BACKUP_TOKEN_KEY);
    window.location.href = "/admin";
  };

  const toggleTheme = () => setTheme(isDark ? "light" : "dark");
  const isOwner = me?.user?.role === "OWNER";
  const isSuperAdmin = me?.user?.role === "SUPER_ADMIN";
  const features = me?.tenant?.features;
  const coreNavItems = [
    ...navItems.slice(0, 2),
    ...(features?.leadsCrm !== false
      ? [{ to: "/leads", label: "Leads", icon: UserPlus }]
      : []),
    ...navItems.slice(2),
  ];
  const visibleNavItems = isSuperAdmin
    ? [
        { to: "/admin", label: "Dashboard", icon: LayoutDashboard },
        { to: "/admin/gyms", label: "Gyms", icon: Building2 },
        { to: "/admin/plans", label: "Plans", icon: CreditCard },
        { to: "/admin/payments", label: "Payments", icon: IndianRupee },
        { to: "/admin/expenses", label: "Other Expenses", icon: Receipt },
        { to: "/admin/health", label: "System Health", icon: Activity },
      ]
    : isOwner
      ? [
          ...coreNavItems,
          ...(features?.staffAndSalaries !== false
            ? [
                { to: "/staff", label: "Staff", icon: ShieldCheck },
                { to: "/salaries", label: "Salaries", icon: Wallet },
              ]
            : []),
          ...(features?.expensesAndReports !== false
            ? [
                { to: "/expenses", label: "Other Expenses", icon: Receipt },
                { to: "/reports", label: "Profit & Loss", icon: BarChart3 },
              ]
            : []),
          ...(features?.whatsappReminders !== false
            ? [{ to: "/automation", label: "Automation", icon: MessageSquare }]
            : []),
          { to: "/subscription", label: "Subscription", icon: Crown },
          { to: "/settings", label: "Settings", icon: Settings },
        ]
      : coreNavItems;

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <DumbleBeeLogo className="size-8 shrink-0" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold tracking-tight">
                {me?.tenant?.name ?? "DumbleBee"}
              </p>
              <Badge
                variant="outline"
                className="mt-0.5 h-4 px-1.5 text-[10px] font-medium"
              >
                {me?.tenant?.planTier ?? "TRIAL"}
              </Badge>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setMobileOpen(false)}
            aria-label="Close sidebar"
          >
            <X className="size-4" />
          </Button>
        </div>

        <div className="space-y-1">
          <p className="px-3 pb-1 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
            Workspace
          </p>
          <nav className="space-y-1">
            {visibleNavItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                    isActive
                      ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground shadow-2xs"
                      : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                  }`
                }
              >
                <Icon className="size-4 shrink-0" />
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
      </div>

      <div className="space-y-3 border-t border-sidebar-border pt-4">
        {hasAdminBackup && (
          <Button
            variant="outline"
            size="sm"
            className="w-full justify-start gap-2 border-primary/40 text-primary"
            onClick={returnToSuperAdmin}
          >
            <Building2 className="size-3.5" />
            Return to Super Admin
          </Button>
        )}
        {me?.user && (
          <div className="flex items-center gap-2.5 rounded-lg bg-muted/50 px-2.5 py-2">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary">
              {getInitials(me.user.name)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium">{me.user.name}</p>
              <p className="truncate text-[11px] text-muted-foreground">
                {me.user.role}
              </p>
            </div>
          </div>
        )}

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="flex-1 justify-start gap-2"
            onClick={toggleTheme}
          >
            {isDark ? (
              <Sun className="size-3.5" />
            ) : (
              <Moon className="size-3.5" />
            )}
            <span>{isDark ? "Light" : "Dark"}</span>
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={logout}
            aria-label="Logout"
            className="text-muted-foreground hover:text-destructive"
          >
            <LogOut className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-muted/20 text-foreground">
      <aside className="hidden w-64 shrink-0 border-r border-sidebar-border bg-sidebar text-sidebar-foreground md:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64 border-r border-sidebar-border bg-sidebar text-sidebar-foreground">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b bg-card px-4 md:hidden">
          <div className="flex items-center gap-2.5">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileOpen(true)}
              aria-label="Open sidebar"
            >
              <Menu className="size-5" />
            </Button>
            <span className="text-sm font-semibold">
              {me?.tenant?.name ?? "DumbleBee"}
            </span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            aria-label="Toggle theme"
          >
            {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </Button>
        </header>

        <main className="flex-1 px-4 py-5 sm:px-6 md:px-10 md:py-8">
          {isOwner &&
            ((me?.tenant?.saasBalanceDueInr ?? 0) > 0 ||
              Boolean(
                me?.tenant?.maxMembers &&
                (me.tenant.memberCount ?? 0) >= me.tenant.maxMembers,
              )) && (
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-500">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="size-4 shrink-0" />
                  <span>
                    {(me?.tenant?.saasBalanceDueInr ?? 0) > 0
                      ? `Pending DumbleBee subscription due: ₹${(me?.tenant?.saasBalanceDueInr ?? 0).toLocaleString("en-IN")}.`
                      : `Member limit reached (${me?.tenant?.memberCount}/${me?.tenant?.maxMembers} on ${me?.tenant?.planTier} plan).`}
                  </span>
                </div>
                <Link
                  to="/subscription"
                  className="font-semibold underline underline-offset-4 hover:opacity-80"
                >
                  View Subscription
                </Link>
              </div>
            )}
          <Outlet />
        </main>

        <footer className="border-t border-border/50 px-4 py-4 text-xs text-muted-foreground sm:px-6 md:px-10">
          <div className="flex flex-col items-center justify-between gap-1 sm:flex-row">
            <span>
              © {new Date().getFullYear()} DumbleBee. All rights reserved.
            </span>
            <span>Powered by DumbleBee</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
