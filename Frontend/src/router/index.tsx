import { createBrowserRouter } from "react-router-dom"
import Layout from "@/components/Layout"
import { FeatureRoute } from "@/components/shared/FeatureRoute"
import { ProtectedRoute } from "@/components/shared/ProtectedRoute"
import { RoleRoute } from "@/components/shared/RoleRoute"
import Admin from "@/pages/Admin"
import AdminDashboard from "@/pages/AdminDashboard"
import AdminExpenses from "@/pages/AdminExpenses"
import AdminGymDetails from "@/pages/AdminGymDetails"
import AdminHealth from "@/pages/AdminHealth"
import AdminPayments from "@/pages/AdminPayments"
import AdminPlans from "@/pages/AdminPlans"
import Automation from "@/pages/Automation"
import Dashboard from "@/pages/Dashboard"
import Expenses from "@/pages/Expenses"
import Login from "@/pages/Login"
import Members from "@/pages/Members"
import MembersBulkUpload from "@/pages/MembersBulkUpload"
import NotFound from "@/pages/NotFound"
import Payments from "@/pages/Payments"
import Plans from "@/pages/Plans"
import Reports from "@/pages/Reports"
import Salaries from "@/pages/Salaries"
import Settings from "@/pages/Settings"
import Staff from "@/pages/Staff"
import Subscription from "@/pages/Subscription"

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
              { index: true, element: <Dashboard /> },
              { path: "members", element: <Members /> },
              { path: "plans", element: <Plans /> },
              { path: "payments", element: <Payments /> },
            ],
          },
          {
            element: <RoleRoute allowedRoles={["OWNER", "MANAGER"]} />,
            children: [
              { path: "members/bulk-upload", element: <MembersBulkUpload /> },
            ],
          },
          {
            element: <RoleRoute allowedRoles={["OWNER"]} />,
            children: [
              {
                element: <FeatureRoute feature="staffAndSalaries" />,
                children: [
                  { path: "salaries", element: <Salaries /> },
                  { path: "staff", element: <Staff /> },
                ],
              },
              {
                element: <FeatureRoute feature="expensesAndReports" />,
                children: [
                  { path: "expenses", element: <Expenses /> },
                  { path: "reports", element: <Reports /> },
                ],
              },
              {
                element: <FeatureRoute feature="whatsappReminders" />,
                children: [{ path: "automation", element: <Automation /> }],
              },
              { path: "subscription", element: <Subscription /> },
              { path: "settings", element: <Settings /> },
            ],
          },
          {
            element: <RoleRoute allowedRoles={["SUPER_ADMIN"]} />,
            children: [
              { path: "admin", element: <AdminDashboard /> },
              { path: "admin/gyms", element: <Admin /> },
              { path: "admin/gyms/:id", element: <AdminGymDetails /> },
              { path: "admin/plans", element: <AdminPlans /> },
              { path: "admin/payments", element: <AdminPayments /> },
              { path: "admin/expenses", element: <AdminExpenses /> },
              { path: "admin/health", element: <AdminHealth /> },
            ],
          },
        ],
      },
    ],
  },
  {
    path: "/login",
    element: <Login />,
  },
  {
    path: "*",
    element: <NotFound />,
  },
])
