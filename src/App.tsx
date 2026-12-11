import React, { lazy, Suspense, useEffect } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { useSelector } from "react-redux";
import type { RootState } from "@/store";
import LoadingOverlay from "@/components/common/LoadingOverlay";
import { TicketNotificationListener } from "@/components/TicketNotificationListener";

// 1. LAZY LOADING COMPONENT IMPORTS
const Login = lazy(() =>
  import("@/pages/Login/Login").then((m) => ({ default: m.LoginPage }))
);
const Landing = lazy(() => import("@/pages/Landing"));
const NotFound = lazy(() => import("@/pages/NotFound"));
const RoleSelection = lazy(() => import("@/pages/RoleSelection"));

// Admin CMS Layout & Pages
const Dashboard = lazy(() => import("@/pages/Dashboard/DashboardLayout"));
const Profile = lazy(() => import("@/pages/Profile"));

// Users
const Users = lazy(() => import("@/pages/Users"));
const CreateUser = lazy(() => import("@/pages/Users/pages/create"));
const UpdateUser = lazy(() => import("@/pages/Users/pages/update"));
const DetailUser = lazy(() => import("@/pages/Users/pages/detail"));

// Roles
const Roles = lazy(() => import("@/pages/Roles"));
const CreateRole = lazy(() => import("@/pages/Roles/pages/create"));
const UpdateRole = lazy(() => import("@/pages/Roles/pages/update"));
const DetailRole = lazy(() => import("@/pages/Roles/pages/detail"));

// Departments
const Departments = lazy(() => import("@/pages/Departments"));
const CreateDepartment = lazy(() =>
  import("@/pages/Departments/pages/create")
);
const UpdateDepartment = lazy(() =>
  import("@/pages/Departments/pages/update")
);
const DetailDepartment = lazy(() =>
  import("@/pages/Departments/pages/detail")
);

// Ticket Categories & Tickets
const TicketCategories = lazy(() => import("@/pages/TicketCategories"));
const CreateTicketCategory = lazy(
  () => import("@/pages/TicketCategories/create")
);
const UpdateTicketCategory = lazy(
  () => import("@/pages/TicketCategories/update")
);
const Tickets = lazy(() => import("@/pages/Tickets"));
const TicketDetail = lazy(() => import("@/pages/Tickets/detail"));

// User Portal Pages
const UserPortalLayout = lazy(
  () => import("@/components/layout/UserPortalLayout")
);
const PortalHome = lazy(() => import("@/pages/Portal/Home"));
const PortalTickets = lazy(() => import("@/pages/Portal/MyTickets"));
const PortalCreateTicket = lazy(() => import("@/pages/Portal/CreateTicket"));
const PortalTicketDetail = lazy(() => import("@/pages/Portal/TicketDetail"));
const PortalProfile = lazy(() => import("@/pages/Portal/PortalProfile"));

// 2. AUTH HELPERS & ROUTE GUARDS
const useAuth = () => {
  const user = useSelector((state: RootState) => state.authUser?.user);
  return { isAuth: !!user, user };
};

const getNormalizedRole = (user: any): string => {
  if (!user) return "";
  let rawRole = "";
  if (typeof user.role === "string") {
    rawRole = user.role;
  } else if (typeof user.role === "object" && user.role !== null) {
    rawRole =
      user.role.name ||
      user.role.roleName ||
      user.role.code ||
      user.role.slug ||
      "";
  } else if (typeof user.roleName === "string") {
    rawRole = user.roleName;
  } else if (Array.isArray(user.roles) && user.roles.length > 0) {
    const firstRole = user.roles[0];
    rawRole =
      typeof firstRole === "string"
        ? firstRole
        : firstRole?.name || firstRole?.role?.name || "";
  }
  const normalized = rawRole.toLowerCase().replace(/[\s_-]/g, "");
  if (["superadmin", "superadministrator"].includes(normalized)) {
    return "superadmin";
  }
  if (
    ["admin", "systemadmin", "administrator", "itadmin"].includes(normalized)
  ) {
    return "admin";
  }
  return normalized;
};

interface Props {
  children: React.ReactNode;
}

