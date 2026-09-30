import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { useSelector } from "react-redux";
import { ReactNode, lazy, Suspense } from "react";

const Login = lazy(() => import("@/pages/Login/Login"));
const MagicLink = lazy(() => import("@/pages/Auth/MagicLink"));
const Dashboard = lazy(() => import("@/pages/Dashboard/DashboardLayout"));
const Users = lazy(() => import("@/pages/Users"));
const CreateUser = lazy(() => import("@/pages/Users/pages/create"));
const UpdateUser = lazy(() => import("@/pages/Users/pages/update"));
const DetailUser = lazy(() => import("@/pages/Users/pages/detail"));

const Roles = lazy(() => import("@/pages/Roles"));
const CreateRole = lazy(() => import("@/pages/Roles/pages/create"));
const UpdateRole = lazy(() => import("@/pages/Roles/pages/update"));
const DetailRole = lazy(() => import("@/pages/Roles/pages/detail"));

const Departments = lazy(() => import("@/pages/Departments"));
const CreateDepartment = lazy(() => import("@/pages/Departments/pages/create"));
const UpdateDepartment = lazy(() => import("@/pages/Departments/pages/update"));
const DetailDepartment = lazy(() => import("@/pages/Departments/pages/detail"));
const TicketCategories = lazy(() => import("@/pages/TicketCategories"));
const CreateTicketCategory = lazy(() => import("@/pages/TicketCategories/create"));
const UpdateTicketCategory = lazy(() => import("@/pages/TicketCategories/update"));
const Tickets = lazy(() => import("@/pages/Tickets"));
const TicketDetail = lazy(() => import("@/pages/Tickets/detail"));
const PortalHome = lazy(() => import("@/pages/Portal/Home"));
const PortalTickets = lazy(() => import("@/pages/Portal/MyTickets"));
const PortalCreateTicket = lazy(() => import("@/pages/Portal/CreateTicket"));
const PortalTicketDetail = lazy(() => import("@/pages/Portal/TicketDetail"));
const NotFound = lazy(() => import("@/pages/NotFound"));
const Landing = lazy(() => import("@/pages/Landing"));
const RoleSelection = lazy(() => import("@/pages/RoleSelection"));

import type { AuthUser } from "@/store/authUser/types";

import LoadingOverlay from "@/components/common/LoadingOverlay";

// Redux state type
interface RootState {
  authUser: {
    user: AuthUser | null;
    error: string | null;
  };
}

// Route wrappers
const ProtectedRoute = ({ children }: { children: ReactNode }) => {
  const user = useSelector((state: RootState) => state.authUser.user);
  return user ? <>{children}</> : <Navigate to="/" replace />;
};

const AdminRoute = ({ children }: { children: ReactNode }) => {
  const user = useSelector((state: RootState) => state.authUser.user);
  if (!user) return <Navigate to="/" replace />;
  
  const roleName = user.role?.name;
  if (roleName !== "Admin" && roleName !== "Super Admin") {
    return <Navigate to="/portal" replace />;
  }
  return <>{children}</>;
};

const PublicRoute = ({ children }: { children: ReactNode }) => {
  const user = useSelector((state: RootState) => state.authUser.user);
  
  if (user) {
    const roleName = user.role?.name;
    if (roleName === "Super Admin") {
      return <Navigate to="/role-selection" replace />;
    } else if (roleName === "Admin") {
      return <Navigate to="/dashboard" replace />;
    } else {
      return <Navigate to="/portal" replace />;
    }
  }
  
  return <>{children}</>;
};

const FallbackLoader = () => (
  <div className="flex items-center justify-center min-h-screen">
    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
  </div>
);

function App() {
  return (
    <Router>
      <LoadingOverlay />
      <Suspense fallback={<FallbackLoader />}>
        <Routes>
          {/* Public Routes */}
          <Route
            path="/login"
            element={
              <PublicRoute>
                <Login />
              </PublicRoute>
            }
          />

          {/* Magic Link Auto-Login - Public */}
          <Route path="/auth/magic/:token" element={<MagicLink />} />

          {/* Landing Page */}
          <Route
            path="/"
            element={
              <PublicRoute>
                <Landing />
              </PublicRoute>
            }
          />

          {/* Super Admin Role Selection */}
          <Route path="/role-selection" element={<ProtectedRoute><RoleSelection /></ProtectedRoute>} />

          {/* Admin Routes (CMS) */}
          <Route path="/dashboard" element={<AdminRoute><Dashboard /></AdminRoute>} />
          <Route path="/users" element={<AdminRoute><Users /></AdminRoute>} />
          <Route path="/users/create" element={<AdminRoute><CreateUser /></AdminRoute>} />
          <Route path="/users/update/:id" element={<AdminRoute><UpdateUser /></AdminRoute>} />
          <Route path="/users/detail/:id" element={<AdminRoute><DetailUser /></AdminRoute>} />

          <Route path="/roles" element={<AdminRoute><Roles /></AdminRoute>} />
          <Route path="/roles/create" element={<AdminRoute><CreateRole /></AdminRoute>} />
          <Route path="/roles/update/:id" element={<AdminRoute><UpdateRole /></AdminRoute>} />
          <Route path="/roles/detail/:id" element={<AdminRoute><DetailRole /></AdminRoute>} />

          <Route path="/departments" element={<AdminRoute><Departments /></AdminRoute>} />
          <Route path="/departments/create" element={<AdminRoute><CreateDepartment /></AdminRoute>} />
          <Route path="/departments/update/:id" element={<AdminRoute><UpdateDepartment /></AdminRoute>} />
          <Route path="/departments/detail/:id" element={<AdminRoute><DetailDepartment /></AdminRoute>} />
          
          <Route path="/ticket-categories" element={<AdminRoute><TicketCategories /></AdminRoute>} />
          <Route path="/ticket-categories/create" element={<AdminRoute><CreateTicketCategory /></AdminRoute>} />
          <Route path="/ticket-categories/update/:id" element={<AdminRoute><UpdateTicketCategory /></AdminRoute>} />
          
          <Route path="/tickets" element={<AdminRoute><Tickets /></AdminRoute>} />
          <Route path="/tickets/detail/:id" element={<AdminRoute><TicketDetail /></AdminRoute>} />

          {/* User Portal Routes */}
          <Route path="/portal" element={<ProtectedRoute><PortalHome /></ProtectedRoute>} />
          <Route path="/portal/tickets" element={<ProtectedRoute><PortalTickets /></ProtectedRoute>} />
          <Route path="/portal/tickets/new" element={<ProtectedRoute><PortalCreateTicket /></ProtectedRoute>} />
          <Route path="/portal/tickets/:id" element={<ProtectedRoute><PortalTicketDetail /></ProtectedRoute>} />

          {/* Not Found */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </Router>
  );
}

export default App;
