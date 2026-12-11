
import { NavLink, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  ListTodo,
  PlusCircle,
  Users,
  ClipboardList,
  LogOut,
} from "lucide-react";

const navVariants = {
  hidden: { opacity: 0, x: -15 },
  visible: (index) => ({
    opacity: 1,
    x: 0,
    transition: {
      delay: index * 0.08,
      duration: 0.35,
    },
  }),
};

function Sidebar() {
  const navigate = useNavigate();

  let user = null;

  try {
    user = JSON.parse(sessionStorage.getItem("user"));
  } catch {
    user = null;
  }

  const isManager = user?.role === "MANAGER";

  const handleLogout = () => {
    sessionStorage.removeItem("authToken");
    sessionStorage.removeItem("user");

    window.dispatchEvent(new Event("auth-changed"));
    navigate("/", { replace: true });
  };

  const navItems = [
    {
      to: "/dashboard",
      label: "Dashboard",
      icon: LayoutDashboard,
    },
    {
      to: "/tasks",
      label: isManager ? "All Tasks" : "My Tasks",
      icon: ListTodo,
    },
    ...(isManager
      ? [
          {
            to: "/tasks/new",
            label: "Create Task",
            icon: PlusCircle,
          },
          {
            to: "/employees",
            label: "Employees",
            icon: Users,
          },
        ]
      : []),
  ];

  return (
    <aside className="sidebar">
      <motion.div
        className="sidebar-logo"
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="sidebar-logo-icon">
          <ClipboardList size={23} />
        </div>
        <h2>TaskFlow<span>.</span></h2>
      </motion.div>

      <div className="sidebar-section-label">WORKSPACE</div>

      <nav className="sidebar-nav">
        {navItems.map((item, index) => {
          const Icon = item.icon;

          return (
            <motion.div
              key={item.to}
              custom={index}
              variants={navVariants}
              initial="hidden"
              animate="visible"
            >
              <NavLink
                to={item.to}
                end={item.to === "/dashboard"}
                className={({ isActive }) =>
                  `nav-link ${isActive ? "active" : ""}`
                }
              >
                <Icon size={19} strokeWidth={1.8} />
                <span>{item.label}</span>
              </NavLink>
            </motion.div>
          );
        })}
      </nav>

      <div className="sidebar-bottom">
        <motion.button
          type="button"
          className="nav-link sidebar-logout-button"
          whileHover={{ x: 5 }}
          whileTap={{ scale: 0.97 }}
          onClick={handleLogout}
        >
          <LogOut size={19} />
          <span>Logout</span>
        </motion.button>
      </div>
    </aside>
  );
}

export default Sidebar;
