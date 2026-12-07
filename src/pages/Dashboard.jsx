
import { useNavigate } from "react-router-dom";
import { Plus } from "lucide-react";
import StatCard from "../components/StatCard";
import { useTasks } from "../context/TaskContext";

function Dashboard() {
  const navigate = useNavigate();

  const {
    tasks,
    tasksLoading,
    tasksError
  } = useTasks();

  // Loading state
  if (tasksLoading) {
    return (
      <div className="loading-container">
        <h3>Loading dashboard...</h3>
        <p>Please wait while we fetch your tasks.</p>
      </div>
    );
  }

  // Error state
  if (tasksError) {
    return (
      <div className="error-container">
        <h3>Something went wrong!</h3>
        <p>{tasksError}</p>
      </div>
    );
  }

  const today = new Date().toISOString().split("T")[0];

  // Dashboard statistics
  const totalTasks = tasks.length;

  const completedTasks = tasks.filter(
    (task) => task.status === "Completed"
  ).length;

  const pendingTasks = tasks.filter(
    (task) => task.status !== "Completed"
  ).length;

  const overdueTasks = tasks.filter(
    (task) =>
      task.dueDate < today && task.status !== "Completed"
  ).length;

  // Latest 5 tasks
  const recentTasks = [...tasks]
    .sort((a, b) => b.id - a.id)
    .slice(0, 5);

  return (
    <div className="dashboard">

      {/* Dashboard heading */}
      <div className="dashboard-heading">

        <div>
          <h1>Dashboard</h1>
          <p>Here's what's happening with your tasks today.</p>
        </div>

        <button
          className="create-task-btn"
          onClick={() => navigate("/tasks/new")}
        >
          <Plus size={18} />
          Create Task
        </button>

      </div>

      {/* Statistics cards */}
      <div className="stats-grid">

        <StatCard
          title="Total Tasks"
          value={totalTasks}
          icon="📋"
          color="#e0e7ff"
        />

        <StatCard
          title="Completed"
          value={completedTasks}
          icon="✅"
          color="#dcfce7"
        />

        <StatCard
          title="Pending"
          value={pendingTasks}
          icon="⏳"
          color="#fef3c7"
        />

        <StatCard
          title="Overdue"
          value={overdueTasks}
          icon="⚠️"
          color="#fee2e2"
        />

      </div>

      {/* Recent tasks section */}
      <div className="recent-tasks">

        <div className="section-heading">
          <h2>Recent Tasks</h2>

          <button onClick={() => navigate("/tasks")}>
            View All
          </button>
        </div>

        {recentTasks.length > 0 ? (

          <div className="tasks-table-container">

            <table className="tasks-table">

              <thead>
                <tr>
                  <th>Task</th>
                  <th>Assigned To</th>
                  <th>Due Date</th>
                  <th>Priority</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {recentTasks.map((task) => (

                  <tr key={task.id}>
                    <td>{task.title}</td>
                    <td>{task.employee}</td>
                    <td>{task.dueDate}</td>

                    <td>
                      <span
                        className={`priority ${task.priority.toLowerCase()}`}
                      >
                        {task.priority}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`status ${task.status
                          .toLowerCase()
                          .replace(" ", "-")}`}
                      >
                        {task.status}
                      </span>
                    </td>
                  </tr>

                ))}
              </tbody>

            </table>

          </div>

        ) : (

          <div className="empty-message">
            <h3>No tasks yet!</h3>
            <p>
              Your dashboard will show task statistics and recent
              activities once you create tasks.
            </p>

            <button
              className="create-task-btn"
              onClick={() => navigate("/tasks/new")}
            >
              <Plus size={16} />
              Create Your First Task
            </button>
          </div>

        )}

      </div>

    </div>
  );
}

export default Dashboard;
