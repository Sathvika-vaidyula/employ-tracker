
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  ListTodo,
  PlusCircle,
  Users,
  ClipboardList
} from "lucide-react";

function Sidebar() {
  return (
    <aside className="sidebar">

      <div className="sidebar-logo">
        <ClipboardList size={28} />
        <h2>TaskFlow</h2>
      </div>

      <nav className="sidebar-nav">

        <NavLink to="/" className="nav-link">
          <LayoutDashboard size={20} />
          <span>Dashboard</span>
        </NavLink>

        <NavLink to="/tasks" className="nav-link">
          <ListTodo size={20} />
          <span>All Tasks</span>
        </NavLink>

        <NavLink to="/tasks/new" className="nav-link">
          <PlusCircle size={20} />
          <span>Create Task</span>
        </NavLink>

        <NavLink to="/employees" className="nav-link">
          <Users size={20} />
          <span>Employees</span>
        </NavLink>

      </nav>

    </aside>
  );
}

export default Sidebar;