const ProtectedRoute = ({ children }: Props) => {
  const { isAuth, user } = useAuth();
  if (!isAuth || !user) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

const AdminRoute = ({ children }: Props) => {
  const { isAuth, user } = useAuth();
  if (!isAuth || !user) return <Navigate to="/login" replace />;
  const r = getNormalizedRole(user);
  if (r !== "admin" && r !== "superadmin") {
    return <Navigate to="/portal" replace />;
  }
  return <>{children}</>;
};

const PublicRoute = ({ children }: Props) => {
  const { isAuth, user } = useAuth();
  if (isAuth && user) {
    const r = getNormalizedRole(user);
    if (r === "superadmin") {
      return <Navigate to="/role-selection" replace />;
    }
    if (r === "admin") {
      return <Navigate to="/dashboard" replace />;
    }
    return <Navigate to="/portal" replace />;
  }
  return <>{children}</>;
};

const FallbackLoader = () => (
  <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
    <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-primary" />
  </div>
);

type RouteDef = { path: string; Component: React.ComponentType<any> };

const adminRoutes: RouteDef[] = [
  { path: "/dashboard", Component: Dashboard },
  { path: "/profile", Component: Profile },
  { path: "/users", Component: Users },
  { path: "/users/create", Component: CreateUser },
  { path: "/users/update/:id", Component: UpdateUser },
  { path: "/users/detail/:id", Component: DetailUser },
  { path: "/roles", Component: Roles },
  { path: "/roles/create", Component: CreateRole },
  { path: "/roles/update/:id", Component: UpdateRole },
  { path: "/roles/detail/:id", Component: DetailRole },
  { path: "/departments", Component: Departments },
  { path: "/departments/create", Component: CreateDepartment },
  { path: "/departments/update/:id", Component: UpdateDepartment },
  { path: "/departments/detail/:id", Component: DetailDepartment },
  { path: "/ticket-categories", Component: TicketCategories },
  { path: "/ticket-categories/create", Component: CreateTicketCategory },
  { path: "/ticket-categories/update/:id", Component: UpdateTicketCategory },
  { path: "/tickets", Component: Tickets },
  { path: "/tickets/detail/:id", Component: TicketDetail },
];

const portalRoutes: RouteDef[] = [
  { path: "/portal", Component: PortalHome },
  { path: "/portal/tickets", Component: PortalTickets },
  { path: "/portal/tickets/new", Component: PortalCreateTicket },
  { path: "/portal/tickets/:id", Component: PortalTicketDetail },
  { path: "/portal/profile", Component: PortalProfile },
];

// 3. ROUTING ENGINE
export default function App() {
  useEffect(() => {
    const savedTheme = localStorage.getItem("dms-qa-theme");
    const activeTheme = typeof savedTheme === "string" ? savedTheme : "light";
    if (activeTheme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }

    const handleThemeListener = () => {
      const currentTheme = localStorage.getItem("dms-qa-theme");
      const activeCurrentTheme =
        typeof currentTheme === "string" ? currentTheme : "light";
      document.documentElement.classList.toggle(
        "dark",
        activeCurrentTheme === "dark"
      );
    };

    window.addEventListener("theme-change", handleThemeListener);
    return () =>
      window.removeEventListener("theme-change", handleThemeListener);
  }, []);

  return (
    <Router>
      <LoadingOverlay />
      <TicketNotificationListener />
      <Suspense fallback={<FallbackLoader />}>
        <Routes>
          {/* Public / Auth */}
          <Route path="/" element={<Landing />} />
          <Route
            path="/login"
            element={
              <PublicRoute>
                <Login />
              </PublicRoute>
            }
          />
          <Route
            path="/role-selection"
            element={
              <ProtectedRoute>
                <RoleSelection />
              </ProtectedRoute>
            }
          />

          {/* Admin / CMS Routes */}
          {adminRoutes.map(({ path, Component }) => (
            <Route
              key={path}
              path={path}
              element={
                <AdminRoute>
                  <Component />
                </AdminRoute>
              }
            />
          ))}

          {/* User Portal Routes */}
          {portalRoutes.map(({ path, Component }) => (
            <Route
              key={path}
              path={path}
              element={
                <ProtectedRoute>
                  <UserPortalLayout>
                    <Component />
                  </UserPortalLayout>
                </ProtectedRoute>
              }
            />
          ))}

          {/* Catch-All Global 404 */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </Router>
  );
}