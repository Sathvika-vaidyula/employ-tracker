
import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Plus, Search, Pencil, Trash2 } from "lucide-react";
import { useTasks } from "../context/TaskContext";

function Tasks() {
  const navigate = useNavigate();
  const location = useLocation();

  const {
    tasks,
    deleteTask,
    tasksLoading,
    tasksError
  } = useTasks();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [sortOrder, setSortOrder] = useState("default");

  const [successMessage, setSuccessMessage] = useState("");

  // Display success message received from CreateTask or EditTask
  useEffect(() => {
    if (location.state?.successMessage) {
      setSuccessMessage(location.state.successMessage);

      // Clear navigation state so the message doesn't reappear
      navigate(location.pathname, {
        replace: true,
        state: null
      });

      const timer = setTimeout(() => {
        setSuccessMessage("");
      }, 3000);

      return () => clearTimeout(timer);
    }
  }, [location.state, location.pathname, navigate]);

  // Loading state
  if (tasksLoading) {
    return (
      <div className="loading-container">
        <h3>Loading tasks...</h3>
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

  // Search, filter and sort tasks
  const filteredTasks = tasks
    .filter((task) => {
      const matchesSearch = task.title
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === "All" || task.status === statusFilter;

      const matchesPriority =
        priorityFilter === "All" || task.priority === priorityFilter;

      return matchesSearch && matchesStatus && matchesPriority;
    })
    .sort((a, b) => {
      if (sortOrder === "earliest") {
        return a.dueDate.localeCompare(b.dueDate);
      }

      if (sortOrder === "latest") {
        return b.dueDate.localeCompare(a.dueDate);
      }

      return 0;
    });

  const hasActiveFilters =
    search.trim() !== "" ||
    statusFilter !== "All" ||
    priorityFilter !== "All";

  // Delete task with success feedback
  const handleDelete = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this task?"
    );

    if (confirmDelete) {
      const success = await deleteTask(id);

      if (success) {
        setSuccessMessage("Task deleted successfully!");

        setTimeout(() => {
          setSuccessMessage("");
        }, 3000);
      }
    }
  };

  // Clear search and filters
  const clearFilters = () => {
    setSearch("");
    setStatusFilter("All");
    setPriorityFilter("All");
    setSortOrder("default");
  };

  return (
    <div className="tasks-page">

      <div className="tasks-heading">
        <div>
          <h1>All Tasks</h1>
          <p>Manage and track all employee tasks.</p>
        </div>

        <button
          className="create-task-btn"
          onClick={() => navigate("/tasks/new")}
        >
          <Plus size={18} />
          Add Task
        </button>
      </div>

      {/* Success message */}
      {successMessage && (
        <div className="success-message">
          {successMessage}
        </div>
      )}

      <div className="task-filters">

        <div className="search-box">
          <Search size={18} />

          <input
            type="text"
            placeholder="Search tasks..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="All">All Status</option>
          <option value="To Do">To Do</option>
          <option value="In Progress">In Progress</option>
          <option value="Review">Review</option>
          <option value="Completed">Completed</option>
        </select>

        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
        >
          <option value="All">All Priorities</option>
          <option value="Low">Low</option>
          <option value="Medium">Medium</option>
          <option value="High">High</option>
        </select>

        <select
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value)}
        >
          <option value="default">Default Order</option>
          <option value="earliest">Earliest Due Date</option>
          <option value="latest">Latest Due Date</option>
        </select>

      </div>

      <div className="tasks-table-container">

        <table className="tasks-table">

          <thead>
            <tr>
              <th>Task</th>
              <th>Assigned To</th>
              <th>Due Date</th>
              <th>Priority</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>

            {filteredTasks.length > 0 ? (

              filteredTasks.map((task) => (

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

                  <td>
                    <div className="task-actions">

                      <button
                        className="edit-btn"
                        title="Edit task"
                        onClick={() =>
                          navigate(`/tasks/edit/${task.id}`)
                        }
                      >
                        <Pencil size={16} />
                      </button>

                      <button
                        className="delete-btn"
                        title="Delete task"
                        onClick={() => handleDelete(task.id)}
                      >
                        <Trash2 size={16} />
                      </button>

                    </div>
                  </td>
                </tr>

              ))

            ) : (

              <tr>
                <td colSpan="6" className="no-tasks">

                  {tasks.length === 0 ? (
                    <div>
                      <h3>No tasks available</h3>
                      <p>Create your first task to get started.</p>

                      <button
                        className="create-task-btn"
                        onClick={() => navigate("/tasks/new")}
                      >
                        <Plus size={16} />
                        Create Task
                      </button>
                    </div>
                  ) : (
                    <div>
                      <h3>No matching tasks found</h3>
                      <p>
                        Try changing your search or filter settings.
                      </p>

                      {hasActiveFilters && (
                        <button
                          className="create-task-btn"
                          onClick={clearFilters}
                        >
                          Clear Filters
                        </button>
                      )}
                    </div>
                  )}

                </td>
              </tr>

            )}

          </tbody>

        </table>

      </div>

    </div>
  );
}

export default Tasks;
