
import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Plus, CheckCircle2, Clock3, AlertTriangle,
  ListTodo, ArrowUpRight, Activity
} from "lucide-react";
import {
  ResponsiveContainer, PieChart, Pie, Cell, Tooltip,
  BarChart, Bar, XAxis, YAxis, CartesianGrid
} from "recharts";
import { useTasks } from "../context/TaskContext";

const COLORS = ["#8B78FF", "#35C9E8", "#F5B84B"];

const cardVariants = {
  hidden: { opacity: 0, y: 25 },
  visible: (i) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.5 }
  })
};

function StatCard({ title, value, icon: Icon, color, index }) {
  return (
    <motion.div
      className="analytics-stat-card"
      custom={index}
      variants={cardVariants}
      initial="hidden"
      animate="visible"
      whileHover={{ y: -7, scale: 1.02 }}
    >
      <div className="analytics-stat-top">
        <div className="analytics-stat-icon" style={{ color }}>
          <Icon size={22} />
        </div>
        <ArrowUpRight size={18} className="stat-arrow" />
      </div>
      <p>{title}</p>
      <h2>{value}</h2>
      <div className="stat-progress-track">
        <motion.div
          className="stat-progress-fill"
          style={{ background: color }}
          initial={{ width: 0 }}
          animate={{ width: value > 0 ? "75%" : "0%" }}
          transition={{ duration: 1, delay: 0.4 + index * 0.1 }}
        />
      </div>
    </motion.div>
  );
}

