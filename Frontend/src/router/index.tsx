import { lazy, Suspense, type ReactNode } from "react"
import { createBrowserRouter } from "react-router-dom"
import Layout from "@/components/Layout"
import { FeatureRoute } from "@/components/shared/FeatureRoute"
import { ProtectedRoute } from "@/components/shared/ProtectedRoute"
import { RoleRoute } from "@/components/shared/RoleRoute"

const Admin = lazy(() => import("@/pages/Admin"))
const AdminDashboard = lazy(() => import("@/pages/AdminDashboard"))
const AdminExpenses = lazy(() => import("@/pages/AdminExpenses"))
const AdminGymDetails = lazy(() => import("@/pages/AdminGymDetails"))
const AdminHealth = lazy(() => import("@/pages/AdminHealth"))
const AdminPayments = lazy(() => import("@/pages/AdminPayments"))
const AdminPlans = lazy(() => import("@/pages/AdminPlans"))
const Automation = lazy(() => import("@/pages/Automation"))
const Dashboard = lazy(() => import("@/pages/Dashboard"))
const Expenses = lazy(() => import("@/pages/Expenses"))
const Login = lazy(() => import("@/pages/Login"))
const Members = lazy(() => import("@/pages/Members"))
const MembersBulkUpload = lazy(() => import("@/pages/MembersBulkUpload"))
const NotFound = lazy(() => import("@/pages/NotFound"))
const Payments = lazy(() => import("@/pages/Payments"))
const Plans = lazy(() => import("@/pages/Plans"))
const Reports = lazy(() => import("@/pages/Reports"))
const Salaries = lazy(() => import("@/pages/Salaries"))
const Settings = lazy(() => import("@/pages/Settings"))
const Staff = lazy(() => import("@/pages/Staff"))
const Subscription = lazy(() => import("@/pages/Subscription"))

function withSuspense(node: ReactNode) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] items-center justify-center">
          <div className="size-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      }
    >
      {node}
    </Suspense>
  )
}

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
              { index: true, element: withSuspense(<Dashboard />) },
              { path: "members", element: withSuspense(<Members />) },
              { path: "plans", element: withSuspense(<Plans />) },
              { path: "payments", element: withSuspense(<Payments />) },
            ],
          },
          {
            element: <RoleRoute allowedRoles={["OWNER", "MANAGER"]} />,
            children: [
              {
                path: "members/bulk-upload",
                element: withSuspense(<MembersBulkUpload />),
              },
            ],
          },
          {
            element: <RoleRoute allowedRoles={["OWNER"]} />,
            children: [
              {
                element: <FeatureRoute feature="staffAndSalaries" />,
                children: [
                  { path: "salaries", element: withSuspense(<Salaries />) },
                  { path: "staff", element: withSuspense(<Staff />) },
                ],
              },
              {
                element: <FeatureRoute feature="expensesAndReports" />,
                children: [
                  { path: "expenses", element: withSuspense(<Expenses />) },
                  { path: "reports", element: withSuspense(<Reports />) },
                ],
              },
              {
                element: <FeatureRoute feature="whatsappReminders" />,
                children: [
                  { path: "automation", element: withSuspense(<Automation />) },
                ],
              },
              { path: "subscription", element: withSuspense(<Subscription />) },
              { path: "settings", element: withSuspense(<Settings />) },
            ],
          },
          {
            element: <RoleRoute allowedRoles={["SUPER_ADMIN"]} />,
            children: [
              { path: "admin", element: withSuspense(<AdminDashboard />) },
              { path: "admin/gyms", element: withSuspense(<Admin />) },
              {
                path: "admin/gyms/:id",
                element: withSuspense(<AdminGymDetails />),
              },
              { path: "admin/plans", element: withSuspense(<AdminPlans />) },
              {
                path: "admin/payments",
                element: withSuspense(<AdminPayments />),
              },
              {
                path: "admin/expenses",
                element: withSuspense(<AdminExpenses />),
              },
              { path: "admin/health", element: withSuspense(<AdminHealth />) },
            ],
          },
        ],
      },
    ],
  },
  {
    path: "/login",
    element: withSuspense(<Login />),
  },
  {
    path: "*",
    element: withSuspense(<NotFound />),
  },
])
