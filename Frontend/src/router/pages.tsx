import { lazy } from "react";

export const AdminPage = lazy(() => import("@/pages/Admin"));
export const AdminDashboardPage = lazy(() => import("@/pages/AdminDashboard"));
export const AdminExpensesPage = lazy(() => import("@/pages/AdminExpenses"));
export const AdminGymDetailsPage = lazy(
  () => import("@/pages/AdminGymDetails")
);
export const AdminHealthPage = lazy(() => import("@/pages/AdminHealth"));
export const AdminPaymentsPage = lazy(() => import("@/pages/AdminPayments"));
export const AdminPlansPage = lazy(() => import("@/pages/AdminPlans"));
export const AutomationPage = lazy(() => import("@/pages/Automation"));
export const DashboardPage = lazy(() => import("@/pages/Dashboard"));
export const ExpensesPage = lazy(() => import("@/pages/Expenses"));
export const LeadsPage = lazy(() => import("@/pages/Leads"));
export const LoginPage = lazy(() => import("@/pages/Login"));
export const MembersPage = lazy(() => import("@/pages/Members"));
export const MembersBulkUploadPage = lazy(
  () => import("@/pages/MembersBulkUpload")
);
export const NotFoundPage = lazy(() => import("@/pages/NotFound"));
export const PaymentsPage = lazy(() => import("@/pages/Payments"));
export const PlansPage = lazy(() => import("@/pages/Plans"));
export const ReportsPage = lazy(() => import("@/pages/Reports"));
export const SalariesPage = lazy(() => import("@/pages/Salaries"));
export const SettingsPage = lazy(() => import("@/pages/Settings"));
export const StaffPage = lazy(() => import("@/pages/Staff"));
export const SubscriptionPage = lazy(() => import("@/pages/Subscription"));
