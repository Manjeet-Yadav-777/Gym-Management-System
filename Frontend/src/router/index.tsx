import { createBrowserRouter } from "react-router-dom";
import Layout from "@/components/Layout";
import { FeatureRoute } from "@/components/shared/FeatureRoute";
import { LazyRoute } from "@/components/shared/LazyRoute";
import { ProtectedRoute } from "@/components/shared/ProtectedRoute";
import { RoleRoute } from "@/components/shared/RoleRoute";
import {
  AdminDashboardPage,
  AdminExpensesPage,
  AdminGymDetailsPage,
  AdminHealthPage,
  AdminPage,
  AdminPaymentsPage,
  AdminPlansPage,
  AutomationPage,
  DashboardPage,
  ExpensesPage,
  LeadsPage,
  LoginPage,
  MembersBulkUploadPage,
  MembersPage,
  NotFoundPage,
  PaymentsPage,
  PlansPage,
  ReportsPage,
  SalariesPage,
  SettingsPage,
  StaffPage,
  SubscriptionPage,
} from "./pages";

export const router = createBrowserRouter([
  {
    element: <ProtectedRoute />,
    children: [
      {
        path: "/",
        element: <Layout />,
        children: [
          {
            element: (
              <RoleRoute allowedRoles={["OWNER", "MANAGER", "TRAINER"]} />
            ),
            children: [
              { index: true, element: <LazyRoute component={DashboardPage} /> },
              {
                path: "members",
                element: <LazyRoute component={MembersPage} />,
              },
              {
                element: <FeatureRoute feature="leadsCrm" />,
                children: [
                  {
                    path: "leads",
                    element: <LazyRoute component={LeadsPage} />,
                  },
                ],
              },
              { path: "plans", element: <LazyRoute component={PlansPage} /> },
              {
                path: "payments",
                element: <LazyRoute component={PaymentsPage} />,
              },
            ],
          },
          {
            element: <RoleRoute allowedRoles={["OWNER", "MANAGER"]} />,
            children: [
              {
                path: "members/bulk-upload",
                element: <LazyRoute component={MembersBulkUploadPage} />,
              },
            ],
          },
          {
            element: <RoleRoute allowedRoles={["OWNER"]} />,
            children: [
              {
                element: <FeatureRoute feature="staffAndSalaries" />,
                children: [
                  {
                    path: "salaries",
                    element: <LazyRoute component={SalariesPage} />,
                  },
                  {
                    path: "staff",
                    element: <LazyRoute component={StaffPage} />,
                  },
                ],
              },
              {
                element: <FeatureRoute feature="expensesAndReports" />,
                children: [
                  {
                    path: "expenses",
                    element: <LazyRoute component={ExpensesPage} />,
                  },
                  {
                    path: "reports",
                    element: <LazyRoute component={ReportsPage} />,
                  },
                ],
              },
              {
                element: <FeatureRoute feature="whatsappReminders" />,
                children: [
                  {
                    path: "automation",
                    element: <LazyRoute component={AutomationPage} />,
                  },
                ],
              },
              {
                path: "subscription",
                element: <LazyRoute component={SubscriptionPage} />,
              },
              {
                path: "settings",
                element: <LazyRoute component={SettingsPage} />,
              },
            ],
          },
          {
            element: <RoleRoute allowedRoles={["SUPER_ADMIN"]} />,
            children: [
              {
                path: "admin",
                element: <LazyRoute component={AdminDashboardPage} />,
              },
              {
                path: "admin/gyms",
                element: <LazyRoute component={AdminPage} />,
              },
              {
                path: "admin/gyms/:id",
                element: <LazyRoute component={AdminGymDetailsPage} />,
              },
              {
                path: "admin/plans",
                element: <LazyRoute component={AdminPlansPage} />,
              },
              {
                path: "admin/payments",
                element: <LazyRoute component={AdminPaymentsPage} />,
              },
              {
                path: "admin/expenses",
                element: <LazyRoute component={AdminExpensesPage} />,
              },
              {
                path: "admin/health",
                element: <LazyRoute component={AdminHealthPage} />,
              },
            ],
          },
        ],
      },
    ],
  },
  {
    path: "/login",
    element: <LazyRoute component={LoginPage} />,
  },
  {
    path: "*",
    element: <LazyRoute component={NotFoundPage} />,
  },
]);
