
import { BrowserRouter, Routes, Route } from "react-router-dom";

import MainLayout from "./layouts/MainLayouts";

import Dashboard from "./pages/Dashboard";
import Tasks from "./pages/Tasks";
import CreateTask from "./pages/CreateTask";
import Employees from "./pages/Employees";
import EditTask from "./pages/EditTask";

function App() {
  return (
    <BrowserRouter>
      <Routes>

        <Route
          path="/"
          element={<MainLayout><Dashboard /></MainLayout>}
        />

        <Route
          path="/tasks"
          element={<MainLayout><Tasks /></MainLayout>}
        />

        <Route
          path="/tasks/new"
          element={<MainLayout><CreateTask /></MainLayout>}
        />

        <Route
          path="/tasks/edit/:id"
          element={<MainLayout><EditTask /></MainLayout>}
        />

        <Route
          path="/employees"
          element={<MainLayout><Employees /></MainLayout>}
        />

      </Routes>
    </BrowserRouter>
  );
}

export default App;
