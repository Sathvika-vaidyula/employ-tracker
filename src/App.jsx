
import { BrowserRouter, Routes, Route } from "react-router-dom";

import MainLayout from "./layouts/MainLayouts";

import Dashboard from "./pages/Dashboard";
import Tasks from "./pages/Tasks";
import CreateTask from "./pages/CreateTask";
import Employees from "./pages/Employees";
import EditTask from "./pages/EditTask";

import Login from "./auth/Login";
import EmployeeSignup from "./auth/EmployeeSignup";
import ManagerSignup from "./auth/ManagerSignup";
import ForgotPassword from "./auth/ForgotPassword";
import ProtectedRoute from "./auth/ProtectedRoute";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<Login />} />
        <Route path="/signup/employee" element={<EmployeeSignup />} />
        <Route path="/signup/manager" element={<ManagerSignup />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />

        {/* Dashboard: Employees and Managers */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute allowedRoles={["EMPLOYEE", "MANAGER"]}>
              <MainLayout>
                <Dashboard />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        {/* Tasks: Employees and Managers */}
        <Route
          path="/tasks"
          element={
            <ProtectedRoute allowedRoles={["EMPLOYEE", "MANAGER"]}>
              <MainLayout>
                <Tasks />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        {/* Create task: Managers only */}
        <Route
          path="/tasks/new"
          element={
            <ProtectedRoute allowedRoles={["MANAGER"]}>
              <MainLayout>
                <CreateTask />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        {/* Edit task: Managers only */}
        <Route
          path="/tasks/edit/:id"
          element={
            <ProtectedRoute allowedRoles={["MANAGER"]}>
              <MainLayout>
                <EditTask />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        {/* Employees page: Managers only */}
        <Route
          path="/employees"
          element={
            <ProtectedRoute allowedRoles={["MANAGER"]}>
              <MainLayout>
                <Employees />
              </MainLayout>
            </ProtectedRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
