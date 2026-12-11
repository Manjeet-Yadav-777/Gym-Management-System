import { createBrowserRouter } from "react-router-dom"
import Layout from "@/components/Layout"
import { ProtectedRoute } from "@/components/shared/ProtectedRoute"
import Dashboard from "@/pages/Dashboard"
import Login from "@/pages/Login"
import Members from "@/pages/Members"
import NotFound from "@/pages/NotFound"
import Payments from "@/pages/Payments"
import Plans from "@/pages/Plans"
import Signup from "@/pages/Signup"

export const router = createBrowserRouter([
  {
    element: <ProtectedRoute />,
    children: [
      {
        path: "/",
        element: <Layout />,
        children: [
          { index: true, element: <Dashboard /> },
          { path: "members", element: <Members /> },
          { path: "plans", element: <Plans /> },
          { path: "payments", element: <Payments /> },
        ],
      },
    ],
  },
  {
    path: "/login",
    element: <Login />,
  },
  {
    path: "/signup",
    element: <Signup />,
  },
  {
    path: "*",
    element: <NotFound />,
  },
])
