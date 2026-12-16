let prefetched = false;

export function prefetchRoutes(isSuperAdmin: boolean) {
  if (prefetched) return;
  prefetched = true;

  if (isSuperAdmin) {
    void import("@/pages/AdminDashboard");
    void import("@/pages/Admin");
    void import("@/pages/AdminPlans");
    void import("@/pages/AdminPayments");
    void import("@/pages/AdminExpenses");
    void import("@/pages/AdminHealth");
    return;
  }

  void import("@/pages/Dashboard");
  void import("@/pages/Members");
  void import("@/pages/Leads");
  void import("@/pages/Plans");
  void import("@/pages/Payments");
  void import("@/pages/Staff");
  void import("@/pages/Salaries");
  void import("@/pages/Expenses");
  void import("@/pages/Reports");
  void import("@/pages/Automation");
  void import("@/pages/Subscription");
  void import("@/pages/Settings");
}
