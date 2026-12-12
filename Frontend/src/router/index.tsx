import { createBrowserRouter } from "react-router-dom"
import Layout from "@/components/Layout"
import { ProtectedRoute } from "@/components/shared/ProtectedRoute"
import { RoleRoute } from "@/components/shared/RoleRoute"
import Admin from "@/pages/Admin"
import AdminDashboard from "@/pages/AdminDashboard"
import AdminExpenses from "@/pages/AdminExpenses"
import AdminPayments from "@/pages/AdminPayments"
import AdminPlans from "@/pages/AdminPlans"
import Dashboard from "@/pages/Dashboard"
import Expenses from "@/pages/Expenses"
import Login from "@/pages/Login"
import Members from "@/pages/Members"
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
            element: <RoleRoute allowedRoles={["OWNER"]} />,
            children: [
              { path: "expenses", element: <Expenses /> },
              { path: "salaries", element: <Salaries /> },
              { path: "staff", element: <Staff /> },
              { path: "reports", element: <Reports /> },
              { path: "subscription", element: <Subscription /> },
              { path: "settings", element: <Settings /> },
            ],
          },
          {
            element: <RoleRoute allowedRoles={["SUPER_ADMIN"]} />,
            children: [
              { path: "admin", element: <AdminDashboard /> },
              { path: "admin/gyms", element: <Admin /> },
              { path: "admin/plans", element: <AdminPlans /> },
              { path: "admin/payments", element: <AdminPayments /> },
              { path: "admin/expenses", element: <AdminExpenses /> },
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
