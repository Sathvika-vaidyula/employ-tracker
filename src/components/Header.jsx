
import { Bell, UserCircle } from "lucide-react";

function Header() {
  return (
    <header className="header">

      <div className="header-title">
        <h2>Employee Task Tracker</h2>
        <p>Manage your work and track progress</p>
      </div>

      <div className="header-actions">

        <button className="notification-btn">
          <Bell size={20} />
        </button>

        <div className="user-profile">
          <UserCircle size={32} />
          <div>
            <h4>Admin</h4>
            <span>Manager</span>
          </div>
        </div>

      </div>

    </header>
  );
}

export default Header;