function Dashboard() {
  const navigate = useNavigate();
  const { tasks = [], tasksLoading, tasksError } = useTasks();

  let user = null;
  try {
    user = JSON.parse(sessionStorage.getItem("user"));
  } catch {
    user = null;
  }

  const isManager = user?.role === "MANAGER";

  const today = new Date();
  const todayString = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0")
  ].join("-");

  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter(
      task => task.status === "Completed"
    ).length;
    const inProgress = tasks.filter(
      task => task.status === "In Progress"
    ).length;
    const pending = tasks.filter(
      task => !["Completed", "In Progress"].includes(task.status)
    ).length;
    const overdue = tasks.filter(
      task =>
        task.dueDate &&
        task.dueDate < todayString &&
        task.status !== "Completed"
    ).length;

    return { total, completed, inProgress, pending, overdue };
  }, [tasks, todayString]);

  const statusData = [
    { name: "Completed", value: stats.completed },
    { name: "In Progress", value: stats.inProgress },
    { name: "Pending", value: stats.pending }
  ].filter(item => item.value > 0);

  const priorityData = ["High", "Medium", "Low"].map(priority => ({
    priority,
    tasks: tasks.filter(
      task => task.priority?.toLowerCase() === priority.toLowerCase()
    ).length
  }));

  const completionRate = stats.total
    ? Math.round((stats.completed / stats.total) * 100)
    : 0;

  const recentTasks = [...tasks]
    .sort((a, b) => {
      const dateA = new Date(a.createdAt || 0).getTime();
      const dateB = new Date(b.createdAt || 0).getTime();
      return dateB - dateA || String(b.id).localeCompare(String(a.id));
    })
    .slice(0, 5);

  if (tasksLoading) {
    return <div className="loading-container"><h3>Loading dashboard...</h3></div>;
  }

  if (tasksError) {
    return <div className="error-container"><h3>Something went wrong!</h3><p>{tasksError}</p></div>;
  }

  return (
    <div className="dashboard analytics-dashboard">

      <motion.div
        className="analytics-welcome"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div>
          <span className="dashboard-eyebrow">
            <Activity size={14} /> WORKSPACE OVERVIEW
          </span>
          <h1>{isManager ? "Dashboard Overview" : "My Dashboard"}</h1>
          <p>Track your productivity. Stay ahead of your goals.</p>
        </div>

        {isManager && (
          <motion.button
            className="create-task-btn"
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => navigate("/tasks/new")}
          >
            <Plus size={18} /> Create Task
          </motion.button>
        )}
      </motion.div>

      {/* Statistics */}
      <div className="analytics-stats-grid">
        <StatCard title="Total Tasks" value={stats.total} icon={ListTodo} color="#9A85FF" index={0} />
        <StatCard title="Completed" value={stats.completed} icon={CheckCircle2} color="#36D6A0" index={1} />
        <StatCard title="In Progress" value={stats.inProgress} icon={Clock3} color="#42C9E8" index={2} />
        <StatCard title="Overdue" value={stats.overdue} icon={AlertTriangle} color="#FF788B" index={3} />
      </div>

      {/* Charts */}
      <div className="analytics-charts-grid">

        <motion.section
          className="analytics-panel status-panel"
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <div className="analytics-panel-heading">
            <div>
              <h2>Task Distribution</h2>
              <p>Breakdown by current status</p>
            </div>
            <span className="panel-icon"><Activity size={18} /></span>
          </div>

          <div className="donut-layout">
            <div className="donut-chart">
              {stats.total > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius="65%"
                      outerRadius="90%"
                      paddingAngle={5}
                      cornerRadius={6}
                      animationDuration={1200}
                      stroke="none"
                    >
                      {statusData.map((entry, index) => (
                        <Cell key={entry.name} fill={COLORS[index]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: "#171B30",
                        border: "1px solid #343956",
                        borderRadius: "12px",
                        color: "#fff"
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="chart-empty">No task data yet</div>
              )}

              <div className="donut-center">
                <strong>{stats.total}</strong>
                <span>Total Tasks</span>
              </div>
            </div>

            <div className="chart-legend">
              {[
                { name: "Completed", value: stats.completed, color: COLORS[0] },
                { name: "In Progress", value: stats.inProgress, color: COLORS[1] },
                { name: "Pending", value: stats.pending, color: COLORS[2] }
              ].map(item => (
                <div className="legend-item" key={item.name}>
                  <span className="legend-dot" style={{ background: item.color }} />
                  <span>{item.name}</span>
                  <strong>{item.value}</strong>
                </div>
              ))}
            </div>
          </div>
        </motion.section>

        <motion.section
          className="analytics-panel priority-panel"
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <div className="analytics-panel-heading">
            <div>
              <h2>Priority Overview</h2>
              <p>Tasks grouped by priority</p>
            </div>
            <span className="panel-icon"><ArrowUpRight size={18} /></span>
          </div>

          <div className="priority-chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={priorityData} margin={{ top: 15, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#282D46" vertical={false} />
                <XAxis dataKey="priority" stroke="#8991AD" tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} stroke="#8991AD" tickLine={false} axisLine={false} />
                <Tooltip
                  cursor={{ fill: "rgba(255,255,255,0.04)" }}
                  contentStyle={{
                    background: "#171B30",
                    border: "1px solid #343956",
                    borderRadius: "12px",
                    color: "#fff"
                  }}
                />
                <Bar dataKey="tasks" name="Tasks" fill="#8875FF" radius={[7, 7, 0, 0]} maxBarSize={48} animationDuration={1200} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.section>

      </div>

      {/* Completion progress */}
      <motion.section
        className="analytics-panel completion-panel"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        <div className="completion-info">
          <div>
            <h2>Completion Progress</h2>
            <p>Your overall task completion rate</p>
          </div>
          <strong>{completionRate}%</strong>
        </div>
        <div className="completion-track">
          <motion.div
            className="completion-fill"
            initial={{ width: 0 }}
            animate={{ width: `${completionRate}%` }}
            transition={{ duration: 1.3, ease: "easeOut" }}
          />
        </div>
        <p className="completion-caption">
          {stats.completed} out of {stats.total} tasks completed
        </p>
      </motion.section>

      {/* Recent tasks */}
      <motion.section
        className="analytics-panel recent-tasks"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
      >
        <div className="analytics-panel-heading">
          <div>
            <h2>Recent Tasks</h2>
            <p>Your latest task updates</p>
          </div>
          <button className="view-all-btn" onClick={() => navigate("/tasks")}>
            View All <ArrowUpRight size={16} />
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
                {recentTasks.map((task, index) => (
                  <motion.tr
                    key={task.id}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.65 + index * 0.08 }}
                  >
                    <td>{task.title}</td>
                    <td>{task.employee || "—"}</td>
                    <td>{task.dueDate || "—"}</td>
                    <td>
                      <span className={`priority ${task.priority?.toLowerCase()}`}>
                        {task.priority}
                      </span>
                    </td>
                    <td>
                      <span className={`status ${task.status?.toLowerCase().replace(" ", "-")}`}>
                        {task.status}
                      </span>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-message">
            <h3>No tasks yet!</h3>
            <p>Your task analytics will appear here once tasks are created.</p>
            {isManager && (
              <button className="create-task-btn" onClick={() => navigate("/tasks/new")}>
                <Plus size={16} /> Create Your First Task
              </button>
            )}
          </div>
        )}
      </motion.section>

    </div>
  );
}

export default Dashboard;
